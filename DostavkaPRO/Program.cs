
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using ДоставкаПро;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDb>(o =>
    o.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddEndpointsApiExplorer();

// Защита от циклических ссылок при преобразовании объектов в JSON
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.ReferenceHandler =
        System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
});

// Swagger с JWT-авторизацией
builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Вставьте JWT-токен"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Не задан Jwt:Key в appsettings.json");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// Инициализация базы данных
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    await db.Database.EnsureCreatedAsync();
    await SeedData.Initialize(db);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

// Проверка работы API
app.MapGet("/api/health", () =>
    Results.Ok(new { status = "ok", app = "ДоставкаПРО" }));

// Категории
app.MapGet("/api/categories", async (AppDb db) =>
    Results.Ok(await db.Categories
        .OrderBy(x => x.Name)
        .ToListAsync()));

// Каталог товаров
app.MapGet("/api/products", async (
    AppDb db,
    string? search,
    int? categoryId,
    string? sort,
    int page = 1,
    int pageSize = 50) =>
{
    page = Math.Max(1, page);
    pageSize = Math.Clamp(pageSize, 1, 50);

    var q = db.Products
        .Include(p => p.Category)
        .Where(p => p.IsActive)
        .AsQueryable();

    if (!string.IsNullOrWhiteSpace(search))
        q = q.Where(p => p.Name.ToLower().Contains(search.ToLower()));

    if (categoryId.HasValue)
        q = q.Where(p => p.CategoryId == categoryId.Value);

    q = sort == "price_asc"
        ? q.OrderBy(p => p.Price)
        : sort == "price_desc"
            ? q.OrderByDescending(p => p.Price)
            : q.OrderBy(p => p.Id);

    var total = await q.CountAsync();

    var items = await q
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(p => new
        {
            p.Id,
            p.Name,
            p.Description,
            p.Price,
            p.StockQuantity,
            p.ImageUrl,
            p.CategoryId,
            Category = p.Category == null ? null : p.Category.Name
        })
        .ToListAsync();

    return Results.Ok(new { items, total, page, pageSize });
});

// Регистрация покупателя
app.MapPost("/api/auth/register", async (
    RegisterDto dto,
    AppDb db,
    IConfiguration cfg) =>
{
    if (string.IsNullOrWhiteSpace(dto.Email) ||
        string.IsNullOrWhiteSpace(dto.Password) ||
        dto.Password.Length < 6 ||
        string.IsNullOrWhiteSpace(dto.FullName))
    {
        return Results.BadRequest(new
        {
            message = "Укажите имя, email и пароль не короче 6 символов."
        });
    }

    var email = dto.Email.Trim().ToLower();

    if (await db.Users.AnyAsync(u => u.Email == email))
        return Results.Conflict(new
        {
            message = "Пользователь с таким email уже существует."
        });

    var user = new User
    {
        Email = email,
        FullName = dto.FullName.Trim(),
        PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
        Role = "Покупатель"
    };

    db.Users.Add(user);
    await db.SaveChangesAsync();

    return Results.Ok(AuthResult.Create(user, cfg));
});

// Вход
app.MapPost("/api/auth/login", async (
    LoginDto dto,
    AppDb db,
    IConfiguration cfg) =>
{
    var email = (dto.Email ?? "").Trim().ToLower();

    var user = await db.Users.FirstOrDefaultAsync(
        u => u.Email == email);

    if (user is null ||
        !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
        return Results.Unauthorized();

    return Results.Ok(AuthResult.Create(user, cfg));
});

// Информация о текущем пользователе
app.MapGet("/api/me", (ClaimsPrincipal principal) =>
    Results.Ok(new
    {
        id = principal.FindFirstValue(ClaimTypes.NameIdentifier),
        name = principal.Identity?.Name,
        role = principal.FindFirstValue(ClaimTypes.Role)
    }))
    .RequireAuthorization();

// Создание заказа
app.MapPost("/api/orders", async (
    CreateOrderDto dto,
    ClaimsPrincipal user,
    AppDb db) =>
{
    var customerId = int.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    if (string.IsNullOrWhiteSpace(dto.DeliveryAddress) ||
        dto.Items == null ||
        dto.Items.Count == 0)
    {
        return Results.BadRequest(new
        {
            message = "Добавьте товары и укажите адрес доставки."
        });
    }

    await using var tx = await db.Database.BeginTransactionAsync();

    var order = new Order
    {
        CustomerId = customerId,
        DeliveryAddress = dto.DeliveryAddress.Trim(),
        Status = "Новый",
        CreatedAt = DateTime.UtcNow
    };

    foreach (var item in dto.Items)
    {
        // Проверка количества и наличия товара
        if (!OrderService.CanOrder(
            0,
            item.Quantity))
        {
            return Results.BadRequest(new
            {
                message = "Количество должно быть больше нуля."
            });
        }

        var product = await db.Products.FirstOrDefaultAsync(
            p => p.Id == item.ProductId && p.IsActive);

        if (product is null)
            return Results.BadRequest(new
            {
                message = "Товар не найден."
            });

        // Проверка остатка на складе
        if (!OrderService.CanOrder(
            product.StockQuantity,
            item.Quantity))
        {
            return Results.BadRequest(new
            {
                message = $"Недостаточно товара «{product.Name}» на складе."
            });
        }

        product.StockQuantity -= item.Quantity;

        order.Items.Add(new OrderItem
        {
            ProductId = product.Id,
            Quantity = item.Quantity,
            PriceAtOrder = product.Price
        });
    }

    db.Orders.Add(order);
    await db.SaveChangesAsync();
    await tx.CommitAsync();

    return Results.Ok(new
    {
        order.Id,
        order.Status,
        total = order.Items.Sum(i => i.PriceAtOrder * i.Quantity)
    });
})
.RequireAuthorization();

// История заказов покупателя
// Сумма вычисляется в C#, чтобы избежать ошибки SQLite Sum(decimal)
app.MapGet("/api/orders/my", async (
    ClaimsPrincipal user,
    AppDb db) =>
{
    var id = int.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var orders = await db.Orders
        .AsNoTracking()
        .Where(o => o.CustomerId == id)
        .Include(o => o.Items)
        .ThenInclude(i => i.Product)
        .OrderByDescending(o => o.CreatedAt)
        .ToListAsync();

    var result = orders.Select(o => new
    {
        o.Id,
        o.Status,
        o.DeliveryAddress,
        o.CreatedAt,

        total = o.Items.Sum(i =>
            i.PriceAtOrder * i.Quantity),

        items = o.Items.Select(i => new
        {
            product = i.Product == null
                ? "Товар удалён"
                : i.Product.Name,
            i.Quantity,
            i.PriceAtOrder
        }).ToList()
    }).ToList();

    return Results.Ok(result);
})
.RequireAuthorization();

// Заказы для сотрудника
app.MapGet("/api/admin/orders", async (AppDb db) =>
{
    var orders = await db.Orders
        .AsNoTracking()
        .Include(o => o.Items)
        .ThenInclude(i => i.Product)
        .Include(o => o.Customer)
        .OrderByDescending(o => o.CreatedAt)
        .ToListAsync();

    var result = orders.Select(o => new
    {
        o.Id,
        customer = o.Customer == null
            ? "Покупатель удалён"
            : o.Customer.FullName,
        o.DeliveryAddress,
        o.Status,
        o.CreatedAt,

        total = o.Items.Sum(i =>
            i.PriceAtOrder * i.Quantity),

        items = o.Items.Select(i => new
        {
            name = i.Product == null
                ? "Товар удалён"
                : i.Product.Name,
            i.Quantity,
            i.PriceAtOrder
        }).ToList()
    }).ToList();

    return Results.Ok(result);
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Изменение статуса заказа
app.MapPatch("/api/admin/orders/{id:int}/status", async (
    int id,
    StatusDto dto,
    AppDb db) =>
{
    var order = await db.Orders.FindAsync(id);

    if (order is null)
        return Results.NotFound();

    var allowed = new[]
    {
        "Новый",
        "Собран",
        "Передан курьеру",
        "Доставлен",
        "Отменён"
    };

    if (!allowed.Contains(dto.Status))
        return Results.BadRequest(new
        {
            message = "Недопустимый статус."
        });

    order.Status = dto.Status;
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        order.Id,
        order.Status
    });
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Товары для панели сотрудника
app.MapGet("/api/admin/products", async (AppDb db) =>
{
    var products = await db.Products
        .AsNoTracking()
        .Select(p => new
        {
            p.Id,
            p.Name,
            p.Description,
            p.Price,
            p.StockQuantity,
            p.ImageUrl,
            p.CategoryId,
            Category = p.Category == null
                ? null
                : new
                {
                    p.Category.Id,
                    p.Category.Name
                },
            p.IsActive
        })
        .ToListAsync();

    return Results.Ok(products);
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Добавление товара
app.MapPost("/api/admin/products", async (
    ProductDto dto,
    AppDb db) =>
{
    if (string.IsNullOrWhiteSpace(dto.Name) ||
        dto.Price <= 0 ||
        dto.StockQuantity < 0 ||
        !await db.Categories.AnyAsync(c => c.Id == dto.CategoryId))
    {
        return Results.BadRequest(new
        {
            message = "Проверьте название, цену, остаток и категорию."
        });
    }

    var p = new Product
    {
        Name = dto.Name.Trim(),
        Description = dto.Description ?? "",
        Price = dto.Price,
        StockQuantity = dto.StockQuantity,
        CategoryId = dto.CategoryId,
        ImageUrl = dto.ImageUrl ?? "",
        IsActive = true
    };

    db.Products.Add(p);
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        p.Id,
        p.Name,
        p.Description,
        p.Price,
        p.StockQuantity,
        p.CategoryId,
        p.ImageUrl,
        p.IsActive
    });
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Редактирование товара
app.MapPut("/api/admin/products/{id:int}", async (
    int id,
    ProductDto dto,
    AppDb db) =>
{
    var p = await db.Products.FindAsync(id);

    if (p is null)
        return Results.NotFound();

    if (string.IsNullOrWhiteSpace(dto.Name) ||
        dto.Price <= 0 ||
        dto.StockQuantity < 0 ||
        !await db.Categories.AnyAsync(c => c.Id == dto.CategoryId))
    {
        return Results.BadRequest(new
        {
            message = "Проверьте название, цену, остаток и категорию."
        });
    }

    p.Name = dto.Name.Trim();
    p.Description = dto.Description ?? "";
    p.Price = dto.Price;
    p.StockQuantity = dto.StockQuantity;
    p.CategoryId = dto.CategoryId;
    p.ImageUrl = dto.ImageUrl ?? "";

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        p.Id,
        p.Name,
        p.Description,
        p.Price,
        p.StockQuantity,
        p.CategoryId,
        p.ImageUrl,
        p.IsActive
    });
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Удаление товара (мягкое удаление)
app.MapDelete("/api/admin/products/{id:int}", async (
    int id,
    AppDb db) =>
{
    var p = await db.Products.FindAsync(id);

    if (p is null)
        return Results.NotFound();

    p.IsActive = false;
    await db.SaveChangesAsync();

    return Results.NoContent();
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Список курьеров
app.MapGet("/api/admin/couriers", async (AppDb db) =>
    Results.Ok(await db.Users
        .Where(u => u.Role == "Курьер")
        .Select(u => new
        {
            u.Id,
            u.FullName,
            u.Email,
            u.IsAvailable
        })
        .ToListAsync()))
    .RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Назначение курьера на заказ
app.MapPost("/api/admin/assignments", async (
    AssignDto dto,
    AppDb db) =>
{
    var order = await db.Orders.FindAsync(dto.OrderId);

    var courier = await db.Users.FirstOrDefaultAsync(
        u => u.Id == dto.CourierId && u.Role == "Курьер");

    if (order is null || courier is null)
        return Results.NotFound(new
        {
            message = "Заказ или курьер не найден."
        });

    if (order.Status == "Доставлен" || order.Status == "Отменён")
        return Results.BadRequest(new
        {
            message = "Нельзя назначить курьера на закрытый заказ."
        });

    if (await db.Assignments.AnyAsync(a => a.OrderId == dto.OrderId))
        return Results.Conflict(new
        {
            message = "На этот заказ уже назначен курьер."
        });

    if (await db.Assignments.AnyAsync(a =>
        a.CourierId == dto.CourierId &&
        a.Status != "Доставлен" &&
        a.Status != "Отменён"))
    {
        return Results.Conflict(new
        {
            message = "Курьер уже выполняет активный заказ."
        });
    }

    db.Assignments.Add(new DeliveryAssignment
    {
        OrderId = dto.OrderId,
        CourierId = dto.CourierId,
        Status = "Назначен",
        AssignedAt = DateTime.UtcNow
    });

    order.Status = "Передан курьеру";

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        message = "Курьер назначен."
    });
})
.RequireAuthorization(p => p.RequireRole("Сотрудник"));

// Задания курьера
app.MapGet("/api/courier/assignments", async (
    ClaimsPrincipal user,
    AppDb db) =>
{
    var id = int.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var assignments = await db.Assignments
        .AsNoTracking()
        .Where(a => a.CourierId == id)
        .Include(a => a.Order)
        .Select(a => new
        {
            a.Id,
            a.Status,
            orderId = a.OrderId,
            address = a.Order!.DeliveryAddress
        })
        .ToListAsync();

    return Results.Ok(assignments);
})
.RequireAuthorization(p => p.RequireRole("Курьер"));

// Подтверждение доставки
app.MapPatch("/api/courier/assignments/{id:int}/delivered", async (
    int id,
    ClaimsPrincipal user,
    AppDb db) =>
{
    var uid = int.Parse(
        user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var a = await db.Assignments
        .Include(x => x.Order)
        .FirstOrDefaultAsync(x => x.Id == id && x.CourierId == uid);

    if (a is null)
        return Results.NotFound();

    a.Status = "Доставлен";
    a.Order!.Status = "Доставлен";

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        message = "Доставка завершена."
    });
})
.RequireAuthorization(p => p.RequireRole("Курьер"));

app.MapFallbackToFile("index.html");

app.Run();
