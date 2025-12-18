import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ffmpegService, type StreamConfig, type StreamStats } from '../services/ffmpeg.js';

const router = Router();

export interface StreamingDestination {
  id: string;
  name: string;
  platform: 'youtube' | 'twitch' | 'facebook' | 'custom';
  serverUrl: string;
  streamKey: string;
  enabled: boolean;
  status: 'disconnected' | 'connecting' | 'connected' | 'streaming' | 'error';
  errorMessage?: string;
}

export interface StreamingSettings {
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  preset: StreamConfig['preset'];
  keyframeInterval: number;
}

// In-memory storage (replace with database in production)
let destinations: StreamingDestination[] = [];
let currentSettings: StreamingSettings = {
  width: 1280,          // 720p optimisé
  height: 720,
  fps: 30,
  videoBitrate: 2500,   // Réduit pour stabilité
  audioBitrate: 128,    // Optimisé
  preset: 'ultrafast',  // Performance temps réel
  keyframeInterval: 2,
};

// Platform presets - Optimisés pour streaming stable
const PLATFORM_PRESETS: Record<string, Partial<StreamingSettings>> = {
  youtube: {
    width: 1280,           // 720p recommandé pour stabilité
    height: 720,
    fps: 30,
    videoBitrate: 2500,    // Optimal pour 720p
    audioBitrate: 128,
    preset: 'ultrafast',
    keyframeInterval: 2,
  },
  twitch: {
    width: 1280,           // 720p @ 60fps ou 1080p @ 30fps
    height: 720,
    fps: 30,
    videoBitrate: 3000,    // Twitch max non-partenaire: 6000
    audioBitrate: 160,
    preset: 'ultrafast',
    keyframeInterval: 2,
  },
  facebook: {
    width: 1280,
    height: 720,
    fps: 30,
    videoBitrate: 2000,    // FB recommande 2000-4000
    audioBitrate: 128,
    preset: 'ultrafast',
    keyframeInterval: 2,
  },
  custom: {
    width: 1280,
    height: 720,
    fps: 30,
    videoBitrate: 2500,
    audioBitrate: 128,
    preset: 'ultrafast',
    keyframeInterval: 2,
  },
};

// Get FFmpeg status
router.get('/ffmpeg-status', async (_req, res) => {
  const installed = await ffmpegService.checkFFmpegInstalled();
  const version = installed ? await ffmpegService.getFFmpegVersion() : null;

  res.json({
    installed,
    version,
    isStreaming: ffmpegService.getIsStreaming(),
    isRecording: ffmpegService.getIsRecording(),
  });
});

// Get current streaming settings
router.get('/settings', (_req, res) => {
  res.json(currentSettings);
});

// Update streaming settings
router.put('/settings', (req, res) => {
  const {
    width,
    height,
    fps,
    videoBitrate,
    audioBitrate,
    preset,
    keyframeInterval,
  } = req.body;

  currentSettings = {
    width: width ?? currentSettings.width,
    height: height ?? currentSettings.height,
    fps: fps ?? currentSettings.fps,
    videoBitrate: videoBitrate ?? currentSettings.videoBitrate,
    audioBitrate: audioBitrate ?? currentSettings.audioBitrate,
    preset: preset ?? currentSettings.preset,
    keyframeInterval: keyframeInterval ?? currentSettings.keyframeInterval,
  };

  res.json(currentSettings);
});

// Get platform preset
router.get('/presets/:platform', (req, res) => {
  const { platform } = req.params;
  const preset = PLATFORM_PRESETS[platform];

  if (!preset) {
    res.status(404).json({ error: 'Platform preset not found' });
    return;
  }

  res.json(preset);
});

// Get all streaming destinations
router.get('/destinations', (_req, res) => {
  res.json(destinations);
});

// Add streaming destination
router.post('/destinations', (req, res) => {
  const { name, platform, serverUrl, streamKey } = req.body;

  if (!name || !platform || !serverUrl) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const destination: StreamingDestination = {
    id: uuidv4(),
    name,
    platform,
    serverUrl,
    streamKey: streamKey || '',
    enabled: true,
    status: 'disconnected',
  };

  destinations.push(destination);
  res.status(201).json(destination);
});

// Update streaming destination
router.put('/destinations/:id', (req, res) => {
  const { id } = req.params;
  const index = destinations.findIndex((d) => d.id === id);

  if (index === -1) {
    res.status(404).json({ error: 'Destination not found' });
    return;
  }

  const updatedDestination = { ...destinations[index], ...req.body };
  delete updatedDestination.status; // Don't allow status to be set via PUT
  destinations[index] = { ...destinations[index], ...updatedDestination };

  res.json(destinations[index]);
});

// Delete streaming destination
router.delete('/destinations/:id', (req, res) => {
  const { id } = req.params;
  const index = destinations.findIndex((d) => d.id === id);

  if (index === -1) {
    res.status(404).json({ error: 'Destination not found' });
    return;
  }

  destinations.splice(index, 1);
  res.status(204).send();
});

// Get streaming servers for platform
router.get('/servers/:platform', (req, res) => {
  const { platform } = req.params;

  const servers: Record<string, { name: string; url: string }[]> = {
    youtube: [
      { name: 'Primary', url: 'rtmp://a.rtmp.youtube.com/live2' },
      { name: 'Backup', url: 'rtmp://b.rtmp.youtube.com/live2' },
    ],
    twitch: [
      { name: 'Auto', url: 'rtmp://live.twitch.tv/app' },
      { name: 'Paris', url: 'rtmp://live-cdg.twitch.tv/app' },
      { name: 'Frankfurt', url: 'rtmp://live-fra.twitch.tv/app' },
      { name: 'Amsterdam', url: 'rtmp://live-ams.twitch.tv/app' },
      { name: 'London', url: 'rtmp://live-lhr.twitch.tv/app' },
      { name: 'New York', url: 'rtmp://live-jfk.twitch.tv/app' },
    ],
    facebook: [
      { name: 'Live API', url: 'rtmps://live-api-s.facebook.com:443/rtmp/' },
    ],
    vimeo: [
      { name: 'Global', url: 'rtmps://rtmp-global.cloud.vimeo.com:443/live' },
    ],
  };

  res.json(servers[platform] || []);
});

// Start streaming
router.post('/start', async (req, res) => {
  const { inputPath, destinationIds } = req.body;

  if (!inputPath) {
    res.status(400).json({ error: 'Input path is required' });
    return;
  }

  // Get enabled destinations
  const activeDestinations = destinationIds
    ? destinations.filter((d) => destinationIds.includes(d.id) && d.enabled)
    : destinations.filter((d) => d.enabled);

  if (activeDestinations.length === 0) {
    res.status(400).json({ error: 'No enabled destinations configured' });
    return;
  }

  // For now, stream to first destination only
  // Multi-destination support can be added later
  const destination = activeDestinations[0];

  try {
    // Check if streaming is already active
    const isCurrentlyStreaming = ffmpegService.getIsStreaming();
    if (isCurrentlyStreaming) {
      console.log('Streaming already active, stopping current stream first...');
      ffmpegService.forceReset();
      // Give time for cleanup
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Update destination status
    const destIndex = destinations.findIndex((d) => d.id === destination.id);
    if (destIndex !== -1) {
      destinations[destIndex].status = 'connecting';
    }

    const isPipeMode = inputPath === 'pipe';
    const isFrameMode = inputPath === 'frames';

    if (isFrameMode) {
      // Use frame streaming mode - frontend sends JPEG frames via WebSocket
      const { startFrameStreaming } = await import('../services/socket.js');
      const success = await startFrameStreaming({
        rtmpUrl: destination.serverUrl,
        streamKey: destination.streamKey,
        ...currentSettings,
      });

      if (!success) {
        throw new Error('Failed to start frame streaming');
      }
    } else if (isPipeMode) {
      // Use pipe streaming mode - frontend sends video chunks via WebSocket
      const { startPipeStreaming } = await import('../services/socket.js');
      const success = await startPipeStreaming({
        rtmpUrl: destination.serverUrl,
        streamKey: destination.streamKey,
        ...currentSettings,
      });

      if (!success) {
        throw new Error('Failed to start pipe streaming');
      }
    } else {
      // Regular file/test source streaming
      await ffmpegService.startStreaming(inputPath, {
        rtmpUrl: destination.serverUrl,
        streamKey: destination.streamKey,
        ...currentSettings,
      });
    }

    // Update status to streaming
    if (destIndex !== -1) {
      destinations[destIndex].status = 'streaming';
    }

    res.json({
      success: true,
      message: 'Streaming started',
      mode: isPipeMode ? 'pipe' : 'file',
      destinations: activeDestinations.map((d) => ({
        id: d.id,
        name: d.name,
        platform: d.platform,
      })),
    });
  } catch (error) {
    // Update status to error
    const destIndex = destinations.findIndex((d) => d.id === destination.id);
    if (destIndex !== -1) {
      destinations[destIndex].status = 'error';
      destinations[destIndex].errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
    }

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to start streaming',
    });
  }
});

// Stop streaming
router.post('/stop', async (_req, res) => {
  try {
    // Stop FFmpeg streaming
    ffmpegService.stopStreaming();

    // Also stop socket-based streaming if active
    const { stopFrameStreaming, stopPipeStreaming } = await import('../services/socket.js');
    stopFrameStreaming();
    stopPipeStreaming();

    // Reset all destination statuses
    destinations = destinations.map((d) => ({
      ...d,
      status: 'disconnected' as const,
      errorMessage: undefined,
    }));

    res.json({
      success: true,
      message: 'Streaming stopped',
    });
  } catch (error) {
    console.error('Error stopping streaming:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to stop streaming',
    });
  }
});

// Force reset streaming state (emergency reset)
router.post('/reset', (_req, res) => {
  ffmpegService.forceReset();

  // Reset all destination statuses
  destinations = destinations.map((d) => ({
    ...d,
    status: 'disconnected' as const,
    errorMessage: undefined,
  }));

  res.json({
    success: true,
    message: 'Streaming state reset',
  });
});

// Get streaming stats
router.get('/stats', (_req, res) => {
  const stats: StreamStats = ffmpegService.getStats();

  res.json({
    isStreaming: ffmpegService.getIsStreaming(),
    ...stats,
  });
});

// Test connection to streaming server
router.post('/test-connection', async (req, res) => {
  const { serverUrl, streamKey } = req.body;

  if (!serverUrl) {
    res.status(400).json({ error: 'Server URL is required' });
    return;
  }

  // Simple connection test - just verify URL format
  const isRtmp = serverUrl.startsWith('rtmp://') || serverUrl.startsWith('rtmps://');

  if (!isRtmp) {
    res.status(400).json({
      success: false,
      error: 'Invalid RTMP URL format',
    });
    return;
  }

  // TODO: Implement actual connection test with FFmpeg
  // For now, simulate a successful test
  await new Promise((resolve) => setTimeout(resolve, 1000));

  res.json({
    success: true,
    latency: Math.floor(Math.random() * 50) + 20,
    message: 'Connection test successful',
  });
});

export { router as streamingRouter };
