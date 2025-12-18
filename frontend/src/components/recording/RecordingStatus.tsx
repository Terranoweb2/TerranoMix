import { useState, useEffect } from 'react';
import {
  Circle,
  Clock,
  HardDrive,
  Settings,
  Square,
  Pause,
  Play,
} from 'lucide-react';
import styles from './RecordingStatus.module.css';

export interface RecordingStats {
  duration: number;
  fileSize: number;
  fps: number;
  bitrate: number;
}

interface RecordingStatusProps {
  isRecording: boolean;
  isPaused: boolean;
  stats: RecordingStats;
  outputPath: string;
  format: string;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
}

export function RecordingStatus({
  isRecording,
  isPaused,
  stats,
  outputPath,
  format,
  onStop,
  onPause,
  onResume,
  onOpenSettings,
}: RecordingStatusProps) {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [pausedTime, setPausedTime] = useState(0);

  useEffect(() => {
    if (isRecording && !isPaused && !startTime) {
      setStartTime(new Date());
    } else if (!isRecording) {
      setStartTime(null);
      setElapsedTime(0);
      setPausedTime(0);
    }
  }, [isRecording, isPaused, startTime]);

  useEffect(() => {
    if (!isRecording || isPaused || !startTime) return;

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime.getTime()) / 1000) - pausedTime;
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording, isPaused, startTime, pausedTime]);

  const formatTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const getFileName = (): string => {
    if (!outputPath) return 'Recording...';
    const parts = outputPath.split(/[/\\]/);
    return parts[parts.length - 1] || `recording.${format}`;
  };

  if (!isRecording) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={`${styles.recIndicator} ${isPaused ? styles.paused : ''}`}>
          <Circle size={16} className={styles.pulsingIcon} />
          <span>{isPaused ? 'PAUSED' : 'REC'}</span>
        </div>
        <div className={styles.timer}>
          <Clock size={14} />
          <span>{formatTime(elapsedTime)}</span>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>File Size</span>
          <span className={styles.statValue}>{formatFileSize(stats.fileSize)}</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>Bitrate</span>
          <span className={styles.statValue}>{stats.bitrate.toFixed(0)} kbps</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>FPS</span>
          <span className={styles.statValue}>{stats.fps.toFixed(1)}</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>Format</span>
          <span className={styles.statValue}>{format.toUpperCase()}</span>
        </div>
      </div>

      <div className={styles.fileInfo}>
        <HardDrive size={14} />
        <span className={styles.fileName}>{getFileName()}</span>
      </div>

      <div className={styles.actions}>
        <button className={styles.settingsButton} onClick={onOpenSettings}>
          <Settings size={16} />
        </button>
        <button
          className={styles.pauseButton}
          onClick={isPaused ? onResume : onPause}
          title={isPaused ? 'Resume' : 'Pause'}
        >
          {isPaused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <button className={styles.stopButton} onClick={onStop}>
          <Square size={16} />
          Stop
        </button>
      </div>
    </div>
  );
}
