// using System;
// using System.ComponentModel.DataAnnotations;

// namespace MediCore.Api.DTOs.PatientDtos;

// public class PatientDocumentRequestDto
// {

//     // Only FileURI is stored — not the actual file.
//     [Required]
//     public string FileURI { get; set; } = null!;

//     // Valid types: Passport, IDCard, InsuranceCard, MedicalReport, Other.
//     // Invalid type returns 400 Bad Request.
//     [Required]
//     public string DocType { get; set; } = null!;

// }



using Microsoft.AspNetCore.Http;

namespace MediCore.Api.DTOs.PatientDtos;

public class PatientDocumentRequestDto
{
    // Actual file uploaded by client — bytes stored in DB.
    public IFormFile? File { get; set; }

    // Valid types: Passport, IDCard, InsuranceCard, MedicalReport, Other.
    public string? DocType { get; set; }
}