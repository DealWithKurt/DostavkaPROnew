using DostavkaPro.Contracts;
using DostavkaPro.Data;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Services;

public sealed class AuthService(AppDbContext db, JwtTokenService tokens)
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        var email = Validation.RequireEmail(request.Email);
        var password = Validation.RequirePassword(request.Password);
        var fullName = Validation.RequireText(request.FullName, "Имя", 2, 150);

        if (await db.Users.AnyAsync(u => u.Email == email))
        {
            throw AppErrors.Conflict("Пользователь с таким email уже зарегистрирован.");
        }

        // Клиент не может выбрать роль самостоятельно: регистрация всегда создаёт покупателя.
        var user = new User
        {
            Email = email,
            FullName = fullName,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = Roles.Customer,
            IsActive = true,
            IsAvailable = true,
            CreatedAt = DateTime.UtcNow
        };

        db.Users.Add(user);

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            throw AppErrors.Conflict("Пользователь с таким email уже зарегистрирован.");
        }

        return tokens.Create(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var password = request.Password ?? string.Empty;

        if (email.Length == 0 || password.Length == 0)
        {
            throw AppErrors.BadRequest("Укажите email и пароль.");
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user is null || !BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
        {
            throw AppErrors.Unauthorized("Неверный email или пароль.");
        }

        if (!user.IsActive)
        {
            throw AppErrors.Forbidden("Учётная запись деактивирована. Обратитесь к администратору.");
        }

        return tokens.Create(user);
    }

    public async Task<UserDto> GetCurrentUserAsync(int userId)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId)
                   ?? throw AppErrors.Unauthorized("Пользователь не найден.");

        return new UserDto(user.Id, user.Email, user.FullName, user.Role);
    }
}
