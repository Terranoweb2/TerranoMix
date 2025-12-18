import { useState } from 'react';
import {
  Settings,
  FolderOpen,
  Monitor,
  X,
  ChevronDown,
  HardDrive,
  Film,
} from 'lucide-react';
import styles from './RecordingSettings.module.css';

export interface RecordingConfig {
  outputPath: string;
  format: 'mp4' | 'mkv' | 'mov' | 'webm';
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  quality: 'low' | 'medium' | 'high' | 'lossless';
  encoder: 'x264' | 'nvenc' | 'qsv';
}

interface RecordingSettingsProps {
  config: RecordingConfig;
  onUpdateConfig: (config: Partial<RecordingConfig>) => void;
  onSelectFolder: () => void;
  onClose: () => void;
}

const RESOLUTION_PRESETS = [
  { label: '1080p', width: 1920, height: 1080 },
  { label: '720p', width: 1280, height: 720 },
  { label: '1440p', width: 2560, height: 1440 },
  { label: '4K', width: 3840, height: 2160 },
];

const FPS_OPTIONS = [24, 30, 60];

const QUALITY_PRESETS = [
  { value: 'low', label: 'Low', description: 'Smaller file size' },
  { value: 'medium', label: 'Medium', description: 'Balanced' },
  { value: 'high', label: 'High', description: 'Best quality' },
  { value: 'lossless', label: 'Lossless', description: 'No compression' },
];

const FORMAT_OPTIONS = [
  { value: 'mp4', label: 'MP4', description: 'Most compatible' },
  { value: 'mkv', label: 'MKV', description: 'Best for editing' },
  { value: 'mov', label: 'MOV', description: 'Apple compatible' },
  { value: 'webm', label: 'WebM', description: 'Web optimized' },
];

const ENCODER_OPTIONS = [
  { value: 'x264', label: 'Software (x264)', description: 'CPU encoding' },
  { value: 'nvenc', label: 'NVIDIA NVENC', description: 'GPU encoding' },
  { value: 'qsv', label: 'Intel QuickSync', description: 'iGPU encoding' },
];

export function RecordingSettings({
  config,
  onUpdateConfig,
  onSelectFolder,
  onClose,
}: RecordingSettingsProps) {
  const [activeTab, setActiveTab] = useState<'output' | 'video' | 'audio'>('output');

  const estimatedFileSize = (): string => {
    const bitrateKbps = config.videoBitrate + config.audioBitrate;
    const bytesPerSecond = (bitrateKbps * 1000) / 8;
    const bytesPerHour = bytesPerSecond * 3600;
    const gbPerHour = bytesPerHour / (1024 * 1024 * 1024);
    return `~${gbPerHour.toFixed(1)} GB/hour`;
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>
            <Film size={20} />
            Recording Settings
          </h2>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'output' ? styles.active : ''}`}
            onClick={() => setActiveTab('output')}
          >
            <FolderOpen size={16} />
            Output
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'video' ? styles.active : ''}`}
            onClick={() => setActiveTab('video')}
          >
            <Monitor size={16} />
            Video
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'audio' ? styles.active : ''}`}
            onClick={() => setActiveTab('audio')}
          >
            <Settings size={16} />
            Audio
          </button>
        </div>

        <div className={styles.content}>
          {activeTab === 'output' && (
            <div className={styles.outputTab}>
              <div className={styles.settingsSection}>
                <h3>
                  <FolderOpen size={16} />
                  Output Location
                </h3>

                <div className={styles.formGroup}>
                  <label>Recording Path</label>
                  <div className={styles.pathInput}>
                    <input
                      type="text"
                      value={config.outputPath}
                      onChange={(e) => onUpdateConfig({ outputPath: e.target.value })}
                      placeholder="Select output folder..."
                      readOnly
                    />
                    <button onClick={onSelectFolder} className={styles.browseButton}>
                      <FolderOpen size={16} />
                      Browse
                    </button>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>File Format</label>
                  <div className={styles.formatGrid}>
                    {FORMAT_OPTIONS.map((format) => (
                      <button
                        key={format.value}
                        className={`${styles.formatButton} ${
                          config.format === format.value ? styles.selected : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ format: format.value as RecordingConfig['format'] })
                        }
                      >
                        <span className={styles.formatLabel}>{format.label}</span>
                        <span className={styles.formatDesc}>{format.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.settingsSection}>
                <h3>
                  <HardDrive size={16} />
                  Quality Preset
                </h3>

                <div className={styles.qualityGrid}>
                  {QUALITY_PRESETS.map((quality) => (
                    <button
                      key={quality.value}
                      className={`${styles.qualityButton} ${
                        config.quality === quality.value ? styles.selected : ''
                      }`}
                      onClick={() =>
                        onUpdateConfig({ quality: quality.value as RecordingConfig['quality'] })
                      }
                    >
                      <span className={styles.qualityLabel}>{quality.label}</span>
                      <span className={styles.qualityDesc}>{quality.description}</span>
                    </button>
                  ))}
                </div>

                <div className={styles.estimatedSize}>
                  <HardDrive size={14} />
                  <span>Estimated file size: {estimatedFileSize()}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'video' && (
            <div className={styles.videoTab}>
              <div className={styles.settingsSection}>
                <h3>Resolution</h3>

                <div className={styles.formGroup}>
                  <div className={styles.resolutionButtons}>
                    {RESOLUTION_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        className={`${styles.presetButton} ${
                          config.width === preset.width && config.height === preset.height
                            ? styles.selected
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ width: preset.width, height: preset.height })
                        }
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Width</label>
                    <input
                      type="number"
                      value={config.width}
                      onChange={(e) => onUpdateConfig({ width: parseInt(e.target.value) || 1920 })}
                      min={640}
                      max={7680}
                    />
                  </div>
                  <span className={styles.divider}>x</span>
                  <div className={styles.formGroup}>
                    <label>Height</label>
                    <input
                      type="number"
                      value={config.height}
                      onChange={(e) => onUpdateConfig({ height: parseInt(e.target.value) || 1080 })}
                      min={360}
                      max={4320}
                    />
                  </div>
                </div>
              </div>

              <div className={styles.settingsSection}>
                <h3>Frame Rate</h3>

                <div className={styles.fpsButtons}>
                  {FPS_OPTIONS.map((fps) => (
                    <button
                      key={fps}
                      className={`${styles.presetButton} ${
                        config.fps === fps ? styles.selected : ''
                      }`}
                      onClick={() => onUpdateConfig({ fps })}
                    >
                      {fps} FPS
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.settingsSection}>
                <h3>Encoder</h3>

                <div className={styles.selectWrapper}>
                  <select
                    value={config.encoder}
                    onChange={(e) =>
                      onUpdateConfig({ encoder: e.target.value as RecordingConfig['encoder'] })
                    }
                  >
                    {ENCODER_OPTIONS.map((enc) => (
                      <option key={enc.value} value={enc.value}>
                        {enc.label} - {enc.description}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className={styles.settingsSection}>
                <h3>Video Bitrate</h3>

                <div className={styles.sliderGroup}>
                  <input
                    type="range"
                    min={1000}
                    max={50000}
                    step={500}
                    value={config.videoBitrate}
                    onChange={(e) => onUpdateConfig({ videoBitrate: parseInt(e.target.value) })}
                    className={styles.slider}
                  />
                  <span className={styles.sliderValue}>{config.videoBitrate} kbps</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className={styles.audioTab}>
              <div className={styles.settingsSection}>
                <h3>Audio Bitrate</h3>

                <div className={styles.selectWrapper}>
                  <select
                    value={config.audioBitrate}
                    onChange={(e) => onUpdateConfig({ audioBitrate: parseInt(e.target.value) })}
                  >
                    <option value="128">128 kbps (Standard)</option>
                    <option value="192">192 kbps (Good)</option>
                    <option value="256">256 kbps (High)</option>
                    <option value="320">320 kbps (Best)</option>
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className={styles.settingsSection}>
                <h3>Audio Tracks</h3>
                <p className={styles.infoText}>
                  All audio sources will be mixed into a single stereo track.
                  Separate track recording coming soon.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
