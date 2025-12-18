@echo off
REM TerranoMix VPS Deployment Script
REM Simple batch wrapper for SSH deployment

setlocal enabledelayedexpansion

set VPS_HOST=72.61.198.188
set VPS_USER=root
set VPS_PASS=Garo@97548441
set APP_DIR=/opt/terranomix

echo ======================================
echo TerranoMix VPS Deployment
echo ======================================
echo.
echo Target: %VPS_USER%@%VPS_HOST%
echo.

REM Check if ssh is available
where ssh >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: SSH not found. Please install OpenSSH.
    echo You can install it via: Settings ^> Apps ^> Optional Features ^> OpenSSH Client
    pause
    exit /b 1
)

echo [Step 1/7] Testing connection...
ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL %VPS_USER%@%VPS_HOST% "echo Connection successful"
if %errorlevel% neq 0 (
    echo ERROR: Could not connect to VPS
    pause
    exit /b 1
)
echo OK - Connected
echo.

echo [Step 2/7] Installing system packages...
ssh %VPS_USER%@%VPS_HOST% "apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y curl wget git build-essential nodejs npm nginx ffmpeg && npm install -g pm2"
echo OK - Packages installed
echo.

echo [Step 3/7] Creating app directory...
ssh %VPS_USER%@%VPS_HOST% "mkdir -p %APP_DIR% && rm -rf %APP_DIR%/*"
echo OK - Directory ready
echo.

echo [Step 4/7] Uploading files...
REM Create archive (requires tar on Windows 10+)
echo Creating archive...
tar --exclude=node_modules --exclude=dist --exclude=release --exclude=.git -czf terranomix-deploy.tar.gz backend frontend shared package.json package-lock.json
if %errorlevel% neq 0 (
    echo ERROR: Failed to create archive
    pause
    exit /b 1
)

echo Uploading to VPS...
scp terranomix-deploy.tar.gz %VPS_USER%@%VPS_HOST%:%APP_DIR%/
ssh %VPS_USER%@%VPS_HOST% "cd %APP_DIR% && tar -xzf terranomix-deploy.tar.gz && rm terranomix-deploy.tar.gz"
del terranomix-deploy.tar.gz
echo OK - Files uploaded
echo.

echo [Step 5/7] Installing dependencies and building...
ssh %VPS_USER%@%VPS_HOST% "cd %APP_DIR% && npm install && cd backend && npm install && npm run build && cd ../frontend && npm install && npm run build"
echo OK - Build complete
echo.

echo [Step 6/7] Configuring nginx...
ssh %VPS_USER%@%VPS_HOST% "cat > /etc/nginx/sites-available/terranomix << 'EOF'
server {
    listen 80;
    server_name %VPS_HOST%;
    root %APP_DIR%/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:3001/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
    }
}
EOF
ln -sf /etc/nginx/sites-available/terranomix /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx"
echo OK - Nginx configured
echo.

echo [Step 7/7] Starting services with PM2...
ssh %VPS_USER%@%VPS_HOST% "cd %APP_DIR% && pm2 delete all 2>/dev/null || true && pm2 start backend/dist/index.js --name terranomix-backend --env production && pm2 save && pm2 startup systemd -u %VPS_USER% --hp /root"
echo OK - Services started
echo.

echo ======================================
echo Deployment Complete!
echo ======================================
echo.
echo Access your application:
echo   Frontend: http://%VPS_HOST%
echo   Backend:  http://%VPS_HOST%/api
echo.
echo Useful commands:
echo   ssh %VPS_USER%@%VPS_HOST% "pm2 logs"
echo   ssh %VPS_USER%@%VPS_HOST% "pm2 status"
echo   ssh %VPS_USER%@%VPS_HOST% "pm2 restart all"
echo.
pause
