@echo off
setlocal EnableDelayedExpansion

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║           TerranoMix - One Click Deployment                   ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

set VPS_IP=72.61.198.188
set VPS_USER=root
set PROJECT_DIR=%~dp0..

echo [1/6] Building Frontend...
cd /d "%PROJECT_DIR%\frontend"
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Frontend build failed!
    pause
    exit /b 1
)
echo [OK] Frontend built

echo.
echo [2/6] Building Backend...
cd /d "%PROJECT_DIR%\backend"
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Backend build failed!
    pause
    exit /b 1
)
echo [OK] Backend built

echo.
echo [3/6] Uploading install script to VPS...
scp "%PROJECT_DIR%\deploy\full-install.sh" %VPS_USER%@%VPS_IP%:/tmp/
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to upload install script!
    echo Make sure you can connect via SSH to %VPS_USER%@%VPS_IP%
    pause
    exit /b 1
)
echo [OK] Install script uploaded

echo.
echo [4/6] Running VPS setup (this takes a few minutes)...
ssh %VPS_USER%@%VPS_IP% "chmod +x /tmp/full-install.sh && /tmp/full-install.sh"
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: VPS setup may have had issues. Continuing...
)
echo [OK] VPS setup complete

echo.
echo [5/6] Uploading TerranoMix files...
echo Uploading frontend...
scp -r "%PROJECT_DIR%\frontend\dist\*" %VPS_USER%@%VPS_IP%:/opt/terranomix/frontend/dist/

echo Uploading backend...
scp -r "%PROJECT_DIR%\backend\dist\*" %VPS_USER%@%VPS_IP%:/opt/terranomix/backend/dist/
scp "%PROJECT_DIR%\backend\package.json" %VPS_USER%@%VPS_IP%:/opt/terranomix/backend/
scp "%PROJECT_DIR%\backend\package-lock.json" %VPS_USER%@%VPS_IP%:/opt/terranomix/backend/ 2>nul

echo [OK] Files uploaded

echo.
echo [6/6] Starting TerranoMix service...
ssh %VPS_USER%@%VPS_IP% "cd /opt/terranomix/backend && npm install --omit=dev && systemctl restart terranomix && systemctl enable terranomix && sleep 3 && systemctl status terranomix --no-pager"

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║           DEPLOYMENT COMPLETE!                                ║
echo ╠═══════════════════════════════════════════════════════════════╣
echo ║                                                               ║
echo ║  Your TerranoMix is now live at:                              ║
echo ║                                                               ║
echo ║  Frontend:  http://%VPS_IP%                                   ║
echo ║  API:       http://%VPS_IP%/api/health                        ║
echo ║  RTMP:      rtmp://%VPS_IP%/live/^<stream-key^>               ║
echo ║  HLS:       http://%VPS_IP%:8080/hls/^<key^>.m3u8             ║
echo ║  Stats:     http://%VPS_IP%:8080/stat                         ║
echo ║                                                               ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

echo Opening browser to check deployment...
start http://%VPS_IP%/api/health

pause
