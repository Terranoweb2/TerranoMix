// Screen Capture Service using Electron's desktopCapturer API

export interface ScreenSource {
  id: string;
  name: string;
  thumbnail: string;
  appIcon: string | null;
}

export interface CaptureOptions {
  audio: boolean;
  video: {
    width: number;
    height: number;
    frameRate: number;
  };
}

// Type declaration for Electron API exposed via preload
declare global {
  interface Window {
    electronAPI?: {
      getSources: () => Promise<ScreenSource[]>;
      getAppInfo: () => Promise<{ name: string; version: string; platform: string }>;
      platform: string;
      isElectron: boolean;
    };
  }
}

class ScreenCaptureService {
  private streams: Map<string, MediaStream> = new Map();

  // Check if running in Electron
  isElectronAvailable(): boolean {
    return typeof window !== 'undefined' && !!window.electronAPI?.isElectron;
  }

  // Get available screen sources (windows and screens)
  async getSources(): Promise<ScreenSource[]> {
    if (!this.isElectronAvailable()) {
      console.warn('Electron API not available');
      return [];
    }

    try {
      const sources = await window.electronAPI!.getSources();
      return sources;
    } catch (error) {
      console.error('Failed to get screen sources:', error);
      return [];
    }
  }

  // Start capturing a specific source
  async startCapture(
    sourceId: string,
    options: Partial<CaptureOptions> = {}
  ): Promise<MediaStream | null> {
    // Stop any existing capture for this source
    this.stopCapture(sourceId);

    const defaultOptions: CaptureOptions = {
      audio: false, // Screen audio often not available on all platforms
      video: {
        width: 1920,
        height: 1080,
        frameRate: 30,
      },
    };

    const captureOptions = {
      ...defaultOptions,
      ...options,
      video: { ...defaultOptions.video, ...options.video },
    };

    try {
      // Use navigator.mediaDevices.getUserMedia with chromeMediaSource constraint
      // This is the Electron way to capture screens
      const constraints: MediaStreamConstraints = {
        audio: captureOptions.audio
          ? {
              mandatory: {
                chromeMediaSource: 'desktop',
              },
            } as MediaTrackConstraints
          : false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId,
            maxWidth: captureOptions.video.width,
            maxHeight: captureOptions.video.height,
            maxFrameRate: captureOptions.video.frameRate,
          },
        } as MediaTrackConstraints,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.streams.set(sourceId, stream);

      console.log(`Screen capture started for source: ${sourceId}`);
      return stream;
    } catch (error) {
      console.error('Failed to start screen capture:', error);
      return null;
    }
  }

  // Start capturing entire screen (first screen found)
  async startScreenCapture(options?: Partial<CaptureOptions>): Promise<MediaStream | null> {
    const sources = await this.getSources();
    const screenSource = sources.find((s) => s.id.startsWith('screen:'));

    if (!screenSource) {
      console.error('No screen source found');
      return null;
    }

    return this.startCapture(screenSource.id, options);
  }

  // Start capturing a specific window by name
  async startWindowCapture(
    windowName: string,
    options?: Partial<CaptureOptions>
  ): Promise<MediaStream | null> {
    const sources = await this.getSources();
    const windowSource = sources.find(
      (s) => s.name.toLowerCase().includes(windowName.toLowerCase()) && s.id.startsWith('window:')
    );

    if (!windowSource) {
      console.error(`Window "${windowName}" not found`);
      return null;
    }

    return this.startCapture(windowSource.id, options);
  }

  // Stop capturing a specific source
  stopCapture(sourceId: string): void {
    const stream = this.streams.get(sourceId);
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      this.streams.delete(sourceId);
      console.log(`Screen capture stopped for source: ${sourceId}`);
    }
  }

  // Stop all captures
  stopAllCaptures(): void {
    this.streams.forEach((stream, sourceId) => {
      stream.getTracks().forEach((track) => track.stop());
      console.log(`Screen capture stopped for source: ${sourceId}`);
    });
    this.streams.clear();
  }

  // Get active stream for a source
  getStream(sourceId: string): MediaStream | undefined {
    return this.streams.get(sourceId);
  }

  // Get all active streams
  getAllStreams(): Map<string, MediaStream> {
    return new Map(this.streams);
  }

  // Check if a source is being captured
  isCapturing(sourceId: string): boolean {
    return this.streams.has(sourceId);
  }

  // Fallback: Use getDisplayMedia for non-Electron environments
  async startBrowserCapture(options?: Partial<CaptureOptions>): Promise<MediaStream | null> {
    const defaultOptions: CaptureOptions = {
      audio: true,
      video: {
        width: 1920,
        height: 1080,
        frameRate: 30,
      },
    };

    const captureOptions = {
      ...defaultOptions,
      ...options,
      video: { ...defaultOptions.video, ...options?.video },
    };

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: captureOptions.video.width },
          height: { ideal: captureOptions.video.height },
          frameRate: { ideal: captureOptions.video.frameRate },
        },
        audio: captureOptions.audio,
      });

      // Generate a unique ID for browser capture
      const id = `browser-capture-${Date.now()}`;
      this.streams.set(id, stream);

      // Handle stream end
      stream.getVideoTracks()[0].onended = () => {
        this.streams.delete(id);
        console.log('Browser capture ended');
      };

      console.log('Browser screen capture started');
      return stream;
    } catch (error) {
      console.error('Failed to start browser screen capture:', error);
      return null;
    }
  }
}

// Singleton
export const screenCaptureService = new ScreenCaptureService();
