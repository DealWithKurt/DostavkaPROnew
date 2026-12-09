using DostavkaPro.Contracts;
using DostavkaPro.Data;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Services;

public sealed class OrderService(AppDbContext db)
{
    public async Task<OrderDto> CreateAsync(int customerId, CreateOrderRequest request)
    {
        var customer = await db.Users.FirstOrDefaultAsync(u => u.Id == customerId)
                       ?? throw AppErrors.Unauthorized("Покупатель не найден.");

        var address = Validation.RequireText(request.DeliveryAddress, "Адрес доставки", 5, 300);
        var phone = Validation.OptionalPhone(request.Phone);
        var comment = Validation.OptionalText(request.Comment, "Комментарий", 500);

        if (request.Items is null || request.Items.Count == 0)
        {
            throw AppErrors.BadRequest("Добавьте хотя бы один товар в заказ.");
        }

        if (request.Items.Count > 100)
        {
            throw AppErrors.BadRequest("Слишком много позиций в заказе.");
        }

        // Одинаковые товары из разных строк объединяются, чтобы нельзя было
        // обойти проверку остатка, добавив товар дважды.
        var lines = request.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(x => x.Quantity) })
            .ToList();

        foreach (var line in lines)
        {
            Validation.RequireQuantity(line.Quantity);
        }

        var ids = lines.Select(l => l.ProductId).ToList();
        var products = await db.Products
            .Where(p => ids.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        foreach (var line in lines)
        {
            if (!products.TryGetValue(line.ProductId, out var product))
            {
                throw AppErrors.BadRequest($"Товар с идентификатором {line.ProductId} не найден.");
            }

            if (!product.IsActive)
            {
                throw AppErrors.BadRequest($"Товар «{product.Name}» снят с продажи.");
            }

            if (product.StockQuantity < line.Quantity)
            {
                throw AppErrors.BadRequest(
                    $"Недостаточно товара «{product.Name}» на складе. Доступно: {product.StockQuantity}.");
            }
        }

        var now = DateTime.UtcNow;
        var order = new Order
        {
            CustomerId = customerId,
            DeliveryAddress = address,
            Phone = phone,
            Comment = comment,
            Status = OrderStatuses.New,
            CreatedAt = now,
            SearchText = $"{customer.FullName} {customer.Email} {address} {phone}".ToLowerInvariant()
        };

        await using var transaction = await db.Database.BeginTransactionAsync();

        foreach (var line in lines)
        {
            var product = products[line.ProductId];
            product.StockQuantity -= line.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                Quantity = line.Quantity,
                PriceAtOrder = product.Price
            });
        }

        db.Orders.Add(order);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return await GetByIdAsync(order.Id);
    }

    public async Task<IReadOnlyList<OrderDto>> GetMyOrdersAsync(int customerId)
    {
        var orders = await OrdersWithDetails()
            .Where(o => o.CustomerId == customerId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(DtoMapping.ToDto).ToList();
    }

    public async Task<OrderDto> GetByIdAsync(int id)
    {
        var order = await OrdersWithDetails().FirstOrDefaultAsync(o => o.Id == id)
                    ?? throw AppErrors.NotFound("Заказ не найден.");

        return DtoMapping.ToDto(order);
    }

    public async Task<OrderDto> GetForUserAsync(int id, int userId, string role)
    {
        var order = await GetByIdAsync(id);

        if (role == Roles.Customer && order.CustomerId != userId)
        {
            throw AppErrors.Forbidden("Нельзя просматривать чужие заказы.");
        }

        if (role == Roles.Courier)
        {
            throw AppErrors.Forbidden("Курьер просматривает доставки в своём разделе.");
        }

        return order;
    }

    public async Task<PagedResult<OrderDto>> GetAdminOrdersAsync(OrderQuery query)
    {
        var page = Math.Max(1, query.Page ?? 1);
        var pageSize = Math.Clamp(query.PageSize ?? 10, 1, 50);

        IQueryable<Order> orders = OrdersWithDetails();

        var status = (query.Status ?? string.Empty).Trim();
        if (status.Length > 0)
        {
            if (!OrderStatuses.All.Contains(status))
            {
                throw AppErrors.BadRequest("Недопустимый статус заказа.");
            }

            orders = orders.Where(o => o.Status == status);
        }

        var search = (query.Search ?? string.Empty).Trim();
        if (search.Length > 0)
        {
            if (search.Length > 100)
            {
                throw AppErrors.BadRequest("Строка поиска слишком длинная.");
            }

            var term = search.ToLowerInvariant();
            if (int.TryParse(term, out var number))
            {
                orders = orders.Where(o => o.Id == number || o.SearchText.Contains(term));
            }
            else
            {
                orders = orders.Where(o => o.SearchText.Contains(term));
            }
        }

        var total = await orders.CountAsync();

        var items = await orders
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<OrderDto>(
            items.Select(DtoMapping.ToDto).ToList(),
            total,
            page,
            pageSize,
            (int)Math.Ceiling(total / (double)pageSize));
    }

    public async Task<IReadOnlyList<OrderDto>> GetRecentAsync(int count)
    {
        var orders = await OrdersWithDetails()
            .OrderByDescending(o => o.CreatedAt)
            .Take(Math.Clamp(count, 1, 20))
            .ToListAsync();

        return orders.Select(DtoMapping.ToDto).ToList();
    }

    public async Task<OrderDto> ChangeStatusAsync(int id, string? newStatus)
    {
        var status = (newStatus ?? string.Empty).Trim();
        if (!OrderStatuses.All.Contains(status))
        {
            throw AppErrors.BadRequest("Недопустимый статус заказа.");
        }

        var order = await db.Orders
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .Include(o => o.Assignment)
            .ThenInclude(a => a!.Courier)
            .FirstOrDefaultAsync(o => o.Id == id)
            ?? throw AppErrors.NotFound("Заказ не найден.");

        if (order.Status == status)
        {
            return await GetByIdAsync(order.Id);
        }

        switch (status)
        {
            case OrderStatuses.Collected:
                if (order.Status != OrderStatuses.New)
                {
                    throw AppErrors.BadRequest("Собрать можно только новый заказ.");
                }

                break;

            case OrderStatuses.HandedToCourier:
                throw AppErrors.BadRequest(
                    "Статус «Передан курьеру» устанавливается автоматически при назначении курьера.");

            case OrderStatuses.Delivered:
                throw AppErrors.BadRequest("Доставку подтверждает назначенный курьер.");

            case OrderStatuses.New:
                throw AppErrors.BadRequest("Нельзя вернуть заказ в статус «Новый».");

            case OrderStatuses.Cancelled:
                if (order.Status is OrderStatuses.Delivered or OrderStatuses.Cancelled)
                {
                    throw AppErrors.BadRequest("Завершённый заказ нельзя отменить.");
                }

                // Отмена возвращает товары на склад. Благодаря проверке статуса
                // повторное возвращение остатков невозможно.
                foreach (var item in order.Items)
                {
                    if (item.Product is not null)
                    {
                        item.Product.StockQuantity += item.Quantity;
                    }
                }

                if (order.Assignment is { Status: AssignmentStatuses.Assigned })
                {
                    order.Assignment.Status = AssignmentStatuses.Cancelled;
                    order.Assignment.CompletedAt = DateTime.UtcNow;
                    if (order.Assignment.Courier is not null)
                    {
                        order.Assignment.Courier.IsAvailable = true;
                    }
                }

                break;
        }

        order.Status = status;
        await db.SaveChangesAsync();

        return await GetByIdAsync(order.Id);
    }

    private IQueryable<Order> OrdersWithDetails() =>
        db.Orders
            .AsNoTracking()
            .AsSplitQuery()
            .Include(o => o.Customer)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .Include(o => o.Assignment)
            .ThenInclude(a => a!.Courier);
}
