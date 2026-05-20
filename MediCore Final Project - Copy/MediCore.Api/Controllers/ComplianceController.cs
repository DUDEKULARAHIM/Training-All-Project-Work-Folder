using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MediCore.Api.DTOs.PatientDtos;
using MediCore.Api.Services.ComplianceService;

namespace MediCore.Api.Controllers;

[ApiController]
[Route("api/compliance")]
public class ComplianceController : ControllerBase
{
    private readonly IComplianceService _complianceService;

    public ComplianceController(IComplianceService complianceService)
    {
        _complianceService = complianceService;
    }

    // Admin gets all pending compliance records.
    // [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [HttpGet("pending")]
    public async Task<IActionResult> GetAllPending()
    {
        var result = await _complianceService.GetAllPendingAsync();
        return Ok(result);
    }

    // Admin verifies a compliance record — Result must be Approved or Rejected.
    // [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [HttpPut("{id}/verify")]
    public async Task<IActionResult> Verify(int id, ComplianceVerifyDto dto)
    {
        var result = await _complianceService.VerifyAsync(id, dto);
        return Ok(result);
    }
}