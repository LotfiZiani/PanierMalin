@echo off
title PanierMalin - Mode iPhone (Wi-Fi)
set "PATH=%LOCALAPPDATA%\Programs\nodejs-portable\node-v22.24.0-win-x64;%PATH%"
cd /d "%~dp0"
if not exist node_modules (
  echo Installation des dependances PanierMalin...
  call npm install
)
echo.
echo ============================================================
echo   PanierMalin - Ouvrez l'adresse "Network" ci-dessous
echo   dans Safari sur votre iPhone (meme Wi-Fi) :
echo ============================================================
echo.
call npm run dev:iphone
pause
