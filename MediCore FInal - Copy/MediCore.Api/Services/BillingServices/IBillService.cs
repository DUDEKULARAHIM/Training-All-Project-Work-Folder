using System;
using MediCore.Api.DTOs.BillingDtos;

namespace MediCore.Api.Services;

public interface IBillService
{
   Task<int> CreateBillAsync(CreateBillDto dto);

   /// <summary>
   /// Returns every bill (with line items) for the given patient, newest first.
   /// </summary>
   Task<List<BillSummaryDto>> GetByPatientAsync(int patientId);
}
