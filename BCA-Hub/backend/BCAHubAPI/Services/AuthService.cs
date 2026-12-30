using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BCAHubAPI.Configurations;
using BCAHubAPI.Data;
using BCAHubAPI.DTOs;
using BCAHubAPI.Interfaces;
using BCAHubAPI.Models;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;

namespace BCAHubAPI.Services;

public class AuthService : IAuthService
{
    private readonly MongoDbContext _context;
    private readonly JwtSettings _jwt;

    public AuthService(MongoDbContext context, IOptions<JwtSettings> jwt)
    {
        _context = context;
        _jwt = jwt.Value;
    }

    public async Task<AuthResult> RegisterAsync(RegisterDto dto)
    {
        try
        {
        dto.Email = (dto.Email ?? string.Empty).Trim().ToLowerInvariant();
        dto.Name = (dto.Name ?? string.Empty).Trim();
        dto.RollNumber = (dto.RollNumber ?? string.Empty).Trim();
        dto.Semester = (dto.Semester ?? string.Empty).Trim();
        dto.Password = (dto.Password ?? string.Empty).Trim();

        if (string.IsNullOrWhiteSpace(dto.Name) ||
            string.IsNullOrWhiteSpace(dto.Email) ||
            string.IsNullOrWhiteSpace(dto.Password))
        {
            return new AuthResult { Success = false, Message = "Name, email and password are required" };
        }

        var existingUser = await _context.Users
            .Find(x => x.Email == dto.Email)
            .Project(u => new { u.Id })
            .FirstOrDefaultAsync();

        if (existingUser != null)
        {
            return new AuthResult { Success = false, Message = "User already exists" };
        }

        var user = new User
        {
            Name = dto.Name,
            Email = dto.Email,
            RollNumber = dto.RollNumber,
            Semester = dto.Semester,
            Role = "Student",
            IsBlocked = false,
            CreatedAt = DateTime.UtcNow,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password, workFactor: 10)
        };

        await _context.Users.InsertOneAsync(user);

        var token = GenerateJwtToken(user);

        return new AuthResult
        {
            Success = true,
            Message = "User registered successfully",
            Token = token,
            User = new
            {
                user.Id,
                user.Name,
                user.Email,
                user.RollNumber,
                user.Semester,
                role = string.IsNullOrWhiteSpace(user.Role) ? "Student" : user.Role
            }
        };
        }
        catch (Exception ex)
        {
            return new AuthResult { Success = false, Message = $"An error occurred: {ex.Message}" };
        }
    }

    public async Task<AuthResult> LoginAsync(LoginDto dto)
    {
        try
        {
        dto.Email = (dto.Email ?? string.Empty).Trim().ToLowerInvariant();
        dto.Password = (dto.Password ?? string.Empty).Trim();

        // Project only the fields needed for login (skips large Avatar/About fields)
        var user = await _context.Users
            .Find(x => x.Email == dto.Email)
            .Project(u => new User
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                RollNumber = u.RollNumber,
                Semester = u.Semester,
                Role = u.Role,
                IsBlocked = u.IsBlocked,
                PasswordHash = u.PasswordHash
            })
            .FirstOrDefaultAsync();

        if (user == null || string.IsNullOrEmpty(user.PasswordHash))
        {
            return new AuthResult { Success = false, Message = "Invalid email or password" };
        }

        // Run CPU-bound BCrypt verification on thread pool to avoid blocking ASP.NET request threads
        var hash = user.PasswordHash.Trim();
        var passwordValid = await Task.Run(() => BCrypt.Net.BCrypt.Verify(dto.Password, hash));
        if (!passwordValid)
        {
            return new AuthResult { Success = false, Message = "Invalid email or password" };
        }

        if (user.IsBlocked)
        {
            return new AuthResult { Success = false, Message = "Your account has been blocked by the administrator" };
        }

        var role = string.IsNullOrWhiteSpace(user.Role) ? "Student" : user.Role;
        var token = GenerateJwtToken(user);

        return new AuthResult
        {
            Success = true,
            Message = "Login successful",
            Token = token,
            User = new
            {
                user.Id,
                user.Name,
                user.Email,
                user.RollNumber,
                user.Semester,
                role
            }
        };
        }
        catch (Exception ex)
        {
            return new AuthResult { Success = false, Message = $"An error occurred: {ex.Message}" };
        }
    }

    private string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.SecretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var role = string.IsNullOrWhiteSpace(user.Role) ? "Student" : user.Role;

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id ?? string.Empty),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Name, user.Name),
            new Claim(ClaimTypes.Role, role)
        };

        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(_jwt.ExpiryHours),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
