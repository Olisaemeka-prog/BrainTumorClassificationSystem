namespace MedicalDiagnosisApi.Models
{
    public class PredictionLog
    {
        public int Id { get; set; }

        public int UserId { get; set; }

        public string ImagePath { get; set; } = string.Empty;

        public string PredictedClass { get; set; } = string.Empty;

        public double ConfidenceScore { get; set; }

        public DateTime PredictionDate { get; set; }

        public User User { get; set; } = null!;
    }
}