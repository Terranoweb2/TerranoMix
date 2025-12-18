#!/bin/bash
#===============================================================================
# TerranoMix Quick Deploy Script
# Run this on your VPS to install and configure TerranoMix
#===============================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[INFO]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

echo -e "${BLUE}"
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║         TerranoMix Quick Deployment Script                ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Check root
[ "$EUID" -eq 0 ] || error "Run as root: sudo ./quick-deploy.sh"

# Detect OS
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
else
    error "Cannot detect OS"
fi

log "Detected OS: $OS"

#===============================================================================
# Install Docker if needed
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
# Install Docker Compose if needed
#===============================================================================
if ! command -v docker-compose &> /dev/null; then
    log "Installing Docker Compose..."
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
        -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    success "Docker Compose installed"
else
    success "Docker Compose already installed"
fi

#===============================================================================
# Create TerranoMix directory
#===============================================================================
TERRANOMIX_DIR="/opt/terranomix"
mkdir -p $TERRANOMIX_DIR
cd $TERRANOMIX_DIR

log "Working directory: $TERRANOMIX_DIR"

#===============================================================================
# Create minimal docker-compose for quick start
#===============================================================================
log "Creating Docker configuration..."

cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  terranomix:
    image: node:20-alpine
    container_name: terranomix-backend
    restart: unless-stopped
    working_dir: /app
    command: sh -c "npm install && npm run build && npm start"
    ports:
      - "3001:3001"
    volumes:
      - ./backend:/app
      - streams:/var/streams
    environment:
      - NODE_ENV=production
      - PORT=3001
    networks:
      - terranomix

  nginx-rtmp:
    image: tiangolo/nginx-rtmp:latest
    container_name: terranomix-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "1935:1935"
      - "8080:8080"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./frontend/dist:/var/www/html:ro
      - streams:/var/streams
    depends_on:
      - terranomix
    networks:
      - terranomix

networks:
  terranomix:
    driver: bridge

volumes:
  streams:
EOF

#===============================================================================
# Create NGINX config
#===============================================================================
cat > nginx.conf << 'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;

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
            types { application/dash+xml mpd; }
            add_header Cache-Control no-cache;
        }

        location /stat {
            rtmp_stat all;
        }
    }

    server {
        listen 80;
        root /var/www/html;
        index index.html;

        location / {
            try_files $uri $uri/ /index.html;
        }

        location /api {
            proxy_pass http://terranomix:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
        }

        location /socket.io {
            proxy_pass http://terranomix:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
        }

        location /health {
            return 200 'OK';
        }
    }
}
EOF

#===============================================================================
# Create directories
#===============================================================================
mkdir -p backend frontend/dist

#===============================================================================
# Create placeholder frontend
#===============================================================================
cat > frontend/dist/index.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>TerranoMix</title>
    <style>
        body { font-family: Arial; background: #1a1a2e; color: #fff; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
        .container { text-align: center; }
        h1 { color: #00d4ff; }
        .status { padding: 20px; background: #16213e; border-radius: 10px; margin: 20px; }
        a { color: #00d4ff; }
    </style>
</head>
<body>
    <div class="container">
        <h1>TerranoMix</h1>
        <div class="status">
            <p>Server is running!</p>
            <p>Upload your frontend build to: <code>/opt/terranomix/frontend/dist/</code></p>
            <p><a href="/api/health">API Health Check</a></p>
            <p><a href=":8080/stat">RTMP Statistics</a></p>
        </div>
        <div class="status">
            <h3>Quick Start</h3>
            <p>RTMP Input: <code>rtmp://YOUR_IP/live/stream</code></p>
            <p>HLS Output: <code>http://YOUR_IP:8080/hls/stream.m3u8</code></p>
        </div>
    </div>
</body>
</html>
EOF

#===============================================================================
# Configure firewall
#===============================================================================
if command -v ufw &> /dev/null; then
    log "Configuring firewall..."
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 1935/tcp
    ufw allow 8080/tcp
    echo "y" | ufw enable 2>/dev/null || true
    success "Firewall configured"
fi

#===============================================================================
# Start services
#===============================================================================
log "Starting TerranoMix services..."
docker-compose up -d

sleep 5

#===============================================================================
# Get server IP
#===============================================================================
SERVER_IP=$(hostname -I | awk '{print $1}')

#===============================================================================
# Print summary
#===============================================================================
echo ""
echo -e "${GREEN}"
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║           TerranoMix Deployment Complete!                 ║"
echo "╠═══════════════════════════════════════════════════════════╣"
echo "║                                                           ║"
echo "║  Server IP: $SERVER_IP"
echo "║                                                           ║"
echo "║  Endpoints:                                               ║"
echo "║    Frontend:  http://$SERVER_IP"
echo "║    API:       http://$SERVER_IP/api/health"
echo "║    RTMP:      rtmp://$SERVER_IP/live/<key>"
echo "║    HLS:       http://$SERVER_IP:8080/hls/<key>.m3u8"
echo "║    Stats:     http://$SERVER_IP:8080/stat"
echo "║                                                           ║"
echo "║  Next Steps:                                              ║"
echo "║    1. Upload TerranoMix code to /opt/terranomix/          ║"
echo "║    2. Run: docker-compose restart                         ║"
echo "║                                                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

success "Deployment complete!"
