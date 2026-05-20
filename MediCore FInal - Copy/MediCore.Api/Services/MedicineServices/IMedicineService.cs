using MediCore.Api.DTOs.MedicineDtos;

namespace MediCore.Api.Services.MedicineServices;

public interface IMedicineService
{
    Task<List<MedicineResponseDto>> GetAllAsync(string? search, bool activeOnly);
    Task<MedicineResponseDto> GetByIdAsync(int medicineId);
    Task<MedicineResponseDto> CreateAsync(MedicineRequestDto dto);
    Task<MedicineResponseDto> UpdateAsync(int medicineId, MedicineRequestDto dto);
    Task<MedicineResponseDto> AdjustStockAsync(int medicineId, int delta);
    Task DeactivateAsync(int medicineId);
    Task<List<MedicineResponseDto>> GetLowStockAsync(int threshold);
}
