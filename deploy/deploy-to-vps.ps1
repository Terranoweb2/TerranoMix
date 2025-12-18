# TerranoMix VPS Deployment Script (PowerShell)
# Run this from your Windows machine to deploy to VPS

param(
    [Parameter(Mandatory=$true)]
    [string]$VPS_IP,

    [Parameter(Mandatory=$false)]
    [string]$VPS_USER = "root",

    [Parameter(Mandatory=$false)]
    [string]$VPS_PASSWORD = ""
)

$ErrorActionPreference = "Stop"

Write-Host @"

╔═══════════════════════════════════════════════════════════════╗
║           TerranoMix VPS Deployment                           ║
╚═══════════════════════════════════════════════════════════════╝

"@ -ForegroundColor Cyan

$PROJECT_ROOT = Split-Path -Parent $PSScriptRoot

Write-Host "[1/5] Building frontend..." -ForegroundColor Yellow
Set-Location "$PROJECT_ROOT\frontend"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }
Write-Host "Frontend built successfully" -ForegroundColor Green

Write-Host "[2/5] Building backend..." -ForegroundColor Yellow
Set-Location "$PROJECT_ROOT\backend"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Backend build failed" }
Write-Host "Backend built successfully" -ForegroundColor Green

Write-Host "[3/5] Uploading install script to VPS..." -ForegroundColor Yellow
$installScript = "$PROJECT_ROOT\deploy\install-vps.sh"

# Using SCP
Write-Host "Uploading install-vps.sh..."
scp "$installScript" "${VPS_USER}@${VPS_IP}:/tmp/install-vps.sh"

Write-Host "[4/5] Running VPS setup (this may take a few minutes)..." -ForegroundColor Yellow
ssh "${VPS_USER}@${VPS_IP}" "chmod +x /tmp/install-vps.sh && /tmp/install-vps.sh"

Write-Host "[5/5] Uploading TerranoMix files..." -ForegroundColor Yellow

# Upload frontend dist
Write-Host "Uploading frontend..."
scp -r "$PROJECT_ROOT\frontend\dist\*" "${VPS_USER}@${VPS_IP}:/opt/terranomix/frontend/dist/"

# Upload backend dist and package.json
Write-Host "Uploading backend..."
scp -r "$PROJECT_ROOT\backend\dist\*" "${VPS_USER}@${VPS_IP}:/opt/terranomix/backend/dist/"
scp "$PROJECT_ROOT\backend\package.json" "${VPS_USER}@${VPS_IP}:/opt/terranomix/backend/"
scp "$PROJECT_ROOT\backend\package-lock.json" "${VPS_USER}@${VPS_IP}:/opt/terranomix/backend/" 2>$null

# Install dependencies and start service
Write-Host "Installing dependencies and starting service..." -ForegroundColor Yellow
ssh "${VPS_USER}@${VPS_IP}" @"
cd /opt/terranomix/backend
npm install --omit=dev
systemctl restart terranomix
systemctl enable terranomix
sleep 3
systemctl status terranomix --no-pager
"@

Write-Host @"

╔═══════════════════════════════════════════════════════════════╗
║           Deployment Complete!                                ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║  Your TerranoMix instance is now running at:                  ║
║                                                               ║
║  Frontend:  http://$VPS_IP
║  API:       http://$VPS_IP/api/health
║  RTMP:      rtmp://$VPS_IP/live/<stream-key>
║  HLS:       http://$VPS_IP:8080/hls/<key>.m3u8
║  Stats:     http://$VPS_IP:8080/stat
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝

"@ -ForegroundColor Green

Write-Host "Test your deployment:" -ForegroundColor Cyan
Write-Host "  curl http://$VPS_IP/api/health" -ForegroundColor White
