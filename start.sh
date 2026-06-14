#!/usr/bin/env bash
set -e

echo "============================================"
echo "  Nexus Torrent"
echo "  The NEXUS Foundation — For a free internet"
echo "============================================"
echo ""

if ! command -v node &>/dev/null; then
    echo "[ERROR] Node.js is not installed or not in PATH."
    echo "Please install Node.js 18 or later from https://nodejs.org"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "[INFO] Dependencies not found. Running install first..."
    npm install --no-audit --no-fund
fi

echo "Starting server..."
echo "Open http://localhost:3000 in your browser"
echo ""

# Open browser (macOS: open, Linux: xdg-open)
if command -v xdg-open &>/dev/null; then
    xdg-open http://localhost:3000 2>/dev/null
elif command -v open &>/dev/null; then
    open http://localhost:3000 2>/dev/null
fi

node server.js
