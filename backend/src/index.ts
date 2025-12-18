import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { setupSocketHandlers } from './services/socket.js';
import { streamingRouter } from './routes/streaming.js';
import { recordingRouter } from './routes/recording.js';
import { sourcesRouter } from './routes/sources.js';
import rtmpRouter from './routes/rtmp.js';

const app = express();
const httpServer = createServer(app);

// CORS configuration for production
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',')
  : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost'];

const io = new SocketServer(httpServer, {
  cors: {
    origin: corsOrigins,
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: corsOrigins,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // For NGINX-RTMP callbacks

// Routes
app.use('/api/streaming', streamingRouter);
app.use('/api/recording', recordingRouter);
app.use('/api/sources', sourcesRouter);
app.use('/api/rtmp', rtmpRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '0.1.0',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '0.1.0',
  });
});

// Socket.io handlers
setupSocketHandlers(io);

// Start server
httpServer.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   ████████╗███████╗██████╗ ██████╗  █████╗ ███╗   ██╗  ║
║   ╚══██╔══╝██╔════╝██╔══██╗██╔══██╗██╔══██╗████╗  ██║  ║
║      ██║   █████╗  ██████╔╝██████╔╝███████║██╔██╗ ██║  ║
║      ██║   ██╔══╝  ██╔══██╗██╔══██╗██╔══██║██║╚██╗██║  ║
║      ██║   ███████╗██║  ██║██║  ██║██║  ██║██║ ╚████║  ║
║      ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝  ║
║                      TerranoMix                        ║
║                                                        ║
╠════════════════════════════════════════════════════════╣
║  Server running on http://localhost:${PORT}              ║
║  WebSocket ready for connections                       ║
╚════════════════════════════════════════════════════════╝
  `);
});

export { app, io };
