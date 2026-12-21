using System.Text.Json.Serialization;

public class PredictionResponseDto
{
    [JsonPropertyName("prediction")]
    public string Prediction { get; set; } = "";

    [JsonPropertyName("confidence")]
    public double ConfidenceScore { get; set; }

    public string ImagePath { get; set; } = "";

    public DateTime PredictionDate { get; set; }
}