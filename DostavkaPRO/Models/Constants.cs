namespace DostavkaPro.Models;

/// <summary>Роли пользователей системы.</summary>
public static class Roles
{
    public const string Customer = "Покупатель";
    public const string Employee = "Сотрудник";
    public const string Courier = "Курьер";

    public static readonly string[] All = [Customer, Employee, Courier];
}

/// <summary>Статусы заказа. Переходы между статусами проверяются на сервере.</summary>
public static class OrderStatuses
{
    public const string New = "Новый";
    public const string Collected = "Собран";
    public const string HandedToCourier = "Передан курьеру";
    public const string Delivered = "Доставлен";
    public const string Cancelled = "Отменён";

    public static readonly string[] All =
        [New, Collected, HandedToCourier, Delivered, Cancelled];

    public static bool IsTerminal(string status) =>
        status is Delivered or Cancelled;
}

/// <summary>Статусы назначения доставки.</summary>
public static class AssignmentStatuses
{
    public const string Assigned = "Назначен";
    public const string Delivered = "Доставлен";
    public const string Cancelled = "Отменён";
}
