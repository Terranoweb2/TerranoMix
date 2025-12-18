import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore, type Source } from '../../stores/appStore';
import { useTitlesStore } from '../../stores/titlesStore';
import { LowerThird } from '../titles/LowerThird';
import styles from './FullscreenOutput.module.css';

export function FullscreenOutput() {
  const [searchParams] = useSearchParams();
  const outputType = searchParams.get('output') || 'Output';

  const { sources, programSourceId, previewSourceId, scenes, activeSceneId } = useAppStore();
  const { titles } = useTitlesStore();

  const visibleTitles = titles.filter((lt) => lt.isVisible);

  // Check if MultiView mode
  const isMultiView = outputType === 'MultiView' || outputType === 'MultiView2';

  // Determine which source(s) to display based on output type
  const getSourcesToRender = (): Source[] => {
    switch (outputType) {
      case 'Output':
      case 'Mix1':
        // Program output
        const programSource = sources.find(s => s.id === programSourceId);
        if (programSource) return [programSource];
        // Fallback to all visible sources in active scene
        const activeScene = scenes.find(s => s.id === activeSceneId);
        return sources.filter(s => activeScene?.sources.includes(s.id) && s.visible);

      case 'Preview':
        const previewSource = sources.find(s => s.id === previewSourceId);
        return previewSource ? [previewSource] : [];

      case 'Input1':
        return sources.slice(0, 1);

      case 'Input2':
        return sources.slice(1, 2);

      case 'MultiView':
      case 'MultiView2':
        // Return all sources for multiview
        return sources;

      default:
        return sources.filter(s => s.visible);
    }
  };

  const sourcesToRender = getSourcesToRender();
  const showTitles = outputType === 'Output' || outputType === 'Mix1';

  // MultiView layout
  if (isMultiView) {
    const previewSource = sources.find(s => s.id === previewSourceId);
    const programSource = sources.find(s => s.id === programSourceId);
    // Get up to 8 or 14 input sources (excluding preview/program)
    const inputSources = sources.filter(s => s.id !== previewSourceId && s.id !== programSourceId);
    const maxInputs = outputType === 'MultiView2' ? 14 : 8;
    const displayInputs = inputSources.slice(0, maxInputs);

    return (
      <div className={styles.fullscreenOutput}>
        <div className={styles.multiViewContainer}>
          {/* Top row: Preview and Program (larger) */}
          <div className={styles.multiViewTop}>
            <div className={styles.multiViewMain}>
              <div className={styles.multiViewLabel}>
                <span className={styles.labelPreview}>PREVIEW</span>
              </div>
              <div className={styles.multiViewWindow}>
                {previewSource ? (
                  <SourceRenderer source={previewSource} fullSize />
                ) : (
                  <div className={styles.noSource}>No Preview</div>
                )}
              </div>
            </div>
            <div className={styles.multiViewMain}>
              <div className={styles.multiViewLabel}>
                <span className={styles.labelProgram}>PROGRAM</span>
              </div>
              <div className={styles.multiViewWindow}>
                {programSource ? (
                  <SourceRenderer source={programSource} fullSize />
                ) : (
                  <div className={styles.noSource}>No Program</div>
                )}
                {visibleTitles.map((title) => (
                  <LowerThird key={title.id} title={title} scale={0.3} />
                ))}
              </div>
            </div>
          </div>

          {/* Bottom grid: Input sources */}
          <div className={`${styles.multiViewGrid} ${outputType === 'MultiView2' ? styles.grid14 : styles.grid8}`}>
            {displayInputs.map((source, index) => (
              <div key={source.id} className={styles.multiViewCell}>
                <div className={styles.multiViewLabel}>
                  <span className={styles.labelInput}>{index + 1}</span>
                  <span className={styles.labelName}>{source.name}</span>
                </div>
                <div className={styles.multiViewWindow}>
                  <SourceRenderer source={source} fullSize />
                </div>
              </div>
            ))}
            {/* Fill empty cells */}
            {Array.from({ length: Math.max(0, maxInputs - displayInputs.length) }).map((_, i) => (
              <div key={`empty-${i}`} className={styles.multiViewCell}>
                <div className={styles.multiViewLabel}>
                  <span className={styles.labelInput}>{displayInputs.length + i + 1}</span>
                </div>
                <div className={styles.multiViewWindow}>
                  <div className={styles.noSource}>Empty</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Standard single output view
  return (
    <div className={styles.fullscreenOutput}>
      <div className={styles.videoOutput}>
        {sourcesToRender.length === 0 ? (
          <div className={styles.noSource}>No active source</div>
        ) : (
          sourcesToRender.map((source) => (
            <SourceRenderer key={source.id} source={source} />
          ))
        )}
        {showTitles && visibleTitles.map((title) => (
          <LowerThird key={title.id} title={title} scale={1} />
        ))}
      </div>
    </div>
  );
}

function SourceRenderer({ source, fullSize = false }: { source: Source; fullSize?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const zIndex = source.layer || 0;

  useEffect(() => {
    if (source.stream && videoRef.current) {
      videoRef.current.srcObject = source.stream;
      videoRef.current.muted = source.muted;
      videoRef.current.volume = source.volume;
    }
  }, [source.stream, source.muted, source.volume]);

  // For fullSize mode (MultiView cells), use 100% dimensions
  const positionStyle = fullSize
    ? { left: 0, top: 0, width: '100%', height: '100%' }
    : {
        left: `${(source.position.x / 1920) * 100}%`,
        top: `${(source.position.y / 1080) * 100}%`,
        width: `${(source.size.width / 1920) * 100}%`,
        height: `${(source.size.height / 1080) * 100}%`,
      };

  if ((source.type === 'webcam' || source.type === 'screen') && source.stream) {
    return (
      <video
        ref={videoRef}
        autoPlay
        muted={source.muted}
        playsInline
        className={styles.sourceVideo}
        style={{
          ...positionStyle,
          opacity: source.opacity,
          zIndex,
        }}
      />
    );
  }

  if (source.type === 'video' && source.videoElement) {
    return (
      <video
        ref={(el) => {
          if (el && source.videoElement) {
            el.src = source.videoElement.src;
            el.currentTime = source.videoElement.currentTime;
            el.loop = true;
            el.muted = source.muted;
            el.volume = source.volume;
            if (!source.videoElement.paused) {
              el.play().catch(() => {});
            }
          }
        }}
        loop
        muted={source.muted}
        playsInline
        className={styles.sourceVideo}
        style={{
          ...positionStyle,
          opacity: source.opacity,
          zIndex,
        }}
      />
    );
  }

  if (source.type === 'image' && source.imageUrl) {
    return (
      <img
        src={source.imageUrl}
        alt={source.name}
        className={styles.sourceImage}
        style={{
          ...positionStyle,
          opacity: source.opacity,
          zIndex,
        }}
      />
    );
  }

  if (source.type === 'color') {
    return (
      <div
        className={styles.colorSource}
        style={{
          backgroundColor: source.color || '#000',
          ...positionStyle,
          opacity: source.opacity,
          zIndex,
        }}
      />
    );
  }

  return null;
}
