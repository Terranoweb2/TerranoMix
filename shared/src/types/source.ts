/** Types of video/media sources supported by TerranoMix */
export type SourceType =
  | 'webcam'
  | 'capture-card'
  | 'ndi'
  | 'video-file'
  | 'image'
  | 'rtsp'
  | 'rtmp'
  | 'screen-capture'
  | 'browser'
  | 'color'
  | 'audio-file'
  | 'zoom'
  | 'teams'
  | 'google-meet';

/** Base source interface */
export interface Source {
  id: string;
  name: string;
  type: SourceType;
  enabled: boolean;
  muted: boolean;
  volume: number; // 0-1
  delay: number; // ms
  position: Position;
  size: Size;
  rotation: number; // degrees
  opacity: number; // 0-1
  locked: boolean;
  visible: boolean;
  filters: Filter[];
  createdAt: Date;
  updatedAt: Date;
}

/** Position in canvas */
export interface Position {
  x: number;
  y: number;
  z: number; // layer index
}

/** Size dimensions */
export interface Size {
  width: number;
  height: number;
}

/** Webcam source */
export interface WebcamSource extends Source {
  type: 'webcam';
  deviceId: string;
  resolution: Resolution;
  frameRate: number;
}

/** Video file source */
export interface VideoFileSource extends Source {
  type: 'video-file';
  filePath: string;
  duration: number; // seconds
  currentTime: number;
  loop: boolean;
  playbackRate: number;
}

/** Image source */
export interface ImageSource extends Source {
  type: 'image';
  filePath: string;
  fit: 'cover' | 'contain' | 'fill' | 'none';
}

/** Screen capture source */
export interface ScreenCaptureSource extends Source {
  type: 'screen-capture';
  displayId: string;
  captureAudio: boolean;
  showCursor: boolean;
}

/** Color/background source */
export interface ColorSource extends Source {
  type: 'color';
  color: string; // hex color
  gradient?: Gradient;
}

/** NDI source */
export interface NDISource extends Source {
  type: 'ndi';
  ndiName: string;
  ipAddress: string;
  bandwidth: 'highest' | 'lowest' | 'audio-only';
}

/** Browser source */
export interface BrowserSource extends Source {
  type: 'browser';
  url: string;
  customCSS?: string;
  refreshOnShow: boolean;
}

/** Video resolution */
export interface Resolution {
  width: number;
  height: number;
  label: string; // e.g., "1080p", "4K"
}

/** Color gradient */
export interface Gradient {
  type: 'linear' | 'radial';
  angle: number;
  stops: GradientStop[];
}

export interface GradientStop {
  color: string;
  position: number; // 0-1
}

/** Visual filter */
export interface Filter {
  id: string;
  type: FilterType;
  enabled: boolean;
  settings: Record<string, unknown>;
}

export type FilterType =
  | 'chromakey'
  | 'color-correction'
  | 'blur'
  | 'sharpen'
  | 'crop'
  | 'lut'
  | 'deinterlace'
  | 'grain';

/** Common resolutions */
export const COMMON_RESOLUTIONS: Resolution[] = [
  { width: 1920, height: 1080, label: '1080p (Full HD)' },
  { width: 3840, height: 2160, label: '4K (Ultra HD)' },
  { width: 1280, height: 720, label: '720p (HD)' },
  { width: 2560, height: 1440, label: '1440p (QHD)' },
  { width: 640, height: 480, label: '480p (SD)' },
];
