import { useState } from 'react';
import { X, ChevronDown } from 'lucide-react';
import styles from './StreamingQualityDialog.module.css';

// Video bitrate options
const VIDEO_BITRATES = [
  1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000,
  7000, 8000, 10000, 12000, 15000, 20000, 25000, 30000,
];

// Audio bitrate options
const AUDIO_BITRATES = [64, 96, 128, 160, 192, 224, 256, 320];

// Video formats
const VIDEO_FORMATS = ['H264', 'AV1', 'HEVC'];

// H264 Profiles
const H264_PROFILES = ['Baseline', 'Main', 'High'];

// H264 Levels
const H264_LEVELS = ['3.0', '3.1', '4.0', '4.1', '4.2', '5.0', '5.1', '5.2'];

// Encoder presets (for software encoding)
const ENCODER_PRESETS = [
  'ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow'
];

// NVENC presets (for hardware encoding)
const NVENC_PRESETS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'Low Latency', 'Low Latency HQ'];

// Aspect ratio options
const ASPECT_RATIOS = ['Original', '16:9', '4:3', '1:1', '9:16', '21:9'];

// Audio formats
const AUDIO_FORMATS = ['AAC', 'MP3'];

// Audio channel options
const AUDIO_CHANNELS = ['Master', 'Bus A', 'Bus B', 'Bus C', 'Bus D'];

// Keyframe frequency options (in seconds)
const KEYFRAME_OPTIONS = [1, 2, 3, 4, 5];

// Thread count options
const THREAD_OPTIONS = [1, 2, 4, 6, 8, 12, 16];

// Network buffer options (in seconds)
const BUFFER_OPTIONS = [5, 10, 15, 20, 30, 45, 60];

export interface StreamingQualitySettings {
  videoBitrate: number;
  encodeWidth: number;
  encodeHeight: number;
  audioBitrate: number;
  // Video settings
  videoSource: string;
  videoFormat: string;
  h264Profile: string;
  h264Level: string;
  encoderPreset: string;
  aspectRatio: string;
  // Audio settings
  audioFormat: string;
  audioChannels: string;
  // Shared settings
  keyframeFrequency: number;
  streamDelay: number;
  threads: number;
  networkBuffer: number;
  strictCBR: boolean;
  nalCBR: boolean;
  keyframeAligned: boolean;
}

interface StreamingQualityDialogProps {
  isOpen: boolean;
  settings: StreamingQualitySettings;
  useHardwareEncoder: boolean;
  onSave: (settings: StreamingQualitySettings) => void;
  onCancel: () => void;
}

export const DEFAULT_QUALITY_SETTINGS: StreamingQualitySettings = {
  videoBitrate: 2500,
  encodeWidth: 1280,
  encodeHeight: 720,
  audioBitrate: 128,
  videoSource: 'Output 1',
  videoFormat: 'H264',
  h264Profile: 'Baseline',
  h264Level: '3.1',
  encoderPreset: 'veryfast',
  aspectRatio: 'Original',
  audioFormat: 'AAC',
  audioChannels: 'Master',
  keyframeFrequency: 2,
  streamDelay: 0,
  threads: 4,
  networkBuffer: 20,
  strictCBR: false,
  nalCBR: false,
  keyframeAligned: false,
};

export function StreamingQualityDialog({
  isOpen,
  settings,
  useHardwareEncoder,
  onSave,
  onCancel,
}: StreamingQualityDialogProps) {
  const [localSettings, setLocalSettings] = useState<StreamingQualitySettings>(settings);

  const updateSetting = <K extends keyof StreamingQualitySettings>(
    key: K,
    value: StreamingQualitySettings[K]
  ) => {
    setLocalSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    onSave(localSettings);
  };

  if (!isOpen) return null;

  const presets = useHardwareEncoder ? NVENC_PRESETS : ENCODER_PRESETS;

  return (
    <div className={styles.overlay}>
      <div className={styles.dialog}>
        {/* Header */}
        <div className={styles.header}>
          <span className={styles.headerTitle}>Streaming Quality</span>
          <button className={styles.closeBtn} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* Top row: Bitrate, Size, Audio Bitrate */}
          <div className={styles.topRow}>
            <div className={styles.topField}>
              <label>Video Bit Rates</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.videoBitrate}
                  onChange={(e) => updateSetting('videoBitrate', parseInt(e.target.value))}
                >
                  {VIDEO_BITRATES.map((br) => (
                    <option key={br} value={br}>{br}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.topField}>
              <label>Encode Size</label>
              <div className={styles.sizeInputs}>
                <input
                  type="number"
                  value={localSettings.encodeWidth}
                  onChange={(e) => updateSetting('encodeWidth', parseInt(e.target.value) || 1280)}
                />
                <span>X</span>
                <input
                  type="number"
                  value={localSettings.encodeHeight}
                  onChange={(e) => updateSetting('encodeHeight', parseInt(e.target.value) || 720)}
                />
              </div>
            </div>
            <div className={styles.topField}>
              <label>Audio Bit Rate</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.audioBitrate}
                  onChange={(e) => updateSetting('audioBitrate', parseInt(e.target.value))}
                >
                  {AUDIO_BITRATES.map((br) => (
                    <option key={br} value={br}>{br}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
          </div>

          {/* Video Section */}
          <div className={styles.section}>
            <h3>Video</h3>
            <div className={styles.formRow}>
              <label>Source</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.videoSource}
                  onChange={(e) => updateSetting('videoSource', e.target.value)}
                >
                  <option value="Output 1">Output 1</option>
                  <option value="Output 2">Output 2</option>
                  <option value="Output 3">Output 3</option>
                  <option value="Output 4">Output 4</option>
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Format</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.videoFormat}
                  onChange={(e) => updateSetting('videoFormat', e.target.value)}
                >
                  {VIDEO_FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>{fmt}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Profile</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.h264Profile}
                  onChange={(e) => updateSetting('h264Profile', e.target.value)}
                >
                  {H264_PROFILES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Level</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.h264Level}
                  onChange={(e) => updateSetting('h264Level', e.target.value)}
                >
                  {H264_LEVELS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Preset</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.encoderPreset}
                  onChange={(e) => updateSetting('encoderPreset', e.target.value)}
                >
                  {presets.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Aspect Ratio / Crop</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.aspectRatio}
                  onChange={(e) => updateSetting('aspectRatio', e.target.value)}
                >
                  {ASPECT_RATIOS.map((ar) => (
                    <option key={ar} value={ar}>{ar}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
          </div>

          {/* Audio Section */}
          <div className={styles.section}>
            <h3>Audio</h3>
            <div className={styles.formRow}>
              <label>Format</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.audioFormat}
                  onChange={(e) => updateSetting('audioFormat', e.target.value)}
                >
                  {AUDIO_FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>{fmt}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Channels</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.audioChannels}
                  onChange={(e) => updateSetting('audioChannels', e.target.value)}
                >
                  {AUDIO_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>{ch}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
          </div>

          {/* Settings shared across all streams */}
          <div className={styles.section}>
            <h3>Settings shared across all streams</h3>
            <div className={styles.formRow}>
              <label>Keyframe Frequency</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.keyframeFrequency}
                  onChange={(e) => updateSetting('keyframeFrequency', parseInt(e.target.value))}
                >
                  {KEYFRAME_OPTIONS.map((kf) => (
                    <option key={kf} value={kf}>{kf} seconds</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Stream Delay</label>
              <div className={styles.inputWithUnit}>
                <input
                  type="number"
                  value={localSettings.streamDelay}
                  onChange={(e) => updateSetting('streamDelay', parseInt(e.target.value) || 0)}
                  min={0}
                />
                <span>seconds</span>
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Threads</label>
              <div className={styles.selectWrapper}>
                <select
                  value={localSettings.threads}
                  onChange={(e) => updateSetting('threads', parseInt(e.target.value))}
                >
                  {THREAD_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <ChevronDown size={12} />
              </div>
            </div>
            <div className={styles.formRow}>
              <label>Network Buffer</label>
              <div className={styles.inputWithUnit}>
                <div className={styles.selectWrapper}>
                  <select
                    value={localSettings.networkBuffer}
                    onChange={(e) => updateSetting('networkBuffer', parseInt(e.target.value))}
                  >
                    {BUFFER_OPTIONS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} />
                </div>
                <span>seconds</span>
              </div>
            </div>

            {/* Checkboxes row */}
            <div className={styles.checkboxRow}>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={localSettings.strictCBR}
                  onChange={(e) => updateSetting('strictCBR', e.target.checked)}
                />
                <span>Strict CBR</span>
              </label>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={localSettings.nalCBR}
                  onChange={(e) => updateSetting('nalCBR', e.target.checked)}
                />
                <span>NAL CBR</span>
              </label>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={localSettings.keyframeAligned}
                  onChange={(e) => updateSetting('keyframeAligned', e.target.checked)}
                />
                <span>Keyframe Aligned</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button className={styles.saveBtn} onClick={handleSave}>
            Save
          </button>
          <button className={styles.cancelBtn} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
