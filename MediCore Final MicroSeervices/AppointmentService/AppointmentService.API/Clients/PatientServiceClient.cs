using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace AppointmentService.API.Clients;

// This interface defines what our PatientServiceClient can do.
// Using an interface makes it easy to swap or mock in tests.
public interface IPatientServiceClient
{
    // Calls the PatientService API and returns the PatientID for a given userId.
    // Returns null if the patient is not found or the call fails.
    Task<string?> GetPatientIdAsync(string userId, string bearerToken);
}

public class PatientServiceClient : IPatientServiceClient
{
    // HttpClient is the built-in .NET class used to make HTTP requests to other services.
    // It is injected automatically by the framework (registered in Program.cs).
    private readonly HttpClient _httpClient;

    // JsonSerializerOptions tells the JSON parser to ignore casing differences.
    // e.g. "patientID" and "PatientID" will both match the same property.
    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public PatientServiceClient(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<string?> GetPatientIdAsync(string userId, string bearerToken)
    {
        // Build the GET request to: /api/Patient/{userId}
        // e.g. GET http://localhost:5000/api/Patient/abc-123
        var request = new HttpRequestMessage(HttpMethod.Get, $"/api/Patient/{userId}");

        // Attach the user's JWT token so PatientService knows who is calling.
        // This is the same token the user sent to AppointmentService.
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

        // Send the request and wait for the response.
        var response = await _httpClient.SendAsync(request);

        // If PatientService returned an error (e.g. 404 Not Found), return null.
        if (!response.IsSuccessStatusCode)
            return null;

        // Read the response body as a JSON string.
        var json = await response.Content.ReadAsStringAsync();

        // PatientService wraps its response like:
        // { "success": true, "data": { "patientID": "abc-123", ... } }
        // We deserialize it into our helper class to extract the patientID.
        var wrapper = JsonSerializer.Deserialize<PatientApiResponse>(json, _jsonOptions);

        // Return the patientID from inside the "data" object.
        return wrapper?.Data?.PatientID;
    }
}

// Represents the top-level JSON response from PatientService.
// { "success": true, "data": { ... } }
file class PatientApiResponse
{
    public PatientData? Data { get; set; }
}

// Represents the "data" object inside the response.
// { "patientID": "abc-123", ... }
file class PatientData
{
    // [JsonPropertyName] tells the deserializer to map the JSON key "patientID"
    // to this C# property, even though the names look similar.
    [JsonPropertyName("patientID")]
    public string? PatientID { get; set; }
}
