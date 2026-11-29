@echo off
chcp 65001 >nul
title Ma hoa file .env -> .env.enc (AES-256-GCM)
cd /d "C:\Users\msi\.gemini\antigravity\scratch\ai-command-office"
set "PATH=C:\Program Files\nodejs;%PATH%"
node scripts\env-crypto.mjs encrypt
echo.
pause
