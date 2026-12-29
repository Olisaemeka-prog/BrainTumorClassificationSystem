using System.Text.Json.Serialization;

namespace MedicalDiagnosisApi.DTOs;

public sealed class ClassProbabilityDto
{
    [JsonPropertyName("label")]
    public string Label { get; set; } = string.Empty;

    [JsonPropertyName("probability")]
    public double Probability { get; set; }
}

public class PredictionResponseDto
{
    [JsonPropertyName("prediction")]
    public string Prediction { get; set; } = string.Empty;

    [JsonPropertyName("confidence")]
    public double ConfidenceScore { get; set; }

    [JsonPropertyName("probabilities")]
    public List<ClassProbabilityDto> Probabilities { get; set; } = new();

    public string ImagePath { get; set; } = string.Empty;

    public DateTime PredictionDate { get; set; }
}