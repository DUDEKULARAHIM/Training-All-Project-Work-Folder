using MediCore.Api.DTOs.MedicineDtos;
using MediCore.Api.Services.MedicineServices;
using MediCore.Domain.Enum;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
[Authorize(Roles = $"{nameof(RoleOption.Admin)},{nameof(RoleOption.Pharmacist)}")]
public class MedicineController : ControllerBase
{
    private readonly IMedicineService _service;

    public MedicineController(IMedicineService service)
    {
        _service = service;
    }

    // GET api/v1/Medicine?search=para&activeOnly=true
    [HttpGet]
    [ProducesResponseType(typeof(List<MedicineResponseDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] bool activeOnly = false)
    {
        var list = await _service.GetAllAsync(search, activeOnly);
        return Ok(list);
    }

    // GET api/v1/Medicine/low-stock?threshold=5
    [HttpGet("low-stock")]
    [ProducesResponseType(typeof(List<MedicineResponseDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLowStock([FromQuery] int threshold = 5)
    {
        if (threshold < 0)
            return BadRequest(new { error = "Threshold must be >= 0." });

        var list = await _service.GetLowStockAsync(threshold);
        return Ok(list);
    }

    // GET api/v1/Medicine/{id}
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(MedicineResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id)
    {
        try { return Ok(await _service.GetByIdAsync(id)); }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    // POST api/v1/Medicine
    [HttpPost]
    [ProducesResponseType(typeof(MedicineResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create([FromBody] MedicineRequestDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try
        {
            var created = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.MedicineID }, created);
        }
        catch (ArgumentException ex)         { return BadRequest(new { error = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { error = ex.Message }); }
    }

    // PUT api/v1/Medicine/{id}
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(MedicineResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Update(int id, [FromBody] MedicineRequestDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try { return Ok(await _service.UpdateAsync(id, dto)); }
        catch (KeyNotFoundException ex)      { return NotFound(new { error = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { error = ex.Message }); }
    }

    // POST api/v1/Medicine/{id}/adjust-stock?delta=20  (positive = add, negative = remove)
    [HttpPost("{id:int}/adjust-stock")]
    [ProducesResponseType(typeof(MedicineResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AdjustStock(int id, [FromQuery] int delta)
    {
        if (delta == 0) return BadRequest(new { error = "Delta cannot be zero." });

        try { return Ok(await _service.AdjustStockAsync(id, delta)); }
        catch (KeyNotFoundException ex)      { return NotFound(new { error = ex.Message }); }
        catch (InvalidOperationException ex) { return BadRequest(new { error = ex.Message }); }
    }

    // DELETE api/v1/Medicine/{id}  — soft delete, sets Status = false
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Deactivate(int id)
    {
        try { await _service.DeactivateAsync(id); return NoContent(); }
        catch (KeyNotFoundException ex)      { return NotFound(new { error = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { error = ex.Message }); }
    }
}
