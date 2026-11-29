@echo off
chcp 65001 >nul
title Tat AI COMMAND OFFICE Server

echo ============================================================
echo   DANG TAT MAY CHU AI COMMAND OFFICE (CONG 5173)
echo ============================================================
echo.

set "FOUND=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    set "FOUND=1"
    echo [INFO] Tim thay tien trinh PID %%a tren cong 5173. Dang dung...
    taskkill /F /T /PID %%a >nul 2>&1
)

if "%FOUND%"=="1" (
    echo [OK] Da tat may chu AI COMMAND OFFICE thanh cong!
) else (
    echo [INFO] Khong co may chu nao dang chay tren cong 5173.
)

echo.
timeout /t 2 >nul
