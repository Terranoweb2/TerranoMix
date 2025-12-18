import { useEffect, useState } from 'react';
import { type LowerThird as LowerThirdType, type TitleStyle, type TitleAnimation } from '../../stores/titlesStore';
import styles from './LowerThird.module.css';

interface LowerThirdProps {
  title: LowerThirdType;
  scale?: number;
}

function getAnimationClass(animation: TitleAnimation, isEntering: boolean): string {
  const direction = isEntering ? 'In' : 'Out';

  switch (animation) {
    case 'fade':
      return `fade${direction}`;
    case 'slide-left':
      return `slideLeft${direction}`;
    case 'slide-right':
      return `slideRight${direction}`;
    case 'slide-up':
      return `slideUp${direction}`;
    case 'slide-down':
      return `slideDown${direction}`;
    case 'scale':
      return `scale${direction}`;
    case 'typewriter':
      return isEntering ? 'typewriter' : 'fadeOut';
    default:
      return '';
  }
}

function getStyleFromTitleStyle(style: TitleStyle): React.CSSProperties {
  const bgColor = style.backgroundColor;
  const bgOpacity = style.backgroundOpacity;

  // Parse color and apply opacity
  let backgroundColor = bgColor;
  if (bgColor.startsWith('#') && bgOpacity < 1) {
    const r = parseInt(bgColor.slice(1, 3), 16);
    const g = parseInt(bgColor.slice(3, 5), 16);
    const b = parseInt(bgColor.slice(5, 7), 16);
    backgroundColor = `rgba(${r}, ${g}, ${b}, ${bgOpacity})`;
  }

  return {
    fontFamily: style.fontFamily,
    fontSize: `${style.fontSize}px`,
    fontWeight: style.fontWeight,
    color: style.color,
    backgroundColor,
    textShadow: style.textShadow
      ? `0 2px ${style.textShadowBlur}px ${style.textShadowColor}`
      : 'none',
    letterSpacing: `${style.letterSpacing}px`,
    textTransform: style.textTransform,
    padding: `${style.padding.top}px ${style.padding.right}px ${style.padding.bottom}px ${style.padding.left}px`,
    borderRadius: `${style.borderRadius}px`,
    borderWidth: `${style.borderWidth}px`,
    borderStyle: style.borderWidth > 0 ? 'solid' : 'none',
    borderColor: style.borderColor,
  };
}

export function LowerThird({ title, scale = 1 }: LowerThirdProps) {
  const [animationState, setAnimationState] = useState<'entering' | 'visible' | 'exiting' | 'hidden'>('hidden');
  const [prevVisible, setPrevVisible] = useState(false);

  useEffect(() => {
    if (title.isVisible && !prevVisible) {
      // Start entering animation
      setAnimationState('entering');
      const timer = setTimeout(() => {
        setAnimationState('visible');
      }, title.animation.duration);
      return () => clearTimeout(timer);
    } else if (!title.isVisible && prevVisible) {
      // Start exiting animation
      setAnimationState('exiting');
      const timer = setTimeout(() => {
        setAnimationState('hidden');
      }, title.animation.duration);
      return () => clearTimeout(timer);
    }
    setPrevVisible(title.isVisible);
  }, [title.isVisible, title.animation.duration, prevVisible]);

  if (animationState === 'hidden' && !title.isVisible) {
    return null;
  }

  const animationClass = animationState === 'entering'
    ? getAnimationClass(title.animation.in, true)
    : animationState === 'exiting'
    ? getAnimationClass(title.animation.out, false)
    : '';

  const containerStyle: React.CSSProperties = {
    left: `${title.position.x}px`,
    top: `${title.position.y}px`,
    width: `${title.width}px`,
    transform: `scale(${scale})`,
    transformOrigin: 'bottom left',
    animationDuration: `${title.animation.duration}ms`,
  };

  return (
    <div
      className={`${styles.lowerThird} ${animationClass ? styles[animationClass] : ''}`}
      style={containerStyle}
    >
      {title.line1 && (
        <div className={styles.line1} style={getStyleFromTitleStyle(title.line1Style)}>
          {title.line1}
        </div>
      )}
      {title.line2 && (
        <div className={styles.line2} style={getStyleFromTitleStyle(title.line2Style)}>
          {title.line2}
        </div>
      )}
    </div>
  );
}
