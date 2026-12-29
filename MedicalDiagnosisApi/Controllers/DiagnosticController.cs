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

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!int.TryParse(userIdClaim, out var userId))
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
}