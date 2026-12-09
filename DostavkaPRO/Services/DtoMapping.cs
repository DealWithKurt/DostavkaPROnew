using DostavkaPro.Contracts;
using DostavkaPro.Models;

namespace DostavkaPro.Services;

public static class DtoMapping
{
    public static ProductDto ToDto(Product product) => new(
        product.Id,
        product.Name,
        product.Description,
        product.Price,
        product.StockQuantity,
        product.Unit,
        product.ImageUrl,
        product.CategoryId,
        product.Category?.Name ?? string.Empty,
        product.IsActive,
        product.IsFeatured);

    public static OrderDto ToDto(Order order)
    {
        var items = order.Items
            .OrderBy(i => i.Id)
            .Select(i => new OrderItemDto(
                i.ProductId,
                i.Product?.Name ?? "Товар недоступен",
                i.Product?.Unit ?? string.Empty,
                i.Product?.ImageUrl ?? string.Empty,
                i.Quantity,
                i.PriceAtOrder,
                i.PriceAtOrder * i.Quantity))
            .ToList();

        OrderAssignmentDto? assignment = order.Assignment is null
            ? null
            : new OrderAssignmentDto(
                order.Assignment.Id,
                order.Assignment.Status,
                order.Assignment.AssignedAt,
                order.Assignment.CompletedAt,
                order.Assignment.CourierId,
                order.Assignment.Courier?.FullName ?? "Курьер",
                order.Assignment.Courier?.Phone);

        return new OrderDto(
            order.Id,
            order.CustomerId,
            order.Customer?.FullName ?? "Покупатель",
            order.Customer?.Email ?? string.Empty,
            order.Phone ?? order.Customer?.Phone,
            order.DeliveryAddress,
            order.Comment,
            order.Status,
            order.CreatedAt,
            items.Sum(i => i.LineTotal),
            items.Sum(i => i.Quantity),
            items,
            assignment);
    }
}
