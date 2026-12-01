@echo off
chcp 65001 >nul
title Starfall Bastion Dedicated Server Updater
if not exist "%~dp0tools\update_server.ps1" (
    echo [ERROR] tools\update_server.ps1 not found.
    pause
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\update_server.ps1" -ServerDir "%~dp0."
set "EC=%ERRORLEVEL%"
echo.
if not "%EC%"=="0" echo [ERROR] Server update failed with code %EC%.
pause
exit /b %EC%
