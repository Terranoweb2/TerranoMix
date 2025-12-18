import { useRef, useEffect, useState } from 'react';
import {
  Plus,
  Camera,
  FileVideo,
  Image,
  Monitor,
  Palette,
  X,
  Settings,
  Play,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import { useAppStore, type Source } from '../../stores/appStore';
import { CategoryBar } from '../categories/CategoryBar';
import styles from './SourceThumbnails.module.css';

export function SourceThumbnails() {
  const {
    sources,
    scenes,
    activeSceneId,
    addSource,
    addSourceToScene,
    removeSource,
    updateSource,
    selectSource,
    selectedSourceId,
    previewSourceId,
    programSourceId,
    setPreviewSource,
    setProgramSource,
    swapPreviewProgram,
    // Categories
    inputCategories,
    customCategories,
    activeCategoryFilter,
    categorySearchQuery,
    // Overlays
    overlayChannels,
    toggleOverlay,
  } = useAppStore();

  const [showAddMenu, setShowAddMenu] = useState(false);

  // Handle overlay channel toggle (1-8)
  const handleOverlayToggle = (sourceId: string, channel: number) => {
    const overlayChannel = overlayChannels.find(c => c.id === channel);

    if (overlayChannel?.sourceId === sourceId && overlayChannel.active) {
      // If this source is already active on this channel, deactivate it
      toggleOverlay(channel, undefined);
    } else {
      // Set this source as the overlay and activate
      toggleOverlay(channel, sourceId);
    }
  };

  // Check if a source is active on a specific overlay channel
  const isSourceOnOverlay = (sourceId: string, channel: number): boolean => {
    const overlayChannel = overlayChannels.find(c => c.id === channel);
    return overlayChannel?.sourceId === sourceId && overlayChannel.active;
  };

  const activeScene = scenes.find((s) => s.id === activeSceneId);

  // Get all categories for filtering
  const allCategories = [...inputCategories, ...customCategories.filter(c => c.enabled)];

  // Filter sources based on active category and search
  const sceneSources = sources.filter((s) => {
    const isInScene = activeScene?.sources.includes(s.id);
    if (!isInScene) return false;

    // Search filter
    if (activeCategoryFilter === 'search' && categorySearchQuery) {
      return s.name.toLowerCase().includes(categorySearchQuery.toLowerCase());
    }

    // Category filter
    if (activeCategoryFilter && activeCategoryFilter !== 'search') {
      return s.categoryId === activeCategoryFilter;
    }

    // Show all
    return true;
  });

  const handleAddSource = async (type: Source['type']) => {
    let newSource: Omit<Source, 'id'> = {
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${sources.length + 1}`,
      type,
      enabled: true,
      muted: false,
      volume: 1,
      position: { x: 0, y: 0 },
      size: { width: 1920, height: 1080 },
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
    };

    if (type === 'webcam') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1920, height: 1080 },
          audio: true,
        });
        newSource = { ...newSource, stream };
      } catch (error) {
        console.error('Failed to access webcam:', error);
        return;
      }
    } else if (type === 'video') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const videoElement = document.createElement('video');
          videoElement.src = URL.createObjectURL(file);
          videoElement.loop = true;
          videoElement.muted = false;
          videoElement.onloadedmetadata = () => {
            const sourceId = addSource({
              ...newSource,
              name: file.name,
              videoElement,
              size: { width: videoElement.videoWidth || 1920, height: videoElement.videoHeight || 1080 },
            });
            addSourceToScene(activeSceneId, sourceId);
            videoElement.play();
          };
        }
      };
      input.click();
      setShowAddMenu(false);
      return;
    } else if (type === 'image') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const img = new window.Image();
          img.src = URL.createObjectURL(file);
          img.onload = () => {
            const sourceId = addSource({
              ...newSource,
              name: file.name,
              size: { width: img.naturalWidth || 1920, height: img.naturalHeight || 1080 },
              imageUrl: img.src,
            } as Omit<Source, 'id'>);
            addSourceToScene(activeSceneId, sourceId);
          };
        }
      };
      input.click();
      setShowAddMenu(false);
      return;
    } else if (type === 'screen') {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: 1920, height: 1080 },
          audio: true,
        });
        newSource = { ...newSource, stream, name: 'Screen Capture' };
      } catch (error) {
        console.error('Failed to capture screen:', error);
        return;
      }
    } else if (type === 'color') {
      newSource = { ...newSource, name: 'Solid Color', color: '#00d4ff' } as Omit<Source, 'id'>;
    }

    const sourceId = addSource(newSource);
    addSourceToScene(activeSceneId, sourceId);
    setShowAddMenu(false);
  };

  return (
    <div className={styles.thumbnailsContainer}>
      {/* Category Filter Bar */}
      <CategoryBar />

      {/* Thumbnails Scroll Area */}
      <div className={styles.thumbnailsScroll}>
        {sceneSources.map((source, index) => {
          const category = allCategories.find(c => c.id === source.categoryId);
          return (
            <SourceThumbnail
              key={source.id}
              source={source}
              index={index + 1}
              isSelected={source.id === selectedSourceId}
              isPreview={source.id === previewSourceId}
              isProgram={source.id === programSourceId}
              categoryColor={category?.color}
              categories={allCategories}
              onSelect={() => {
                selectSource(source.id);
                // Set as preview source when clicking
                if (source.type === 'video') {
                  setPreviewSource(source.id);
                }
              }}
              onSendToProgram={() => {
                // Send to program (Cut button)
                if (source.id === previewSourceId) {
                  swapPreviewProgram();
                } else {
                  // Set this source as program directly
                  setProgramSource(source.id);
                }
              }}
              onRemove={() => removeSource(source.id)}
              onToggleMute={() => updateSource(source.id, { muted: !source.muted })}
              onOverlayToggle={(channel) => handleOverlayToggle(source.id, channel)}
              onCategoryChange={(categoryId) => updateSource(source.id, { categoryId: categoryId || undefined })}
              isOnOverlay={(channel) => isSourceOnOverlay(source.id, channel)}
            />
          );
        })}

        {/* Add Input Button */}
        <div className={styles.addSourceContainer}>
          <button
            className={styles.addSourceButton}
            onClick={() => setShowAddMenu(!showAddMenu)}
          >
            <Plus size={20} />
            <span>Add Input</span>
          </button>

          {showAddMenu && (
            <div className={styles.addMenu}>
              <button onClick={() => handleAddSource('webcam')}>
                <Camera size={14} /> Camera
              </button>
              <button onClick={() => handleAddSource('screen')}>
                <Monitor size={14} /> Screen
              </button>
              <button onClick={() => handleAddSource('video')}>
                <FileVideo size={14} /> Video
              </button>
              <button onClick={() => handleAddSource('image')}>
                <Image size={14} /> Image
              </button>
              <button onClick={() => handleAddSource('color')}>
                <Palette size={14} /> Color
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface SourceThumbnailProps {
  source: Source;
  index: number;
  isSelected: boolean;
  isPreview: boolean;
  isProgram: boolean;
  categoryColor?: string;
  onSelect: () => void;
  onSendToProgram: () => void;
  onRemove: () => void;
  onToggleMute: () => void;
  onOverlayToggle: (channel: number) => void;
  onCategoryChange: (categoryId: string | null) => void;
  isOnOverlay: (channel: number) => boolean;
  categories: { id: string; name: string; color: string }[];
}

function SourceThumbnail({
  source,
  index,
  isSelected,
  isPreview,
  isProgram,
  categoryColor,
  onSelect,
  onSendToProgram,
  onRemove,
  onToggleMute,
  onOverlayToggle,
  onCategoryChange,
  isOnOverlay,
  categories,
}: SourceThumbnailProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);

  useEffect(() => {
    if (source.stream && videoRef.current) {
      videoRef.current.srcObject = source.stream;
    }
  }, [source.stream]);

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowCategoryMenu(true);
  };

  return (
    <div
      className={`${styles.thumbnail} ${isSelected ? styles.selected : ''} ${isPreview ? styles.inPreview : ''} ${isProgram ? styles.inProgram : ''}`}
      onClick={onSelect}
      onContextMenu={handleContextMenu}
    >
      {/* Category color indicator */}
      {categoryColor && (
        <div
          className={styles.categoryIndicator}
          style={{ backgroundColor: categoryColor }}
        />
      )}

      {/* Category assignment menu */}
      {showCategoryMenu && (
        <div className={styles.categoryMenu} onClick={(e) => e.stopPropagation()}>
          <button
            className={styles.categoryMenuItem}
            onClick={() => { onCategoryChange(null); setShowCategoryMenu(false); }}
          >
            <div className={styles.categoryColorDot} style={{ backgroundColor: '#666' }} />
            None
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`${styles.categoryMenuItem} ${source.categoryId === cat.id ? styles.active : ''}`}
              onClick={() => { onCategoryChange(cat.id); setShowCategoryMenu(false); }}
            >
              <div className={styles.categoryColorDot} style={{ backgroundColor: cat.color }} />
              {cat.name || cat.id}
            </button>
          ))}
          <div className={styles.categoryMenuDivider} />
          <button
            className={styles.categoryMenuItem}
            onClick={() => setShowCategoryMenu(false)}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Backdrop to close menu */}
      {showCategoryMenu && (
        <div className={styles.menuBackdrop} onClick={() => setShowCategoryMenu(false)} />
      )}

      {/* Header with index and source name + close button */}
      <div className={`${styles.thumbnailHeader} ${isProgram ? styles.program : ''} ${isPreview ? styles.preview : ''}`}>
        <span className={styles.sourceIndex}>{index}</span>
        <span className={styles.sourceName}>{source.name}</span>
        <button className={styles.closeBtn} onClick={handleClose}>
          <X size={10} />
        </button>
      </div>

      {/* Video Preview */}
      <div className={styles.thumbnailPreview}>
        <ThumbnailContent source={source} videoRef={videoRef} />
        {/* Progress bar for video */}
        {source.type === 'video' && (
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: '60%' }} />
          </div>
        )}
      </div>

      {/* First Control Row: 1 2 3 4 GO Cut - Overlay channels */}
      <div className={styles.controlsRow}>
        {[1, 2, 3, 4].map((num) => (
          <button
            key={num}
            className={`${styles.numBtn} ${isOnOverlay(num) ? styles.numBtnActive : ''}`}
            onClick={(e) => { e.stopPropagation(); onOverlayToggle(num); }}
            title={`Overlay ${num}`}
          >
            {num}
          </button>
        ))}
        <button className={styles.goBtn} onClick={(e) => { e.stopPropagation(); onSendToProgram(); }}>GO</button>
        <button className={styles.cutBtn} onClick={(e) => { e.stopPropagation(); onSendToProgram(); }}>Cut</button>
      </div>

      {/* Second Control Row: 5 6 7 8 Audio icons - Overlay channels */}
      <div className={styles.controlsRow}>
        {[5, 6, 7, 8].map((num) => (
          <button
            key={num}
            className={`${styles.numBtn} ${isOnOverlay(num) ? styles.numBtnActive : ''}`}
            onClick={(e) => { e.stopPropagation(); onOverlayToggle(num); }}
            title={`Overlay ${num}`}
          >
            {num}
          </button>
        ))}
        <button
          className={`${styles.audioBtn} ${source.muted ? '' : styles.audioActive}`}
          onClick={(e) => { e.stopPropagation(); onToggleMute(); }}
        >
          Audio
        </button>
        <button className={styles.iconBtn} title="Preview">
          <Monitor size={10} />
        </button>
        <button className={styles.iconBtn} title="Settings">
          <Settings size={10} />
        </button>
      </div>

      {/* Third Control Row for video: playback controls */}
      {source.type === 'video' && source.videoElement && (
        <div className={styles.controlsRow}>
          <button
            className={styles.iconBtn}
            onClick={(e) => {
              e.stopPropagation();
              if (source.videoElement) {
                source.videoElement.currentTime = 0;
              }
            }}
            title="Restart"
          >
            <RotateCcw size={10} />
          </button>
          <button
            className={`${styles.iconBtn} ${source.videoElement.loop ? styles.loopActive : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if (source.videoElement) {
                source.videoElement.loop = !source.videoElement.loop;
              }
            }}
            title="Loop"
          >
            <Repeat size={10} />
          </button>
          <button
            className={`${styles.playbackBtn} ${source.isPlaying ? styles.playing : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if (source.videoElement) {
                if (source.videoElement.paused) {
                  source.videoElement.play().catch(() => {});
                } else {
                  source.videoElement.pause();
                }
              }
            }}
            title={source.isPlaying ? 'Pause' : 'Play'}
          >
            <Play size={12} />
          </button>
        </div>
      )}
    </div>
  );
}

function ThumbnailContent({ source, videoRef }: { source: Source; videoRef: React.RefObject<HTMLVideoElement | null> }) {
  if ((source.type === 'webcam' || source.type === 'screen') && source.stream) {
    return (
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={styles.thumbnailVideo}
      />
    );
  }

  if (source.type === 'video' && source.videoElement) {
    return (
      <video
        ref={(el) => {
          if (el && source.videoElement) {
            el.src = source.videoElement.src;
            el.currentTime = source.videoElement.currentTime;
            el.loop = true;
            el.muted = true;
            el.play().catch(() => {});
          }
        }}
        autoPlay
        loop
        muted
        playsInline
        className={styles.thumbnailVideo}
      />
    );
  }

  if (source.type === 'image' && source.imageUrl) {
    return (
      <img src={source.imageUrl} alt={source.name} className={styles.thumbnailImage} />
    );
  }

  if (source.type === 'color') {
    return (
      <div
        className={styles.thumbnailColor}
        style={{ backgroundColor: source.color || '#000' }}
      />
    );
  }

  return (
    <div className={styles.thumbnailPlaceholder}>
      {source.type}
    </div>
  );
}
