using System.Net.Http.Headers;
using System.Text.Json;
using AppointmentService.API.DTOs;

namespace AppointmentService.API.Clients;

public interface IIdentityServiceClient
{
    Task<UserDto?> GetUserAsync(string userId, string bearerToken);
}

public class IdentityServiceClient : IIdentityServiceClient
{
    private readonly HttpClient _httpClient;
    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public IdentityServiceClient(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<UserDto?> GetUserAsync(string userId, string bearerToken)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, $"/api/User/{userId}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

        var response = await _httpClient.SendAsync(request);
        if (!response.IsSuccessStatusCode)
            return null;

        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<UserDto>(json, _jsonOptions);
    }
}
