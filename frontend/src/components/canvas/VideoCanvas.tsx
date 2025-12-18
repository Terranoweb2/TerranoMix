import { useRef, useEffect, useState, useCallback } from 'react';
import { useAppStore, type Source } from '../../stores/appStore';
import { useTitlesStore } from '../../stores/titlesStore';
import { LowerThird } from '../titles/LowerThird';
import { Lock } from 'lucide-react';
import styles from './VideoCanvas.module.css';

interface DragState {
  isDragging: boolean;
  isResizing: boolean;
  resizeHandle: string | null;
  startX: number;
  startY: number;
  startPos: { x: number; y: number };
  startSize: { width: number; height: number };
}

export function VideoCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const {
    sources,
    scenes,
    activeSceneId,
    selectedSourceId,
    selectSource,
    updateSource,
    canvasWidth,
    canvasHeight,
  } = useAppStore();

  const [scale, setScale] = useState(1);
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    isResizing: false,
    resizeHandle: null,
    startX: 0,
    startY: 0,
    startPos: { x: 0, y: 0 },
    startSize: { width: 0, height: 0 },
  });

  const activeScene = scenes.find((s) => s.id === activeSceneId);
  const visibleSources = sources.filter(
    (s) => activeScene?.sources.includes(s.id) && s.visible
  );

  // Get visible lower thirds
  const { titles } = useTitlesStore();
  const visibleTitles = titles.filter((lt) => lt.isVisible);

  // Calculate scale to fit canvas in container
  useEffect(() => {
    const updateScale = () => {
      if (canvasRef.current) {
        const container = canvasRef.current.parentElement;
        if (container) {
          const containerWidth = container.clientWidth - 48;
          const containerHeight = container.clientHeight - 48;
          const scaleX = containerWidth / canvasWidth;
          const scaleY = containerHeight / canvasHeight;
          setScale(Math.min(scaleX, scaleY, 1));
        }
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [canvasWidth, canvasHeight]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, source: Source, handle?: string) => {
      if (source.locked) return;
      e.stopPropagation();

      selectSource(source.id);

      setDragState({
        isDragging: !handle,
        isResizing: !!handle,
        resizeHandle: handle || null,
        startX: e.clientX,
        startY: e.clientY,
        startPos: { ...source.position },
        startSize: { ...source.size },
      });
    },
    [selectSource]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState.isDragging && !dragState.isResizing) return;
      if (!selectedSourceId) return;

      const source = sources.find((s) => s.id === selectedSourceId);
      if (!source) return;

      const deltaX = (e.clientX - dragState.startX) / scale;
      const deltaY = (e.clientY - dragState.startY) / scale;

      if (dragState.isDragging) {
        updateSource(selectedSourceId, {
          position: {
            x: dragState.startPos.x + deltaX,
            y: dragState.startPos.y + deltaY,
          },
        });
      } else if (dragState.isResizing && dragState.resizeHandle) {
        let newWidth = dragState.startSize.width;
        let newHeight = dragState.startSize.height;
        let newX = dragState.startPos.x;
        let newY = dragState.startPos.y;

        const handle = dragState.resizeHandle;

        if (handle.includes('e')) {
          newWidth = Math.max(100, dragState.startSize.width + deltaX);
        }
        if (handle.includes('w')) {
          newWidth = Math.max(100, dragState.startSize.width - deltaX);
          newX = dragState.startPos.x + deltaX;
        }
        if (handle.includes('s')) {
          newHeight = Math.max(100, dragState.startSize.height + deltaY);
        }
        if (handle.includes('n')) {
          newHeight = Math.max(100, dragState.startSize.height - deltaY);
          newY = dragState.startPos.y + deltaY;
        }

        updateSource(selectedSourceId, {
          size: { width: newWidth, height: newHeight },
          position: { x: newX, y: newY },
        });
      }
    },
    [dragState, selectedSourceId, sources, scale, updateSource]
  );

  const handleMouseUp = useCallback(() => {
    setDragState({
      isDragging: false,
      isResizing: false,
      resizeHandle: null,
      startX: 0,
      startY: 0,
      startPos: { x: 0, y: 0 },
      startSize: { width: 0, height: 0 },
    });
  }, []);

  useEffect(() => {
    if (dragState.isDragging || dragState.isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [dragState.isDragging, dragState.isResizing, handleMouseMove, handleMouseUp]);

  const handleCanvasClick = () => {
    selectSource(null);
  };

  const renderSource = (source: Source) => {
    const isSelected = source.id === selectedSourceId;
    const scaledWidth = source.size.width * scale;
    const scaledHeight = source.size.height * scale;
    const scaledX = source.position.x * scale;
    const scaledY = source.position.y * scale;

    return (
      <div
        key={source.id}
        className={`${styles.source} ${isSelected ? styles.selected : ''} ${
          source.locked ? styles.locked : ''
        }`}
        style={{
          left: scaledX,
          top: scaledY,
          width: scaledWidth,
          height: scaledHeight,
          transform: `rotate(${source.rotation}deg)`,
          opacity: source.opacity,
        }}
        onMouseDown={(e) => handleMouseDown(e, source)}
      >
        <SourceContent source={source} />

        {isSelected && !source.locked && (
          <>
            {/* Resize Handles */}
            {['nw', 'n', 'ne', 'w', 'e', 'sw', 's', 'se'].map((handle) => (
              <div
                key={handle}
                className={`${styles.handle} ${styles[`handle${handle.toUpperCase()}`]}`}
                onMouseDown={(e) => handleMouseDown(e, source, handle)}
              />
            ))}
          </>
        )}

        {source.locked && (
          <div className={styles.lockIndicator}>
            <Lock size={14} />
          </div>
        )}

        <div className={styles.sourceLabel}>{source.name}</div>
      </div>
    );
  };

  return (
    <div className={styles.canvasContainer} onClick={handleCanvasClick}>
      <div className={styles.canvasInfo}>
        <span>{canvasWidth} x {canvasHeight}</span>
        <span>{Math.round(scale * 100)}%</span>
      </div>
      <div
        ref={canvasRef}
        className={styles.canvas}
        style={{
          width: canvasWidth * scale,
          height: canvasHeight * scale,
        }}
      >
        {visibleSources.length === 0 && visibleTitles.length === 0 ? (
          <div className={styles.emptyCanvas}>
            <p>Drag sources here or add from sidebar</p>
          </div>
        ) : (
          <>
            {visibleSources.map(renderSource)}
            {/* Lower Thirds Overlay */}
            {visibleTitles.map((title) => (
              <LowerThird
                key={title.id}
                title={title}
                scale={scale}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function SourceContent({ source }: { source: Source }) {
  const streamVideoRef = useRef<HTMLVideoElement>(null);

  // Handle MediaStream (webcam, screen capture)
  useEffect(() => {
    if (source.stream && streamVideoRef.current) {
      streamVideoRef.current.srcObject = source.stream;
    }
  }, [source.stream]);

  // Webcam or Screen capture (MediaStream)
  if ((source.type === 'webcam' || source.type === 'screen') && source.stream) {
    return (
      <video
        ref={streamVideoRef}
        autoPlay
        muted={source.muted}
        playsInline
        className={styles.sourceVideo}
      />
    );
  }

  // Imported video file
  if (source.type === 'video' && source.videoElement) {
    return (
      <video
        ref={(el) => {
          if (el && source.videoElement) {
            el.src = source.videoElement.src;
            el.loop = true;
            el.muted = source.muted;
            el.play().catch(console.error);
          }
        }}
        autoPlay
        loop
        muted={source.muted}
        playsInline
        className={styles.sourceVideo}
      />
    );
  }

  // Imported image
  if (source.type === 'image' && source.imageUrl) {
    return (
      <img
        src={source.imageUrl}
        alt={source.name}
        className={styles.sourceImage}
        draggable={false}
      />
    );
  }

  // Solid color
  if (source.type === 'color') {
    return (
      <div
        className={styles.colorSource}
        style={{ backgroundColor: source.color || '#1a1a2e' }}
      />
    );
  }

  // Placeholder for unsupported types
  return (
    <div className={styles.placeholderSource}>
      <span>{source.type}</span>
    </div>
  );
}
