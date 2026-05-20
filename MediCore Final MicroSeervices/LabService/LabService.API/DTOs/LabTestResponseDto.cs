using System;

namespace LabService.API.DTOs;

public class LabTestResponseDto
{
    public Guid TestID { get; set; }
    public UserResponseDto? Patient { get; set; }
    public UserResponseDto? Doctor { get; set; }
    public UserResponseDto? Technician { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public LabReportResponseDto? Report { get; set; }
}
