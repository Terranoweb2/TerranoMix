import { useState, useRef, useCallback, useEffect } from 'react';
import { useAppStore, type Source } from '../../stores/appStore';
import styles from './SourceTransformEditor.module.css';

interface SourceTransformEditorProps {
  source: Source;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'move';

export function SourceTransformEditor({ source, containerRef }: SourceTransformEditorProps) {
  const { updateSource } = useAppStore();
  const [isDragging, setIsDragging] = useState(false);
  const [activeHandle, setActiveHandle] = useState<HandleType | null>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const startSource = useRef({ x: 0, y: 0, width: 0, height: 0 });

  // Convert source coordinates to percentage for display
  const left = (source.position.x / 1920) * 100;
  const top = (source.position.y / 1080) * 100;
  const width = (source.size.width / 1920) * 100;
  const height = (source.size.height / 1080) * 100;

  const getMousePosition = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1920,
      y: ((e.clientY - rect.top) / rect.height) * 1080,
    };
  }, [containerRef]);

  const handleMouseDown = useCallback((e: React.MouseEvent, handle: HandleType) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(true);
    setActiveHandle(handle);

    const pos = getMousePosition(e);
    startPos.current = pos;
    startSource.current = {
      x: source.position.x,
      y: source.position.y,
      width: source.size.width,
      height: source.size.height,
    };
  }, [source, getMousePosition]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const pos = getMousePosition(e);
      const deltaX = pos.x - startPos.current.x;
      const deltaY = pos.y - startPos.current.y;

      let newX = startSource.current.x;
      let newY = startSource.current.y;
      let newWidth = startSource.current.width;
      let newHeight = startSource.current.height;

      switch (activeHandle) {
        case 'move':
          newX = startSource.current.x + deltaX;
          newY = startSource.current.y + deltaY;
          break;
        case 'nw':
          newX = startSource.current.x + deltaX;
          newY = startSource.current.y + deltaY;
          newWidth = startSource.current.width - deltaX;
          newHeight = startSource.current.height - deltaY;
          break;
        case 'n':
          newY = startSource.current.y + deltaY;
          newHeight = startSource.current.height - deltaY;
          break;
        case 'ne':
          newY = startSource.current.y + deltaY;
          newWidth = startSource.current.width + deltaX;
          newHeight = startSource.current.height - deltaY;
          break;
        case 'e':
          newWidth = startSource.current.width + deltaX;
          break;
        case 'se':
          newWidth = startSource.current.width + deltaX;
          newHeight = startSource.current.height + deltaY;
          break;
        case 's':
          newHeight = startSource.current.height + deltaY;
          break;
        case 'sw':
          newX = startSource.current.x + deltaX;
          newWidth = startSource.current.width - deltaX;
          newHeight = startSource.current.height + deltaY;
          break;
        case 'w':
          newX = startSource.current.x + deltaX;
          newWidth = startSource.current.width - deltaX;
          break;
      }

      // Ensure minimum size
      if (newWidth < 50) {
        newWidth = 50;
        if (activeHandle?.includes('w')) {
          newX = startSource.current.x + startSource.current.width - 50;
        }
      }
      if (newHeight < 30) {
        newHeight = 30;
        if (activeHandle?.includes('n')) {
          newY = startSource.current.y + startSource.current.height - 30;
        }
      }

      updateSource(source.id, {
        position: { x: newX, y: newY },
        size: { width: newWidth, height: newHeight },
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setActiveHandle(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, activeHandle, source.id, updateSource, getMousePosition]);

  return (
    <div
      className={styles.transformEditor}
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
      }}
    >
      {/* Move handle (entire area) */}
      <div
        className={styles.moveArea}
        onMouseDown={(e) => handleMouseDown(e, 'move')}
      />

      {/* Border */}
      <div className={styles.border} />

      {/* Corner handles */}
      <div
        className={`${styles.handle} ${styles.nw}`}
        onMouseDown={(e) => handleMouseDown(e, 'nw')}
      />
      <div
        className={`${styles.handle} ${styles.ne}`}
        onMouseDown={(e) => handleMouseDown(e, 'ne')}
      />
      <div
        className={`${styles.handle} ${styles.se}`}
        onMouseDown={(e) => handleMouseDown(e, 'se')}
      />
      <div
        className={`${styles.handle} ${styles.sw}`}
        onMouseDown={(e) => handleMouseDown(e, 'sw')}
      />

      {/* Edge handles */}
      <div
        className={`${styles.handle} ${styles.n}`}
        onMouseDown={(e) => handleMouseDown(e, 'n')}
      />
      <div
        className={`${styles.handle} ${styles.e}`}
        onMouseDown={(e) => handleMouseDown(e, 'e')}
      />
      <div
        className={`${styles.handle} ${styles.s}`}
        onMouseDown={(e) => handleMouseDown(e, 's')}
      />
      <div
        className={`${styles.handle} ${styles.w}`}
        onMouseDown={(e) => handleMouseDown(e, 'w')}
      />

      {/* Size info label */}
      {isDragging && (
        <div className={styles.sizeLabel}>
          {Math.round(source.size.width)} × {Math.round(source.size.height)}
        </div>
      )}
    </div>
  );
}
