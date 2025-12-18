import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import path from 'path';
import fs from 'fs';

export interface StreamConfig {
  rtmpUrl: string;
  streamKey: string;
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  preset: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium';
  keyframeInterval: number;
}

export interface StreamStats {
  fps: number;
  bitrate: number;
  droppedFrames: number;
  totalFrames: number;
  time: string;
  speed: string;
}

export interface RecordConfig {
  outputPath: string;
  format: 'mp4' | 'mkv' | 'flv';
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  quality: 'low' | 'medium' | 'high' | 'lossless';
}

const DEFAULT_STREAM_CONFIG: Partial<StreamConfig> = {
  width: 1280,          // 720p - excellent compromis performance/qualité
  height: 720,
  fps: 30,
  videoBitrate: 2500,   // Réduit pour stabilité (était 4500)
  audioBitrate: 128,    // Optimisé (était 160)
  preset: 'ultrafast',  // Priorité performance temps réel (était 'veryfast')
  keyframeInterval: 2,
};

const DEFAULT_RECORD_CONFIG: Partial<RecordConfig> = {
  format: 'mp4',
  width: 1920,
  height: 1080,
  fps: 30,
  videoBitrate: 8000,
  audioBitrate: 320,
  quality: 'high',
};

export class FFmpegService extends EventEmitter {
  private streamProcess: ChildProcess | null = null;
  private recordProcess: ChildProcess | null = null;
  private isStreaming = false;
  private isRecording = false;
  private streamStats: StreamStats = {
    fps: 0,
    bitrate: 0,
    droppedFrames: 0,
    totalFrames: 0,
    time: '00:00:00',
    speed: '0x',
  };
  private ffmpegPath: string;

  constructor() {
    super();
    // FFmpeg path - detect based on platform
    const isWindows = process.platform === 'win32';
    const defaultPath = isWindows
      ? 'D:\\Projets Claude code\\TerranoMix\\ffmpeg\\ffmpeg-master-latest-win64-gpl\\bin\\ffmpeg.exe'
      : 'ffmpeg'; // Use system ffmpeg on Linux

    this.ffmpegPath = process.env.FFMPEG_PATH || defaultPath;
  }

  async checkFFmpegInstalled(): Promise<boolean> {
    return new Promise((resolve) => {
      const process = spawn(this.ffmpegPath, ['-version']);

      process.on('error', () => {
        resolve(false);
      });

      process.on('close', (code) => {
        resolve(code === 0);
      });
    });
  }

  async getFFmpegVersion(): Promise<string | null> {
    return new Promise((resolve) => {
      const process = spawn(this.ffmpegPath, ['-version']);
      let output = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.on('error', () => {
        resolve(null);
      });

      process.on('close', () => {
        const match = output.match(/ffmpeg version (\S+)/);
        resolve(match ? match[1] : null);
      });
    });
  }

  async startStreaming(inputPath: string, config: Partial<StreamConfig>): Promise<void> {
    if (this.isStreaming) {
      throw new Error('Streaming is already active');
    }

    const fullConfig = { ...DEFAULT_STREAM_CONFIG, ...config } as StreamConfig;

    if (!fullConfig.rtmpUrl || !fullConfig.streamKey) {
      throw new Error('RTMP URL and stream key are required');
    }

    const rtmpDestination = `${fullConfig.rtmpUrl}/${fullConfig.streamKey}`;

    // Check if using test source
    const isTestSource = inputPath === 'testsrc' || inputPath === 'testpattern';

    let args: string[];

    if (isTestSource) {
      // Generate test pattern with audio
      args = [
        // Test video source
        '-f', 'lavfi',
        '-i', `testsrc=size=${fullConfig.width}x${fullConfig.height}:rate=${fullConfig.fps}`,
        // Silent audio source
        '-f', 'lavfi',
        '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',

        // Video codec settings
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', fullConfig.preset,
        '-tune', 'zerolatency',       // Optimisation temps réel
        '-threads', '4',                // Limiter threads CPU
        // CBR pour stabilité
        '-b:v', `${fullConfig.videoBitrate}k`,
        '-minrate', `${fullConfig.videoBitrate}k`,
        '-maxrate', `${fullConfig.videoBitrate}k`,
        '-bufsize', `${fullConfig.videoBitrate * 2}k`,
        '-g', (fullConfig.fps * fullConfig.keyframeInterval).toString(),
        '-keyint_min', (fullConfig.fps * fullConfig.keyframeInterval).toString(),
        '-sc_threshold', '0',          // Désactive détection scène
        '-profile:v', 'main',          // Profil H.264 compatible
        '-level', '4.0',               // Niveau H.264

        // Audio codec settings
        '-c:a', 'aac',
        '-b:a', `${fullConfig.audioBitrate}k`,
        '-ar', '44100',
        '-ac', '2',

        // Shortest input determines length
        '-shortest',

        // Output format
        '-f', 'flv',
        '-flvflags', 'no_duration_filesize',

        // Progress reporting
        '-progress', 'pipe:1',
        '-stats_period', '1',

        rtmpDestination,
      ];
    } else {
      // Regular file input
      args = [
        // Input
        '-re',
        '-i', inputPath,

        // Video codec settings
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', fullConfig.preset,
        '-tune', 'zerolatency',       // Optimisation temps réel
        '-threads', '4',                // Limiter threads CPU
        // CBR pour stabilité
        '-b:v', `${fullConfig.videoBitrate}k`,
        '-minrate', `${fullConfig.videoBitrate}k`,
        '-maxrate', `${fullConfig.videoBitrate}k`,
        '-bufsize', `${fullConfig.videoBitrate * 2}k`,
        '-vf', `scale=${fullConfig.width}:${fullConfig.height}`,
        '-r', fullConfig.fps.toString(),
        '-g', (fullConfig.fps * fullConfig.keyframeInterval).toString(),
        '-keyint_min', (fullConfig.fps * fullConfig.keyframeInterval).toString(),
        '-sc_threshold', '0',          // Désactive détection scène
        '-profile:v', 'main',          // Profil H.264 compatible
        '-level', '4.0',               // Niveau H.264

        // Audio codec settings
        '-c:a', 'aac',
        '-b:a', `${fullConfig.audioBitrate}k`,
        '-ar', '44100',
        '-ac', '2',

        // Output format
        '-f', 'flv',
        '-flvflags', 'no_duration_filesize',

        // Progress reporting
        '-progress', 'pipe:1',
        '-stats_period', '1',

        rtmpDestination,
      ];
    }

    return new Promise((resolve, reject) => {
      this.streamProcess = spawn(this.ffmpegPath, args);
      this.isStreaming = true;

      this.streamProcess.stdout?.on('data', (data) => {
        this.parseProgress(data.toString());
      });

      this.streamProcess.stderr?.on('data', (data) => {
        const message = data.toString();
        this.emit('log', { type: 'stream', message });

        // Parse FFmpeg stderr for stats
        this.parseFFmpegOutput(message);
      });

      this.streamProcess.on('error', (error) => {
        this.isStreaming = false;
        this.emit('error', { type: 'stream', error: error.message });
        reject(error);
      });

      this.streamProcess.on('close', (code) => {
        this.isStreaming = false;
        if (code === 0) {
          this.emit('streamEnd', { success: true });
        } else {
          this.emit('streamEnd', { success: false, code });
        }
      });

      // Resolve after a short delay to confirm process started
      setTimeout(() => {
        if (this.isStreaming) {
          this.emit('streamStart', { config: fullConfig });
          resolve();
        }
      }, 1000);
    });
  }

  async startStreamingFromPipe(config: Partial<StreamConfig>): Promise<ChildProcess> {
    if (this.isStreaming) {
      throw new Error('Streaming is already active');
    }

    const fullConfig = { ...DEFAULT_STREAM_CONFIG, ...config } as StreamConfig;

    if (!fullConfig.rtmpUrl || !fullConfig.streamKey) {
      throw new Error('RTMP URL and stream key are required');
    }

    const rtmpDestination = `${fullConfig.rtmpUrl}/${fullConfig.streamKey}`;

    // Input is WebM from MediaRecorder (VP8/VP9 + Opus)
    const args = [
      // Input analysis options (must be before -i)
      '-analyzeduration', '10000000', // 10 seconds to analyze input
      '-probesize', '10000000', // 10MB probe size

      // Input from pipe (WebM format from MediaRecorder)
      '-f', 'webm',
      '-i', 'pipe:0',

      // Video codec settings - re-encode to H.264 for RTMP
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', fullConfig.preset,
      '-tune', 'zerolatency',
      '-b:v', `${fullConfig.videoBitrate}k`,
      '-maxrate', `${fullConfig.videoBitrate * 1.5}k`,
      '-bufsize', `${fullConfig.videoBitrate * 2}k`,
      '-g', (fullConfig.fps * fullConfig.keyframeInterval).toString(),
      '-r', fullConfig.fps.toString(),

      // Audio codec settings - re-encode to AAC for RTMP
      '-c:a', 'aac',
      '-b:a', `${fullConfig.audioBitrate}k`,
      '-ar', '44100',
      '-ac', '2',

      // Output format
      '-f', 'flv',
      '-flvflags', 'no_duration_filesize',

      rtmpDestination,
    ];

    console.log('Starting FFmpeg pipe streaming with args:', args.join(' '));

    this.streamProcess = spawn(this.ffmpegPath, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.isStreaming = true;

    this.streamProcess.stdout?.on('data', (data) => {
      this.parseProgress(data.toString());
    });

    this.streamProcess.stderr?.on('data', (data) => {
      const message = data.toString();
      console.log('[FFmpeg]', message);
      this.emit('log', { type: 'stream', message });
      this.parseFFmpegOutput(message);
    });

    this.streamProcess.on('error', (error) => {
      console.error('FFmpeg process error:', error);
      this.isStreaming = false;
      this.emit('error', { type: 'stream', error: error.message });
    });

    this.streamProcess.on('close', (code) => {
      console.log('FFmpeg process closed with code:', code);
      this.isStreaming = false;
      this.emit('streamEnd', { success: code === 0, code });
    });

    this.emit('streamStart', { config: fullConfig });
    return this.streamProcess;
  }

  stopStreaming(): void {
    if (this.streamProcess) {
      try {
        this.streamProcess.stdin?.end();
        this.streamProcess.kill('SIGTERM');
      } catch (e) {
        // Ignore errors when killing process
      }
      this.streamProcess = null;
    }
    this.isStreaming = false;
    this.emit('streamEnd', { success: true, code: 0 });
  }

  // Force reset streaming state (used when stream gets stuck)
  forceReset(): void {
    if (this.streamProcess) {
      try {
        this.streamProcess.stdin?.end();
        this.streamProcess.kill('SIGKILL');
      } catch (e) {
        // Ignore errors
      }
      this.streamProcess = null;
    }
    this.isStreaming = false;
    this.streamStats = {
      fps: 0,
      bitrate: 0,
      droppedFrames: 0,
      totalFrames: 0,
      time: '00:00:00',
      speed: '0x',
    };
    console.log('FFmpeg state forcefully reset');
  }

  async startRecording(inputPath: string, config: Partial<RecordConfig>): Promise<void> {
    if (this.isRecording) {
      throw new Error('Recording is already active');
    }

    const fullConfig = { ...DEFAULT_RECORD_CONFIG, ...config } as RecordConfig;

    if (!fullConfig.outputPath) {
      throw new Error('Output path is required');
    }

    // Ensure output directory exists
    const outputDir = path.dirname(fullConfig.outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Quality presets
    const qualitySettings = {
      low: { crf: 28, videoBitrate: 2000 },
      medium: { crf: 23, videoBitrate: 5000 },
      high: { crf: 18, videoBitrate: 10000 },
      lossless: { crf: 0, videoBitrate: 0 },
    };

    const quality = qualitySettings[fullConfig.quality];

    // Check if using test source
    const isTestSource = inputPath === 'testsrc' || inputPath === 'testpattern';

    let args: string[];

    if (isTestSource) {
      // Generate test pattern with audio for recording
      args = [
        // Test video source - finite duration using -t
        '-f', 'lavfi',
        '-i', `testsrc=size=${fullConfig.width}x${fullConfig.height}:rate=${fullConfig.fps}`,
        // Silent audio source
        '-f', 'lavfi',
        '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',

        // Video codec settings
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', 'medium',
        '-crf', quality.crf.toString(),

        // Audio codec settings
        '-c:a', 'aac',
        '-b:a', `${fullConfig.audioBitrate}k`,
        '-ar', '48000',

        // Progress reporting
        '-progress', 'pipe:1',
        '-stats_period', '1',

        // Overwrite output
        '-y',

        fullConfig.outputPath,
      ];
    } else {
      // Regular file input
      args = [
        '-i', inputPath,
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', quality.crf.toString(),
        '-vf', `scale=${fullConfig.width}:${fullConfig.height}`,
        '-r', fullConfig.fps.toString(),
        '-c:a', 'aac',
        '-b:a', `${fullConfig.audioBitrate}k`,
        '-ar', '48000',
        '-progress', 'pipe:1',
        '-y',
        fullConfig.outputPath,
      ];
    }

    return new Promise((resolve, reject) => {
      this.recordProcess = spawn(this.ffmpegPath, args);
      this.isRecording = true;

      this.recordProcess.stdout?.on('data', (data) => {
        this.parseProgress(data.toString());
      });

      this.recordProcess.stderr?.on('data', (data) => {
        this.emit('log', { type: 'record', message: data.toString() });
      });

      this.recordProcess.on('error', (error) => {
        this.isRecording = false;
        this.emit('error', { type: 'record', error: error.message });
        reject(error);
      });

      this.recordProcess.on('close', (code) => {
        this.isRecording = false;
        if (code === 0) {
          this.emit('recordEnd', {
            success: true,
            outputPath: fullConfig.outputPath
          });
        } else {
          this.emit('recordEnd', { success: false, code });
        }
      });

      setTimeout(() => {
        if (this.isRecording) {
          this.emit('recordStart', { config: fullConfig });
          resolve();
        }
      }, 500);
    });
  }

  stopRecording(): void {
    if (this.recordProcess && this.isRecording) {
      this.recordProcess.stdin?.write('q');
      setTimeout(() => {
        if (this.recordProcess) {
          this.recordProcess.kill('SIGTERM');
        }
      }, 2000);
    }
  }

  private parseProgress(data: string): void {
    const lines = data.split('\n');

    for (const line of lines) {
      const [key, value] = line.split('=');
      if (!key || !value) continue;

      switch (key.trim()) {
        case 'fps':
          this.streamStats.fps = parseFloat(value) || 0;
          break;
        case 'bitrate':
          this.streamStats.bitrate = parseFloat(value) || 0;
          break;
        case 'total_size':
          break;
        case 'out_time':
          this.streamStats.time = value.trim();
          break;
        case 'speed':
          this.streamStats.speed = value.trim();
          break;
        case 'frame':
          this.streamStats.totalFrames = parseInt(value) || 0;
          break;
        case 'drop_frames':
          this.streamStats.droppedFrames = parseInt(value) || 0;
          break;
      }
    }

    this.emit('stats', this.streamStats);
  }

  private parseFFmpegOutput(output: string): void {
    // Parse frame info from stderr
    const frameMatch = output.match(/frame=\s*(\d+)/);
    const fpsMatch = output.match(/fps=\s*([\d.]+)/);
    const bitrateMatch = output.match(/bitrate=\s*([\d.]+)kbits/);
    const timeMatch = output.match(/time=\s*([\d:.]+)/);
    const speedMatch = output.match(/speed=\s*([\d.]+)x/);
    const dropMatch = output.match(/drop=\s*(\d+)/);

    if (frameMatch) this.streamStats.totalFrames = parseInt(frameMatch[1]);
    if (fpsMatch) this.streamStats.fps = parseFloat(fpsMatch[1]);
    if (bitrateMatch) this.streamStats.bitrate = parseFloat(bitrateMatch[1]);
    if (timeMatch) this.streamStats.time = timeMatch[1];
    if (speedMatch) this.streamStats.speed = `${speedMatch[1]}x`;
    if (dropMatch) this.streamStats.droppedFrames = parseInt(dropMatch[1]);

    this.emit('stats', this.streamStats);
  }

  // Start streaming from JPEG frames (for canvas capture)
  async startStreamingFromFrames(config: Partial<StreamConfig>): Promise<ChildProcess> {
    if (this.isStreaming) {
      throw new Error('Streaming is already active');
    }

    const fullConfig = { ...DEFAULT_STREAM_CONFIG, ...config } as StreamConfig;

    if (!fullConfig.rtmpUrl || !fullConfig.streamKey) {
      throw new Error('RTMP URL and stream key are required');
    }

    const rtmpDestination = `${fullConfig.rtmpUrl}/${fullConfig.streamKey}`;

    // Input is sequence of JPEG frames piped via stdin
    // Optimized for low latency live streaming
    const args = [
      // Reduce input buffering for lower latency
      '-fflags', 'nobuffer',
      '-flags', 'low_delay',

      // Input from pipe - MJPEG format (sequence of JPEG images)
      '-f', 'mjpeg',
      '-framerate', fullConfig.fps.toString(),
      '-i', 'pipe:0',

      // Add silent audio since we don't have audio from frames
      '-f', 'lavfi',
      '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',

      // Video codec settings - encode to H.264 for RTMP
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'ultrafast', // Use ultrafast for live streaming
      '-tune', 'zerolatency',
      '-b:v', `${fullConfig.videoBitrate}k`,
      '-maxrate', `${fullConfig.videoBitrate * 1.2}k`, // Reduced maxrate
      '-bufsize', `${fullConfig.videoBitrate}k`, // Reduced buffer
      '-g', (fullConfig.fps * fullConfig.keyframeInterval).toString(),
      '-r', fullConfig.fps.toString(),
      '-s', `${fullConfig.width}x${fullConfig.height}`,

      // Audio codec settings
      '-c:a', 'aac',
      '-b:a', `${fullConfig.audioBitrate}k`,
      '-ar', '44100',
      '-ac', '2',

      // Use shortest to stop when video ends
      '-shortest',

      // Output format
      '-f', 'flv',
      '-flvflags', 'no_duration_filesize',

      rtmpDestination,
    ];

    console.log('Starting FFmpeg with frame input:', args.join(' '));

    this.streamProcess = spawn(this.ffmpegPath, args);
    this.isStreaming = true;

    // Handle stdin errors to prevent crash on write after close
    this.streamProcess.stdin?.on('error', (error) => {
      // Ignore EPIPE/EOF errors - these happen when FFmpeg closes
      if ((error as NodeJS.ErrnoException).code !== 'EPIPE' &&
          (error as NodeJS.ErrnoException).code !== 'EOF') {
        console.error('FFmpeg stdin error:', error);
      }
    });

    this.streamProcess.stdout?.on('data', (data) => {
      this.parseProgress(data.toString());
    });

    this.streamProcess.stderr?.on('data', (data) => {
      const message = data.toString();
      // Only log errors, not regular progress
      if (message.toLowerCase().includes('error') || message.toLowerCase().includes('failed')) {
        console.error('FFmpeg stderr:', message);
      }
      this.parseFFmpegOutput(message);
    });

    this.streamProcess.on('error', (error) => {
      console.error('FFmpeg process error:', error);
      this.isStreaming = false;
      this.emit('error', { type: 'stream', error: error.message });
    });

    this.streamProcess.on('close', (code) => {
      console.log('FFmpeg process closed with code:', code);
      this.isStreaming = false;
      this.emit('streamEnd', { success: code === 0, code });
    });

    this.emit('streamStart', { config: fullConfig, mode: 'frames' });
    return this.streamProcess;
  }

  // Write a JPEG frame to FFmpeg stdin
  writeFrame(frameData: Buffer): boolean {
    if (!this.isStreaming || !this.streamProcess?.stdin?.writable) {
      return false;
    }

    try {
      // Check if stdin is still writable before writing
      if (this.streamProcess.stdin.destroyed) {
        return false;
      }
      this.streamProcess.stdin.write(frameData, (err) => {
        if (err) {
          // Silently ignore write errors (stream might have closed)
        }
      });
      return true;
    } catch (error) {
      // Ignore write errors when stream is closing
      return false;
    }
  }

  getStats(): StreamStats {
    return { ...this.streamStats };
  }

  getIsStreaming(): boolean {
    return this.isStreaming;
  }

  getIsRecording(): boolean {
    return this.isRecording;
  }
}

// Singleton instance
export const ffmpegService = new FFmpegService();
