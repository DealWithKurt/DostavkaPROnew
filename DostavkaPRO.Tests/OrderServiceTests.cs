using DostavkaPro.Contracts;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using DostavkaPro.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DostavkaPro.Tests;

public sealed class OrderServiceTests
{
    [Fact]
    public async Task CreateOrder_WithEnoughStock_CreatesOrderAndReducesStock()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10, price: 100m);
        var service = new OrderService(database.Db);

        var order = await service.CreateAsync(customer.Id, new CreateOrderRequest(
            "Москва, ул. Тестовая, 1",
            "+7 999 000-00-00",
            null,
            [new OrderLineRequest(product.Id, 2)]));

        Assert.Equal(OrderStatuses.New, order.Status);
        Assert.Equal(2, order.ItemsCount);
        Assert.Equal(200m, order.Total);
        Assert.Equal(100m, order.Items[0].PriceAtOrder);

        var stored = await database.Db.Products.AsNoTracking().FirstAsync(p => p.Id == product.Id);
        Assert.Equal(8, stored.StockQuantity);
    }

    [Fact]
    public async Task CreateOrder_WhenStockIsInsufficient_RejectsAndKeepsStock()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 2);
        var service = new OrderService(database.Db);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateAsync(customer.Id, new CreateOrderRequest(
                "Москва, ул. Тестовая, 1",
                null,
                null,
                [new OrderLineRequest(product.Id, 5)])));

        Assert.Equal(400, exception.StatusCode);

        database.Db.ChangeTracker.Clear();
        var stored = await database.Db.Products.AsNoTracking().FirstAsync(p => p.Id == product.Id);
        Assert.Equal(2, stored.StockQuantity);
        Assert.False(await database.Db.Orders.AnyAsync());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public async Task CreateOrder_WithNonPositiveQuantity_IsRejected(int quantity)
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var service = new OrderService(database.Db);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateAsync(customer.Id, new CreateOrderRequest(
                "Москва, ул. Тестовая, 1",
                null,
                null,
                [new OrderLineRequest(product.Id, quantity)])));

        Assert.Equal(400, exception.StatusCode);
        Assert.False(await database.Db.Orders.AnyAsync());
    }

    [Fact]
    public async Task CreateOrder_WithoutItems_IsRejected()
    {
        using var database = new TestDatabase();
        var (customer, _, _) = await database.SeedCatalogAsync();
        var service = new OrderService(database.Db);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateAsync(customer.Id, new CreateOrderRequest(
                "Москва, ул. Тестовая, 1",
                null,
                null,
                [])));

        Assert.Equal(400, exception.StatusCode);
        Assert.False(await database.Db.Orders.AnyAsync());
    }

    [Fact]
    public async Task CreateOrder_DuplicateProductLinesAreCombinedAndStockIsChecked()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var service = new OrderService(database.Db);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateAsync(customer.Id, new CreateOrderRequest(
                "Москва, ул. Тестовая, 1",
                null,
                null,
                [
                    new OrderLineRequest(product.Id, 6),
                    new OrderLineRequest(product.Id, 6)
                ])));

        Assert.Equal(400, exception.StatusCode);

        database.Db.ChangeTracker.Clear();
        Assert.Equal(10, (await database.Db.Products.AsNoTracking().FirstAsync(p => p.Id == product.Id)).StockQuantity);
        Assert.False(await database.Db.Orders.AnyAsync());
    }

    [Fact]
    public async Task CreateOrder_WhenOneProductIsMissing_DoesNotChangeAnyStock()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10);
        var service = new OrderService(database.Db);

        await Assert.ThrowsAsync<AppException>(() =>
            service.CreateAsync(customer.Id, new CreateOrderRequest(
                "Москва, ул. Тестовая, 1",
                null,
                null,
                [
                    new OrderLineRequest(product.Id, 2),
                    new OrderLineRequest(99999, 1)
                ])));

        database.Db.ChangeTracker.Clear();
        Assert.Equal(10, (await database.Db.Products.AsNoTracking().FirstAsync(p => p.Id == product.Id)).StockQuantity);
        Assert.False(await database.Db.Orders.AnyAsync());
    }

    [Fact]
    public async Task CreateOrder_WithInactiveProduct_IsRejected()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(isActive: false);
        var service = new OrderService(database.Db);

        var exception = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateAsync(customer.Id, new CreateOrderRequest(
                "Москва, ул. Тестовая, 1",
                null,
                null,
                [new OrderLineRequest(product.Id, 1)])));

        Assert.Equal(400, exception.StatusCode);
    }

    [Fact]
    public async Task OrderTotal_StoresPriceAtOrder_WhenCatalogPriceChanges()
    {
        using var database = new TestDatabase();
        var (customer, _, product) = await database.SeedCatalogAsync(stock: 10, price: 100m);
        var service = new OrderService(database.Db);

        var created = await service.CreateAsync(customer.Id, new CreateOrderRequest(
            "Москва, ул. Тестовая, 1",
            null,
            null,
            [new OrderLineRequest(product.Id, 2)]));

        var productInDb = await database.Db.Products.FirstAsync(p => p.Id == product.Id);
        productInDb.Price = 500m;
        await database.Db.SaveChangesAsync();

        var reloaded = await service.GetByIdAsync(created.Id);

        Assert.Equal(200m, reloaded.Total);
        Assert.Equal(100m, reloaded.Items[0].PriceAtOrder);
    }
}
