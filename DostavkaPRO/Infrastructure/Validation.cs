using System.Security.Claims;
using System.Text.RegularExpressions;

namespace DostavkaPro.Infrastructure;

public static partial class Validation
{
    public static string RequireText(string? value, string fieldName, int min, int max)
    {
        var text = (value ?? string.Empty).Trim();
        if (text.Length < min)
        {
            throw AppErrors.BadRequest(
                text.Length == 0
                    ? $"Поле «{fieldName}» обязательно."
                    : $"Поле «{fieldName}» должно содержать не меньше {min} символов.");
        }

        if (text.Length > max)
        {
            throw AppErrors.BadRequest(
                $"Поле «{fieldName}» должно содержать не больше {max} символов.");
        }

        return text;
    }

    public static string? OptionalText(string? value, string fieldName, int max)
    {
        var text = (value ?? string.Empty).Trim();
        if (text.Length == 0)
        {
            return null;
        }

        if (text.Length > max)
        {
            throw AppErrors.BadRequest(
                $"Поле «{fieldName}» должно содержать не больше {max} символов.");
        }

        return text;
    }

    public static string RequireEmail(string? value)
    {
        var email = (value ?? string.Empty).Trim().ToLowerInvariant();
        if (email.Length is 0 or > 100 || !EmailRegex().IsMatch(email))
        {
            throw AppErrors.BadRequest("Введите корректный email.");
        }

        return email;
    }

    public static string RequirePassword(string? value, bool required = true)
    {
        var password = value ?? string.Empty;
        if (!required && password.Length == 0)
        {
            return string.Empty;
        }

        if (password.Length < 6)
        {
            throw AppErrors.BadRequest("Пароль должен содержать не менее 6 символов.");
        }

        if (password.Length > 72)
        {
            throw AppErrors.BadRequest("Пароль должен содержать не более 72 символов.");
        }

        return password;
    }

    public static string? OptionalPhone(string? value)
    {
        var phone = (value ?? string.Empty).Trim();
        if (phone.Length == 0)
        {
            return null;
        }

        var digits = phone.Count(char.IsDigit);
        if (phone.Length > 30 || digits is < 10 or > 15 || !PhoneRegex().IsMatch(phone))
        {
            throw AppErrors.BadRequest("Введите корректный номер телефона.");
        }

        return phone;
    }

    public static decimal RequirePrice(decimal value)
    {
        if (value <= 0)
        {
            throw AppErrors.BadRequest("Цена товара должна быть больше нуля.");
        }

        if (value > 10_000_000m || decimal.Round(value, 2) != value)
        {
            throw AppErrors.BadRequest("Цена указана некорректно (не более двух знаков после запятой).");
        }

        return value;
    }

    public static int RequireStock(int value)
    {
        if (value < 0)
        {
            throw AppErrors.BadRequest("Остаток товара не может быть отрицательным.");
        }

        if (value > 1_000_000)
        {
            throw AppErrors.BadRequest("Слишком большой остаток товара.");
        }

        return value;
    }

    public static int RequireQuantity(int value)
    {
        if (value <= 0)
        {
            throw AppErrors.BadRequest("Количество товара должно быть больше нуля.");
        }

        if (value > 10_000)
        {
            throw AppErrors.BadRequest("Слишком большое количество товара в заказе.");
        }

        return value;
    }

    public static int GetUserId(this ClaimsPrincipal principal)
    {
        var raw = principal.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? principal.FindFirstValue("sub");

        return int.TryParse(raw, out var id)
            ? id
            : throw AppErrors.Unauthorized("Некорректный токен авторизации.");
    }

    public static string GetUserRole(this ClaimsPrincipal principal) =>
        principal.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$", RegexOptions.IgnoreCase)]
    private static partial Regex EmailRegex();

    [GeneratedRegex(@"^[+0-9()\-\s]+$")]
    private static partial Regex PhoneRegex();
}
