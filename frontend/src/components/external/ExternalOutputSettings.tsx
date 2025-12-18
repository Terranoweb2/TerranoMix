import { useState } from 'react';
import { X, ChevronDown } from 'lucide-react';
import styles from './ExternalOutputSettings.module.css';

// Frame rate options
const FRAME_RATES = [
  { value: '23.976', label: 'Film 23.976p' },
  { value: '24', label: 'Film 24p' },
  { value: '25', label: 'PAL 25p' },
  { value: '29.97', label: 'NTSC 29.97p' },
  { value: '30', label: '30p' },
  { value: '50i', label: 'PAL 50i' },
  { value: '59.94i', label: 'NTSC 59.94i' },
  { value: '50', label: '50p' },
  { value: '59.94', label: 'NTSC 59.94p' },
  { value: '60', label: '60p' },
];

// Output size options
const OUTPUT_SIZES = [
  { value: '720x480', label: '720x480 (NTSC)' },
  { value: '720x576', label: '720x576 (PAL)' },
  { value: '1280x720', label: '1280x720 (720p)' },
  { value: '1920x1080', label: '1920x1080 (1080p)' },
  { value: '3840x2160', label: '3840x2160 (4K)' },
];

// Audio channel options
const AUDIO_CHANNELS = [
  { value: 'master', label: 'Master' },
  { value: 'busA', label: 'Bus A' },
  { value: 'busB', label: 'Bus B' },
  { value: 'busC', label: 'Bus C' },
  { value: 'busD', label: 'Bus D' },
];

// Alpha channel options (for Key/Fill output support)
const ALPHA_CHANNELS = [
  { value: 'none', label: 'None' },
  { value: 'straight', label: 'Straight' },
  { value: 'premultiplied', label: 'Premultiplied' },
];

export interface ExternalOutputConfig {
  enabled: boolean;
  vmixVideoStreaming: boolean;
  externalRenderer: boolean;
  useStreamingSettings: boolean;
  useDisplaySettings: boolean;
  frameRate: string;
  outputSize: string;
  device: string;
  port: string;
  audioChannels: string;
  alphaChannel: string;
  audioDelay: number;
}

export const DEFAULT_EXTERNAL_CONFIG: ExternalOutputConfig = {
  enabled: false,
  vmixVideoStreaming: true,
  externalRenderer: false,
  useStreamingSettings: false,
  useDisplaySettings: false,
  frameRate: '29.97',
  outputSize: '1920x1080',
  device: 'none',
  port: 'default',
  audioChannels: 'master',
  alphaChannel: 'premultiplied',
  audioDelay: 0,
};

interface ExternalOutputSettingsProps {
  isOpen: boolean;
  config: ExternalOutputConfig;
  config2: ExternalOutputConfig;
  onSave: (config: ExternalOutputConfig, config2: ExternalOutputConfig) => void;
  onClose: () => void;
}

export function ExternalOutputSettings({
  isOpen,
  config,
  config2,
  onSave,
  onClose,
}: ExternalOutputSettingsProps) {
  const [activeTab, setActiveTab] = useState<'external' | 'external2'>('external');
  const [localConfig, setLocalConfig] = useState<ExternalOutputConfig>(config);
  const [localConfig2, setLocalConfig2] = useState<ExternalOutputConfig>(config2);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const currentConfig = activeTab === 'external' ? localConfig : localConfig2;
  const setCurrentConfig = activeTab === 'external' ? setLocalConfig : setLocalConfig2;

  const updateConfig = (updates: Partial<ExternalOutputConfig>) => {
    setCurrentConfig((prev) => ({ ...prev, ...updates }));
  };

  const handleSave = () => {
    onSave(localConfig, localConfig2);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.dialog}>
        {/* Header */}
        <div className={styles.header}>
          <span className={styles.headerTitle}>External Output / NDI Settings</span>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Sidebar */}
        <div className={styles.body}>
          <div className={styles.sidebar}>
            <div className={styles.sidebarItem}>Display</div>
            <div className={styles.sidebarItem}>Outputs</div>
            <div className={styles.sidebarItem}>Options</div>
            <div className={styles.sidebarItem}>Performance</div>
            <div className={styles.sidebarItem}>Decoders</div>
            <div className={styles.sidebarItem}>Recording</div>
            <div className={`${styles.sidebarItem} ${styles.active}`}>External Output / NDI</div>
            <div className={styles.sidebarItem}>Audio</div>
            <div className={styles.sidebarItem}>Audio Outputs</div>
            <div className={styles.sidebarItem}>Web Controller</div>
            <div className={styles.sidebarItem}>Tally Lights</div>
            <div className={styles.sidebarItem}>Shortcuts</div>
          </div>

          {/* Content */}
          <div className={styles.content}>
            {/* Tabs */}
            <div className={styles.tabs}>
              <button
                className={`${styles.tab} ${activeTab === 'external' ? styles.active : ''}`}
                onClick={() => setActiveTab('external')}
              >
                External
              </button>
              <button
                className={`${styles.tab} ${activeTab === 'external2' ? styles.active : ''}`}
                onClick={() => setActiveTab('external2')}
              >
                External 2
              </button>
            </div>

            {/* Settings Form */}
            <div className={styles.form}>
              {/* Checkboxes rows */}
              <div className={styles.checkboxRow}>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={currentConfig.vmixVideoStreaming}
                    onChange={(e) => updateConfig({ vmixVideoStreaming: e.target.checked })}
                  />
                  <span>vMix Video / Streaming</span>
                </label>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={currentConfig.externalRenderer}
                    onChange={(e) => updateConfig({ externalRenderer: e.target.checked })}
                  />
                  <span>External Renderer</span>
                </label>
              </div>
              <div className={styles.checkboxRow}>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={currentConfig.useStreamingSettings}
                    onChange={(e) => updateConfig({ useStreamingSettings: e.target.checked })}
                  />
                  <span>Use Streaming Settings</span>
                </label>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={currentConfig.useDisplaySettings}
                    onChange={(e) => updateConfig({ useDisplaySettings: e.target.checked })}
                  />
                  <span>Use Display Settings</span>
                </label>
              </div>

              {/* Frame Rate */}
              <div className={styles.formRow}>
                <label>Frame Rate:</label>
                <div className={styles.dualSelect}>
                  <div className={styles.selectWrapper}>
                    <select
                      value={currentConfig.frameRate}
                      onChange={(e) => updateConfig({ frameRate: e.target.value })}
                    >
                      {FRAME_RATES.map((fr) => (
                        <option key={fr.value} value={fr.value}>
                          {fr.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={12} />
                  </div>
                  <div className={styles.selectWrapper}>
                    <select
                      value={currentConfig.frameRate}
                      onChange={(e) => updateConfig({ frameRate: e.target.value })}
                    >
                      {FRAME_RATES.map((fr) => (
                        <option key={fr.value} value={fr.value}>
                          {fr.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={12} />
                  </div>
                </div>
              </div>

              {/* Output Size */}
              <div className={styles.formRow}>
                <label>Output Size:</label>
                <div className={styles.dualSelect}>
                  <div className={styles.selectWrapper}>
                    <select
                      value={currentConfig.outputSize}
                      onChange={(e) => updateConfig({ outputSize: e.target.value })}
                    >
                      {OUTPUT_SIZES.map((size) => (
                        <option key={size.value} value={size.value}>
                          {size.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={12} />
                  </div>
                  <div className={styles.selectWrapper}>
                    <select
                      value={currentConfig.outputSize}
                      onChange={(e) => updateConfig({ outputSize: e.target.value })}
                    >
                      {OUTPUT_SIZES.map((size) => (
                        <option key={size.value} value={size.value}>
                          {size.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={12} />
                  </div>
                </div>
              </div>

              {/* Device */}
              <div className={styles.formRow}>
                <label>Device:</label>
                <div className={styles.selectWrapper}>
                  <select
                    value={currentConfig.device}
                    onChange={(e) => updateConfig({ device: e.target.value })}
                  >
                    <option value="none">None</option>
                    <option value="decklink">Blackmagic DeckLink</option>
                    <option value="aja">AJA</option>
                    <option value="intensity">Intensity Pro</option>
                  </select>
                  <ChevronDown size={12} />
                </div>
              </div>

              {/* Port */}
              <div className={styles.formRow}>
                <label>Port:</label>
                <div className={styles.selectWrapper}>
                  <select
                    value={currentConfig.port}
                    onChange={(e) => updateConfig({ port: e.target.value })}
                  >
                    <option value="default">Default</option>
                    <option value="hdmi">HDMI</option>
                    <option value="sdi">SDI</option>
                    <option value="component">Component</option>
                  </select>
                  <ChevronDown size={12} />
                </div>
              </div>

              {/* Audio Channels */}
              <div className={styles.formRow}>
                <label>Audio Channels:</label>
                <div className={styles.selectWrapper}>
                  <select
                    value={currentConfig.audioChannels}
                    onChange={(e) => updateConfig({ audioChannels: e.target.value })}
                  >
                    {AUDIO_CHANNELS.map((ch) => (
                      <option key={ch.value} value={ch.value}>
                        {ch.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={12} />
                </div>
              </div>

              {/* Alpha Channel */}
              <div className={styles.formRow}>
                <label>Alpha Channel:</label>
                <div className={styles.selectWrapper}>
                  <select
                    value={currentConfig.alphaChannel}
                    onChange={(e) => updateConfig({ alphaChannel: e.target.value })}
                  >
                    {ALPHA_CHANNELS.map((ac) => (
                      <option key={ac.value} value={ac.value}>
                        {ac.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={12} />
                </div>
              </div>

              {/* Audio Delay */}
              <div className={styles.formRow}>
                <label>Audio Delay:</label>
                <div className={styles.inputWithHelp}>
                  <input
                    type="number"
                    value={currentConfig.audioDelay}
                    onChange={(e) => updateConfig({ audioDelay: parseInt(e.target.value) || 0 })}
                    min={0}
                    className={styles.numberInput}
                  />
                  <span className={styles.helpText}>
                    This sets a delay on the audio input in milliseconds. For example if
                    the audio is earlier than the video by 200ms, type in 200 here
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            <button className={styles.footerBtn}>Import</button>
            <button className={styles.footerBtn}>Export</button>
            <button className={styles.footerBtn}>Default</button>
          </div>
          <div className={styles.footerCenter}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={showAdvanced}
                onChange={(e) => setShowAdvanced(e.target.checked)}
              />
              <span>Show Advanced Settings</span>
            </label>
          </div>
          <div className={styles.footerRight}>
            <button className={styles.okBtn} onClick={handleSave}>
              OK
            </button>
            <button className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
