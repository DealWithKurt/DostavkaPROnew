# ДоставкаПро — серверная часть

ASP.NET Core 8 + EF Core + SQLite + JWT. Полная документация, инструкция по запуску
и описание API находятся в [корневом README](../README.md).

## Быстрый запуск

```powershell
dotnet restore
dotnet run
```

Приложение откроется на `http://localhost:5080`, Swagger — на `/swagger`.
Собранный React-интерфейс лежит в `wwwroot` и раздаётся этим же приложением.

## Тестовые пользователи

- Сотрудник: `admin@dostavkapro.ru` / `Admin123!`
- Курьер: `courier@dostavkapro.ru` / `Courier123!`
- Покупатель: `customer@dostavkapro.ru` / `Customer123!`

База `dostavkapro.db` создаётся автоматически, миграции применяются при старте.
