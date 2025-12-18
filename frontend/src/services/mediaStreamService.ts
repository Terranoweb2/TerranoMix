// MediaStream-based Streaming Service
// Uses native canvas.captureStream() for smooth 30 FPS streaming without JPEG encoding

import { socketService } from './socket';
import { streamingApi } from './api';

export interface MediaStreamConfig {
  fps: number;
  audioBitrate: number;
}

export interface StreamStats {
  isStreaming: boolean;
  fps: number;
  duration: number;
}

class MediaStreamService {
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private isStreaming = false;
  private startTime = 0;
  private canvas: HTMLCanvasElement | null = null;

  private config: MediaStreamConfig = {
    fps: 30,
    audioBitrate: 128000,
  };

  private onStatsCallback: ((stats: StreamStats) => void) | null = null;

  // Set canvas to capture from
  setCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    console.log('[MediaStreamService] Canvas set:', canvas.width, 'x', canvas.height);
  }

  // Start streaming using MediaStream
  async startStreaming(
    destinationIds: string[],
    config?: Partial<MediaStreamConfig>
  ): Promise<boolean> {
    if (this.isStreaming) {
      console.warn('[MediaStreamService] Already streaming');
      return false;
    }

    if (!this.canvas) {
      console.error('[MediaStreamService] No canvas set');
      return false;
    }

    // Merge config
    this.config = { ...this.config, ...config };

    try {
      console.log('[MediaStreamService] Starting MediaStream capture...');

      // Capture MediaStream from canvas at specified FPS
      this.mediaStream = this.canvas.captureStream(this.config.fps);

      if (!this.mediaStream) {
        throw new Error('Failed to capture stream from canvas');
      }

      console.log('[MediaStreamService] MediaStream captured:', {
        videoTracks: this.mediaStream.getVideoTracks().length,
        audioTracks: this.mediaStream.getAudioTracks().length,
        fps: this.config.fps,
      });

      // Start backend streaming via API
      const response = await streamingApi.startStreaming(destinationIds);

      if (!response.success) {
        throw new Error('Failed to start backend streaming');
      }

      // Create MediaRecorder to encode stream
      const options = {
        mimeType: 'video/webm;codecs=vp8,opus',
        videoBitsPerSecond: 2500000, // 2.5 Mbps
        audioBitsPerSecond: this.config.audioBitrate,
      };

      this.mediaRecorder = new MediaRecorder(this.mediaStream, options);

      // Send chunks via WebSocket
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0 && this.isStreaming) {
          // Convert blob to ArrayBuffer and send
          event.data.arrayBuffer().then((buffer) => {
            const base64 = btoa(
              new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
            );

            socketService.emit('streaming:webm-chunk', {
              data: base64,
              timestamp: Date.now(),
            });
          });
        }
      };

      this.mediaRecorder.onerror = (event) => {
        console.error('[MediaStreamService] MediaRecorder error:', event);
      };

      this.mediaRecorder.onstop = () => {
        console.log('[MediaStreamService] MediaRecorder stopped');
      };

      // Start recording (timeslice = 100ms for low latency)
      this.mediaRecorder.start(100);

      this.isStreaming = true;
      this.startTime = Date.now();

      console.log('[MediaStreamService] Streaming started successfully');

      return true;
    } catch (error) {
      console.error('[MediaStreamService] Failed to start streaming:', error);
      this.cleanup();
      return false;
    }
  }

  // Stop streaming
  async stopStreaming(): Promise<void> {
    if (!this.isStreaming) return;

    console.log('[MediaStreamService] Stopping streaming...');

    this.isStreaming = false;

    // Stop MediaRecorder
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }

    // Stop backend streaming
    try {
      await streamingApi.stopStreaming();
    } catch (error) {
      console.error('[MediaStreamService] Error stopping backend:', error);
    }

    this.cleanup();

    console.log('[MediaStreamService] Stopped');
  }

  // Get current stats
  getStats(): StreamStats {
    return {
      isStreaming: this.isStreaming,
      fps: this.config.fps,
      duration: this.isStreaming ? Math.floor((Date.now() - this.startTime) / 1000) : 0,
    };
  }

  // Set stats callback
  onStats(callback: (stats: StreamStats) => void): void {
    this.onStatsCallback = callback;
  }

  // Cleanup resources
  private cleanup(): void {
    if (this.mediaRecorder) {
      this.mediaRecorder = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
  }
}

// Singleton instance
export const mediaStreamService = new MediaStreamService();
