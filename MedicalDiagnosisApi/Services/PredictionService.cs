using System.Diagnostics;
using System.Text.Json;
using MedicalDiagnosisApi.Data;
using MedicalDiagnosisApi.DTOs;
using MedicalDiagnosisApi.Models;
using Microsoft.EntityFrameworkCore;

namespace MedicalDiagnosisApi.Services;

public sealed class PredictionValidationException : Exception
{
    public int StatusCode { get; }

    public PredictionValidationException(int statusCode, string message)
        : base(message)
    {
        StatusCode = statusCode;
    }
}

public sealed class PredictionProcessingException : Exception
{
    public PredictionProcessingException(string message, Exception? innerException = null)
        : base(message, innerException)
    {
    }
}

public sealed record PredictionImageFile(string FullPath, string ContentType);

public class PredictionService
{
    public const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

    private static readonly TimeSpan InferenceTimeout = TimeSpan.FromSeconds(120);

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg",
        ".jpeg",
        ".png"
    };

    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png"
    };

    private static readonly byte[] JpegSignature = [0xFF, 0xD8, 0xFF];
    private static readonly byte[] PngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private readonly IWebHostEnvironment _environment;
    private readonly ApplicationDbContext _context;
    private readonly ILogger<PredictionService> _logger;

    public PredictionService(
        IWebHostEnvironment environment,
        ApplicationDbContext context,
        ILogger<PredictionService> logger)
    {
        _environment = environment;
        _context = context;
        _logger = logger;
    }

    public async Task<PredictionResponseDto> PredictAsync(
        IFormFile image,
        int userId,
        CancellationToken cancellationToken = default)
    {
        var validatedExtension = await ValidateImageAsync(image, cancellationToken);

        // Save uploaded image using a safe, server-generated filename
        var uploadsFolder = GetUploadsFolder();
        Directory.CreateDirectory(uploadsFolder);

        var fileName = $"{Guid.NewGuid():N}{validatedExtension}";
        var imagePath = Path.GetFullPath(Path.Combine(uploadsFolder, fileName));

        if (!imagePath.StartsWith(uploadsFolder + Path.DirectorySeparatorChar, StringComparison.Ordinal))
        {
            throw new PredictionProcessingException("Unable to store the uploaded image safely.");
        }

        var imageSaved = false;
        try
        {
            await using (var stream = new FileStream(imagePath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                await image.CopyToAsync(stream, cancellationToken);
            }
            imageSaved = true;

            var projectRoot = _environment.ContentRootPath;
            var pythonScript = Path.Combine(projectRoot, "Scripts", "predict.py");
            var modelPath = Path.Combine(projectRoot, "MedicalAI", "best_model_v2.keras");

            if (!File.Exists(pythonScript) || !File.Exists(modelPath))
            {
                _logger.LogError(
                    "Prediction assets missing. ScriptExists: {ScriptExists}, ModelExists: {ModelExists}",
                    File.Exists(pythonScript),
                    File.Exists(modelPath));
                throw new PredictionProcessingException("Prediction service is temporarily unavailable.");
            }

            var output = await RunInferenceProcessAsync(pythonScript, imagePath, modelPath, cancellationToken);

            var result = ParsePredictionOutput(output);

            var log = new PredictionLog
            {
                UserId = userId,
                ImagePath = "/uploads/" + fileName,
                PredictedClass = result.Prediction,
                ConfidenceScore = result.ConfidenceScore,
                PredictionDate = DateTime.UtcNow
            };

            _context.PredictionLogs.Add(log);
            await _context.SaveChangesAsync(cancellationToken);

            result.ImagePath = log.ImagePath;
            result.PredictionDate = log.PredictionDate;

            return result;
        }
        catch (PredictionValidationException)
        {
            TryDeleteFile(imageSaved ? imagePath : null);
            throw;
        }
        catch (PredictionProcessingException)
        {
            TryDeleteFile(imageSaved ? imagePath : null);
            throw;
        }
        catch (Exception ex)
        {
            TryDeleteFile(imageSaved ? imagePath : null);
            _logger.LogError(ex, "Unexpected failure during MRI prediction for user {UserId}.", userId);
            throw new PredictionProcessingException("Unable to process the MRI image at this time.", ex);
        }
    }

    public async Task<List<PredictionHistoryItemDto>> GetHistoryAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        return await _context.PredictionLogs
            .AsNoTracking()
            .Where(log => log.UserId == userId)
            .OrderByDescending(log => log.PredictionDate)
            .ThenByDescending(log => log.Id)
            .Select(log => new PredictionHistoryItemDto
            {
                Id = log.Id,
                PredictedClass = log.PredictedClass,
                Confidence = log.ConfidenceScore,
                ImagePath = $"/api/Diagnostic/history/{log.Id}/image",
                PredictionDate = log.PredictionDate
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<PredictionImageFile?> GetPredictionImageAsync(
        int predictionId,
        int userId,
        CancellationToken cancellationToken = default)
    {
        var storedImagePath = await _context.PredictionLogs
            .AsNoTracking()
            .Where(log => log.Id == predictionId && log.UserId == userId)
            .Select(log => log.ImagePath)
            .FirstOrDefaultAsync(cancellationToken);

        if (string.IsNullOrWhiteSpace(storedImagePath))
        {
            return null;
        }

        return ResolveImageFile(storedImagePath);
    }

    private string GetUploadsFolder()
    {
        return Path.GetFullPath(
            Path.Combine(_environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot"), "uploads"));
    }

    private PredictionImageFile? ResolveImageFile(string storedImagePath)
    {
        if (storedImagePath.Contains('\0'))
        {
            return null;
        }

        var normalized = storedImagePath.Replace('\\', '/').Trim();
        if (normalized.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase))
        {
            normalized = normalized["/uploads/".Length..];
        }
        else if (normalized.StartsWith("uploads/", StringComparison.OrdinalIgnoreCase))
        {
            normalized = normalized["uploads/".Length..];
        }

        if (string.IsNullOrWhiteSpace(normalized) ||
            normalized.Contains('/') ||
            normalized is "." or "..")
        {
            return null;
        }

        var uploadsFolder = GetUploadsFolder();
        var uploadsPrefix = uploadsFolder.EndsWith(Path.DirectorySeparatorChar)
            ? uploadsFolder
            : uploadsFolder + Path.DirectorySeparatorChar;

        var fullPath = Path.GetFullPath(Path.Combine(uploadsFolder, normalized));
        if (!fullPath.StartsWith(uploadsPrefix, StringComparison.Ordinal))
        {
            _logger.LogWarning("Rejected attempt to resolve image path outside uploads directory.");
            return null;
        }

        if (!File.Exists(fullPath))
        {
            return null;
        }

        var contentType = Path.GetExtension(fullPath).ToLowerInvariant() switch
        {
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            _ => null
        };

        if (contentType == null)
        {
            return null;
        }

        return new PredictionImageFile(fullPath, contentType);
    }

    private async Task<string> ValidateImageAsync(IFormFile image, CancellationToken cancellationToken)
    {
        if (image.Length <= 0)
        {
            throw new PredictionValidationException(
                StatusCodes.Status400BadRequest,
                "Please upload a non-empty image file.");
        }

        if (image.Length > MaxFileSizeBytes)
        {
            throw new PredictionValidationException(
                StatusCodes.Status413PayloadTooLarge,
                $"Image file size must not exceed {MaxFileSizeBytes / (1024 * 1024)} MB.");
        }

        var extension = Path.GetExtension(image.FileName)?.ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrEmpty(extension) || !AllowedExtensions.Contains(extension))
        {
            throw new PredictionValidationException(
                StatusCodes.Status400BadRequest,
                "Unsupported file format. Please upload a JPEG or PNG image.");
        }

        if (string.IsNullOrWhiteSpace(image.ContentType) || !AllowedContentTypes.Contains(image.ContentType))
        {
            throw new PredictionValidationException(
                StatusCodes.Status400BadRequest,
                "Unsupported image content type. Only JPEG and PNG images are allowed.");
        }

        var header = new byte[8];
        int bytesRead;
        await using (var readStream = image.OpenReadStream())
        {
            bytesRead = await readStream.ReadAsync(header.AsMemory(0, header.Length), cancellationToken);
        }

        var isJpeg = bytesRead >= JpegSignature.Length &&
                     header.AsSpan(0, JpegSignature.Length).SequenceEqual(JpegSignature);
        var isPng = bytesRead >= PngSignature.Length &&
                    header.AsSpan(0, PngSignature.Length).SequenceEqual(PngSignature);

        if (!isJpeg && !isPng)
        {
            throw new PredictionValidationException(
                StatusCodes.Status400BadRequest,
                "The uploaded file does not appear to be a valid JPEG or PNG image.");
        }

        if (isJpeg && extension == ".png")
        {
            throw new PredictionValidationException(
                StatusCodes.Status400BadRequest,
                "File extension does not match the image content.");
        }

        if (isPng && (extension == ".jpg" || extension == ".jpeg"))
        {
            throw new PredictionValidationException(
                StatusCodes.Status400BadRequest,
                "File extension does not match the image content.");
        }

        return isPng ? ".png" : ".jpg";
    }

    private async Task<string> RunInferenceProcessAsync(
        string pythonScript,
        string imagePath,
        string modelPath,
        CancellationToken cancellationToken)
    {
        using var process = new Process();
        process.StartInfo.FileName = "python";
        process.StartInfo.ArgumentList.Add(pythonScript);
        process.StartInfo.ArgumentList.Add(imagePath);
        process.StartInfo.ArgumentList.Add(modelPath);
        process.StartInfo.RedirectStandardOutput = true;
        process.StartInfo.RedirectStandardError = true;
        process.StartInfo.UseShellExecute = false;
        process.StartInfo.CreateNoWindow = true;

        try
        {
            if (!process.Start())
            {
                _logger.LogError("Failed to start Python inference process.");
                throw new PredictionProcessingException("Unable to start the prediction engine.");
            }
        }
        catch (Exception ex) when (ex is not PredictionProcessingException)
        {
            _logger.LogError(ex, "Could not launch Python executable for prediction.");
            throw new PredictionProcessingException("Unable to start the prediction engine.", ex);
        }

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(InferenceTimeout);

        var outputTask = process.StandardOutput.ReadToEndAsync(timeoutCts.Token);
        var errorTask = process.StandardError.ReadToEndAsync(timeoutCts.Token);

        try
        {
            await Task.WhenAll(outputTask, errorTask, process.WaitForExitAsync(timeoutCts.Token));
            var output = await outputTask;
            var error = await errorTask;

            if (process.ExitCode != 0)
            {
                _logger.LogError(
                    "Python inference exited with code {ExitCode}. Stderr: {Stderr}",
                    process.ExitCode,
                    error);
                throw new PredictionProcessingException("The image could not be analyzed by the model.");
            }

            return output;
        }
        catch (OperationCanceledException ex)
        {
            TryKillProcess(process);
            if (cancellationToken.IsCancellationRequested)
            {
                _logger.LogInformation("Python inference cancelled by client request.");
                throw;
            }

            _logger.LogError(ex, "Python inference timed out after {TimeoutSeconds} seconds.", InferenceTimeout.TotalSeconds);
            throw new PredictionProcessingException("Prediction timed out. Please try again.", ex);
        }
    }

    private PredictionResponseDto ParsePredictionOutput(string output)
    {
        if (string.IsNullOrWhiteSpace(output))
        {
            _logger.LogError("Python inference returned empty stdout.");
            throw new PredictionProcessingException("Prediction engine returned an empty result.");
        }

        try
        {
            var result = JsonSerializer.Deserialize<PredictionResponseDto>(output);
            if (result == null ||
                string.IsNullOrWhiteSpace(result.Prediction) ||
                !double.IsFinite(result.ConfidenceScore))
            {
                _logger.LogError("Python inference returned invalid prediction payload: {Output}", output);
                throw new PredictionProcessingException("Prediction engine returned an invalid result.");
            }

            result.Probabilities ??= new List<ClassProbabilityDto>();
            return result;
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to deserialize Python inference output: {Output}", output);
            throw new PredictionProcessingException("Prediction engine returned an unreadable result.", ex);
        }
    }

    private void TryDeleteFile(string? path)
    {
        if (string.IsNullOrWhiteSpace(path))
            return;

        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to clean up temporary uploaded image at {ImagePath}.", path);
        }
    }

    private void TryKillProcess(Process process)
    {
        try
        {
            if (!process.HasExited)
            {
                process.Kill(entireProcessTree: true);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to terminate timed-out Python inference process.");
        }
    }
}