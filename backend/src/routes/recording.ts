import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { ffmpegService } from '../services/ffmpeg.js';

const router = Router();

interface RecordingConfig {
  id: string;
  format: string;
  quality: string;
  outputPath: string;
  filenamePattern: string;
}

interface RecordingSession {
  id: string;
  configId: string;
  startTime: Date;
  duration: number;
  fileSize: number;
  filePath: string;
  status: 'recording' | 'paused' | 'stopped' | 'error';
}

// In-memory storage
let config: RecordingConfig = {
  id: 'default',
  format: 'mp4',
  quality: 'high',
  outputPath: path.join(os.homedir(), 'Videos', 'TerranoMix'),
  filenamePattern: 'recording_%Y-%m-%d_%H-%M-%S',
};

let currentSession: RecordingSession | null = null;
const recordings: RecordingSession[] = [];

// Get recording configuration
router.get('/config', (_req, res) => {
  res.json(config);
});

// Update recording configuration
router.put('/config', (req, res) => {
  config = { ...config, ...req.body };
  res.json(config);
});

// Start recording
router.post('/start', async (req, res) => {
  if (currentSession && currentSession.status === 'recording') {
    res.status(400).json({ error: 'Recording already in progress' });
    return;
  }

  const now = new Date();
  const filename = config.filenamePattern
    .replace('%Y', now.getFullYear().toString())
    .replace('%m', (now.getMonth() + 1).toString().padStart(2, '0'))
    .replace('%d', now.getDate().toString().padStart(2, '0'))
    .replace('%H', now.getHours().toString().padStart(2, '0'))
    .replace('%M', now.getMinutes().toString().padStart(2, '0'))
    .replace('%S', now.getSeconds().toString().padStart(2, '0'));

  const outputPath = path.join(config.outputPath, `${filename}.${config.format}`);

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  currentSession = {
    id: uuidv4(),
    configId: config.id,
    startTime: now,
    duration: 0,
    fileSize: 0,
    filePath: outputPath,
    status: 'recording',
  };

  try {
    // Start FFmpeg recording with test source
    await ffmpegService.startRecording('testsrc', {
      outputPath: outputPath,
      format: config.format as 'mp4' | 'mkv' | 'flv',
      quality: config.quality as 'low' | 'medium' | 'high' | 'lossless',
    });

    res.json(currentSession);
  } catch (error) {
    currentSession = null;
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to start recording',
    });
  }
});

// Stop recording
router.post('/stop', (_req, res) => {
  if (!currentSession) {
    res.status(400).json({ error: 'No recording in progress' });
    return;
  }

  // Stop FFmpeg recording
  ffmpegService.stopRecording();

  currentSession.status = 'stopped';
  currentSession.duration = Math.floor(
    (Date.now() - currentSession.startTime.getTime()) / 1000
  );

  // Try to get actual file size
  try {
    const stats = fs.statSync(currentSession.filePath);
    currentSession.fileSize = stats.size;
  } catch {
    // File might not exist yet, estimate size
    currentSession.fileSize = currentSession.duration * 5000000;
  }

  recordings.push(currentSession);
  const stoppedSession = currentSession;
  currentSession = null;

  res.json(stoppedSession);
});

// Pause recording
router.post('/pause', (_req, res) => {
  if (!currentSession || currentSession.status !== 'recording') {
    res.status(400).json({ error: 'No active recording to pause' });
    return;
  }

  currentSession.status = 'paused';
  res.json(currentSession);
});

// Resume recording
router.post('/resume', (_req, res) => {
  if (!currentSession || currentSession.status !== 'paused') {
    res.status(400).json({ error: 'No paused recording to resume' });
    return;
  }

  currentSession.status = 'recording';
  res.json(currentSession);
});

// Get current recording status
router.get('/status', (_req, res) => {
  if (!currentSession) {
    res.json({ isRecording: false });
    return;
  }

  const duration = Math.floor(
    (Date.now() - currentSession.startTime.getTime()) / 1000
  );

  res.json({
    isRecording: currentSession.status === 'recording',
    isPaused: currentSession.status === 'paused',
    session: {
      ...currentSession,
      duration,
      fileSize: duration * 5000000,
    },
  });
});

// Get recording history
router.get('/history', (_req, res) => {
  res.json(recordings);
});

// Get available formats
router.get('/formats', (_req, res) => {
  res.json([
    { id: 'mp4', name: 'MP4 (H.264)', extension: 'mp4', recommended: true },
    { id: 'mkv', name: 'Matroska (MKV)', extension: 'mkv', recommended: false },
    { id: 'webm', name: 'WebM (VP9)', extension: 'webm', recommended: false },
    { id: 'mov', name: 'QuickTime (MOV)', extension: 'mov', recommended: false },
    { id: 'flv', name: 'Flash Video (FLV)', extension: 'flv', recommended: false },
  ]);
});

// Get quality presets
router.get('/quality-presets', (_req, res) => {
  res.json([
    { id: 'low', name: 'Low (720p)', bitrate: 2500, resolution: '1280x720' },
    { id: 'medium', name: 'Medium (1080p)', bitrate: 5000, resolution: '1920x1080' },
    { id: 'high', name: 'High (1080p)', bitrate: 8000, resolution: '1920x1080' },
    { id: 'ultra', name: 'Ultra (4K)', bitrate: 20000, resolution: '3840x2160' },
    { id: 'lossless', name: 'Lossless', bitrate: 0, resolution: 'Source' },
  ]);
});

export { router as recordingRouter };
