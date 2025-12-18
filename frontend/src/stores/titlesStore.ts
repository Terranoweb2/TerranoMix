import { create } from 'zustand';

export type TitleAnimation = 'none' | 'fade' | 'slide-left' | 'slide-right' | 'slide-up' | 'slide-down' | 'scale' | 'typewriter';

export interface TitleStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  backgroundColor: string;
  backgroundOpacity: number;
  textShadow: boolean;
  textShadowColor: string;
  textShadowBlur: number;
  letterSpacing: number;
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  padding: { top: number; right: number; bottom: number; left: number };
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
}

export interface LowerThird {
  id: string;
  name: string;
  line1: string;
  line2: string;
  line1Style: TitleStyle;
  line2Style: TitleStyle;
  position: { x: number; y: number };
  width: number;
  animation: {
    in: TitleAnimation;
    out: TitleAnimation;
    duration: number;
  };
  template: string;
  isVisible: boolean;
  autoHide: boolean;
  autoHideDuration: number;
}

export interface TitleTemplate {
  id: string;
  name: string;
  category: 'news' | 'sports' | 'gaming' | 'corporate' | 'minimal' | 'custom';
  preview: string;
  line1Style: Partial<TitleStyle>;
  line2Style: Partial<TitleStyle>;
  animation: {
    in: TitleAnimation;
    out: TitleAnimation;
    duration: number;
  };
}

interface TitlesState {
  titles: LowerThird[];
  templates: TitleTemplate[];
  activeTitleId: string | null;
  editingTitleId: string | null;
  showTitleEditor: boolean;

  // Actions
  addTitle: (title: Omit<LowerThird, 'id'>) => string;
  updateTitle: (id: string, updates: Partial<LowerThird>) => void;
  removeTitle: (id: string) => void;
  duplicateTitle: (id: string) => string;
  showTitle: (id: string) => void;
  hideTitle: (id: string) => void;
  hideAllTitles: () => void;
  setActiveTitle: (id: string | null) => void;
  setEditingTitle: (id: string | null) => void;
  setShowTitleEditor: (show: boolean) => void;
  applyTemplate: (titleId: string, templateId: string) => void;
}

const DEFAULT_LINE1_STYLE: TitleStyle = {
  fontFamily: 'Inter, sans-serif',
  fontSize: 32,
  fontWeight: 700,
  color: '#ffffff',
  backgroundColor: '#00d4ff',
  backgroundOpacity: 1,
  textShadow: true,
  textShadowColor: 'rgba(0,0,0,0.5)',
  textShadowBlur: 4,
  letterSpacing: 0,
  textTransform: 'none',
  padding: { top: 8, right: 16, bottom: 8, left: 16 },
  borderRadius: 4,
  borderWidth: 0,
  borderColor: '#ffffff',
};

const DEFAULT_LINE2_STYLE: TitleStyle = {
  fontFamily: 'Inter, sans-serif',
  fontSize: 20,
  fontWeight: 400,
  color: '#ffffff',
  backgroundColor: '#1a1a2e',
  backgroundOpacity: 0.9,
  textShadow: true,
  textShadowColor: 'rgba(0,0,0,0.5)',
  textShadowBlur: 2,
  letterSpacing: 0.5,
  textTransform: 'none',
  padding: { top: 6, right: 16, bottom: 6, left: 16 },
  borderRadius: 4,
  borderWidth: 0,
  borderColor: '#ffffff',
};

const DEFAULT_TEMPLATES: TitleTemplate[] = [
  {
    id: 'news-standard',
    name: 'News Standard',
    category: 'news',
    preview: '📰',
    line1Style: {
      backgroundColor: '#cc0000',
      fontWeight: 700,
      textTransform: 'uppercase',
    },
    line2Style: {
      backgroundColor: '#1a1a1a',
    },
    animation: { in: 'slide-left', out: 'slide-left', duration: 500 },
  },
  {
    id: 'news-breaking',
    name: 'Breaking News',
    category: 'news',
    preview: '🔴',
    line1Style: {
      backgroundColor: '#ff0000',
      fontWeight: 800,
      textTransform: 'uppercase',
      fontSize: 36,
    },
    line2Style: {
      backgroundColor: '#000000',
      backgroundOpacity: 0.95,
    },
    animation: { in: 'scale', out: 'fade', duration: 400 },
  },
  {
    id: 'sports-score',
    name: 'Sports Score',
    category: 'sports',
    preview: '⚽',
    line1Style: {
      backgroundColor: '#00aa00',
      fontWeight: 700,
      borderRadius: 0,
    },
    line2Style: {
      backgroundColor: '#003300',
      borderRadius: 0,
    },
    animation: { in: 'slide-up', out: 'slide-down', duration: 400 },
  },
  {
    id: 'gaming-streamer',
    name: 'Streamer',
    category: 'gaming',
    preview: '🎮',
    line1Style: {
      backgroundColor: '#9147ff',
      fontFamily: 'Roboto, sans-serif',
      borderRadius: 8,
    },
    line2Style: {
      backgroundColor: '#1a1a2e',
      borderRadius: 8,
    },
    animation: { in: 'slide-right', out: 'fade', duration: 300 },
  },
  {
    id: 'gaming-neon',
    name: 'Neon Gaming',
    category: 'gaming',
    preview: '💜',
    line1Style: {
      backgroundColor: 'transparent',
      color: '#00ffff',
      textShadow: true,
      textShadowColor: '#00ffff',
      textShadowBlur: 10,
      borderWidth: 2,
      borderColor: '#00ffff',
    },
    line2Style: {
      backgroundColor: 'rgba(0,255,255,0.1)',
      color: '#ffffff',
    },
    animation: { in: 'fade', out: 'fade', duration: 500 },
  },
  {
    id: 'corporate-clean',
    name: 'Corporate Clean',
    category: 'corporate',
    preview: '💼',
    line1Style: {
      backgroundColor: '#0066cc',
      fontWeight: 600,
      borderRadius: 2,
    },
    line2Style: {
      backgroundColor: '#f5f5f5',
      color: '#333333',
      borderRadius: 2,
    },
    animation: { in: 'fade', out: 'fade', duration: 600 },
  },
  {
    id: 'minimal-simple',
    name: 'Minimal',
    category: 'minimal',
    preview: '⬜',
    line1Style: {
      backgroundColor: 'transparent',
      color: '#ffffff',
      textShadow: true,
      fontWeight: 600,
    },
    line2Style: {
      backgroundColor: 'transparent',
      color: '#cccccc',
      textShadow: true,
    },
    animation: { in: 'fade', out: 'fade', duration: 400 },
  },
  {
    id: 'minimal-underline',
    name: 'Underline',
    category: 'minimal',
    preview: '📝',
    line1Style: {
      backgroundColor: 'transparent',
      color: '#ffffff',
      borderWidth: 3,
      borderColor: '#00d4ff',
      padding: { top: 8, right: 0, bottom: 8, left: 0 },
    },
    line2Style: {
      backgroundColor: 'transparent',
      color: '#aaaaaa',
      padding: { top: 4, right: 0, bottom: 4, left: 0 },
    },
    animation: { in: 'slide-up', out: 'slide-down', duration: 300 },
  },
];

const generateId = () => Math.random().toString(36).substring(2, 11);

export const useTitlesStore = create<TitlesState>((set, get) => ({
  titles: [],
  templates: DEFAULT_TEMPLATES,
  activeTitleId: null,
  editingTitleId: null,
  showTitleEditor: false,

  addTitle: (title) => {
    const id = generateId();
    set((state) => ({
      titles: [...state.titles, { ...title, id }],
    }));
    return id;
  },

  updateTitle: (id, updates) => {
    set((state) => ({
      titles: state.titles.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  },

  removeTitle: (id) => {
    set((state) => ({
      titles: state.titles.filter((t) => t.id !== id),
      activeTitleId: state.activeTitleId === id ? null : state.activeTitleId,
      editingTitleId: state.editingTitleId === id ? null : state.editingTitleId,
    }));
  },

  duplicateTitle: (id) => {
    const state = get();
    const title = state.titles.find((t) => t.id === id);
    if (!title) return '';

    const newId = generateId();
    const newTitle = {
      ...title,
      id: newId,
      name: `${title.name} (Copy)`,
      isVisible: false,
    };

    set((state) => ({
      titles: [...state.titles, newTitle],
    }));

    return newId;
  },

  showTitle: (id) => {
    set((state) => ({
      titles: state.titles.map((t) => (t.id === id ? { ...t, isVisible: true } : t)),
      activeTitleId: id,
    }));

    // Auto-hide if enabled
    const title = get().titles.find((t) => t.id === id);
    if (title?.autoHide) {
      setTimeout(() => {
        get().hideTitle(id);
      }, title.autoHideDuration);
    }
  },

  hideTitle: (id) => {
    set((state) => ({
      titles: state.titles.map((t) => (t.id === id ? { ...t, isVisible: false } : t)),
      activeTitleId: state.activeTitleId === id ? null : state.activeTitleId,
    }));
  },

  hideAllTitles: () => {
    set((state) => ({
      titles: state.titles.map((t) => ({ ...t, isVisible: false })),
      activeTitleId: null,
    }));
  },

  setActiveTitle: (id) => {
    set({ activeTitleId: id });
  },

  setEditingTitle: (id) => {
    set({ editingTitleId: id, showTitleEditor: id !== null });
  },

  setShowTitleEditor: (show) => {
    set({ showTitleEditor: show });
    if (!show) {
      set({ editingTitleId: null });
    }
  },

  applyTemplate: (titleId, templateId) => {
    const state = get();
    const template = state.templates.find((t) => t.id === templateId);
    if (!template) return;

    set((state) => ({
      titles: state.titles.map((t) => {
        if (t.id !== titleId) return t;

        return {
          ...t,
          template: templateId,
          line1Style: { ...t.line1Style, ...template.line1Style },
          line2Style: { ...t.line2Style, ...template.line2Style },
          animation: template.animation,
        };
      }),
    }));
  },
}));

// Helper to create a new lower third with defaults
export function createDefaultLowerThird(name: string = 'New Title'): Omit<LowerThird, 'id'> {
  return {
    name,
    line1: 'Title Line 1',
    line2: 'Subtitle or description',
    line1Style: { ...DEFAULT_LINE1_STYLE },
    line2Style: { ...DEFAULT_LINE2_STYLE },
    position: { x: 50, y: 850 },
    width: 400,
    animation: {
      in: 'slide-left',
      out: 'slide-left',
      duration: 500,
    },
    template: 'custom',
    isVisible: false,
    autoHide: false,
    autoHideDuration: 5000,
  };
}
