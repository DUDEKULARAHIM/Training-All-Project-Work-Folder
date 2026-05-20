using System;
using MediCore.Api.DTOs.PatientDtos;
using MediCore.Domain.Entities;
using MediCore.Domain.Enum;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Api.Repositories.PatientRepo;

public class PatientRepository : IPatientRepository
{
    private readonly MediCoreDbContext _db;

    public PatientRepository(MediCoreDbContext db)
    {
        _db = db;
    }

    public async Task<bool> UserExistsAsync(int userId)
        => await _db.Users.AnyAsync(u => u.UserID == userId);

    // Check if this UserID already has a patient record — prevents duplicate registration.
    public async Task<bool> PatientUserExistsAsync(int userId)
        => await _db.Patients.AnyAsync(p => p.UserID == userId);


    public async Task<bool> InsuranceExistsAsync(int insuranceId)
        => await _db.Insurances.AnyAsync(i => i.InsuranceID == insuranceId);

    public async Task<bool> DuplicateInsuranceAssignedAsync(int insuranceId)
        => await _db.Patients.AnyAsync(p => p.InsuranceID == insuranceId);

    public async Task<Patient> CreateAsync(Patient patient)
    {
        _db.Patients.Add(patient);
        await _db.SaveChangesAsync();
        return patient;
    }




    // public async Task<List<PatientDetailsDto>> GetAllPatientsAsync()
    // {
    //     // Join Patient with User via navigation property to get combined details.
    //     // Only active patients are returned — Status=false means soft-deleted.
    //     var patients = await _db.Patients
    //         .Where(p => p.Status == true)
    //         .Include(p => p.UserIDNavigator)
    //         .Include(p => p.InsuranceIDNavigator)
    //         .Select(p => new PatientDetailsDto
    //         {
    //             // Patient table
    //             PatientID   = p.PatientID,
    //             // User table
    //             // Name  = p.UserIDNavigator!.Name,
    //             Email = p.UserIDNavigator!.Email,
    //             Phone = p.UserIDNavigator!.Phone,
    //             Name = p.Name,
    //             DOB         = p.DOB,
    //             Gender      = p.Gender,
    //             Address     = p.Address,
    //             InsuranceID = p.InsuranceID,
    //             InsuranceAmount = p.InsuranceIDNavigator != null ? p.InsuranceIDNavigator.CoverageAmount : null

                
    //         })
    //         .ToListAsync();

    //     if (patients.Count == 0)
    //         throw new Exception("No patients found.");

    //     return patients;
    // }



    // public async Task<List<Patient>> GetAllPatientsAsync()
    // {
    //     return await _db.Patients
    //         .Where(p => p.Status == true)
    //         .Include(p => p.UserIDNavigator)
    //         .ToListAsync();
    // }




    // Returns all active patients — Status=false means soft-deleted, always excluded.
    public async Task<List<Patient>> GetAllPatientsAsync()
    {
        return await _db.Patients
            .Where(p => p.Status == true)
            .Include(p => p.UserIDNavigator)
            .Include(p => p.InsuranceIDNavigator)
            .ToListAsync();
    }



     // Fetch patient by UserID — used to get logged-in patient's details from JWT claim.
    public async Task<Patient?> GetPatientByUserIdAsync(int userId)
    {
        return await _db.Patients
            .Include(p => p.UserIDNavigator)
            .Include(p => p.InsuranceIDNavigator)
            .FirstOrDefaultAsync(p => p.UserID == userId && p.Status == true);
    }



    // Returns active patients whose Name, InsuranceID, or PatientID partially matches the term.
    public async Task<List<Patient>> SearchPatientsAsync(string term)
{
    return await _db.Patients
        .Where(p => p.Status == true &&
            (
                p.Name.Contains(term) ||
                // p.InsuranceID.ToString()!.Contains(term) ||
                p.PatientID.ToString().Contains(term)
            )
        )
        .Include(p => p.UserIDNavigator)
        // .Include(p => p.InsuranceIDNavigator)
        .ToListAsync();
}

    public async Task<Patient?> GetPatientByIdAsync(int patientId)
        => await _db.Patients.FirstOrDefaultAsync(p => p.PatientID == patientId);

    public async Task SoftDeleteAsync(Patient patient)
    {
        patient.Status = false;
        await _db.SaveChangesAsync();
    }


    public async Task<RoleOption?> GetUserRoleAsync(int userId)
    {
        return await _db.Users
            .Where(u => u.UserID == userId && u.Status)
            .Select(u => (RoleOption?)u.RoleName)
            .FirstOrDefaultAsync();
    }
    
}
