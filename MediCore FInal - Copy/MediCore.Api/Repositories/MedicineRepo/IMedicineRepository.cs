using MediCore.Domain.Entities;

namespace MediCore.Api.Repositories.MedicineRepo;

public interface IMedicineRepository
{
    Task<List<Medicine>> GetAllAsync(string? search, bool activeOnly);
    Task<Medicine?> GetByIdAsync(int medicineId);
    Task<Medicine?> GetByNameAsync(string name);
    Task<Medicine> AddAsync(Medicine medicine);
    Task UpdateAsync(Medicine medicine);
    Task<List<Medicine>> GetLowStockAsync(int threshold);
}
