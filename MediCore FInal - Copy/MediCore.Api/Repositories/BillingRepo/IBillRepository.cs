using System;
using MediCore.Domain.Entities;

namespace MediCore.Api.Repositories.BillingRepo;

public interface IBillRepository
{
  Task<int> CreateBillAsync(Bill bill);

  /// <summary>
  /// Returns every bill (with its line items) for a given patient, newest first.
  /// </summary>
  Task<List<Bill>> GetByPatientAsync(int patientId);
}
