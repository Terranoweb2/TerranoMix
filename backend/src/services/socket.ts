import { Server as SocketServer, Socket } from 'socket.io';
import { ChildProcess } from 'child_process';
import { ffmpegService } from './ffmpeg.js';

interface StreamingState {
  isStreaming: boolean;
  destinations: string[];
  startTime?: Date;
}

interface RecordingState {
  isRecording: boolean;
  filePath?: string;
  startTime?: Date;
}

interface PipeStreamState {
  ffmpegProcess: ChildProcess | null;
  isActive: boolean;
  chunkCount: number;
  frameStats?: {
    received: number;
    written: number;
    dropped: number;
    lastFrameTime: number;
  };
}

const state = {
  streaming: {
    isStreaming: false,
    destinations: [],
  } as StreamingState,
  recording: {
    isRecording: false,
  } as RecordingState,
  connectedClients: new Set<string>(),
  pipeStream: {
    ffmpegProcess: null,
    isActive: false,
    chunkCount: 0,
    frameStats: {
      received: 0,
      written: 0,
      dropped: 0,
      lastFrameTime: 0,
    },
  } as PipeStreamState,
};

export function setupSocketHandlers(io: SocketServer) {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);
    state.connectedClients.add(socket.id);

    // Send current state to new client
    socket.emit('state:sync', {
      streaming: state.streaming,
      recording: state.recording,
      connectedClients: state.connectedClients.size,
    });

    // Broadcast updated client count
    io.emit('clients:count', state.connectedClients.size);

    // Streaming events
    socket.on('streaming:start', (data) => {
      console.log('Streaming started:', data);
      state.streaming = {
        isStreaming: true,
        destinations: data.destinations || [],
        startTime: new Date(),
      };
      io.emit('streaming:status', state.streaming);
    });

    socket.on('streaming:stop', () => {
      console.log('Streaming stopped');
      state.streaming = {
        isStreaming: false,
        destinations: [],
      };
      io.emit('streaming:status', state.streaming);
    });

    // Handle streaming:started event from frontend
    socket.on('streaming:started', (data) => {
      console.log('Frontend streaming started:', data);
      state.streaming = {
        isStreaming: true,
        destinations: data.destinations || [],
        startTime: new Date(),
      };
      io.emit('streaming:status', state.streaming);
    });

    // Handle streaming:stopped event from frontend
    socket.on('streaming:stopped', () => {
      console.log('Frontend streaming stopped');
      // Stop pipe streaming if active
      if (state.pipeStream.isActive && state.pipeStream.ffmpegProcess) {
        try {
          state.pipeStream.ffmpegProcess.stdin?.end();
          ffmpegService.stopStreaming();
        } catch (error) {
          console.error('Error stopping pipe stream:', error);
        }
        state.pipeStream.isActive = false;
        state.pipeStream.ffmpegProcess = null;
        state.pipeStream.chunkCount = 0;
      }
      state.streaming = {
        isStreaming: false,
        destinations: [],
      };
      io.emit('streaming:status', state.streaming);
    });

    // Handle video chunks from frontend (WebM data)
    socket.on('streaming:chunk', async (data: { data: string; timestamp: number; size: number }) => {
      if (!state.streaming.isStreaming) {
        console.log('Ignoring chunk - streaming not active');
        return;
      }

      if (!state.pipeStream.isActive) {
        console.log('Ignoring chunk - pipe stream not active');
        return;
      }

      try {
        // Decode base64 data
        const buffer = Buffer.from(data.data, 'base64');
        state.pipeStream.chunkCount++;

        // Log first chunk and then occasionally
        if (state.pipeStream.chunkCount === 1) {
          console.log(`First chunk received! Size: ${buffer.length} bytes`);
        } else if (state.pipeStream.chunkCount % 10 === 0) {
          console.log(`Received chunk #${state.pipeStream.chunkCount}, size: ${buffer.length} bytes`);
        }

        // If we have an active FFmpeg process, write to it
        if (state.pipeStream.ffmpegProcess && state.pipeStream.ffmpegProcess.stdin) {
          const written = state.pipeStream.ffmpegProcess.stdin.write(buffer);
          if (!written && state.pipeStream.chunkCount <= 3) {
            console.log('FFmpeg stdin buffer full, waiting for drain');
          }
        } else {
          console.error('Cannot write chunk: FFmpeg process or stdin not available');
        }
      } catch (error) {
        console.error('Error processing streaming chunk:', error);
      }
    });

    // Handle JPEG frames from frontend (canvas capture)
    socket.on('streaming:frame', (data: { data: string; timestamp: number; frameNumber: number; width: number; height: number }) => {
      if (!state.streaming.isStreaming) {
        return;
      }

      if (!state.pipeStream.isActive) {
        return;
      }

      const now = Date.now();
      if (state.pipeStream.frameStats) {
        state.pipeStream.frameStats.received++;
      }

      try {
        // Decode base64 JPEG data
        const buffer = Buffer.from(data.data, 'base64');
        state.pipeStream.chunkCount++;

        // Log first frame and occasionally
        if (state.pipeStream.chunkCount === 1) {
          console.log(`First frame received! Size: ${buffer.length} bytes, ${data.width}x${data.height}`);
        } else if (state.pipeStream.chunkCount % 300 === 0 && state.pipeStream.frameStats) {
          const fps = state.pipeStream.frameStats.received / ((now - state.pipeStream.frameStats.lastFrameTime) / 1000 || 1);
          console.log(`Frame stats: received=${state.pipeStream.frameStats.received}, written=${state.pipeStream.frameStats.written}, dropped=${state.pipeStream.frameStats.dropped}, ~${fps.toFixed(1)} fps`);
          state.pipeStream.frameStats.lastFrameTime = now;
          state.pipeStream.frameStats.received = 0;
        }

        // Write frame to FFmpeg
        const written = ffmpegService.writeFrame(buffer);
        if (state.pipeStream.frameStats) {
          if (written) {
            state.pipeStream.frameStats.written++;
          } else {
            state.pipeStream.frameStats.dropped++;
          }
        }
      } catch (error) {
        if (state.pipeStream.frameStats) {
          state.pipeStream.frameStats.dropped++;
        }
        console.error('Error processing frame:', error);
      }
    });

    // Recording events
    socket.on('recording:start', (data) => {
      console.log('Recording started:', data);
      state.recording = {
        isRecording: true,
        filePath: data.filePath,
        startTime: new Date(),
      };
      io.emit('recording:status', state.recording);
    });

    socket.on('recording:stop', () => {
      console.log('Recording stopped');
      state.recording = {
        isRecording: false,
      };
      io.emit('recording:status', state.recording);
    });

    // Scene events
    socket.on('scene:switch', (data) => {
      console.log('Scene switched:', data);
      socket.broadcast.emit('scene:switched', data);
    });

    socket.on('scene:preview', (data) => {
      console.log('Preview scene:', data);
      socket.broadcast.emit('scene:previewed', data);
    });

    // Transition events
    socket.on('transition:execute', (data) => {
      console.log('Transition executed:', data);
      io.emit('transition:executed', data);
    });

    // Source events
    socket.on('source:update', (data) => {
      console.log('Source updated:', data);
      socket.broadcast.emit('source:updated', data);
    });

    socket.on('source:add', (data) => {
      console.log('Source added:', data);
      socket.broadcast.emit('source:added', data);
    });

    socket.on('source:remove', (data) => {
      console.log('Source removed:', data);
      socket.broadcast.emit('source:removed', data);
    });

    // Audio events
    socket.on('audio:update', (data) => {
      socket.broadcast.emit('audio:updated', data);
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
      state.connectedClients.delete(socket.id);
      io.emit('clients:count', state.connectedClients.size);
    });
  });

  // Listen to FFmpeg events
  ffmpegService.on('stats', (stats) => {
    io.emit('streaming:stats', stats);
  });

  ffmpegService.on('streamEnd', (data) => {
    console.log('FFmpeg stream ended:', data);
    // Reset all streaming state when FFmpeg process ends
    state.pipeStream.isActive = false;
    state.pipeStream.ffmpegProcess = null;
    state.pipeStream.chunkCount = 0;
    state.streaming = {
      isStreaming: false,
      destinations: [],
    };
    io.emit('streaming:ended', data);
  });

  ffmpegService.on('error', (error) => {
    console.error('FFmpeg error:', error);
    io.emit('streaming:error', error);
  });
}

// Export function to start pipe streaming (called from API routes)
export async function startPipeStreaming(config: {
  rtmpUrl: string;
  streamKey: string;
  width?: number;
  height?: number;
  fps?: number;
  videoBitrate?: number;
  audioBitrate?: number;
}): Promise<boolean> {
  try {
    console.log('Starting pipe streaming with config:', config);
    const process = await ffmpegService.startStreamingFromPipe(config);
    state.pipeStream.ffmpegProcess = process;
    state.pipeStream.isActive = true;
    state.pipeStream.chunkCount = 0;

    // Set streaming state so chunk handler accepts data
    state.streaming = {
      isStreaming: true,
      destinations: [config.rtmpUrl],
      startTime: new Date(),
    };

    console.log('Pipe streaming started successfully');
    return true;
  } catch (error) {
    console.error('Failed to start pipe streaming:', error);
    return false;
  }
}

// Export function to start frame streaming (JPEG frames from canvas)
export async function startFrameStreaming(config: {
  rtmpUrl: string;
  streamKey: string;
  width?: number;
  height?: number;
  fps?: number;
  videoBitrate?: number;
  audioBitrate?: number;
}): Promise<boolean> {
  try {
    console.log('Starting frame streaming with config:', config);
    const process = await ffmpegService.startStreamingFromFrames(config);
    state.pipeStream.ffmpegProcess = process;
    state.pipeStream.isActive = true;
    state.pipeStream.chunkCount = 0;
    state.pipeStream.frameStats = {
      received: 0,
      written: 0,
      dropped: 0,
      lastFrameTime: Date.now(),
    };

    // Set streaming state so frame handler accepts data
    state.streaming = {
      isStreaming: true,
      destinations: [config.rtmpUrl],
      startTime: new Date(),
    };

    console.log('Frame streaming started successfully');
    return true;
  } catch (error) {
    console.error('Failed to start frame streaming:', error);
    return false;
  }
}

// Stop frame streaming
export function stopFrameStreaming(): void {
  if (state.pipeStream.ffmpegProcess) {
    console.log('Stopping frame streaming...');
    state.pipeStream.ffmpegProcess.kill('SIGTERM');
    state.pipeStream.ffmpegProcess = null;
  }
  state.pipeStream.isActive = false;
  state.pipeStream.chunkCount = 0;
  state.pipeStream.frameStats = undefined;
  state.streaming.isStreaming = false;
  state.streaming.destinations = [];
}

// Stop pipe streaming
export function stopPipeStreaming(): void {
  if (state.pipeStream.ffmpegProcess) {
    console.log('Stopping pipe streaming...');
    state.pipeStream.ffmpegProcess.kill('SIGTERM');
    state.pipeStream.ffmpegProcess = null;
  }
  state.pipeStream.isActive = false;
  state.pipeStream.chunkCount = 0;
  state.streaming.isStreaming = false;
  state.streaming.destinations = [];
}

export function getStreamingState() {
  return state.streaming;
}

export function getRecordingState() {
  return state.recording;
}
