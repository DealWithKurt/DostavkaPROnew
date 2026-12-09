using DostavkaPro.Contracts;
using DostavkaPro.Data;
using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Services;

public sealed class AdminStatsService(AppDbContext db, OrderService orders)
{
    public async Task<AdminStatsDto> GetAsync()
    {
        var ordersNew = await db.Orders.CountAsync(o => o.Status == OrderStatuses.New);
        var ordersInProgress = await db.Orders.CountAsync(o =>
            o.Status == OrderStatuses.New
            || o.Status == OrderStatuses.Collected
            || o.Status == OrderStatuses.HandedToCourier);
        var ordersDelivered = await db.Orders.CountAsync(o => o.Status == OrderStatuses.Delivered);
        var ordersCancelled = await db.Orders.CountAsync(o => o.Status == OrderStatuses.Cancelled);
        var ordersTotal = await db.Orders.CountAsync();

        var revenueRows = await db.OrderItems
            .AsNoTracking()
            .Where(i => i.Order!.Status == OrderStatuses.Delivered)
            .Select(i => new { i.PriceAtOrder, i.Quantity })
            .ToListAsync();

        var revenue = revenueRows.Sum(i => i.PriceAtOrder * i.Quantity);

        var productsActive = await db.Products.CountAsync(p => p.IsActive);
        var productsLowStock = await db.Products.CountAsync(p => p.IsActive && p.StockQuantity <= 5);
        var customers = await db.Users.CountAsync(u => u.Role == Roles.Customer);
        var couriers = await db.Users.CountAsync(u => u.Role == Roles.Courier && u.IsActive);
        var couriersBusy = await db.Assignments.CountAsync(a => a.Status == AssignmentStatuses.Assigned);

        var recent = await orders.GetRecentAsync(5);

        return new AdminStatsDto(
            ordersTotal,
            ordersNew,
            ordersInProgress,
            ordersDelivered,
            ordersCancelled,
            revenue,
            productsActive,
            productsLowStock,
            customers,
            couriers,
            couriersBusy,
            recent);
    }
}
