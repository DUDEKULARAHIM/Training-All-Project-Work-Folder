// using MediCore.Api.DTOs.PatientDtos;
// using MediCore.Api.Services.PatientDocumentServices;
// using Microsoft.AspNetCore.Authorization;
// using Microsoft.AspNetCore.Http;
// using Microsoft.AspNetCore.Mvc;

// namespace MediCore.Api.Controllers
// {
//     [Route("api/[controller]")]
//     [ApiController]
//     public class PatientDocumentController : ControllerBase
//     {
//         private readonly IPatientDocumentService _documentService;

//     public PatientDocumentController(IPatientDocumentService documentService)
//     {
//         _documentService = documentService;
//     }

//     // [Authorize(Roles = "Admin,Patient")]
//     [ProducesResponseType(StatusCodes.Status201Created)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpPost("{id}/documents")]
//     public async Task<IActionResult> UploadDocument(int id, PatientDocumentRequestDto dto)
//     {
//         try
//         {
//             var result = await _documentService.UploadDocumentAsync(id, dto);
//             return StatusCode(StatusCodes.Status201Created, result);
//         }
//         catch (ArgumentException ex)
//         {
//             // Thrown when DocType is invalid.
//             return BadRequest(new { error = ex.Message });
//         }
//         catch (KeyNotFoundException ex)
//         {
//             // Thrown when PatientID does not exist.
//             return NotFound(new { error = ex.Message });
//         }
//     }
//     }
// }





// using Microsoft.AspNetCore.Mvc;
// using Microsoft.AspNetCore.Authorization;
// using MediCore.Api.DTOs.PatientDtos;
// using MediCore.Api.Services.PatientDocumentServices;

// namespace MediCore.Api.Controllers;

// [ApiController]
// [Route("api/patients")]
// public class PatientDocumentController : ControllerBase
// {
//     private readonly IPatientDocumentService _documentService;

//     public PatientDocumentController(IPatientDocumentService documentService)
//     {
//         _documentService = documentService;
//     }

//     // Patient or Admin uploads an ID proof document.
//     // [Authorize(Roles = "Admin,Patient")]
//     [ProducesResponseType(StatusCodes.Status201Created)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpPost("{id}/documents")]
//     public async Task<IActionResult> UploadDocument(int id, [FromForm] PatientDocumentRequestDto dto)
//     {
//         var result = await _documentService.UploadDocumentAsync(id, dto);
//         return StatusCode(StatusCodes.Status201Created, result);
//     }

//     // Admin gets all documents for a specific patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpGet("{id}/documents")]
//     public async Task<IActionResult> GetDocuments(int id)
//     {
//         var result = await _documentService.GetDocumentsByPatientAsync(id);
//         return Ok(result);
//     }

//     // Admin downloads a specific document file.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpGet("{id}/documents/{documentId}/download")]
//     public async Task<IActionResult> DownloadDocument(int id, int documentId)
//     {
//         var (fileBytes, fileName, contentType) = await _documentService.DownloadDocumentAsync(documentId);
//         return File(fileBytes, contentType, fileName);
//     }

//     // Admin verifies (approves) a specific document for a patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [ProducesResponseType(StatusCodes.Status409Conflict)]
//     [HttpPut("{id}/documents/{documentId}/verify")]
//     public async Task<IActionResult> VerifyDocument(int id, int documentId)
//     {
//         var result = await _documentService.VerifyDocumentAsync(id, documentId);
//         return Ok(result);
//     }
// }





// using Microsoft.AspNetCore.Mvc;
// // using Microsoft.AspNetCore.Authorization;
// using MediCore.Api.DTOs.PatientDtos;
// using MediCore.Api.Services.PatientDocumentServices;

// namespace MediCore.Api.Controllers;

// [ApiController]
// [Route("api/patients")]
// public class PatientDocumentController : ControllerBase
// {
//     private readonly IPatientDocumentService _documentService;

//     public PatientDocumentController(IPatientDocumentService documentService)
//     {
//         _documentService = documentService;
//     }

//     // Patient or Admin uploads an ID proof document.
//     // [Authorize(Roles = "Admin,Patient")]
//     [ProducesResponseType(StatusCodes.Status201Created)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpPost("{id}/documents")]
//     public async Task<IActionResult> UploadDocument(int id, [FromForm] PatientDocumentRequestDto dto)
//     {
//         var result = await _documentService.UploadDocumentAsync(id, dto);
//         return StatusCode(StatusCodes.Status201Created, result);
//     }

//     // Admin gets all documents for a specific patient.
//     // Optionally pass documentId to download a specific document.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpGet("{id}/documents")]
//     public async Task<IActionResult> GetDocuments(int id, [FromQuery] int? documentId)
//     {
//         // If documentId provided — download that specific document.
//         if (documentId.HasValue)
//         {
//             var (fileBytes, fileName, contentType) = await _documentService.DownloadDocumentAsync(documentId.Value);
//             return File(fileBytes, contentType, fileName);
//         }

//         // Otherwise — return list of all documents for this patient.
//         var result = await _documentService.GetDocumentsByPatientAsync(id);
//         return Ok(result);
//     }

//     // Admin verifies (approves) a specific document for a patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [ProducesResponseType(StatusCodes.Status409Conflict)]
//     [HttpPut("{id}/documents/{documentId}/verify")]
//     public async Task<IActionResult> VerifyDocument(int id, int documentId)
//     {
//         var result = await _documentService.VerifyDocumentAsync(id, documentId);
//         return Ok(result);
//     }
// }









// using Microsoft.AspNetCore.Mvc;
// using Microsoft.AspNetCore.Authorization;
// using MediCore.Api.DTOs.PatientDtos;
// using MediCore.Api.Services.PatientDocumentServices;

// namespace MediCore.Api.Controllers;

// [ApiController]
// [Route("api/patients")]
// public class PatientDocumentController : ControllerBase
// {
//     private readonly IPatientDocumentService _documentService;

//     public PatientDocumentController(IPatientDocumentService documentService)
//     {
//         _documentService = documentService;
//     }

//     // Patient or Admin uploads an ID proof document.
//     // [Authorize(Roles = "Admin,Patient")]
//     [ProducesResponseType(StatusCodes.Status201Created)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpPost("{id}/documents")]
//     public async Task<IActionResult> UploadDocument(int id, [FromForm] PatientDocumentRequestDto dto)
//     {
//         var result = await _documentService.UploadDocumentAsync(id, dto);
//         return StatusCode(StatusCodes.Status201Created, result);
//     }

//     // Admin enters PatientID — shows all documents uploaded by that patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpGet("{id}/documents")]
//     public async Task<IActionResult> GetDocuments(int id)
//     {
//         var result = await _documentService.GetDocumentsByPatientAsync(id);
//         return Ok(result);
//     }

//     // // Admin enters PatientID — shows all downloadable documents of that patient.
//     // // Optionally pass documentId to download a specific document.
//     // // [Authorize(Roles = "Admin")]
//     // [ProducesResponseType(StatusCodes.Status200OK)]
//     // [ProducesResponseType(StatusCodes.Status404NotFound)]
//     // [HttpGet("{id}/documents/download")]
//     // public async Task<IActionResult> DownloadDocument(int id, [FromQuery] int? documentId)
//     // {
//     //     // If documentId provided — download that specific document.
//     //     if (documentId.HasValue)
//     //     {
//     //         var (fileBytes, fileName, contentType) = await _documentService.DownloadDocumentAsync(documentId.Value);
//     //         return File(fileBytes, contentType, fileName);
//     //     }

//     //     // Otherwise — return list of all downloadable documents for this patient.
//     //     var result = await _documentService.GetDocumentsByPatientAsync(id);
//     //     return Ok(result);
//     // }


//     // Admin enters PatientID — shows all downloadable documents of that patient.
//     // Optionally pass documentId to download a specific document.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [Produces("application/octet-stream", "application/pdf", "image/jpeg", "image/png")]
//     [HttpGet("{id}/documents/download")]
//     public async Task<IActionResult> DownloadDocument(int id, [FromQuery] int? documentId)
//     {
//         // If documentId provided — download that specific document as a file.
//         if (documentId.HasValue)
//         {
//             var (fileBytes, fileName, contentType) = await _documentService.DownloadDocumentAsync(documentId.Value);
//             return File(fileBytes, contentType, fileName);
//         }

//         // Otherwise — return list of all downloadable documents for this patient.
//         var result = await _documentService.GetDocumentsByPatientAsync(id);
//         return Ok(result);
//     }


//     // Admin verifies (approves or rejects) a specific document for a patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [ProducesResponseType(StatusCodes.Status409Conflict)]
//     [HttpPut("{id}/documents/{documentId}/verify")]
//     public async Task<IActionResult> VerifyDocument(int id, int documentId)
//     {
//         var result = await _documentService.VerifyDocumentAsync(id, documentId);
//         return Ok(result);
//     }
// }









// using Microsoft.AspNetCore.Mvc;
// using Microsoft.AspNetCore.Authorization;
// using MediCore.Api.DTOs.PatientDtos;
// using MediCore.Api.Services.PatientDocumentServices;

// namespace MediCore.Api.Controllers;

// [ApiController]
// [Route("api/patients")]
// public class PatientDocumentController : ControllerBase
// {
//     private readonly IPatientDocumentService _documentService;

//     public PatientDocumentController(IPatientDocumentService documentService)
//     {
//         _documentService = documentService;
//     }

//     // Patient or Admin uploads an ID proof document.
//     // [Authorize(Roles = "Admin,Patient")]
//     [ProducesResponseType(StatusCodes.Status201Created)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpPost("{id}/documents")]
//     public async Task<IActionResult> UploadDocument(int id, [FromForm] PatientDocumentRequestDto dto)
//     {
//         var result = await _documentService.UploadDocumentAsync(id, dto);
//         return StatusCode(StatusCodes.Status201Created, result);
//     }

//     // Admin enters PatientID — shows all documents uploaded by that patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpGet("{id}/documents")]
//     public async Task<IActionResult> GetDocuments(int id)
//     {
//         var result = await _documentService.GetDocumentsByPatientAsync(id);
//         return Ok(result);
//     }

//     // Admin enters PatientID — shows all downloadable documents of that patient.
//     // Optionally pass documentId to download a specific document file.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [HttpGet("{id}/documents/download")]
//     public async Task<IActionResult> DownloadDocument(int id, [FromQuery] int? documentId)
//     {
//         // If documentId provided — download that specific document as a file.
//         if (documentId.HasValue)
//         {
//             var (fileBytes, fileName, contentType) = await _documentService.DownloadDocumentAsync(documentId.Value);
//             return File(fileBytes, contentType, fileName);
//         }

//         // Otherwise — return list of all documents with their IDs for this patient.
//         // Client uses PatientDocumentID from this list to download each file individually.
//         var result = await _documentService.GetDownloadableDocumentsByPatientAsync(id);
//         return Ok(result);
//     }

//     // Admin verifies (approves or rejects) a specific document for a patient.
//     // [Authorize(Roles = "Admin")]
//     [ProducesResponseType(StatusCodes.Status200OK)]
//     [ProducesResponseType(StatusCodes.Status400BadRequest)]
//     [ProducesResponseType(StatusCodes.Status404NotFound)]
//     [ProducesResponseType(StatusCodes.Status409Conflict)]
//     [HttpPut("{id}/documents/{documentId}/verify")]
//     public async Task<IActionResult> VerifyDocument(int id, int documentId)
//     {
//         var result = await _documentService.VerifyDocumentAsync(id, documentId);
//         return Ok(result);
//     }
// }







using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MediCore.Api.DTOs.PatientDtos;
using MediCore.Api.Services.PatientDocumentServices;

namespace MediCore.Api.Controllers;

[ApiController]
[Route("api/patients")]
public class PatientDocumentController : ControllerBase
{
    private readonly IPatientDocumentService _documentService;

    public PatientDocumentController(IPatientDocumentService documentService)
    {
        _documentService = documentService;
    }

    // Patient or Admin uploads an ID proof document.
    // [Authorize(Roles = "Admin,Patient")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [HttpPost("{id}/documents")]
    public async Task<IActionResult> UploadDocument(int id, [FromForm] PatientDocumentRequestDto dto)
    {
        var result = await _documentService.UploadDocumentAsync(id, dto);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    // Admin enters PatientID — shows all documents uploaded by that patient.
    // [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [HttpGet("{id}/documents")]
    public async Task<IActionResult> GetDocuments(int id)
    {
        var result = await _documentService.GetDocumentsByPatientAsync(id);
        return Ok(result);
    }

    // Admin enters PatientID — downloads all documents of that patient.
    // Single document → returns file directly. Multiple → returns as zip.
    // [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [HttpGet("{id}/documents/download")]
    public async Task<IActionResult> DownloadDocument(int id)
    {
        var (fileBytes, fileName, contentType) = await _documentService.DownloadDocumentAsync(id);
        return File(fileBytes, contentType, fileName);
    }

    // Admin verifies (approves or rejects) a specific document for a patient.
    // [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [HttpPut("{id}/documents/{documentId}/verify")]
    public async Task<IActionResult> VerifyDocument(int id, int documentId)
    {
        var result = await _documentService.VerifyDocumentAsync(id, documentId);
        return Ok(result);
    }
}