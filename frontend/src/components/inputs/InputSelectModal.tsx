import { useState, useRef } from 'react';
import {
  X,
  Video,
  Disc,
  List,
  Camera,
  Image,
  Monitor,
  Palette,
  Music,
  Mic,
  Type,
  Layout,
  Globe,
  Phone,
  Search,
  Play,
  Clock,
  Layers,
  Presentation,
  Film,
} from 'lucide-react';
import styles from './InputSelectModal.module.css';

interface InputSelectModalProps {
  onClose: () => void;
  onSelectInput: (type: string, options?: Record<string, unknown>) => void;
}

export interface InputSelectionResult {
  type: string;
  file?: File;
  fileUrl?: string;
  fileName?: string;
  videoElement?: HTMLVideoElement;
}

const INPUT_TYPES = [
  { id: 'video', name: 'Vidéo', icon: Video },
  { id: 'dvd', name: 'DVD', icon: Disc },
  { id: 'list', name: 'Liste', icon: List },
  { id: 'camera', name: 'Appareil photo', icon: Camera },
  { id: 'ndi', name: 'Capture NDI / OMT / Bureau', icon: Monitor },
  { id: 'stream', name: 'Stream / SRT', icon: Play },
  { id: 'replay', name: 'Instant Replay', icon: Clock },
  { id: 'sequence', name: "Séquence d'images / Stinger", icon: Layers },
  { id: 'delay', name: 'Retard vidéo', icon: Film },
  { id: 'image', name: 'Image', icon: Image },
  { id: 'photos', name: 'Photos', icon: Image },
  { id: 'powerpoint', name: 'PowerPoint', icon: Presentation },
  { id: 'color', name: 'Couleur', icon: Palette },
  { id: 'audio', name: 'Acoustique', icon: Music },
  { id: 'audioinput', name: 'Entrée audio', icon: Mic },
  { id: 'title', name: 'Titre', icon: Type },
  { id: 'virtualset', name: 'Virtual Set', icon: Layout },
  { id: 'browser', name: 'Navigateur Web', icon: Globe },
  { id: 'videocall', name: 'Appel vidéo', icon: Phone },
  { id: 'zoom', name: 'Zoom', icon: Search },
  { id: 'teleprompter', name: 'Téléstrateur', icon: Type },
];

export function InputSelectModal({ onClose, onSelectInput }: InputSelectModalProps) {
  const [selectedType, setSelectedType] = useState<string>('video');
  const [filePath, setFilePath] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);

  const handleBrowse = () => {
    const input = document.createElement('input');
    input.type = 'file';

    if (selectedType === 'video') {
      input.accept = 'video/*';
    } else if (selectedType === 'image' || selectedType === 'photos') {
      input.accept = 'image/*';
    } else if (selectedType === 'audio' || selectedType === 'audioinput') {
      input.accept = 'audio/*';
    }

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setFilePath(file.name);
        setSelectedFile(file);

        // Create blob URL for preview and playback
        if (fileUrl) {
          URL.revokeObjectURL(fileUrl);
        }
        const url = URL.createObjectURL(file);
        setFileUrl(url);

      }
    };
    input.click();
  };

  const handleOk = () => {
    if (selectedFile && fileUrl) {
      onSelectInput(selectedType, {
        file: selectedFile,
        fileUrl: fileUrl,
        fileName: filePath,
        quantity
      });
    } else {
      onSelectInput(selectedType, { filePath, quantity });
    }
    onClose();
  };

  const handleClear = () => {
    if (fileUrl) {
      URL.revokeObjectURL(fileUrl);
    }
    setFilePath('');
    setSelectedFile(null);
    setFileUrl(null);
  };

  const selectedInputType = INPUT_TYPES.find(t => t.id === selectedType);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerIcon}>
            <Layers size={16} />
          </div>
          <span className={styles.headerTitle}>Input Select</span>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* Left Panel - Input Types */}
          <div className={styles.inputList}>
            {INPUT_TYPES.map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  className={`${styles.inputItem} ${selectedType === type.id ? styles.selected : ''}`}
                  onClick={() => setSelectedType(type.id)}
                >
                  <Icon size={16} />
                  <span>{type.name}</span>
                </button>
              );
            })}
          </div>

          {/* Right Panel - Options */}
          <div className={styles.optionsPanel}>
            <div className={styles.optionsHeader}>
              Select the {selectedInputType?.name} file to open.
            </div>

            <div className={styles.fileSelector}>
              <input
                type="text"
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                className={styles.fileInput}
                placeholder=""
              />
              <button className={styles.browseBtn} onClick={handleBrowse}>
                Parcourir
              </button>
            </div>

            {/* Preview Area */}
            <div className={styles.previewArea}>
              {fileUrl && selectedType === 'video' && (
                <video
                  ref={videoPreviewRef}
                  src={fileUrl}
                  className={styles.previewVideo}
                  controls
                  muted
                  autoPlay
                  loop
                />
              )}
              {fileUrl && (selectedType === 'image' || selectedType === 'photos') && (
                <img
                  src={fileUrl}
                  alt="Preview"
                  className={styles.previewImage}
                />
              )}
              {!fileUrl && filePath && (
                <div className={styles.previewPlaceholder}>
                  Aperçu: {filePath}
                </div>
              )}
            </div>

            {/* Options */}
            <div className={styles.optionsFooter}>
              <label className={styles.checkbox}>
                <input type="checkbox" />
                <span>Vidéo contient un canal Alpha</span>
              </label>
              <label className={styles.checkbox}>
                <input type="checkbox" />
                <span>Vidéo est entrelacé</span>
              </label>
              <button className={styles.clearBtn} onClick={handleClear}>Effacer</button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <div className={styles.quantitySelector}>
            <span>Nombre</span>
            <select
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className={styles.quantitySelect}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className={styles.footerButtons}>
            <button className={styles.okBtn} onClick={handleOk}>OK</button>
            <button className={styles.cancelBtn} onClick={onClose}>Résilier</button>
          </div>
        </div>
      </div>
    </div>
  );
}
