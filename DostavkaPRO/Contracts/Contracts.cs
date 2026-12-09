namespace DostavkaPro.Contracts;

public sealed record UserDto(int Id, string Email, string FullName, string Role);

public sealed record AuthResponse(string Token, UserDto User);

public sealed record RegisterRequest(string? Email, string? Password, string? FullName);

public sealed record LoginRequest(string? Email, string? Password);

public sealed record CategoryDto(int Id, string Name, int ProductsCount);

public sealed record CategoryRequest(string? Name);

public sealed record ProductDto(
    int Id,
    string Name,
    string Description,
    decimal Price,
    int StockQuantity,
    string Unit,
    string ImageUrl,
    int CategoryId,
    string CategoryName,
    bool IsActive,
    bool IsFeatured);

public sealed record ProductRequest(
    string? Name,
    string? Description,
    decimal Price,
    int StockQuantity,
    int CategoryId,
    string? ImageUrl,
    string? Unit,
    bool IsFeatured = false);

public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Total,
    int Page,
    int PageSize,
    int TotalPages);

public sealed class ProductQuery
{
    public string? Search { get; set; }
    public int? CategoryId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public string? Sort { get; set; }
    public int? Page { get; set; } = 1;
    public int? PageSize { get; set; } = 12;

    /// <summary>Используется только в административном списке товаров.</summary>
    public bool? IncludeInactive { get; set; }

    /// <summary>Фильтр по признаку активности в административном списке.</summary>
    public bool? IsActive { get; set; }
}

public sealed record OrderLineRequest(int ProductId, int Quantity);

public sealed record CreateOrderRequest(
    string? DeliveryAddress,
    string? Phone,
    string? Comment,
    List<OrderLineRequest>? Items);

public sealed record OrderItemDto(
    int ProductId,
    string ProductName,
    string Unit,
    string ImageUrl,
    int Quantity,
    decimal PriceAtOrder,
    decimal LineTotal);

public sealed record OrderAssignmentDto(
    int Id,
    string Status,
    DateTime AssignedAt,
    DateTime? CompletedAt,
    int CourierId,
    string CourierName,
    string? CourierPhone);

public sealed record OrderDto(
    int Id,
    int CustomerId,
    string CustomerName,
    string CustomerEmail,
    string? CustomerPhone,
    string DeliveryAddress,
    string? Comment,
    string Status,
    DateTime CreatedAt,
    decimal Total,
    int ItemsCount,
    IReadOnlyList<OrderItemDto> Items,
    OrderAssignmentDto? Assignment);

public sealed record StatusRequest(string? Status);

public sealed record SetActiveRequest(bool IsActive);

public sealed class OrderQuery
{
    public string? Status { get; set; }
    public string? Search { get; set; }
    public int? Page { get; set; } = 1;
    public int? PageSize { get; set; } = 10;
}

public sealed record CourierDto(
    int Id,
    string FullName,
    string Email,
    string? Phone,
    bool IsActive,
    bool IsAvailable,
    bool HasActiveDelivery,
    int? ActiveOrderId,
    int CompletedDeliveries);

public sealed record CourierRequest(
    string? Email,
    string? FullName,
    string? Phone,
    string? Password,
    bool? IsActive);

public sealed record AssignRequest(int OrderId, int CourierId);

public sealed record CourierAssignmentsDto(
    IReadOnlyList<OrderDto> Active,
    IReadOnlyList<OrderDto> History);

public sealed record AdminStatsDto(
    int OrdersTotal,
    int OrdersNew,
    int OrdersInProgress,
    int OrdersDelivered,
    int OrdersCancelled,
    decimal Revenue,
    int ProductsActive,
    int ProductsLowStock,
    int CustomersCount,
    int CouriersCount,
    int CouriersBusy,
    IReadOnlyList<OrderDto> RecentOrders);

public sealed record MessageResponse(string Message);
