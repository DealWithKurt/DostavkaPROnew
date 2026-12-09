using System.Security.Claims;
using DostavkaPro.Contracts;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using DostavkaPro.Services;

namespace DostavkaPro.Endpoints;

public static class OrderEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/orders")
            .WithTags("Заказы")
            .RequireAuthorization();

        group.MapPost("", async (
                CreateOrderRequest request,
                ClaimsPrincipal principal,
                OrderService orders) =>
            {
                var order = await orders.CreateAsync(principal.GetUserId(), request);
                return Results.Created($"/api/orders/{order.Id}", order);
            })
            .RequireAuthorization(p => p.RequireRole(Roles.Customer))
            .WithSummary("Оформление заказа покупателем");

        group.MapGet("/my", async (ClaimsPrincipal principal, OrderService orders) =>
                Results.Ok(await orders.GetMyOrdersAsync(principal.GetUserId())))
            .RequireAuthorization(p => p.RequireRole(Roles.Customer))
            .WithSummary("История заказов покупателя");

        group.MapGet("/{id:int}", async (
                int id,
                ClaimsPrincipal principal,
                OrderService orders) =>
            {
                var order = await orders.GetForUserAsync(
                    id, principal.GetUserId(), principal.GetUserRole());
                return Results.Ok(order);
            })
            .WithSummary("Подробная информация о заказе");
    }
}
