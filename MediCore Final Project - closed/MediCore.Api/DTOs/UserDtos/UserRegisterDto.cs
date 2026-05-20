using System;

namespace MediCore.Api.DTOs.UserDtos;


using System;
using System.ComponentModel.DataAnnotations;
using global::MediCore.Domain.Enum;
using MediCore.Domain.Enum;

public class UserRegisterDto
{
    [Required]
    public string Name { get; set; }

    [Required, EmailAddress]
    public string Email { get; set; }

    [Required]
    public string Password { get; set; }

    [Required]
    public RoleOption RoleName { get; set; }

    public string? Phone { get; set; }
}
