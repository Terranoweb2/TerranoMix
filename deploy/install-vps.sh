#!/bin/bash
#===============================================================================
# TerranoMix VPS Installation Script
# Run this script on your VPS to deploy TerranoMix
# Usage: curl -sSL https://your-host/install-vps.sh | bash
#===============================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[TerranoMix]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

echo -e "${BLUE}"
cat << 'BANNER'
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ████████╗███████╗██████╗ ██████╗  █████╗ ███╗   ██╗ ██████╗ ║
║   ╚══██╔══╝██╔════╝██╔══██╗██╔══██╗██╔══██╗████╗  ██║██╔═══██╗║
║      ██║   █████╗  ██████╔╝██████╔╝███████║██╔██╗ ██║██║   ██║║
║      ██║   ██╔══╝  ██╔══██╗██╔══██╗██╔══██║██║╚██╗██║██║   ██║║
║      ██║   ███████╗██║  ██║██║  ██║██║  ██║██║ ╚████║╚██████╔╝║
║      ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝ ║
║                                                               ║
║              Professional Streaming Platform                  ║
║                   VPS Installation                            ║
╚═══════════════════════════════════════════════════════════════╝
BANNER
echo -e "${NC}"

# Check root
[ "$EUID" -eq 0 ] || error "Please run as root: sudo bash install-vps.sh"

# Detect OS
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
    OS_VERSION=$VERSION_ID
else
    error "Cannot detect OS"
fi

log "Detected: $OS $OS_VERSION"

#===============================================================================
# STEP 1: System Update
#===============================================================================
log "Updating system..."
if [[ "$OS" == "ubuntu" ]] || [[ "$OS" == "debian" ]]; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get upgrade -y
    apt-get install -y curl wget git unzip htop
else
    yum update -y
    yum install -y curl wget git unzip htop
fi
success "System updated"

#===============================================================================
# STEP 2: Install Docker
#===============================================================================
if ! command -v docker &> /dev/null; then
    log "Installing Docker..."
    curl -fsSL https://get.docker.com | sh
    systemctl enable docker
    systemctl start docker
    success "Docker installed"
else
    success "Docker already installed"
fi

#===============================================================================
# STEP 3: Install Docker Compose
#===============================================================================
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null 2>&1; then
    log "Installing Docker Compose..."
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
        -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    success "Docker Compose installed"
else
    success "Docker Compose already installed"
fi

#===============================================================================
# STEP 4: Install Node.js (for running without Docker)
#===============================================================================
if ! command -v node &> /dev/null; then
    log "Installing Node.js 20..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
    success "Node.js installed: $(node --version)"
else
    success "Node.js already installed: $(node --version)"
fi

#===============================================================================
# STEP 5: Install FFmpeg
#===============================================================================
if ! command -v ffmpeg &> /dev/null; then
    log "Installing FFmpeg..."
    apt-get install -y ffmpeg
    success "FFmpeg installed"
else
    success "FFmpeg already installed"
fi

#===============================================================================
# STEP 6: Create TerranoMix directories
#===============================================================================
log "Creating directories..."
mkdir -p /opt/terranomix/{frontend/dist,backend/dist,logs,data}
mkdir -p /var/streams/{hls,dash,recordings}
chmod -R 755 /opt/terranomix /var/streams
success "Directories created"

#===============================================================================
# STEP 7: Configure Firewall
#===============================================================================
log "Configuring firewall..."
if command -v ufw &> /dev/null; then
    ufw allow 22/tcp   # SSH
    ufw allow 80/tcp   # HTTP
    ufw allow 443/tcp  # HTTPS
    ufw allow 1935/tcp # RTMP
    ufw allow 3001/tcp # Backend API
    ufw allow 8080/tcp # HLS/DASH
    echo "y" | ufw enable 2>/dev/null || true
    success "Firewall configured"
fi

#===============================================================================
# STEP 8: Create systemd service
#===============================================================================
log "Creating systemd service..."
cat > /etc/systemd/system/terranomix.service << 'EOF'
[Unit]
Description=TerranoMix Streaming Backend
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/terranomix/backend
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3001
StandardOutput=append:/opt/terranomix/logs/backend.log
StandardError=append:/opt/terranomix/logs/backend-error.log

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
success "Systemd service created"

#===============================================================================
# STEP 9: Install NGINX with RTMP
#===============================================================================
log "Installing NGINX with RTMP module..."
apt-get install -y nginx libnginx-mod-rtmp || {
    log "Installing NGINX RTMP from source..."
    apt-get install -y build-essential libpcre3 libpcre3-dev zlib1g zlib1g-dev libssl-dev
    cd /tmp
    wget http://nginx.org/download/nginx-1.24.0.tar.gz
    tar xzf nginx-1.24.0.tar.gz
    git clone https://github.com/arut/nginx-rtmp-module.git
    cd nginx-1.24.0
    ./configure --with-http_ssl_module --add-module=../nginx-rtmp-module
    make -j$(nproc)
    make install
}
success "NGINX installed"

#===============================================================================
# STEP 10: Configure NGINX
#===============================================================================
log "Configuring NGINX..."
cat > /etc/nginx/nginx.conf << 'NGINX_CONF'
user www-data;
worker_processes auto;
pid /run/nginx.pid;
include /etc/nginx/modules-enabled/*.conf;

events {
    worker_connections 4096;
}

rtmp {
    server {
        listen 1935;
        chunk_size 4096;

        application live {
            live on;
            record off;

            hls on;
            hls_path /var/streams/hls;
            hls_fragment 2s;
            hls_playlist_length 10s;

            dash on;
            dash_path /var/streams/dash;
        }
    }
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    sendfile on;
    keepalive_timeout 65;

    server {
        listen 8080;

        add_header 'Access-Control-Allow-Origin' '*' always;

        location /hls {
            alias /var/streams/hls;
            types { application/vnd.apple.mpegurl m3u8; video/mp2t ts; }
            add_header Cache-Control no-cache;
        }

        location /dash {
            alias /var/streams/dash;
            add_header Cache-Control no-cache;
        }

        location /stat {
            rtmp_stat all;
        }
    }

    server {
        listen 80;
        root /opt/terranomix/frontend/dist;
        index index.html;

        location / {
            try_files $uri $uri/ /index.html;
        }

        location /api {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }

        location /socket.io {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
        }
    }
}
NGINX_CONF

nginx -t && systemctl restart nginx
systemctl enable nginx
success "NGINX configured"

#===============================================================================
# STEP 11: Network optimizations
#===============================================================================
log "Applying network optimizations..."
cat >> /etc/sysctl.conf << 'SYSCTL'

# TerranoMix streaming optimizations
net.core.rmem_max = 134217728
net.core.wmem_max = 134217728
net.ipv4.tcp_rmem = 4096 87380 134217728
net.ipv4.tcp_wmem = 4096 65536 134217728
net.core.somaxconn = 65535
net.ipv4.tcp_tw_reuse = 1
fs.file-max = 2097152
SYSCTL

sysctl -p 2>/dev/null || true
success "Network optimized"

#===============================================================================
# FINAL: Print summary
#===============================================================================
SERVER_IP=$(hostname -I | awk '{print $1}')

echo ""
echo -e "${GREEN}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║           TerranoMix VPS Setup Complete!                      ║"
echo "╠═══════════════════════════════════════════════════════════════╣"
echo "║                                                               ║"
echo "║  Server IP: $SERVER_IP"
echo "║                                                               ║"
echo "║  Next Steps:                                                  ║"
echo "║                                                               ║"
echo "║  1. Upload TerranoMix files:                                  ║"
echo "║     scp -r frontend/dist/* root@$SERVER_IP:/opt/terranomix/frontend/dist/"
echo "║     scp -r backend/dist/* root@$SERVER_IP:/opt/terranomix/backend/dist/"
echo "║     scp backend/package.json root@$SERVER_IP:/opt/terranomix/backend/"
echo "║                                                               ║"
echo "║  2. On the server, install backend dependencies:              ║"
echo "║     cd /opt/terranomix/backend && npm install --omit=dev      ║"
echo "║                                                               ║"
echo "║  3. Start TerranoMix:                                         ║"
echo "║     systemctl start terranomix                                ║"
echo "║     systemctl enable terranomix                               ║"
echo "║                                                               ║"
echo "║  Endpoints after deployment:                                  ║"
echo "║    Frontend:  http://$SERVER_IP"
echo "║    API:       http://$SERVER_IP/api/health"
echo "║    RTMP:      rtmp://$SERVER_IP/live/<stream-key>"
echo "║    HLS:       http://$SERVER_IP:8080/hls/<key>.m3u8"
echo "║    Stats:     http://$SERVER_IP:8080/stat"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

success "VPS setup complete! Upload your files to finish deployment."
