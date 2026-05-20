using System;

namespace AppointmentService.API.DTOs;

public class AppointmentResponseDto
{
    public Guid AppointmentID { get; set; }
    public UserDto? Patient { get; set; }
    public UserDto? Doctor { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly Time { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}
