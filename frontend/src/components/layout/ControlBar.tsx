import {
  Square,
  Circle,
  Radio,
  Scissors,
  Sparkles,
  ArrowRightLeft,
  ChevronDown,
  Settings,
  Film,
} from 'lucide-react';
import { useAppStore, type TransitionType } from '../../stores/appStore';
import styles from './ControlBar.module.css';

const TRANSITIONS: { type: TransitionType; label: string; icon: React.ElementType }[] = [
  { type: 'cut', label: 'Cut', icon: Scissors },
  { type: 'fade', label: 'Fade', icon: Sparkles },
  { type: 'wipe', label: 'Wipe', icon: ArrowRightLeft },
  { type: 'slide', label: 'Slide', icon: ArrowRightLeft },
  { type: 'zoom', label: 'Zoom', icon: Sparkles },
];

export function ControlBar() {
  const {
    isRecording,
    isStreaming,
    startRecording,
    stopRecording,
    startStreaming,
    stopStreaming,
    currentTransition,
    transitionDuration,
    setTransition,
    setTransitionDuration,
    executeTransition,
    previewSceneId,
    isTransitioning,
    streamingDestinations,
    setShowStreamSettings,
    recordingConfig,
    setShowRecordingSettings,
  } = useAppStore();

  const hasDestinations = streamingDestinations.some((d) => d.enabled);
  const hasOutputPath = recordingConfig.outputPath !== '';

  const handleStreamClick = () => {
    if (isStreaming) {
      stopStreaming();
    } else if (hasDestinations) {
      startStreaming();
    } else {
      setShowStreamSettings(true);
    }
  };

  const handleRecordClick = () => {
    if (isRecording) {
      stopRecording();
    } else if (hasOutputPath) {
      startRecording();
    } else {
      setShowRecordingSettings(true);
    }
  };

  return (
    <div className={styles.controlBar}>
      {/* Transitions Section */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>Transition</div>
        <div className={styles.transitionButtons}>
          {TRANSITIONS.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              className={`${styles.transitionBtn} ${currentTransition === type ? styles.active : ''}`}
              onClick={() => setTransition(type)}
              title={label}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className={styles.transitionDuration}>
          <label>Duration</label>
          <div className={styles.durationSelect}>
            <select
              value={transitionDuration}
              onChange={(e) => setTransitionDuration(Number(e.target.value))}
            >
              <option value={0}>0ms</option>
              <option value={150}>150ms</option>
              <option value={300}>300ms</option>
              <option value={500}>500ms</option>
              <option value={750}>750ms</option>
              <option value={1000}>1s</option>
              <option value={1500}>1.5s</option>
              <option value={2000}>2s</option>
            </select>
            <ChevronDown size={12} className={styles.selectIcon} />
          </div>
        </div>
      </div>

      {/* Main Controls */}
      <div className={styles.mainControls}>
        <button
          className={`${styles.transitionExecute} ${previewSceneId && !isTransitioning ? styles.ready : ''}`}
          onClick={executeTransition}
          disabled={!previewSceneId || isTransitioning}
        >
          <ArrowRightLeft size={18} />
          <span>Transition</span>
        </button>

        <div className={styles.controlSeparator} />

        {/* Recording */}
        <button
          className={`${styles.controlBtn} ${styles.recordBtn} ${isRecording ? styles.active : ''}`}
          onClick={handleRecordClick}
          title={isRecording ? 'Stop Recording' : hasOutputPath ? 'Start Recording' : 'Configure Recording'}
        >
          {isRecording ? <Square size={16} /> : <Circle size={16} />}
          <span>{isRecording ? 'Stop' : 'Record'}</span>
        </button>

        {/* Recording Settings */}
        <button
          className={styles.recordSettingsBtn}
          onClick={() => setShowRecordingSettings(true)}
          title="Recording Settings"
        >
          <Film size={16} />
        </button>

        {/* Streaming */}
        <button
          className={`${styles.controlBtn} ${styles.streamBtn} ${isStreaming ? styles.active : ''}`}
          onClick={handleStreamClick}
          title={isStreaming ? 'Stop Streaming' : hasDestinations ? 'Start Streaming' : 'Configure Streaming'}
        >
          {isStreaming ? <Square size={16} /> : <Radio size={16} />}
          <span>{isStreaming ? 'End' : 'Go Live'}</span>
        </button>

        {/* Stream Settings */}
        <button
          className={styles.settingsBtn}
          onClick={() => setShowStreamSettings(true)}
          title="Stream Settings"
        >
          <Settings size={16} />
        </button>
      </div>

      {/* Status Section */}
      <div className={styles.section}>
        <div className={styles.statusIndicators}>
          <div className={styles.statusItem}>
            <div className={`${styles.statusLed} ${isRecording ? styles.recording : ''}`} />
            <span>REC</span>
          </div>
          <div className={styles.statusItem}>
            <div className={`${styles.statusLed} ${isStreaming ? styles.streaming : ''}`} />
            <span>LIVE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
