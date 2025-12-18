// Hook for managing animated transitions

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAppStore, type TransitionType } from '../stores/appStore';

export interface TransitionState {
  isTransitioning: boolean;
  progress: number;
  type: TransitionType;
  direction?: 'left' | 'right' | 'up' | 'down';
}

export function useTransition() {
  const {
    currentTransition,
    transitionDuration,
    executeTransition,
    previewSceneId,
    activeSceneId,
    setActiveScene,
    setPreviewScene,
  } = useAppStore();

  const [state, setState] = useState<TransitionState>({
    isTransitioning: false,
    progress: 0,
    type: 'cut',
  });

  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  // Execute animated transition
  const startTransition = useCallback(() => {
    if (!previewSceneId || state.isTransitioning) return;

    // Cut transition is instant
    if (currentTransition === 'cut') {
      setActiveScene(previewSceneId);
      setPreviewScene(null);
      return;
    }

    // Start animated transition
    setState({
      isTransitioning: true,
      progress: 0,
      type: currentTransition,
    });

    startTimeRef.current = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTimeRef.current;
      const progress = Math.min(elapsed / transitionDuration, 1);

      setState((prev) => ({
        ...prev,
        progress,
      }));

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        // Transition complete
        setActiveScene(previewSceneId);
        setPreviewScene(null);
        setState({
          isTransitioning: false,
          progress: 0,
          type: currentTransition,
        });
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  }, [
    currentTransition,
    transitionDuration,
    previewSceneId,
    state.isTransitioning,
    setActiveScene,
    setPreviewScene,
  ]);

  // Manual T-bar control
  const setTbarProgress = useCallback(
    (progress: number) => {
      if (!previewSceneId) return;

      // Start transition if not already
      if (!state.isTransitioning && progress > 0) {
        setState({
          isTransitioning: true,
          progress,
          type: currentTransition,
        });
      } else if (state.isTransitioning) {
        setState((prev) => ({
          ...prev,
          progress,
        }));

        // Complete transition when T-bar reaches 100%
        if (progress >= 1) {
          setActiveScene(previewSceneId);
          setPreviewScene(null);
          setState({
            isTransitioning: false,
            progress: 0,
            type: currentTransition,
          });
        }
      }
    },
    [previewSceneId, state.isTransitioning, currentTransition, setActiveScene, setPreviewScene]
  );

  // Cancel transition
  const cancelTransition = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    setState({
      isTransitioning: false,
      progress: 0,
      type: currentTransition,
    });
  }, [currentTransition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Get CSS styles for transition effects
  const getTransitionStyles = useCallback(
    (isIncoming: boolean): React.CSSProperties => {
      const { progress, type, isTransitioning, direction = 'left' } = state;

      if (!isTransitioning) {
        return {};
      }

      const eased = easeInOutCubic(progress);

      switch (type) {
        case 'fade':
          // Classic crossfade
          return {
            opacity: isIncoming ? eased : 1 - eased,
            zIndex: isIncoming ? 2 : 1,
          };

        case 'wipe':
          // Directional wipe with soft edge
          if (isIncoming) {
            switch (direction) {
              case 'right':
                return {
                  clipPath: `inset(0 0 0 ${(1 - eased) * 100}%)`,
                  zIndex: 2,
                };
              case 'up':
                return {
                  clipPath: `inset(0 0 ${(1 - eased) * 100}% 0)`,
                  zIndex: 2,
                };
              case 'down':
                return {
                  clipPath: `inset(${(1 - eased) * 100}% 0 0 0)`,
                  zIndex: 2,
                };
              default: // left
                return {
                  clipPath: `inset(0 ${(1 - eased) * 100}% 0 0)`,
                  zIndex: 2,
                };
            }
          }
          return { zIndex: 1 };

        case 'slide':
          // Push/slide transition - both layers move
          if (isIncoming) {
            switch (direction) {
              case 'right':
                return {
                  transform: `translateX(${-(1 - eased) * 100}%)`,
                  zIndex: 2,
                };
              case 'up':
                return {
                  transform: `translateY(${(1 - eased) * 100}%)`,
                  zIndex: 2,
                };
              case 'down':
                return {
                  transform: `translateY(${-(1 - eased) * 100}%)`,
                  zIndex: 2,
                };
              default: // left
                return {
                  transform: `translateX(${(1 - eased) * 100}%)`,
                  zIndex: 2,
                };
            }
          }
          // Outgoing layer slides out
          switch (direction) {
            case 'right':
              return {
                transform: `translateX(${eased * 100}%)`,
                zIndex: 1,
              };
            case 'up':
              return {
                transform: `translateY(${-eased * 100}%)`,
                zIndex: 1,
              };
            case 'down':
              return {
                transform: `translateY(${eased * 100}%)`,
                zIndex: 1,
              };
            default:
              return {
                transform: `translateX(${-eased * 100}%)`,
                zIndex: 1,
              };
          }

        case 'zoom':
          // Zoom with rotation for cube-like effect
          if (isIncoming) {
            return {
              opacity: eased,
              transform: `scale(${0.7 + 0.3 * eased}) rotateY(${(1 - eased) * -15}deg)`,
              transformOrigin: 'center center',
              zIndex: 2,
            };
          }
          return {
            opacity: 1 - eased * 0.5,
            transform: `scale(${1 + 0.3 * eased}) rotateY(${eased * 15}deg)`,
            transformOrigin: 'center center',
            zIndex: 1,
          };

        // Additional transition types
        case 'blur':
          // Blur transition
          if (isIncoming) {
            return {
              opacity: eased,
              filter: `blur(${(1 - eased) * 20}px)`,
              zIndex: 2,
            };
          }
          return {
            opacity: 1 - eased,
            filter: `blur(${eased * 20}px)`,
            zIndex: 1,
          };

        case 'flip':
          // 3D flip effect
          if (isIncoming) {
            return {
              opacity: progress > 0.5 ? 1 : 0,
              transform: `perspective(1000px) rotateY(${(1 - eased) * 90}deg)`,
              transformOrigin: 'center center',
              backfaceVisibility: 'hidden' as const,
              zIndex: 2,
            };
          }
          return {
            opacity: progress < 0.5 ? 1 : 0,
            transform: `perspective(1000px) rotateY(${-eased * 90}deg)`,
            transformOrigin: 'center center',
            backfaceVisibility: 'hidden' as const,
            zIndex: 1,
          };

        case 'iris':
          // Circular iris/reveal
          if (isIncoming) {
            const radius = eased * 150;
            return {
              clipPath: `circle(${radius}% at center)`,
              zIndex: 2,
            };
          }
          return { zIndex: 1 };

        default:
          return {};
      }
    },
    [state]
  );

  return {
    state,
    startTransition,
    setTbarProgress,
    cancelTransition,
    getTransitionStyles,
  };
}

// Easing function
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
