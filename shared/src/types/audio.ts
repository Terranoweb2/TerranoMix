/** Audio channel configuration */
export interface AudioChannel {
  id: string;
  name: string;
  sourceId: string;
  enabled: boolean;
  muted: boolean;
  solo: boolean;
  volume: number; // 0-1 (linear), displayed as dB
  pan: number; // -1 (left) to 1 (right)
  delay: number; // ms
  meter: AudioMeter;
  effects: AudioEffect[];
}

/** Audio meter readings */
export interface AudioMeter {
  left: number; // dB
  right: number; // dB
  peakLeft: number; // dB
  peakRight: number; // dB
  clipping: boolean;
}

/** Audio effect types */
export type AudioEffectType =
  | 'eq'
  | 'compressor'
  | 'limiter'
  | 'noise-gate'
  | 'reverb'
  | 'delay'
  | 'gain'
  | 'high-pass'
  | 'low-pass';

/** Base audio effect */
export interface AudioEffect {
  id: string;
  type: AudioEffectType;
  enabled: boolean;
  settings: AudioEffectSettings;
}

/** Effect-specific settings */
export type AudioEffectSettings =
  | EQSettings
  | CompressorSettings
  | LimiterSettings
  | NoiseGateSettings
  | ReverbSettings
  | GainSettings
  | FilterSettings;

/** Parametric EQ settings */
export interface EQSettings {
  type: 'eq';
  bands: EQBand[];
}

export interface EQBand {
  frequency: number; // Hz
  gain: number; // dB (-24 to +24)
  q: number; // 0.1 to 10
  type: 'lowshelf' | 'highshelf' | 'peaking' | 'lowpass' | 'highpass';
}

/** Compressor settings */
export interface CompressorSettings {
  type: 'compressor';
  threshold: number; // dB
  ratio: number; // 1:1 to 20:1
  attack: number; // ms
  release: number; // ms
  knee: number; // dB
  makeupGain: number; // dB
}

/** Limiter settings */
export interface LimiterSettings {
  type: 'limiter';
  threshold: number; // dB
  release: number; // ms
}

/** Noise gate settings */
export interface NoiseGateSettings {
  type: 'noise-gate';
  threshold: number; // dB
  attack: number; // ms
  hold: number; // ms
  release: number; // ms
}

/** Reverb settings */
export interface ReverbSettings {
  type: 'reverb';
  roomSize: number; // 0-1
  damping: number; // 0-1
  wetLevel: number; // 0-1
  dryLevel: number; // 0-1
}

/** Gain settings */
export interface GainSettings {
  type: 'gain';
  gain: number; // dB
}

/** Filter settings (high/low pass) */
export interface FilterSettings {
  type: 'high-pass' | 'low-pass';
  frequency: number; // Hz
  q: number;
}

/** Audio mixer configuration */
export interface AudioMixer {
  masterVolume: number;
  masterMuted: boolean;
  channels: AudioChannel[];
  monitoringEnabled: boolean;
  monitoringVolume: number;
  autoMixEnabled: boolean;
}

/** Audio device */
export interface AudioDevice {
  id: string;
  name: string;
  type: 'input' | 'output';
  channels: number;
  sampleRate: number;
  isDefault: boolean;
}

/** Volume utilities */
export const volumeUtils = {
  /** Convert linear (0-1) to dB */
  linearToDb: (linear: number): number => {
    if (linear <= 0) return -Infinity;
    return 20 * Math.log10(linear);
  },

  /** Convert dB to linear (0-1) */
  dbToLinear: (db: number): number => {
    if (db <= -60) return 0;
    return Math.pow(10, db / 20);
  },

  /** Format dB for display */
  formatDb: (db: number): string => {
    if (db <= -60) return '-∞';
    return `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;
  },
};

/** Default EQ preset */
export const DEFAULT_EQ_BANDS: EQBand[] = [
  { frequency: 80, gain: 0, q: 0.7, type: 'lowshelf' },
  { frequency: 250, gain: 0, q: 1.4, type: 'peaking' },
  { frequency: 1000, gain: 0, q: 1.4, type: 'peaking' },
  { frequency: 4000, gain: 0, q: 1.4, type: 'peaking' },
  { frequency: 12000, gain: 0, q: 0.7, type: 'highshelf' },
];
