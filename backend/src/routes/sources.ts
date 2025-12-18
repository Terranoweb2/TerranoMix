import { Router } from 'express';

const router = Router();

// Get available video devices
router.get('/video-devices', async (_req, res) => {
  // In a real implementation, this would enumerate actual devices
  // using system APIs or FFmpeg
  res.json([
    {
      id: 'webcam-default',
      name: 'Default Webcam',
      type: 'webcam',
      available: true,
    },
    {
      id: 'screen-0',
      name: 'Primary Display',
      type: 'screen',
      available: true,
    },
  ]);
});

// Get available audio devices
router.get('/audio-devices', async (_req, res) => {
  res.json([
    {
      id: 'mic-default',
      name: 'Default Microphone',
      type: 'input',
      channels: 2,
      sampleRate: 48000,
      available: true,
    },
    {
      id: 'speaker-default',
      name: 'Default Speakers',
      type: 'output',
      channels: 2,
      sampleRate: 48000,
      available: true,
    },
  ]);
});

// Get NDI sources on network
router.get('/ndi', async (_req, res) => {
  // Simulated NDI discovery
  res.json([]);
});

// Discover NDI sources
router.post('/ndi/discover', async (_req, res) => {
  // In production, this would use NDI SDK to discover sources
  await new Promise((resolve) => setTimeout(resolve, 2000));

  res.json({
    sources: [],
    message: 'NDI discovery completed',
  });
});

// Supported source types
router.get('/types', (_req, res) => {
  res.json([
    {
      type: 'webcam',
      name: 'Webcam',
      description: 'USB or built-in camera',
      icon: 'camera',
    },
    {
      type: 'screen',
      name: 'Screen Capture',
      description: 'Capture desktop or window',
      icon: 'monitor',
    },
    {
      type: 'video',
      name: 'Video File',
      description: 'MP4, AVI, MOV, etc.',
      icon: 'file-video',
      supportedFormats: ['mp4', 'avi', 'mov', 'mkv', 'webm'],
    },
    {
      type: 'image',
      name: 'Image',
      description: 'PNG, JPG, SVG, etc.',
      icon: 'image',
      supportedFormats: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'],
    },
    {
      type: 'audio',
      name: 'Audio File',
      description: 'MP3, WAV, FLAC, etc.',
      icon: 'music',
      supportedFormats: ['mp3', 'wav', 'flac', 'ogg', 'aac'],
    },
    {
      type: 'color',
      name: 'Color Source',
      description: 'Solid color or gradient',
      icon: 'palette',
    },
    {
      type: 'browser',
      name: 'Browser Source',
      description: 'Web page or URL',
      icon: 'globe',
    },
    {
      type: 'ndi',
      name: 'NDI Source',
      description: 'Network Device Interface',
      icon: 'network',
    },
    {
      type: 'rtsp',
      name: 'RTSP Stream',
      description: 'IP camera or stream',
      icon: 'video',
    },
  ]);
});

// Validate media file
router.post('/validate', async (req, res) => {
  const { filePath, type } = req.body;

  // Simulated file validation
  // In production, use FFprobe to get actual media info
  await new Promise((resolve) => setTimeout(resolve, 500));

  res.json({
    valid: true,
    info: {
      duration: 120,
      width: 1920,
      height: 1080,
      frameRate: 30,
      codec: 'h264',
      audioCodec: 'aac',
      audioChannels: 2,
    },
  });
});

export { router as sourcesRouter };
