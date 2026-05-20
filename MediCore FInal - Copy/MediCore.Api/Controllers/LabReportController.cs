using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MediCore.Api.Services.LabReportServices;
using MediCore.Api.DTOs.LabReportDtos;
using MediCore.Domain.Enum;

namespace MediCore.Api.Controllers
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Lab_Technician)},{nameof(RoleOption.Doctor)}")]
    public class LabReportController : ControllerBase
    {
        private readonly ILabReportService _service;

        public LabReportController(ILabReportService service)
        {
            _service = service;
        }

        // Only Lab Technicians (and Admins) can attach a report to a test.
        // Doctors are read-only and are blocked from this endpoint.
        [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Lab_Technician)}")]
        [HttpPost("attach")]
        public async Task<IActionResult> AttachLabReport([FromBody] LabReportRequestDto request)
        {
            if (request == null)
                return BadRequest("Invalid request.");

            var result = await _service.AttachLabReportAsync(request);
            return Ok(result);
        }

        // Anyone with lab access can browse the queue (Admin, Lab_Technician, Doctor).
        [HttpGet("queued")]
        public async Task<IActionResult> GetQueuedLabReports(int pageNumber = 1, int pageSize = 10, int? labTestId = null)
        {
            var result = await _service.GetQueuedLabReportsAsync(pageNumber, pageSize, labTestId);
            return Ok(result);
        }
    }
}
