// Hook for managing streaming functionality

import { useEffect, useCallback, useRef } from 'react';
import { useAppStore } from '../stores/appStore';
import { streamingApi, type StreamingDestination as ApiDestination } from '../services/api';
import { socketService } from '../services/socket';
import { realStreamingService } from '../services/realStreamingService';
import { canvasCaptureService } from '../services/canvasCaptureService';
import { frameStreamingService } from '../services/frameStreamingService';

export function useStreaming() {
  const {
    streamingDestinations,
    streamingConfig,
    isStreaming,
    streamStats,
    addStreamingDestination,
    updateStreamingDestination,
    removeStreamingDestination,
    updateStreamingConfig,
    updateStreamStats,
    setShowStreamSettings,
  } = useAppStore();

  const statsIntervalRef = useRef<number | null>(null);
  const isInitializedRef = useRef(false);

  // Initialize: load destinations from backend
  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    const loadDestinations = async () => {
      try {
        const destinations = await streamingApi.getDestinations();
        // Sync with store
        destinations.forEach((dest: ApiDestination) => {
          const exists = streamingDestinations.find((d) => d.id === dest.id);
          if (!exists) {
            addStreamingDestination({
              name: dest.name,
              platform: dest.platform,
              enabled: dest.enabled,
              streamKey: dest.streamKey,
              serverUrl: dest.serverUrl,
            });
          }
        });
      } catch (error) {
        console.error('Failed to load streaming destinations:', error);
      }
    };

    const loadSettings = async () => {
      try {
        const settings = await streamingApi.getSettings();
        updateStreamingConfig(settings);
      } catch (error) {
        console.error('Failed to load streaming settings:', error);
      }
    };

    loadDestinations();
    loadSettings();

    // Connect socket
    socketService.connect().catch(console.error);

    return () => {
      socketService.disconnect();
    };
  }, []);

  // Poll stats while streaming
  useEffect(() => {
    if (isStreaming && !statsIntervalRef.current) {
      statsIntervalRef.current = window.setInterval(async () => {
        try {
          const stats = await streamingApi.getStats();
          if (stats.isStreaming) {
            updateStreamStats({
              fps: stats.fps,
              bitrate: stats.bitrate,
              droppedFrames: stats.droppedFrames,
              totalFrames: stats.totalFrames,
              time: stats.time,
              speed: stats.speed,
            });
          }
        } catch {
          // Ignore polling errors
        }
      }, 1000);
    } else if (!isStreaming && statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }

    return () => {
      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
        statsIntervalRef.current = null;
      }
    };
  }, [isStreaming, updateStreamStats]);

  // Start streaming
  const startStreaming = useCallback(async () => {
    const enabledDestinations = streamingDestinations.filter((d) => d.enabled);

    if (enabledDestinations.length === 0) {
      setShowStreamSettings(true);
      return;
    }

    // Update store state
    const store = useAppStore.getState();
    store.startStreaming();

    try {
      // Sync destinations to backend first - clear and re-add to ensure fresh state
      console.log('Syncing destinations to backend...', enabledDestinations);
      const existingDests = await streamingApi.getDestinations();

      // Delete existing destinations
      for (const dest of existingDests) {
        try {
          await streamingApi.deleteDestination(dest.id);
        } catch {
          // Ignore delete errors
        }
      }

      // Add fresh destinations
      const addedDestIds: string[] = [];
      for (const dest of enabledDestinations) {
        try {
          const added = await streamingApi.addDestination({
            name: dest.name,
            platform: dest.platform,
            serverUrl: dest.serverUrl,
            streamKey: dest.streamKey,
            enabled: true,
          });
          addedDestIds.push(added.id);
          console.log('Added destination:', added);
        } catch (err) {
          console.error('Failed to add destination:', err);
        }
      }

      if (addedDestIds.length === 0) {
        throw new Error('Failed to sync any destinations to backend');
      }

      // Wait a bit for CompositorCanvas to react to isStreaming=true and start rendering
      // The CompositorCanvas starts capturing when isStreaming becomes true
      console.log('Waiting for compositor to initialize...');
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Get the combined stream from canvas capture service
      let stream = canvasCaptureService.getCombinedStream();
      console.log('Got stream from canvasCaptureService:', stream ? 'yes' : 'no');

      // If no stream, try to initialize and start capture
      if (!stream) {
        console.log('No existing stream, initializing canvas capture...');
        canvasCaptureService.initialize({
          width: streamingConfig.width,
          height: streamingConfig.height,
          fps: streamingConfig.fps,
        });
        // Clear the canvas to draw initial content (forces frame generation)
        canvasCaptureService.clear();
        stream = canvasCaptureService.startMediaStreamCapture();
        console.log('Started media stream capture:', stream ? 'yes' : 'no');
      }

      // Note: Force frame loop is now handled internally by canvasCaptureService.startMediaStreamCapture()

      if (stream) {
        const videoTracks = stream.getVideoTracks();
        const audioTracks = stream.getAudioTracks();
        console.log('Stream tracks - Video:', videoTracks.length, 'Audio:', audioTracks.length);
        if (videoTracks.length > 0) {
          console.log('Video track settings:', videoTracks[0].getSettings());
        }
      }

      // Try frame-based streaming (JPEG frames via WebSocket)
      const canvas = canvasCaptureService.getCanvas();
      console.log('[useStreaming] Canvas check:', canvas ? `${canvas.width}x${canvas.height}` : 'null');

      if (canvas) {
        console.log('[useStreaming] Starting frame-based streaming with real canvas');
        frameStreamingService.setSourceCanvas(canvas);

        // Ensure socket is connected before starting frame streaming
        if (!socketService.isConnected()) {
          console.log('[useStreaming] Socket not connected, connecting...');
          try {
            await socketService.connect();
            console.log('[useStreaming] Socket connected successfully');
          } catch (err) {
            console.error('[useStreaming] Socket connection failed:', err);
          }
        }

        const success = await frameStreamingService.startStreaming(addedDestIds, {
          width: streamingConfig.width,
          height: streamingConfig.height,
          fps: streamingConfig.fps,
          quality: 0.7, // Reduced quality for better performance
        });

        console.log('[useStreaming] Frame streaming result:', success);

        if (!success) {
          // Fallback to testsrc if frame streaming fails
          console.warn('[useStreaming] Frame streaming failed, falling back to testsrc');
          const startResult = await streamingApi.start('testsrc', addedDestIds);
          if (!startResult.success) {
            throw new Error('Failed to start streaming');
          }
        }
      } else {
        // No canvas available, use testsrc
        console.log('[useStreaming] No canvas available, using testsrc mode');
        const startResult = await streamingApi.start('testsrc', addedDestIds);
        if (!startResult.success) {
          throw new Error('Failed to start streaming');
        }
      }

      // Update destination statuses
      enabledDestinations.forEach((dest) => {
        updateStreamingDestination(dest.id, { status: 'streaming' });
      });

      // Notify via socket
      socketService.startStreaming(enabledDestinations.map((d) => d.id));
    } catch (error) {
      console.error('Failed to start streaming:', error);
      store.stopStreaming();

      enabledDestinations.forEach((dest) => {
        updateStreamingDestination(dest.id, {
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
      });
    }
  }, [streamingDestinations, streamingConfig, updateStreamingDestination, setShowStreamSettings]);

  // Stop streaming
  const stopStreaming = useCallback(async () => {
    const store = useAppStore.getState();

    try {
      // Stop frame streaming service
      await frameStreamingService.stopStreaming();
      // Stop real streaming service (MediaRecorder-based)
      await realStreamingService.stopStreaming();
      // Also stop backend streaming
      await streamingApi.stop();
    } catch (error) {
      console.error('Failed to stop streaming:', error);
    } finally {
      store.stopStreaming();
      socketService.stopStreaming();
    }
  }, []);

  // Add destination
  const addDestination = useCallback(
    async (dest: Omit<ApiDestination, 'id' | 'status'>) => {
      try {
        const newDest = await streamingApi.addDestination(dest);
        addStreamingDestination({
          name: newDest.name,
          platform: newDest.platform,
          enabled: newDest.enabled,
          streamKey: newDest.streamKey,
          serverUrl: newDest.serverUrl,
        });
        return newDest;
      } catch (error) {
        console.error('Failed to add destination:', error);
        throw error;
      }
    },
    [addStreamingDestination]
  );

  // Update destination
  const updateDestination = useCallback(
    async (id: string, updates: Partial<ApiDestination>) => {
      try {
        await streamingApi.updateDestination(id, updates);
        updateStreamingDestination(id, updates);
      } catch (error) {
        console.error('Failed to update destination:', error);
        throw error;
      }
    },
    [updateStreamingDestination]
  );

  // Delete destination
  const deleteDestination = useCallback(
    async (id: string) => {
      try {
        await streamingApi.deleteDestination(id);
        removeStreamingDestination(id);
      } catch (error) {
        console.error('Failed to delete destination:', error);
        throw error;
      }
    },
    [removeStreamingDestination]
  );

  // Test connection
  const testConnection = useCallback(
    async (serverUrl: string, streamKey: string) => {
      try {
        const result = await streamingApi.testConnection(serverUrl, streamKey);
        return result;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Connection test failed',
        };
      }
    },
    []
  );

  // Get platform servers
  const getPlatformServers = useCallback(async (platform: string) => {
    try {
      return await streamingApi.getServers(platform);
    } catch {
      return [];
    }
  }, []);

  // Check FFmpeg
  const checkFFmpeg = useCallback(async () => {
    try {
      return await streamingApi.getFFmpegStatus();
    } catch {
      return { installed: false, version: null, isStreaming: false, isRecording: false };
    }
  }, []);

  return {
    // State
    destinations: streamingDestinations,
    config: streamingConfig,
    isStreaming,
    stats: streamStats,

    // Actions
    startStreaming,
    stopStreaming,
    addDestination,
    updateDestination,
    deleteDestination,
    testConnection,
    getPlatformServers,
    checkFFmpeg,
    updateConfig: updateStreamingConfig,
    showSettings: () => setShowStreamSettings(true),
    hideSettings: () => setShowStreamSettings(false),
  };
}
