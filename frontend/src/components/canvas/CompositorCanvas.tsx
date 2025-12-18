// CompositorCanvas - Hidden canvas that composites all sources for streaming/recording
// This canvas renders the final output and provides it to FFmpeg via MediaStream

import { useEffect, useRef, useCallback } from 'react';
import { useAppStore, type Source } from '../../stores/appStore';
import { useTitlesStore } from '../../stores/titlesStore';
import { canvasCaptureService } from '../../services/canvasCaptureService';
import { audioService } from '../../services/audioService';

interface CompositorCanvasProps {
  width?: number;
  height?: number;
  fps?: number;
  onStreamReady?: (stream: MediaStream) => void;
}

export function CompositorCanvas({
  width = 1280,  // 720p pour correspondre aux settings streaming
  height = 720,
  fps = 30,
  onStreamReady,
}: CompositorCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);
  const videoElementsRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const imageElementsRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoAudioCapturedRef = useRef<Set<string>>(new Set()); // Track videos with audio captured

  const { sources, scenes, activeSceneId, isStreaming, isRecording } = useAppStore();
  const { titles } = useTitlesStore();

  // Initialize canvas capture service
  useEffect(() => {
    canvasCaptureService.initialize({
      width,
      height,
      fps,
      quality: 0.92,
    });

    return () => {
      stopCompositor();
      canvasCaptureService.destroy();
    };
  }, [width, height, fps]);

  // Start/stop compositor based on streaming or recording state
  // Note: We intentionally exclude onStreamReady from deps to prevent re-renders
  useEffect(() => {
    if (isStreaming || isRecording) {
      startCompositor();
      // Give the stream a moment to initialize
      setTimeout(() => {
        const stream = canvasCaptureService.getCombinedStream();
        if (stream && onStreamReady) {
          onStreamReady(stream);
        }
      }, 100);
    } else {
      stopCompositor();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming, isRecording]);

  // Get active scene sources
  const getActiveSources = useCallback((): Source[] => {
    const activeScene = scenes.find((s) => s.id === activeSceneId);
    if (!activeScene) return [];

    return sources
      .filter((s) => activeScene.sources.includes(s.id) && s.visible)
      .sort((a, b) => {
        const aIndex = activeScene.sources.indexOf(a.id);
        const bIndex = activeScene.sources.indexOf(b.id);
        return aIndex - bIndex;
      });
  }, [sources, scenes, activeSceneId]);

  // Setup video element for a source
  const setupVideoElement = useCallback((source: Source): HTMLVideoElement | null => {
    let video = videoElementsRef.current.get(source.id);

    if (source.type === 'webcam' || source.type === 'screen') {
      if (!source.stream) return null;

      if (!video) {
        video = document.createElement('video');
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;
        videoElementsRef.current.set(source.id, video);
      }

      if (video.srcObject !== source.stream) {
        video.srcObject = source.stream;
        video.play().catch(() => {});
      }

      // Add audio to mixer if stream has audio tracks
      if (source.stream.getAudioTracks().length > 0 && !source.muted) {
        const existingChannel = audioService.getChannel(source.id);
        if (!existingChannel) {
          audioService.addSource(source.id, source.name, source.stream);
        }
        audioService.setVolume(source.id, source.volume);
        audioService.setMuted(source.id, source.muted);
      }

      return video;
    }

    if (source.type === 'video' && source.videoElement) {
      if (!video) {
        video = document.createElement('video');
        video.autoplay = true;
        video.muted = true; // Muted for canvas rendering, but we capture audio separately
        video.loop = true;
        video.playsInline = true;
        videoElementsRef.current.set(source.id, video);
      }

      if (video.src !== source.videoElement.src) {
        video.src = source.videoElement.src;
        video.currentTime = source.videoElement.currentTime;
        video.play().catch(() => {});
        // Reset audio capture flag when video changes
        videoAudioCapturedRef.current.delete(source.id);
      }

      // Capture audio from video element once it's ready
      // This needs to happen after video loads, not just when src changes
      if (video.readyState >= 2 && !videoAudioCapturedRef.current.has(source.id)) {
        try {
          // captureStream() extracts both video and audio tracks from HTMLVideoElement
          const videoStream = video.captureStream();
          const audioTracks = videoStream.getAudioTracks();

          if (audioTracks.length > 0) {
            console.log(`Capturing audio from video source: ${source.name}`);
            // Create a new MediaStream with only the audio track
            const audioOnlyStream = new MediaStream(audioTracks);

            // Add to audio mixer (for UI monitoring)
            const existingChannel = audioService.getChannel(source.id);
            if (!existingChannel) {
              audioService.addSource(source.id, source.name, audioOnlyStream);
            }

            // Add to canvas capture service for streaming output
            canvasCaptureService.addAudioSource(source.id, audioOnlyStream, source.volume);

            // Mark as captured
            videoAudioCapturedRef.current.add(source.id);
          }
        } catch (error) {
          console.error('Failed to capture audio from video element:', error);
        }
      }

      // Update audio settings if already captured
      if (videoAudioCapturedRef.current.has(source.id)) {
        audioService.setVolume(source.id, source.volume);
        audioService.setMuted(source.id, source.muted);
        canvasCaptureService.setAudioVolume(source.id, source.muted ? 0 : source.volume);
      }

      return video;
    }

    return null;
  }, []);

  // Setup image element for a source
  const setupImageElement = useCallback((source: Source): HTMLImageElement | null => {
    if (source.type !== 'image' || !source.imageUrl) return null;

    let img = imageElementsRef.current.get(source.id);

    if (!img) {
      img = new Image();
      img.crossOrigin = 'anonymous';
      imageElementsRef.current.set(source.id, img);
    }

    if (img.src !== source.imageUrl) {
      img.src = source.imageUrl;
    }

    return img.complete ? img : null;
  }, []);

  // Render a single source to the canvas
  const renderSource = useCallback((source: Source) => {
    const ctx = canvasCaptureService.getContext();
    if (!ctx) return;

    const { position, size, opacity } = source;

    switch (source.type) {
      case 'webcam':
      case 'screen':
      case 'video': {
        const video = setupVideoElement(source);
        if (video && video.readyState >= 2) {
          canvasCaptureService.drawVideo(
            video,
            position.x,
            position.y,
            size.width,
            size.height,
            opacity
          );
        }
        break;
      }

      case 'image': {
        const img = setupImageElement(source);
        if (img) {
          canvasCaptureService.drawImage(
            img,
            position.x,
            position.y,
            size.width,
            size.height,
            opacity
          );
        }
        break;
      }

      case 'color': {
        canvasCaptureService.drawColor(
          source.color || '#000000',
          position.x,
          position.y,
          size.width,
          size.height,
          opacity
        );
        break;
      }
    }
  }, [setupVideoElement, setupImageElement]);

  // Render titles/lower thirds
  const renderTitles = useCallback(() => {
    const ctx = canvasCaptureService.getContext();
    const canvas = canvasCaptureService.getCanvas();
    if (!ctx || !canvas) return;

    const visibleTitles = titles.filter((t) => t.isVisible);

    visibleTitles.forEach((title) => {
      const { style, position } = title;

      // Calculate position
      let x = 0;
      let y = 0;

      switch (position) {
        case 'bottom-left':
          x = 50;
          y = canvas.height - 150;
          break;
        case 'bottom-center':
          x = canvas.width / 2;
          y = canvas.height - 150;
          break;
        case 'bottom-right':
          x = canvas.width - 50;
          y = canvas.height - 150;
          break;
        case 'top-left':
          x = 50;
          y = 50;
          break;
        case 'top-center':
          x = canvas.width / 2;
          y = 50;
          break;
        case 'top-right':
          x = canvas.width - 50;
          y = 50;
          break;
        case 'center':
          x = canvas.width / 2;
          y = canvas.height / 2;
          break;
      }

      // Draw background
      ctx.save();
      ctx.globalAlpha = style.background.opacity;
      ctx.fillStyle = style.background.color;

      const padding = style.background.padding;
      const bgWidth = 600 + padding * 2;
      const bgHeight = 80 + padding * 2;

      if (style.background.borderRadius > 0) {
        roundRect(ctx, x - bgWidth / 2, y, bgWidth, bgHeight, style.background.borderRadius);
        ctx.fill();
      } else {
        ctx.fillRect(x - bgWidth / 2, y, bgWidth, bgHeight);
      }
      ctx.restore();

      // Draw primary text
      ctx.save();
      ctx.globalAlpha = style.primary.opacity;
      ctx.fillStyle = style.primary.color;
      ctx.font = `${style.primary.fontWeight} ${style.primary.fontSize}px ${style.primary.fontFamily}`;
      ctx.textAlign = position.includes('center') ? 'center' : position.includes('right') ? 'right' : 'left';
      ctx.textBaseline = 'top';

      if (style.primary.textShadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
      }

      ctx.fillText(title.primaryText, x, y + padding);
      ctx.restore();

      // Draw secondary text if exists
      if (title.secondaryText) {
        ctx.save();
        ctx.globalAlpha = style.secondary.opacity;
        ctx.fillStyle = style.secondary.color;
        ctx.font = `${style.secondary.fontWeight} ${style.secondary.fontSize}px ${style.secondary.fontFamily}`;
        ctx.textAlign = position.includes('center') ? 'center' : position.includes('right') ? 'right' : 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(title.secondaryText, x, y + padding + style.primary.fontSize + 8);
        ctx.restore();
      }
    });
  }, [titles]);

  // Main render loop
  const render = useCallback(() => {
    if (!isRunningRef.current) return;

    // Clear canvas
    canvasCaptureService.clear();

    // Render all active sources
    const activeSources = getActiveSources();
    activeSources.forEach(renderSource);

    // Render titles on top
    renderTitles();

    // Continue loop
    animationFrameRef.current = requestAnimationFrame(render);
  }, [getActiveSources, renderSource, renderTitles]);

  // Start the compositor
  const startCompositor = useCallback(() => {
    if (isRunningRef.current) return;

    isRunningRef.current = true;
    canvasCaptureService.startMediaStreamCapture();
    render();
    console.log('Compositor started');
  }, [render]);

  // Stop the compositor render loop but keep the stream active
  const stopCompositor = useCallback(() => {
    isRunningRef.current = false;

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // Keep stream active - it may still be used by realStreamingService
    // The force frame loop will keep the stream fed
    canvasCaptureService.stopCapture(true);
    console.log('Compositor stopped (stream kept active)');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCompositor();
      videoElementsRef.current.forEach((video) => {
        video.srcObject = null;
        video.src = '';
      });
      videoElementsRef.current.clear();
      imageElementsRef.current.clear();
      videoAudioCapturedRef.current.clear(); // Clear audio capture tracking
    };
  }, [stopCompositor]);

  // The canvas is hidden - it's only used for compositing
  return null;
}

// Helper function to draw rounded rectangles
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
