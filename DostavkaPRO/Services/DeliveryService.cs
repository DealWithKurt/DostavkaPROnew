using DostavkaPro.Contracts;
using DostavkaPro.Data;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Services;

public sealed class DeliveryService(AppDbContext db, OrderService orders)
{
    public async Task<IReadOnlyList<CourierDto>> GetCouriersAsync()
    {
        var couriers = await db.Users
            .AsNoTracking()
            .Where(u => u.Role == Roles.Courier)
            .OrderBy(u => u.FullName)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Phone,
                u.IsActive,
                u.IsAvailable,
                ActiveOrderId = u.Deliveries
                    .Where(d => d.Status == AssignmentStatuses.Assigned)
                    .Select(d => (int?)d.OrderId)
                    .FirstOrDefault(),
                Completed = u.Deliveries.Count(d => d.Status == AssignmentStatuses.Delivered)
            })
            .ToListAsync();

        return couriers.Select(c => new CourierDto(
            c.Id,
            c.FullName,
            c.Email,
            c.Phone,
            c.IsActive,
            c.IsActive && c.IsAvailable && c.ActiveOrderId is null,
            c.ActiveOrderId is not null,
            c.ActiveOrderId,
            c.Completed)).ToList();
    }

    public async Task<IReadOnlyList<CourierDto>> GetAvailableCouriersAsync()
    {
        var couriers = await db.Users
            .AsNoTracking()
            .Where(u => u.Role == Roles.Courier
                        && u.IsActive
                        && u.IsAvailable
                        && !u.Deliveries.Any(d => d.Status == AssignmentStatuses.Assigned))
            .OrderBy(u => u.FullName)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Phone,
                Completed = u.Deliveries.Count(d => d.Status == AssignmentStatuses.Delivered)
            })
            .ToListAsync();

        return couriers.Select(c => new CourierDto(
            c.Id,
            c.FullName,
            c.Email,
            c.Phone,
            true,
            true,
            false,
            null,
            c.Completed)).ToList();
    }

    public async Task<CourierDto> CreateCourierAsync(CourierRequest request)
    {
        var email = Validation.RequireEmail(request.Email);
        var fullName = Validation.RequireText(request.FullName, "Имя курьера", 2, 150);
        var phone = Validation.OptionalPhone(request.Phone);
        var password = Validation.RequirePassword(request.Password);

        if (await db.Users.AnyAsync(u => u.Email == email))
        {
            throw AppErrors.Conflict("Пользователь с таким email уже существует.");
        }

        var courier = new User
        {
            Email = email,
            FullName = fullName,
            Phone = phone,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = Roles.Courier,
            IsActive = true,
            IsAvailable = true,
            CreatedAt = DateTime.UtcNow
        };

        db.Users.Add(courier);
        await db.SaveChangesAsync();

        return await GetCourierAsync(courier.Id);
    }

    public async Task<CourierDto> UpdateCourierAsync(int id, CourierRequest request)
    {
        var courier = await db.Users.FirstOrDefaultAsync(u => u.Id == id && u.Role == Roles.Courier)
                      ?? throw AppErrors.NotFound("Курьер не найден.");

        var email = Validation.RequireEmail(request.Email);
        var fullName = Validation.RequireText(request.FullName, "Имя курьера", 2, 150);
        var phone = Validation.OptionalPhone(request.Phone);

        if (await db.Users.AnyAsync(u => u.Email == email && u.Id != id))
        {
            throw AppErrors.Conflict("Пользователь с таким email уже существует.");
        }

        if (request.IsActive == false && courier.IsActive)
        {
            if (await HasActiveDeliveryAsync(id))
            {
                throw AppErrors.Conflict(
                    "Нельзя деактивировать курьера, пока он выполняет активную доставку.");
            }

            courier.IsActive = false;
            courier.IsAvailable = false;
        }
        else if (request.IsActive == true && !courier.IsActive)
        {
            courier.IsActive = true;
            courier.IsAvailable = true;
        }

        if (!string.IsNullOrWhiteSpace(request.Password))
        {
            courier.PasswordHash = BCrypt.Net.BCrypt.HashPassword(
                Validation.RequirePassword(request.Password));
        }

        courier.Email = email;
        courier.FullName = fullName;
        courier.Phone = phone;

        await db.SaveChangesAsync();

        return await GetCourierAsync(courier.Id);
    }

    public async Task DeleteCourierAsync(int id)
    {
        var courier = await db.Users.FirstOrDefaultAsync(u => u.Id == id && u.Role == Roles.Courier)
                      ?? throw AppErrors.NotFound("Курьер не найден.");

        if (await HasActiveDeliveryAsync(id))
        {
            throw AppErrors.Conflict("Нельзя удалить курьера с активной доставкой.");
        }

        var hasHistory = await db.Assignments.AnyAsync(a => a.CourierId == id);
        if (hasHistory)
        {
            // История доставок должна сохраниться, поэтому учётная запись деактивируется.
            courier.IsActive = false;
            courier.IsAvailable = false;
        }
        else
        {
            db.Users.Remove(courier);
        }

        await db.SaveChangesAsync();
    }

    public async Task<OrderDto> AssignAsync(int orderId, int courierId)
    {
        var order = await db.Orders
            .Include(o => o.Assignment)
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw AppErrors.NotFound("Заказ не найден.");

        if (order.Assignment is not null)
        {
            throw AppErrors.Conflict("На этот заказ уже назначен курьер.");
        }

        if (order.Status != OrderStatuses.Collected)
        {
            throw AppErrors.BadRequest(
                order.Status == OrderStatuses.New
                    ? "Сначала переведите заказ в статус «Собран»."
                    : "Назначить курьера можно только на собранный заказ.");
        }

        var courier = await db.Users.FirstOrDefaultAsync(
            u => u.Id == courierId && u.Role == Roles.Courier && u.IsActive)
            ?? throw AppErrors.NotFound("Курьер не найден или деактивирован.");

        if (await HasActiveDeliveryAsync(courierId))
        {
            throw AppErrors.Conflict("Курьер уже выполняет активный заказ.");
        }

        await using var transaction = await db.Database.BeginTransactionAsync();

        db.Assignments.Add(new DeliveryAssignment
        {
            OrderId = order.Id,
            CourierId = courier.Id,
            Status = AssignmentStatuses.Assigned,
            AssignedAt = DateTime.UtcNow
        });

        order.Status = OrderStatuses.HandedToCourier;
        courier.IsAvailable = false;

        try
        {
            await db.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateException)
        {
            throw AppErrors.Conflict(
                "Не удалось назначить курьера: заказ уже занят или курьер выполняет другой заказ.");
        }

        return await orders.GetByIdAsync(order.Id);
    }

    public async Task<IReadOnlyList<OrderDto>> GetAssignmentsAsync()
    {
        var list = await OrdersWithCourier()
            .Where(o => o.Assignment != null)
            .OrderByDescending(o => o.Assignment!.AssignedAt)
            .ToListAsync();

        return list.Select(DtoMapping.ToDto).ToList();
    }

    public async Task<CourierAssignmentsDto> GetCourierAssignmentsAsync(int courierId)
    {
        await EnsureActiveCourierAsync(courierId);

        var list = await OrdersWithCourier()
            .Where(o => o.Assignment != null && o.Assignment.CourierId == courierId)
            .OrderByDescending(o => o.Assignment!.AssignedAt)
            .ToListAsync();

        // Курьеру для доставки достаточно имени и телефона покупателя,
        // поэтому email в его ответах не раскрывается.
        var all = list
            .Select(order => DtoMapping.ToDto(order) with { CustomerEmail = string.Empty })
            .ToList();

        var active = all
            .Where(o => o.Assignment is { Status: AssignmentStatuses.Assigned }
                        && o.Status == OrderStatuses.HandedToCourier)
            .OrderBy(o => o.Assignment!.AssignedAt)
            .ToList();

        var activeIds = active.Select(o => o.Id).ToHashSet();
        var history = all
            .Where(o => !activeIds.Contains(o.Id))
            .OrderByDescending(o => o.Assignment!.AssignedAt)
            .ToList();

        return new CourierAssignmentsDto(active, history);
    }

    public async Task<OrderDto> CompleteDeliveryAsync(int assignmentId, int courierId)
    {
        await EnsureActiveCourierAsync(courierId);

        var assignment = await db.Assignments
            .Include(a => a.Order)
            .Include(a => a.Courier)
            .FirstOrDefaultAsync(a => a.Id == assignmentId && a.CourierId == courierId)
            ?? throw AppErrors.NotFound("Назначение доставки не найдено.");

        if (assignment.Status != AssignmentStatuses.Assigned)
        {
            throw AppErrors.BadRequest("Доставка уже завершена или отменена.");
        }

        if (assignment.Order is null || assignment.Order.Status != OrderStatuses.HandedToCourier)
        {
            throw AppErrors.BadRequest("Заказ ещё не передан курьеру или уже закрыт.");
        }

        var now = DateTime.UtcNow;
        assignment.Status = AssignmentStatuses.Delivered;
        assignment.CompletedAt = now;
        assignment.Order.Status = OrderStatuses.Delivered;

        if (assignment.Courier is not null)
        {
            assignment.Courier.IsAvailable = true;
        }

        await db.SaveChangesAsync();

        return await orders.GetByIdAsync(assignment.OrderId);
    }

    private async Task<CourierDto> GetCourierAsync(int id)
    {
        var courier = await db.Users
            .AsNoTracking()
            .Where(u => u.Id == id && u.Role == Roles.Courier)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Phone,
                u.IsActive,
                u.IsAvailable,
                ActiveOrderId = u.Deliveries
                    .Where(d => d.Status == AssignmentStatuses.Assigned)
                    .Select(d => (int?)d.OrderId)
                    .FirstOrDefault(),
                Completed = u.Deliveries.Count(d => d.Status == AssignmentStatuses.Delivered)
            })
            .FirstOrDefaultAsync()
            ?? throw AppErrors.NotFound("Курьер не найден.");

        return new CourierDto(
            courier.Id,
            courier.FullName,
            courier.Email,
            courier.Phone,
            courier.IsActive,
            courier.IsActive && courier.IsAvailable && courier.ActiveOrderId is null,
            courier.ActiveOrderId is not null,
            courier.ActiveOrderId,
            courier.Completed);
    }

    private async Task<bool> HasActiveDeliveryAsync(int courierId) =>
        await db.Assignments.AnyAsync(a =>
            a.CourierId == courierId && a.Status == AssignmentStatuses.Assigned);

    private async Task EnsureActiveCourierAsync(int courierId)
    {
        var exists = await db.Users.AnyAsync(u =>
            u.Id == courierId && u.Role == Roles.Courier && u.IsActive);

        if (!exists)
        {
            throw AppErrors.Forbidden("Учётная запись курьера деактивирована.");
        }
    }

    private IQueryable<Order> OrdersWithCourier() =>
        db.Orders
            .AsNoTracking()
            .AsSplitQuery()
            .Include(o => o.Customer)
            .Include(o => o.Items)
            .ThenInclude(i => i.Product)
            .Include(o => o.Assignment)
            .ThenInclude(a => a!.Courier);
}
