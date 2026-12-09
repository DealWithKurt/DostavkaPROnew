using DostavkaPro.Contracts;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using DostavkaPro.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DostavkaPro.Tests;

public sealed class AuthServiceTests
{
    private static AuthService CreateService(TestDatabase database) =>
        new(database.Db, new JwtTokenService(new JwtSettings
        {
            Key = "test-key-that-is-long-enough-for-hmac-sha256-1234567890",
            Issuer = "DostavkaPro.Tests",
            Audience = "DostavkaPro.Tests",
            ExpirationHours = 1
        }));

    [Fact]
    public async Task Register_CreatesCustomerAndHashesPassword()
    {
        using var database = new TestDatabase();
        var service = CreateService(database);

        var result = await service.RegisterAsync(new RegisterRequest(
            "New.User@Example.com",
            "Secret123!",
            "Новый Покупатель"));

        Assert.Equal(Roles.Customer, result.User.Role);
        Assert.Equal("new.user@example.com", result.User.Email);
        Assert.False(string.IsNullOrWhiteSpace(result.Token));

        var stored = await database.Db.Users.AsNoTracking().FirstAsync();
        Assert.NotEqual("Secret123!", stored.PasswordHash);
        Assert.True(BCrypt.Net.BCrypt.Verify("Secret123!", stored.PasswordHash));
    }

    [Fact]
    public async Task Register_WithDuplicateEmail_ReturnsConflict()
    {
        using var database = new TestDatabase();
        var service = CreateService(database);

        await service.RegisterAsync(new RegisterRequest("same@example.com", "Secret123!", "Первый"));
        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.RegisterAsync(new RegisterRequest("SAME@example.com", "Secret123!", "Второй")));

        Assert.Equal(409, exception.StatusCode);
        Assert.Equal(1, await database.Db.Users.CountAsync());
    }

    [Fact]
    public async Task Register_WithShortPassword_IsRejected()
    {
        using var database = new TestDatabase();
        var service = CreateService(database);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.RegisterAsync(new RegisterRequest("user@example.com", "123", "Покупатель")));

        Assert.Equal(400, exception.StatusCode);
    }

    [Fact]
    public async Task Login_WithWrongPassword_ReturnsUnauthorized()
    {
        using var database = new TestDatabase();
        var service = CreateService(database);
        await service.RegisterAsync(new RegisterRequest("user@example.com", "Secret123!", "Покупатель"));

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.LoginAsync(new LoginRequest("user@example.com", "Wrong123!")));

        Assert.Equal(401, exception.StatusCode);
    }

    [Fact]
    public async Task Login_ForInactiveUser_ReturnsForbidden()
    {
        using var database = new TestDatabase();
        var service = CreateService(database);
        await service.RegisterAsync(new RegisterRequest("user@example.com", "Secret123!", "Покупатель"));

        var user = await database.Db.Users.FirstAsync();
        user.IsActive = false;
        await database.Db.SaveChangesAsync();

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.LoginAsync(new LoginRequest("user@example.com", "Secret123!")));

        Assert.Equal(403, exception.StatusCode);
    }

    [Fact]
    public async Task Register_CannotChooseEmployeeRole()
    {
        using var database = new TestDatabase();
        var service = CreateService(database);

        var result = await service.RegisterAsync(new RegisterRequest(
            "user@example.com", "Secret123!", "Пользователь"));

        Assert.Equal(Roles.Customer, result.User.Role);
        Assert.DoesNotContain(Roles.Employee, new[] { result.User.Role });
    }
}
