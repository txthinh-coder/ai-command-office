@echo off
chcp 65001 >nul
title AI COMMAND OFFICE - Multi-Agent Orchestrator

set "PROJECT_DIR=C:\Users\msi\.gemini\antigravity\scratch\ai-command-office"
set "PATH=C:\Program Files\nodejs;%PATH%"
set "URL=http://localhost:5173"

echo ============================================================
echo   AI COMMAND OFFICE - Multi-Agent Orchestrator
echo ============================================================
echo.

:: Kiem tra neu server dang chay san tren cong 5173
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Server dang chay san tai %URL%. Dang mo trinh duyet...
    start "" "%URL%"
    timeout /t 2 >nul
    exit /b 0
)

cd /d "%PROJECT_DIR%"
if not exist "node_modules" (
    echo [INFO] Chua thay node_modules, dang cai dat thu vien...
    call npm.cmd install
)

echo [INFO] Dang khoi dong may chu Vite tai %URL% ...
echo [INFO] Trinh duyet se tu dong mo sau 2 giay.
echo [INFO] Nhan Ctrl+C hoac dong cua so nay de tat server.
echo.

:: Mo trinh duyet sau 2 giay trong nen
start "" /b cmd /c "timeout /t 2 /nobreak >nul && start "" %URL%"

:: Khoi chay Vite dev server
call npm.cmd run dev
pause
