@echo off
chcp 65001 >nul
title Giai ma file .env.enc -> .env (AES-256-GCM)
cd /d "C:\Users\msi\.gemini\antigravity\scratch\ai-command-office"
set "PATH=C:\Program Files\nodejs;%PATH%"
node scripts\env-crypto.mjs decrypt
echo.
pause
