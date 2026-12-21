using System.Diagnostics;
using System.Text.Json;
using MedicalDiagnosisApi.Data;
using MedicalDiagnosisApi.DTOs;
using MedicalDiagnosisApi.Models;

namespace MedicalDiagnosisApi.Services;

public class PredictionService
{
    private readonly IWebHostEnvironment _environment;
    private readonly ApplicationDbContext _context;

    public PredictionService(
        IWebHostEnvironment environment,
        ApplicationDbContext context)
    {
        _environment = environment;
        _context = context;
    }

    public async Task<PredictionResponseDto> PredictAsync(IFormFile image, int userId)
    {
        // Save uploaded image
        var uploadsFolder = Path.Combine(_environment.WebRootPath ?? "wwwroot", "uploads");

        Directory.CreateDirectory(uploadsFolder);

        var fileName = $"{Guid.NewGuid()}_{image.FileName}";
        var imagePath = Path.Combine(uploadsFolder, fileName);

        using (var stream = new FileStream(imagePath, FileMode.Create))
        {
            await image.CopyToAsync(stream);
        }

        // Relative paths (NO hardcoded C:\...)
        var projectRoot = _environment.ContentRootPath;

        var pythonScript = Path.Combine(projectRoot, "Scripts", "predict.py");
        var modelPath = Path.Combine(projectRoot, "MedicalAI", "best_model_v2.keras");

        var process = new Process();

        process.StartInfo.FileName = "python";
        process.StartInfo.Arguments = $"\"{pythonScript}\" \"{imagePath}\" \"{modelPath}\"";
        process.StartInfo.RedirectStandardOutput = true;
        process.StartInfo.RedirectStandardError = true;
        process.StartInfo.UseShellExecute = false;
        process.StartInfo.CreateNoWindow = true;

        process.Start();

        string output = await process.StandardOutput.ReadToEndAsync();
        string error = await process.StandardError.ReadToEndAsync();

        process.WaitForExit();

        if (process.ExitCode != 0)
            throw new Exception(error);

        //throw new Exception(output);
        var result = JsonSerializer.Deserialize<PredictionResponseDto>(output)!;

        var log = new PredictionLog
        {
            UserId = userId,
            ImagePath = "/uploads/" + fileName,
            PredictedClass = result.Prediction,
            ConfidenceScore = result.ConfidenceScore,
            PredictionDate = DateTime.UtcNow
        };

        _context.PredictionLogs.Add(log);
        await _context.SaveChangesAsync();

        result.ImagePath = log.ImagePath;
        result.PredictionDate = log.PredictionDate;

        return result;
    }
}