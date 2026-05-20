using System;

namespace MediCore.Api.DTOs.LabTestDto;

public class LabTestRequestDto
{
    public int PatientID {get; set;}
    public int TechnicianID {get; set;}
    public string Type {get; set;}
    public DateTime Date {get; set;}
    public bool Status {get; set;}

    // Optional. Required when an Admin orders the test on behalf of a doctor.
    // Doctors leave this null — the controller fills it from the JWT.
    public int? DoctorID { get; set; }
}
