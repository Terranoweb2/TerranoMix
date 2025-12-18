# TerranoMix Deployment Guide

## Quick Start

### Option 1: Docker Deployment (Recommended)

```bash
# Clone or copy TerranoMix to your server
cd /opt/terranomix

# Configure environment
cp deploy/.env.example deploy/.env
nano deploy/.env

# Deploy with Docker
cd deploy
./deploy.sh local
```

### Option 2: VPS Setup Script

For a fresh VPS, run the complete setup script:

```bash
# On your VPS
chmod +x vps-setup.sh
./vps-setup.sh
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet                                 │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NGINX (Port 80/443)                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  Frontend   │  │  API Proxy  │  │  WebSocket Proxy        │  │
│  │  (Static)   │  │  /api/*     │  │  /socket.io             │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│              TerranoMix Backend (Port 3001)                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  REST API   │  │  Socket.io  │  │  FFmpeg Integration     │  │
│  │  Endpoints  │  │  Real-time  │  │  Streaming Engine       │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                 NGINX-RTMP (Port 1935)                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  RTMP In    │  │  HLS Out    │  │  DASH Out               │  │
│  │  /live      │  │  :8080/hls  │  │  :8080/dash             │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Ports

| Port | Service | Description |
|------|---------|-------------|
| 80 | HTTP | Frontend & API proxy |
| 443 | HTTPS | Secure frontend & API |
| 1935 | RTMP | Video input stream |
| 3001 | Backend | API (internal) |
| 8080 | Streaming | HLS/DASH output |

---

## Endpoints

### Frontend
- `http://your-server/` - TerranoMix Web UI

### API
- `GET /api/health` - Health check
- `GET /api/streaming/stats` - Streaming statistics
- `POST /api/streaming/start` - Start streaming
- `POST /api/streaming/stop` - Stop streaming
- `GET /api/rtmp/streams` - Active RTMP streams

### Streaming
- **RTMP Input:** `rtmp://your-server/live/<stream-key>`
- **HLS Output:** `http://your-server:8080/hls/<stream-key>.m3u8`
- **DASH Output:** `http://your-server:8080/dash/<stream-key>.mpd`
- **RTMP Stats:** `http://your-server:8080/stat`

---

## Configuration

### Environment Variables

```env
# Application
NODE_ENV=production
PORT=3001

# CORS
CORS_ORIGIN=https://your-domain.com

# Streaming defaults
DEFAULT_VIDEO_BITRATE=4500
DEFAULT_AUDIO_BITRATE=160
DEFAULT_FPS=30
```

### FFmpeg Settings

The backend auto-detects FFmpeg. Override with:

```env
FFMPEG_PATH=/usr/bin/ffmpeg
```

---

## SSL/HTTPS Setup

### Let's Encrypt (Recommended)

```bash
# Install certbot
apt install certbot python3-certbot-nginx

# Get certificate
certbot --nginx -d your-domain.com

# Auto-renewal
certbot renew --dry-run
```

### Manual SSL

1. Place certificates in `deploy/nginx/ssl/`:
   - `fullchain.pem`
   - `privkey.pem`

2. Uncomment HTTPS section in `nginx/nginx.conf`

3. Restart NGINX: `docker-compose restart nginx`

---

## Streaming to External Platforms

### YouTube

```bash
# RTMP URL: rtmp://a.rtmp.youtube.com/live2
# Stream Key: From YouTube Studio
```

### Twitch

```bash
# RTMP URL: rtmp://live.twitch.tv/app
# Stream Key: From Twitch Dashboard
```

### Facebook

```bash
# RTMP URL: rtmps://live-api-s.facebook.com:443/rtmp
# Stream Key: From Facebook Live
```

---

## Commands

### Docker Compose

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Restart
docker-compose restart

# Stop
docker-compose down

# Rebuild
docker-compose build --no-cache
docker-compose up -d
```

### Service Management

```bash
# Check status
./deploy.sh status

# View logs
./deploy.sh logs
./deploy.sh logs terranomix

# Stop all
./deploy.sh stop
```

---

## Troubleshooting

### Backend not starting

```bash
# Check logs
docker-compose logs terranomix

# Check health
curl http://localhost:3001/api/health
```

### RTMP not receiving stream

```bash
# Check NGINX-RTMP
docker-compose logs nginx

# Test RTMP
ffmpeg -re -f lavfi -i testsrc=size=1280x720:rate=30 \
  -f flv rtmp://localhost/live/test
```

### HLS not playing

```bash
# Check stream exists
ls -la /var/streams/hls/

# Check CORS headers
curl -I http://localhost:8080/hls/test.m3u8
```

### High CPU usage

- Reduce video bitrate in settings
- Use hardware encoding if GPU available
- Reduce FPS to 24 or 25

---

## Monitoring

### Health Checks

```bash
# Backend
curl http://localhost:3001/api/health

# NGINX
curl http://localhost/health

# Streaming
curl http://localhost:8080/streaming-health
```

### Metrics

```bash
# RTMP statistics
curl http://localhost:8080/stat

# Active streams
curl http://localhost:3001/api/rtmp/streams
```

---

## Backup

### Data to backup

- `/opt/terranomix/deploy/.env` - Configuration
- `/var/streams/recordings/` - Recorded streams
- Docker volumes (terranomix-data)

### Backup script

```bash
#!/bin/bash
BACKUP_DIR="/backup/terranomix-$(date +%Y%m%d)"
mkdir -p $BACKUP_DIR
cp /opt/terranomix/deploy/.env $BACKUP_DIR/
docker run --rm -v terranomix-data:/data -v $BACKUP_DIR:/backup \
  alpine tar cvf /backup/data.tar /data
```

---

## Support

- GitHub Issues: [Report a bug](https://github.com/your-repo/issues)
- Documentation: [Wiki](https://github.com/your-repo/wiki)
