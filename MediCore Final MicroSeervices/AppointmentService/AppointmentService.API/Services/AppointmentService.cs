using System;
using System.Security.Claims;
using AppointmentLibrary.Entities;
using AppointmentLibrary.Enums;
using AppointmentLibrary.Repository;
using AppointmentService.API.Clients;
using AppointmentService.API.DTOs;
using AutoMapper;

namespace AppointmentService.API.Services;

public class AppointmentService : IAppointmentService
{
    private readonly IAppointmentRepository _appointmentRepository;
    private readonly IScheduleRepository _scheduleRepository;
    private readonly IPatientServiceClient _patientServiceClient;
    private readonly IIdentityServiceClient _identityServiceClient;
    private readonly IMapper _mapper;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public AppointmentService(
        IAppointmentRepository appointmentRepository,
        IScheduleRepository scheduleRepository,
        IPatientServiceClient patientServiceClient,
        IIdentityServiceClient identityServiceClient,
        IMapper mapper,
        IHttpContextAccessor httpContextAccessor)
    {
        _appointmentRepository = appointmentRepository;
        _scheduleRepository    = scheduleRepository;
        _patientServiceClient  = patientServiceClient;
        _identityServiceClient = identityServiceClient;
        _mapper                = mapper;
        _httpContextAccessor   = httpContextAccessor;
    }

    private string GetUserIdFromToken()
    {
        return _httpContextAccessor.HttpContext!.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    }

    private string GetBearerToken()
    {
        var authHeader = _httpContextAccessor.HttpContext!.Request.Headers.Authorization.ToString();
        return authHeader.StartsWith("Bearer ") ? authHeader["Bearer ".Length..] : string.Empty;
    }

    public async Task<AppointmentResponseDto> BookAsync(BookAppointmentRequestDto dto)
    {
        // 1. Check slot is available
        var slot = await _scheduleRepository.GetSlotAsync(dto.DoctorID, dto.Date, dto.Time);
        if (slot is null)
            throw new InvalidOperationException("Selected slot is not available.");

        // 2. Map DTO to entity and set PatientID from token
        var appointment = _mapper.Map<Appointment>(dto);
        appointment.PatientID = GetUserIdFromToken();
        appointment.Schedule  = slot;

        // 3. Save appointment
        await _appointmentRepository.AddAsync(appointment);

        // 4. Mark slot as booked
        slot.Availability = AppointmentLibrary.Enums.AvailabilityStatus.Booked;
        await _scheduleRepository.UpdateAsync(slot);

        return _mapper.Map<AppointmentResponseDto>(appointment);
    }

    public async Task<IEnumerable<AppointmentResponseDto>> GetMyAppointmentsAsync()
    {
        var userId = GetUserIdFromToken();
        var role   = _httpContextAccessor.HttpContext!.User.FindFirstValue(ClaimTypes.Role);

        IEnumerable<Appointment> appointments;

        if (role == nameof(RoleOption.Patient))
        {
            var token     = GetBearerToken();
            var patientId = await _patientServiceClient.GetPatientIdAsync(userId, token)
                ?? throw new InvalidOperationException("Patient profile not found for this user.");

            appointments = await _appointmentRepository.GetByPatientIdAsync(patientId);
        }
        else if (role == nameof(RoleOption.Doctor))
        {
            appointments = await _appointmentRepository.GetByDoctorIdAsync(userId);
        }
        else if(role == nameof(RoleOption.Admin))
        {
            appointments = await _appointmentRepository.GetAllAppointments();
        }
        else
        {
            throw new InvalidOperationException("This endpoint is only available for Patients and Doctors.");
        }

        var token2      = GetBearerToken();
        var appointList = appointments.ToList();
        var dtos        = _mapper.Map<List<AppointmentResponseDto>>(appointList);

        var enrichTasks = appointList.Select((a, i) => EnrichWithUsersAsync(dtos[i], a, token2));
        await Task.WhenAll(enrichTasks);

        return dtos;
    }

    public async Task<AppointmentResponseDto?> GetByIdAsync(Guid appointmentId)
    {
        var appointment = await _appointmentRepository.GetByIdAsync(appointmentId);
        if (appointment is null) return null;

        var dto = _mapper.Map<AppointmentResponseDto>(appointment);
        await EnrichWithUsersAsync(dto, appointment, GetBearerToken());
        return dto;
    }

    private async Task EnrichWithUsersAsync(AppointmentResponseDto dto, Appointment appointment, string bearerToken)
    {
        var patientTask = _identityServiceClient.GetUserAsync(appointment.PatientID, bearerToken);
        var doctorTask  = _identityServiceClient.GetUserAsync(appointment.DoctorID, bearerToken);
        await Task.WhenAll(patientTask, doctorTask);
        dto.Patient = patientTask.Result;
        dto.Doctor  = doctorTask.Result;
    }

    public async Task<bool> RescheduleAsync(Guid appointmentId, RescheduleRequestDto dto)
    {
        var appointment = await _appointmentRepository.GetByIdAsync(appointmentId);
        if (appointment is null) return false;

        var role = _httpContextAccessor.HttpContext!.User.FindFirstValue(ClaimTypes.Role);

        // Admins can reschedule any appointment; patients can only reschedule their own.
        if (role != nameof(RoleOption.Admin) && appointment.PatientID != GetUserIdFromToken())
            throw new UnauthorizedAccessException("You can only reschedule your own appointments.");

        // 1. Free old slot
        var oldSlot = await _scheduleRepository.GetSlotAsync(appointment.DoctorID, appointment.Date, appointment.Time);
        if (oldSlot is not null)
        {
            oldSlot.Availability = AvailabilityStatus.Available;
            await _scheduleRepository.UpdateAsync(oldSlot);
        }

        // 2. Check new slot is available
        var newSlot = await _scheduleRepository.GetSlotAsync(appointment.DoctorID, dto.NewDate, dto.NewTime);
        if (newSlot is null)
            throw new InvalidOperationException("New slot is not available.");

        // 3. Update appointment
        appointment.Date   = dto.NewDate;
        appointment.Time   = dto.NewTime;
        appointment.Status = AppointmentStatus.Pending;
        await _appointmentRepository.UpdateAsync(appointment);

        // 4. Mark new slot as booked
        newSlot.Availability = AvailabilityStatus.Booked;
        await _scheduleRepository.UpdateAsync(newSlot);

        return true;
    }

    public async Task<bool> CancelAsync(Guid appointmentId)
    {
        // Step 1: Find the appointment
        var appointment = await _appointmentRepository.GetByIdAsync(appointmentId);
        if (appointment is null) return false;

        // Step 2: Get the current user's ID and role from the token
        var userId = GetUserIdFromToken();
        var role   = _httpContextAccessor.HttpContext!.User.FindFirstValue(ClaimTypes.Role);

        // Step 3: If the user is a Patient, verify they own this appointment
        if (role == nameof(RoleOption.Patient))
        {
            var token = GetBearerToken();

            // Fetch the patient profile linked to this user
            var patientId = await _patientServiceClient.GetPatientIdAsync(userId, token);

            // If no patient profile was found, we cannot verify ownership — block the request
            if (patientId is null)
                throw new InvalidOperationException("Patient profile not found for this user.");

            // If the appointment belongs to a different patient, block the request
            if (appointment.PatientID != patientId)
                throw new UnauthorizedAccessException("You can only cancel your own appointments.");
            
            // If we reach here, the patient owns this appointment — allow cancellation
        }
        // If the user is a Doctor (or Admin), skip ownership check and allow cancellation

        // Step 4: Free the schedule slot so it becomes available again
        var slot = await _scheduleRepository.GetSlotAsync(appointment.DoctorID, appointment.Date, appointment.Time);
        if (slot is not null)
        {
            slot.Availability = AvailabilityStatus.Available;
            await _scheduleRepository.UpdateAsync(slot);
        }

        // Step 5: Mark the appointment as cancelled and save
        appointment.Status = AppointmentStatus.Cancelled;
        await _appointmentRepository.UpdateAsync(appointment);
        return true;
    }

    public async Task<bool> CompleteAsync(Guid appointmentId)
    {
        var appointment = await _appointmentRepository.GetByIdAsync(appointmentId);
        if (appointment is null) return false;

        // Only the doctor of this appointment can mark it complete
        if (appointment.DoctorID != GetUserIdFromToken())
            throw new UnauthorizedAccessException("You can only complete your own appointments.");

        appointment.Status = AppointmentStatus.Completed;
        await _appointmentRepository.UpdateAsync(appointment);
        return true;
    }

    public async Task<bool> DeleteAsync(Guid appointmentId)
    {
        var appointment = await _appointmentRepository.GetByIdAsync(appointmentId);
        if (appointment is null) return false;

        // Free the slot so it becomes bookable again.
        var slot = await _scheduleRepository.GetSlotAsync(appointment.DoctorID, appointment.Date, appointment.Time);
        if (slot is not null)
        {
            slot.Availability = AvailabilityStatus.Available;
            await _scheduleRepository.UpdateAsync(slot);
        }

        await _appointmentRepository.DeleteAsync(appointment);
        return true;
    }
}
