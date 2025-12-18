// Real Streaming Service
// Captures MediaStream and sends to backend for RTMP streaming

import { socketService } from './socket';
import { streamingApi } from './api';

export interface StreamingStats {
  isStreaming: boolean;
  duration: number;
  bitrate: number;
  fps: number;
  droppedFrames: number;
  bytesTransferred: number;
}

export interface StreamingConfig {
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
}

class RealStreamingService {
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private isStreaming = false;
  private startTime: number = 0;
  private bytesTransferred: number = 0;
  private statsInterval: number | null = null;
  private onStatsCallback: ((stats: StreamingStats) => void) | null = null;

  private config: StreamingConfig = {
    width: 1920,
    height: 1080,
    fps: 30,
    videoBitrate: 4500000, // 4.5 Mbps
    audioBitrate: 160000, // 160 kbps
  };

  // Start streaming with a MediaStream
  async startStreaming(
    stream: MediaStream,
    destinations: string[],
    config?: Partial<StreamingConfig>
  ): Promise<boolean> {
    console.log('[RealStreamingService] startStreaming called', { destinations, config });

    if (this.isStreaming) {
      console.warn('[RealStreamingService] Already streaming');
      return false;
    }

    if (config) {
      this.config = { ...this.config, ...config };
    }

    this.mediaStream = stream;
    console.log('[RealStreamingService] MediaStream tracks:', stream.getTracks().map(t => ({ kind: t.kind, enabled: t.enabled, readyState: t.readyState })));

    try {
      // Check FFmpeg status first
      console.log('[RealStreamingService] Checking FFmpeg status...');
      const ffmpegStatus = await streamingApi.getFFmpegStatus();
      console.log('[RealStreamingService] FFmpeg status:', ffmpegStatus);
      if (!ffmpegStatus.installed) {
        console.error('[RealStreamingService] FFmpeg not installed');
        return false;
      }

      // Determine best codec
      const mimeType = this.getBestMimeType();
      console.log('[RealStreamingService] Selected mimeType:', mimeType);
      if (!mimeType) {
        console.error('[RealStreamingService] No supported video codec found');
        return false;
      }

      // Create MediaRecorder
      console.log('[RealStreamingService] Creating MediaRecorder...');
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: this.config.videoBitrate,
        audioBitsPerSecond: this.config.audioBitrate,
      });

      // Handle data chunks
      this.mediaRecorder.ondataavailable = async (event) => {
        console.log('[RealStreamingService] ondataavailable fired, data size:', event.data.size);
        if (event.data.size > 0) {
          this.bytesTransferred += event.data.size;
          console.log('[RealStreamingService] Chunk available, size:', event.data.size);
          await this.sendChunkToBackend(event.data);
        } else {
          console.warn('[RealStreamingService] Empty chunk received');
        }
      };

      this.mediaRecorder.onerror = (error) => {
        console.error('[RealStreamingService] MediaRecorder error:', error);
        this.stopStreaming();
      };

      this.mediaRecorder.onstop = () => {
        console.log('[RealStreamingService] MediaRecorder stopped');
      };

      // Ensure socket is connected before starting
      console.log('[RealStreamingService] Ensuring socket connection...');
      if (!socketService.isConnected()) {
        console.log('[RealStreamingService] Socket not connected, connecting...');
        await socketService.connect();
      }
      console.log('[RealStreamingService] Socket connected:', socketService.isConnected());

      // Notify backend to start FFmpeg process
      console.log('[RealStreamingService] Calling backend start with pipe mode...');
      const startResult = await streamingApi.start('pipe', destinations);
      console.log('[RealStreamingService] Backend start result:', startResult);
      if (!startResult.success) {
        console.error('[RealStreamingService] Failed to start backend streaming');
        return false;
      }

      // Verify stream tracks before starting
      const videoTracks = stream.getVideoTracks();
      const audioTracks = stream.getAudioTracks();
      console.log('[RealStreamingService] Before start - Video tracks:', videoTracks.length,
        videoTracks.map(t => ({ enabled: t.enabled, muted: t.muted, readyState: t.readyState })));
      console.log('[RealStreamingService] Before start - Audio tracks:', audioTracks.length,
        audioTracks.map(t => ({ enabled: t.enabled, muted: t.muted, readyState: t.readyState })));

      // Start recording in chunks - use smaller chunks for lower latency
      console.log('[RealStreamingService] Starting MediaRecorder...');
      this.mediaRecorder.start(250); // 250ms chunks for lower latency
      console.log('[RealStreamingService] MediaRecorder state after start:', this.mediaRecorder.state);

      // Force request data after a delay to check if it works
      setTimeout(() => {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
          console.log('[RealStreamingService] Forcing requestData...');
          this.mediaRecorder.requestData();
        }
      }, 500);

      // Log MediaRecorder state periodically to debug
      const debugInterval = setInterval(() => {
        if (this.mediaRecorder) {
          console.log('[RealStreamingService] MediaRecorder debug - state:', this.mediaRecorder.state, 'stream active:', this.mediaStream?.active);
        } else {
          clearInterval(debugInterval);
        }
      }, 2000);
      (window as any).__mediaRecorderDebugInterval = debugInterval;

      this.isStreaming = true;
      this.startTime = Date.now();
      this.bytesTransferred = 0;

      // Start stats polling
      this.startStatsPolling();

      // Emit socket event
      socketService.emit('streaming:started', { destinations });

      console.log('Streaming started');
      return true;
    } catch (error) {
      console.error('Failed to start streaming:', error);
      this.cleanup();
      return false;
    }
  }

  // Stop streaming
  async stopStreaming(): Promise<void> {
    if (!this.isStreaming) return;

    try {
      // Stop MediaRecorder
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
      }

      // Stop backend FFmpeg
      await streamingApi.stop();

      // Emit socket event
      socketService.emit('streaming:stopped');

      console.log('Streaming stopped');
    } catch (error) {
      console.error('Error stopping streaming:', error);
    } finally {
      this.cleanup();
    }
  }

  // Send video chunk to backend
  private async sendChunkToBackend(chunk: Blob): Promise<void> {
    try {
      console.log('[RealStreamingService] Sending chunk, size:', chunk.size, 'socket connected:', socketService.isConnected());

      // Convert blob to base64
      const arrayBuffer = await chunk.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
      );

      // Send via WebSocket for low latency
      socketService.emit('streaming:chunk', {
        data: base64,
        timestamp: Date.now(),
        size: chunk.size,
      });

      console.log('[RealStreamingService] Chunk emitted via socket');
    } catch (error) {
      console.error('Failed to send chunk:', error);
    }
  }

  // Get best supported mime type
  // Prioritize VP8 over VP9 for better FFmpeg/RTMP compatibility
  private getBestMimeType(): string | null {
    const types = [
      'video/webm;codecs=vp8,opus',  // VP8 first - better compatibility with FFmpeg
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=h264,opus',
      'video/webm;codecs=vp8',
      'video/webm;codecs=vp9',
      'video/webm',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    return null;
  }

  // Start polling stats
  private startStatsPolling(): void {
    this.statsInterval = window.setInterval(async () => {
      try {
        const backendStats = await streamingApi.getStats();

        const stats: StreamingStats = {
          isStreaming: this.isStreaming,
          duration: Math.floor((Date.now() - this.startTime) / 1000),
          bitrate: backendStats.bitrate || this.config.videoBitrate / 1000,
          fps: backendStats.fps || this.config.fps,
          droppedFrames: backendStats.droppedFrames || 0,
          bytesTransferred: this.bytesTransferred,
        };

        if (this.onStatsCallback) {
          this.onStatsCallback(stats);
        }
      } catch (error) {
        // Stats polling error, ignore
      }
    }, 1000);
  }

  // Stop stats polling
  private stopStatsPolling(): void {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }

  // Cleanup resources
  private cleanup(): void {
    this.isStreaming = false;
    this.stopStatsPolling();

    // Clear debug interval
    if ((window as any).__mediaRecorderDebugInterval) {
      clearInterval((window as any).__mediaRecorderDebugInterval);
      (window as any).__mediaRecorderDebugInterval = null;
    }

    if (this.mediaRecorder) {
      this.mediaRecorder.ondataavailable = null;
      this.mediaRecorder.onerror = null;
      this.mediaRecorder.onstop = null;
      this.mediaRecorder = null;
    }

    this.mediaStream = null;
  }

  // Set stats callback
  onStats(callback: (stats: StreamingStats) => void): void {
    this.onStatsCallback = callback;
  }

  // Get streaming state
  getIsStreaming(): boolean {
    return this.isStreaming;
  }

  // Get current stats
  getStats(): StreamingStats {
    return {
      isStreaming: this.isStreaming,
      duration: this.isStreaming ? Math.floor((Date.now() - this.startTime) / 1000) : 0,
      bitrate: this.config.videoBitrate / 1000,
      fps: this.config.fps,
      droppedFrames: 0,
      bytesTransferred: this.bytesTransferred,
    };
  }

  // Update config
  updateConfig(config: Partial<StreamingConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

// Singleton
export const realStreamingService = new RealStreamingService();
