using MediCore.Api.DTOs.PatientDtos;
using MediCore.Api.Repositories.PatientRepo;
using MediCore.Api.Utilities;
using MediCore.Api.Utilities.Helpers;
using MediCore.Domain.Entities;
using MediCore.Domain.Enum;

namespace MediCore.Api.Services.PatientServices;

public class PatientService : IPatientService
{
    private readonly IPatientRepository _patientRepository;

    public PatientService(IPatientRepository patientRepository)
    {
        _patientRepository = patientRepository;
    }

    public async Task<int> RegisterPatientAsync(PatientRequestDto dto)
    {
         // Validate all fields before making any DB call — same pattern as UserService.
        PatientHelper.Validate(dto.Name, dto.Address, dto.DOB, dto.Gender, dto.InsuranceID);

var role = await _patientRepository.GetUserRoleAsync(dto.UserID);

    if (role != RoleOption.Patient)
    {
        // await _auditLogRepository.LogAsync(
        //     dto.UserID,
        //     "PATIENT_REGISTER_FAILED",
        //     $"UserID: {dto.UserID} — Invalid role: {role}"
        // );
        throw new ArgumentException(
            "Only users with Patient role can register as a patient."
        );
    }


        var userExists = await _patientRepository.UserExistsAsync(dto.UserID);
        if (!userExists)
            throw new ArgumentException(PatientErrorMessages.UserNotFound);

        var patientExists = await _patientRepository.PatientUserExistsAsync(dto.UserID);
        if (patientExists)
            throw new InvalidOperationException(PatientErrorMessages.PatientAlreadyRegistered);

        // DOB cannot be a future date — validated before any DB call.
        // if (dto.DOB > DateOnly.FromDateTime(DateTime.Today))
        //     throw new ArgumentException(PatientErrorMessages.DOBFutureDate);

        if (dto.InsuranceID.HasValue)
        {
            var insuranceExists = await _patientRepository.InsuranceExistsAsync(dto.InsuranceID.Value);
            if (!insuranceExists)
                throw new ArgumentException(PatientErrorMessages.InsuranceNotFound);

            var isDuplicate = await _patientRepository.DuplicateInsuranceAssignedAsync(dto.InsuranceID.Value);
            if (isDuplicate)
                throw new InvalidOperationException(PatientErrorMessages.InsuranceAlreadyAssigned);
        }

        var patient = new Patient
        {
            UserID = dto.UserID,
            Name = dto.Name,
            DOB = dto.DOB,
            Gender = dto.Gender,
            Address = dto.Address,
            InsuranceID = dto.InsuranceID,
            Status = true
        };

        var created = await _patientRepository.CreateAsync(patient);
        return created.PatientID;
    }



    // public async Task<List<PatientDetailsDto>> GetAllPatientsAsync()
    // {
    //     // Delegate to repository — no business logic needed for a simple fetch.
    //     return await _patientRepository.GetAllPatientsAsync();
    // }


    public async Task<List<PatientDetailsDto>> GetAllPatientsAsync()
    {
        var patients = await _patientRepository.GetAllPatientsAsync();

        if (patients.Count == 0)
            throw new Exception(PatientErrorMessages.PatientsNotFound);

        return patients.Select(p => new PatientDetailsDto
        {
            PatientID       = p.PatientID,
            Name            = p.Name,
            Gender          = p.Gender,
            Phone           = p.UserIDNavigator!.Phone,
            Email           = p.UserIDNavigator!.Email,
            DOB             = p.DOB,
            Address         = p.Address,
            InsuranceID     = p.InsuranceID,
            // InsuranceAmount = p.InsuranceIDNavigator != null ? p.InsuranceIDNavigator.CoverageAmount : null
        }).ToList();
    }



    //  public async Task<List<PatientDetailsDto>> GetAllPatientsAsync()
    // {
    //     var patients = await _patientRepository.GetAllPatientsAsync();

    //     if (patients.Count == 0)
    //         throw new Exception(PatientErrorMessages.PatientsNotFound);

    //     return patients.Select(p => new PatientDetailsDto
    //     {
    //         PatientID = p.PatientID,
    //         Name      = p.Name,
    //         Gender    = p.Gender,
    //         Phone     = p.UserIDNavigator!.Phone,
    //         Email     = p.UserIDNavigator!.Email,
    //         DOB       = p.DOB
    //     }).ToList();
    // }



    public async Task<PatientDetailsDto> GetMyProfileAsync(int userId)
    {
        // Fetch patient using UserID extracted from JWT claim.
        var patient = await _patientRepository.GetPatientByUserIdAsync(userId);
        if (patient == null)
            throw new KeyNotFoundException(PatientErrorMessages.PatientNotFound);

        return new PatientDetailsDto
        {
            PatientID = patient.PatientID,
            Name      = patient.Name,
            Gender    = patient.Gender,
            Phone     = patient.UserIDNavigator!.Phone,
            Email     = patient.UserIDNavigator!.Email,
            DOB       = patient.DOB,
            // Insurance fields — null if no insurance is linked to this patient.
            InsuranceID     = patient.InsuranceID,
            // InsuranceAmount = patient.InsuranceIDNavigator?.CoverageAmount
        };
    }



    public async Task<PagedResult<PatientDetailsDto>> SearchPatientsAsync(PatientSearchDto request)
    {
        var term = string.IsNullOrWhiteSpace(request.Search) ? string.Empty : request.Search.Trim();

        List<Patient> allMatches;
        if (string.IsNullOrWhiteSpace(term))
            allMatches = await _patientRepository.GetAllPatientsAsync();
        else
            allMatches = await _patientRepository.SearchPatientsAsync(term);

        // Pagination logic lives in the service — not the repository.
        var totalCount = allMatches.Count;
        var paged = allMatches
            .OrderBy(p => p.PatientID)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToList();

         
        // Map entity → DTO in the service layer.
        var data = paged.Select(p => new PatientDetailsDto
        {
            PatientID       = p.PatientID,
            Name            = p.Name,
            Gender          = p.Gender,
            Phone           = p.UserIDNavigator!.Phone,
            Email           = p.UserIDNavigator!.Email,
            DOB             = p.DOB,
            Address         = p.Address,
            InsuranceID     = p.InsuranceID
           // InsuranceAmount = p.InsuranceIDNavigator != null ? p.InsuranceIDNavigator.CoverageAmount : null
        }).ToList();

        return new PagedResult<PatientDetailsDto>
        {
            Data       = data,
            TotalCount = totalCount,
            // Page       = request.Page,
            // PageSize   = request.PageSize
        };
    }


     public async Task<PatientDeleteResponseDto> DeletePatientAsync(int patientId)
    {
        var patient = await _patientRepository.GetPatientByIdAsync(patientId);
        if (patient == null)
            throw new KeyNotFoundException(PatientErrorMessages.PatientNotFound);

        if (patient.Status == false)
            throw new InvalidOperationException(PatientErrorMessages.PatientAlreadyDeleted);

        await _patientRepository.SoftDeleteAsync(patient);

        return new PatientDeleteResponseDto
        {
            PatientID = patientId,
            Message   = $"PatientID {patientId} deleted successfully."
        };
    } 
}
