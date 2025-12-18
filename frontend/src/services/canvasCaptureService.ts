// Service for capturing canvas frames and streaming to backend
// This is the core pipeline for real streaming/recording

export interface CaptureConfig {
  width: number;
  height: number;
  fps: number;
  quality: number; // 0-1 for JPEG quality
}

export interface AudioConfig {
  sampleRate: number;
  channels: number;
  bitDepth: number;
}

class CanvasCaptureService {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private audioDestination: MediaStreamAudioDestinationNode | null = null;
  private audioSources: Map<string, { source: MediaStreamAudioSourceNode; gain: GainNode }> = new Map();
  private isCapturing = false;
  private frameInterval: number | null = null;
  private forceFrameAnimationId: number | null = null;
  private config: CaptureConfig = {
    width: 1280,  // 720p - correspond aux settings streaming backend
    height: 720,
    fps: 30,
    quality: 0.85,  // Qualité réduite pour performance (85% au lieu de 92%)
  };

  private onFrameCallback: ((blob: Blob) => void) | null = null;
  private onStreamCallback: ((stream: MediaStream) => void) | null = null;

  // Initialize the capture canvas (hidden, used for compositing)
  initialize(config?: Partial<CaptureConfig>): HTMLCanvasElement {
    if (config) {
      this.config = { ...this.config, ...config };
    }

    // Create hidden canvas for compositing
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.config.width;
    this.canvas.height = this.config.height;
    this.canvas.style.display = 'none';
    document.body.appendChild(this.canvas);

    this.ctx = this.canvas.getContext('2d', {
      alpha: false,
      desynchronized: true, // Better performance
    });

    // Initialize audio context
    this.initializeAudio();

    return this.canvas;
  }

  // Initialize Web Audio API for mixing
  private initializeAudio(): void {
    try {
      this.audioContext = new AudioContext({
        sampleRate: 48000,
        latencyHint: 'interactive',
      });
      this.audioDestination = this.audioContext.createMediaStreamDestination();
    } catch (error) {
      console.error('Failed to initialize audio context:', error);
    }
  }

  // Add an audio source to the mix
  addAudioSource(id: string, stream: MediaStream, volume: number = 1): void {
    if (!this.audioContext || !this.audioDestination) return;

    try {
      const source = this.audioContext.createMediaStreamSource(stream);
      const gain = this.audioContext.createGain();
      gain.gain.value = volume;

      source.connect(gain);
      gain.connect(this.audioDestination);

      this.audioSources.set(id, { source, gain });
    } catch (error) {
      console.error('Failed to add audio source:', error);
    }
  }

  // Update audio source volume
  setAudioVolume(id: string, volume: number): void {
    const audioSource = this.audioSources.get(id);
    if (audioSource) {
      audioSource.gain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  // Remove an audio source
  removeAudioSource(id: string): void {
    const audioSource = this.audioSources.get(id);
    if (audioSource) {
      audioSource.source.disconnect();
      audioSource.gain.disconnect();
      this.audioSources.delete(id);
    }
  }

  // Get the canvas context for drawing
  getContext(): CanvasRenderingContext2D | null {
    return this.ctx;
  }

  // Get the canvas element
  getCanvas(): HTMLCanvasElement | null {
    return this.canvas;
  }

  // Clear the canvas with black background
  // Always draws a small changing element to ensure captureStream generates frames
  clear(): void {
    if (this.ctx && this.canvas) {
      this.ctx.fillStyle = '#000000';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      // Draw a tiny 1px changing element in the corner to force frame generation
      // This is needed because captureStream() only produces frames when canvas changes
      const time = Date.now() % 256;
      this.ctx.fillStyle = `rgb(${time}, ${time}, ${time})`;
      this.ctx.fillRect(0, 0, 1, 1);
    }
  }

  // Draw a video element to the canvas
  drawVideo(
    video: HTMLVideoElement,
    x: number,
    y: number,
    width: number,
    height: number,
    opacity: number = 1
  ): void {
    if (!this.ctx) return;

    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    this.ctx.drawImage(video, x, y, width, height);
    this.ctx.restore();
  }

  // Draw an image to the canvas
  drawImage(
    image: HTMLImageElement | HTMLCanvasElement,
    x: number,
    y: number,
    width: number,
    height: number,
    opacity: number = 1
  ): void {
    if (!this.ctx) return;

    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    this.ctx.drawImage(image, x, y, width, height);
    this.ctx.restore();
  }

  // Draw a solid color rectangle
  drawColor(
    color: string,
    x: number,
    y: number,
    width: number,
    height: number,
    opacity: number = 1
  ): void {
    if (!this.ctx) return;

    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, width, height);
    this.ctx.restore();
  }

  // Start capturing frames as MediaStream
  startMediaStreamCapture(): MediaStream | null {
    if (!this.canvas) return null;

    try {
      // Capture canvas as video stream
      const videoStream = this.canvas.captureStream(this.config.fps);

      // Combine with audio if available
      if (this.audioDestination) {
        const audioTrack = this.audioDestination.stream.getAudioTracks()[0];
        if (audioTrack) {
          videoStream.addTrack(audioTrack);
        }
      }

      this.mediaStream = videoStream;
      this.isCapturing = true;

      // Start the force frame loop to ensure captureStream generates frames
      this.startForceFrameLoop();

      if (this.onStreamCallback) {
        this.onStreamCallback(videoStream);
      }

      return videoStream;
    } catch (error) {
      console.error('Failed to start media stream capture:', error);
      return null;
    }
  }

  // Start a loop that forces frame generation by drawing a changing pixel
  private startForceFrameLoop(): void {
    if (this.forceFrameAnimationId !== null) return;

    let frameCount = 0;
    const loop = () => {
      // Continue as long as mediaStream exists and is active
      if (!this.mediaStream || !this.mediaStream.active) {
        console.log('Force frame loop stopped - stream inactive');
        this.forceFrameAnimationId = null;
        return;
      }

      // Draw a changing pixel to force frame generation
      if (this.ctx) {
        const time = Date.now() % 256;
        this.ctx.fillStyle = `rgb(${time}, ${time}, ${time})`;
        this.ctx.fillRect(0, 0, 1, 1);
      }

      frameCount++;
      // Log every 100 frames to confirm loop is running
      if (frameCount % 100 === 0) {
        console.log(`Force frame loop running, frame ${frameCount}`);
      }

      this.forceFrameAnimationId = requestAnimationFrame(loop);
    };

    this.forceFrameAnimationId = requestAnimationFrame(loop);
    console.log('Force frame loop started');
  }

  // Stop the force frame loop
  private stopForceFrameLoop(): void {
    if (this.forceFrameAnimationId !== null) {
      cancelAnimationFrame(this.forceFrameAnimationId);
      this.forceFrameAnimationId = null;
      console.log('Force frame loop stopped');
    }
  }

  // Start capturing frames as blobs (for sending to backend)
  startBlobCapture(onFrame: (blob: Blob) => void): void {
    if (!this.canvas || this.isCapturing) return;

    this.onFrameCallback = onFrame;
    this.isCapturing = true;

    const frameTime = 1000 / this.config.fps;

    const captureFrame = () => {
      if (!this.isCapturing || !this.canvas) return;

      this.canvas.toBlob(
        (blob) => {
          if (blob && this.onFrameCallback) {
            this.onFrameCallback(blob);
          }
        },
        'image/jpeg',
        this.config.quality
      );
    };

    this.frameInterval = window.setInterval(captureFrame, frameTime);
  }

  // Start MediaRecorder for local recording
  startRecording(mimeType: string = 'video/webm;codecs=vp9'): MediaRecorder | null {
    const stream = this.mediaStream || this.startMediaStreamCapture();
    if (!stream) return null;

    try {
      // Check supported mime types
      const supportedTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
        'video/mp4',
      ];

      let selectedType = mimeType;
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        selectedType = supportedTypes.find((type) => MediaRecorder.isTypeSupported(type)) || 'video/webm';
      }

      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: selectedType,
        videoBitsPerSecond: 8000000, // 8 Mbps
        audioBitsPerSecond: 192000, // 192 kbps
      });

      return this.mediaRecorder;
    } catch (error) {
      console.error('Failed to start recording:', error);
      return null;
    }
  }

  // Stop all capturing - but keep the stream active if it's still being used
  stopCapture(keepStreamActive: boolean = false): void {
    this.isCapturing = false;

    if (this.frameInterval) {
      clearInterval(this.frameInterval);
      this.frameInterval = null;
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }

    // Only stop the stream and force frame loop if not keeping it active
    if (!keepStreamActive) {
      // Stop force frame loop
      this.stopForceFrameLoop();

      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((track) => track.stop());
        this.mediaStream = null;
      }
    } else {
      console.log('Keeping stream active for external use');
    }

    this.onFrameCallback = null;
    this.onStreamCallback = null;
  }

  // Get combined MediaStream (video + audio)
  getCombinedStream(): MediaStream | null {
    return this.mediaStream;
  }

  // Get audio-only stream
  getAudioStream(): MediaStream | null {
    return this.audioDestination?.stream || null;
  }

  // Check if currently capturing
  getIsCapturing(): boolean {
    return this.isCapturing;
  }

  // Update configuration
  updateConfig(config: Partial<CaptureConfig>): void {
    this.config = { ...this.config, ...config };

    if (this.canvas) {
      this.canvas.width = this.config.width;
      this.canvas.height = this.config.height;
    }
  }

  // Get current configuration
  getConfig(): CaptureConfig {
    return { ...this.config };
  }

  // Cleanup
  destroy(): void {
    this.stopCapture();

    // Cleanup audio sources
    this.audioSources.forEach((_, id) => this.removeAudioSource(id));

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }

    this.canvas = null;
    this.ctx = null;
    this.audioDestination = null;
  }
}

// Singleton instance
export const canvasCaptureService = new CanvasCaptureService();
