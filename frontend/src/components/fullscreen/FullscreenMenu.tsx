import { useState, useEffect, useRef } from 'react';
import { ChevronRight, Monitor, Check } from 'lucide-react';
import styles from './FullscreenMenu.module.css';

interface Display {
  id: number;
  label: string;
  isPrimary: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  size: { width: number; height: number };
}

type OutputType = 'Output' | 'Preview' | 'MultiView' | 'MultiView2' | 'Replay' | 'Mix1' | 'Input1' | 'Input2';

const OUTPUT_TYPES: OutputType[] = ['Output', 'Preview', 'MultiView', 'MultiView2', 'Replay', 'Mix1', 'Input1', 'Input2'];

interface FullscreenMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FullscreenMenu({ isOpen, onClose }: FullscreenMenuProps) {
  const [displays, setDisplays] = useState<Display[]>([]);
  const [activeFullscreens, setActiveFullscreens] = useState<Map<number, OutputType>>(new Map());
  const [hoveredDisplay, setHoveredDisplay] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Load displays on mount
  useEffect(() => {
    const loadDisplays = async () => {
      if (window.electronAPI?.getDisplays) {
        const displayList = await window.electronAPI.getDisplays();
        setDisplays(displayList);
      }
    };

    if (isOpen) {
      loadDisplays();
      loadActiveFullscreens();
    }
  }, [isOpen]);

  // Load active fullscreen windows
  const loadActiveFullscreens = async () => {
    if (window.electronAPI?.getFullscreenWindows) {
      const activeIds = await window.electronAPI.getFullscreenWindows();
      // For now, we don't track which output type is on which display
      // This would need to be stored somewhere
    }
  };

  // Listen for fullscreen close events
  useEffect(() => {
    if (window.electronAPI?.onFullscreenClosed) {
      window.electronAPI.onFullscreenClosed((displayId: number) => {
        setActiveFullscreens(prev => {
          const next = new Map(prev);
          next.delete(displayId);
          return next;
        });
      });
    }

    return () => {
      if (window.electronAPI?.removeFullscreenClosedListener) {
        window.electronAPI.removeFullscreenClosedListener();
      }
    };
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  const handleSelectOutput = async (displayId: number, outputType: OutputType) => {
    if (window.electronAPI?.openFullscreen) {
      await window.electronAPI.openFullscreen(displayId, outputType);
      setActiveFullscreens(prev => {
        const next = new Map(prev);
        next.set(displayId, outputType);
        return next;
      });
    }
    onClose();
  };

  const handleCloseFullscreen = async (displayId: number) => {
    if (window.electronAPI?.closeFullscreen) {
      await window.electronAPI.closeFullscreen(displayId);
      setActiveFullscreens(prev => {
        const next = new Map(prev);
        next.delete(displayId);
        return next;
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.menuContainer} ref={menuRef}>
      <div className={styles.menu}>
        {displays.length === 0 ? (
          <div className={styles.emptyMessage}>
            Aucun écran détecté
          </div>
        ) : (
          displays.map((display) => (
            <div
              key={display.id}
              className={styles.displayItem}
              onMouseEnter={() => setHoveredDisplay(display.id)}
              onMouseLeave={() => setHoveredDisplay(null)}
            >
              <div className={styles.displayButton}>
                <Monitor size={14} />
                <span className={styles.displayLabel}>
                  {display.label}
                  {display.isPrimary && <span className={styles.primaryBadge}>(Principal)</span>}
                </span>
                <span className={styles.displayResolution}>
                  {display.size.width}x{display.size.height}
                </span>
                <ChevronRight size={14} className={styles.arrow} />
              </div>

              {/* Output type submenu */}
              {hoveredDisplay === display.id && (
                <div className={styles.submenu}>
                  {OUTPUT_TYPES.map((outputType) => {
                    const isActive = activeFullscreens.get(display.id) === outputType;
                    return (
                      <button
                        key={outputType}
                        className={`${styles.outputItem} ${isActive ? styles.active : ''}`}
                        onClick={() => handleSelectOutput(display.id, outputType)}
                      >
                        {isActive && <Check size={12} className={styles.checkIcon} />}
                        <span>{outputType}</span>
                      </button>
                    );
                  })}
                  {activeFullscreens.has(display.id) && (
                    <>
                      <div className={styles.divider} />
                      <button
                        className={styles.closeItem}
                        onClick={() => handleCloseFullscreen(display.id)}
                      >
                        Fermer plein écran
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
