using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace DostavkaPro.Data;

/// <summary>
/// Инициализация базы: миграции + начальные данные.
/// Если рядом лежит старая база, созданная через EnsureCreated (без истории миграций),
/// она сохраняется в резервную копию и создаётся заново по актуальной схеме.
/// </summary>
public static class DatabaseInitializer
{
    public static async Task InitializeAsync(
        AppDbContext db,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        await BackupLegacyDatabaseIfNeededAsync(db, logger, cancellationToken);
        await db.Database.MigrateAsync(cancellationToken);
        await SeedData.InitializeAsync(db);
    }

    private static async Task BackupLegacyDatabaseIfNeededAsync(
        AppDbContext db,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        var connectionString = db.Database.GetConnectionString();
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return;
        }

        var dataSource = new SqliteConnectionStringBuilder(connectionString).DataSource;
        if (string.IsNullOrWhiteSpace(dataSource) || dataSource == ":memory:")
        {
            return;
        }

        var path = Path.GetFullPath(dataSource);
        if (!File.Exists(path))
        {
            return;
        }

        var isLegacy = false;

        await db.Database.OpenConnectionAsync(cancellationToken);
        try
        {
            await using var command = db.Database.GetDbConnection().CreateCommand();

            command.CommandText =
                "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = '__EFMigrationsHistory'";
            var hasHistory = Convert.ToInt64(await command.ExecuteScalarAsync(cancellationToken)) > 0;

            command.CommandText =
                "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'Users'";
            var hasUsers = Convert.ToInt64(await command.ExecuteScalarAsync(cancellationToken)) > 0;

            isLegacy = hasUsers && !hasHistory;
        }
        finally
        {
            await db.Database.CloseConnectionAsync();
        }

        if (!isLegacy)
        {
            return;
        }

        SqliteConnection.ClearAllPools();

        var backupPath = $"{path}.legacy-{DateTime.UtcNow:yyyyMMddHHmmss}.bak";
        File.Move(path, backupPath);

        foreach (var sidecar in new[] { path + "-wal", path + "-shm" })
        {
            if (File.Exists(sidecar))
            {
                File.Delete(sidecar);
            }
        }

        logger.LogWarning(
            "Обнаружена база старого формата. Резервная копия сохранена в {BackupPath}, схема будет создана заново.",
            backupPath);
    }
}
