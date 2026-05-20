using System;
using System.Security.Claims;
using AppointmentLibrary.Entities;
using AppointmentLibrary.Enums;
using AppointmentLibrary.Repository;
using AppointmentService.API.DTOs;
using AutoMapper;

namespace AppointmentService.API.Services;

public class Scheduleservice:IScheduleService
{
    private readonly IScheduleRepository _scheduleRepository;
    private readonly IMapper _mapper;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public Scheduleservice(IScheduleRepository scheduleRepository, IMapper mapper, IHttpContextAccessor httpContextAccessor)
    {
        _scheduleRepository  = scheduleRepository;
        _mapper              = mapper;
        _httpContextAccessor = httpContextAccessor;
    }

    private string GetDoctorIdFromToken()
    {
        return _httpContextAccessor.HttpContext!.User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    }

    public async Task CreateSlotsAsync(CreateScheduleRequestDto dto)
    {
        var doctorId = GetDoctorIdFromToken();

        foreach (var timeSlot in dto.TimeSlots)
        {
            var schedule = new Schedule
            {
                ScheduleID   = Guid.NewGuid(),
                DoctorID     = doctorId,
                Date         = dto.Date,
                TimeSlot     = timeSlot,
                Availability = AvailabilityStatus.Available,
                CreatedAt    = DateTime.UtcNow
            };

            await _scheduleRepository.AddAsync(schedule);
        }
    }

    public async Task<IEnumerable<ScheduleResponseDto>> GetAvailableSlotsAsync(string doctorId, DateOnly date)
    {
        var slots = await _scheduleRepository.GetAvailableSlotsByDoctorAsync(doctorId, date);
        return _mapper.Map<IEnumerable<ScheduleResponseDto>>(slots);
    }
}
