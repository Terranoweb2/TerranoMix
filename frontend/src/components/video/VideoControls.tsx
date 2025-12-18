import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useAppStore, type Source } from '../../stores/appStore';
import styles from './VideoControls.module.css';

interface VideoControlsProps {
  source: Source;
}

export function VideoControls({ source }: VideoControlsProps) {
  const { updateSource } = useAppStore();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const progressRef = useRef<HTMLDivElement>(null);

  const videoElement = source.videoElement;

  useEffect(() => {
    if (!videoElement) return;

    const handleTimeUpdate = () => {
      setCurrentTime(videoElement.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(videoElement.duration);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    videoElement.addEventListener('timeupdate', handleTimeUpdate);
    videoElement.addEventListener('loadedmetadata', handleLoadedMetadata);
    videoElement.addEventListener('play', handlePlay);
    videoElement.addEventListener('pause', handlePause);

    // Initial values
    if (videoElement.duration) {
      setDuration(videoElement.duration);
    }
    setIsPlaying(!videoElement.paused);

    return () => {
      videoElement.removeEventListener('timeupdate', handleTimeUpdate);
      videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
      videoElement.removeEventListener('play', handlePlay);
      videoElement.removeEventListener('pause', handlePause);
    };
  }, [videoElement]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    if (!videoElement) return;
    if (videoElement.paused) {
      videoElement.play();
    } else {
      videoElement.pause();
    }
  };

  const handleStop = () => {
    if (!videoElement) return;
    videoElement.pause();
    videoElement.currentTime = 0;
  };

  const handleSkipBack = () => {
    if (!videoElement) return;
    videoElement.currentTime = Math.max(0, videoElement.currentTime - 5);
  };

  const handleSkipForward = () => {
    if (!videoElement) return;
    videoElement.currentTime = Math.min(duration, videoElement.currentTime + 5);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoElement || !progressRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    videoElement.currentTime = percent * duration;
  };

  const handleMuteToggle = () => {
    updateSource(source.id, { muted: !source.muted });
    if (videoElement) {
      videoElement.muted = !source.muted;
    }
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <button onClick={handleSkipBack} className={styles.button} title="Reculer 5s">
          <SkipBack size={14} />
        </button>
        <button onClick={handlePlayPause} className={`${styles.button} ${styles.playButton}`} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button onClick={handleStop} className={styles.button} title="Stop">
          <Square size={14} />
        </button>
        <button onClick={handleSkipForward} className={styles.button} title="Avancer 5s">
          <SkipForward size={14} />
        </button>
        <button onClick={handleMuteToggle} className={styles.button} title={source.muted ? 'Activer le son' : 'Couper le son'}>
          {source.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
      </div>

      <div className={styles.timeline}>
        <span className={styles.time}>{formatTime(currentTime)}</span>
        <div
          ref={progressRef}
          className={styles.progress}
          onClick={handleProgressClick}
        >
          <div
            className={styles.progressFilled}
            style={{ width: `${progress}%` }}
          />
          <div
            className={styles.progressHandle}
            style={{ left: `${progress}%` }}
          />
        </div>
        <span className={styles.time}>{formatTime(duration)}</span>
      </div>
    </div>
  );
}
