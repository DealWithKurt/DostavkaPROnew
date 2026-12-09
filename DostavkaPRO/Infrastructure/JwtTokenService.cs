using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DostavkaPro.Contracts;
using DostavkaPro.Models;
using Microsoft.IdentityModel.Tokens;

namespace DostavkaPro.Infrastructure;

public sealed class JwtSettings
{
    public required string Key { get; init; }
    public required string Issuer { get; init; }
    public required string Audience { get; init; }
    public int ExpirationHours { get; init; } = 12;
}

public sealed class JwtTokenService(JwtSettings settings)
{
    public AuthResponse Create(User user)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings.Key));
        var token = new JwtSecurityToken(
            issuer: settings.Issuer,
            audience: settings.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(settings.ExpirationHours),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        var userDto = new UserDto(user.Id, user.Email, user.FullName, user.Role);
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token), userDto);
    }
}
