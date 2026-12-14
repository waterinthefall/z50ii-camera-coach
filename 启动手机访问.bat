@echo off
chcp 65001 >nul
title Nikon Z50 II Camera Coach - Mobile LAN Server

set "NODE_EXE=C:\Users\ASUS\AppData\Roaming\fnm\node-versions\v24.15.0\installation\node.exe"
set "NODE_DIR=C:\Users\ASUS\AppData\Roaming\fnm\node-versions\v24.15.0\installation"

if exist "%NODE_EXE%" (
  set "PATH=%NODE_DIR%;%PATH%"
)

set "npm_config_cache=E:\Z50II_CameraCoach\.npm-cache"
cd /d "E:\Z50II_CameraCoach\app"

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] node.exe not found. Please check Node.js installation.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo [INFO] Building app for the first time...
  call npm.cmd run build
  if errorlevel 1 (
    echo [ERROR] Build failed.
    pause
    exit /b 1
  )
)

echo [INFO] Starting Nikon Z50 II Camera Coach server...
node "E:\Z50II_CameraCoach\scripts\lan-server.mjs"
pause