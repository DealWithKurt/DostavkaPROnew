using DostavkaPro.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace DostavkaPro.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<DeliveryAssignment> Assignments => Set<DeliveryAssignment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // SQLite не умеет сравнивать и сортировать decimal, поэтому деньги
        // хранятся целым числом копеек. В приложении работа идёт с decimal.
        var moneyConverter = new ValueConverter<decimal, long>(
            value => (long)Math.Round(value * 100m, MidpointRounding.AwayFromZero),
            value => value / 100m);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(x => x.Email).IsUnique();
            entity.Property(x => x.Email).HasMaxLength(100).IsRequired();
            entity.Property(x => x.FullName).HasMaxLength(150).IsRequired();
            entity.Property(x => x.PasswordHash).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Role).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Phone).HasMaxLength(30);
            entity.ToTable(t => t.HasCheckConstraint(
                "CK_Users_Role",
                "\"Role\" IN ('Покупатель', 'Сотрудник', 'Курьер')"));
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasIndex(x => x.Name).IsUnique();
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.NameLower).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(2000);
            entity.Property(x => x.Unit).HasMaxLength(30);
            entity.Property(x => x.ImageUrl).HasMaxLength(500);
            entity.Property(x => x.Price).HasConversion(moneyConverter).IsRequired();
            entity.HasIndex(x => x.NameLower);
            entity.HasIndex(x => new { x.CategoryId, x.IsActive });
            entity.HasOne(x => x.Category)
                .WithMany(x => x.Products)
                .HasForeignKey(x => x.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Products_Price", "\"Price\" > 0");
                t.HasCheckConstraint("CK_Products_Stock", "\"StockQuantity\" >= 0");
            });
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.Property(x => x.DeliveryAddress).HasMaxLength(300).IsRequired();
            entity.Property(x => x.Phone).HasMaxLength(30);
            entity.Property(x => x.Comment).HasMaxLength(500);
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            entity.Property(x => x.SearchText).HasMaxLength(700);
            entity.HasIndex(x => new { x.CustomerId, x.CreatedAt });
            entity.HasIndex(x => x.Status);
            entity.HasOne(x => x.Customer)
                .WithMany(x => x.Orders)
                .HasForeignKey(x => x.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.ToTable(t => t.HasCheckConstraint(
                "CK_Orders_Status",
                "\"Status\" IN ('Новый', 'Собран', 'Передан курьеру', 'Доставлен', 'Отменён')"));
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.Property(x => x.PriceAtOrder).HasConversion(moneyConverter).IsRequired();
            entity.HasOne(x => x.Order)
                .WithMany(x => x.Items)
                .HasForeignKey(x => x.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Product)
                .WithMany(x => x.OrderItems)
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.ToTable(t =>
            {
                t.HasCheckConstraint("CK_OrderItems_Quantity", "\"Quantity\" > 0");
                t.HasCheckConstraint("CK_OrderItems_Price", "\"PriceAtOrder\" > 0");
            });
        });

        modelBuilder.Entity<DeliveryAssignment>(entity =>
        {
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            // На один заказ — не более одного курьера.
            entity.HasIndex(x => x.OrderId).IsUnique();
            // Один курьер не может иметь два активных назначения одновременно.
            entity.HasIndex(x => x.CourierId)
                .IsUnique()
                .HasFilter("\"Status\" = 'Назначен'");
            entity.HasOne(x => x.Order)
                .WithOne(x => x.Assignment)
                .HasForeignKey<DeliveryAssignment>(x => x.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Courier)
                .WithMany(x => x.Deliveries)
                .HasForeignKey(x => x.CourierId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.ToTable(t => t.HasCheckConstraint(
                "CK_Assignments_Status",
                "\"Status\" IN ('Назначен', 'Доставлен', 'Отменён')"));
        });
    }
}
