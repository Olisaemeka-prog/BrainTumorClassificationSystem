namespace MedicalDiagnosisApi.DTOs;

public sealed class UserProfileDto
{
    public int Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;
}
