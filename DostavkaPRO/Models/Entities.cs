namespace DostavkaPro.Models;

public class User
{
    public int Id { get; set; }

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string Role { get; set; } = Roles.Customer;

    /// <summary>Телефон сотрудника или курьера (необязательно).</summary>
    public string? Phone { get; set; }

    /// <summary>Для курьера: готов ли он к новому назначению.</summary>
    public bool IsAvailable { get; set; } = true;

    /// <summary>Признак активной учётной записи. Деактивированный курьер не входит в систему.</summary>
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Order> Orders { get; set; } = [];

    public List<DeliveryAssignment> Deliveries { get; set; } = [];
}

public class Category
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public List<Product> Products { get; set; } = [];
}

public class Product
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Нормализованное название для регистронезависимого поиска в SQLite.</summary>
    public string NameLower { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public int StockQuantity { get; set; }

    /// <summary>Единица измерения: «1 л», «1 кг», «упаковка» и т. п.</summary>
    public string Unit { get; set; } = string.Empty;

    public string ImageUrl { get; set; } = string.Empty;

    public int CategoryId { get; set; }

    public Category? Category { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>Товар показывается в подборке «Популярное» на главной странице.</summary>
    public bool IsFeatured { get; set; }

    public List<OrderItem> OrderItems { get; set; } = [];
}

public class Order
{
    public int Id { get; set; }

    public int CustomerId { get; set; }

    public User? Customer { get; set; }

    public string DeliveryAddress { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Comment { get; set; }

    public string Status { get; set; } = OrderStatuses.New;

    /// <summary>Нормализованная строка для поиска по номеру, покупателю и адресу.</summary>
    public string SearchText { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<OrderItem> Items { get; set; } = [];

    public DeliveryAssignment? Assignment { get; set; }
}

public class OrderItem
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public Order? Order { get; set; }

    public int ProductId { get; set; }

    public Product? Product { get; set; }

    public int Quantity { get; set; }

    /// <summary>Цена товара на момент оформления заказа.</summary>
    public decimal PriceAtOrder { get; set; }
}

public class DeliveryAssignment
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public Order? Order { get; set; }

    public int CourierId { get; set; }

    public User? Courier { get; set; }

    public string Status { get; set; } = AssignmentStatuses.Assigned;

    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }
}
