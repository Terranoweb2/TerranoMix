# TerranoMix

A professional vMix-style video production software for live streaming and recording.

![TerranoMix Logo](Logo_TerranoMix.png)

## Features

### Video Sources
- **Webcam** - Capture from any connected camera
- **Screen Capture** - Record your desktop, windows, or browser tabs
- **Video Files** - Import MP4, WebM, and other video formats
- **Images** - Add PNG, JPG, GIF overlays
- **Color Sources** - Solid color backgrounds

### Live Production
- **Multi-Scene Management** - Create and switch between scenes
- **Preview/Program Layout** - Professional dual-view like vMix/OBS
- **Transitions** - Cut, fade, and other transition effects
- **Lower Thirds** - Customizable title overlays with animations
- **Audio Mixer** - Individual volume controls per source

### Streaming & Recording
- **RTMP Streaming** - Stream to YouTube, Twitch, Facebook, or custom servers
- **Multi-Destination** - Configure multiple streaming destinations
- **Local Recording** - Save to MP4, WebM, MKV formats
- **Real-time Stats** - Monitor FPS, bitrate, and stream health

### Deployment
- **Web Application** - Run in any modern browser
- **Electron App** - Standalone desktop application
- **VPS Deployment** - Self-host on your own server

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- Zustand (state management)
- Socket.io Client (real-time communication)
- IndexedDB (local persistence)

### Backend
- Node.js + Express
- Socket.io (WebSocket server)
- FFmpeg (video encoding/streaming)

### Streaming
- RTMP output via FFmpeg
- Frame-based streaming (JPEG over WebSocket)
- H.264/AAC encoding

## Installation

### Prerequisites
- Node.js 18+
- FFmpeg (for streaming/recording)
- npm or yarn

### Local Development

```bash
# Clone the repository
git clone https://github.com/Terranoweb2/TerranoMix.git
cd TerranoMix

# Install dependencies
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..

# Install backend dependencies
cd backend && npm install && cd ..

# Start development servers
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

### Production Build

```bash
# Build frontend
cd frontend && npm run build

# Build backend
cd backend && npm run build

# Start production server
cd backend && npm start
```

## VPS Deployment

### Quick Deploy

1. Upload the project to your VPS
2. Run the installation script:

```bash
chmod +x deploy/full-install.sh
./deploy/full-install.sh
```

3. Configure your streaming destinations in the web interface

### Manual Setup

See [deploy/README.md](deploy/README.md) for detailed VPS deployment instructions.

### Requirements
- Ubuntu 22.04+ or Debian 11+
- 2GB+ RAM
- FFmpeg installed
- Node.js 18+
- NGINX (for reverse proxy)

## Configuration

### Streaming Settings

Default streaming configuration (adjustable in UI):
- Resolution: 1280x720 (720p)
- FPS: 30
- Video Bitrate: 2500 kbps
- Audio Bitrate: 128 kbps
- Encoder Preset: ultrafast

### Platform Presets

Pre-configured settings for:
- **YouTube Live** - rtmp://a.rtmp.youtube.com/live2
- **Twitch** - rtmp://live.twitch.tv/app
- **Facebook Live** - rtmps://live-api-s.facebook.com:443/rtmp/
- **Custom RTMP** - Any RTMP/RTMPS server

## Usage

### Quick Start

1. **Add Sources** - Click "Add Input" to add webcam, screen, video, or image sources
2. **Create Scenes** - Organize sources into scenes
3. **Configure Stream** - Set up your streaming destination (YouTube, Twitch, etc.)
4. **Go Live** - Click the Stream button to start broadcasting

### Keyboard Shortcuts

- `1-9` - Quick switch scenes
- `Space` - Execute transition
- `T` - Toggle between cut/fade transition

## Project Structure

```
TerranoMix/
├── frontend/           # React frontend application
│   ├── src/
│   │   ├── components/ # UI components
│   │   ├── hooks/      # Custom React hooks
│   │   ├── services/   # API and streaming services
│   │   ├── stores/     # Zustand state stores
│   │   └── types/      # TypeScript types
│   └── electron/       # Electron desktop app config
├── backend/            # Node.js backend server
│   └── src/
│       ├── routes/     # API routes
│       └── services/   # FFmpeg and socket services
├── shared/             # Shared types and utilities
└── deploy/             # VPS deployment scripts
```

## API Endpoints

### Streaming
- `GET /api/streaming/settings` - Get streaming configuration
- `PUT /api/streaming/settings` - Update streaming settings
- `POST /api/streaming/start` - Start streaming
- `POST /api/streaming/stop` - Stop streaming
- `GET /api/streaming/stats` - Get real-time streaming stats

### Destinations
- `GET /api/streaming/destinations` - List streaming destinations
- `POST /api/streaming/destinations` - Add destination
- `DELETE /api/streaming/destinations/:id` - Remove destination

### Health
- `GET /api/health` - Server health check
- `GET /api/streaming/ffmpeg-status` - FFmpeg installation status

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - See [LICENSE](LICENSE) for details.

## Acknowledgments

- Inspired by vMix and OBS Studio
- Built with React, Node.js, and FFmpeg
- UI design influenced by professional broadcast software

---

**Live Demo**: http://72.61.198.188 (if VPS is running)

**Repository**: https://github.com/Terranoweb2/TerranoMix
