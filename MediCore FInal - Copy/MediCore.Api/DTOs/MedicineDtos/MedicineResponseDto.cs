using System;

namespace MediCore.Api.DTOs.MedicineDtos;

public class MedicineResponseDto
{
    public int MedicineID { get; set; }
    public string Name { get; set; } = null!;
    public string Type { get; set; } = null!;
    public int Stock { get; set; }
    public DateTime ExpiryDate { get; set; }
    public bool Status { get; set; }
    public bool IsLowStock { get; set; }
    public bool IsExpired { get; set; }
}
