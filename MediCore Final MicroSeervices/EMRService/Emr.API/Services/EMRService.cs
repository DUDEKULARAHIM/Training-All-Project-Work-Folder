using System;
using System.Security.Claims;
using AutoMapper;
using Emr.API.DTOs;
using EmrLibrary.Entities;
using EmrLibrary.Repository;
using EmrLibrary.Exceptions;
using EmrLibrary.Enums;

namespace Emr.API.Services;

public class EMRService:IEMRService
{
    private readonly IEMRRepository _emrRepository;
    private readonly IPrescriptionRepository _prescriptionRepository;
    private readonly ITreatmentLogRepository _treatmentLogRepository;
    private readonly IMapper _mapper;
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly IIdentityClient _identityClient;

    public EMRService(
        IEMRRepository emrRepository,
        IPrescriptionRepository prescriptionRepository,
        ITreatmentLogRepository treatmentLogRepository,
        IMapper mapper,
        IHttpContextAccessor httpContextAccessor,
        IIdentityClient identityClient)
    {
        _emrRepository            = emrRepository;
        _prescriptionRepository   = prescriptionRepository;
        _treatmentLogRepository   = treatmentLogRepository;
        _mapper                   = mapper;
        _httpContextAccessor      = httpContextAccessor;
        _identityClient           = identityClient;
    }

    private string GetUserIdFromToken()
        => _httpContextAccessor.HttpContext!.User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    private async Task<EMRResponseDto> ToResponseAsync(EMR emr)
    {
        var dto = _mapper.Map<EMRResponseDto>(emr);

        var patientTask = _identityClient.GetUserByIdAsync(emr.PatientID);
        var doctorTask  = _identityClient.GetUserByIdAsync(emr.DoctorID);
        await Task.WhenAll(patientTask, doctorTask);

        dto.Patient = patientTask.Result;
        dto.Doctor  = doctorTask.Result;
        return dto;
    }

    // CREATE EMR — Doctor only
    public async Task<EMRResponseDto> CreateAsync(CreateEMRRequestDto dto)
    {
        var emr          = _mapper.Map<EMR>(dto);
        emr.DoctorID     = GetUserIdFromToken();

        await _emrRepository.AddAsync(emr);
        return await ToResponseAsync(emr);
    }

    // GET EMR BY ID
    public async Task<EMRResponseDto> GetByIdAsync(Guid emrId)
    {
        var emr = await _emrRepository.GetByIdAsync(emrId)
            ?? throw new EMRNotFoundException(emrId);

        return await ToResponseAsync(emr);
    }

    // GET ALL EMRs BY PATIENT
    public async Task<IEnumerable<EMRResponseDto>> GetByPatientIdAsync(string patientId)
    {
        var emrs = await _emrRepository.GetByPatientIdAsync(patientId);

        var userCache = new Dictionary<string, UserDto?>();
        var results = new List<EMRResponseDto>();
        foreach (var emr in emrs)
        {
            var dto = _mapper.Map<EMRResponseDto>(emr);
            dto.Patient = await GetUserCachedAsync(userCache, emr.PatientID);
            dto.Doctor  = await GetUserCachedAsync(userCache, emr.DoctorID);
            results.Add(dto);
        }
        return results;
    }

    private async Task<UserDto?> GetUserCachedAsync(Dictionary<string, UserDto?> cache, string userId)
    {
        if (string.IsNullOrWhiteSpace(userId))
            return null;
        if (cache.TryGetValue(userId, out var cached))
            return cached;

        var user = await _identityClient.GetUserByIdAsync(userId);
        cache[userId] = user;
        return user;
    }

    // UPDATE EMR — only the doctor who created it
    public async Task<EMRResponseDto> UpdateAsync(Guid emrId, UpdateEMRRequestDto dto)
    {
        var emr = await _emrRepository.GetByIdAsync(emrId)
            ?? throw new EMRNotFoundException(emrId);

        if (emr.DoctorID != GetUserIdFromToken())
            throw new UnauthorizedEMRAccessException();

        emr.Diagnosis     = dto.Diagnosis;
        emr.TreatmentPlan = dto.TreatmentPlan;
        emr.Status        = dto.Status;

        await _emrRepository.UpdateAsync(emr);
        return await ToResponseAsync(emr);
    }

    // ADD PRESCRIPTION — only the doctor who created the EMR
    public async Task<PrescriptionResponseDto> AddPrescriptionAsync(Guid emrId, AddPrescriptionRequestDto dto)
    {
        var emr = await _emrRepository.GetByIdAsync(emrId)
            ?? throw new EMRNotFoundException(emrId);

        if (emr.Status == EMRStatus.Closed || emr.Status == EMRStatus.Archived)
            throw new EmrServiceException("Cannot add prescription to a closed or archived EMR.");

        var prescription      = _mapper.Map<Prescription>(dto);
        prescription.EMRID    = emrId;
        prescription.DoctorID = GetUserIdFromToken();

        await _prescriptionRepository.AddAsync(prescription);
        return _mapper.Map<PrescriptionResponseDto>(prescription);
    }

    // GET PRESCRIPTIONS OF EMR
    public async Task<IEnumerable<PrescriptionResponseDto>> GetPrescriptionsAsync(Guid emrId)
    {
        var emr = await _emrRepository.GetByIdAsync(emrId)
            ?? throw new EMRNotFoundException(emrId);

        var prescriptions = await _prescriptionRepository.GetByEMRIdAsync(emrId);
        return _mapper.Map<IEnumerable<PrescriptionResponseDto>>(prescriptions);
    }

    // ADD TREATMENT LOG — Nurse only
    public async Task<TreatmentLogResponseDto> AddTreatmentLogAsync(Guid emrId, AddTreatmentLogRequestDto dto)
    {
        var emr = await _emrRepository.GetByIdAsync(emrId)
            ?? throw new EMRNotFoundException(emrId);

        if (emr.Status == EMRStatus.Archived)
            throw new EmrServiceException("Cannot add treatment log to an archived EMR.");

        var log      = _mapper.Map<TreatmentLog>(dto);
        log.EMRID    = emrId;
        log.NurseID  = GetUserIdFromToken();

        await _treatmentLogRepository.AddAsync(log);
        return _mapper.Map<TreatmentLogResponseDto>(log);
    }

    // GET TREATMENT LOGS OF EMR
    public async Task<IEnumerable<TreatmentLogResponseDto>> GetTreatmentLogsAsync(Guid emrId)
    {
        var emr = await _emrRepository.GetByIdAsync(emrId)
            ?? throw new EMRNotFoundException(emrId);

        var logs = await _treatmentLogRepository.GetByEMRIdAsync(emrId);
        return _mapper.Map<IEnumerable<TreatmentLogResponseDto>>(logs);
    }
}
