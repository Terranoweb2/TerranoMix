import type { Source } from './source';
import type { Transition } from './transition';

/** A scene containing multiple sources arranged in layers */
export interface Scene {
  id: string;
  name: string;
  sources: SceneSource[];
  thumbnail?: string;
  isActive: boolean;
  isPreview: boolean;
  transition: Transition;
  createdAt: Date;
  updatedAt: Date;
}

/** A source within a scene with scene-specific overrides */
export interface SceneSource {
  sourceId: string;
  source: Source;
  sceneOverrides: Partial<Source>;
  layerIndex: number;
}

/** Scene collection - a saved configuration of scenes */
export interface SceneCollection {
  id: string;
  name: string;
  scenes: Scene[];
  globalSources: Source[];
  activeSceneId: string;
  previewSceneId?: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Canvas configuration */
export interface CanvasConfig {
  width: number;
  height: number;
  frameRate: number;
  backgroundColor: string;
  safeAreaMargin: number;
  gridEnabled: boolean;
  gridSize: number;
  snapToGrid: boolean;
  snapToElements: boolean;
}

/** Default canvas configurations */
export const DEFAULT_CANVAS_CONFIGS: Record<string, CanvasConfig> = {
  '1080p30': {
    width: 1920,
    height: 1080,
    frameRate: 30,
    backgroundColor: '#0a0e27',
    safeAreaMargin: 5,
    gridEnabled: true,
    gridSize: 20,
    snapToGrid: true,
    snapToElements: true,
  },
  '1080p60': {
    width: 1920,
    height: 1080,
    frameRate: 60,
    backgroundColor: '#0a0e27',
    safeAreaMargin: 5,
    gridEnabled: true,
    gridSize: 20,
    snapToGrid: true,
    snapToElements: true,
  },
  '4k30': {
    width: 3840,
    height: 2160,
    frameRate: 30,
    backgroundColor: '#0a0e27',
    safeAreaMargin: 5,
    gridEnabled: true,
    gridSize: 40,
    snapToGrid: true,
    snapToElements: true,
  },
  '720p30': {
    width: 1280,
    height: 720,
    frameRate: 30,
    backgroundColor: '#0a0e27',
    safeAreaMargin: 5,
    gridEnabled: true,
    gridSize: 16,
    snapToGrid: true,
    snapToElements: true,
  },
};

/** Layer management */
export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
}

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion';
