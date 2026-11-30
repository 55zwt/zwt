@echo off
rem Name: ZhaoWantong ID: 24001010524 Date: 2026-11-12 Model: DeepSeek-V4.1-Flash
rem Start the whole project: install deps (if missing), start backend (port 524), open frontend homepage in browser
title GuGongTravel - Start Project
cd /d %~dp0

echo ============================================
echo   GuGongTravel - Start Project
echo   ZhaoWantong 24001010524
echo ============================================

rem check node environment
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js 24 or above first!
    pause
    exit /b 1
)

rem install dependencies if missing (cnpm first, fallback to npm)
if not exist "backend\node_modules" (
    echo [INFO] First run: installing backend dependencies...
    cd backend
    call cnpm i
    if errorlevel 1 (
        echo [INFO] cnpm failed, fallback to npm...
        call npm i
    )
    cd ..
)

rem start backend server in a new window (port 524, serves frontend/)
echo [INFO] Starting backend server on port 524...
start "GuGongTravel Backend - port 524" cmd /k "cd /d %~dp0backend && node app.js"

rem wait for server ready, then open homepage in default browser
timeout /t 3 /nobreak >nul
echo [INFO] Opening http://localhost:524/ in browser...
start http://localhost:524/

echo.
echo Project started. Backend runs in the other window; close it to stop the server.
echo This window can be closed.
pause
