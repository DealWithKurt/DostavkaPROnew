using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace DostavkaPro.Data;

/// <summary>Фабрика контекста для команд dotnet ef (миграции).</summary>
public sealed class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite("Data Source=dostavkapro.db")
            .Options;

        return new AppDbContext(options);
    }
}
