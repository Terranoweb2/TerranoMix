import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { useAppStore, type TransitionEffect } from '../../stores/appStore';
import { useTransitionContext } from '../canvas/PreviewProgram';
import styles from './TransitionPanel.module.css';

// Define transition groups for dropdown menus
interface TransitionOption {
  value: TransitionEffect;
  label: string;
}

const fadeTransitions: TransitionOption[] = [
  { value: 'fade', label: 'Fade' },
  { value: 'fadeBlack', label: 'Fade Black' },
  { value: 'fadeWhite', label: 'Fade White' },
  { value: 'alphaFade', label: 'Alpha Fade' },
];

const zoomTransitions: TransitionOption[] = [
  { value: 'zoom', label: 'Zoom' },
  { value: 'zoomIn', label: 'Zoom In' },
  { value: 'zoomOut', label: 'Zoom Out' },
  { value: 'crossZoom', label: 'CrossZoom' },
  { value: 'cubeZoom', label: 'CubeZoom' },
];

const wipeTransitions: TransitionOption[] = [
  { value: 'wipe', label: 'Wipe' },
  { value: 'wipeLeft', label: 'Wipe Left' },
  { value: 'wipeRight', label: 'Wipe Right' },
  { value: 'wipeUp', label: 'Wipe Up' },
  { value: 'wipeDown', label: 'Wipe Down' },
  { value: 'wipeReverse', label: 'Wipe Reverse' },
  { value: 'verticalWipe', label: 'Vertical Wipe' },
  { value: 'verticalWipeReverse', label: 'Vertical Wipe Rev.' },
  { value: 'barnDoor', label: 'BarnDoor' },
  { value: 'barnDoorHorizontal', label: 'BarnDoor H.' },
  { value: 'rollerDoor', label: 'RollerDoor' },
  { value: 'iris', label: 'Iris' },
];

const slideTransitions: TransitionOption[] = [
  { value: 'slide', label: 'Slide' },
  { value: 'slideLeft', label: 'Slide Left' },
  { value: 'slideRight', label: 'Slide Right' },
  { value: 'slideUp', label: 'Slide Up' },
  { value: 'slideDown', label: 'Slide Down' },
  { value: 'slideReverse', label: 'Slide Reverse' },
  { value: 'verticalSlide', label: 'Vertical Slide' },
  { value: 'verticalSlideReverse', label: 'Vertical Slide Rev.' },
  { value: 'merge', label: 'Merge' },
];

const flyTransitions: TransitionOption[] = [
  { value: 'fly', label: 'Fly' },
  { value: 'flyLeft', label: 'Fly Left' },
  { value: 'flyRight', label: 'Fly Right' },
  { value: 'flyUp', label: 'Fly Up' },
  { value: 'flyDown', label: 'Fly Down' },
  { value: 'flyRotate', label: 'FlyRotate' },
  { value: 'cube', label: 'Cube' },
];

const stingerTransitions: TransitionOption[] = [
  { value: 'stinger1', label: 'Stinger 1' },
  { value: 'stinger2', label: 'Stinger 2' },
  { value: 'stinger3', label: 'Stinger 3' },
  { value: 'stinger4', label: 'Stinger 4' },
  { value: 'stinger5', label: 'Stinger 5' },
  { value: 'stinger6', label: 'Stinger 6' },
  { value: 'stinger7', label: 'Stinger 7' },
  { value: 'stinger8', label: 'Stinger 8' },
];

// Get the current selected effect label for a button
function getSelectedLabel(transitions: TransitionOption[], current: TransitionEffect): string {
  const found = transitions.find(t => t.value === current);
  return found?.label || transitions[0].label;
}

// Check if the current transition is in a specific group
function isInGroup(transitions: TransitionOption[], current: TransitionEffect): boolean {
  return transitions.some(t => t.value === current);
}

export function TransitionPanel() {
  const {
    currentTransition,
    transitionDuration,
    setTransition,
    setTransitionDuration,
    previewSceneId,
    previewSourceId,
    sources,
    swapPreviewProgram,
    ftbState,
    toggleFTB,
  } = useAppStore();

  const { state, startTransition, setTbarProgress } = useTransitionContext();

  const [tbarValue, setTbarValue] = useState(0);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Can transition if we have a preview source or scene ready
  const canTransition = previewSourceId !== null || previewSceneId !== null;

  // Quick Play: swap preview/program and start video playback automatically
  const handleQuickPlay = () => {
    if (!canTransition) return;

    // Get preview source to start playback
    const previewSource = sources.find(s => s.id === previewSourceId);

    // If it's a video source, ensure it plays from the beginning
    if (previewSource?.videoElement) {
      previewSource.videoElement.currentTime = 0;
    }

    // Perform the swap with current transition effect
    if (previewSourceId) {
      swapPreviewProgram();
    } else if (previewSceneId) {
      startTransition();
    }
  };

  // Cut: instant swap without transition effect
  const handleCut = () => {
    if (!canTransition) return;

    // For Cut, we swap instantly without animation
    if (previewSourceId) {
      swapPreviewProgram();
    } else if (previewSceneId) {
      startTransition();
    }
  };

  // Execute transition with the current selected effect
  const executeWithEffect = (effect: TransitionEffect) => {
    if (!canTransition || state.isTransitioning) return;
    setTransition(effect);
    if (previewSourceId) {
      swapPreviewProgram();
    } else if (previewSceneId) {
      startTransition();
    }
  };

  const handleFTB = () => {
    toggleFTB();
  };

  const handleTbarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setTbarValue(value);

    // Use animated T-bar control
    setTbarProgress(value / 100);

    // Reset T-bar after transition completes
    if (value === 100) {
      setTimeout(() => setTbarValue(0), 100);
    }
  };

  // Dropdown button with menu
  const TransitionDropdownButton = ({
    id,
    transitions,
    defaultEffect,
  }: {
    id: string;
    transitions: TransitionOption[];
    defaultEffect: TransitionEffect;
  }) => {
    const isActive = isInGroup(transitions, currentTransition);
    const label = isActive ? getSelectedLabel(transitions, currentTransition) : transitions[0].label;

    return (
      <div className={styles.dropdownWrapper}>
        <div className={styles.splitButton}>
          <button
            className={`${styles.transitionButton} ${isActive ? styles.active : ''}`}
            onClick={() => executeWithEffect(isActive ? currentTransition : defaultEffect)}
            disabled={!canTransition || state.isTransitioning}
          >
            <span>{label}</span>
          </button>
          <button
            className={`${styles.dropdownTrigger} ${isActive ? styles.active : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setOpenDropdown(openDropdown === id ? null : id);
            }}
          >
            <ChevronDown size={10} />
          </button>
        </div>
        {openDropdown === id && (
          <div className={styles.dropdownMenu}>
            {transitions.map((t) => (
              <button
                key={t.value}
                className={`${styles.dropdownItem} ${currentTransition === t.value ? styles.selected : ''}`}
                onClick={() => {
                  setTransition(t.value);
                  setOpenDropdown(null);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Duration options in milliseconds
  const durationOptions = [250, 300, 500, 750, 1000, 1500, 2000];

  return (
    <div className={styles.transitionPanel} ref={dropdownRef}>
      {/* Quick Play Button */}
      <button
        className={`${styles.quickPlayButton} ${state.isTransitioning ? styles.transitioning : ''}`}
        onClick={handleQuickPlay}
        disabled={!canTransition || state.isTransitioning}
        title="Quick Play - Transition and start video playback"
      >
        Quick Play
      </button>

      {/* Transition Buttons with Dropdowns */}
      <div className={styles.transitionButtons}>
        {/* Cut - no dropdown, instant */}
        <button
          className={`${styles.transitionButton} ${styles.cutButton} ${currentTransition === 'cut' ? styles.active : ''}`}
          onClick={handleCut}
          disabled={!canTransition || state.isTransitioning}
        >
          <span>Couper</span>
        </button>

        <TransitionDropdownButton id="fade" transitions={fadeTransitions} defaultEffect="fade" />
        <TransitionDropdownButton id="zoom" transitions={zoomTransitions} defaultEffect="zoom" />
        <TransitionDropdownButton id="wipe" transitions={wipeTransitions} defaultEffect="wipe" />
        <TransitionDropdownButton id="slide" transitions={slideTransitions} defaultEffect="slide" />
        <TransitionDropdownButton id="fly" transitions={flyTransitions} defaultEffect="fly" />
        <TransitionDropdownButton id="stinger" transitions={stingerTransitions} defaultEffect="stinger1" />
      </div>

      {/* Duration Selector */}
      <div className={styles.durationContainer}>
        <label className={styles.durationLabel}>Durée (ms)</label>
        <select
          className={styles.durationSelect}
          value={transitionDuration}
          onChange={(e) => setTransitionDuration(Number(e.target.value))}
        >
          {durationOptions.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* FTB Button - Fade to Black */}
      <button
        className={`${styles.ftbButton} ${ftbState.active ? styles.active : ''} ${ftbState.transitioning ? styles.transitioning : ''}`}
        onClick={handleFTB}
        title="Fade to Black - Affects recordings, external output, and fullscreen"
      >
        FTB
      </button>

      {/* Scene Numbers Grid */}
      <div className={styles.sceneGrid}>
        <div className={styles.sceneRow}>
          {[1, 2, 3, 4].map((num) => (
            <button key={num} className={styles.sceneBtn}>{num}</button>
          ))}
        </div>
        <div className={styles.sceneRow}>
          {[5, 6, 7, 8].map((num) => (
            <button key={num} className={styles.sceneBtn}>{num}</button>
          ))}
        </div>
      </div>

      {/* Vertical T-Bar (Fade Bar) */}
      <div className={styles.tbarContainer}>
        <div className={styles.tbarTrack}>
          {/* Progress fill from bottom */}
          <div
            className={styles.tbarFill}
            style={{ height: `${state.isTransitioning ? state.progress * 100 : tbarValue}%` }}
          />
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={state.isTransitioning ? state.progress * 100 : tbarValue}
          onChange={handleTbarChange}
          className={styles.tbar}
          disabled={!canTransition}
          orient="vertical"
        />
        {/* Visual handle */}
        <div
          className={styles.tbarHandle}
          style={{ bottom: `${state.isTransitioning ? state.progress * 100 : tbarValue}%` }}
        />
      </div>
    </div>
  );
}
