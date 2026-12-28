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
    public async Task<IActionResult> Predict([FromForm] PredictionRequestDto request)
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

        var result = await _predictionService.PredictAsync(request.Image, userId);

        return Ok(result);
    }
}