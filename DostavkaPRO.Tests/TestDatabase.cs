using DostavkaPro.Data;
using DostavkaPro.Models;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Tests;

/// <summary>Изолированная SQLite-база в памяти для одного теста.</summary>
public sealed class TestDatabase : IDisposable
{
    private readonly SqliteConnection _connection;

    public TestDatabase()
    {
        _connection = new SqliteConnection("Data Source=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        Db = new AppDbContext(options);
        Db.Database.EnsureCreated();
    }

    public AppDbContext Db { get; }

    public async Task<(User Customer, Category Category, Product Product)> SeedCatalogAsync(
        int stock = 10,
        decimal price = 100m,
        bool isActive = true)
    {
        var customer = new User
        {
            Email = $"customer-{Guid.NewGuid():N}@test.ru",
            FullName = "Тестовый Покупатель",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Test123!"),
            Role = Roles.Customer
        };

        var category = new Category { Name = $"Категория-{Guid.NewGuid():N}" };

        var product = new Product
        {
            Name = "Тестовый товар",
            NameLower = "тестовый товар",
            Description = "Описание",
            Price = price,
            StockQuantity = stock,
            Unit = "шт.",
            ImageUrl = "/images/products/placeholder.svg",
            Category = category,
            IsActive = isActive
        };

        Db.Users.Add(customer);
        Db.Categories.Add(category);
        Db.Products.Add(product);
        await Db.SaveChangesAsync();

        return (customer, category, product);
    }

    public async Task<User> AddCourierAsync(bool isAvailable = true)
    {
        var courier = new User
        {
            Email = $"courier-{Guid.NewGuid():N}@test.ru",
            FullName = "Тестовый Курьер",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Test123!"),
            Role = Roles.Courier,
            IsAvailable = isAvailable
        };

        Db.Users.Add(courier);
        await Db.SaveChangesAsync();
        return courier;
    }

    public async Task<Order> AddOrderAsync(
        int customerId,
        int productId,
        string status,
        int quantity = 2,
        decimal? price = null)
    {
        var order = new Order
        {
            CustomerId = customerId,
            DeliveryAddress = "Москва, ул. Тестовая, 1",
            Phone = "+7 999 000-00-00",
            Status = status,
            CreatedAt = DateTime.UtcNow,
            SearchText = "тестовый покупатель москва"
        };

        order.Items.Add(new OrderItem
        {
            ProductId = productId,
            Quantity = quantity,
            PriceAtOrder = price ?? 100m
        });

        Db.Orders.Add(order);
        await Db.SaveChangesAsync();
        return order;
    }

    public void Dispose()
    {
        Db.Dispose();
        _connection.Dispose();
    }
}
