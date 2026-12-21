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
            return BadRequest("Please upload an image.");

        int userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

        var result = await _predictionService.PredictAsync(request.Image, userId);

        return Ok(result);
    }
}