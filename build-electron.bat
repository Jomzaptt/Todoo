@echo off
echo ==========================================
echo Todoo Desktop Build
echo ==========================================
echo.

REM 检查 Electron 是否已安装
if not exist "node_modules\electron\package.json" (
    echo Error: Electron is not installed.
    echo Please run setup-electron.bat first.
    pause
    exit /b 1
)

echo Building Web version...
call npm run electron:build-web
if errorlevel 1 (
    echo Web build failed.
    pause
    exit /b 1
)

echo.
echo Packaging Electron app...
call npm run electron:msi
if errorlevel 1 (
    echo Electron packaging failed.
    pause
    exit /b 1
)

echo.
echo ==========================================
echo Build Complete!
echo ==========================================
echo MSI installer location:
echo   dist-electron\Todoo Setup x.x.x.msi
echo.
pause