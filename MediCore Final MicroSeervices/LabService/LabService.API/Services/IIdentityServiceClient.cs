using LabService.API.DTOs;

namespace LabService.API.Services;

public interface IIdentityServiceClient
{
    Task<UserResponseDto?> GetUserByIdAsync(string? userId);
}
