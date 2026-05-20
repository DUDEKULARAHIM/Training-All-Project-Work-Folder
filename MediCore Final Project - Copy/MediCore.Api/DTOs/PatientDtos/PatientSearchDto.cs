namespace MediCore.Api.DTOs.PatientDtos;

public class PatientSearchDto
{
    public string? Search { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}