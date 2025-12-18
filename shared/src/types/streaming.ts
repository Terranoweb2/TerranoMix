/** Streaming platform types */
export type StreamingPlatform =
  | 'youtube'
  | 'twitch'
  | 'facebook'
  | 'vimeo'
  | 'instagram'
  | 'linkedin'
  | 'custom-rtmp'
  | 'custom-srt';

/** Streaming destination configuration */
export interface StreamingDestination {
  id: string;
  name: string;
  platform: StreamingPlatform;
  enabled: boolean;
  status: StreamingStatus;
  config: StreamingConfig;
  stats: StreamingStats;
}

/** Connection status */
export type StreamingStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'streaming'
  | 'error'
  | 'reconnecting';

/** Platform-specific configuration */
export type StreamingConfig =
  | YouTubeConfig
  | TwitchConfig
  | FacebookConfig
  | CustomRTMPConfig
  | CustomSRTConfig;

export interface YouTubeConfig {
  platform: 'youtube';
  streamKey: string;
  serverUrl: string;
  backupServerUrl?: string;
  lowLatencyMode: boolean;
  ultraLowLatencyMode: boolean;
}

export interface TwitchConfig {
  platform: 'twitch';
  streamKey: string;
  serverUrl: string;
  vodcastMode: boolean;
}

export interface FacebookConfig {
  platform: 'facebook';
  streamKey: string;
  serverUrl: string;
  persistentStream: boolean;
}

export interface CustomRTMPConfig {
  platform: 'custom-rtmp';
  serverUrl: string;
  streamKey?: string;
  username?: string;
  password?: string;
}

export interface CustomSRTConfig {
  platform: 'custom-srt';
  serverUrl: string;
  port: number;
  streamId?: string;
  latency: number; // ms
  passphrase?: string;
}

/** Streaming statistics */
export interface StreamingStats {
  bitrate: number; // kbps
  targetBitrate: number;
  fps: number;
  droppedFrames: number;
  totalFrames: number;
  byteSent: number;
  duration: number; // seconds
  latency: number; // ms
  bufferSize: number; // ms
  reconnects: number;
  lastError?: string;
}

/** Output encoding settings */
export interface EncodingSettings {
  videoCodec: 'h264' | 'h265' | 'av1';
  videoBitrate: number; // kbps
  videoBitrateMode: 'cbr' | 'vbr' | 'crf';
  videoPreset: VideoPreset;
  keyframeInterval: number; // seconds
  bFrames: number;

  audioCodec: 'aac' | 'opus';
  audioBitrate: number; // kbps
  audioSampleRate: 44100 | 48000;
  audioChannels: 1 | 2;
}

export type VideoPreset =
  | 'ultrafast'
  | 'superfast'
  | 'veryfast'
  | 'faster'
  | 'fast'
  | 'medium'
  | 'slow'
  | 'slower'
  | 'veryslow';

/** Stream output profile */
export interface OutputProfile {
  id: string;
  name: string;
  width: number;
  height: number;
  frameRate: number;
  encoding: EncodingSettings;
}

/** Default streaming profiles */
export const DEFAULT_OUTPUT_PROFILES: OutputProfile[] = [
  {
    id: 'youtube-1080p',
    name: 'YouTube 1080p60',
    width: 1920,
    height: 1080,
    frameRate: 60,
    encoding: {
      videoCodec: 'h264',
      videoBitrate: 6000,
      videoBitrateMode: 'cbr',
      videoPreset: 'veryfast',
      keyframeInterval: 2,
      bFrames: 2,
      audioCodec: 'aac',
      audioBitrate: 160,
      audioSampleRate: 48000,
      audioChannels: 2,
    },
  },
  {
    id: 'twitch-1080p',
    name: 'Twitch 1080p60',
    width: 1920,
    height: 1080,
    frameRate: 60,
    encoding: {
      videoCodec: 'h264',
      videoBitrate: 6000,
      videoBitrateMode: 'cbr',
      videoPreset: 'veryfast',
      keyframeInterval: 2,
      bFrames: 2,
      audioCodec: 'aac',
      audioBitrate: 160,
      audioSampleRate: 48000,
      audioChannels: 2,
    },
  },
  {
    id: 'low-bandwidth',
    name: 'Low Bandwidth 720p30',
    width: 1280,
    height: 720,
    frameRate: 30,
    encoding: {
      videoCodec: 'h264',
      videoBitrate: 2500,
      videoBitrateMode: 'cbr',
      videoPreset: 'fast',
      keyframeInterval: 2,
      bFrames: 2,
      audioCodec: 'aac',
      audioBitrate: 128,
      audioSampleRate: 44100,
      audioChannels: 2,
    },
  },
];

/** Streaming server endpoints */
export const STREAMING_SERVERS: Record<StreamingPlatform, string[]> = {
  youtube: [
    'rtmp://a.rtmp.youtube.com/live2',
    'rtmp://b.rtmp.youtube.com/live2',
  ],
  twitch: [
    'rtmp://live.twitch.tv/app',
    'rtmp://live-cdg.twitch.tv/app',
    'rtmp://live-fra.twitch.tv/app',
  ],
  facebook: [
    'rtmps://live-api-s.facebook.com:443/rtmp/',
  ],
  vimeo: [
    'rtmps://rtmp-global.cloud.vimeo.com:443/live',
  ],
  instagram: [],
  linkedin: [],
  'custom-rtmp': [],
  'custom-srt': [],
};
