using System.Security.Claims;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using DostavkaPro.Services;

namespace DostavkaPro.Endpoints;

public static class CourierEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        var group = api.MapGroup("/courier")
            .WithTags("Курьер")
            .RequireAuthorization(p => p.RequireRole(Roles.Courier));

        group.MapGet("/assignments", async (ClaimsPrincipal principal, DeliveryService delivery) =>
                Results.Ok(await delivery.GetCourierAssignmentsAsync(principal.GetUserId())))
            .WithSummary("Активные и завершённые назначения курьера");

        group.MapPatch("/assignments/{id:int}/delivered", async (
                int id,
                ClaimsPrincipal principal,
                DeliveryService delivery) =>
                Results.Ok(await delivery.CompleteDeliveryAsync(id, principal.GetUserId())))
            .WithSummary("Подтверждение выполнения доставки");
    }
}
