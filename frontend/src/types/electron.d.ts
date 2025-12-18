interface Display {
  id: number;
  label: string;
  isPrimary: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  workArea: { x: number; y: number; width: number; height: number };
  size: { width: number; height: number };
  scaleFactor: number;
}

interface ScreenSource {
  id: string;
  name: string;
  thumbnail: string;
  appIcon: string | null;
}

interface ElectronAPI {
  // Screen capture
  getSources: () => Promise<ScreenSource[]>;

  // App info
  getAppInfo: () => Promise<{ name: string; version: string; platform: string }>;

  // Platform
  platform: string;
  isElectron: boolean;

  // Display management
  getDisplays: () => Promise<Display[]>;
  openFullscreen: (displayId: number, outputType: string) => Promise<{ success: boolean; displayId?: number; error?: string }>;
  closeFullscreen: (displayId: number) => Promise<{ success: boolean; error?: string }>;
  getFullscreenWindows: () => Promise<number[]>;

  // Event listeners
  onFullscreenClosed: (callback: (displayId: number) => void) => void;
  removeFullscreenClosedListener: () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
