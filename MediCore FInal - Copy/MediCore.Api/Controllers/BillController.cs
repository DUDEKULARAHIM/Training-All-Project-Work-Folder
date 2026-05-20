using MediCore.Api.DTOs.BillingDtos;
using MediCore.Api.Services;
using MediCore.Domain.Enum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.Api.Controllers
{
    [Route("api/v1/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Finance_Officer)},{nameof(RoleOption.Doctor)}")]
    public class BillController : ControllerBase
    {
        private readonly IBillService _service;
        public BillController(IBillService service)
        {
            _service = service;
        }

        // Only Admin and Finance_Officer can create bills.
        [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Finance_Officer)}")]
        [HttpPost]
        [ProducesResponseType(typeof(BillResponseDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> CreateBill([FromBody] CreateBillDto dto)
        {
            try
            {
                int billId = await _service.CreateBillAsync(dto);

                BillResponseDto response = new BillResponseDto();
                response.BillID = billId;
                int itemCount = dto.BillItems.Count;
                if (itemCount == 1)
                {
                    response.Message = "Bill created successfully and 1 bill item added.";
                }
                else
                {
                    response.Message = "Bill created successfully and " + itemCount + " bill items added.";
                }
                return Created("", response);
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        // GET api/v1/Bill/by-patient/12 — returns all bills (with line items) for that patient.
        // Admin + Finance_Officer manage; Doctor sees the same view in a clinical-context-only mode.
        [HttpGet("by-patient/{patientId:int}")]
        [ProducesResponseType(typeof(List<BillSummaryDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetByPatient(int patientId)
        {
            try
            {
                var bills = await _service.GetByPatientAsync(patientId);
                return Ok(bills);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }
    }
}
