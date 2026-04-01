@echo off
title AI-Delivery
cd /d %~dp0
echo ========================================
echo   AI-Delivery Launcher
echo ========================================
echo.
echo   Backend   : http://localhost:3000
echo   Customer  : http://localhost:5173
echo   Merchant  : http://localhost:5174
echo.
echo   Press Ctrl+C to stop all services
echo ========================================
echo.
node start.js
pause
