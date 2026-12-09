@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Запуск серверной части ДоставкаПро...
where dotnet >nul 2>nul
if errorlevel 1 (
  echo Не найден .NET SDK. Установите .NET 8 SDK: https://dotnet.microsoft.com/download/dotnet/8.0
  pause
  exit /b 1
)
dotnet restore
if errorlevel 1 (
  echo Ошибка восстановления пакетов.
  pause
  exit /b 1
)
start "" http://localhost:5080
dotnet run --urls http://localhost:5080
pause
