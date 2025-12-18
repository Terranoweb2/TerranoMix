// Frame-based Streaming Service
// Captures canvas frames and sends them via WebSocket to backend for FFmpeg encoding

import { socketService } from './socket';
import { streamingApi } from './api';

export interface FrameStreamingConfig {
  width: number;
  height: number;
  fps: number;
  quality: number; // 0-1 for JPEG quality
}

export interface FrameStreamingStats {
  isStreaming: boolean;
  fps: number;
  framesSent: number;
  bytesTransferred: number;
  duration: number;
}

class FrameStreamingService {
  private sourceCanvas: HTMLCanvasElement | null = null;
  private captureCanvas: HTMLCanvasElement | null = null; // Dedicated canvas for capture
  private captureCtx: CanvasRenderingContext2D | null = null;
  private isStreaming = false;
  private frameInterval: number | null = null;
  private startTime = 0;
  private framesSent = 0;
  private bytesTransferred = 0;
  private lastFrameTime = 0;
  private actualFps = 0;
  private fpsCounter = 0;
  private fpsTimer: number | null = null;

  private config: FrameStreamingConfig = {
    width: 1280,    // 720p - MUST match backend and canvas
    height: 720,
    fps: 15,        // Reduced to 15 FPS for stability (realistic achievable framerate)
    quality: 0.25,  // Very low quality (25%) for maximum performance
  };

  private pendingFrames = 0;
  private maxPendingFrames = 1; // CRITICAL: Only 1 pending frame to avoid backlog

  private onStatsCallback: ((stats: FrameStreamingStats) => void) | null = null;

  // Set the source canvas to capture from
  setSourceCanvas(canvas: HTMLCanvasElement): void {
    this.sourceCanvas = canvas;

    // Create dedicated capture canvas (avoids locking source canvas during toBlob)
    if (!this.captureCanvas) {
      this.captureCanvas = document.createElement('canvas');
      this.captureCanvas.width = this.config.width;
      this.captureCanvas.height = this.config.height;
      this.captureCtx = this.captureCanvas.getContext('2d', {
        alpha: false,
        desynchronized: true // Performance hint
      });
      console.log('[FrameStreamingService] Capture canvas created:', this.captureCanvas.width, 'x', this.captureCanvas.height);
    }
    console.log('[FrameStreamingService] Source canvas set:', canvas.width, 'x', canvas.height);
  }

  // Start streaming frames to backend
  async startStreaming(
    destinationIds: string[],
    config?: Partial<FrameStreamingConfig>
  ): Promise<boolean> {
    if (this.isStreaming) {
      console.warn('[FrameStreamingService] Already streaming');
      return false;
    }

    if (!this.sourceCanvas) {
      console.error('[FrameStreamingService] No source canvas set');
      return false;
    }

    if (config) {
      this.config = { ...this.config, ...config };
    }

    try {
      // Ensure socket is connected
      if (!socketService.isConnected()) {
        console.log('[FrameStreamingService] Connecting socket...');
        await socketService.connect();
      }

      // Start FFmpeg in frame mode on backend
      console.log('[FrameStreamingService] Starting backend in frame mode...');
      const result = await streamingApi.start('frames', destinationIds);
      if (!result.success) {
        console.error('[FrameStreamingService] Failed to start backend');
        return false;
      }

      this.isStreaming = true;
      this.startTime = Date.now();
      this.framesSent = 0;
      this.bytesTransferred = 0;
      this.fpsCounter = 0;
      this.actualFps = 0;

      // Start frame capture loop
      const frameTime = 1000 / this.config.fps;
      this.lastFrameTime = performance.now();

      this.frameInterval = window.setInterval(() => {
        this.captureAndSendFrame();
      }, frameTime);

      // Start FPS counter
      this.fpsTimer = window.setInterval(() => {
        this.actualFps = this.fpsCounter;
        this.fpsCounter = 0;
      }, 1000);

      console.log('[FrameStreamingService] Streaming started at', this.config.fps, 'fps');
      return true;
    } catch (error) {
      console.error('[FrameStreamingService] Failed to start:', error);
      this.cleanup();
      return false;
    }
  }

  // Stop streaming
  async stopStreaming(): Promise<void> {
    if (!this.isStreaming) return;

    console.log('[FrameStreamingService] Stopping...');

    if (this.frameInterval) {
      clearInterval(this.frameInterval);
      this.frameInterval = null;
    }

    if (this.fpsTimer) {
      clearInterval(this.fpsTimer);
      this.fpsTimer = null;
    }

    try {
      await streamingApi.stop();
    } catch (error) {
      console.error('[FrameStreamingService] Error stopping backend:', error);
    }

    this.cleanup();
    console.log('[FrameStreamingService] Stopped. Frames sent:', this.framesSent);
  }

  // Capture current frame and send to backend
  private captureAndSendFrame(): void {
    if (!this.isStreaming || !this.sourceCanvas || !this.captureCanvas || !this.captureCtx) return;

    // Backpressure: skip frame if too many pending
    if (this.pendingFrames >= this.maxPendingFrames) {
      return;
    }

    const now = performance.now();
    this.pendingFrames++;

    try {
      // Copy source canvas to capture canvas (fast, doesn't block rendering)
      this.captureCtx.drawImage(this.sourceCanvas, 0, 0, this.config.width, this.config.height);

      // Convert capture canvas to JPEG blob (doesn't block source canvas)
      this.captureCanvas.toBlob(
        async (blob) => {
          this.pendingFrames--;

          if (!blob || !this.isStreaming) return;

          this.framesSent++;
          this.fpsCounter++;
          this.bytesTransferred += blob.size;

          // Convert to ArrayBuffer and then to base64 (more efficient)
          const arrayBuffer = await blob.arrayBuffer();
          const base64 = btoa(
            new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
          );

          socketService.emit('streaming:frame', {
            data: base64,
            timestamp: Date.now(),
            frameNumber: this.framesSent,
            width: this.captureCanvas!.width,
            height: this.captureCanvas!.height,
          });

          // Update stats callback
          if (this.onStatsCallback) {
            this.onStatsCallback(this.getStats());
          }
        },
        'image/jpeg',
        this.config.quality
      );
    } catch (error) {
      this.pendingFrames--;
      console.error('[FrameStreamingService] Frame capture error:', error);
    }

    this.lastFrameTime = now;
  }

  // Cleanup resources
  private cleanup(): void {
    this.isStreaming = false;
    this.frameInterval = null;
    this.fpsTimer = null;
  }

  // Get current stats
  getStats(): FrameStreamingStats {
    return {
      isStreaming: this.isStreaming,
      fps: this.actualFps,
      framesSent: this.framesSent,
      bytesTransferred: this.bytesTransferred,
      duration: this.isStreaming ? Math.floor((Date.now() - this.startTime) / 1000) : 0,
    };
  }

  // Set stats callback
  onStats(callback: (stats: FrameStreamingStats) => void): void {
    this.onStatsCallback = callback;
  }

  // Check if streaming
  getIsStreaming(): boolean {
    return this.isStreaming;
  }

  // Update config
  updateConfig(config: Partial<FrameStreamingConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

// Singleton
export const frameStreamingService = new FrameStreamingService();
