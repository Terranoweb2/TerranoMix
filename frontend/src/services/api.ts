// API service for communicating with the backend

// In production, use the current host; in development, use localhost:3001
const getApiBaseUrl = (): string => {
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:3001/api';
  }
  // In production, API is proxied through NGINX on /api
  return `${window.location.origin}/api`;
};

const API_BASE_URL = getApiBaseUrl();

// Types
export interface StreamingDestination {
  id: string;
  name: string;
  platform: 'youtube' | 'twitch' | 'facebook' | 'custom';
  serverUrl: string;
  streamKey: string;
  enabled: boolean;
  status: 'disconnected' | 'connecting' | 'connected' | 'streaming' | 'error';
  errorMessage?: string;
}

export interface StreamingSettings {
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  preset: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium';
  keyframeInterval: number;
}

export interface StreamStats {
  fps: number;
  bitrate: number;
  droppedFrames: number;
  totalFrames: number;
  time: string;
  speed: string;
}

export interface RecordingConfig {
  outputPath: string;
  format: string;
  quality: string;
  filenamePattern: string;
}

export interface RecordingSession {
  id: string;
  configId: string;
  startTime: Date;
  duration: number;
  fileSize: number;
  filePath: string;
  status: 'recording' | 'paused' | 'stopped' | 'error';
}

export interface FFmpegStatus {
  installed: boolean;
  version: string | null;
  isStreaming: boolean;
  isRecording: boolean;
}

// Generic fetch helper
async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `API error: ${response.status}`);
  }

  return response.json();
}

// Streaming API
export const streamingApi = {
  // Check FFmpeg status
  getFFmpegStatus: () => fetchApi<FFmpegStatus>('/streaming/ffmpeg-status'),

  // Settings
  getSettings: () => fetchApi<StreamingSettings>('/streaming/settings'),
  updateSettings: (settings: Partial<StreamingSettings>) =>
    fetchApi<StreamingSettings>('/streaming/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  // Platform presets
  getPlatformPreset: (platform: string) =>
    fetchApi<Partial<StreamingSettings>>(`/streaming/presets/${platform}`),
  getServers: (platform: string) =>
    fetchApi<{ name: string; url: string }[]>(`/streaming/servers/${platform}`),

  // Destinations
  getDestinations: () => fetchApi<StreamingDestination[]>('/streaming/destinations'),
  addDestination: (dest: Omit<StreamingDestination, 'id' | 'status'>) =>
    fetchApi<StreamingDestination>('/streaming/destinations', {
      method: 'POST',
      body: JSON.stringify(dest),
    }),
  updateDestination: (id: string, updates: Partial<StreamingDestination>) =>
    fetchApi<StreamingDestination>(`/streaming/destinations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  deleteDestination: (id: string) =>
    fetchApi<void>(`/streaming/destinations/${id}`, { method: 'DELETE' }),

  // Streaming control
  start: (inputPath: string, destinationIds?: string[]) =>
    fetchApi<{ success: boolean; message: string }>('/streaming/start', {
      method: 'POST',
      body: JSON.stringify({ inputPath, destinationIds }),
    }),
  stop: () =>
    fetchApi<{ success: boolean; message: string }>('/streaming/stop', {
      method: 'POST',
    }),
  getStats: () =>
    fetchApi<{ isStreaming: boolean } & StreamStats>('/streaming/stats'),

  // Test connection
  testConnection: (serverUrl: string, streamKey: string) =>
    fetchApi<{ success: boolean; latency?: number; error?: string }>(
      '/streaming/test-connection',
      {
        method: 'POST',
        body: JSON.stringify({ serverUrl, streamKey }),
      }
    ),
};

// Recording API
export const recordingApi = {
  // Config
  getConfig: () => fetchApi<RecordingConfig>('/recording/config'),
  updateConfig: (config: Partial<RecordingConfig>) =>
    fetchApi<RecordingConfig>('/recording/config', {
      method: 'PUT',
      body: JSON.stringify(config),
    }),

  // Control
  start: () => fetchApi<RecordingSession>('/recording/start', { method: 'POST' }),
  stop: () => fetchApi<RecordingSession>('/recording/stop', { method: 'POST' }),
  pause: () => fetchApi<RecordingSession>('/recording/pause', { method: 'POST' }),
  resume: () => fetchApi<RecordingSession>('/recording/resume', { method: 'POST' }),

  // Status
  getStatus: () =>
    fetchApi<{
      isRecording: boolean;
      isPaused?: boolean;
      session?: RecordingSession;
    }>('/recording/status'),

  // History
  getHistory: () => fetchApi<RecordingSession[]>('/recording/history'),

  // Formats and presets
  getFormats: () =>
    fetchApi<{ id: string; name: string; extension: string; recommended: boolean }[]>(
      '/recording/formats'
    ),
  getQualityPresets: () =>
    fetchApi<{ id: string; name: string; bitrate: number; resolution: string }[]>(
      '/recording/quality-presets'
    ),
};

// Sources API
export const sourcesApi = {
  getAll: () => fetchApi<unknown[]>('/sources'),
  add: (source: unknown) =>
    fetchApi<unknown>('/sources', {
      method: 'POST',
      body: JSON.stringify(source),
    }),
  update: (id: string, updates: unknown) =>
    fetchApi<unknown>(`/sources/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  delete: (id: string) => fetchApi<void>(`/sources/${id}`, { method: 'DELETE' }),
};
