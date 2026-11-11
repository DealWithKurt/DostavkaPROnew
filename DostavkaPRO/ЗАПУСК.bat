@echo off
chcp 65001 >nul
dotnet restore
if errorlevel 1 pause & exit /b 1
dotnet run
pause
