using MediCore.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Api.Repositories.MedicineRepo;

public class MedicineRepository : IMedicineRepository
{
    private readonly MediCoreDbContext _context;

    public MedicineRepository(MediCoreDbContext context)
    {
        _context = context;
    }

    public async Task<List<Medicine>> GetAllAsync(string? search, bool activeOnly)
    {
        var query = _context.Medicines.AsQueryable();

        if (activeOnly)
            query = query.Where(m => m.Status);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(m =>
                m.Name.ToLower().Contains(term) ||
                m.Type.ToLower().Contains(term));
        }

        return await query.OrderBy(m => m.Name).ToListAsync();
    }

    public Task<Medicine?> GetByIdAsync(int medicineId)
        => _context.Medicines.FirstOrDefaultAsync(m => m.MedicineID == medicineId);

    public Task<Medicine?> GetByNameAsync(string name)
        => _context.Medicines.FirstOrDefaultAsync(m =>
            m.Name.ToLower() == name.ToLower());

    public async Task<Medicine> AddAsync(Medicine medicine)
    {
        _context.Medicines.Add(medicine);
        await _context.SaveChangesAsync();
        return medicine;
    }

    public async Task UpdateAsync(Medicine medicine)
    {
        _context.Medicines.Update(medicine);
        await _context.SaveChangesAsync();
    }

    public Task<List<Medicine>> GetLowStockAsync(int threshold)
        => _context.Medicines
            .Where(m => m.Status && m.Stock <= threshold)
            .OrderBy(m => m.Stock)
            .ToListAsync();
}
