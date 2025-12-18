#!/bin/bash
#===============================================================================
# TerranoMix VPS Setup Script
# Professional Streaming Platform Installation
# Version: 1.0.0
#===============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging
LOG_FILE="/var/log/terranomix-setup.log"
exec > >(tee -a "$LOG_FILE") 2>&1

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

print_banner() {
    echo -e "${BLUE}"
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║                                                                ║"
    echo "║   ████████╗███████╗██████╗ ██████╗  █████╗ ███╗   ██╗ ██████╗  ║"
    echo "║   ╚══██╔══╝██╔════╝██╔══██╗██╔══██╗██╔══██╗████╗  ██║██╔═══██╗ ║"
    echo "║      ██║   █████╗  ██████╔╝██████╔╝███████║██╔██╗ ██║██║   ██║ ║"
    echo "║      ██║   ██╔══╝  ██╔══██╗██╔══██╗██╔══██║██║╚██╗██║██║   ██║ ║"
    echo "║      ██║   ███████╗██║  ██║██║  ██║██║  ██║██║ ╚████║╚██████╔╝ ║"
    echo "║      ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝  ║"
    echo "║                                                                ║"
    echo "║              Professional Streaming Platform                   ║"
    echo "║                    VPS Setup Script                            ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

#===============================================================================
# STEP 1: SYSTEM ANALYSIS
#===============================================================================
analyze_system() {
    log_info "=== STEP 1: SYSTEM ANALYSIS ==="

    # Detect OS
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$NAME
        OS_VERSION=$VERSION_ID
        OS_ID=$ID
    else
        log_error "Cannot detect OS"
        exit 1
    fi

    log_info "Operating System: $OS $OS_VERSION"

    # CPU Info
    CPU_CORES=$(nproc)
    CPU_MODEL=$(grep "model name" /proc/cpuinfo | head -1 | cut -d: -f2 | xargs)
    log_info "CPU: $CPU_MODEL ($CPU_CORES cores)"

    # RAM Info
    TOTAL_RAM=$(free -h | awk '/^Mem:/{print $2}')
    AVAILABLE_RAM=$(free -h | awk '/^Mem:/{print $7}')
    log_info "RAM: $TOTAL_RAM total, $AVAILABLE_RAM available"

    # Disk Info
    DISK_TOTAL=$(df -h / | awk 'NR==2{print $2}')
    DISK_AVAILABLE=$(df -h / | awk 'NR==2{print $4}')
    log_info "Disk: $DISK_TOTAL total, $DISK_AVAILABLE available"

    # GPU Check
    if command -v nvidia-smi &> /dev/null; then
        GPU_INFO=$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null || echo "None")
        log_info "GPU: $GPU_INFO (NVIDIA detected)"
        HAS_GPU=true
    else
        log_info "GPU: No NVIDIA GPU detected (software encoding will be used)"
        HAS_GPU=false
    fi

    # Check minimum requirements
    RAM_GB=$(free -g | awk '/^Mem:/{print $2}')
    if [ "$RAM_GB" -lt 2 ]; then
        log_warning "Low RAM detected ($RAM_GB GB). Recommended: 4GB+"
    fi

    if [ "$CPU_CORES" -lt 2 ]; then
        log_warning "Low CPU cores ($CPU_CORES). Recommended: 4+"
    fi

    log_success "System analysis complete"
}

#===============================================================================
# STEP 2: SYSTEM UPDATE & BASE PACKAGES
#===============================================================================
update_system() {
    log_info "=== STEP 2: SYSTEM UPDATE ==="

    if [[ "$OS_ID" == "ubuntu" ]] || [[ "$OS_ID" == "debian" ]]; then
        export DEBIAN_FRONTEND=noninteractive
        apt-get update -y
        apt-get upgrade -y
        apt-get install -y \
            curl wget git build-essential \
            software-properties-common apt-transport-https \
            ca-certificates gnupg lsb-release \
            htop iotop net-tools unzip \
            libssl-dev pkg-config
    elif [[ "$OS_ID" == "centos" ]] || [[ "$OS_ID" == "rhel" ]] || [[ "$OS_ID" == "rocky" ]]; then
        yum update -y
        yum install -y epel-release
        yum install -y \
            curl wget git gcc gcc-c++ make \
            openssl-devel htop iotop net-tools unzip
    else
        log_error "Unsupported OS: $OS_ID"
        exit 1
    fi

    log_success "System updated"
}

#===============================================================================
# STEP 3: INSTALL FFMPEG (Latest Version)
#===============================================================================
install_ffmpeg() {
    log_info "=== STEP 3: INSTALLING FFMPEG ==="

    if [[ "$OS_ID" == "ubuntu" ]]; then
        # Add FFmpeg PPA for latest version
        add-apt-repository -y ppa:savoury1/ffmpeg4
        add-apt-repository -y ppa:savoury1/ffmpeg5 2>/dev/null || true
        apt-get update -y
        apt-get install -y ffmpeg
    elif [[ "$OS_ID" == "debian" ]]; then
        apt-get install -y ffmpeg
    else
        # Build from source for other distros
        cd /tmp
        wget -O ffmpeg-release.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
        tar xf ffmpeg-release.tar.xz
        cp ffmpeg-*-amd64-static/ffmpeg /usr/local/bin/
        cp ffmpeg-*-amd64-static/ffprobe /usr/local/bin/
        chmod +x /usr/local/bin/ffmpeg /usr/local/bin/ffprobe
    fi

    # Verify installation
    FFMPEG_VERSION=$(ffmpeg -version | head -1)
    log_success "FFmpeg installed: $FFMPEG_VERSION"
}

#===============================================================================
# STEP 4: INSTALL NGINX WITH RTMP MODULE
#===============================================================================
install_nginx_rtmp() {
    log_info "=== STEP 4: INSTALLING NGINX + RTMP MODULE ==="

    if [[ "$OS_ID" == "ubuntu" ]] || [[ "$OS_ID" == "debian" ]]; then
        apt-get install -y nginx libnginx-mod-rtmp
    else
        # Build NGINX with RTMP module from source
        cd /tmp

        # Install dependencies
        yum install -y pcre pcre-devel zlib zlib-devel openssl openssl-devel

        # Download NGINX and RTMP module
        wget http://nginx.org/download/nginx-1.24.0.tar.gz
        tar xzf nginx-1.24.0.tar.gz

        git clone https://github.com/arut/nginx-rtmp-module.git

        cd nginx-1.24.0
        ./configure --with-http_ssl_module --add-module=../nginx-rtmp-module
        make -j$(nproc)
        make install
    fi

    log_success "NGINX with RTMP module installed"
}

#===============================================================================
# STEP 5: CONFIGURE NGINX FOR STREAMING
#===============================================================================
configure_nginx_streaming() {
    log_info "=== STEP 5: CONFIGURING NGINX FOR STREAMING ==="

    # Create streaming directories
    mkdir -p /var/streams/hls
    mkdir -p /var/streams/dash
    mkdir -p /var/streams/recordings
    chmod -R 755 /var/streams

    # Backup original config
    cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup 2>/dev/null || true

    # Create RTMP streaming configuration
    cat > /etc/nginx/nginx.conf << 'NGINX_CONF'
user www-data;
worker_processes auto;
pid /run/nginx.pid;
include /etc/nginx/modules-enabled/*.conf;

events {
    worker_connections 4096;
    use epoll;
    multi_accept on;
}

# RTMP Configuration for Live Streaming
rtmp {
    server {
        listen 1935;
        chunk_size 4096;
        buflen 1s;

        # TerranoMix Input Application
        application live {
            live on;
            record off;

            # Allow publishing from localhost and local network
            allow publish all;
            allow play all;

            # HLS Output
            hls on;
            hls_path /var/streams/hls;
            hls_fragment 2s;
            hls_playlist_length 10s;
            hls_cleanup on;

            # DASH Output
            dash on;
            dash_path /var/streams/dash;
            dash_fragment 2s;
            dash_playlist_length 10s;
            dash_cleanup on;

            # Notify TerranoMix on stream events
            on_publish http://localhost:3001/api/rtmp/on-publish;
            on_publish_done http://localhost:3001/api/rtmp/on-publish-done;
        }

        # Relay/Restream Application
        application restream {
            live on;
            record off;

            # Push to multiple destinations
            # push rtmp://a.rtmp.youtube.com/live2/YOUR_KEY;
            # push rtmp://live.twitch.tv/app/YOUR_KEY;
        }
    }
}

http {
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;

    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Logging
    access_log /var/log/nginx/access.log;
    error_log /var/log/nginx/error.log;

    # Gzip Settings
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml application/json application/javascript application/rss+xml application/atom+xml image/svg+xml;

    # HLS/DASH Streaming Server
    server {
        listen 8080;
        server_name _;

        # CORS headers for streaming
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Range,DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type' always;

        # HLS Streaming
        location /hls {
            alias /var/streams/hls;
            types {
                application/vnd.apple.mpegurl m3u8;
                video/mp2t ts;
            }
            add_header Cache-Control no-cache;
        }

        # DASH Streaming
        location /dash {
            alias /var/streams/dash;
            types {
                application/dash+xml mpd;
                video/mp4 mp4;
            }
            add_header Cache-Control no-cache;
        }

        # Stats page
        location /stat {
            rtmp_stat all;
            rtmp_stat_stylesheet stat.xsl;
        }

        location /stat.xsl {
            root /var/www/html;
        }

        # Health check
        location /health {
            return 200 'OK';
            add_header Content-Type text/plain;
        }
    }

    # Main web server (for TerranoMix frontend)
    server {
        listen 80;
        server_name _;

        root /opt/terranomix/frontend/dist;
        index index.html;

        # TerranoMix Frontend
        location / {
            try_files $uri $uri/ /index.html;
        }

        # TerranoMix Backend API Proxy
        location /api {
            proxy_pass http://localhost:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_cache_bypass $http_upgrade;
        }

        # WebSocket for real-time communication
        location /socket.io {
            proxy_pass http://localhost:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
NGINX_CONF

    # Create stat.xsl for RTMP stats
    mkdir -p /var/www/html
    cat > /var/www/html/stat.xsl << 'STAT_XSL'
<?xml version="1.0" encoding="utf-8" ?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
<xsl:output method="html"/>
<xsl:template match="/">
<html>
<head>
<title>RTMP Statistics</title>
<style>
body { font-family: Arial, sans-serif; margin: 20px; background: #1a1a2e; color: #eee; }
h1, h2 { color: #00d4ff; }
table { border-collapse: collapse; width: 100%; margin: 20px 0; }
th, td { border: 1px solid #333; padding: 10px; text-align: left; }
th { background: #16213e; }
tr:nth-child(even) { background: #0f3460; }
.live { color: #00ff88; font-weight: bold; }
</style>
</head>
<body>
<h1>TerranoMix RTMP Statistics</h1>
<xsl:apply-templates select="rtmp"/>
</body>
</html>
</xsl:template>
<xsl:template match="rtmp">
<xsl:apply-templates select="server"/>
</xsl:template>
<xsl:template match="server">
<h2>Server</h2>
<xsl:apply-templates select="application"/>
</xsl:template>
<xsl:template match="application">
<h3>Application: <xsl:value-of select="name"/></h3>
<table>
<tr><th>Stream</th><th>Clients</th><th>Video</th><th>Audio</th><th>Bandwidth</th><th>Time</th></tr>
<xsl:apply-templates select="live/stream"/>
</table>
</xsl:template>
<xsl:template match="stream">
<tr>
<td class="live"><xsl:value-of select="name"/></td>
<td><xsl:value-of select="nclients"/></td>
<td><xsl:value-of select="meta/video/width"/>x<xsl:value-of select="meta/video/height"/> @ <xsl:value-of select="meta/video/frame_rate"/> fps</td>
<td><xsl:value-of select="meta/audio/codec"/> <xsl:value-of select="meta/audio/sample_rate"/>Hz</td>
<td><xsl:value-of select="bw_video + bw_audio"/> bps</td>
<td><xsl:value-of select="time"/>ms</td>
</tr>
</xsl:template>
</xsl:stylesheet>
STAT_XSL

    # Test and reload NGINX
    nginx -t
    systemctl enable nginx
    systemctl restart nginx

    log_success "NGINX streaming configuration complete"
}

#===============================================================================
# STEP 6: INSTALL NODE.JS
#===============================================================================
install_nodejs() {
    log_info "=== STEP 6: INSTALLING NODE.JS ==="

    # Install Node.js 20 LTS
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs

    # Install PM2 for process management
    npm install -g pm2

    # Verify installation
    NODE_VERSION=$(node --version)
    NPM_VERSION=$(npm --version)
    log_success "Node.js installed: $NODE_VERSION, npm: $NPM_VERSION"
}

#===============================================================================
# STEP 7: INSTALL DOCKER
#===============================================================================
install_docker() {
    log_info "=== STEP 7: INSTALLING DOCKER ==="

    # Remove old versions
    apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true

    # Install Docker
    curl -fsSL https://get.docker.com | sh

    # Install Docker Compose
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose

    # Start Docker
    systemctl enable docker
    systemctl start docker

    DOCKER_VERSION=$(docker --version)
    log_success "Docker installed: $DOCKER_VERSION"
}

#===============================================================================
# STEP 8: NETWORK OPTIMIZATIONS FOR STREAMING
#===============================================================================
optimize_network() {
    log_info "=== STEP 8: NETWORK OPTIMIZATIONS ==="

    cat >> /etc/sysctl.conf << 'SYSCTL_CONF'

# TerranoMix Network Optimizations for Streaming

# Increase buffer sizes for high bandwidth
net.core.rmem_max = 134217728
net.core.wmem_max = 134217728
net.core.rmem_default = 65536
net.core.wmem_default = 65536
net.ipv4.tcp_rmem = 4096 87380 134217728
net.ipv4.tcp_wmem = 4096 65536 134217728

# Increase connection tracking
net.core.somaxconn = 65535
net.core.netdev_max_backlog = 65535

# TCP optimizations
net.ipv4.tcp_max_syn_backlog = 65535
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_fin_timeout = 15
net.ipv4.tcp_keepalive_time = 300
net.ipv4.tcp_keepalive_probes = 5
net.ipv4.tcp_keepalive_intvl = 15

# Disable slow start after idle
net.ipv4.tcp_slow_start_after_idle = 0

# Enable BBR congestion control (better for streaming)
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr

# Increase file descriptors
fs.file-max = 2097152
SYSCTL_CONF

    # Apply settings
    sysctl -p

    # Increase file descriptor limits
    cat >> /etc/security/limits.conf << 'LIMITS_CONF'
* soft nofile 1048576
* hard nofile 1048576
root soft nofile 1048576
root hard nofile 1048576
LIMITS_CONF

    log_success "Network optimizations applied"
}

#===============================================================================
# STEP 9: SECURITY SETUP
#===============================================================================
setup_security() {
    log_info "=== STEP 9: SECURITY SETUP ==="

    # Install fail2ban
    apt-get install -y fail2ban ufw

    # Configure firewall
    ufw default deny incoming
    ufw default allow outgoing

    # Allow SSH
    ufw allow 22/tcp

    # Allow HTTP/HTTPS
    ufw allow 80/tcp
    ufw allow 443/tcp

    # Allow RTMP
    ufw allow 1935/tcp

    # Allow HLS/DASH streaming port
    ufw allow 8080/tcp

    # Allow SRT (if needed later)
    ufw allow 9000/udp

    # Allow TerranoMix backend (internal only by default)
    # ufw allow 3001/tcp

    # Enable firewall
    echo "y" | ufw enable

    # Configure fail2ban
    cat > /etc/fail2ban/jail.local << 'FAIL2BAN_CONF'
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3

[nginx-http-auth]
enabled = true
port = http,https
filter = nginx-http-auth
logpath = /var/log/nginx/error.log
FAIL2BAN_CONF

    systemctl enable fail2ban
    systemctl restart fail2ban

    log_success "Security setup complete"
}

#===============================================================================
# STEP 10: CREATE TERRANOMIX DIRECTORY STRUCTURE
#===============================================================================
setup_terranomix_dirs() {
    log_info "=== STEP 10: CREATING TERRANOMIX STRUCTURE ==="

    # Create main directories
    mkdir -p /opt/terranomix/{frontend,backend,config,logs,data}
    mkdir -p /var/streams/{hls,dash,recordings,temp}

    # Set permissions
    chown -R www-data:www-data /var/streams
    chmod -R 755 /opt/terranomix
    chmod -R 755 /var/streams

    log_success "Directory structure created"
}

#===============================================================================
# STEP 11: CREATE SYSTEMD SERVICE FOR TERRANOMIX
#===============================================================================
create_systemd_service() {
    log_info "=== STEP 11: CREATING SYSTEMD SERVICE ==="

    cat > /etc/systemd/system/terranomix.service << 'SYSTEMD_SERVICE'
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
RestartSec=10
StandardOutput=append:/opt/terranomix/logs/backend.log
StandardError=append:/opt/terranomix/logs/backend-error.log
Environment=NODE_ENV=production
Environment=PORT=3001

# Resource limits
LimitNOFILE=65535
LimitNPROC=65535

[Install]
WantedBy=multi-user.target
SYSTEMD_SERVICE

    systemctl daemon-reload

    log_success "Systemd service created"
}

#===============================================================================
# STEP 12: CREATE DEPLOYMENT SCRIPT
#===============================================================================
create_deploy_script() {
    log_info "=== STEP 12: CREATING DEPLOYMENT HELPER ==="

    cat > /opt/terranomix/deploy.sh << 'DEPLOY_SCRIPT'
#!/bin/bash
# TerranoMix Deployment Helper

set -e

TERRANOMIX_DIR="/opt/terranomix"
REPO_URL="${1:-}"

echo "=== TerranoMix Deployment ==="

if [ -z "$REPO_URL" ]; then
    echo "Usage: ./deploy.sh <git-repo-url>"
    echo "Or copy your files manually to $TERRANOMIX_DIR"
    exit 1
fi

# Clone or pull repository
if [ -d "$TERRANOMIX_DIR/.git" ]; then
    echo "Updating existing installation..."
    cd "$TERRANOMIX_DIR"
    git pull
else
    echo "Cloning repository..."
    git clone "$REPO_URL" "$TERRANOMIX_DIR-temp"
    cp -r "$TERRANOMIX_DIR-temp/"* "$TERRANOMIX_DIR/"
    rm -rf "$TERRANOMIX_DIR-temp"
fi

# Install backend dependencies
echo "Installing backend dependencies..."
cd "$TERRANOMIX_DIR/backend"
npm install
npm run build

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd "$TERRANOMIX_DIR/frontend"
npm install
npm run build

# Restart service
echo "Restarting TerranoMix service..."
systemctl restart terranomix

echo "=== Deployment complete ==="
echo "TerranoMix should be running at:"
echo "  - Frontend: http://$(hostname -I | awk '{print $1}')"
echo "  - Backend API: http://$(hostname -I | awk '{print $1}'):3001"
echo "  - RTMP Input: rtmp://$(hostname -I | awk '{print $1}')/live/stream"
echo "  - HLS Output: http://$(hostname -I | awk '{print $1}'):8080/hls/stream.m3u8"
DEPLOY_SCRIPT

    chmod +x /opt/terranomix/deploy.sh

    log_success "Deployment helper created"
}

#===============================================================================
# STEP 13: FINAL STATUS CHECK
#===============================================================================
final_status() {
    log_info "=== FINAL STATUS CHECK ==="

    echo ""
    echo "=============================================="
    echo "         INSTALLATION COMPLETE"
    echo "=============================================="
    echo ""

    # Check services
    echo "Services Status:"
    echo "  NGINX:  $(systemctl is-active nginx)"
    echo "  Docker: $(systemctl is-active docker)"
    echo ""

    # Get server IP
    SERVER_IP=$(hostname -I | awk '{print $1}')

    echo "Server Information:"
    echo "  IP Address: $SERVER_IP"
    echo ""

    echo "Endpoints:"
    echo "  Frontend:    http://$SERVER_IP"
    echo "  Backend API: http://$SERVER_IP:3001"
    echo "  RTMP Stats:  http://$SERVER_IP:8080/stat"
    echo "  HLS Stream:  http://$SERVER_IP:8080/hls/<stream-key>.m3u8"
    echo "  DASH Stream: http://$SERVER_IP:8080/dash/<stream-key>.mpd"
    echo ""

    echo "RTMP Input:"
    echo "  URL: rtmp://$SERVER_IP/live"
    echo "  Full: rtmp://$SERVER_IP/live/<stream-key>"
    echo ""

    echo "Ports Open:"
    echo "  22   - SSH"
    echo "  80   - HTTP (Frontend)"
    echo "  443  - HTTPS"
    echo "  1935 - RTMP"
    echo "  8080 - HLS/DASH Streaming"
    echo ""

    echo "Next Steps:"
    echo "  1. Upload TerranoMix files to /opt/terranomix/"
    echo "  2. Or run: /opt/terranomix/deploy.sh <git-repo-url>"
    echo "  3. Start service: systemctl start terranomix"
    echo ""

    echo "Useful Commands:"
    echo "  systemctl status terranomix    - Check service status"
    echo "  systemctl restart terranomix   - Restart service"
    echo "  tail -f /opt/terranomix/logs/backend.log - View logs"
    echo "  tail -f /var/log/nginx/error.log - NGINX logs"
    echo ""

    log_success "VPS setup complete! Ready for TerranoMix deployment."
}

#===============================================================================
# MAIN EXECUTION
#===============================================================================
main() {
    print_banner

    # Check if running as root
    if [ "$EUID" -ne 0 ]; then
        log_error "Please run as root (sudo)"
        exit 1
    fi

    analyze_system
    update_system
    install_ffmpeg
    install_nginx_rtmp
    configure_nginx_streaming
    install_nodejs
    install_docker
    optimize_network
    setup_security
    setup_terranomix_dirs
    create_systemd_service
    create_deploy_script
    final_status
}

# Run main function
main "$@"
