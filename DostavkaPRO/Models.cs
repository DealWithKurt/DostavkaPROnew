using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;

namespace ДоставкаПро;

public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<DeliveryAssignment> Assignments => Set<DeliveryAssignment>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(x => x.Email).IsUnique();
        b.Entity<Category>().HasIndex(x => x.Name).IsUnique();
        b.Entity<Product>().Property(x => x.Price).HasPrecision(10,2);
        b.Entity<OrderItem>().Property(x => x.PriceAtOrder).HasPrecision(10,2);
        b.Entity<DeliveryAssignment>().HasIndex(x => x.OrderId).IsUnique();
    }
}
public class User { public int Id {get;set;} public string Email {get;set;}=""; public string PasswordHash {get;set;}=""; public string FullName {get;set;}=""; public string Role {get;set;}="Покупатель"; public bool? IsAvailable {get;set;} }
public class Category { public int Id {get;set;} public string Name {get;set;}=""; public List<Product> Products {get;set;}=[]; }
public class Product { public int Id {get;set;} public string Name {get;set;}=""; public string Description {get;set;}=""; public decimal Price {get;set;} public int StockQuantity {get;set;} public int CategoryId {get;set;} public Category? Category {get;set;} public string ImageUrl {get;set;}=""; public bool IsActive {get;set;}=true; }
public class Order { public int Id {get;set;} public int CustomerId {get;set;} public User? Customer {get;set;} public string DeliveryAddress {get;set;}=""; public string Status {get;set;}="Новый"; public DateTime CreatedAt {get;set;} public List<OrderItem> Items {get;set;}=[]; public DeliveryAssignment? Assignment {get;set;} }
public class OrderItem { public int Id {get;set;} public int OrderId {get;set;} public Order? Order {get;set;} public int ProductId {get;set;} public Product? Product {get;set;} public int Quantity {get;set;} public decimal PriceAtOrder {get;set;} }
public class DeliveryAssignment { public int Id {get;set;} public int OrderId {get;set;} public Order? Order {get;set;} public int CourierId {get;set;} public User? Courier {get;set;} public string Status {get;set;}="Назначен"; public DateTime AssignedAt {get;set;} }
public record RegisterDto(string Email,string Password,string FullName);
public record LoginDto(string Email,string Password);
public record CreateOrderDto(string DeliveryAddress,List<OrderLineDto> Items);
public record OrderLineDto(int ProductId,int Quantity);
public record StatusDto(string Status);
public record ProductDto(string Name,string? Description,decimal Price,int StockQuantity,int CategoryId,string? ImageUrl);
public record AssignDto(int OrderId,int CourierId);
public record AuthResponse(string Token,int Id,string Name,string Role);
public static class AuthResult
{
    public static AuthResponse Create(User u,IConfiguration cfg)
    {
        var claims = new[] { new Claim(ClaimTypes.NameIdentifier,u.Id.ToString()), new Claim(ClaimTypes.Name,u.FullName), new Claim(ClaimTypes.Role,u.Role) };
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!));
        var token = new JwtSecurityToken(cfg["Jwt:Issuer"],cfg["Jwt:Audience"],claims,expires:DateTime.UtcNow.AddHours(12),signingCredentials:new SigningCredentials(key,SecurityAlgorithms.HmacSha256));
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token),u.Id,u.FullName,u.Role);
    }
}
public static class SeedData
{
    public static async Task Initialize(AppDb db)
    {
        if (!await db.Categories.AnyAsync())
        {
            var cats = new[] { new Category{Name="Пицца"},new Category{Name="Суши"},new Category{Name="Бургеры"},new Category{Name="Салаты"},new Category{Name="Десерты"} };
            db.Categories.AddRange(cats); await db.SaveChangesAsync();
            db.Products.AddRange(
                new Product{Name="Пицца Маргарита",Description="Тесто, сыр, томаты",Price=550,StockQuantity=30,CategoryId=cats[0].Id,ImageUrl=""},
                new Product{Name="Сет Филадельфия",Description="Роллы с лососем",Price=890,StockQuantity=20,CategoryId=cats[1].Id},
                new Product{Name="Чизбургер",Description="Булочка, котлета, сыр",Price=420,StockQuantity=25,CategoryId=cats[2].Id},
                new Product{Name="Салат Цезарь",Description="Курица, салат, сыр",Price=390,StockQuantity=18,CategoryId=cats[3].Id},
                new Product{Name="Чизкейк",Description="Нежный сливочный десерт",Price=290,StockQuantity=15,CategoryId=cats[4].Id});
        }
        if (!await db.Users.AnyAsync())
        {
            db.Users.AddRange(
                new User{Email="admin@dostavkapro.ru",FullName="Администратор",Role="Сотрудник",PasswordHash=BCrypt.Net.BCrypt.HashPassword("Admin123!")},
                new User{Email="courier@dostavkapro.ru",FullName="Тестовый курьер",Role="Курьер",IsAvailable=true,PasswordHash=BCrypt.Net.BCrypt.HashPassword("Courier123!")}
            );
        }
        await db.SaveChangesAsync();
    }
}
