@echo off
setlocal
cd /d "%~dp0"

:CHECK_PRE_UPDATE
if exist ".sb_pending_update_wipe" (
    echo [Starfall Bastion] Detected .sb_pending_update_wipe - applying atomic cloud update and wiping world...
    powershell -NoProfile -ExecutionPolicy Bypass -File "tools\update_server.ps1" -ServerDir "." -WipeWorld
    if errorlevel 1 (
        echo [Starfall Bastion] Update script failed! Preserving pending flag and pausing before exit.
        pause
        exit /b 1
    )
    if exist ".sb_pending_update_wipe" del /f /q ".sb_pending_update_wipe" >nul
    if exist ".sb_pending_update" del /f /q ".sb_pending_update" >nul
    timeout /t 2 /nobreak >nul
    goto SERVER_LOOP
)

if exist ".sb_pending_update" (
    echo [Starfall Bastion] Detected .sb_pending_update - applying atomic cloud update ^(preserving world^)...
    powershell -NoProfile -ExecutionPolicy Bypass -File "tools\update_server.ps1" -ServerDir "."
    if errorlevel 1 (
        echo [Starfall Bastion] Update script failed! Preserving pending flag and pausing before exit.
        pause
        exit /b 1
    )
    if exist ".sb_pending_update" del /f /q ".sb_pending_update" >nul
    timeout /t 2 /nobreak >nul
    goto SERVER_LOOP
)

:SERVER_LOOP
set "JAVA_EXE="
if exist "%LOCALAPPDATA%\Programs\EclipseAdoptium\jdk-21\bin\java.exe" set "JAVA_EXE=%LOCALAPPDATA%\Programs\EclipseAdoptium\jdk-21\bin\java.exe"
if not defined JAVA_EXE for /d %%D in ("C:\Program Files\Eclipse Adoptium\jdk-21*" "C:\Program Files\Java\jdk-21*" "C:\Program Files\Microsoft\jdk-21*" "%LOCALAPPDATA%\Programs\EclipseAdoptium\jdk-21*") do (
    if exist "%%~D\bin\java.exe" set "JAVA_EXE=%%~D\bin\java.exe"
)
if not defined JAVA_EXE set "JAVA_EXE=java"

echo [Starfall Bastion] Starting server with Java: "%JAVA_EXE%"
"%JAVA_EXE%" @user_jvm_args.txt @libraries/net/neoforged/neoforge/21.1.268/win_args.txt nogui %*

if exist ".sb_pending_update_wipe" goto CHECK_PRE_UPDATE
if exist ".sb_pending_update" goto CHECK_PRE_UPDATE

echo [Starfall Bastion] Server stopped cleanly.
pause
