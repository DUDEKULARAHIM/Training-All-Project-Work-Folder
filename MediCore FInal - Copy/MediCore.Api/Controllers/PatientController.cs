using MediCore.Api.DTOs.PatientDtos;
using MediCore.Api.Services.PatientServices;
using MediCore.Domain.Enum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.Api.Controllers
{
    // Handles all HTTP requests related to patient operations (register, fetch, etc.)
    [Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Patient)}")]
    [Route("api/v1/[controller]")]
    [ApiController]
    public class PatientController : ControllerBase
    {
        // Service layer dependency for patient business logic
        private readonly IPatientService _patientService;

        // Injects the patient service via constructor injection
        public PatientController(IPatientService patientService)
        {
            _patientService = patientService;
        }

        // Registers a new patient — open to all users, no login required
        [AllowAnonymous]
        [ProducesResponseType(StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        [HttpPost("register")]
        public async Task<IActionResult> Register(PatientRequestDto dto)
        {
            try
            {
                var patientId = await _patientService.RegisterPatientAsync(dto);

                // Returns 201 with a success message and the newly created patient ID
                return StatusCode(StatusCodes.Status201Created, new { message = "Patient registered successfully.", patientId });
            }
            catch (ArgumentException ex)
            {
                // Triggered when the request data is invalid (e.g. bad UserID, future DOB)
                return BadRequest(new { error = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                // Triggered when a conflict exists (e.g. InsuranceID already assigned to another patient)
                return Conflict(new { error = ex.Message });
            }
        }

        // Retrieves all patients — restricted to Admin roles only
        [Authorize(Roles = nameof(RoleOption.Admin))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [HttpGet("GetAll")]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                // Fetches the full list of patients from the service layer
                var patients = await _patientService.GetAllPatientsAsync();
                return Ok(patients);
            }
            catch (ArgumentException ex)
            {
                // triggered when an invalid argument is passed (example .. bad filter/query param)
                return BadRequest(new { error = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                // triggered when no patients exist or the operation cannot proceed in current state
                return BadRequest(new { error = ex.Message });
            }
        }

         // this is search controller which it will take query as patient id , name or insurance id
        //anyone can search the patient 
        [AllowAnonymous]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [HttpGet("search")]
        public async Task<IActionResult> Search([FromQuery] PatientSearchDto request)
        {
            var result = await _patientService.SearchPatientsAsync(request);
            return Ok(result);
        }

        //this is the delete the patient controller
        //it will not delete data in backend. Only it will change status to 0
        [Authorize(Roles = nameof(RoleOption.Admin))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        [HttpDelete("{patientId}")]
        public async Task<IActionResult> Delete(int patientId)
        {
            var result = await _patientService.DeletePatientAsync(patientId);
            return Ok(result);
        }


    }
}