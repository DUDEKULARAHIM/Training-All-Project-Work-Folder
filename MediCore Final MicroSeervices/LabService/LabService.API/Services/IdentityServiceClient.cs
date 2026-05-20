using System.Net.Http.Headers;
using System.Net.Http.Json;
using LabService.API.DTOs;

namespace LabService.API.Services;

public class IdentityServiceClient : IIdentityServiceClient
{
    private readonly HttpClient _httpClient;
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly Dictionary<string, UserResponseDto?> _cache = new();

    public IdentityServiceClient(HttpClient httpClient, IHttpContextAccessor httpContextAccessor)
    {
        _httpClient          = httpClient;
        _httpContextAccessor = httpContextAccessor;
    }

    public async Task<UserResponseDto?> GetUserByIdAsync(string? userId)
    {
        if (string.IsNullOrWhiteSpace(userId))
            return null;

        if (_cache.TryGetValue(userId, out var cached))
            return cached;

        var request = new HttpRequestMessage(HttpMethod.Get, $"api/User/{userId}");

        var authHeader = _httpContextAccessor.HttpContext?.Request.Headers.Authorization.ToString();
        if (!string.IsNullOrEmpty(authHeader) &&
            AuthenticationHeaderValue.TryParse(authHeader, out var parsed))
        {
            request.Headers.Authorization = parsed;
        }

        try
        {
            var response = await _httpClient.SendAsync(request);
            if (!response.IsSuccessStatusCode)
            {
                _cache[userId] = null;
                return null;
            }

            var user = await response.Content.ReadFromJsonAsync<UserResponseDto>();
            _cache[userId] = user;
            return user;
        }
        catch
        {
            _cache[userId] = null;
            return null;
        }
    }
}
