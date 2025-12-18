import { useState, useEffect } from 'react';
import {
  Radio,
  Clock,
  Activity,
  AlertTriangle,
  Wifi,
  WifiOff,
  Settings,
  Square,
} from 'lucide-react';
import styles from './StreamStatus.module.css';

export interface StreamStats {
  fps: number;
  bitrate: number;
  droppedFrames: number;
  totalFrames: number;
  time: string;
  speed: string;
}

export interface StreamDestinationStatus {
  id: string;
  name: string;
  platform: string;
  status: 'disconnected' | 'connecting' | 'connected' | 'streaming' | 'error';
  errorMessage?: string;
}

interface StreamStatusProps {
  isStreaming: boolean;
  stats: StreamStats;
  destinations: StreamDestinationStatus[];
  onStop: () => void;
  onOpenSettings: () => void;
}

export function StreamStatus({
  isStreaming,
  stats,
  destinations,
  onStop,
  onOpenSettings,
}: StreamStatusProps) {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);

  useEffect(() => {
    if (isStreaming && !startTime) {
      setStartTime(new Date());
    } else if (!isStreaming) {
      setStartTime(null);
      setElapsedTime(0);
    }
  }, [isStreaming, startTime]);

  useEffect(() => {
    if (!isStreaming || !startTime) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime.getTime()) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isStreaming, startTime]);

  const formatTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: StreamDestinationStatus['status']): string => {
    switch (status) {
      case 'streaming':
        return 'var(--success-color, #00ff88)';
      case 'connecting':
        return 'var(--warning-color, #ffaa00)';
      case 'error':
        return 'var(--accent-secondary)';
      default:
        return 'var(--text-secondary)';
    }
  };

  const getHealthStatus = (): 'good' | 'warning' | 'bad' => {
    if (!isStreaming) return 'good';

    const dropRate = stats.totalFrames > 0 ? stats.droppedFrames / stats.totalFrames : 0;

    if (dropRate > 0.05 || stats.fps < 20) return 'bad';
    if (dropRate > 0.02 || stats.fps < 25) return 'warning';
    return 'good';
  };

  const healthStatus = getHealthStatus();

  if (!isStreaming) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.liveIndicator}>
          <Radio size={16} className={styles.pulsingIcon} />
          <span>LIVE</span>
        </div>
        <div className={styles.timer}>
          <Clock size={14} />
          <span>{formatTime(elapsedTime)}</span>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>Bitrate</span>
          <span className={styles.statValue}>{stats.bitrate.toFixed(0)} kbps</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>FPS</span>
          <span
            className={`${styles.statValue} ${stats.fps < 25 ? styles.warning : ''}`}
          >
            {stats.fps.toFixed(1)}
          </span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>Dropped</span>
          <span
            className={`${styles.statValue} ${stats.droppedFrames > 0 ? styles.warning : ''}`}
          >
            {stats.droppedFrames}
          </span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>Speed</span>
          <span className={styles.statValue}>{stats.speed}</span>
        </div>
      </div>

      <div className={styles.healthBar}>
        <div className={`${styles.healthIndicator} ${styles[healthStatus]}`}>
          {healthStatus === 'good' && <Activity size={14} />}
          {healthStatus === 'warning' && <AlertTriangle size={14} />}
          {healthStatus === 'bad' && <AlertTriangle size={14} />}
          <span>
            {healthStatus === 'good' && 'Stream Health: Good'}
            {healthStatus === 'warning' && 'Stream Health: Unstable'}
            {healthStatus === 'bad' && 'Stream Health: Poor'}
          </span>
        </div>
      </div>

      <div className={styles.destinations}>
        {destinations.map((dest) => (
          <div key={dest.id} className={styles.destItem}>
            {dest.status === 'streaming' ? (
              <Wifi size={14} style={{ color: getStatusColor(dest.status) }} />
            ) : (
              <WifiOff size={14} style={{ color: getStatusColor(dest.status) }} />
            )}
            <span className={styles.destName}>{dest.name}</span>
            <span
              className={styles.destStatus}
              style={{ color: getStatusColor(dest.status) }}
            >
              {dest.status === 'streaming' && 'Connected'}
              {dest.status === 'connecting' && 'Connecting...'}
              {dest.status === 'error' && (dest.errorMessage || 'Error')}
              {dest.status === 'disconnected' && 'Disconnected'}
            </span>
          </div>
        ))}
      </div>

      <div className={styles.actions}>
        <button className={styles.settingsButton} onClick={onOpenSettings}>
          <Settings size={16} />
        </button>
        <button className={styles.stopButton} onClick={onStop}>
          <Square size={16} />
          Stop Stream
        </button>
      </div>
    </div>
  );
}
