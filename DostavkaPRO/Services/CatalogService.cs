using DostavkaPro.Contracts;
using DostavkaPro.Data;
using DostavkaPro.Infrastructure;
using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Services;

public sealed class CatalogService(AppDbContext db)
{
    private static readonly HashSet<string> AllowedSorts =
        ["popular", "price_asc", "price_desc", "name_asc", "name_desc", "new"];

    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(bool admin = false)
    {
        var query = db.Categories.AsNoTracking();

        return await query
            .OrderBy(c => c.Id)
            .Select(c => new CategoryDto(
                c.Id,
                c.Name,
                c.Products.Count(p => admin || p.IsActive)))
            .ToListAsync();
    }

    public async Task<CategoryDto> CreateCategoryAsync(CategoryRequest request)
    {
        var name = Validation.RequireText(request.Name, "Название категории", 2, 100);

        if (await IsCategoryNameTakenAsync(name))
        {
            throw AppErrors.Conflict("Категория с таким названием уже существует.");
        }

        var category = new Category { Name = name };
        db.Categories.Add(category);
        await db.SaveChangesAsync();

        return new CategoryDto(category.Id, category.Name, 0);
    }

    public async Task<CategoryDto> UpdateCategoryAsync(int id, CategoryRequest request)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id)
                       ?? throw AppErrors.NotFound("Категория не найдена.");

        var name = Validation.RequireText(request.Name, "Название категории", 2, 100);

        if (await IsCategoryNameTakenAsync(name, id))
        {
            throw AppErrors.Conflict("Категория с таким названием уже существует.");
        }

        category.Name = name;
        await db.SaveChangesAsync();

        var productsCount = await db.Products.CountAsync(p => p.CategoryId == id);
        return new CategoryDto(category.Id, category.Name, productsCount);
    }

    public async Task DeleteCategoryAsync(int id)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id)
                       ?? throw AppErrors.NotFound("Категория не найдена.");

        if (await db.Products.AnyAsync(p => p.CategoryId == id))
        {
            throw AppErrors.Conflict(
                "В категории есть товары. Переместите или удалите их перед удалением категории.");
        }

        db.Categories.Remove(category);
        await db.SaveChangesAsync();
    }

    public async Task<PagedResult<ProductDto>> GetProductsAsync(ProductQuery query, bool admin = false)
    {
        var page = Math.Max(1, query.Page ?? 1);
        var pageSize = Math.Clamp(query.PageSize ?? 12, 1, 50);

        if (query.MinPrice is < 0 || query.MaxPrice is < 0)
        {
            throw AppErrors.BadRequest("Стоимость не может быть отрицательной.");
        }

        if (query.MinPrice.HasValue && query.MaxPrice.HasValue && query.MinPrice > query.MaxPrice)
        {
            throw AppErrors.BadRequest("Минимальная цена не может быть больше максимальной.");
        }

        var sort = string.IsNullOrWhiteSpace(query.Sort) ? "popular" : query.Sort.Trim();
        if (!AllowedSorts.Contains(sort))
        {
            throw AppErrors.BadRequest("Недопустимый способ сортировки.");
        }

        IQueryable<Product> products = db.Products
            .AsNoTracking()
            .Include(p => p.Category);

        if (!admin)
        {
            products = products.Where(p => p.IsActive);
        }
        else if (query.IsActive.HasValue)
        {
            products = products.Where(p => p.IsActive == query.IsActive.Value);
        }
        else if (query.IncludeInactive != true)
        {
            products = products.Where(p => p.IsActive);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLowerInvariant();
            if (term.Length > 100)
            {
                throw AppErrors.BadRequest("Строка поиска слишком длинная.");
            }

            products = products.Where(p => p.NameLower.Contains(term));
        }

        if (query.CategoryId is > 0)
        {
            products = products.Where(p => p.CategoryId == query.CategoryId.Value);
        }

        if (query.MinPrice.HasValue)
        {
            products = products.Where(p => p.Price >= query.MinPrice.Value);
        }

        if (query.MaxPrice.HasValue)
        {
            products = products.Where(p => p.Price <= query.MaxPrice.Value);
        }

        var total = await products.CountAsync();

        products = sort switch
        {
            "price_asc" => products.OrderBy(p => p.Price).ThenBy(p => p.Id),
            "price_desc" => products.OrderByDescending(p => p.Price).ThenBy(p => p.Id),
            "name_asc" => products.OrderBy(p => p.Name).ThenBy(p => p.Id),
            "name_desc" => products.OrderByDescending(p => p.Name).ThenBy(p => p.Id),
            "new" => products.OrderByDescending(p => p.Id),
            _ => products.OrderByDescending(p => p.IsFeatured).ThenBy(p => p.Id)
        };

        var items = await products
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<ProductDto>(
            items.Select(DtoMapping.ToDto).ToList(),
            total,
            page,
            pageSize,
            (int)Math.Ceiling(total / (double)pageSize));
    }

    public async Task<ProductDto> GetProductAsync(int id, bool includeInactive = false)
    {
        var product = await db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .FirstOrDefaultAsync(p => p.Id == id && (includeInactive || p.IsActive))
            ?? throw AppErrors.NotFound("Товар не найден.");

        return DtoMapping.ToDto(product);
    }

    public async Task<ProductDto> CreateProductAsync(ProductRequest request)
    {
        var name = Validation.RequireText(request.Name, "Название товара", 2, 200);
        var description = Validation.OptionalText(request.Description, "Описание", 2000) ?? string.Empty;
        var price = Validation.RequirePrice(request.Price);
        var stock = Validation.RequireStock(request.StockQuantity);
        var unit = Validation.OptionalText(request.Unit, "Единица измерения", 30) ?? "шт.";
        var imageUrl = Validation.OptionalText(request.ImageUrl, "Изображение", 500)
                       ?? "/images/products/placeholder.svg";

        if (!await db.Categories.AnyAsync(c => c.Id == request.CategoryId))
        {
            throw AppErrors.BadRequest("Выбранная категория не существует.");
        }

        var product = new Product
        {
            Name = name,
            NameLower = name.ToLowerInvariant(),
            Description = description,
            Price = price,
            StockQuantity = stock,
            Unit = unit,
            ImageUrl = imageUrl,
            CategoryId = request.CategoryId,
            IsActive = true,
            IsFeatured = request.IsFeatured
        };

        db.Products.Add(product);
        await db.SaveChangesAsync();

        return await GetProductAsync(product.Id, includeInactive: true);
    }

    public async Task<ProductDto> UpdateProductAsync(int id, ProductRequest request)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id)
                      ?? throw AppErrors.NotFound("Товар не найден.");

        var name = Validation.RequireText(request.Name, "Название товара", 2, 200);
        var description = Validation.OptionalText(request.Description, "Описание", 2000) ?? string.Empty;
        var price = Validation.RequirePrice(request.Price);
        var stock = Validation.RequireStock(request.StockQuantity);
        var unit = Validation.OptionalText(request.Unit, "Единица измерения", 30) ?? "шт.";
        var imageUrl = Validation.OptionalText(request.ImageUrl, "Изображение", 500)
                       ?? "/images/products/placeholder.svg";

        if (!await db.Categories.AnyAsync(c => c.Id == request.CategoryId))
        {
            throw AppErrors.BadRequest("Выбранная категория не существует.");
        }

        product.Name = name;
        product.NameLower = name.ToLowerInvariant();
        product.Description = description;
        product.Price = price;
        product.StockQuantity = stock;
        product.Unit = unit;
        product.ImageUrl = imageUrl;
        product.CategoryId = request.CategoryId;
        product.IsFeatured = request.IsFeatured;

        await db.SaveChangesAsync();

        return await GetProductAsync(product.Id, includeInactive: true);
    }

    public async Task<ProductDto> SetProductActiveAsync(int id, bool isActive)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id)
                      ?? throw AppErrors.NotFound("Товар не найден.");

        product.IsActive = isActive;
        await db.SaveChangesAsync();

        return await GetProductAsync(product.Id, includeInactive: true);
    }

    public async Task DeleteProductAsync(int id)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id)
                      ?? throw AppErrors.NotFound("Товар не найден.");

        // Мягкое удаление сохраняет историю заказов.
        product.IsActive = false;
        await db.SaveChangesAsync();
    }

    private async Task<bool> IsCategoryNameTakenAsync(string name, int? exceptId = null)
    {
        var normalized = name.ToLowerInvariant();
        var names = await db.Categories
            .AsNoTracking()
            .Where(c => exceptId == null || c.Id != exceptId)
            .Select(c => c.Name)
            .ToListAsync();

        return names.Any(n => n.ToLowerInvariant() == normalized);
    }
}
