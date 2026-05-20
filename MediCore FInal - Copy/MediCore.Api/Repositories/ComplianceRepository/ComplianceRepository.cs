// using Microsoft.EntityFrameworkCore;
// using MediCore.Domain.Entities;

// namespace MediCore.Api.Repositories.ComplianceRepository;

// public class ComplianceRepository : IComplianceRepository
// {
//     private readonly MediCoreDbContext _db;

//     public ComplianceRepository(MediCoreDbContext db)
//     {
//         _db = db;
//     }

//     // Store compliance event after document upload — Result defaults to Pending.
//     public async Task CreateAsync(int patientId, string type)
//     {
//         var record = new ComplianceRecord
//         {
//             PatientID = patientId,
//             Type      = type,
//             Result    = "Pending",
//             Date      = DateTime.UtcNow,
//             Note      = string.Empty
//         };
//         _db.ComplianceRecords.Add(record);
//         await _db.SaveChangesAsync();
//     }

//     // Returns all compliance records that are still pending verification.
//     public async Task<List<ComplianceRecord>> GetAllPendingAsync()
//     {
//         return await _db.ComplianceRecords
//             .Where(c => c.Result == "Pending")
//             .Include(c => c.PatientIDNavigator)
//             .ToListAsync();
//     }

//     // Fetch single compliance record by ID.
//     public async Task<ComplianceRecord?> GetByIdAsync(int complianceRecordId)
//     {
//         return await _db.ComplianceRecords
//             .FirstOrDefaultAsync(c => c.ComplianceRecordID == complianceRecordId);
//     }

//     // Update result and note — called by verify endpoint.
//     public async Task UpdateAsync(ComplianceRecord record)
//     {
//         _db.ComplianceRecords.Update(record);
//         await _db.SaveChangesAsync();
//     }
// }