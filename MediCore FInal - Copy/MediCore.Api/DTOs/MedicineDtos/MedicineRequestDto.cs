using System;
using System.ComponentModel.DataAnnotations;

namespace MediCore.Api.DTOs.MedicineDtos;

public class MedicineRequestDto
{
    [Required, MaxLength(150)]
    public string Name { get; set; } = null!;

    [Required, MaxLength(60)]
    public string Type { get; set; } = null!;

    [Required, Range(0, int.MaxValue, ErrorMessage = "Stock cannot be negative.")]
    public int Stock { get; set; }

    [Required]
    public DateTime ExpiryDate { get; set; }

    public bool Status { get; set; } = true;
}
