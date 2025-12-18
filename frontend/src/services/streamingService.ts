// Streaming service for canvas capture and real-time streaming

import { streamingApi, type StreamStats } from './api';
import { socketService } from './socket';

export interface StreamingOptions {
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
}

type StatsCallback = (stats: StreamStats) => void;
type StatusCallback = (status: { isStreaming: boolean; error?: string }) => void;

class StreamingService {
  private canvas: HTMLCanvasElement | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private isStreaming = false;
  private statsInterval: number | null = null;
  private statsCallbacks: Set<StatsCallback> = new Set();
  private statusCallbacks: Set<StatusCallback> = new Set();

  setCanvas(canvas: HTMLCanvasElement | null): void {
    this.canvas = canvas;
  }

  onStats(callback: StatsCallback): () => void {
    this.statsCallbacks.add(callback);
    return () => this.statsCallbacks.delete(callback);
  }

  onStatus(callback: StatusCallback): () => void {
    this.statusCallbacks.add(callback);
    return () => this.statusCallbacks.delete(callback);
  }

  private notifyStats(stats: StreamStats): void {
    this.statsCallbacks.forEach((cb) => cb(stats));
  }

  private notifyStatus(status: { isStreaming: boolean; error?: string }): void {
    this.statusCallbacks.forEach((cb) => cb(status));
  }

  async checkFFmpeg(): Promise<{ installed: boolean; version: string | null }> {
    try {
      const status = await streamingApi.getFFmpegStatus();
      return { installed: status.installed, version: status.version };
    } catch {
      return { installed: false, version: null };
    }
  }

  async start(destinationIds?: string[]): Promise<void> {
    if (this.isStreaming) {
      throw new Error('Streaming is already active');
    }

    if (!this.canvas) {
      throw new Error('Canvas not set');
    }

    try {
      // For now, we'll use a test pattern since we can't directly pipe canvas to FFmpeg
      // In a full implementation, this would capture frames and send them to the backend

      // Start streaming via API (using a test source)
      const result = await streamingApi.start('testsrc', destinationIds);

      if (!result.success) {
        throw new Error('Failed to start streaming');
      }

      this.isStreaming = true;
      this.notifyStatus({ isStreaming: true });

      // Notify via socket
      socketService.startStreaming(destinationIds || []);

      // Start polling for stats
      this.startStatsPolling();
    } catch (error) {
      this.notifyStatus({
        isStreaming: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isStreaming) {
      return;
    }

    try {
      await streamingApi.stop();

      this.isStreaming = false;
      this.stopStatsPolling();
      this.notifyStatus({ isStreaming: false });

      // Notify via socket
      socketService.stopStreaming();
    } catch (error) {
      console.error('Error stopping stream:', error);
      // Still mark as stopped locally
      this.isStreaming = false;
      this.stopStatsPolling();
      this.notifyStatus({ isStreaming: false });
    }
  }

  private startStatsPolling(): void {
    if (this.statsInterval) return;

    this.statsInterval = window.setInterval(async () => {
      try {
        const stats = await streamingApi.getStats();
        if (stats.isStreaming) {
          this.notifyStats({
            fps: stats.fps,
            bitrate: stats.bitrate,
            droppedFrames: stats.droppedFrames,
            totalFrames: stats.totalFrames,
            time: stats.time,
            speed: stats.speed,
          });
        }
      } catch {
        // Ignore polling errors
      }
    }, 1000);
  }

  private stopStatsPolling(): void {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }

  getIsStreaming(): boolean {
    return this.isStreaming;
  }

  // Canvas frame capture for future WebSocket-based streaming
  captureFrame(): ImageData | null {
    if (!this.canvas) return null;

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return null;

    return ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
  }

  // Get canvas as blob for potential upload
  async captureBlob(type = 'image/jpeg', quality = 0.8): Promise<Blob | null> {
    if (!this.canvas) return null;

    return new Promise((resolve) => {
      this.canvas!.toBlob(
        (blob) => resolve(blob),
        type,
        quality
      );
    });
  }
}

// Singleton instance
export const streamingService = new StreamingService();
