@echo off
title PanierMalin - Smart Grocery App (France)
set "PATH=%LOCALAPPDATA%\Programs\nodejs-portable\node-v22.24.0-win-x64;%PATH%"
cd /d "%~dp0"
if not exist node_modules (
  echo Installation des dependances PanierMalin...
  call npm install
)
echo Demarrage de PanierMalin sur http://127.0.0.1:5173 ...
start "" http://127.0.0.1:5173
call npm run dev
