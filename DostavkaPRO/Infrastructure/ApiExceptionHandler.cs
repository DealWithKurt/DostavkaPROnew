using Microsoft.AspNetCore.Diagnostics;

namespace DostavkaPro.Infrastructure;

/// <summary>Единый формат ошибок API: { "message": "..." }.</summary>
public sealed class ApiExceptionHandler(ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (status, message) = exception switch
        {
            AppException app => (app.StatusCode, app.Message),
            BadHttpRequestException bad => (bad.StatusCode, "Некорректные параметры запроса."),
            System.Text.Json.JsonException => (StatusCodes.Status400BadRequest,
                "Некорректный формат JSON в запросе."),
            _ => (StatusCodes.Status500InternalServerError,
                "Внутренняя ошибка сервера. Попробуйте ещё раз.")
        };

        if (status >= 500)
        {
            logger.LogError(exception, "Необработанная ошибка при запросе {Method} {Path}",
                httpContext.Request.Method, httpContext.Request.Path);
        }

        httpContext.Response.StatusCode = status;
        await httpContext.Response.WriteAsJsonAsync(new { message }, cancellationToken);
        return true;
    }
}
