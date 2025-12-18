// RTMP Event Handlers for NGINX-RTMP notifications
import { Router, Request, Response } from 'express';

const router = Router();

// Store active streams
const activeStreams = new Map<string, {
  name: string;
  app: string;
  clientId: string;
  startTime: Date;
  viewers: number;
}>();

// On publish - called when a stream starts
router.post('/on-publish', (req: Request, res: Response) => {
  const { app, name, addr, clientid } = req.body;

  console.log(`[RTMP] Stream started: ${app}/${name} from ${addr}`);

  activeStreams.set(name, {
    name,
    app,
    clientId: clientid,
    startTime: new Date(),
    viewers: 0,
  });

  // Allow the stream
  res.status(200).send('OK');
});

// On publish done - called when a stream ends
router.post('/on-publish-done', (req: Request, res: Response) => {
  const { app, name, addr } = req.body;

  console.log(`[RTMP] Stream ended: ${app}/${name} from ${addr}`);

  activeStreams.delete(name);

  res.status(200).send('OK');
});

// On play - called when a viewer connects
router.post('/on-play', (req: Request, res: Response) => {
  const { app, name, addr } = req.body;

  console.log(`[RTMP] Viewer connected: ${app}/${name} from ${addr}`);

  const stream = activeStreams.get(name);
  if (stream) {
    stream.viewers++;
  }

  res.status(200).send('OK');
});

// On play done - called when a viewer disconnects
router.post('/on-play-done', (req: Request, res: Response) => {
  const { app, name, addr } = req.body;

  console.log(`[RTMP] Viewer disconnected: ${app}/${name} from ${addr}`);

  const stream = activeStreams.get(name);
  if (stream && stream.viewers > 0) {
    stream.viewers--;
  }

  res.status(200).send('OK');
});

// Get active streams
router.get('/streams', (_req: Request, res: Response) => {
  const streams = Array.from(activeStreams.values()).map(stream => ({
    ...stream,
    duration: Math.floor((Date.now() - stream.startTime.getTime()) / 1000),
  }));

  res.json({
    count: streams.length,
    streams,
  });
});

// Get specific stream info
router.get('/streams/:name', (req: Request, res: Response) => {
  const { name } = req.params;
  const stream = activeStreams.get(name);

  if (!stream) {
    res.status(404).json({ error: 'Stream not found' });
    return;
  }

  res.json({
    ...stream,
    duration: Math.floor((Date.now() - stream.startTime.getTime()) / 1000),
    hlsUrl: `/hls/${name}.m3u8`,
    dashUrl: `/dash/${name}.mpd`,
    rtmpUrl: `rtmp://localhost/live/${name}`,
  });
});

export default router;
