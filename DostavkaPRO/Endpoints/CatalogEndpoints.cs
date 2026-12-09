using DostavkaPro.Contracts;
using DostavkaPro.Services;
using Microsoft.AspNetCore.Mvc;

namespace DostavkaPro.Endpoints;

public static class CatalogEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/categories", async (CatalogService catalog) =>
                Results.Ok(await catalog.GetCategoriesAsync()))
            .AllowAnonymous()
            .WithTags("Каталог")
            .WithSummary("Список категорий");

        api.MapGet("/products", async ([AsParameters] ProductQuery query, CatalogService catalog) =>
                Results.Ok(await catalog.GetProductsAsync(query)))
            .AllowAnonymous()
            .WithTags("Каталог")
            .WithSummary("Каталог товаров с поиском, фильтрами, сортировкой и пагинацией");

        api.MapGet("/products/{id:int}", async (int id, CatalogService catalog) =>
                Results.Ok(await catalog.GetProductAsync(id)))
            .AllowAnonymous()
            .WithTags("Каталог")
            .WithSummary("Подробная информация о товаре");
    }
}
