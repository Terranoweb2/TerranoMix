import { Circle, Radio, Video, Settings, HelpCircle, Maximize2, Pause, Play } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import styles from './Header.module.css';

export function Header() {
  const { isRecording, isStreaming, recordingStats, inputsPaused, togglePauseInputs } = useAppStore();

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <Video className={styles.logoIcon} />
          <span className={styles.logoText}>TerranoMix</span>
        </div>
        <div className={styles.projectName}>
          <span>Untitled Project</span>
        </div>
      </div>

      <div className={styles.center}>
        <div className={styles.statusIndicators}>
          <div className={`${styles.indicator} ${isRecording ? styles.active : ''}`}>
            <Circle className={`${styles.indicatorIcon} ${isRecording ? styles.recording : ''}`} />
            <span>REC</span>
            {isRecording && <span className={styles.duration}>{formatDuration(recordingStats.duration)}</span>}
          </div>
          <div className={`${styles.indicator} ${isStreaming ? styles.active : ''}`}>
            <Radio className={`${styles.indicatorIcon} ${isStreaming ? styles.streaming : ''}`} />
            <span>LIVE</span>
          </div>
        </div>
        <button
          className={`${styles.pauseButton} ${inputsPaused ? styles.paused : ''}`}
          onClick={togglePauseInputs}
          title={inputsPaused ? 'Resume all inputs' : 'Pause all inputs'}
        >
          {inputsPaused ? <Play size={14} /> : <Pause size={14} />}
          <span>{inputsPaused ? 'Resume' : 'Pause'} Inputs</span>
        </button>
      </div>

      <div className={styles.right}>
        <button className={styles.iconButton} title="Settings">
          <Settings size={18} />
        </button>
        <button className={styles.iconButton} title="Help">
          <HelpCircle size={18} />
        </button>
        <button className={styles.iconButton} title="Fullscreen">
          <Maximize2 size={18} />
        </button>
      </div>
    </header>
  );
}
