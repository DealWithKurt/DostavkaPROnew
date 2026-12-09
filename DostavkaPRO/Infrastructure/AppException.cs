namespace DostavkaPro.Infrastructure;

/// <summary>Ошибка бизнес-правила с HTTP-кодом ответа.</summary>
public class AppException(string message, int statusCode = StatusCodes.Status400BadRequest)
    : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

public static class AppErrors
{
    public static AppException BadRequest(string message) =>
        new(message, StatusCodes.Status400BadRequest);

    public static AppException Unauthorized(string message = "Требуется авторизация.") =>
        new(message, StatusCodes.Status401Unauthorized);

    public static AppException Forbidden(string message = "Недостаточно прав для выполнения операции.") =>
        new(message, StatusCodes.Status403Forbidden);

    public static AppException NotFound(string message = "Запись не найдена.") =>
        new(message, StatusCodes.Status404NotFound);

    public static AppException Conflict(string message) =>
        new(message, StatusCodes.Status409Conflict);
}
