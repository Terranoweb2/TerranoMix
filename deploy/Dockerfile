# TerranoMix Production Dockerfile
# Multi-stage build for optimized production image

#===============================================================================
# Stage 1: Build Frontend
#===============================================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# Copy package files
COPY frontend/package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY frontend/ ./
COPY shared/ ../shared/

# Build for production (web mode, not Electron)
RUN npm run build

#===============================================================================
# Stage 2: Build Backend
#===============================================================================
FROM node:20-alpine AS backend-builder

WORKDIR /app/backend

# Copy package files
COPY backend/package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY backend/ ./
COPY shared/ ../shared/

# Build TypeScript
RUN npm run build

#===============================================================================
# Stage 3: Production Runtime
#===============================================================================
FROM node:20-alpine AS production

# Install FFmpeg and runtime dependencies
RUN apk add --no-cache \
    ffmpeg \
    dumb-init \
    && rm -rf /var/cache/apk/*

# Create app directory
WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S terranomix && \
    adduser -S terranomix -u 1001 -G terranomix

# Copy backend build
COPY --from=backend-builder /app/backend/dist ./backend/dist
COPY --from=backend-builder /app/backend/package*.json ./backend/

# Copy frontend build
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Install production dependencies only
WORKDIR /app/backend
RUN npm ci --omit=dev

# Create necessary directories
RUN mkdir -p /app/data /app/logs /var/streams && \
    chown -R terranomix:terranomix /app /var/streams

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3001
ENV FFMPEG_PATH=/usr/bin/ffmpeg

# Expose ports
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3001/api/health || exit 1

# Switch to non-root user
USER terranomix

# Use dumb-init to handle signals properly
ENTRYPOINT ["/usr/bin/dumb-init", "--"]

# Start the application
CMD ["node", "dist/index.js"]
