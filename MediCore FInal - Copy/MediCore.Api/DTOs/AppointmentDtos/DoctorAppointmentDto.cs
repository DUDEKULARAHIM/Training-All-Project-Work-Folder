using System;

namespace MediCore.Api.DTOs.AppointmentDtos;

// Used for doctor-facing appointment lists. Includes the patient name so the doctor
// doesn't have to look up each PatientID separately.
public class DoctorAppointmentDto
{
    public int AppointmentID { get; set; }
    public int PatientID { get; set; }
    public string? PatientName { get; set; }
    public int DoctorID { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly Time { get; set; }
    public string Status { get; set; } = null!;
}
