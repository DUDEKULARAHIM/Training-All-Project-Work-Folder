// using System;
// using MediCore.Api.DTOs.PatientDtos;

// namespace MediCore.Api.Services.PatientDocumentServices;

// public interface IPatientDocumentService
// {

//     Task<PatientDocumentResponseDto> UploadDocumentAsync(int patientId, PatientDocumentRequestDto dto);
//     Task<List<PatientDocumentDetailsDto>> GetDocumentsByPatientAsync(int patientId);
//     Task<(byte[] fileBytes, string fileName, string contentType)> DownloadDocumentAsync(int documentId);
//     Task<PatientDocumentDetailsDto> VerifyDocumentAsync(int patientId, int documentId);
// }




// using MediCore.Api.DTOs.PatientDtos;

// namespace MediCore.Api.Services.PatientDocumentServices;

// public interface IPatientDocumentService
// {
//     Task<PatientDocumentResponseDto> UploadDocumentAsync(int patientId, PatientDocumentRequestDto dto);
//     Task<List<PatientDocumentDetailsDto>> GetDocumentsByPatientAsync(int patientId);
//         Task<List<PatientDocumentDetailsDto>> GetDownloadableDocumentsByPatientAsync(int patientId);

//     Task<(byte[] fileBytes, string fileName, string contentType)> DownloadDocumentAsync(int documentId);
//     Task<PatientDocumentDetailsDto> VerifyDocumentAsync(int patientId, int documentId);
// }



using MediCore.Api.DTOs.PatientDtos;

namespace MediCore.Api.Services.PatientDocumentServices;

public interface IPatientDocumentService
{
    Task<PatientDocumentResponseDto> UploadDocumentAsync(int patientId, PatientDocumentRequestDto dto);
    Task<List<PatientDocumentDetailsDto>> GetDocumentsByPatientAsync(int patientId);
    Task<(byte[] fileBytes, string fileName, string contentType)> DownloadDocumentAsync(int patientId);
    Task<PatientDocumentDetailsDto> VerifyDocumentAsync(int patientId, int documentId);
}