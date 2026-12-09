using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Data;

public static class SeedData
{
    private sealed record ProductSeed(
        string Name,
        string Description,
        decimal Price,
        int Stock,
        string Unit,
        string Category,
        string Image,
        string Emoji,
        bool Featured = false);

    private static readonly string[] CategoryNames =
    [
        "Молочные продукты",
        "Овощи и фрукты",
        "Мясо и птица",
        "Напитки",
        "Бакалея",
        "Сладости",
        "Хлеб и выпечка",
        "Заморозка"
    ];

    private static readonly ProductSeed[] Products =
    [
        new("Молоко «Домик в деревне» 3,2%", "Пастеризованное цельное молоко, 1 л", 89.90m, 48, "1 л", "Молочные продукты", "milk", "🥛", true),
        new("Кефир «Простоквашино» 2,5%", "Свежий кефир на закваске, 900 мл", 79.90m, 30, "900 мл", "Молочные продукты", "kefir", "🥛"),
        new("Творог «Савушкин» 5%", "Рассыпчатый творог из натурального молока, 300 г", 129.90m, 24, "300 г", "Молочные продукты", "tvorog", "🥣"),
        new("Сыр «Российский» 45%", "Полутвёрдый сыр с сливочным вкусом, 200 г", 219.90m, 18, "200 г", "Молочные продукты", "cheese", "🧀"),
        new("Йогурт греческий с ягодами", "Густой йогурт с клубникой и земляникой, 150 г", 89.90m, 36, "150 г", "Молочные продукты", "yogurt", "🍓"),
        new("Масло сливочное 82,5%", "Натуральное сливочное масло, 180 г", 189.90m, 20, "180 г", "Молочные продукты", "butter", "🧈"),

        new("Яблоки Гала", "Сладкие хрустящие яблоки, 1 кг", 119.90m, 60, "1 кг", "Овощи и фрукты", "apples", "🍎", true),
        new("Бананы", "Спелые бананы из Эквадора, 1 кг", 99.90m, 55, "1 кг", "Овощи и фрукты", "bananas", "🍌"),
        new("Помидоры черри", "Сладкие томаты черри на ветке, 250 г", 159.90m, 30, "250 г", "Овощи и фрукты", "tomatoes", "🍅"),
        new("Огурцы гладкие", "Свежие короткоплодные огурцы, 500 г", 89.90m, 40, "500 г", "Овощи и фрукты", "cucumbers", "🥒"),
        new("Картофель молодой", "Молодой картофель для варки и запекания, 1 кг", 59.90m, 80, "1 кг", "Овощи и фрукты", "potatoes", "🥔"),
        new("Морковь", "Сочная морковь российского урожая, 1 кг", 49.90m, 70, "1 кг", "Овощи и фрукты", "carrots", "🥕"),
        new("Апельсины", "Сладкие апельсины, 1 кг", 139.90m, 45, "1 кг", "Овощи и фрукты", "oranges", "🍊"),
        new("Клубника", "Свежая клубника, 250 г", 249.90m, 20, "250 г", "Овощи и фрукты", "strawberries", "🍓"),

        new("Куриная грудка", "Филе куриной грудки без кожи, 1 кг", 349.90m, 25, "1 кг", "Мясо и птица", "chicken-breast", "🍗", true),
        new("Фарш говяжий", "Фарш из охлаждённой говядины, 500 г", 399.90m, 18, "500 г", "Мясо и птица", "beef-mince", "🥩"),
        new("Стейк из говядины", "Мраморный стейк толщиной 2,5 см, 300 г", 599.90m, 12, "300 г", "Мясо и птица", "beef-steak", "🥩"),
        new("Сосиски молочные", "Сосиски из отборного мяса, 400 г", 259.90m, 22, "400 г", "Мясо и птица", "sausages", "🌭"),
        new("Индейка филе", "Филе индейки для запекания, 500 г", 379.90m, 16, "500 г", "Мясо и птица", "turkey", "🦃"),

        new("Кофе зерновой Arabica", "Обжаренные зёрна арабики, 250 г", 499.90m, 25, "250 г", "Напитки", "coffee", "☕", true),
        new("Чай чёрный листовой", "Цейлонский чай крупнолистовой, 100 г", 199.90m, 30, "100 г", "Напитки", "tea", "🍵"),
        new("Апельсиновый сок", "Сок прямого отжима без сахара, 1 л", 139.90m, 40, "1 л", "Напитки", "orange-juice", "🧃"),
        new("Вода питьевая негазированная", "Питьевая вода первой категории, 5 л", 89.90m, 50, "5 л", "Напитки", "water", "💧"),
        new("Лимонад «Дюшес»", "Классический лимонад со вкусом груши, 1 л", 99.90m, 35, "1 л", "Напитки", "lemonade", "🥤"),

        new("Макароны спагетти", "Спагетти из твёрдых сортов пшеницы, 450 г", 109.90m, 40, "450 г", "Бакалея", "spaghetti", "🍝"),
        new("Рис басмати", "Длиннозерный рис басмати, 500 г", 149.90m, 35, "500 г", "Бакалея", "rice", "🍚"),
        new("Гречка ядрица", "Гречневая крупа первого сорта, 800 г", 89.90m, 45, "800 г", "Бакалея", "buckwheat", "🌾"),
        new("Масло оливковое Extra Virgin", "Оливковое масло первого холодного отжима, 500 мл", 649.90m, 15, "500 мл", "Бакалея", "olive-oil", "🫒"),
        new("Мёд цветочный", "Натуральный цветочный мёд, 250 г", 349.90m, 18, "250 г", "Бакалея", "honey", "🍯"),

        new("Шоколад тёмный 70%", "Шоколад с высоким содержанием какао, 90 г", 149.90m, 40, "90 г", "Сладости", "chocolate", "🍫"),
        new("Печенье овсяное", "Овсяное печенье с изюмом, 300 г", 119.90m, 32, "300 г", "Сладости", "cookies", "🍪"),
        new("Мороженое пломбир", "Пломбир классический в вафельном стакане, 400 г", 229.90m, 28, "400 г", "Сладости", "ice-cream", "🍨"),

        new("Хлеб бородинский", "Бородинский хлеб на закваске, 400 г", 69.90m, 30, "400 г", "Хлеб и выпечка", "bread", "🍞", true),
        new("Багет французский", "Хрустящий багет из пшеничной муки, 250 г", 89.90m, 25, "250 г", "Хлеб и выпечка", "baguette", "🥖"),
        new("Круассаны с маслом", "Слоёные круассаны, 2 шт.", 129.90m, 20, "2 шт.", "Хлеб и выпечка", "croissants", "🥐"),

        new("Пельмени домашние", "Пельмени из говядины и свинины, 500 г", 349.90m, 25, "500 г", "Заморозка", "dumplings", "🥟"),
        new("Блинчики с творогом", "Замороженные блинчики с творожной начинкой, 400 г", 249.90m, 20, "400 г", "Заморозка", "pancakes", "🥞"),
        new("Овощная смесь", "Брокколи, цветная капуста и морковь, 400 г", 159.90m, 30, "400 г", "Заморозка", "vegetables-frozen", "🥦")
    ];

    public static async Task InitializeAsync(AppDbContext db)
    {
        await EnsureUsersAsync(db);

        Dictionary<string, Category> categories;
        if (!await db.Categories.AnyAsync())
        {
            categories = CategoryNames.ToDictionary(
                name => name,
                name => new Category { Name = name });

            db.Categories.AddRange(categories.Values);
            await db.SaveChangesAsync();
        }
        else
        {
            categories = await db.Categories.ToDictionaryAsync(c => c.Name);
        }

        if (!await db.Products.AnyAsync())
        {
            foreach (var seed in Products)
            {
                if (!categories.TryGetValue(seed.Category, out var category))
                {
                    continue;
                }

                db.Products.Add(new Product
                {
                    Name = seed.Name,
                    NameLower = seed.Name.ToLowerInvariant(),
                    Description = seed.Description,
                    Price = seed.Price,
                    StockQuantity = seed.Stock,
                    Unit = seed.Unit,
                    ImageUrl = $"/images/products/{seed.Image}.jpg",
                    CategoryId = category.Id,
                    IsActive = true,
                    IsFeatured = seed.Featured
                });
            }

            await db.SaveChangesAsync();
        }

        // В старых демо-базах изображения были SVG-иллюстрациями.
        // После перехода на фотографии заменяем расширение у существующих записей.
        await db.Database.ExecuteSqlRawAsync(
            "UPDATE Products SET ImageUrl = replace(ImageUrl, '.svg', '.jpg') " +
            "WHERE ImageUrl LIKE '/images/products/%.svg'");

        if (!await db.Orders.AnyAsync())
        {
            await SeedDemoOrdersAsync(db);
        }
    }

    private static async Task EnsureUsersAsync(AppDbContext db)
    {
        var users = new[]
        {
            new User
            {
                Email = "customer@dostavkapro.ru",
                FullName = "Анна Смирнова",
                Phone = "+7 (999) 123-45-67",
                Role = Roles.Customer,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Customer123!"),
                IsActive = true,
                IsAvailable = true
            },
            new User
            {
                Email = "admin@dostavkapro.ru",
                FullName = "Ирина Петрова",
                Phone = "+7 (999) 765-43-21",
                Role = Roles.Employee,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
                IsActive = true,
                IsAvailable = true
            },
            new User
            {
                Email = "courier@dostavkapro.ru",
                FullName = "Дмитрий Волков",
                Phone = "+7 (999) 111-22-33",
                Role = Roles.Courier,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Courier123!"),
                IsActive = true,
                IsAvailable = false
            },
            new User
            {
                Email = "courier2@dostavkapro.ru",
                FullName = "Максим Орлов",
                Phone = "+7 (999) 444-55-66",
                Role = Roles.Courier,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Courier123!"),
                IsActive = true,
                IsAvailable = true
            }
        };

        foreach (var user in users)
        {
            if (!await db.Users.AnyAsync(u => u.Email == user.Email))
            {
                user.CreatedAt = DateTime.UtcNow.AddDays(-30);
                db.Users.Add(user);
            }
        }

        await db.SaveChangesAsync();
    }

    private static async Task SeedDemoOrdersAsync(AppDbContext db)
    {
        var customer = await db.Users.FirstOrDefaultAsync(u => u.Email == "customer@dostavkapro.ru");
        var courier1 = await db.Users.FirstOrDefaultAsync(u => u.Email == "courier@dostavkapro.ru");
        var products = await db.Products.ToDictionaryAsync(p => p.Name);
        var now = DateTime.UtcNow;

        if (customer is null || products.Count == 0)
        {
            return;
        }

        var order1 = AddOrder(
            db, customer, products, now.AddHours(-2), OrderStatuses.New,
            "Москва, ул. Тверская, 12, кв. 5",
            [("Молоко «Домик в деревне» 3,2%", 2), ("Хлеб бородинский", 1), ("Яблоки Гала", 1)],
            "Позвоните за 10 минут до прибытия.");
        await db.SaveChangesAsync();

        var order2 = AddOrder(
            db, customer, products, now.AddHours(-8), OrderStatuses.Collected,
            "Москва, Ленинский пр-т, 42, кв. 118",
            [("Куриная грудка", 1), ("Макароны спагетти", 1), ("Помидоры черри", 2)]);
        await db.SaveChangesAsync();

        var order3 = AddOrder(
            db, customer, products, now.AddDays(-1), OrderStatuses.HandedToCourier,
            "Москва, ул. Арбат, 24, кв. 7",
            [("Кофе зерновой Arabica", 1), ("Сыр «Российский» 45%", 1), ("Бананы", 1)],
            "Код домофона 2456.");
        await db.SaveChangesAsync();

        var order4 = AddOrder(
            db, customer, products, now.AddDays(-3), OrderStatuses.Delivered,
            "Москва, Кутузовский пр-т, 15, кв. 3",
            [("Масло оливковое Extra Virgin", 1), ("Рис басмати", 1), ("Шоколад тёмный 70%", 2)]);
        await db.SaveChangesAsync();

        var order5 = AddOrder(
            db, customer, products, now.AddDays(-5), OrderStatuses.Cancelled,
            "Москва, ул. Покровка, 8, кв. 12",
            [("Вода питьевая негазированная", 1), ("Печенье овсяное", 1)],
            restoreStock: true);
        await db.SaveChangesAsync();

        if (courier1 is not null)
        {
            db.Assignments.Add(new DeliveryAssignment
            {
                OrderId = order3.Id,
                CourierId = courier1.Id,
                Status = AssignmentStatuses.Assigned,
                AssignedAt = now.AddHours(-20)
            });

            db.Assignments.Add(new DeliveryAssignment
            {
                OrderId = order4.Id,
                CourierId = courier1.Id,
                Status = AssignmentStatuses.Delivered,
                AssignedAt = now.AddDays(-3).AddHours(2),
                CompletedAt = now.AddDays(-2).AddHours(20)
            });

            courier1.IsAvailable = false;
        }

        await db.SaveChangesAsync();
    }

    private static Order AddOrder(
        AppDbContext db,
        User customer,
        Dictionary<string, Product> products,
        DateTime createdAt,
        string status,
        string address,
        (string Name, int Quantity)[] lines,
        string? comment = null,
        bool restoreStock = false)
    {
        var order = new Order
        {
            Customer = customer,
            CustomerId = customer.Id,
            DeliveryAddress = address,
            Phone = customer.Phone,
            Comment = comment,
            Status = status,
            CreatedAt = createdAt,
            SearchText = $"{customer.FullName} {customer.Email} {address} {customer.Phone}"
                .ToLowerInvariant()
        };

        foreach (var (name, quantity) in lines)
        {
            if (!products.TryGetValue(name, out var product))
            {
                continue;
            }

            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                Product = product,
                Quantity = quantity,
                PriceAtOrder = product.Price
            });

            if (!restoreStock)
            {
                product.StockQuantity -= quantity;
            }
        }

        db.Orders.Add(order);
        return order;
    }
}
