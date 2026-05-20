namespace MediCore.Api.DTOs.PatientDtos;

public class PatientDeleteResponseDto
{
    public int PatientID { get; set; }
    public string Message { get; set; } = null!;
}