@echo off
chcp 65001 >nul
title Publish Z50 II Camera Coach to GitHub Pages

set "NODE_DIR=C:\Users\ASUS\AppData\Roaming\fnm\node-versions\v24.15.0\installation"
set "GIT_DIR=D:\vscode\Git\cmd"
set "PATH=%NODE_DIR%;%GIT_DIR%;%PATH%"

cd /d "E:\Z50II_CameraCoach"
node "E:\Z50II_CameraCoach\scripts\publish-github.mjs"
pause