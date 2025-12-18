import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Repeat, SkipBack, SkipForward } from 'lucide-react';
import { useAppStore, type Source } from '../../stores/appStore';
import styles from './VideoTimeline.module.css';

interface VideoTimelineProps {
  source: Source;
}

export function VideoTimeline({ source }: VideoTimelineProps) {
  const { updateSource } = useAppStore();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const progressRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Sync with video element
  useEffect(() => {
    if (!source.videoElement) return;

    const video = source.videoElement;

    const handleTimeUpdate = () => {
      if (!isDragging.current) {
        setCurrentTime(video.currentTime);
      }
    };

    const handleDurationChange = () => {
      setDuration(video.duration || 0);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('loadedmetadata', handleDurationChange);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    // Initial values
    setDuration(video.duration || 0);
    setCurrentTime(video.currentTime || 0);
    setIsPlaying(!video.paused);
    setIsLooping(video.loop);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
      video.removeEventListener('loadedmetadata', handleDurationChange);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [source.videoElement]);

  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds)) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    if (!source.videoElement) return;
    if (source.videoElement.paused) {
      source.videoElement.play().catch(console.error);
    } else {
      source.videoElement.pause();
    }
  };

  const handleRestart = () => {
    if (!source.videoElement) return;
    source.videoElement.currentTime = 0;
    source.videoElement.play().catch(console.error);
  };

  const handleToggleLoop = () => {
    if (!source.videoElement) return;
    source.videoElement.loop = !source.videoElement.loop;
    setIsLooping(source.videoElement.loop);
  };

  const handleSkipBack = () => {
    if (!source.videoElement) return;
    source.videoElement.currentTime = Math.max(0, source.videoElement.currentTime - 5);
  };

  const handleSkipForward = () => {
    if (!source.videoElement) return;
    source.videoElement.currentTime = Math.min(duration, source.videoElement.currentTime + 5);
  };

  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !source.videoElement || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    source.videoElement.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration, source.videoElement]);

  const handleProgressDrag = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging.current || !progressRef.current || !source.videoElement || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    source.videoElement.currentTime = newTime;
    setCurrentTime(newTime);
  }, [duration, source.videoElement]);

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      isDragging.current = false;
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (source.type !== 'video' || !source.videoElement) {
    return null;
  }

  return (
    <div className={styles.timeline}>
      {/* Timecode Display */}
      <div className={styles.timecodeDisplay}>
        <span className={styles.currentTime}>{formatTime(currentTime)}</span>
        <span className={styles.separator}>/</span>
        <span className={styles.markIn}>{formatTime(currentTime)}</span>
        <span className={styles.separator}>/</span>
        <span className={styles.duration}>{formatTime(duration)}</span>
      </div>

      {/* Progress Bar */}
      <div className={styles.progressContainer}>
        <div
          ref={progressRef}
          className={styles.progressBar}
          onClick={handleProgressClick}
          onMouseDown={handleMouseDown}
          onMouseMove={handleProgressDrag}
          onMouseUp={handleMouseUp}
        >
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{ width: `${progress}%` }}
            />
            <div
              className={styles.progressHandle}
              style={{ left: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <div className={styles.controls}>
        <button
          className={styles.controlBtn}
          onClick={handleSkipBack}
          title="Reculer 5s"
        >
          <SkipBack size={14} />
        </button>
        <button
          className={`${styles.controlBtn} ${styles.playBtn}`}
          onClick={handlePlayPause}
          title={isPlaying ? 'Pause' : 'Lecture'}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          className={styles.controlBtn}
          onClick={handleSkipForward}
          title="Avancer 5s"
        >
          <SkipForward size={14} />
        </button>
        <button
          className={styles.controlBtn}
          onClick={handleRestart}
          title="Recommencer"
        >
          <RotateCcw size={14} />
        </button>
        <button
          className={`${styles.controlBtn} ${isLooping ? styles.active : ''}`}
          onClick={handleToggleLoop}
          title="Boucle"
        >
          <Repeat size={14} />
        </button>
      </div>
    </div>
  );
}
