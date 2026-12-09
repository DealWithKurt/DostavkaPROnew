using DostavkaPro.Contracts;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using DostavkaPro.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DostavkaPro.Tests;

public sealed class DeliveryServiceTests
{
    [Fact]
    public async Task AssignCourier_ToCollectedOrder_MarksOrderAsHandedAndCourierAsBusy()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 20);
        var courier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);

        var assigned = await delivery.AssignAsync(order.Id, courier.Id);

        Assert.Equal(OrderStatuses.HandedToCourier, assigned.Status);
        Assert.NotNull(assigned.Assignment);
        Assert.Equal(AssignmentStatuses.Assigned, assigned.Assignment!.Status);

        database.Db.ChangeTracker.Clear();
        var storedCourier = await database.Db.Users.AsNoTracking().FirstAsync(u => u.Id == courier.Id);
        Assert.False(storedCourier.IsAvailable);
    }

    [Fact]
    public async Task AssignCourier_WhenCourierAlreadyHasActiveDelivery_IsRejected()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 30);
        var courier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var first = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);
        var second = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);

        await delivery.AssignAsync(first.Id, courier.Id);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            delivery.AssignAsync(second.Id, courier.Id));

        Assert.Equal(409, exception.StatusCode);
    }

    [Fact]
    public async Task AssignCourier_ToOrderThatAlreadyHasCourier_IsRejected()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 30);
        var firstCourier = await database.AddCourierAsync();
        var secondCourier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);
        await delivery.AssignAsync(order.Id, firstCourier.Id);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            delivery.AssignAsync(order.Id, secondCourier.Id));

        Assert.Equal(409, exception.StatusCode);
    }

    [Fact]
    public async Task AssignCourier_ToNewOrder_IsRejected()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var courier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await orders.CreateAsync(customer.Id, new CreateOrderRequest(
            "Москва, ул. Тестовая, 1",
            null,
            null,
            [new OrderLineRequest(product.Id, 1)]));

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            delivery.AssignAsync(order.Id, courier.Id));

        Assert.Equal(400, exception.StatusCode);
    }

    [Fact]
    public async Task AssignCourier_WhenUserIsCustomer_IsRejected()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            delivery.AssignAsync(order.Id, customer.Id));

        Assert.Equal(404, exception.StatusCode);
    }

    [Fact]
    public async Task CompleteDelivery_FreesCourierAndMarksOrderDelivered()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var courier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);
        var assigned = await delivery.AssignAsync(order.Id, courier.Id);

        var completed = await delivery.CompleteDeliveryAsync(
            assigned.Assignment!.Id, courier.Id);

        Assert.Equal(OrderStatuses.Delivered, completed.Status);
        Assert.Equal(AssignmentStatuses.Delivered, completed.Assignment!.Status);

        database.Db.ChangeTracker.Clear();
        var storedCourier = await database.Db.Users.AsNoTracking().FirstAsync(u => u.Id == courier.Id);
        Assert.True(storedCourier.IsAvailable);
    }

    [Fact]
    public async Task CompleteDelivery_CannotBeRepeated()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var courier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);
        var assigned = await delivery.AssignAsync(order.Id, courier.Id);
        await delivery.CompleteDeliveryAsync(assigned.Assignment!.Id, courier.Id);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            delivery.CompleteDeliveryAsync(assigned.Assignment!.Id, courier.Id));

        Assert.Equal(400, exception.StatusCode);
    }

    [Fact]
    public async Task CancelAssignedOrder_RestoresStockAndFreesCourier()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var courier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);
        await delivery.AssignAsync(order.Id, courier.Id);

        var cancelled = await orders.ChangeStatusAsync(order.Id, OrderStatuses.Cancelled);

        Assert.Equal(OrderStatuses.Cancelled, cancelled.Status);
        Assert.Equal(AssignmentStatuses.Cancelled, cancelled.Assignment!.Status);

        database.Db.ChangeTracker.Clear();
        var storedProduct = await database.Db.Products.AsNoTracking().FirstAsync(p => p.Id == product.Id);
        var storedCourier = await database.Db.Users.AsNoTracking().FirstAsync(u => u.Id == courier.Id);

        Assert.Equal(10, storedProduct.StockQuantity);
        Assert.True(storedCourier.IsAvailable);
    }

    [Fact]
    public async Task GetAvailableCouriers_ExcludesBusyCourier()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 20);
        var busyCourier = await database.AddCourierAsync();
        var freeCourier = await database.AddCourierAsync();
        var orders = new OrderService(database.Db);
        var delivery = new DeliveryService(database.Db, orders);

        var order = await CreateCollectedOrderAsync(orders, customer.Id, product.Id);
        await delivery.AssignAsync(order.Id, busyCourier.Id);

        var available = await delivery.GetAvailableCouriersAsync();

        Assert.Contains(available, c => c.Id == freeCourier.Id);
        Assert.DoesNotContain(available, c => c.Id == busyCourier.Id);
    }

    private static async Task<OrderDto> CreateCollectedOrderAsync(
        OrderService orders,
        int customerId,
        int productId)
    {
        var order = await orders.CreateAsync(customerId, new CreateOrderRequest(
            "Москва, ул. Тестовая, 1",
            null,
            null,
            [new OrderLineRequest(productId, 1)]));

        return await orders.ChangeStatusAsync(order.Id, OrderStatuses.Collected);
    }
}
