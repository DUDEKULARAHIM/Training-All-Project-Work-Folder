using Emr.API.DTOs;

namespace Emr.API.Services;

public interface IIdentityClient
{
    Task<UserDto?> GetUserByIdAsync(string userId);
}
