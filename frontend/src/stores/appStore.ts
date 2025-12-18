import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Built-in category colors (6 predefined)
export const BUILTIN_CATEGORY_COLORS = {
  red: '#c0392b',
  green: '#27ae60',
  orange: '#e67e22',
  violet: '#8e44ad',
  aqua: '#00bcd4',
  blue: '#2980b9',
} as const;

export type BuiltinCategoryColor = keyof typeof BUILTIN_CATEGORY_COLORS;

// Input category for organizing sources
export interface InputCategory {
  id: string;
  name: string;
  color: string;
  isBuiltin: boolean;
  enabled: boolean; // For custom categories
}

// Default built-in categories
export const DEFAULT_BUILTIN_CATEGORIES: InputCategory[] = [
  { id: 'red', name: '', color: BUILTIN_CATEGORY_COLORS.red, isBuiltin: true, enabled: true },
  { id: 'green', name: 'Cameras', color: BUILTIN_CATEGORY_COLORS.green, isBuiltin: true, enabled: true },
  { id: 'orange', name: 'Videos', color: BUILTIN_CATEGORY_COLORS.orange, isBuiltin: true, enabled: true },
  { id: 'violet', name: 'Graphics', color: BUILTIN_CATEGORY_COLORS.violet, isBuiltin: true, enabled: true },
  { id: 'aqua', name: 'Misc', color: BUILTIN_CATEGORY_COLORS.aqua, isBuiltin: true, enabled: true },
  { id: 'blue', name: '', color: BUILTIN_CATEGORY_COLORS.blue, isBuiltin: true, enabled: true },
];

export interface Source {
  id: string;
  name: string;
  type: 'webcam' | 'video' | 'image' | 'screen' | 'color' | 'browser';
  enabled: boolean;
  muted: boolean;
  volume: number;
  layer?: number; // 1-8, determines z-index (1=back, 8=front)
  stream?: MediaStream;
  videoElement?: HTMLVideoElement;
  imageUrl?: string;
  videoUrl?: string; // Temporary URL for video files (session only)
  fileId?: string; // IndexedDB file ID (persisted across browser restarts)
  color?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  // Video playback state
  isPlaying?: boolean;
  currentTime?: number;
  duration?: number;
  // Category assignment
  categoryId?: string; // Reference to InputCategory.id
}

// Serializable version of Source (for localStorage persistence)
export interface SerializableSource {
  id: string;
  name: string;
  type: 'webcam' | 'video' | 'image' | 'screen' | 'color' | 'browser';
  enabled: boolean;
  muted: boolean;
  volume: number;
  layer?: number;
  imageUrl?: string;
  fileId?: string; // IndexedDB file ID (replaces videoUrl for persistence)
  color?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  isPlaying?: boolean;
  currentTime?: number;
  duration?: number;
  categoryId?: string;
}

export interface Scene {
  id: string;
  name: string;
  sources: string[];
  thumbnail?: string;
}

export interface AudioChannel {
  id: string;
  name: string;
  sourceId: string;
  muted: boolean;
  solo: boolean;
  volume: number;
  pan: number;
  meter: { left: number; right: number };
}

// Transition categories and effects based on vMix
export type TransitionCategory = 'cut' | 'fade' | 'zoom' | 'wipe' | 'slide' | 'fly' | 'special' | 'stinger';

export type TransitionEffect =
  // Cut (instant)
  | 'cut'
  // Fade effects
  | 'fade'
  | 'fadeBlack'
  | 'fadeWhite'
  // Zoom effects
  | 'zoom'
  | 'zoomIn'
  | 'zoomOut'
  // Wipe effects
  | 'wipe'
  | 'wipeLeft'
  | 'wipeRight'
  | 'wipeUp'
  | 'wipeDown'
  | 'wipeReverse'
  | 'verticalWipe'
  // Slide effects
  | 'slide'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'slideReverse'
  | 'verticalSlide'
  // Fly effects
  | 'fly'
  | 'flyLeft'
  | 'flyRight'
  | 'flyUp'
  | 'flyDown'
  | 'flyRotate'
  // Special effects
  | 'crossZoom'
  | 'cube'
  | 'cubeZoom'
  | 'merge'
  | 'barnDoor'
  | 'barnDoorHorizontal'
  | 'rollerDoor'
  | 'iris'
  | 'alphaFade'
  // Additional reverse effects
  | 'verticalWipeReverse'
  | 'verticalSlideReverse'
  // Stingers (1-8)
  | 'stinger1'
  | 'stinger2'
  | 'stinger3'
  | 'stinger4'
  | 'stinger5'
  | 'stinger6'
  | 'stinger7'
  | 'stinger8';

// For backwards compatibility
export type TransitionType = TransitionEffect;

// Stinger configuration
export interface StingerConfig {
  id: number; // 1-8
  sourceId: string | null; // The input/animation to use
  effect: 'cut' | 'fade'; // Effect during transition
  duration: number; // Total duration in ms
  cutPoint: number; // When the actual switch happens (percentage 0-100)
  showUnderOverlays: boolean; // Display under overlays 1-8
}

// FTB (Fade to Black) state
export interface FTBState {
  active: boolean;
  transitioning: boolean;
}

// Overlay channel configuration (1-8)
export interface OverlayChannel {
  id: number; // 1-8
  sourceId: string | null; // The input shown as overlay
  active: boolean; // Whether the overlay is currently visible
  type: 'fullscreen' | 'pip'; // Full screen or Picture in Picture
  // PIP settings
  position: { x: number; y: number }; // Position in percentage (0-100)
  size: { width: number; height: number }; // Size in percentage
  // Effect settings
  effect: TransitionEffect;
  effectDuration: number;
  // Border settings for PIP
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
}

export interface StreamingDestination {
  id: string;
  name: string;
  platform: 'youtube' | 'twitch' | 'facebook' | 'custom';
  enabled: boolean;
  status: 'disconnected' | 'connecting' | 'streaming' | 'error';
  streamKey: string;
  serverUrl: string;
  errorMessage?: string;
}

export interface StreamingConfig {
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  preset: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium';
  keyframeInterval: number;
}

export interface StreamStats {
  fps: number;
  bitrate: number;
  droppedFrames: number;
  totalFrames: number;
  time: string;
  speed: string;
}

export interface RecordingConfig {
  outputPath: string;
  format: 'mp4' | 'mkv' | 'mov' | 'webm';
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  quality: 'low' | 'medium' | 'high' | 'lossless';
  encoder: 'x264' | 'nvenc' | 'qsv';
}

export interface RecordingStats {
  duration: number;
  fileSize: number;
  fps: number;
  bitrate: number;
}

interface AppState {
  // Sources
  sources: Source[];
  selectedSourceId: string | null;
  addSource: (source: Omit<Source, 'id'>) => string;
  updateSource: (id: string, updates: Partial<Source>) => void;
  removeSource: (id: string) => void;
  selectSource: (id: string | null) => void;

  // Input Categories
  inputCategories: InputCategory[];
  customCategories: InputCategory[]; // Up to 16 custom categories
  activeCategoryFilter: string | null; // null = show all, 'search' = search mode
  categorySearchQuery: string;
  updateInputCategory: (id: string, updates: Partial<InputCategory>) => void;
  addCustomCategory: (name: string, color: string) => string;
  removeCustomCategory: (id: string) => void;
  setActiveCategoryFilter: (categoryId: string | null) => void;
  setCategorySearchQuery: (query: string) => void;
  setSourceCategory: (sourceId: string, categoryId: string | null) => void;

  // Scenes
  scenes: Scene[];
  activeSceneId: string;
  previewSceneId: string | null;
  addScene: (name: string) => string;
  updateScene: (id: string, updates: Partial<Scene>) => void;
  removeScene: (id: string) => void;
  setActiveScene: (id: string) => void;
  setPreviewScene: (id: string | null) => void;
  addSourceToScene: (sceneId: string, sourceId: string) => void;
  removeSourceFromScene: (sceneId: string, sourceId: string) => void;

  // Preview/Program source management (for video playback workflow)
  previewSourceId: string | null;
  programSourceId: string | null;
  setPreviewSource: (id: string | null) => void;
  setProgramSource: (id: string | null) => void;
  swapPreviewProgram: () => void; // Exchange preview and program sources

  // Transitions
  currentTransition: TransitionType;
  transitionDuration: number;
  setTransition: (type: TransitionType) => void;
  setTransitionDuration: (duration: number) => void;
  executeTransition: () => void;
  isTransitioning: boolean;

  // Stinger configurations
  stingerConfigs: StingerConfig[];
  updateStingerConfig: (id: number, updates: Partial<StingerConfig>) => void;

  // FTB (Fade to Black)
  ftbState: FTBState;
  toggleFTB: () => void;

  // Overlays (1-8 channels)
  overlayChannels: OverlayChannel[];
  toggleOverlay: (channelId: number, sourceId?: string) => void;
  setOverlaySource: (channelId: number, sourceId: string | null) => void;
  updateOverlayChannel: (channelId: number, updates: Partial<OverlayChannel>) => void;

  // Pause Inputs
  inputsPaused: boolean;
  togglePauseInputs: () => void;

  // Audio
  audioChannels: AudioChannel[];
  masterVolume: number;
  masterMuted: boolean;
  setMasterVolume: (volume: number) => void;
  setMasterMuted: (muted: boolean) => void;
  updateAudioChannel: (id: string, updates: Partial<AudioChannel>) => void;

  // Streaming
  streamingDestinations: StreamingDestination[];
  streamingConfig: StreamingConfig;
  streamStats: StreamStats;
  isStreaming: boolean;
  showStreamSettings: boolean;
  addStreamingDestination: (dest: Omit<StreamingDestination, 'id' | 'status'>) => void;
  updateStreamingDestination: (id: string, updates: Partial<StreamingDestination>) => void;
  removeStreamingDestination: (id: string) => void;
  updateStreamingConfig: (config: Partial<StreamingConfig>) => void;
  updateStreamStats: (stats: Partial<StreamStats>) => void;
  startStreaming: () => void;
  stopStreaming: () => void;
  setShowStreamSettings: (show: boolean) => void;

  // Recording
  recordingConfig: RecordingConfig;
  recordingStats: RecordingStats;
  isRecording: boolean;
  isPaused: boolean;
  showRecordingSettings: boolean;
  updateRecordingConfig: (config: Partial<RecordingConfig>) => void;
  updateRecordingStats: (stats: Partial<RecordingStats>) => void;
  startRecording: () => void;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  setShowRecordingSettings: (show: boolean) => void;

  // UI State
  sidebarCollapsed: boolean;
  inspectorCollapsed: boolean;
  toggleSidebar: () => void;
  toggleInspector: () => void;

  // Canvas
  canvasWidth: number;
  canvasHeight: number;
  setCanvasSize: (width: number, height: number) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

// Helper to convert Source to SerializableSource (remove non-serializable fields)
const sourceToSerializable = (source: Source): SerializableSource => {
  const { stream, videoElement, ...serializable } = source;
  return serializable as SerializableSource;
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
  // Sources
  sources: [],
  selectedSourceId: null,

  addSource: (source) => {
    const id = generateId();
    set((state) => ({
      sources: [...state.sources, { ...source, id }],
    }));
    return id;
  },

  updateSource: (id, updates) => {
    set((state) => {
      const source = state.sources.find(s => s.id === id);

      // If updating muted or volume, sync with videoElement
      if (source?.videoElement) {
        if ('muted' in updates) {
          source.videoElement.muted = updates.muted!;
        }
        if ('volume' in updates) {
          source.videoElement.volume = updates.volume!;
        }
      }

      return {
        sources: state.sources.map((s) =>
          s.id === id ? { ...s, ...updates } : s
        ),
      };
    });
  },

  removeSource: (id) => {
    set((state) => ({
      sources: state.sources.filter((s) => s.id !== id),
      selectedSourceId: state.selectedSourceId === id ? null : state.selectedSourceId,
    }));
  },

  selectSource: (id) => {
    set({ selectedSourceId: id });
  },

  // Input Categories
  inputCategories: [...DEFAULT_BUILTIN_CATEGORIES],
  customCategories: [],
  activeCategoryFilter: null,
  categorySearchQuery: '',

  updateInputCategory: (id, updates) => {
    set((state) => {
      // Check if it's a built-in category
      const isBuiltin = state.inputCategories.find(c => c.id === id)?.isBuiltin;
      if (isBuiltin) {
        return {
          inputCategories: state.inputCategories.map((cat) =>
            cat.id === id ? { ...cat, ...updates } : cat
          ),
        };
      }
      // Otherwise update custom category
      return {
        customCategories: state.customCategories.map((cat) =>
          cat.id === id ? { ...cat, ...updates } : cat
        ),
      };
    });
  },

  addCustomCategory: (name, color) => {
    const id = generateId();
    set((state) => {
      if (state.customCategories.length >= 16) return state;
      return {
        customCategories: [
          ...state.customCategories,
          { id, name, color, isBuiltin: false, enabled: true },
        ],
      };
    });
    return id;
  },

  removeCustomCategory: (id) => {
    set((state) => ({
      customCategories: state.customCategories.filter((c) => c.id !== id),
      // Remove category from sources that use it
      sources: state.sources.map((s) =>
        s.categoryId === id ? { ...s, categoryId: undefined } : s
      ),
    }));
  },

  setActiveCategoryFilter: (categoryId) => {
    set({ activeCategoryFilter: categoryId, categorySearchQuery: '' });
  },

  setCategorySearchQuery: (query) => {
    set({ categorySearchQuery: query, activeCategoryFilter: query ? 'search' : null });
  },

  setSourceCategory: (sourceId, categoryId) => {
    set((state) => ({
      sources: state.sources.map((s) =>
        s.id === sourceId ? { ...s, categoryId: categoryId || undefined } : s
      ),
    }));
  },

  // Scenes
  scenes: [{ id: 'scene-1', name: 'Scene 1', sources: [] }],
  activeSceneId: 'scene-1',
  previewSceneId: null,

  addScene: (name) => {
    const id = generateId();
    set((state) => ({
      scenes: [...state.scenes, { id, name, sources: [] }],
    }));
    return id;
  },

  updateScene: (id, updates) => {
    set((state) => ({
      scenes: state.scenes.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    }));
  },

  removeScene: (id) => {
    const state = get();
    if (state.scenes.length <= 1) return;
    set((state) => ({
      scenes: state.scenes.filter((s) => s.id !== id),
      activeSceneId: state.activeSceneId === id ? state.scenes[0].id : state.activeSceneId,
    }));
  },

  setActiveScene: (id) => {
    set({ activeSceneId: id });
  },

  setPreviewScene: (id) => {
    set({ previewSceneId: id });
  },

  addSourceToScene: (sceneId, sourceId) => {
    set((state) => ({
      scenes: state.scenes.map((s) =>
        s.id === sceneId && !s.sources.includes(sourceId)
          ? { ...s, sources: [...s.sources, sourceId] }
          : s
      ),
    }));
  },

  removeSourceFromScene: (sceneId, sourceId) => {
    set((state) => ({
      scenes: state.scenes.map((s) =>
        s.id === sceneId
          ? { ...s, sources: s.sources.filter((id) => id !== sourceId) }
          : s
      ),
    }));
  },

  // Preview/Program source management
  previewSourceId: null,
  programSourceId: null,

  setPreviewSource: (id) => {
    const state = get();
    const source = state.sources.find(s => s.id === id);

    // Pause the video when setting as preview (preparation mode)
    if (source?.videoElement) {
      source.videoElement.pause();
    }

    set({ previewSourceId: id, selectedSourceId: id });
  },

  setProgramSource: (id) => {
    const state = get();
    const source = state.sources.find(s => s.id === id);

    // Play the video when setting as program (live mode)
    if (source?.videoElement) {
      source.videoElement.play().catch(console.error);
    }

    set({ programSourceId: id });
  },

  swapPreviewProgram: () => {
    const state = get();
    const { previewSourceId, programSourceId, sources } = state;

    // Get the sources
    const previewSource = sources.find(s => s.id === previewSourceId);
    const programSource = sources.find(s => s.id === programSourceId);

    // Swap playback states:
    // - Previous program goes to preview (pause)
    // - Previous preview goes to program (play)

    if (programSource?.videoElement) {
      programSource.videoElement.pause();
    }

    if (previewSource?.videoElement) {
      previewSource.videoElement.play().catch(console.error);
    }

    // Swap the IDs
    set({
      previewSourceId: programSourceId,
      programSourceId: previewSourceId,
      selectedSourceId: programSourceId, // Select the new preview
    });
  },

  // Transitions
  currentTransition: 'fade',
  transitionDuration: 300,
  isTransitioning: false,

  setTransition: (type) => {
    set({ currentTransition: type });
  },

  setTransitionDuration: (duration) => {
    set({ transitionDuration: duration });
  },

  executeTransition: () => {
    const state = get();
    if (state.isTransitioning || !state.previewSceneId) return;

    set({ isTransitioning: true });

    setTimeout(() => {
      set((state) => ({
        activeSceneId: state.previewSceneId || state.activeSceneId,
        previewSceneId: null,
        isTransitioning: false,
      }));
    }, state.transitionDuration);
  },

  // Stinger configurations (1-8)
  stingerConfigs: Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    sourceId: null,
    effect: 'cut' as const,
    duration: 1000,
    cutPoint: 50,
    showUnderOverlays: false,
  })),

  updateStingerConfig: (id, updates) => {
    set((state) => ({
      stingerConfigs: state.stingerConfigs.map((config) =>
        config.id === id ? { ...config, ...updates } : config
      ),
    }));
  },

  // FTB (Fade to Black)
  ftbState: {
    active: false,
    transitioning: false,
  },

  toggleFTB: () => {
    const state = get();
    if (state.ftbState.transitioning) return;

    set({
      ftbState: {
        active: state.ftbState.active,
        transitioning: true,
      },
    });

    // Animate FTB transition
    setTimeout(() => {
      set({
        ftbState: {
          active: !state.ftbState.active,
          transitioning: false,
        },
      });
    }, state.transitionDuration);
  },

  // Overlay channels (1-8)
  overlayChannels: Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    sourceId: null,
    active: false,
    type: 'pip' as const,
    position: { x: 70, y: 70 }, // Default bottom-right position
    size: { width: 25, height: 25 }, // 25% of screen
    effect: 'fade' as TransitionEffect,
    effectDuration: 300,
    borderColor: '#ffffff',
    borderWidth: 2,
    borderRadius: 0,
  })),

  toggleOverlay: (channelId, sourceId) => {
    set((state) => ({
      overlayChannels: state.overlayChannels.map((channel) => {
        if (channel.id !== channelId) return channel;

        // If sourceId is explicitly undefined, deactivate the channel
        if (sourceId === undefined) {
          return {
            ...channel,
            sourceId: null,
            active: false,
          };
        }

        // If sourceId is provided, set it and activate
        if (sourceId) {
          return {
            ...channel,
            sourceId: sourceId,
            active: true,
          };
        }

        // Toggle active state
        return {
          ...channel,
          active: channel.sourceId ? !channel.active : false,
        };
      }),
    }));
  },

  setOverlaySource: (channelId, sourceId) => {
    set((state) => ({
      overlayChannels: state.overlayChannels.map((channel) =>
        channel.id === channelId
          ? { ...channel, sourceId, active: sourceId !== null ? channel.active : false }
          : channel
      ),
    }));
  },

  updateOverlayChannel: (channelId, updates) => {
    set((state) => ({
      overlayChannels: state.overlayChannels.map((channel) =>
        channel.id === channelId ? { ...channel, ...updates } : channel
      ),
    }));
  },

  // Pause Inputs
  inputsPaused: false,

  togglePauseInputs: () => {
    const state = get();
    const newPausedState = !state.inputsPaused;

    // Pause or resume all video sources
    state.sources.forEach((source) => {
      if (source.videoElement) {
        if (newPausedState) {
          source.videoElement.pause();
        } else {
          // Only resume if the source is in program
          if (source.id === state.programSourceId) {
            source.videoElement.play().catch(() => {});
          }
        }
      }
    });

    set({ inputsPaused: newPausedState });
  },

  // Audio
  audioChannels: [],
  masterVolume: 1,
  masterMuted: false,

  setMasterVolume: (volume) => {
    set({ masterVolume: Math.max(0, Math.min(1, volume)) });
  },

  setMasterMuted: (muted) => {
    set({ masterMuted: muted });
  },

  updateAudioChannel: (id, updates) => {
    set((state) => ({
      audioChannels: state.audioChannels.map((ch) =>
        ch.id === id ? { ...ch, ...updates } : ch
      ),
    }));
  },

  // Streaming
  streamingDestinations: [
    {
      id: 'default-ssh101',
      name: 'SSH101 BozzTV',
      platform: 'custom' as const,
      serverUrl: 'rtmp://ssh101.bozztv.com:1935/ssh101',
      streamKey: 'tvgaro',
      enabled: true,
      status: 'disconnected' as const,
    },
  ],
  streamingConfig: {
    width: 1920,
    height: 1080,
    fps: 30,
    videoBitrate: 4500,
    audioBitrate: 160,
    preset: 'veryfast',
    keyframeInterval: 2,
  },
  streamStats: {
    fps: 0,
    bitrate: 0,
    droppedFrames: 0,
    totalFrames: 0,
    time: '00:00:00',
    speed: '0x',
  },
  isStreaming: false,
  showStreamSettings: false,

  addStreamingDestination: (dest) => {
    const id = generateId();
    set((state) => ({
      streamingDestinations: [
        ...state.streamingDestinations,
        { ...dest, id, status: 'disconnected' as const },
      ],
    }));
  },

  updateStreamingDestination: (id, updates) => {
    set((state) => ({
      streamingDestinations: state.streamingDestinations.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    }));
  },

  removeStreamingDestination: (id) => {
    set((state) => ({
      streamingDestinations: state.streamingDestinations.filter((d) => d.id !== id),
    }));
  },

  updateStreamingConfig: (config) => {
    set((state) => ({
      streamingConfig: { ...state.streamingConfig, ...config },
    }));
  },

  updateStreamStats: (stats) => {
    set((state) => ({
      streamStats: { ...state.streamStats, ...stats },
    }));
  },

  startStreaming: () => {
    set((state) => ({
      isStreaming: true,
      streamingDestinations: state.streamingDestinations.map((d) =>
        d.enabled ? { ...d, status: 'connecting' as const } : d
      ),
    }));
    // Simulate connection success after a delay
    setTimeout(() => {
      set((state) => ({
        streamingDestinations: state.streamingDestinations.map((d) =>
          d.status === 'connecting' ? { ...d, status: 'streaming' as const } : d
        ),
      }));
    }, 2000);
  },

  stopStreaming: () => {
    set((state) => ({
      isStreaming: false,
      streamingDestinations: state.streamingDestinations.map((d) => ({
        ...d,
        status: 'disconnected' as const,
        errorMessage: undefined,
      })),
      streamStats: {
        fps: 0,
        bitrate: 0,
        droppedFrames: 0,
        totalFrames: 0,
        time: '00:00:00',
        speed: '0x',
      },
    }));
  },

  setShowStreamSettings: (show) => {
    set({ showStreamSettings: show });
  },

  // Recording
  recordingConfig: {
    outputPath: '',
    format: 'mp4',
    width: 1920,
    height: 1080,
    fps: 30,
    videoBitrate: 8000,
    audioBitrate: 256,
    quality: 'high',
    encoder: 'x264',
  },
  recordingStats: {
    duration: 0,
    fileSize: 0,
    fps: 0,
    bitrate: 0,
  },
  isRecording: false,
  isPaused: false,
  showRecordingSettings: false,

  updateRecordingConfig: (config) => {
    set((state) => ({
      recordingConfig: { ...state.recordingConfig, ...config },
    }));
  },

  updateRecordingStats: (stats) => {
    set((state) => ({
      recordingStats: { ...state.recordingStats, ...stats },
    }));
  },

  startRecording: () => {
    set({
      isRecording: true,
      isPaused: false,
      recordingStats: {
        duration: 0,
        fileSize: 0,
        fps: 0,
        bitrate: 0,
      },
    });
  },

  stopRecording: () => {
    set({
      isRecording: false,
      isPaused: false,
      recordingStats: {
        duration: 0,
        fileSize: 0,
        fps: 0,
        bitrate: 0,
      },
    });
  },

  pauseRecording: () => {
    set({ isPaused: true });
  },

  resumeRecording: () => {
    set({ isPaused: false });
  },

  setShowRecordingSettings: (show) => {
    set({ showRecordingSettings: show });
  },

  // UI State
  sidebarCollapsed: false,
  inspectorCollapsed: false,

  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },

  toggleInspector: () => {
    set((state) => ({ inspectorCollapsed: !state.inspectorCollapsed }));
  },

  // Canvas
  canvasWidth: 1920,
  canvasHeight: 1080,

  setCanvasSize: (width, height) => {
    set({ canvasWidth: width, canvasHeight: height });
  },
}),
    {
      name: 'terranomix-storage', // localStorage key
      storage: createJSONStorage(() => localStorage),
      partialPersist: true,
      // Only persist certain fields
      partialize: (state) => ({
        sources: state.sources.map(sourceToSerializable),
        scenes: state.scenes,
        activeSceneId: state.activeSceneId,
        previewSourceId: state.previewSourceId,
        categories: state.categories,
        transition: state.transition,
        overlays: state.overlays,
        stingers: state.stingers,
        streamingConfig: state.streamingConfig,
        // Don't persist: isStreaming, isRecording, streamStats, audioChannels
      }),
      // Restore state after rehydration
      onRehydrateStorage: () => (state) => {
        if (state) {
          console.log('State rehydrated from localStorage');
          // Sources will need to be reinitialized (webcam/video elements)
          // This happens in App.tsx or relevant components
        }
      },
    }
  )
);
