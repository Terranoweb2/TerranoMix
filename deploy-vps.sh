#!/bin/bash

# TerranoMix VPS Deployment Script
# Server: 72.61.198.188

set -e

# Configuration
VPS_HOST="72.61.198.188"
VPS_USER="root"
VPS_PASSWORD="Garo@97548441"
APP_NAME="terranomix"
APP_DIR="/opt/$APP_NAME"
DOMAIN="${DOMAIN:-$VPS_HOST}"
BACKEND_PORT=3001
FRONTEND_PORT=80
RTMP_PORT=1935

echo "======================================"
echo "TerranoMix VPS Deployment Script"
echo "======================================"
echo "Target: $VPS_USER@$VPS_HOST"
echo "App Directory: $APP_DIR"
echo ""

# Function to execute commands on VPS via SSH
ssh_exec() {
    sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null "$VPS_USER@$VPS_HOST" "$@"
}

# Function to copy files to VPS
scp_copy() {
    sshpass -p "$VPS_PASSWORD" scp -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -r "$@"
}

echo "[1/8] Testing SSH connection..."
if ssh_exec "echo 'Connection successful!'"; then
    echo "✓ SSH connection established"
else
    echo "✗ Failed to connect to VPS"
    exit 1
fi

echo ""
echo "[2/8] Installing system dependencies..."
ssh_exec "bash -s" << 'ENDSSH'
    # Update system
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
ENDSSH
echo "✓ System dependencies installed"

echo ""
echo "[3/8] Creating application directory..."
ssh_exec "mkdir -p $APP_DIR && chown -R $VPS_USER:$VPS_USER $APP_DIR"
echo "✓ Directory created: $APP_DIR"

echo ""
echo "[4/8] Uploading application files..."
# Create a temporary archive excluding node_modules and build artifacts
cd "$(dirname "$0")"
echo "Creating deployment archive..."
tar --exclude='node_modules' \
    --exclude='dist' \
    --exclude='release' \
    --exclude='.git' \
    --exclude='*.log' \
    --exclude='.env.local' \
    -czf /tmp/terranomix-deploy.tar.gz \
    backend/ \
    frontend/ \
    shared/ \
    package.json \
    package-lock.json 2>/dev/null || true

echo "Uploading to VPS..."
scp_copy /tmp/terranomix-deploy.tar.gz "$VPS_USER@$VPS_HOST:$APP_DIR/"

ssh_exec "cd $APP_DIR && tar -xzf terranomix-deploy.tar.gz && rm terranomix-deploy.tar.gz"
rm /tmp/terranomix-deploy.tar.gz
echo "✓ Files uploaded"

echo ""
echo "[5/8] Installing application dependencies..."
ssh_exec "bash -s" << ENDSSH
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
ENDSSH
echo "✓ Dependencies installed"

echo ""
echo "[6/8] Configuring nginx..."
ssh_exec "bash -s" << ENDSSH
    # Backup existing nginx config
    cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak 2>/dev/null || true

    # Create nginx configuration for TerranoMix
    cat > /etc/nginx/sites-available/$APP_NAME << 'EOF'
# TerranoMix Nginx Configuration

# Frontend
server {
    listen 80;
    server_name $DOMAIN;

    root $APP_DIR/frontend/dist;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Frontend static files
    location / {
        try_files \\\$uri \\\$uri/ /index.html;
    }

    # API proxy
    location /api/ {
        proxy_pass http://localhost:$BACKEND_PORT/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \\\$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \\\$host;
        proxy_cache_bypass \\\$http_upgrade;
        proxy_set_header X-Real-IP \\\$remote_addr;
        proxy_set_header X-Forwarded-For \\\$proxy_add_x_forwarded_for;
    }

    # WebSocket proxy for Socket.IO
    location /socket.io/ {
        proxy_pass http://localhost:$BACKEND_PORT/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \\\$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \\\$host;
        proxy_cache_bypass \\\$http_upgrade;
    }
}

# RTMP Statistics
server {
    listen 8080;
    server_name localhost;

    location /stat {
        rtmp_stat all;
        rtmp_stat_stylesheet stat.xsl;
    }

    location /stat.xsl {
        root /usr/local/nginx/html;
    }
}
EOF

    # Replace placeholders
    sed -i "s|\\\$DOMAIN|$DOMAIN|g" /etc/nginx/sites-available/$APP_NAME
    sed -i "s|\\\$APP_DIR|$APP_DIR|g" /etc/nginx/sites-available/$APP_NAME
    sed -i "s|\\\$BACKEND_PORT|$BACKEND_PORT|g" /etc/nginx/sites-available/$APP_NAME

    # Enable site
    ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/
    rm -f /etc/nginx/sites-enabled/default

    # Test nginx config
    nginx -t

    # Reload nginx
    systemctl reload nginx
    systemctl enable nginx
ENDSSH
echo "✓ Nginx configured"

echo ""
echo "[7/8] Setting up PM2 services..."
ssh_exec "bash -s" << ENDSSH
    cd $APP_DIR

    # Stop existing PM2 processes
    pm2 delete all 2>/dev/null || true

    # Create PM2 ecosystem file
    cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [
    {
      name: 'terranomix-backend',
      script: './backend/dist/index.js',
      cwd: '$APP_DIR',
      instances: 1,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: $BACKEND_PORT,
        CORS_ORIGIN: 'http://$DOMAIN'
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    }
  ]
};
EOF

    # Replace placeholders
    sed -i "s|\\\$APP_DIR|$APP_DIR|g" ecosystem.config.js
    sed -i "s|\\\$BACKEND_PORT|$BACKEND_PORT|g" ecosystem.config.js
    sed -i "s|\\\$DOMAIN|$DOMAIN|g" ecosystem.config.js

    # Create logs directory
    mkdir -p logs

    # Start services with PM2
    pm2 start ecosystem.config.js

    # Save PM2 process list
    pm2 save

    # Setup PM2 to start on system boot
    pm2 startup systemd -u $VPS_USER --hp /root
ENDSSH
echo "✓ PM2 services configured"

echo ""
echo "[8/8] Configuring firewall..."
ssh_exec "bash -s" << 'ENDSSH'
    # Install and configure UFW
    apt-get install -y ufw

    # Allow SSH
    ufw allow 22/tcp

    # Allow HTTP/HTTPS
    ufw allow 80/tcp
    ufw allow 443/tcp

    # Allow RTMP
    ufw allow 1935/tcp

    # Allow backend port (internal only)
    ufw allow 3001/tcp

    # Enable UFW
    echo "y" | ufw enable

    ufw status
ENDSSH
echo "✓ Firewall configured"

echo ""
echo "======================================"
echo "Deployment Summary"
echo "======================================"
ssh_exec "bash -s" << 'ENDSSH'
    echo "System Information:"
    echo "  OS: $(lsb_release -d | cut -f2)"
    echo "  Node.js: $(node -v)"
    echo "  NPM: $(npm -v)"
    echo "  FFmpeg: $(ffmpeg -version | head -n1)"
    echo ""
    echo "Services Status:"
    pm2 list
    echo ""
    echo "Nginx Status:"
    systemctl status nginx --no-pager | grep Active
ENDSSH

echo ""
echo "======================================"
echo "✓ Deployment Complete!"
echo "======================================"
echo ""
echo "Access your application:"
echo "  Frontend: http://$VPS_HOST"
echo "  Backend API: http://$VPS_HOST/api"
echo "  WebSocket: http://$VPS_HOST/socket.io"
echo ""
echo "RTMP Streaming:"
echo "  Server URL: rtmp://$VPS_HOST/live"
echo "  Stream Key: (configure in application)"
echo ""
echo "Useful commands (on VPS):"
echo "  View logs: pm2 logs"
echo "  Restart: pm2 restart all"
echo "  Status: pm2 status"
echo "  Monitor: pm2 monit"
echo ""
