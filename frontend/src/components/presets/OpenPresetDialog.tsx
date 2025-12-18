import { useState } from 'react';
import { X, Check } from 'lucide-react';
import { type Preset, type SerializedSource } from '../../stores/presetsStore';
import styles from './OpenPresetDialog.module.css';

interface OpenPresetDialogProps {
  preset: Preset;
  onClose: () => void;
  onOpen: (selectedSourceIds: string[]) => void;
  onAppend: (selectedSourceIds: string[]) => void;
}

export function OpenPresetDialog({ preset, onClose, onOpen, onAppend }: OpenPresetDialogProps) {
  // All sources selected by default
  const [selectedSources, setSelectedSources] = useState<Set<string>>(
    new Set(preset.sources.map(s => s.id))
  );

  const toggleSource = (id: string) => {
    const newSelected = new Set(selectedSources);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedSources(newSelected);
  };

  const selectAll = () => {
    setSelectedSources(new Set(preset.sources.map(s => s.id)));
  };

  const unselectAll = () => {
    setSelectedSources(new Set());
  };

  const handleOpen = () => {
    onOpen(Array.from(selectedSources));
  };

  const handleAppend = () => {
    onAppend(Array.from(selectedSources));
  };

  // Get format string from config
  const formatString = `${preset.streamingConfig.width}x${preset.streamingConfig.height} ${preset.streamingConfig.fps}fps`;

  // Get source type label
  const getTypeLabel = (type: SerializedSource['type']) => {
    switch (type) {
      case 'video': return 'Video';
      case 'image': return 'Image';
      case 'webcam': return 'Camera';
      case 'screen': return 'Screen';
      case 'color': return 'Color';
      case 'browser': return 'Browser';
      default: return type;
    }
  };

  // Get path/url for source
  const getSourcePath = (source: SerializedSource) => {
    if (source.videoUrl) return source.videoUrl;
    if (source.imageUrl) return source.imageUrl;
    if (source.color) return source.color;
    return '-';
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerIcon}>
            <div className={styles.logoGrid}>
              <div /><div /><div /><div />
            </div>
          </div>
          <span className={styles.headerTitle}>Open Preset</span>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Preset Info */}
        <div className={styles.presetInfo}>
          <span className={styles.presetName}>{preset.name}</span>
          <span className={styles.presetFormat}>{formatString}</span>
        </div>

        {/* Sources Table */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.checkCol}></th>
                <th className={styles.typeCol}>Type</th>
                <th className={styles.titleCol}>Title</th>
                <th className={styles.pathCol}>Path</th>
              </tr>
            </thead>
            <tbody>
              {preset.sources.length === 0 ? (
                <tr>
                  <td colSpan={4} className={styles.emptyRow}>
                    Aucune entrée dans ce préréglage
                  </td>
                </tr>
              ) : (
                preset.sources.map((source) => (
                  <tr
                    key={source.id}
                    className={selectedSources.has(source.id) ? styles.selected : ''}
                    onClick={() => toggleSource(source.id)}
                  >
                    <td className={styles.checkCol}>
                      <div className={`${styles.checkbox} ${selectedSources.has(source.id) ? styles.checked : ''}`}>
                        {selectedSources.has(source.id) && <Check size={12} />}
                      </div>
                    </td>
                    <td className={styles.typeCol}>{getTypeLabel(source.type)}</td>
                    <td className={styles.titleCol}>{source.name}</td>
                    <td className={styles.pathCol} title={getSourcePath(source)}>
                      {getSourcePath(source)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button className={styles.unselectBtn} onClick={unselectAll}>
            Unselect All
          </button>
          <div className={styles.footerRight}>
            <button className={styles.actionBtn} onClick={handleOpen}>
              Open
            </button>
            <button className={styles.actionBtn} onClick={handleAppend}>
              Append
            </button>
            <button className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
