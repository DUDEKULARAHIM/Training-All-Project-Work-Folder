using System;
using MediCore.Domain.Enum;

namespace MediCore.Api.DTOs.PatientDtos;

public class PatientDetailsDto
{
    // Patient table fields
    public int PatientID { get; set; }
    public string Name { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Phone { get; set; } = null!;
    public DateOnly DOB { get; set; }
    public GenderOption Gender { get; set; }
    public string Address { get; set; } = null!;
    public int? InsuranceID { get; set; }

    // Insurance details — null if patient has no insurance linked.
    // public int? InsuranceID { get; set; }
    // public decimal? InsuranceAmount { get; set; }

    // User table fields
    
    

}
