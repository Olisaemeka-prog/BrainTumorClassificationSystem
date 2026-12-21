namespace MedicalDiagnosisApi.DTOs
{
    public class PredictionRequestDto
    {
        public IFormFile Image { get; set; } = null!;
    }
}