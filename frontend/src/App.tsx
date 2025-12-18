import { useEffect, useState, useCallback, useRef } from 'react';
import { TopMenuBar } from './components/layout/TopMenuBar';
import { PreviewProgram } from './components/canvas/PreviewProgram';
import { CompositorCanvas } from './components/canvas/CompositorCanvas';
import { SourceThumbnails } from './components/sources/SourceThumbnails';
import { BottomControlBar } from './components/layout/BottomControlBar';
import { AudioMixer } from './components/audio/AudioMixer';
import { InputSelectModal } from './components/inputs/InputSelectModal';
import { StreamingSettingsDialog } from './components/streaming/StreamingSettingsDialog';
import { StreamStatus } from './components/streaming/StreamStatus';
import { RecordingSettings } from './components/recording/RecordingSettings';
import { RecordingStatus } from './components/recording/RecordingStatus';
import { TitleEditor } from './components/titles/TitleEditor';
import { useAppStore } from './stores/appStore';
import { useTitlesStore } from './stores/titlesStore';
import { useStreaming } from './hooks/useStreaming';
import { useRecording } from './hooks/useRecording';
import { socketService } from './services/socket';
import { indexedDBService } from './services/indexedDBService';
import styles from './App.module.css';

function App() {
  const {
    // Streaming - from store for UI state
    showStreamSettings,
    setShowStreamSettings,
    streamingDestinations,
    streamingConfig,
    streamStats,
    isStreaming,
    addStreamingDestination,
    updateStreamingDestination,
    removeStreamingDestination,
    updateStreamingConfig,
    // Recording
    showRecordingSettings,
    setShowRecordingSettings,
    recordingConfig,
    recordingStats,
    isRecording,
    isPaused,
    updateRecordingConfig,
    updateRecordingStats,
    // Sources and scenes
    sources,
    addSource,
    updateSource,
    activeSceneId,
    addSourceToScene,
    // Preview/Program workflow
    programSourceId,
    setProgramSource,
    setPreviewSource,
  } = useAppStore();

  // Use streaming hook for real API calls
  const streaming = useStreaming();

  // Use recording hook for real API calls
  const recording = useRecording();

  // Titles
  const {
    titles,
    editingTitleId,
    showTitleEditor,
    setShowTitleEditor,
    updateTitle,
  } = useTitlesStore();

  // Input Select Modal
  const [showInputSelect, setShowInputSelect] = useState(false);

  // Backend connection status
  const [backendConnected, setBackendConnected] = useState(false);
  const [ffmpegStatus, setFfmpegStatus] = useState<{ installed: boolean; version: string | null }>({
    installed: false,
    version: null,
  });

  // Initialize socket connection and check FFmpeg
  const hasInitialized = useRef(false);
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initBackend = async () => {
      // Retry connection up to 3 times
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`Connecting to backend (attempt ${attempt}/3)...`);
          await socketService.connect();
          setBackendConnected(true);
          console.log('Backend connected successfully');

          // Check FFmpeg status
          const status = await streaming.checkFFmpeg();
          setFfmpegStatus({ installed: status.installed, version: status.version });

          if (!status.installed) {
            console.warn('FFmpeg not installed - streaming features will be limited');
          }
          return; // Success, exit retry loop
        } catch (error) {
          console.error(`Failed to connect to backend (attempt ${attempt}):`, error);
          if (attempt < 3) {
            await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
          }
        }
      }
      setBackendConnected(false);
    };

    initBackend();

    // Periodically check connection status
    const connectionCheck = setInterval(() => {
      const connected = socketService.isConnected();
      setBackendConnected(connected);
    }, 5000);

    return () => {
      clearInterval(connectionCheck);
      socketService.disconnect();
    };
  }, []);

  // Restore video/image elements after page refresh
  const hasRestoredSources = useRef(false);
  useEffect(() => {
    if (hasRestoredSources.current) return;
    hasRestoredSources.current = true;

    // Restore video elements from IndexedDB
    sources.forEach(async (source) => {
      if (source.type === 'video' && source.fileId && !source.videoElement) {
        console.log(`Restoring video source: ${source.name} from IndexedDB (ID: ${source.fileId})`);

        try {
          // Retrieve file from IndexedDB
          const file = await indexedDBService.getFile(source.fileId);

          if (file) {
            // Create blob URL from restored file
            const url = URL.createObjectURL(file);

            // Create video element
            const video = document.createElement('video');
            video.src = url;
            video.muted = true;
            video.loop = true;
            video.playsInline = true;

            video.onloadedmetadata = () => {
              updateSource(source.id, {
                videoElement: video,
                videoUrl: url, // Update with new blob URL for current session
                duration: video.duration,
              });

              // Restore playback state
              if (source.currentTime !== undefined) {
                video.currentTime = source.currentTime;
              }
              if (source.isPlaying) {
                video.play().catch(() => {});
              }

              console.log(`Video restored successfully: ${source.name}`);
            };

            video.onerror = () => {
              console.error(`Failed to load restored video: ${source.name}`);
            };
          } else {
            console.warn(`File not found in IndexedDB for source: ${source.name} (ID: ${source.fileId})`);
          }
        } catch (error) {
          console.error(`Error restoring video from IndexedDB:`, error);
        }
      }

      // Restore images from IndexedDB
      if (source.type === 'image' && source.fileId && !source.imageUrl) {
        console.log(`Restoring image source: ${source.name} from IndexedDB (ID: ${source.fileId})`);

        indexedDBService.getFile(source.fileId).then((file) => {
          if (file) {
            // Create blob URL from restored file
            const url = URL.createObjectURL(file);

            // Update source with new imageUrl
            updateSource(source.id, {
              imageUrl: url,
            });

            console.log(`Image restored successfully: ${source.name}`);
          } else {
            console.warn(`Image file not found in IndexedDB for source: ${source.name} (ID: ${source.fileId})`);
          }
        }).catch((error) => {
          console.error(`Error restoring image from IndexedDB:`, error);
        });
      }

      // Webcam/screen sources will need to be manually re-added by user
    });
  }, [sources, updateSource]);

  // Handle streaming stop
  const handleStopStreaming = useCallback(async () => {
    await streaming.stopStreaming();
  }, [streaming]);

  // Simulate recording stats updates when recording (keep for now until recording is connected)
  useEffect(() => {
    if (!isRecording || isPaused) return;

    const interval = setInterval(() => {
      updateRecordingStats({
        duration: recordingStats.duration + 1,
        fileSize: recordingStats.fileSize + (recordingConfig.videoBitrate * 1000 / 8),
        fps: 28 + Math.random() * 4,
        bitrate: recordingConfig.videoBitrate * (0.95 + Math.random() * 0.1),
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording, isPaused, recordingConfig.videoBitrate, recordingStats.duration, recordingStats.fileSize, updateRecordingStats]);

  const handleSelectFolder = () => {
    // In Electron, this would open a folder picker dialog
    // For now, set a default path
    updateRecordingConfig({ outputPath: 'C:\\Videos\\TerranoMix' });
  };

  const editingTitle = titles.find((t) => t.id === editingTitleId);

  return (
    <div className={styles.app}>
      {/* Hidden Compositor Canvas for streaming/recording */}
      <CompositorCanvas
        width={streamingConfig.width}
        height={streamingConfig.height}
        fps={streamingConfig.fps}
      />

      {/* Top Menu Bar */}
      <TopMenuBar />

      {/* Main Content Area */}
      <div className={styles.mainContent}>
        {/* Preview / Transitions / Program */}
        <PreviewProgram />
      </div>

      {/* Bottom Area - Thumbnails and Audio Mixer */}
      <div className={styles.bottomArea}>
        {/* Source Thumbnails */}
        <SourceThumbnails />
        {/* Audio Mixer */}
        <AudioMixer />
      </div>

      {/* Bottom Control Bar */}
      <BottomControlBar onAddInput={() => setShowInputSelect(true)} />

      {/* Stream Settings Modal (vMix-style) */}
      <StreamingSettingsDialog
        isOpen={showStreamSettings}
        onClose={() => setShowStreamSettings(false)}
      />

      {/* Recording Settings Modal */}
      {showRecordingSettings && (
        <RecordingSettings
          config={recordingConfig}
          onUpdateConfig={(config) => updateRecordingConfig(config)}
          onSelectFolder={handleSelectFolder}
          onClose={() => setShowRecordingSettings(false)}
        />
      )}

      {/* Stream Status Panel */}
      {isStreaming && (
        <StreamStatus
          isStreaming={isStreaming}
          stats={streamStats}
          destinations={streamingDestinations.map((d) => ({
            id: d.id,
            name: d.name,
            platform: d.platform,
            status: d.status,
            errorMessage: d.errorMessage,
          }))}
          onStop={handleStopStreaming}
          onOpenSettings={() => setShowStreamSettings(true)}
        />
      )}

      {/* Backend Status Indicator */}
      {!backendConnected && (
        <div className={styles.backendWarning}>
          Backend non connecté - Démarrez le serveur backend
        </div>
      )}

      {/* FFmpeg Status Warning */}
      {backendConnected && !ffmpegStatus.installed && (
        <div className={styles.ffmpegWarning}>
          FFmpeg non installé - Le streaming ne fonctionnera pas
        </div>
      )}

      {/* Recording Status Panel */}
      {isRecording && (
        <RecordingStatus
          isRecording={isRecording}
          isPaused={isPaused}
          stats={recordingStats}
          outputPath={recordingConfig.outputPath}
          format={recordingConfig.format}
          onStop={recording.stopRecording}
          onPause={recording.pauseRecording}
          onResume={recording.resumeRecording}
          onOpenSettings={() => setShowRecordingSettings(true)}
        />
      )}

      {/* Title Editor Modal */}
      {showTitleEditor && editingTitle && (
        <TitleEditor
          title={editingTitle}
          onUpdate={(updates) => updateTitle(editingTitleId!, updates)}
          onClose={() => setShowTitleEditor(false)}
        />
      )}

      {/* Input Select Modal */}
      {showInputSelect && (
        <InputSelectModal
          onClose={() => setShowInputSelect(false)}
          onSelectInput={(type, options) => {
            console.log('Selected input:', type, options);

            // Handle different input types
            if (type === 'video' && options?.fileUrl) {
              // Create video element
              const video = document.createElement('video');
              video.src = options.fileUrl as string;
              video.loop = true;
              video.volume = 1;
              video.preload = 'auto';

              // TOUTES les vidéos importées vont en Preview (pause) - l'utilisateur décide ensuite
              video.muted = true; // Toutes les vidéos démarrent en muet (preview)

              video.onloadedmetadata = async () => {
                // Generate unique file ID
                const fileId = `video-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

                // Save file to IndexedDB for persistent storage
                if (options.file) {
                  try {
                    await indexedDBService.saveFile(fileId, options.file as File);
                    console.log(`Video file saved to IndexedDB with ID: ${fileId}`);
                  } catch (error) {
                    console.error('Failed to save video to IndexedDB:', error);
                  }
                }

                // Add source to store
                const sourceId = addSource({
                  name: (options.fileName as string) || 'Video',
                  type: 'video',
                  enabled: true,
                  muted: true,
                  volume: 1,
                  videoElement: video,
                  videoUrl: options.fileUrl as string, // Temporary URL for current session
                  fileId: fileId, // IndexedDB ID for persistent storage
                  position: { x: 0, y: 0 },
                  size: { width: 1920, height: 1080 },
                  rotation: 0,
                  opacity: 1,
                  locked: false,
                  visible: true,
                  isPlaying: false, // Toujours en pause à l'import
                });

                // Add to active scene
                addSourceToScene(activeSceneId, sourceId);

                // TOUTES les vidéos vont d'abord en Preview (pause)
                setPreviewSource(sourceId);
                video.pause(); // Explicitement en pause
              };

              video.onerror = () => {
                console.error('Failed to load video');
              };
            } else if ((type === 'image' || type === 'photos') && options?.fileUrl) {
              // Generate unique file ID for image
              const fileId = `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

              // Save image file to IndexedDB for persistent storage
              if (options.file) {
                indexedDBService.saveFile(fileId, options.file as File).catch((error) => {
                  console.error('Failed to save image to IndexedDB:', error);
                });
              }

              // Add image source
              const sourceId = addSource({
                name: (options.fileName as string) || 'Image',
                type: 'image',
                enabled: true,
                muted: true,
                volume: 0,
                imageUrl: options.fileUrl as string, // Temporary URL for current session
                fileId: fileId, // IndexedDB ID for persistent storage
                position: { x: 0, y: 0 },
                size: { width: 1920, height: 1080 },
                rotation: 0,
                opacity: 1,
                locked: false,
                visible: true,
              });

              // Add to active scene
              addSourceToScene(activeSceneId, sourceId);

              // Les images vont aussi en Preview d'abord
              setPreviewSource(sourceId);
            } else if (type === 'color') {
              // Add color source
              const sourceId = addSource({
                name: 'Couleur',
                type: 'color',
                enabled: true,
                muted: true,
                volume: 0,
                color: '#000000',
                position: { x: 0, y: 0 },
                size: { width: 1920, height: 1080 },
                rotation: 0,
                opacity: 1,
                locked: false,
                visible: true,
              });

              // Add to active scene
              addSourceToScene(activeSceneId, sourceId);
            }

            setShowInputSelect(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
