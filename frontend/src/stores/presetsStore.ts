import { create } from 'zustand';
import { useAppStore, type Source, type Scene, type StreamingDestination, type StreamingConfig, type RecordingConfig } from './appStore';
import { useTitlesStore, type LowerThird } from './titlesStore';

export interface Preset {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  // Serializable data (no DOM elements)
  sources: SerializedSource[];
  scenes: Scene[];
  activeSceneId: string;
  streamingDestinations: StreamingDestination[];
  streamingConfig: StreamingConfig;
  recordingConfig: RecordingConfig;
  titles: LowerThird[];
  // Preview/Program state
  previewSourceId: string | null;
  programSourceId: string | null;
}

// Serialized source without DOM elements
export interface SerializedSource {
  id: string;
  name: string;
  type: Source['type'];
  enabled: boolean;
  muted: boolean;
  volume: number;
  layer?: number;
  // For video: store the URL instead of videoElement
  videoUrl?: string;
  imageUrl?: string;
  color?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  isPlaying?: boolean;
}

export interface VideoFormat {
  id: string;
  label: string;
  resolution: string;
  fps: number;
}

interface PresetsState {
  presets: Preset[];
  currentPresetId: string | null;
  lastPresetId: string | null;
  isModified: boolean;

  // Actions
  createNewPreset: (name?: string, format?: VideoFormat) => void;
  savePreset: () => void;
  savePresetAs: (name: string) => void;
  loadPreset: (id: string, selectedSourceIds?: string[]) => void;
  appendPreset: (id: string, selectedSourceIds?: string[]) => void;
  loadLastPreset: () => void;
  deletePreset: (id: string) => void;
  renamePreset: (id: string, name: string) => void;
  markAsModified: () => void;

  // Import/Export
  exportPreset: (id: string) => string;
  importPreset: (jsonData: string) => void;

  // Persistence
  loadPresetsFromStorage: () => void;
  savePresetsToStorage: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

// Serialize source (remove DOM elements)
const serializeSource = (source: Source): SerializedSource => {
  const serialized: SerializedSource = {
    id: source.id,
    name: source.name,
    type: source.type,
    enabled: source.enabled,
    muted: source.muted,
    volume: source.volume,
    layer: source.layer,
    position: source.position,
    size: source.size,
    rotation: source.rotation,
    opacity: source.opacity,
    locked: source.locked,
    visible: source.visible,
    isPlaying: source.isPlaying,
  };

  // Store URLs for media
  if (source.type === 'video' && source.videoElement) {
    serialized.videoUrl = source.videoElement.src;
  }
  if (source.type === 'image') {
    serialized.imageUrl = source.imageUrl;
  }
  if (source.type === 'color') {
    serialized.color = source.color;
  }

  return serialized;
};

// Capture current app state as a preset
const captureCurrentState = (): Omit<Preset, 'id' | 'name' | 'createdAt' | 'updatedAt'> => {
  const appState = useAppStore.getState();
  const titlesState = useTitlesStore.getState();

  return {
    sources: appState.sources.map(serializeSource),
    scenes: appState.scenes,
    activeSceneId: appState.activeSceneId,
    streamingDestinations: appState.streamingDestinations,
    streamingConfig: appState.streamingConfig,
    recordingConfig: appState.recordingConfig,
    titles: titlesState.titles,
    previewSourceId: appState.previewSourceId,
    programSourceId: appState.programSourceId,
  };
};

// Restore state from a preset
const restoreFromPreset = async (preset: Preset) => {
  const appStore = useAppStore.getState();
  const titlesStore = useTitlesStore.getState();

  // Clear current sources
  appStore.sources.forEach(s => appStore.removeSource(s.id));

  // Restore sources (recreate video elements for video sources)
  for (const serializedSource of preset.sources) {
    let newSource: Omit<Source, 'id'> = {
      name: serializedSource.name,
      type: serializedSource.type,
      enabled: serializedSource.enabled,
      muted: serializedSource.muted,
      volume: serializedSource.volume,
      layer: serializedSource.layer,
      position: serializedSource.position,
      size: serializedSource.size,
      rotation: serializedSource.rotation,
      opacity: serializedSource.opacity,
      locked: serializedSource.locked,
      visible: serializedSource.visible,
      isPlaying: serializedSource.isPlaying,
    };

    if (serializedSource.type === 'video' && serializedSource.videoUrl) {
      // Recreate video element
      const video = document.createElement('video');
      video.src = serializedSource.videoUrl;
      video.loop = true;
      video.muted = serializedSource.muted;
      video.volume = serializedSource.volume;
      video.preload = 'auto';

      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => resolve(); // Continue even if video fails to load
      });

      newSource = { ...newSource, videoElement: video };
    } else if (serializedSource.type === 'image') {
      newSource = { ...newSource, imageUrl: serializedSource.imageUrl };
    } else if (serializedSource.type === 'color') {
      newSource = { ...newSource, color: serializedSource.color };
    }

    // Add source with original ID
    const sourceId = appStore.addSource(newSource);

    // Update the source ID mapping if needed
    if (sourceId !== serializedSource.id) {
      // Update references in scenes
      preset.scenes.forEach(scene => {
        const idx = scene.sources.indexOf(serializedSource.id);
        if (idx !== -1) {
          scene.sources[idx] = sourceId;
        }
      });

      // Update preview/program IDs
      if (preset.previewSourceId === serializedSource.id) {
        preset.previewSourceId = sourceId;
      }
      if (preset.programSourceId === serializedSource.id) {
        preset.programSourceId = sourceId;
      }
    }
  }

  // Restore scenes (simplified - would need more work for full scene management)
  // For now, just restore the active scene
  if (preset.activeSceneId) {
    appStore.setActiveScene(preset.activeSceneId);
  }

  // Restore streaming config
  appStore.updateStreamingConfig(preset.streamingConfig);

  // Restore recording config
  appStore.updateRecordingConfig(preset.recordingConfig);

  // Restore titles
  titlesStore.titles.forEach(t => titlesStore.removeTitle(t.id));
  preset.titles.forEach(title => {
    titlesStore.addTitle({
      name: title.name,
      text: title.text,
      style: title.style,
      isVisible: title.isVisible,
    });
  });

  // Restore preview/program
  if (preset.previewSourceId) {
    appStore.setPreviewSource(preset.previewSourceId);
  }
  if (preset.programSourceId) {
    appStore.setProgramSource(preset.programSourceId);
  }
};

const STORAGE_KEY = 'terranomix_presets';
const LAST_PRESET_KEY = 'terranomix_last_preset';

export const usePresetsStore = create<PresetsState>((set, get) => ({
  presets: [],
  currentPresetId: null,
  lastPresetId: null,
  isModified: false,

  createNewPreset: (name = 'Nouveau préréglage', format?: VideoFormat) => {
    const id = generateId();
    const now = new Date().toISOString();
    const appStore = useAppStore.getState();

    // If format provided, update streaming/recording config
    if (format) {
      const [width, height] = format.resolution.split('x').map(Number);
      appStore.updateStreamingConfig({ width, height, fps: format.fps });
      appStore.updateRecordingConfig({ width, height, fps: format.fps });
    }

    // Clear all sources for a fresh start
    appStore.sources.forEach(s => appStore.removeSource(s.id));

    // Reset preview/program
    appStore.setPreviewSource(null);
    appStore.setProgramSource(null);

    const newPreset: Preset = {
      id,
      name,
      createdAt: now,
      updatedAt: now,
      ...captureCurrentState(),
    };

    set((state) => ({
      presets: [...state.presets, newPreset],
      currentPresetId: id,
      isModified: false,
    }));

    get().savePresetsToStorage();
  },

  savePreset: () => {
    const { currentPresetId, presets } = get();
    if (!currentPresetId) {
      get().createNewPreset();
      return;
    }

    const updatedPresets = presets.map((p) =>
      p.id === currentPresetId
        ? {
            ...p,
            ...captureCurrentState(),
            updatedAt: new Date().toISOString(),
          }
        : p
    );

    set({
      presets: updatedPresets,
      isModified: false,
      lastPresetId: currentPresetId,
    });

    localStorage.setItem(LAST_PRESET_KEY, currentPresetId);
    get().savePresetsToStorage();
  },

  savePresetAs: (name: string) => {
    const id = generateId();
    const now = new Date().toISOString();

    const newPreset: Preset = {
      id,
      name,
      createdAt: now,
      updatedAt: now,
      ...captureCurrentState(),
    };

    set((state) => ({
      presets: [...state.presets, newPreset],
      currentPresetId: id,
      lastPresetId: id,
      isModified: false,
    }));

    localStorage.setItem(LAST_PRESET_KEY, id);
    get().savePresetsToStorage();
  },

  loadPreset: async (id: string, selectedSourceIds?: string[]) => {
    const preset = get().presets.find((p) => p.id === id);
    if (!preset) return;

    // Filter sources if selectedSourceIds provided
    const filteredPreset = selectedSourceIds
      ? { ...preset, sources: preset.sources.filter(s => selectedSourceIds.includes(s.id)) }
      : preset;

    await restoreFromPreset(filteredPreset);

    set({
      currentPresetId: id,
      lastPresetId: id,
      isModified: false,
    });

    localStorage.setItem(LAST_PRESET_KEY, id);
  },

  appendPreset: async (id: string, selectedSourceIds?: string[]) => {
    const preset = get().presets.find((p) => p.id === id);
    if (!preset) return;

    const appStore = useAppStore.getState();

    // Filter sources if selectedSourceIds provided
    const sourcesToAdd = selectedSourceIds
      ? preset.sources.filter(s => selectedSourceIds.includes(s.id))
      : preset.sources;

    // Add sources without clearing existing ones
    for (const serializedSource of sourcesToAdd) {
      let newSource: Omit<Source, 'id'> = {
        name: serializedSource.name,
        type: serializedSource.type,
        enabled: serializedSource.enabled,
        muted: serializedSource.muted,
        volume: serializedSource.volume,
        layer: serializedSource.layer,
        position: serializedSource.position,
        size: serializedSource.size,
        rotation: serializedSource.rotation,
        opacity: serializedSource.opacity,
        locked: serializedSource.locked,
        visible: serializedSource.visible,
        isPlaying: serializedSource.isPlaying,
      };

      if (serializedSource.type === 'video' && serializedSource.videoUrl) {
        const video = document.createElement('video');
        video.src = serializedSource.videoUrl;
        video.loop = true;
        video.muted = serializedSource.muted;
        video.volume = serializedSource.volume;
        video.preload = 'auto';

        await new Promise<void>((resolve) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => resolve();
        });

        newSource = { ...newSource, videoElement: video };
      } else if (serializedSource.type === 'image') {
        newSource = { ...newSource, imageUrl: serializedSource.imageUrl };
      } else if (serializedSource.type === 'color') {
        newSource = { ...newSource, color: serializedSource.color };
      }

      const sourceId = appStore.addSource(newSource);
      appStore.addSourceToScene(appStore.activeSceneId, sourceId);
    }

    set({ isModified: true });
  },

  loadLastPreset: () => {
    const { lastPresetId, presets } = get();
    const storedLastId = localStorage.getItem(LAST_PRESET_KEY);
    const idToLoad = lastPresetId || storedLastId;

    if (idToLoad && presets.find((p) => p.id === idToLoad)) {
      get().loadPreset(idToLoad);
    }
  },

  deletePreset: (id: string) => {
    set((state) => ({
      presets: state.presets.filter((p) => p.id !== id),
      currentPresetId: state.currentPresetId === id ? null : state.currentPresetId,
    }));

    get().savePresetsToStorage();
  },

  renamePreset: (id: string, name: string) => {
    set((state) => ({
      presets: state.presets.map((p) =>
        p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p
      ),
    }));

    get().savePresetsToStorage();
  },

  markAsModified: () => {
    set({ isModified: true });
  },

  exportPreset: (id: string) => {
    const preset = get().presets.find((p) => p.id === id);
    if (!preset) return '';
    return JSON.stringify(preset, null, 2);
  },

  importPreset: (jsonData: string) => {
    try {
      const preset = JSON.parse(jsonData) as Preset;
      // Generate new ID to avoid conflicts
      preset.id = generateId();
      preset.name = `${preset.name} (importé)`;
      preset.createdAt = new Date().toISOString();
      preset.updatedAt = new Date().toISOString();

      set((state) => ({
        presets: [...state.presets, preset],
      }));

      get().savePresetsToStorage();
    } catch (error) {
      console.error('Failed to import preset:', error);
    }
  },

  loadPresetsFromStorage: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const presets = JSON.parse(stored) as Preset[];
        const lastPresetId = localStorage.getItem(LAST_PRESET_KEY);
        set({ presets, lastPresetId });
      }
    } catch (error) {
      console.error('Failed to load presets from storage:', error);
    }
  },

  savePresetsToStorage: () => {
    try {
      const { presets } = get();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    } catch (error) {
      console.error('Failed to save presets to storage:', error);
    }
  },
}));
