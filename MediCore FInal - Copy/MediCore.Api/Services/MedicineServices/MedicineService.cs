using MediCore.Api.DTOs.MedicineDtos;
using MediCore.Api.Repositories.MedicineRepo;
using MediCore.Domain.Entities;

namespace MediCore.Api.Services.MedicineServices;

public class MedicineService : IMedicineService
{
    // Same threshold the dispense flow uses (DispenseService.LowStockThreshold).
    private const int LowStockThreshold = 5;

    private readonly IMedicineRepository _repo;

    public MedicineService(IMedicineRepository repo)
    {
        _repo = repo;
    }

    public async Task<List<MedicineResponseDto>> GetAllAsync(string? search, bool activeOnly)
    {
        var list = await _repo.GetAllAsync(search, activeOnly);
        return list.Select(ToDto).ToList();
    }

    public async Task<MedicineResponseDto> GetByIdAsync(int medicineId)
    {
        var med = await _repo.GetByIdAsync(medicineId)
                  ?? throw new KeyNotFoundException("Medicine not found.");
        return ToDto(med);
    }

    public async Task<MedicineResponseDto> CreateAsync(MedicineRequestDto dto)
    {
        if (dto.ExpiryDate.Date < DateTime.UtcNow.Date)
            throw new ArgumentException("Expiry date cannot be in the past.");

        var existing = await _repo.GetByNameAsync(dto.Name);
        if (existing != null)
            throw new InvalidOperationException($"A medicine named '{dto.Name}' already exists.");

        var med = new Medicine
        {
            Name       = dto.Name.Trim(),
            Type       = dto.Type.Trim(),
            Stock      = dto.Stock,
            ExpiryDate = dto.ExpiryDate,
            Status     = dto.Status
        };

        med = await _repo.AddAsync(med);
        return ToDto(med);
    }

    public async Task<MedicineResponseDto> UpdateAsync(int medicineId, MedicineRequestDto dto)
    {
        var med = await _repo.GetByIdAsync(medicineId)
                  ?? throw new KeyNotFoundException("Medicine not found.");

        // If renaming, ensure no other row owns the new name.
        if (!string.Equals(med.Name, dto.Name.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            var clash = await _repo.GetByNameAsync(dto.Name);
            if (clash != null && clash.MedicineID != med.MedicineID)
                throw new InvalidOperationException($"A medicine named '{dto.Name}' already exists.");
        }

        med.Name       = dto.Name.Trim();
        med.Type       = dto.Type.Trim();
        med.Stock      = dto.Stock;
        med.ExpiryDate = dto.ExpiryDate;
        med.Status     = dto.Status;

        await _repo.UpdateAsync(med);
        return ToDto(med);
    }

    // Used by Pharmacist to add/remove individual units (e.g. receive a delivery).
    public async Task<MedicineResponseDto> AdjustStockAsync(int medicineId, int delta)
    {
        var med = await _repo.GetByIdAsync(medicineId)
                  ?? throw new KeyNotFoundException("Medicine not found.");

        if (med.Stock + delta < 0)
            throw new InvalidOperationException("Adjustment would result in negative stock.");

        med.Stock += delta;
        await _repo.UpdateAsync(med);
        return ToDto(med);
    }

    public async Task DeactivateAsync(int medicineId)
    {
        var med = await _repo.GetByIdAsync(medicineId)
                  ?? throw new KeyNotFoundException("Medicine not found.");
        if (!med.Status)
            throw new InvalidOperationException("Medicine is already inactive.");

        med.Status = false;
        await _repo.UpdateAsync(med);
    }

    public async Task<List<MedicineResponseDto>> GetLowStockAsync(int threshold)
    {
        var list = await _repo.GetLowStockAsync(threshold);
        return list.Select(ToDto).ToList();
    }

    private static MedicineResponseDto ToDto(Medicine m) => new()
    {
        MedicineID = m.MedicineID,
        Name       = m.Name,
        Type       = m.Type,
        Stock      = m.Stock,
        ExpiryDate = m.ExpiryDate,
        Status     = m.Status,
        IsLowStock = m.Stock <= LowStockThreshold,
        IsExpired  = m.ExpiryDate.Date < DateTime.UtcNow.Date
    };
}
