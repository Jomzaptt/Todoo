@echo off
echo ==========================================
echo Todoo Electron Desktop Setup
echo ==========================================
echo.

REM 检查是否安装了 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed.
    echo Please install Node.js 18 or higher from https://nodejs.org/
    pause
    exit /b 1
)

echo Installing dependencies...
call npm install --legacy-peer-deps
if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
)

echo.
echo Installing Electron (this may take a while)...
echo You can skip this if you have network issues and download manually from:
echo https://github.com/electron/electron/releases/tag/v28.0.0

REM 尝试使用镜像安装 Electron
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
call npm install electron@28.0.0 --save-dev --legacy-peer-deps
if errorlevel 1 (
    echo.
    echo Failed to download Electron automatically.
    echo Please manually download Electron and place it in node_modules/electron/
    echo Or try: npm install electron@28.0.0 --save-dev --legacy-peer-deps
    pause
    exit /b 1
)

echo.
echo ==========================================
echo Setup Complete!
echo ==========================================
echo.
echo You can now build the desktop app:
echo   npm run electron:msi
echo.
pause