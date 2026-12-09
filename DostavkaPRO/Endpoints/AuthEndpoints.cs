using System.Security.Claims;
using DostavkaPro.Contracts;
using DostavkaPro.Infrastructure;
using DostavkaPro.Services;

namespace DostavkaPro.Endpoints;

public static class AuthEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/auth").WithTags("Авторизация");

        group.MapPost("/register", async (RegisterRequest request, AuthService auth) =>
                Results.Ok(await auth.RegisterAsync(request)))
            .AllowAnonymous()
            .WithSummary("Регистрация покупателя");

        group.MapPost("/login", async (LoginRequest request, AuthService auth) =>
                Results.Ok(await auth.LoginAsync(request)))
            .AllowAnonymous()
            .WithSummary("Вход в систему");

        api.MapGet("/me", async (ClaimsPrincipal principal, AuthService auth) =>
                Results.Ok(await auth.GetCurrentUserAsync(principal.GetUserId())))
            .RequireAuthorization()
            .WithTags("Авторизация")
            .WithSummary("Информация о текущем пользователе");
    }
}
