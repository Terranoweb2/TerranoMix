import { useRef, useEffect, createContext, useContext } from 'react';
import { Settings, Square, Monitor } from 'lucide-react';
import { useAppStore, type Source } from '../../stores/appStore';
import { useTitlesStore, type LowerThird as LowerThirdType } from '../../stores/titlesStore';
import { useTransition, type TransitionState } from '../../hooks/useTransition';
import { LowerThird } from '../titles/LowerThird';
import { TransitionPanel } from '../transitions/TransitionPanel';
import { SourceTransformEditor } from './SourceTransformEditor';
import { VideoTimeline } from '../playback/VideoTimeline';
import styles from './PreviewProgram.module.css';

// Context to share transition state
interface TransitionContextType {
  state: TransitionState;
  getTransitionStyles: (isIncoming: boolean) => React.CSSProperties;
  startTransition: () => void;
  setTbarProgress: (progress: number) => void;
}

const TransitionContext = createContext<TransitionContextType | null>(null);

export const useTransitionContext = () => {
  const context = useContext(TransitionContext);
  if (!context) {
    throw new Error('useTransitionContext must be used within TransitionProvider');
  }
  return context;
};

export function PreviewProgram() {
  const {
    sources,
    scenes,
    activeSceneId,
    previewSceneId,
    selectedSourceId,
    previewSourceId,
    programSourceId,
    overlayChannels,
    ftbState,
  } = useAppStore();

  const transition = useTransition();
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const { titles } = useTitlesStore();
  const visibleTitles = titles.filter((lt) => lt.isVisible);

  const activeScene = scenes.find((s) => s.id === activeSceneId);
  // Note: previewScene can be used for scene-based preview workflow
  const _previewScene = scenes.find((s) => s.id === previewSceneId);

  // Get all sources in the active scene
  const allSceneSources = sources.filter(
    (s) => activeScene?.sources.includes(s.id) && s.visible
  );

  // Preview source (left window) - the source being prepared
  const previewSource = sources.find(s => s.id === previewSourceId);

  // Program source (right window) - the currently live source
  const programSource = sources.find(s => s.id === programSourceId);

  // Simple arrays: only the designated source for each window
  // Preview window shows ONLY the preview source
  const previewSourcesToRender = previewSource ? [previewSource] : [];

  // Program window shows ONLY the program source (plus overlays like images)
  const programSourcesToRender = programSource
    ? [programSource, ...allSceneSources.filter(s => s.id !== programSourceId && s.id !== previewSourceId && s.type !== 'video')]
    : allSceneSources;

  // For transitions (incoming content)
  const incomingSourcesToRender = previewSource ? [previewSource] : [];

  // Get source name for display
  const previewName = previewSource?.name || 'Preview';
  const programName = programSource?.name || 'Program';

  // Get index for display
  const previewIndex = previewSource ? allSceneSources.findIndex(s => s.id === previewSourceId) + 1 : 0;
  const programIndex = programSource ? allSceneSources.findIndex(s => s.id === programSourceId) + 1 : 0;

  return (
    <TransitionContext.Provider value={transition}>
      <div className={styles.previewProgram}>
        {/* Preview Window - Left */}
        <div className={styles.windowContainer}>
          <div className={styles.windowHeader}>
            <div className={styles.headerLeft}>
              <span className={styles.sceneNumber}>{previewIndex || '-'}</span>
              <span className={styles.sceneName}>{previewName}</span>
              <span className={styles.windowLabel}>Preview</span>
            </div>
            <div className={styles.headerRight}>
              <Square size={12} className={styles.headerIcon} />
              <Monitor size={12} className={styles.headerIcon} />
              <Settings size={12} className={styles.headerIcon} />
            </div>
          </div>
          <div className={styles.window} ref={previewContainerRef}>
            <VideoOutput
              sources={previewSourcesToRender}
              titles={[]}
              isPreview
              selectedSourceId={selectedSourceId}
              containerRef={previewContainerRef}
            />
          </div>
          {/* Timeline for video source in preview */}
          {previewSource?.type === 'video' && (
            <VideoTimeline source={previewSource} />
          )}
        </div>

        {/* Transition Panel - Center */}
        <TransitionPanel />

        {/* Program Window - Right */}
        <div className={styles.windowContainer}>
          <div className={`${styles.windowHeader} ${styles.program}`}>
            <div className={styles.headerLeft}>
              <span className={styles.sceneNumber}>{programIndex || '-'}</span>
              <span className={styles.sceneName}>{programName}</span>
              <span className={styles.windowLabel}>Program</span>
            </div>
            <div className={styles.headerRight}>
              <Settings size={12} className={styles.headerIcon} />
            </div>
          </div>
          <div className={`${styles.window} ${styles.programWindow}`}>
            <ProgramOutput
              programSources={programSourcesToRender}
              incomingSources={incomingSourcesToRender}
              titles={visibleTitles}
              overlayChannels={overlayChannels}
              allSources={sources}
              ftbActive={ftbState.active}
              ftbTransitioning={ftbState.transitioning}
            />
          </div>
          {/* Timeline for video source in program */}
          {programSource?.type === 'video' && (
            <VideoTimeline source={programSource} />
          )}
        </div>
      </div>
    </TransitionContext.Provider>
  );
}

interface VideoOutputProps {
  sources: Source[];
  titles: LowerThirdType[];
  isPreview: boolean;
  selectedSourceId?: string | null;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

function VideoOutput({ sources, titles, isPreview, selectedSourceId, containerRef }: VideoOutputProps) {
  const selectedSource = selectedSourceId ? sources.find(s => s.id === selectedSourceId) : null;

  return (
    <div className={styles.videoOutput} ref={containerRef}>
      {sources.length === 0 ? (
        <div className={styles.noSource}>No active sources</div>
      ) : (
        sources.map((source) => (
          <SourceRenderer key={source.id} source={source} />
        ))
      )}
      {!isPreview && titles.map((title) => (
        <LowerThird key={title.id} title={title} scale={0.5} />
      ))}
      {/* Transform editor for selected source in preview */}
      {isPreview && selectedSource && containerRef && (
        <SourceTransformEditor source={selectedSource} containerRef={containerRef} />
      )}
    </div>
  );
}

interface ProgramOutputProps {
  programSources: Source[];
  incomingSources: Source[];
  titles: LowerThirdType[];
  overlayChannels: import('../../stores/appStore').OverlayChannel[];
  allSources: Source[];
  ftbActive: boolean;
  ftbTransitioning: boolean;
}

function ProgramOutput({
  programSources,
  incomingSources,
  titles,
  overlayChannels,
  allSources,
  ftbActive,
  ftbTransitioning,
}: ProgramOutputProps) {
  const { state, getTransitionStyles } = useTransitionContext();

  // Get active overlays with their sources
  const activeOverlays = overlayChannels
    .filter((ch) => ch.active && ch.sourceId)
    .map((ch) => ({
      channel: ch,
      source: allSources.find((s) => s.id === ch.sourceId),
    }))
    .filter((o) => o.source);

  return (
    <div className={styles.videoOutput}>
      {/* Current program output */}
      <div
        className={styles.transitionLayer}
        style={state.isTransitioning ? getTransitionStyles(false) : undefined}
      >
        {programSources.length === 0 ? (
          <div className={styles.noSource}>No active sources</div>
        ) : (
          programSources.map((source) => (
            <SourceRenderer key={source.id} source={source} />
          ))
        )}
      </div>

      {/* Incoming content during transition */}
      {state.isTransitioning && (
        <div
          className={styles.transitionLayer}
          style={getTransitionStyles(true)}
        >
          {incomingSources.map((source) => (
            <SourceRenderer key={source.id} source={source} />
          ))}
        </div>
      )}

      {/* Overlay channels (1-8) - rendered on top */}
      {activeOverlays.map(({ channel, source }) => (
        <div
          key={channel.id}
          className={styles.overlayChannel}
          style={{
            zIndex: 100 + channel.id, // Overlays are above main content
            ...(channel.type === 'pip'
              ? {
                  left: `${channel.position.x}%`,
                  top: `${channel.position.y}%`,
                  width: `${channel.size.width}%`,
                  height: `${channel.size.height}%`,
                  border: channel.borderWidth > 0 ? `${channel.borderWidth}px solid ${channel.borderColor}` : 'none',
                  borderRadius: `${channel.borderRadius}px`,
                  overflow: 'hidden',
                }
              : {
                  left: 0,
                  top: 0,
                  width: '100%',
                  height: '100%',
                }),
          }}
        >
          <SourceRenderer source={source!} isOverlay overlayType={channel.type} />
        </div>
      ))}

      {/* Titles always on top */}
      {titles.map((title) => (
        <LowerThird key={title.id} title={title} scale={0.5} />
      ))}

      {/* FTB (Fade to Black) overlay */}
      {(ftbActive || ftbTransitioning) && (
        <div
          className={`${styles.ftbOverlay} ${ftbActive ? styles.ftbActive : ''} ${ftbTransitioning ? styles.ftbTransitioning : ''}`}
        />
      )}
    </div>
  );
}

interface SourceRendererProps {
  source: Source;
  isOverlay?: boolean;
  overlayType?: 'fullscreen' | 'pip';
}

function SourceRenderer({ source, isOverlay, overlayType }: SourceRendererProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Calculate z-index based on layer (1=back, 8=front)
  // Sources without layer get z-index 0
  const zIndex = source.layer || 0;

  // For overlay sources, render full size within their container
  const overlayStyles = isOverlay
    ? {
        position: 'absolute' as const,
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        objectFit: overlayType === 'pip' ? ('cover' as const) : ('contain' as const),
      }
    : undefined;

  useEffect(() => {
    if (source.stream && videoRef.current) {
      videoRef.current.srcObject = source.stream;
      // Apply audio settings
      videoRef.current.muted = source.muted;
      videoRef.current.volume = source.volume;
    }
  }, [source.stream, source.muted, source.volume]);

  if ((source.type === 'webcam' || source.type === 'screen') && source.stream) {
    return (
      <video
        ref={videoRef}
        autoPlay
        muted={source.muted}
        playsInline
        className={styles.sourceVideo}
        style={
          isOverlay
            ? { ...overlayStyles, opacity: source.opacity }
            : {
                left: `${(source.position.x / 1920) * 100}%`,
                top: `${(source.position.y / 1080) * 100}%`,
                width: `${(source.size.width / 1920) * 100}%`,
                height: `${(source.size.height / 1080) * 100}%`,
                opacity: source.opacity,
                zIndex,
              }
        }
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
            // Sync with the original video element's play state
            if (!source.videoElement.paused) {
              el.play().catch(() => {});
            }
          }
        }}
        loop
        muted={source.muted}
        playsInline
        className={styles.sourceVideo}
        style={
          isOverlay
            ? { ...overlayStyles, opacity: source.opacity }
            : {
                left: `${(source.position.x / 1920) * 100}%`,
                top: `${(source.position.y / 1080) * 100}%`,
                width: `${(source.size.width / 1920) * 100}%`,
                height: `${(source.size.height / 1080) * 100}%`,
                opacity: source.opacity,
                zIndex,
              }
        }
      />
    );
  }

  if (source.type === 'image' && source.imageUrl) {
    return (
      <img
        src={source.imageUrl}
        alt={source.name}
        className={styles.sourceImage}
        style={
          isOverlay
            ? { ...overlayStyles, opacity: source.opacity }
            : {
                left: `${(source.position.x / 1920) * 100}%`,
                top: `${(source.position.y / 1080) * 100}%`,
                width: `${(source.size.width / 1920) * 100}%`,
                height: `${(source.size.height / 1080) * 100}%`,
                opacity: source.opacity,
                zIndex,
              }
        }
      />
    );
  }

  if (source.type === 'color') {
    return (
      <div
        className={styles.colorSource}
        style={
          isOverlay
            ? { ...overlayStyles, backgroundColor: source.color || '#000', opacity: source.opacity }
            : {
                backgroundColor: source.color || '#000',
                left: `${(source.position.x / 1920) * 100}%`,
                top: `${(source.position.y / 1080) * 100}%`,
                width: `${(source.size.width / 1920) * 100}%`,
                height: `${(source.size.height / 1080) * 100}%`,
                opacity: source.opacity,
                zIndex,
              }
        }
      />
    );
  }

  return null;
}
