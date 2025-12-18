/** Types of transitions available */
export type TransitionType =
  | 'cut'
  | 'fade'
  | 'zoom'
  | 'wipe'
  | 'slide'
  | 'fly'
  | 'cube'
  | 'cross-zoom'
  | 'fade-to-color'
  | 'luma-wipe'
  | 'stinger'
  | 'iris'
  | 'push';

/** Transition configuration */
export interface Transition {
  id: string;
  type: TransitionType;
  duration: number; // ms
  easing: EasingType;
  settings: TransitionSettings;
}

/** Easing functions */
export type EasingType =
  | 'linear'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'ease-in-quad'
  | 'ease-out-quad'
  | 'ease-in-cubic'
  | 'ease-out-cubic'
  | 'ease-in-quart'
  | 'ease-out-quart'
  | 'ease-in-expo'
  | 'ease-out-expo';

/** Settings specific to each transition type */
export type TransitionSettings =
  | CutSettings
  | FadeSettings
  | WipeSettings
  | SlideSettings
  | ZoomSettings
  | CubeSettings
  | StingerSettings
  | FadeToColorSettings;

export interface CutSettings {
  type: 'cut';
}

export interface FadeSettings {
  type: 'fade';
  crossFade: boolean;
}

export interface WipeSettings {
  type: 'wipe';
  direction: 'left' | 'right' | 'up' | 'down';
  softness: number; // 0-100
}

export interface SlideSettings {
  type: 'slide';
  direction: 'left' | 'right' | 'up' | 'down';
}

export interface ZoomSettings {
  type: 'zoom';
  scale: number;
  direction: 'in' | 'out';
}

export interface CubeSettings {
  type: 'cube';
  direction: 'left' | 'right' | 'up' | 'down';
  perspective: number;
}

export interface StingerSettings {
  type: 'stinger';
  videoPath: string;
  transitionPoint: number; // ms, when the actual transition occurs
  audioFadeDuration: number;
}

export interface FadeToColorSettings {
  type: 'fade-to-color';
  color: string; // hex
  holdDuration: number; // ms
}

/** Default transitions */
export const DEFAULT_TRANSITIONS: Record<string, Transition> = {
  cut: {
    id: 'default-cut',
    type: 'cut',
    duration: 0,
    easing: 'linear',
    settings: { type: 'cut' },
  },
  fade: {
    id: 'default-fade',
    type: 'fade',
    duration: 300,
    easing: 'ease-in-out',
    settings: { type: 'fade', crossFade: true },
  },
  wipeLeft: {
    id: 'default-wipe-left',
    type: 'wipe',
    duration: 500,
    easing: 'ease-out',
    settings: { type: 'wipe', direction: 'left', softness: 10 },
  },
  slideRight: {
    id: 'default-slide-right',
    type: 'slide',
    duration: 400,
    easing: 'ease-in-out',
    settings: { type: 'slide', direction: 'right' },
  },
  zoomIn: {
    id: 'default-zoom-in',
    type: 'zoom',
    duration: 500,
    easing: 'ease-out',
    settings: { type: 'zoom', scale: 1.5, direction: 'in' },
  },
  fadeToBlack: {
    id: 'default-fade-black',
    type: 'fade-to-color',
    duration: 600,
    easing: 'ease-in-out',
    settings: { type: 'fade-to-color', color: '#000000', holdDuration: 200 },
  },
};

/** Transition preset */
export interface TransitionPreset {
  id: string;
  name: string;
  category: string;
  transition: Transition;
  thumbnail?: string;
}
