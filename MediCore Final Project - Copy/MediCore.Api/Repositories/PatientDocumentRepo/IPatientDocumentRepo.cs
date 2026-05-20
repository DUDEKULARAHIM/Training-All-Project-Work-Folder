// using System;
// using MediCore.Domain.Entities;

// namespace MediCore.Api.Repositories.PatientDocumentRepo;

// public interface IPatientDocumentRepo
// {

//     Task<bool> PatientExistsAsync(int patientId);
//     Task<PatientDocument> CreateAsync(PatientDocument document);

//     Task<List<PatientDocument>> GetByPatientIdAsync(int patientId);
//     Task<PatientDocument?> GetByIdAsync(int documentId);
//     Task UpdateAsync(PatientDocument document);
// }




// using MediCore.Domain.Entities;

// namespace MediCore.Api.Repositories.PatientDocumentRepo;

// public interface IPatientDocumentRepo
// {
//     Task<bool> PatientExistsAsync(int patientId);
//     Task<PatientDocument> CreateAsync(PatientDocument document);
//     Task<List<PatientDocument>> GetByPatientIdAsync(int patientId);
//     Task<PatientDocument?> GetByIdAsync(int documentId);
//     Task UpdateAsync(PatientDocument document);
// }








using MediCore.Domain.Entities;

namespace MediCore.Api.Repositories.PatientDocumentRepo;

public interface IPatientDocumentRepo
{
    Task<bool> PatientExistsAsync(int patientId);
    Task<PatientDocument> CreateAsync(PatientDocument document);
    Task<List<PatientDocument>> GetByPatientIdAsync(int patientId);
    Task<List<PatientDocument>> GetDownloadableByPatientIdAsync(int patientId);
    Task<PatientDocument?> GetByIdAsync(int documentId);
    Task UpdateAsync(PatientDocument document);
}