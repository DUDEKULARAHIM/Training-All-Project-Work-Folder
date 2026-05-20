// using MediCore.Api.DTOs.PatientDtos;
// using MediCore.Api.Repositories.ComplianceRepository;

// namespace MediCore.Api.Services.ComplianceService;

// public class ComplianceService : IComplianceService
// {
//     private readonly IComplianceRepository _complianceRepository;

//     public ComplianceService(IComplianceRepository complianceRepository)
//     {
//         _complianceRepository = complianceRepository;
//     }

//     public async Task LogComplianceEventAsync(int patientId, string type)
//     {
//         // Store compliance event — Result defaults to Pending in repository.
//         await _complianceRepository.CreateAsync(patientId, type);
//     }

//     public async Task<List<ComplianceResponseDto>> GetAllPendingAsync()
//     {
//         var records = await _complianceRepository.GetAllPendingAsync();

//         if (records.Count == 0)
//             throw new Exception("No pending compliance records found.");

//         return records.Select(c => new ComplianceResponseDto
//         {
//             ComplianceRecordID = c.ComplianceRecordID,
//             PatientID          = c.PatientID,
//             Type               = c.Type,
//             Result             = c.Result,
//             Date               = c.Date,
//             Note               = c.Note
//         }).ToList();
//     }

//     public async Task<ComplianceResponseDto> VerifyAsync(int complianceRecordId, ComplianceVerifyDto dto)
//     {
//         // Result must be Approved or Rejected — anything else returns 400.
//         if (string.IsNullOrWhiteSpace(dto.Result))
//             throw new ArgumentException("Result is required.");

//         if (dto.Result is not "Approved" and not "Rejected")
//             throw new ArgumentException("Result must be either 'Approved' or 'Rejected'.");

//         var record = await _complianceRepository.GetByIdAsync(complianceRecordId);
//         if (record == null)
//             throw new KeyNotFoundException("Compliance record does not exist.");

//         // Prevent re-verifying an already verified record.
//         if (record.Result != "Pending")
//             throw new InvalidOperationException("Compliance record is already verified.");

//         record.Result = dto.Result;
//         record.Note   = dto.Note ?? string.Empty;
//         record.Date   = DateTime.UtcNow;

//         await _complianceRepository.UpdateAsync(record);

//         return new ComplianceResponseDto
//         {
//             ComplianceRecordID = record.ComplianceRecordID,
//             PatientID          = record.PatientID,
//             Type               = record.Type,
//             Result             = record.Result,
//             Date               = record.Date,
//             Note               = record.Note
//         };
//     }
// }