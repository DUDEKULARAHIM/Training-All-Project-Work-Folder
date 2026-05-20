using System;

using System.ComponentModel.DataAnnotations;
using MediCore.Domain.Enum;

namespace MediCore.Api.DTOs.PatientDtos;

public class PatientRequestDto
{
    [Required]
    public int UserID { get; set; }
    [Required]
    public string Name { get; set; } = null!;

    [Required]
    public DateOnly DOB { get; set; }

    [Required]
    public GenderOption Gender { get; set; }

    [Required, MaxLength(300)]
    public string Address { get; set; } = null!;

    public int? InsuranceID { get; set; }

}
