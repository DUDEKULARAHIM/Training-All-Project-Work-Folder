using System.Security.Claims;
using MediCore.Api.DTOs.LabTestDto;
using MediCore.Api.Services.LabTestServices;
using MediCore.Domain.Enum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.Api.Controllers
{
    [Route("api/v1/[controller]")]
    [ApiController]
    public class LabTestController : ControllerBase
    {
        private readonly ILabTestService _labTestService;
        public LabTestController(ILabTestService labTestService)
        {
            _labTestService = labTestService;
        }

        // Doctors order lab tests for their own patients; Admins can order on behalf of any doctor.
        [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Doctor)}")]
        [HttpPost("lab/tests/")]
        [ProducesResponseType(StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> CreateLabTest(LabTestRequestDto labTest)
        {
            try
            {
                int doctorId;

                if (User.IsInRole(nameof(RoleOption.Admin)))
                {
                    // Admin must explicitly say which doctor the test is being ordered for.
                    if (!labTest.DoctorID.HasValue || labTest.DoctorID.Value <= 0)
                        return BadRequest(new { Message = "DoctorID is required when an Admin orders a lab test." });
                    doctorId = labTest.DoctorID.Value;
                }
                else
                {
                    // Doctor self-orders: ignore any DoctorID in the body and use the JWT user ID.
                    var idClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                    if (string.IsNullOrEmpty(idClaim) || !int.TryParse(idClaim, out var loggedInId))
                        return BadRequest(new { Message = "Doctor ID is missing." });
                    doctorId = loggedInId;
                }

                var labTestID = await _labTestService.AddLabTestAsync(labTest, doctorId);
                return Created($"/api/v1/lab/tests/{labTestID}", new { LabTestID = labTestID, Message = "Lab test created successfully." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { Message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }

        [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Lab_Technician)}")]
        [HttpGet("lab/testStatus")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ListPendingTests()
        {
            var labTests = await _labTestService.GetPendingLabTestsAsync();
            if (labTests == null || !labTests.Any())
            {
                return NotFound(new { Message = "No lab tests found with the specified status" });
            }
            return Ok(labTests);
        }

        [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Lab_Technician)}")]
        [HttpGet("lab/allTests")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ListAllTests()
        {
            var labTests = await _labTestService.GetAllLabTestsAsync();
            if (labTests == null || !labTests.Any())
            {
                return NotFound(new { Message = "No lab tests found" });
            }
            return Ok(labTests);
        }
    }
}
