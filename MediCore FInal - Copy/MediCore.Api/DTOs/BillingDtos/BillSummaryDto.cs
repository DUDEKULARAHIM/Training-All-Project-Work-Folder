using System;

namespace MediCore.Api.DTOs.BillingDtos;

// Used for "list bills by patient" — includes line items so the UI can render
// a full statement without an extra round-trip per bill.
public class BillSummaryDto
{
    public int BillID { get; set; }
    public int PatientID { get; set; }
    public DateTime Date { get; set; }
    public bool Status { get; set; }
    public decimal Amount { get; set; }
    public List<BillItemDto> BillItems { get; set; } = new();
}

public class BillItemDto
{
    public int BillItemID { get; set; }
    public string ItemName { get; set; } = null!;
    public decimal Rate { get; set; }
}
