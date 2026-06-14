@echo off
title Nexus Torrent — Install

echo.
echo ^============================================^
echo    Nexus Torrent — Installing Dependencies
echo ^============================================^
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js 18 or later from https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo [1/1] Running npm install...
call npm install --no-audit --no-fund
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed. Check your network connection.
    pause
    exit /b 1
)

echo.
echo ^============================================^
echo    Installation complete!
echo.
echo    Run start.bat to launch Nexus Torrent.
echo ^============================================^
echo.
pause
