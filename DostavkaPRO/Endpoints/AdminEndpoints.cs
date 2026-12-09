using System.Security.Claims;
using DostavkaPro.Contracts;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using DostavkaPro.Services;

namespace DostavkaPro.Endpoints;

public static class AdminEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var admin = api.MapGroup("/admin")
            .WithTags("Панель сотрудника")
            .RequireAuthorization(p => p.RequireRole(Roles.Employee));

        MapProducts(admin);
        MapCategories(admin);
        MapOrders(admin);
        MapCouriers(admin);
        MapAssignments(admin);

        admin.MapGet("/stats", async (AdminStatsService stats) =>
                Results.Ok(await stats.GetAsync()))
            .WithSummary("Сводная статистика");
    }

    private static void MapProducts(RouteGroupBuilder admin)
    {
        var group = admin.MapGroup("/products");

        group.MapGet("", async ([AsParameters] ProductQuery query, CatalogService catalog) =>
            {
                query.IncludeInactive = true;
                return Results.Ok(await catalog.GetProductsAsync(query, admin: true));
            })
            .WithSummary("Все товары, включая неактивные");

        group.MapGet("/{id:int}", async (int id, CatalogService catalog) =>
                Results.Ok(await catalog.GetProductAsync(id, includeInactive: true)))
            .WithSummary("Товар по идентификатору");

        group.MapPost("", async (ProductRequest request, CatalogService catalog) =>
            {
                var product = await catalog.CreateProductAsync(request);
                return Results.Created($"/api/admin/products/{product.Id}", product);
            })
            .WithSummary("Добавление товара");

        group.MapPut("/{id:int}", async (int id, ProductRequest request, CatalogService catalog) =>
                Results.Ok(await catalog.UpdateProductAsync(id, request)))
            .WithSummary("Редактирование товара");

        group.MapPatch("/{id:int}/active", async (
                int id,
                SetActiveRequest request,
                CatalogService catalog) =>
                Results.Ok(await catalog.SetProductActiveAsync(id, request.IsActive)))
            .WithSummary("Активация или деактивация товара");

        group.MapDelete("/{id:int}", async (int id, CatalogService catalog) =>
            {
                await catalog.DeleteProductAsync(id);
                return Results.NoContent();
            })
            .WithSummary("Мягкое удаление товара");
    }

    private static void MapCategories(RouteGroupBuilder admin)
    {
        var group = admin.MapGroup("/categories");

        group.MapGet("", async (CatalogService catalog) =>
                Results.Ok(await catalog.GetCategoriesAsync(admin: true)))
            .WithSummary("Категории с количеством товаров");

        group.MapPost("", async (CategoryRequest request, CatalogService catalog) =>
            {
                var category = await catalog.CreateCategoryAsync(request);
                return Results.Created($"/api/admin/categories/{category.Id}", category);
            })
            .WithSummary("Создание категории");

        group.MapPut("/{id:int}", async (int id, CategoryRequest request, CatalogService catalog) =>
                Results.Ok(await catalog.UpdateCategoryAsync(id, request)))
            .WithSummary("Изменение категории");

        group.MapDelete("/{id:int}", async (int id, CatalogService catalog) =>
            {
                await catalog.DeleteCategoryAsync(id);
                return Results.NoContent();
            })
            .WithSummary("Удаление категории");
    }

    private static void MapOrders(RouteGroupBuilder admin)
    {
        var group = admin.MapGroup("/orders");

        group.MapGet("", async ([AsParameters] OrderQuery query, OrderService orders) =>
                Results.Ok(await orders.GetAdminOrdersAsync(query)))
            .WithSummary("Все заказы с фильтрами и пагинацией");

        group.MapGet("/{id:int}", async (int id, OrderService orders) =>
                Results.Ok(await orders.GetByIdAsync(id)))
            .WithSummary("Подробная информация о заказе");

        group.MapPatch("/{id:int}/status", async (
                int id,
                StatusRequest request,
                OrderService orders) =>
                Results.Ok(await orders.ChangeStatusAsync(id, request.Status)))
            .WithSummary("Изменение статуса заказа");
    }

    private static void MapCouriers(RouteGroupBuilder admin)
    {
        var group = admin.MapGroup("/couriers");

        group.MapGet("", async (DeliveryService delivery) =>
                Results.Ok(await delivery.GetCouriersAsync()))
            .WithSummary("Список курьеров");

        group.MapGet("/available", async (DeliveryService delivery) =>
                Results.Ok(await delivery.GetAvailableCouriersAsync()))
            .WithSummary("Свободные курьеры");

        group.MapPost("", async (CourierRequest request, DeliveryService delivery) =>
            {
                var courier = await delivery.CreateCourierAsync(request);
                return Results.Created($"/api/admin/couriers/{courier.Id}", courier);
            })
            .WithSummary("Добавление курьера");

        group.MapPut("/{id:int}", async (int id, CourierRequest request, DeliveryService delivery) =>
                Results.Ok(await delivery.UpdateCourierAsync(id, request)))
            .WithSummary("Редактирование курьера");

        group.MapDelete("/{id:int}", async (int id, DeliveryService delivery) =>
            {
                await delivery.DeleteCourierAsync(id);
                return Results.NoContent();
            })
            .WithSummary("Деактивация или удаление курьера");
    }

    private static void MapAssignments(RouteGroupBuilder admin)
    {
        var group = admin.MapGroup("/assignments");

        group.MapGet("", async (DeliveryService delivery) =>
                Results.Ok(await delivery.GetAssignmentsAsync()))
            .WithSummary("Все назначения доставки");

        group.MapPost("", async (AssignRequest request, DeliveryService delivery) =>
            {
                var order = await delivery.AssignAsync(request.OrderId, request.CourierId);
                return Results.Created($"/api/orders/{order.Id}", order);
            })
            .WithSummary("Назначение курьера на заказ");
    }
}
