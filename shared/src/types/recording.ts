/** Recording format types */
export type RecordingFormat =
  | 'mp4'
  | 'mkv'
  | 'webm'
  | 'mov'
  | 'avi'
  | 'flv';

/** Recording configuration */
export interface RecordingConfig {
  id: string;
  name: string;
  enabled: boolean;
  format: RecordingFormat;
  outputPath: string;
  filenamePattern: string; // e.g., "recording_%Y-%m-%d_%H-%M-%S"
  encoding: RecordingEncodingSettings;
  splitFile: SplitFileConfig | null;
  metadata: RecordingMetadata;
}

/** Recording encoding settings */
export interface RecordingEncodingSettings {
  videoCodec: RecordingVideoCodec;
  videoBitrate: number; // kbps, 0 for CRF mode
  videoCRF: number; // 0-51, lower = better quality
  videoPreset: string;

  audioCodec: RecordingAudioCodec;
  audioBitrate: number; // kbps
  audioSampleRate: 44100 | 48000 | 96000;
  audioChannels: 1 | 2 | 6; // mono, stereo, 5.1

  useHardwareEncoding: boolean;
  hardwareEncoder?: 'nvenc' | 'qsv' | 'amf' | 'videotoolbox';
}

export type RecordingVideoCodec =
  | 'h264'
  | 'h265'
  | 'prores'
  | 'dnxhd'
  | 'av1'
  | 'vp9'
  | 'ffv1'; // lossless

export type RecordingAudioCodec =
  | 'aac'
  | 'opus'
  | 'mp3'
  | 'pcm'
  | 'flac'
  | 'alac';

/** Split file configuration */
export interface SplitFileConfig {
  enabled: boolean;
  splitBy: 'duration' | 'size';
  value: number; // minutes or MB
}

/** Recording metadata */
export interface RecordingMetadata {
  title?: string;
  description?: string;
  author?: string;
  copyright?: string;
  tags?: string[];
}

/** Recording status */
export interface RecordingStatus {
  isRecording: boolean;
  isPaused: boolean;
  startTime?: Date;
  duration: number; // seconds
  fileSize: number; // bytes
  filePath: string;
  droppedFrames: number;
  totalFrames: number;
  bitrate: number; // kbps
  diskSpaceRemaining: number; // bytes
}

/** Multi-recorder (ISO recording) */
export interface MultiRecorder {
  enabled: boolean;
  recordings: ISORecording[];
}

/** Individual source recording (ISO) */
export interface ISORecording {
  id: string;
  sourceId: string;
  sourceName: string;
  enabled: boolean;
  config: RecordingConfig;
  status: RecordingStatus;
}

/** Recording presets */
export const RECORDING_PRESETS: Record<string, RecordingConfig> = {
  'high-quality': {
    id: 'preset-high-quality',
    name: 'High Quality (H.264)',
    enabled: true,
    format: 'mp4',
    outputPath: '',
    filenamePattern: 'recording_%Y-%m-%d_%H-%M-%S',
    encoding: {
      videoCodec: 'h264',
      videoBitrate: 0,
      videoCRF: 18,
      videoPreset: 'slow',
      audioCodec: 'aac',
      audioBitrate: 320,
      audioSampleRate: 48000,
      audioChannels: 2,
      useHardwareEncoding: false,
    },
    splitFile: null,
    metadata: {},
  },
  'streaming-quality': {
    id: 'preset-streaming',
    name: 'Streaming Quality',
    enabled: true,
    format: 'mp4',
    outputPath: '',
    filenamePattern: 'stream_%Y-%m-%d_%H-%M-%S',
    encoding: {
      videoCodec: 'h264',
      videoBitrate: 6000,
      videoCRF: 23,
      videoPreset: 'veryfast',
      audioCodec: 'aac',
      audioBitrate: 160,
      audioSampleRate: 48000,
      audioChannels: 2,
      useHardwareEncoding: true,
    },
    splitFile: null,
    metadata: {},
  },
  'archive-lossless': {
    id: 'preset-lossless',
    name: 'Lossless Archive',
    enabled: true,
    format: 'mkv',
    outputPath: '',
    filenamePattern: 'archive_%Y-%m-%d_%H-%M-%S',
    encoding: {
      videoCodec: 'ffv1',
      videoBitrate: 0,
      videoCRF: 0,
      videoPreset: 'default',
      audioCodec: 'flac',
      audioBitrate: 0,
      audioSampleRate: 48000,
      audioChannels: 2,
      useHardwareEncoding: false,
    },
    splitFile: null,
    metadata: {},
  },
  prores: {
    id: 'preset-prores',
    name: 'ProRes (Post-Production)',
    enabled: true,
    format: 'mov',
    outputPath: '',
    filenamePattern: 'prores_%Y-%m-%d_%H-%M-%S',
    encoding: {
      videoCodec: 'prores',
      videoBitrate: 0,
      videoCRF: 0,
      videoPreset: 'prores_hq',
      audioCodec: 'pcm',
      audioBitrate: 0,
      audioSampleRate: 48000,
      audioChannels: 2,
      useHardwareEncoding: false,
    },
    splitFile: null,
    metadata: {},
  },
};

/** Cloud storage destinations */
export interface CloudStorageConfig {
  provider: 'google-drive' | 'dropbox' | 'aws-s3' | 'azure-blob' | 'ftp';
  enabled: boolean;
  autoUpload: boolean;
  credentials: Record<string, string>;
  remotePath: string;
  deleteLocalAfterUpload: boolean;
}
