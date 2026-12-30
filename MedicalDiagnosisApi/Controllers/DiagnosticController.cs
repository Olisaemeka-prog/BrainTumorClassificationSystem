using MedicalDiagnosisApi.DTOs;
using MedicalDiagnosisApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace MedicalDiagnosisApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DiagnosticController : ControllerBase
{
    private readonly PredictionService _predictionService;

    public DiagnosticController(PredictionService predictionService)
    {
        _predictionService = predictionService;
    }

    [HttpPost("predict")]
    [RequestSizeLimit(PredictionService.MaxFileSizeBytes + 1_048_576)]
    public async Task<IActionResult> Predict(
        [FromForm] PredictionRequestDto request,
        CancellationToken cancellationToken)
    {
        if (request.Image == null || request.Image.Length == 0)
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid request",
                detail: "Please upload an image.");

        if (!TryGetAuthenticatedUserId(out var userId))
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Invalid or missing user identifier claim.");

        try
        {
            var result = await _predictionService.PredictAsync(
                request.Image,
                userId,
                cancellationToken);

            return Ok(result);
        }
        catch (PredictionValidationException ex)
        {
            return Problem(
                statusCode: ex.StatusCode,
                title: "Invalid image upload",
                detail: ex.Message);
        }
        catch (PredictionProcessingException)
        {
            return Problem(
                statusCode: StatusCodes.Status502BadGateway,
                title: "Prediction failed",
                detail: "Unable to analyze the uploaded MRI image at this time. Please try again.");
        }
    }

    [HttpGet("history")]
    public async Task<ActionResult<List<PredictionHistoryItemDto>>> GetHistory(
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUserId(out var userId))
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Invalid or missing user identifier claim.");

        var history = await _predictionService.GetHistoryAsync(userId, cancellationToken);
        return Ok(history);
    }

    [HttpGet("history/{id:int}/image")]
    public async Task<IActionResult> GetHistoryImage(
        int id,
        CancellationToken cancellationToken)
    {
        if (!TryGetAuthenticatedUserId(out var userId))
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Invalid or missing user identifier claim.");

        if (id <= 0)
            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Image not found",
                detail: "The requested scan image could not be found.");

        var image = await _predictionService.GetPredictionImageAsync(id, userId, cancellationToken);
        if (image == null)
            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Image not found",
                detail: "The requested scan image could not be found.");

        Response.Headers.CacheControl = "private, no-cache";
        return PhysicalFile(image.FullPath, image.ContentType);
    }

    private bool TryGetAuthenticatedUserId(out int userId)
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(userIdClaim, out userId);
    }
}