using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;

namespace DostavkaPro.Tests;

/// <summary>Поднимает реальный ASP.NET Core API на отдельной временной SQLite-базе.</summary>
public sealed class ApiWebFactory : WebApplicationFactory<Program>
{
    private readonly string _databasePath = Path.Combine(
        AppContext.BaseDirectory,
        $"dostavkapro-integration-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = $"Data Source={_databasePath}",
                ["Jwt:Key"] = "integration-test-key-that-is-long-enough-for-hmac-123456789",
                ["Jwt:Issuer"] = "DostavkaPro.Tests",
                ["Jwt:Audience"] = "DostavkaPro.Tests",
                ["Logging:LogLevel:Default"] = "Warning",
                ["Logging:LogLevel:Microsoft.AspNetCore"] = "Warning"
            });
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);

        if (!disposing)
        {
            return;
        }

        SqliteConnection.ClearAllPools();

        foreach (var suffix in new[] { string.Empty, "-wal", "-shm" })
        {
            var path = _databasePath + suffix;
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
    }
}
