using System;

namespace MediCore.Api.DTOs.AppointmentDtos;

public class AppointmentRequestDto
{
    // Optional. Admins must provide it (so they can book on behalf of any patient).
    // Patients can leave it null — the controller derives it from the JWT user.
    public int? PatientID { get; set; }
    public int DoctorID { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly Time { get; set; }
    public string IdempotencyKey { get; set; }
}
