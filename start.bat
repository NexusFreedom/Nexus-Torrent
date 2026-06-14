@echo off
title Nexus Torrent

echo.
echo ^============================================^
echo    Nexus Torrent
echo    The NEXUS Foundation — For a free internet
echo ^============================================^
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js 18 or later from https://nodejs.org
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo [INFO] Dependencies not found. Running install.bat first...
    call install.bat
    if %errorlevel% neq 0 (
        pause
        exit /b 1
    )
)

echo Starting server...
echo Open http://localhost:3000 in your browser
echo.
echo Press Ctrl+C to stop the server.
echo.

start http://localhost:3000
node server.js

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Server exited with code %errorlevel%.
    echo Make sure port 3000 is not in use by another program.
    pause
)
