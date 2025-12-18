#!/bin/bash
#===============================================================================
# TerranoMix Deployment Script
# Deploy to VPS or local Docker environment
#===============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

print_banner() {
    echo -e "${BLUE}"
    echo "╔════════════════════════════════════════════════════════╗"
    echo "║           TerranoMix Deployment Script                ║"
    echo "╚════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."

    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        log_error "Docker Compose is not installed"
        exit 1
    fi

    log_success "Prerequisites OK"
}

# Build and deploy
deploy_local() {
    log_info "Deploying TerranoMix locally with Docker..."

    cd "$(dirname "$0")"

    # Create .env if not exists
    if [ ! -f .env ]; then
        log_info "Creating .env from example..."
        cp .env.example .env
    fi

    # Build images
    log_info "Building Docker images..."
    docker-compose build --no-cache

    # Start services
    log_info "Starting services..."
    docker-compose up -d

    # Wait for services
    log_info "Waiting for services to start..."
    sleep 10

    # Check health
    if curl -sf http://localhost:3001/api/health > /dev/null; then
        log_success "Backend is healthy"
    else
        log_warning "Backend health check failed"
    fi

    if curl -sf http://localhost/health > /dev/null; then
        log_success "Frontend is healthy"
    else
        log_warning "Frontend health check failed"
    fi

    print_endpoints
}

# Deploy to remote server
deploy_remote() {
    local SERVER=$1
    local USER=${2:-root}

    if [ -z "$SERVER" ]; then
        log_error "Usage: ./deploy.sh remote <server-ip> [user]"
        exit 1
    fi

    log_info "Deploying to remote server: $USER@$SERVER"

    # Create deployment package
    log_info "Creating deployment package..."
    cd "$(dirname "$0")/.."

    tar -czf /tmp/terranomix-deploy.tar.gz \
        --exclude='node_modules' \
        --exclude='.git' \
        --exclude='frontend/release' \
        --exclude='ffmpeg' \
        .

    # Upload to server
    log_info "Uploading to server..."
    scp /tmp/terranomix-deploy.tar.gz $USER@$SERVER:/tmp/

    # Deploy on server
    log_info "Deploying on server..."
    ssh $USER@$SERVER << 'REMOTE_SCRIPT'
        set -e
        mkdir -p /opt/terranomix
        cd /opt/terranomix
        tar -xzf /tmp/terranomix-deploy.tar.gz
        cd deploy

        # Create .env if not exists
        if [ ! -f .env ]; then
            cp .env.example .env
        fi

        # Deploy with Docker Compose
        docker-compose down || true
        docker-compose build
        docker-compose up -d

        echo "Deployment complete!"
REMOTE_SCRIPT

    log_success "Remote deployment complete!"
    echo ""
    echo "Access your TerranoMix instance at:"
    echo "  Frontend: http://$SERVER"
    echo "  API: http://$SERVER/api"
    echo "  RTMP: rtmp://$SERVER/live/<stream-key>"
    echo "  HLS: http://$SERVER:8080/hls/<stream-key>.m3u8"
}

# Stop services
stop() {
    log_info "Stopping TerranoMix..."
    cd "$(dirname "$0")"
    docker-compose down
    log_success "Services stopped"
}

# View logs
logs() {
    cd "$(dirname "$0")"
    docker-compose logs -f ${1:-}
}

# Print endpoints
print_endpoints() {
    echo ""
    echo "╔════════════════════════════════════════════════════════╗"
    echo "║              TerranoMix is Running!                    ║"
    echo "╠════════════════════════════════════════════════════════╣"
    echo "║                                                        ║"
    echo "║  Frontend:     http://localhost                        ║"
    echo "║  Backend API:  http://localhost:3001                   ║"
    echo "║  WebSocket:    ws://localhost:3001                     ║"
    echo "║                                                        ║"
    echo "║  RTMP Input:   rtmp://localhost/live/<stream-key>      ║"
    echo "║  HLS Output:   http://localhost:8080/hls/<key>.m3u8    ║"
    echo "║  DASH Output:  http://localhost:8080/dash/<key>.mpd    ║"
    echo "║  RTMP Stats:   http://localhost:8080/stat              ║"
    echo "║                                                        ║"
    echo "╚════════════════════════════════════════════════════════╝"
    echo ""
}

# Print usage
usage() {
    echo "Usage: ./deploy.sh <command>"
    echo ""
    echo "Commands:"
    echo "  local              Deploy locally with Docker"
    echo "  remote <ip> [user] Deploy to remote server"
    echo "  stop               Stop all services"
    echo "  logs [service]     View logs"
    echo "  status             Check service status"
    echo ""
}

# Status check
status() {
    cd "$(dirname "$0")"
    docker-compose ps
}

# Main
main() {
    print_banner

    case "${1:-local}" in
        local)
            check_prerequisites
            deploy_local
            ;;
        remote)
            check_prerequisites
            deploy_remote "$2" "$3"
            ;;
        stop)
            stop
            ;;
        logs)
            logs "$2"
            ;;
        status)
            status
            ;;
        *)
            usage
            ;;
    esac
}

main "$@"
