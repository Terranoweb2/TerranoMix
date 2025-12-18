import { useState } from 'react';
import { X } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import styles from './NewPresetDialog.module.css';

// Common video formats
const VIDEO_FORMATS = [
  { id: 'hd1080p30', label: 'HD 1080 30p', resolution: '1920x1080', fps: 30 },
  { id: 'hd1080p2997', label: 'HD 1080 29.97p', resolution: '1920x1080', fps: 29.97 },
  { id: 'hd1080p25', label: 'HD 1080 25p', resolution: '1920x1080', fps: 25 },
  { id: 'hd1080p24', label: 'HD 1080 24p', resolution: '1920x1080', fps: 24 },
  { id: 'hd1080p60', label: 'HD 1080 60p', resolution: '1920x1080', fps: 60 },
  { id: 'hd1080p50', label: 'HD 1080 50p', resolution: '1920x1080', fps: 50 },
  { id: 'hd720p30', label: 'HD 720 30p', resolution: '1280x720', fps: 30 },
  { id: 'hd720p60', label: 'HD 720 60p', resolution: '1280x720', fps: 60 },
  { id: '4k30', label: '4K UHD 30p', resolution: '3840x2160', fps: 30 },
  { id: '4k60', label: '4K UHD 60p', resolution: '3840x2160', fps: 60 },
  { id: 'sd480p', label: 'SD 480p', resolution: '854x480', fps: 30 },
];

interface NewPresetDialogProps {
  onClose: () => void;
  onConfirm: (name: string, format: typeof VIDEO_FORMATS[0]) => void;
}

export function NewPresetDialog({ onClose, onConfirm }: NewPresetDialogProps) {
  const { streamingConfig } = useAppStore();

  // Find current format based on streaming config
  const currentFormat = VIDEO_FORMATS.find(
    f => f.resolution === `${streamingConfig.width}x${streamingConfig.height}` &&
         Math.abs(f.fps - streamingConfig.fps) < 1
  ) || VIDEO_FORMATS[0];

  const [selectedFormat, setSelectedFormat] = useState(currentFormat);

  const handleConfirm = () => {
    onConfirm('Nouveau préréglage', selectedFormat);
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
          <span className={styles.headerTitle}>New Preset</span>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          <p className={styles.description}>
            Create a new blank preset with the following video format
          </p>

          {/* Format Selector */}
          <select
            className={styles.formatSelect}
            value={selectedFormat.id}
            onChange={(e) => {
              const format = VIDEO_FORMATS.find(f => f.id === e.target.value);
              if (format) setSelectedFormat(format);
            }}
          >
            {VIDEO_FORMATS.map((format) => (
              <option key={format.id} value={format.id}>
                {format.label}          ({format.resolution}, {format.fps} fps)
              </option>
            ))}
          </select>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button className={styles.okBtn} onClick={handleConfirm}>
            OK
          </button>
          <button className={styles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
