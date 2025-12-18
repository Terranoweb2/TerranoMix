import { useState } from 'react';
import { ChevronDown, HelpCircle, X, Minus, Square } from 'lucide-react';
import { PresetBar } from '../presets/PresetBar';
import { FullscreenMenu } from '../fullscreen/FullscreenMenu';
import styles from './TopMenuBar.module.css';

export function TopMenuBar() {
  const [showFullscreenMenu, setShowFullscreenMenu] = useState(false);

  return (
    <div className={styles.topMenuBar}>
      {/* Left Section - Preset buttons */}
      <div className={styles.leftSection}>
        <PresetBar />
      </div>

      {/* Center Section */}
      <div className={styles.centerSection}>
        <div className={styles.menuButtonContainer}>
          <button
            className={`${styles.menuButton} ${showFullscreenMenu ? styles.active : ''}`}
            onClick={() => setShowFullscreenMenu(!showFullscreenMenu)}
          >
            Plein écran
            <ChevronDown size={10} />
          </button>
          <FullscreenMenu
            isOpen={showFullscreenMenu}
            onClose={() => setShowFullscreenMenu(false)}
          />
        </div>
        <button className={styles.menuButton}>Entrées Pause</button>
        <button className={styles.menuButton}>Base</button>
        <button className={styles.menuButton}>
          Paramètres
          <ChevronDown size={10} />
        </button>
        <button className={styles.helpButton}>
          <HelpCircle size={14} />
        </button>
      </div>

      {/* Window Controls */}
      <div className={styles.windowControls}>
        <button className={styles.windowBtn} title="Minimize">
          <Minus size={14} />
        </button>
        <button className={styles.windowBtn} title="Maximize">
          <Square size={12} />
        </button>
        <button className={`${styles.windowBtn} ${styles.closeBtn}`} title="Close">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
