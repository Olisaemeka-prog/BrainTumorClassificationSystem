using System.Text.Json.Serialization;

namespace MedicalDiagnosisApi.DTOs;

public sealed class PredictionHistoryItemDto
{
    [JsonPropertyName("id")]
    public int Id { get; set; }

    [JsonPropertyName("predictedClass")]
    public string PredictedClass { get; set; } = string.Empty;

    [JsonPropertyName("confidence")]
    public double Confidence { get; set; }

    [JsonPropertyName("imagePath")]
    public string ImagePath { get; set; } = string.Empty;

    [JsonPropertyName("predictionDate")]
    public DateTime PredictionDate { get; set; }
}
