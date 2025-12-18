#!/bin/bash
#===============================================================================
# TerranoMix FULL INSTALLATION SCRIPT
# Execute on VPS: curl -sSL <url> | bash
# Or: bash full-install.sh
#===============================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

log() { echo -e "${BLUE}[TerranoMix]${NC} $1"; }
success() { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
error() { echo -e "${RED}[✗]${NC} $1"; exit 1; }

clear
echo -e "${CYAN}"
cat << 'BANNER'

  ████████╗███████╗██████╗ ██████╗  █████╗ ███╗   ██╗ ██████╗ ███╗   ███╗██╗██╗  ██╗
  ╚══██╔══╝██╔════╝██╔══██╗██╔══██╗██╔══██╗████╗  ██║██╔═══██╗████╗ ████║██║╚██╗██╔╝
     ██║   █████╗  ██████╔╝██████╔╝███████║██╔██╗ ██║██║   ██║██╔████╔██║██║ ╚███╔╝
     ██║   ██╔══╝  ██╔══██╗██╔══██╗██╔══██║██║╚██╗██║██║   ██║██║╚██╔╝██║██║ ██╔██╗
     ██║   ███████╗██║  ██║██║  ██║██║  ██║██║ ╚████║╚██████╔╝██║ ╚═╝ ██║██║██╔╝ ██╗
     ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚═╝     ╚═╝╚═╝╚═╝  ╚═╝

                    Professional Live Streaming Platform
                         Full VPS Installation

BANNER
echo -e "${NC}"

# Check root
[ "$EUID" -eq 0 ] || error "Run as root: sudo bash full-install.sh"

# Get server IP
SERVER_IP=$(hostname -I | awk '{print $1}' || curl -s ifconfig.me)
log "Server IP detected: $SERVER_IP"

#===============================================================================
log "STEP 1/8: System Update"
#===============================================================================
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y \
    curl wget git unzip htop \
    build-essential pkg-config \
    ca-certificates gnupg lsb-release
success "System updated"

#===============================================================================
log "STEP 2/8: Installing Node.js 20 LTS"
#===============================================================================
if ! command -v node &> /dev/null || [[ $(node -v | cut -d. -f1 | tr -d 'v') -lt 18 ]]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi
success "Node.js $(node --version) installed"

#===============================================================================
log "STEP 3/8: Installing FFmpeg"
#===============================================================================
apt-get install -y ffmpeg
success "FFmpeg installed: $(ffmpeg -version 2>&1 | head -1)"

#===============================================================================
log "STEP 4/8: Installing NGINX with RTMP module"
#===============================================================================
apt-get install -y nginx libnginx-mod-rtmp
success "NGINX + RTMP module installed"

#===============================================================================
log "STEP 5/8: Creating directory structure"
#===============================================================================
mkdir -p /opt/terranomix/{frontend/dist,backend/dist,backend/src,logs,data}
mkdir -p /var/streams/{hls,dash,recordings,temp}
chown -R www-data:www-data /var/streams
chmod -R 755 /opt/terranomix /var/streams
success "Directories created"

#===============================================================================
log "STEP 6/8: Configuring NGINX for streaming"
#===============================================================================
cat > /etc/nginx/nginx.conf << 'NGINXCONF'
user www-data;
worker_processes auto;
pid /run/nginx.pid;
include /etc/nginx/modules-enabled/*.conf;

events {
    worker_connections 4096;
    use epoll;
    multi_accept on;
}

rtmp {
    server {
        listen 1935;
        chunk_size 4096;
        buflen 1s;

        application live {
            live on;
            record off;

            allow publish all;
            allow play all;

            hls on;
            hls_path /var/streams/hls;
            hls_fragment 2s;
            hls_playlist_length 10s;
            hls_cleanup on;
            hls_nested on;

            dash on;
            dash_path /var/streams/dash;
            dash_fragment 2s;
            dash_playlist_length 10s;
            dash_cleanup on;
            dash_nested on;

            on_publish http://127.0.0.1:3001/api/rtmp/on-publish;
            on_publish_done http://127.0.0.1:3001/api/rtmp/on-publish-done;
        }

        application restream {
            live on;
            record off;
        }
    }
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent"';

    access_log /var/log/nginx/access.log main;
    error_log /var/log/nginx/error.log warn;

    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;
    client_max_body_size 100M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml application/json application/javascript
               application/xml application/rss+xml application/atom+xml image/svg+xml
               application/vnd.apple.mpegurl video/mp2t;

    # HLS/DASH Streaming Server
    server {
        listen 8080;
        server_name _;

        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, HEAD, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Range,DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type' always;

        location /hls {
            alias /var/streams/hls;
            types {
                application/vnd.apple.mpegurl m3u8;
                video/mp2t ts;
            }
            add_header Cache-Control no-cache;
            add_header 'Access-Control-Allow-Origin' '*' always;
        }

        location /dash {
            alias /var/streams/dash;
            types {
                application/dash+xml mpd;
                video/mp4 mp4;
            }
            add_header Cache-Control no-cache;
            add_header 'Access-Control-Allow-Origin' '*' always;
        }

        location /stat {
            rtmp_stat all;
            rtmp_stat_stylesheet stat.xsl;
            add_header 'Access-Control-Allow-Origin' '*' always;
        }

        location /stat.xsl {
            root /opt/terranomix/frontend/dist;
        }

        location /health {
            return 200 'Streaming OK';
            add_header Content-Type text/plain;
        }
    }

    # Main Web Server
    server {
        listen 80;
        server_name _;

        root /opt/terranomix/frontend/dist;
        index index.html;

        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;

        location / {
            try_files $uri $uri/ /index.html;

            location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
                expires 1y;
                add_header Cache-Control "public, immutable";
            }
        }

        location /api {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
            proxy_read_timeout 86400;
            proxy_send_timeout 86400;
        }

        location /socket.io {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_cache_bypass $http_upgrade;
            proxy_read_timeout 86400;
            proxy_send_timeout 86400;
        }

        location /health {
            return 200 'OK';
            add_header Content-Type text/plain;
        }
    }
}
NGINXCONF

# Create stat.xsl
mkdir -p /opt/terranomix/frontend/dist
cat > /opt/terranomix/frontend/dist/stat.xsl << 'STATXSL'
<?xml version="1.0" encoding="utf-8" ?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
<xsl:output method="html"/>
<xsl:template match="/">
<html><head><title>TerranoMix RTMP Stats</title>
<style>
body{font-family:Arial,sans-serif;background:#0f0f23;color:#fff;padding:20px}
h1{color:#00d4ff}table{border-collapse:collapse;width:100%;margin:20px 0}
th,td{border:1px solid #333;padding:12px;text-align:left}
th{background:#1a1a3e}tr:nth-child(even){background:#16162e}
.live{color:#00ff88;font-weight:bold}
</style></head><body>
<h1>TerranoMix RTMP Statistics</h1>
<xsl:apply-templates select="rtmp/server"/>
</body></html>
</xsl:template>
<xsl:template match="server">
<xsl:apply-templates select="application"/>
</xsl:template>
<xsl:template match="application">
<h2>Application: <xsl:value-of select="name"/></h2>
<table><tr><th>Stream</th><th>Clients</th><th>Video</th><th>Bandwidth</th><th>Time</th></tr>
<xsl:apply-templates select="live/stream"/>
</table>
</xsl:template>
<xsl:template match="stream">
<tr>
<td class="live"><xsl:value-of select="name"/></td>
<td><xsl:value-of select="nclients"/></td>
<td><xsl:value-of select="meta/video/width"/>x<xsl:value-of select="meta/video/height"/></td>
<td><xsl:value-of select="bw_video"/> bps</td>
<td><xsl:value-of select="time"/> ms</td>
</tr>
</xsl:template>
</xsl:stylesheet>
STATXSL

nginx -t
systemctl enable nginx
systemctl restart nginx
success "NGINX configured and started"

#===============================================================================
log "STEP 7/8: Creating TerranoMix systemd service"
#===============================================================================
cat > /etc/systemd/system/terranomix.service << 'SYSTEMD'
[Unit]
Description=TerranoMix Streaming Backend
After=network.target nginx.service
Wants=nginx.service

[Service]
Type=simple
User=root
WorkingDirectory=/opt/terranomix/backend
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
StandardOutput=append:/opt/terranomix/logs/backend.log
StandardError=append:/opt/terranomix/logs/backend-error.log
Environment=NODE_ENV=production
Environment=PORT=3001
Environment=CORS_ORIGIN=*
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
SYSTEMD

systemctl daemon-reload
success "Systemd service created"

#===============================================================================
log "STEP 8/8: Network optimizations & Firewall"
#===============================================================================
# Sysctl optimizations
cat >> /etc/sysctl.conf << 'SYSCTL'

# TerranoMix Streaming Optimizations
net.core.rmem_max=134217728
net.core.wmem_max=134217728
net.ipv4.tcp_rmem=4096 87380 134217728
net.ipv4.tcp_wmem=4096 65536 134217728
net.core.somaxconn=65535
net.core.netdev_max_backlog=65535
net.ipv4.tcp_max_syn_backlog=65535
net.ipv4.tcp_tw_reuse=1
net.ipv4.tcp_fin_timeout=15
net.ipv4.tcp_slow_start_after_idle=0
fs.file-max=2097152
SYSCTL

sysctl -p 2>/dev/null || true

# Firewall
if command -v ufw &> /dev/null; then
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 1935/tcp
    ufw allow 3001/tcp
    ufw allow 8080/tcp
    echo "y" | ufw enable 2>/dev/null || true
    success "Firewall configured"
fi

success "Network optimized"

#===============================================================================
# Create placeholder index.html
#===============================================================================
cat > /opt/terranomix/frontend/dist/index.html << 'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TerranoMix - Streaming Platform</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Arial, sans-serif;
            background: linear-gradient(135deg, #0f0f23 0%, #1a1a3e 100%);
            color: #fff;
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
        }
        .container {
            text-align: center;
            padding: 40px;
            max-width: 800px;
        }
        h1 {
            font-size: 3rem;
            background: linear-gradient(90deg, #00d4ff, #00ff88);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 10px;
        }
        .subtitle { color: #888; margin-bottom: 40px; }
        .status {
            background: #16162e;
            border-radius: 15px;
            padding: 30px;
            margin: 20px 0;
            border: 1px solid #333;
        }
        .status h3 { color: #00d4ff; margin-bottom: 15px; }
        .endpoint {
            background: #0f0f23;
            padding: 10px 15px;
            border-radius: 8px;
            margin: 8px 0;
            font-family: monospace;
            font-size: 0.9rem;
        }
        .endpoint span { color: #00ff88; }
        .badge {
            display: inline-block;
            background: #00ff88;
            color: #000;
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: bold;
            margin: 10px 5px;
        }
        .badge.warning { background: #ffaa00; }
        a { color: #00d4ff; text-decoration: none; }
        a:hover { text-decoration: underline; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px; }
        @media (max-width: 600px) { .grid { grid-template-columns: 1fr; } }
    </style>
</head>
<body>
    <div class="container">
        <h1>TerranoMix</h1>
        <p class="subtitle">Professional Live Streaming Platform</p>

        <div class="status">
            <span class="badge">Server Ready</span>
            <span class="badge warning">Awaiting Frontend Upload</span>
            <h3>Quick Status</h3>
            <p>The VPS environment is configured and ready.</p>
            <p>Upload your TerranoMix frontend build to complete deployment.</p>
        </div>

        <div class="grid">
            <div class="status">
                <h3>RTMP Input</h3>
                <div class="endpoint">rtmp://<span>SERVER_IP</span>/live/&lt;key&gt;</div>
            </div>
            <div class="status">
                <h3>HLS Output</h3>
                <div class="endpoint">http://<span>SERVER_IP</span>:8080/hls/&lt;key&gt;.m3u8</div>
            </div>
        </div>

        <div class="status">
            <h3>Useful Links</h3>
            <p><a href="/api/health">API Health Check</a> |
               <a href=":8080/stat">RTMP Statistics</a></p>
        </div>
    </div>

    <script>
        document.querySelectorAll('.endpoint span').forEach(el => {
            el.textContent = window.location.hostname;
        });
        document.querySelectorAll('a[href*="SERVER_IP"]').forEach(el => {
            el.href = el.href.replace('SERVER_IP', window.location.hostname);
        });
    </script>
</body>
</html>
HTML

#===============================================================================
# FINAL SUMMARY
#===============================================================================
echo ""
echo -e "${GREEN}"
cat << SUMMARY
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║              TerranoMix VPS Installation Complete!                    ║
║                                                                       ║
╠═══════════════════════════════════════════════════════════════════════╣
║                                                                       ║
║  Server IP: $SERVER_IP
║                                                                       ║
║  ✓ Node.js $(node --version) installed
║  ✓ FFmpeg installed
║  ✓ NGINX + RTMP configured
║  ✓ Firewall configured
║  ✓ Systemd service created
║                                                                       ║
╠═══════════════════════════════════════════════════════════════════════╣
║                                                                       ║
║  ENDPOINTS:                                                           ║
║                                                                       ║
║  Frontend:     http://$SERVER_IP
║  API Health:   http://$SERVER_IP/api/health
║  RTMP Input:   rtmp://$SERVER_IP/live/<stream-key>
║  HLS Output:   http://$SERVER_IP:8080/hls/<stream-key>.m3u8
║  DASH Output:  http://$SERVER_IP:8080/dash/<stream-key>.mpd
║  RTMP Stats:   http://$SERVER_IP:8080/stat
║                                                                       ║
╠═══════════════════════════════════════════════════════════════════════╣
║                                                                       ║
║  NEXT STEPS - Upload TerranoMix files from your Windows PC:           ║
║                                                                       ║
║  1. Frontend:                                                         ║
║     scp -r frontend/dist/* root@$SERVER_IP:/opt/terranomix/frontend/dist/
║                                                                       ║
║  2. Backend:                                                          ║
║     scp -r backend/dist/* root@$SERVER_IP:/opt/terranomix/backend/dist/
║     scp backend/package.json root@$SERVER_IP:/opt/terranomix/backend/
║                                                                       ║
║  3. On VPS - Install dependencies and start:                          ║
║     cd /opt/terranomix/backend                                        ║
║     npm install --omit=dev                                            ║
║     systemctl start terranomix                                        ║
║     systemctl enable terranomix                                       ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
SUMMARY
echo -e "${NC}"

log "Installation complete! Upload your TerranoMix files to finish."
