import { useAppStore, type Source } from '../../stores/appStore';
import {
  Move,
  RotateCw,
  Eye,
  Volume2,
  Lock,
  Unlock,
  Sliders,
  Film,
} from 'lucide-react';
import { VideoControls } from '../video/VideoControls';
import styles from './Inspector.module.css';

export function Inspector() {
  const { sources, selectedSourceId, updateSource } = useAppStore();

  const selectedSource = sources.find((s) => s.id === selectedSourceId);

  if (!selectedSource) {
    return (
      <aside className={styles.inspector}>
        <div className={styles.empty}>
          <Sliders size={32} className={styles.emptyIcon} />
          <p>Select a source to view its properties</p>
        </div>
      </aside>
    );
  }

  const handleUpdate = (updates: Partial<Source>) => {
    updateSource(selectedSource.id, updates);
  };

  return (
    <aside className={styles.inspector}>
      <div className={styles.header}>
        <h3 className={styles.title}>{selectedSource.name}</h3>
        <span className={styles.type}>{selectedSource.type}</span>
      </div>

      {/* Transform Section */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <Move size={14} />
          <span>Transform</span>
        </div>
        <div className={styles.sectionContent}>
          <div className={styles.row}>
            <label className={styles.label}>Position</label>
            <div className={styles.inputGroup}>
              <div className={styles.inputWrapper}>
                <span className={styles.inputLabel}>X</span>
                <input
                  type="number"
                  value={selectedSource.position.x}
                  onChange={(e) =>
                    handleUpdate({
                      position: { ...selectedSource.position, x: Number(e.target.value) },
                    })
                  }
                  className={styles.input}
                />
              </div>
              <div className={styles.inputWrapper}>
                <span className={styles.inputLabel}>Y</span>
                <input
                  type="number"
                  value={selectedSource.position.y}
                  onChange={(e) =>
                    handleUpdate({
                      position: { ...selectedSource.position, y: Number(e.target.value) },
                    })
                  }
                  className={styles.input}
                />
              </div>
            </div>
          </div>

          <div className={styles.row}>
            <label className={styles.label}>Size</label>
            <div className={styles.inputGroup}>
              <div className={styles.inputWrapper}>
                <span className={styles.inputLabel}>W</span>
                <input
                  type="number"
                  value={selectedSource.size.width}
                  onChange={(e) =>
                    handleUpdate({
                      size: { ...selectedSource.size, width: Number(e.target.value) },
                    })
                  }
                  className={styles.input}
                />
              </div>
              <div className={styles.inputWrapper}>
                <span className={styles.inputLabel}>H</span>
                <input
                  type="number"
                  value={selectedSource.size.height}
                  onChange={(e) =>
                    handleUpdate({
                      size: { ...selectedSource.size, height: Number(e.target.value) },
                    })
                  }
                  className={styles.input}
                />
              </div>
            </div>
          </div>

          <div className={styles.row}>
            <label className={styles.label}>
              <RotateCw size={12} />
              Rotation
            </label>
            <div className={styles.sliderWrapper}>
              <input
                type="range"
                min="-180"
                max="180"
                value={selectedSource.rotation}
                onChange={(e) => handleUpdate({ rotation: Number(e.target.value) })}
                className={styles.slider}
              />
              <span className={styles.sliderValue}>{selectedSource.rotation}°</span>
            </div>
          </div>
        </div>
      </div>

      {/* Appearance Section */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <Eye size={14} />
          <span>Appearance</span>
        </div>
        <div className={styles.sectionContent}>
          <div className={styles.row}>
            <label className={styles.label}>Opacity</label>
            <div className={styles.sliderWrapper}>
              <input
                type="range"
                min="0"
                max="100"
                value={selectedSource.opacity * 100}
                onChange={(e) => handleUpdate({ opacity: Number(e.target.value) / 100 })}
                className={styles.slider}
              />
              <span className={styles.sliderValue}>{Math.round(selectedSource.opacity * 100)}%</span>
            </div>
          </div>

          <div className={styles.row}>
            <label className={styles.label}>Visible</label>
            <button
              className={`${styles.toggle} ${selectedSource.visible ? styles.active : ''}`}
              onClick={() => handleUpdate({ visible: !selectedSource.visible })}
            >
              <Eye size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Audio Section */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <Volume2 size={14} />
          <span>Audio</span>
        </div>
        <div className={styles.sectionContent}>
          <div className={styles.row}>
            <label className={styles.label}>Volume</label>
            <div className={styles.sliderWrapper}>
              <input
                type="range"
                min="0"
                max="100"
                value={selectedSource.volume * 100}
                onChange={(e) => handleUpdate({ volume: Number(e.target.value) / 100 })}
                className={styles.slider}
                disabled={selectedSource.muted}
              />
              <span className={styles.sliderValue}>{Math.round(selectedSource.volume * 100)}%</span>
            </div>
          </div>

          <div className={styles.row}>
            <label className={styles.label}>Muted</label>
            <button
              className={`${styles.toggle} ${selectedSource.muted ? styles.active : ''}`}
              onClick={() => handleUpdate({ muted: !selectedSource.muted })}
            >
              <Volume2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Lock Section */}
      <div className={styles.section}>
        <div className={styles.sectionContent}>
          <div className={styles.row}>
            <label className={styles.label}>
              {selectedSource.locked ? <Lock size={12} /> : <Unlock size={12} />}
              Locked
            </label>
            <button
              className={`${styles.toggle} ${selectedSource.locked ? styles.active : ''}`}
              onClick={() => handleUpdate({ locked: !selectedSource.locked })}
            >
              {selectedSource.locked ? <Lock size={14} /> : <Unlock size={14} />}
            </button>
          </div>
        </div>
      </div>

      {/* Video Playback Controls */}
      {selectedSource.type === 'video' && selectedSource.videoElement && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <Film size={14} />
            <span>Playback</span>
          </div>
          <div className={styles.sectionContent}>
            <VideoControls source={selectedSource} />
          </div>
        </div>
      )}
    </aside>
  );
}
