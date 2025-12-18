import { useState } from 'react';
import {
  Camera,
  FileVideo,
  Image,
  Monitor,
  Palette,
  Globe,
  Plus,
  ChevronDown,
  ChevronRight,
  Trash2,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  Layers,
} from 'lucide-react';
import { useAppStore, type Source } from '../../stores/appStore';
import styles from './Sidebar.module.css';

const SOURCE_ICONS: Record<Source['type'], React.ElementType> = {
  webcam: Camera,
  video: FileVideo,
  image: Image,
  screen: Monitor,
  color: Palette,
  browser: Globe,
};

interface SourceCategory {
  id: string;
  name: string;
  types: Source['type'][];
}

const SOURCE_CATEGORIES: SourceCategory[] = [
  { id: 'capture', name: 'Capture', types: ['webcam', 'screen'] },
  { id: 'media', name: 'Media', types: ['video', 'image'] },
  { id: 'other', name: 'Other', types: ['color', 'browser'] },
];

export function Sidebar() {
  const {
    sources,
    scenes,
    activeSceneId,
    selectedSourceId,
    selectSource,
    updateSource,
    removeSource,
    addSource,
    addScene,
    setActiveScene,
    addSourceToScene,
  } = useAppStore();

  const [expandedCategories, setExpandedCategories] = useState<string[]>(['capture', 'media']);
  const [showAddSource, setShowAddSource] = useState(false);

  // Helper to add source and automatically add to active scene
  const addSourceAndAddToScene = (source: Omit<Source, 'id'>) => {
    const sourceId = addSource(source);
    addSourceToScene(activeSceneId, sourceId);
    return sourceId;
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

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
      // Open file picker for video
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
            addSourceAndAddToScene({
              ...newSource,
              name: file.name,
              videoElement,
              size: { width: videoElement.videoWidth || 1920, height: videoElement.videoHeight || 1080 },
            });
            videoElement.play();
          };
        }
      };
      input.click();
      setShowAddSource(false);
      return;
    } else if (type === 'image') {
      // Open file picker for image
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const img = new window.Image();
          img.src = URL.createObjectURL(file);
          img.onload = () => {
            addSourceAndAddToScene({
              ...newSource,
              name: file.name,
              size: { width: img.naturalWidth || 1920, height: img.naturalHeight || 1080 },
              imageUrl: img.src,
            } as Omit<Source, 'id'>);
          };
        }
      };
      input.click();
      setShowAddSource(false);
      return;
    } else if (type === 'screen') {
      // Screen capture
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
      // Solid color - add with default color
      newSource = { ...newSource, name: 'Solid Color', color: '#00d4ff' } as Omit<Source, 'id'>;
    }

    addSourceAndAddToScene(newSource);
    setShowAddSource(false);
  };

  const getSourcesByType = (types: Source['type'][]) => {
    return sources.filter((s) => types.includes(s.type));
  };

  return (
    <aside className={styles.sidebar}>
      {/* Scenes Section */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <Layers size={14} />
          <span>Scenes</span>
          <button
            className={styles.addButton}
            onClick={() => addScene(`Scene ${scenes.length + 1}`)}
            title="Add Scene"
          >
            <Plus size={14} />
          </button>
        </div>
        <div className={styles.scenesList}>
          {scenes.map((scene) => (
            <button
              key={scene.id}
              className={`${styles.sceneItem} ${scene.id === activeSceneId ? styles.active : ''}`}
              onClick={() => setActiveScene(scene.id)}
            >
              <span className={styles.sceneName}>{scene.name}</span>
              <span className={styles.sourceCount}>{scene.sources.length}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sources Section */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <Camera size={14} />
          <span>Sources</span>
          <button
            className={styles.addButton}
            onClick={() => setShowAddSource(!showAddSource)}
            title="Add Source"
          >
            <Plus size={14} />
          </button>
        </div>

        {showAddSource && (
          <div className={styles.addSourcePanel}>
            <div className={styles.addSourceTitle}>Add Source</div>
            <div className={styles.addSourceGrid}>
              {Object.entries(SOURCE_ICONS).map(([type, Icon]) => (
                <button
                  key={type}
                  className={styles.addSourceItem}
                  onClick={() => handleAddSource(type as Source['type'])}
                >
                  <Icon size={20} />
                  <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.sourcesList}>
          {SOURCE_CATEGORIES.map((category) => {
            const categorySources = getSourcesByType(category.types);
            const isExpanded = expandedCategories.includes(category.id);

            return (
              <div key={category.id} className={styles.category}>
                <button
                  className={styles.categoryHeader}
                  onClick={() => toggleCategory(category.id)}
                >
                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>{category.name}</span>
                  <span className={styles.categoryCount}>{categorySources.length}</span>
                </button>

                {isExpanded && (
                  <div className={styles.categoryContent}>
                    {categorySources.length === 0 ? (
                      <div className={styles.emptyCategory}>No sources</div>
                    ) : (
                      categorySources.map((source) => {
                        const Icon = SOURCE_ICONS[source.type];
                        return (
                          <div
                            key={source.id}
                            className={`${styles.sourceItem} ${
                              source.id === selectedSourceId ? styles.selected : ''
                            }`}
                            onClick={() => selectSource(source.id)}
                          >
                            <Icon size={14} className={styles.sourceIcon} />
                            <span className={styles.sourceName}>{source.name}</span>
                            <div className={styles.sourceActions}>
                              <button
                                className={styles.sourceAction}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSource(source.id, { visible: !source.visible });
                                }}
                                title={source.visible ? 'Hide' : 'Show'}
                              >
                                {source.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                              </button>
                              <button
                                className={styles.sourceAction}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSource(source.id, { muted: !source.muted });
                                }}
                                title={source.muted ? 'Unmute' : 'Mute'}
                              >
                                {source.muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                              </button>
                              <button
                                className={`${styles.sourceAction} ${styles.danger}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeSource(source.id);
                                }}
                                title="Remove"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
