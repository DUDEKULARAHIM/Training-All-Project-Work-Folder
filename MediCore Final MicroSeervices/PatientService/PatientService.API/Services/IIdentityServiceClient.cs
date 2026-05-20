using PatientService.API.DTOs;

namespace PatientService.API.Services;

public interface IIdentityServiceClient
{
    Task<IdentityUserDto?> GetUserByIdAsync(string userId);
}
