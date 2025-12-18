import { useState, useEffect, useRef } from 'react';
import { Settings, ChevronDown, List, Grid, LayoutGrid, Eye } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useStreaming } from '../../hooks/useStreaming';
import { ExternalOutputSettings, DEFAULT_EXTERNAL_CONFIG, type ExternalOutputConfig } from '../external/ExternalOutputSettings';
import styles from './BottomControlBar.module.css';

// External output source options (for dropdown menu)
const EXTERNAL_SOURCES = [
  { value: 'output', label: 'Output' },
  { value: 'preview', label: 'Preview' },
  { value: 'multiview', label: 'MultiView' },
  { value: 'multiview2', label: 'MultiView2' },
  { value: 'replay', label: 'Replay' },
  { value: 'mix1', label: 'Mix1' },
  { value: 'input1', label: 'Input1' },
  { value: 'input2', label: 'Input2' },
];

interface BottomControlBarProps {
  onAddInput: () => void;
}

export function BottomControlBar({ onAddInput }: BottomControlBarProps) {
  const {
    isRecording,
    isStreaming,
    startRecording,
    stopRecording,
    setShowStreamSettings,
    setShowRecordingSettings,
    streamingDestinations,
    recordingConfig,
    streamStats,
  } = useAppStore();

  // Use the streaming hook for actual streaming functionality
  const { startStreaming, stopStreaming } = useStreaming();

  const [fps, setFps] = useState(30);
  const [renderTime, setRenderTime] = useState(1);
  const [gpuMem, setGpuMem] = useState(2);
  const [cpuUsage, setCpuUsage] = useState(0);
  const [totalUsage, setTotalUsage] = useState(11);

  // External output state
  const [showExternalSettings, setShowExternalSettings] = useState(false);
  const [showExternalMenu, setShowExternalMenu] = useState(false);
  const [externalEnabled, setExternalEnabled] = useState(false);
  const [externalSource, setExternalSource] = useState('output');
  const [externalConfig, setExternalConfig] = useState<ExternalOutputConfig>(DEFAULT_EXTERNAL_CONFIG);
  const [externalConfig2, setExternalConfig2] = useState<ExternalOutputConfig>(DEFAULT_EXTERNAL_CONFIG);
  const externalMenuRef = useRef<HTMLDivElement>(null);

  // Stream menu state
  const [showStreamMenu, setShowStreamMenu] = useState(false);
  const streamMenuRef = useRef<HTMLDivElement>(null);

  // Simulate performance stats
  useEffect(() => {
    const interval = setInterval(() => {
      setFps(28 + Math.random() * 4);
      setRenderTime(1 + Math.random() * 2);
      setGpuMem(2 + Math.random() * 1);
      setCpuUsage(Math.random() * 5);
      setTotalUsage(10 + Math.random() * 5);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (externalMenuRef.current && !externalMenuRef.current.contains(event.target as Node)) {
        setShowExternalMenu(false);
      }
      if (streamMenuRef.current && !streamMenuRef.current.contains(event.target as Node)) {
        setShowStreamMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasDestinations = streamingDestinations.some((d) => d.enabled);
  const hasOutputPath = recordingConfig.outputPath !== '';

  const handleRecordStart = () => {
    if (hasOutputPath) {
      startRecording();
    } else {
      setShowRecordingSettings(true);
    }
  };

  const handleStreamStart = () => {
    if (hasDestinations) {
      startStreaming();
    } else {
      setShowStreamSettings(true);
    }
  };

  return (
    <div className={styles.bottomBarContainer}>
      {/* Main Control Bar */}
      <div className={styles.bottomBar}>
        {/* Left side - Add Input */}
        <div className={styles.leftSection}>
          <button className={styles.addInputBtn} onClick={onAddInput}>
            Ajouter une entrée
            <ChevronDown size={10} />
          </button>
          <button className={styles.settingsBtn}>
            <Settings size={12} />
          </button>
        </div>

        {/* Recording Section */}
        <div className={styles.buttonGroup}>
          <span className={styles.groupLabel}>Record</span>
          <button
            className={styles.settingsBtn}
            onClick={() => setShowRecordingSettings(true)}
          >
            <Settings size={12} />
          </button>
          <button
            className={styles.actionBtn}
            onClick={() => setShowRecordingSettings(true)}
          >
            Setup
          </button>
          <button
            className={`${styles.actionBtn} ${isRecording ? styles.stopBtn : ''}`}
            onClick={isRecording ? stopRecording : handleRecordStart}
          >
            {isRecording ? 'Stop' : 'Start'}
          </button>
        </div>

        {/* External Section */}
        <div className={styles.buttonGroup}>
          <span className={styles.groupLabel}>External</span>
          <button
            className={styles.settingsBtn}
            onClick={() => setShowExternalSettings(true)}
          >
            <Settings size={12} />
          </button>
          <div className={styles.dropdownContainer} ref={externalMenuRef}>
            <button
              className={`${styles.actionBtn} ${externalEnabled ? styles.stopBtn : ''}`}
              onClick={() => setExternalEnabled(!externalEnabled)}
            >
              {externalEnabled ? 'Stop' : 'External'}
            </button>
            <button
              className={styles.dropdownArrow}
              onClick={() => setShowExternalMenu(!showExternalMenu)}
            >
              <ChevronDown size={10} />
            </button>
            {showExternalMenu && (
              <div className={styles.dropdownMenu}>
                <div className={styles.menuSection}>
                  <div className={styles.menuHeader}>Output 2</div>
                  {EXTERNAL_SOURCES.map((src) => (
                    <button
                      key={`out2-${src.value}`}
                      className={`${styles.menuItem} ${externalSource === src.value ? styles.active : ''}`}
                      onClick={() => {
                        setExternalSource(src.value);
                        setShowExternalMenu(false);
                      }}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
                <div className={styles.menuDivider} />
                <button
                  className={styles.menuItem}
                  onClick={() => {
                    setShowExternalSettings(true);
                    setShowExternalMenu(false);
                  }}
                >
                  External Output Settings
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Streaming Section */}
        <div className={styles.buttonGroup}>
          <span className={styles.groupLabel}>Courant</span>
          <button
            className={styles.settingsBtn}
            onClick={() => setShowStreamSettings(true)}
          >
            <Settings size={12} />
          </button>
          <div className={styles.dropdownContainer} ref={streamMenuRef}>
            <button
              className={`${styles.actionBtn} ${isStreaming ? styles.stopBtn : ''}`}
              onClick={isStreaming ? stopStreaming : handleStreamStart}
            >
              {isStreaming ? 'Stop' : 'Start'}
            </button>
            <button
              className={styles.dropdownArrow}
              onClick={() => setShowStreamMenu(!showStreamMenu)}
            >
              <ChevronDown size={10} />
            </button>
            {showStreamMenu && (
              <div className={styles.dropdownMenu}>
                <button
                  className={styles.menuItem}
                  onClick={() => {
                    setShowStreamSettings(true);
                    setShowStreamMenu(false);
                  }}
                >
                  Streaming Settings
                </button>
              </div>
            )}
          </div>
          <button
            className={styles.settingsBtn}
            onClick={() => setShowStreamSettings(true)}
          >
            <Settings size={12} />
          </button>
        </div>

        {/* Right side buttons */}
        <div className={styles.rightButtons}>
          <button className={styles.menuBtn}>
            <Settings size={10} />
          </button>
          <button className={styles.labelBtn}>
            MultiCorder
          </button>
          <button className={styles.menuBtn}>
            <Settings size={10} />
          </button>
          <button className={styles.labelBtn}>
            PlayList
          </button>
          <button className={styles.menuBtn}>
            <Settings size={10} />
          </button>
        </div>

        {/* Far right section */}
        <div className={styles.farRightSection}>
          <span className={styles.overlayLabel}>Revêtement</span>
          <button className={styles.viewBtn}><List size={12} /></button>
          <button className={styles.viewBtn} style={{ color: 'var(--recording)' }}><Grid size={12} /></button>
          <button className={styles.viewBtn}><LayoutGrid size={12} /></button>
          <button className={styles.viewBtn}><Eye size={12} /></button>
          <button className={styles.viewBtn}><Settings size={12} /></button>
        </div>
      </div>

      {/* Status Bar */}
      <div className={styles.statusBar}>
        <span className={styles.statusResolution}>1080p29,97</span>
        <span className={styles.statusLabel}>EX</span>
        <span className={styles.statusItem}>FPS: {fps.toFixed(0)}</span>
        <span className={styles.statusItem}>Render Time: {renderTime.toFixed(0)}ms</span>
        <span className={styles.statusItem}>GPU Mem: {gpuMem.toFixed(0)}%</span>
        <span className={styles.statusItem}>CPU vMix: {cpuUsage.toFixed(0)}%</span>
        <span className={styles.statusItem}>Total: {totalUsage.toFixed(0)}%</span>
        {isStreaming && (
          <span className={styles.statusItem}>Bitrate: {(streamStats.bitrate / 1000).toFixed(1)}Mbps</span>
        )}
      </div>

      {/* External Output Settings Dialog */}
      <ExternalOutputSettings
        isOpen={showExternalSettings}
        config={externalConfig}
        config2={externalConfig2}
        onSave={(config, config2) => {
          setExternalConfig(config);
          setExternalConfig2(config2);
        }}
        onClose={() => setShowExternalSettings(false)}
      />
    </div>
  );
}
