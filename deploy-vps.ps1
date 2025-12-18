# TerranoMix VPS Deployment Script (PowerShell)
# Server: 72.61.198.188

$ErrorActionPreference = "Stop"

# Configuration
$VPS_HOST = "72.61.198.188"
$VPS_USER = "root"
$VPS_PASSWORD = "Garo@97548441"
$APP_NAME = "terranomix"
$APP_DIR = "/opt/$APP_NAME"
$BACKEND_PORT = 3001
$FRONTEND_PORT = 80
$RTMP_PORT = 1935

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "TerranoMix VPS Deployment Script" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "Target: $VPS_USER@$VPS_HOST"
Write-Host "App Directory: $APP_DIR"
Write-Host ""

# Function to execute SSH commands
function Invoke-SSHCommand {
    param([string]$Command)

    $plink = "plink.exe"
    if (-not (Get-Command $plink -ErrorAction SilentlyContinue)) {
        # Try using ssh from OpenSSH
        $result = echo $VPS_PASSWORD | ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL "$VPS_USER@$VPS_HOST" "$Command" 2>&1
    } else {
        $result = echo $VPS_PASSWORD | & $plink -batch -pw $VPS_PASSWORD "$VPS_USER@$VPS_HOST" "$Command" 2>&1
    }

    return $result
}

Write-Host "[1/8] Testing SSH connection..." -ForegroundColor Yellow
try {
    $testResult = ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL "$VPS_USER@$VPS_HOST" "echo 'Connection test'"
    Write-Host "✓ SSH connection established" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed to connect to VPS" -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[2/8] Installing system dependencies..." -ForegroundColor Yellow

$installScript = @'
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y

# Install essential tools
apt-get install -y curl wget git build-essential software-properties-common

# Install Node.js 20.x
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

# Install FFmpeg
if ! command -v ffmpeg &> /dev/null; then
    apt-get install -y ffmpeg
fi

# Install nginx
if ! command -v nginx &> /dev/null; then
    apt-get install -y nginx
fi

# Install PM2 globally
npm install -g pm2

echo "Node version: $(node -v)"
echo "NPM version: $(npm -v)"
echo "FFmpeg version: $(ffmpeg -version | head -n1)"
'@

ssh "$VPS_USER@$VPS_HOST" $installScript
Write-Host "✓ System dependencies installed" -ForegroundColor Green

Write-Host ""
Write-Host "[3/8] Creating application directory..." -ForegroundColor Yellow
ssh "$VPS_USER@$VPS_HOST" "mkdir -p $APP_DIR && chown -R ${VPS_USER}:${VPS_USER} $APP_DIR"
Write-Host "✓ Directory created: $APP_DIR" -ForegroundColor Green

Write-Host ""
Write-Host "[4/8] Uploading application files..." -ForegroundColor Yellow

# Create temporary archive
$tempArchive = "$env:TEMP\terranomix-deploy.tar.gz"
$currentDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Creating deployment archive..."

# Use tar if available (Windows 10+), otherwise use 7-zip or create manually
if (Get-Command tar -ErrorAction SilentlyContinue) {
    tar --exclude='node_modules' `
        --exclude='dist' `
        --exclude='release' `
        --exclude='.git' `
        --exclude='*.log' `
        --exclude='.env.local' `
        -czf $tempArchive `
        -C $currentDir `
        backend frontend shared package.json package-lock.json
} else {
    Write-Host "Warning: tar not found. Please install tar or manually upload files." -ForegroundColor Yellow
    # Alternative: create a zip and upload
    Compress-Archive -Path "$currentDir\backend", "$currentDir\frontend", "$currentDir\shared", "$currentDir\package.json" `
        -DestinationPath "$env:TEMP\terranomix-deploy.zip" -Force

    Write-Host "Converting zip to tar.gz on server..."
    scp "$env:TEMP\terranomix-deploy.zip" "${VPS_USER}@${VPS_HOST}:${APP_DIR}/"
    ssh "$VPS_USER@$VPS_HOST" "cd $APP_DIR && apt-get install -y unzip && unzip -o terranomix-deploy.zip && rm terranomix-deploy.zip"
    Remove-Item "$env:TEMP\terranomix-deploy.zip" -Force
    Write-Host "✓ Files uploaded" -ForegroundColor Green
    goto SkipTarUpload
}

Write-Host "Uploading to VPS..."
scp $tempArchive "${VPS_USER}@${VPS_HOST}:${APP_DIR}/"
ssh "$VPS_USER@$VPS_HOST" "cd $APP_DIR && tar -xzf terranomix-deploy.tar.gz && rm terranomix-deploy.tar.gz"
Remove-Item $tempArchive -Force

:SkipTarUpload
Write-Host "✓ Files uploaded" -ForegroundColor Green

Write-Host ""
Write-Host "[5/8] Installing application dependencies..." -ForegroundColor Yellow

$buildScript = @"
cd $APP_DIR

# Install root dependencies
npm install

# Build shared package
if [ -d "shared" ]; then
    cd shared
    npm install
    npm run build 2>/dev/null || true
    cd ..
fi

# Install and build backend
cd backend
npm install
npm run build
cd ..

# Install and build frontend
cd frontend
npm install
npm run build
cd ..

echo "✓ All dependencies installed and built"
"@

ssh "$VPS_USER@$VPS_HOST" $buildScript
Write-Host "✓ Dependencies installed" -ForegroundColor Green

Write-Host ""
Write-Host "[6/8] Configuring nginx..." -ForegroundColor Yellow

$nginxConfig = @"
cd $APP_DIR

# Backup existing nginx config
cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak 2>/dev/null || true

# Create nginx configuration for TerranoMix
cat > /etc/nginx/sites-available/$APP_NAME << 'NGINXEOF'
server {
    listen 80;
    server_name $VPS_HOST;

    root $APP_DIR/frontend/dist;
    index index.html;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    location / {
        try_files \`$uri \`$uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:$BACKEND_PORT/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \`$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \`$host;
        proxy_cache_bypass \`$http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:$BACKEND_PORT/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \`$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \`$host;
    }
}
NGINXEOF

# Enable site
ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test and reload nginx
nginx -t && systemctl reload nginx && systemctl enable nginx
"@

ssh "$VPS_USER@$VPS_HOST" $nginxConfig
Write-Host "✓ Nginx configured" -ForegroundColor Green

Write-Host ""
Write-Host "[7/8] Setting up PM2 services..." -ForegroundColor Yellow

$pm2Config = @"
cd $APP_DIR

pm2 delete all 2>/dev/null || true

cat > ecosystem.config.js << 'PM2EOF'
module.exports = {
  apps: [{
    name: 'terranomix-backend',
    script: './backend/dist/index.js',
    cwd: '$APP_DIR',
    instances: 1,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: $BACKEND_PORT,
      CORS_ORIGIN: 'http://$VPS_HOST'
    },
    error_file: './logs/backend-error.log',
    out_file: './logs/backend-out.log',
    merge_logs: true,
    autorestart: true
  }]
};
PM2EOF

mkdir -p logs
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u $VPS_USER --hp /root
"@

ssh "$VPS_USER@$VPS_HOST" $pm2Config
Write-Host "✓ PM2 services configured" -ForegroundColor Green

Write-Host ""
Write-Host "[8/8] Configuring firewall..." -ForegroundColor Yellow

$firewallConfig = @"
apt-get install -y ufw
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 1935/tcp
ufw allow 3001/tcp
echo 'y' | ufw enable
ufw status
"@

ssh "$VPS_USER@$VPS_HOST" $firewallConfig
Write-Host "✓ Firewall configured" -ForegroundColor Green

Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "Deployment Summary" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan

$summary = @"
echo 'System Information:'
echo '  OS:' `$(lsb_release -d | cut -f2)
echo '  Node.js:' `$(node -v)
echo '  NPM:' `$(npm -v)
echo ''
echo 'Services Status:'
pm2 list
echo ''
echo 'Nginx Status:'
systemctl status nginx --no-pager | grep Active
"@

ssh "$VPS_USER@$VPS_HOST" $summary

Write-Host ""
Write-Host "======================================" -ForegroundColor Green
Write-Host "✓ Deployment Complete!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""
Write-Host "Access your application:"
Write-Host "  Frontend: http://$VPS_HOST" -ForegroundColor Cyan
Write-Host "  Backend API: http://$VPS_HOST/api" -ForegroundColor Cyan
Write-Host "  WebSocket: http://$VPS_HOST/socket.io" -ForegroundColor Cyan
Write-Host ""
Write-Host "RTMP Streaming:"
Write-Host "  Server URL: rtmp://$VPS_HOST/live" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful commands (on VPS):"
Write-Host "  View logs: pm2 logs"
Write-Host "  Restart: pm2 restart all"
Write-Host "  Status: pm2 status"
Write-Host ""
