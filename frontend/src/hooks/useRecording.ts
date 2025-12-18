// Hook for managing recording functionality

import { useEffect, useCallback, useRef } from 'react';
import { useAppStore } from '../stores/appStore';
import { recordingApi, type RecordingConfig, type RecordingSession } from '../services/api';

export function useRecording() {
  const {
    recordingConfig,
    recordingStats,
    isRecording,
    isPaused,
    updateRecordingConfig,
    updateRecordingStats,
    startRecording: storeStartRecording,
    stopRecording: storeStopRecording,
    pauseRecording: storePauseRecording,
    resumeRecording: storeResumeRecording,
    setShowRecordingSettings,
  } = useAppStore();

  const statsIntervalRef = useRef<number | null>(null);
  const sessionRef = useRef<RecordingSession | null>(null);
  const isInitializedRef = useRef(false);

  // Initialize: load config from backend
  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    const loadConfig = async () => {
      try {
        const config = await recordingApi.getConfig();
        updateRecordingConfig({
          outputPath: config.outputPath,
          format: config.format as 'mp4' | 'mkv' | 'mov' | 'webm',
        });
      } catch (error) {
        console.error('Failed to load recording config:', error);
      }
    };

    loadConfig();
  }, [updateRecordingConfig]);

  // Poll status while recording
  useEffect(() => {
    if (isRecording && !statsIntervalRef.current) {
      statsIntervalRef.current = window.setInterval(async () => {
        try {
          const status = await recordingApi.getStatus();
          if (status.isRecording && status.session) {
            updateRecordingStats({
              duration: status.session.duration,
              fileSize: status.session.fileSize,
            });
          }
        } catch {
          // Ignore polling errors
        }
      }, 1000);
    } else if (!isRecording && statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }

    return () => {
      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
        statsIntervalRef.current = null;
      }
    };
  }, [isRecording, updateRecordingStats]);

  // Start recording
  const startRecording = useCallback(async () => {
    if (!recordingConfig.outputPath) {
      setShowRecordingSettings(true);
      return;
    }

    try {
      // Update backend config
      await recordingApi.updateConfig({
        outputPath: recordingConfig.outputPath,
        format: recordingConfig.format,
        quality: recordingConfig.quality,
      });

      // Start recording via API
      const session = await recordingApi.start();
      sessionRef.current = session;

      // Update store
      storeStartRecording();
    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }, [recordingConfig, storeStartRecording, setShowRecordingSettings]);

  // Stop recording
  const stopRecording = useCallback(async () => {
    try {
      const session = await recordingApi.stop();
      sessionRef.current = null;

      // Update store
      storeStopRecording();

      return session;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      storeStopRecording();
      throw error;
    }
  }, [storeStopRecording]);

  // Pause recording
  const pauseRecording = useCallback(async () => {
    try {
      await recordingApi.pause();
      storePauseRecording();
    } catch (error) {
      console.error('Failed to pause recording:', error);
      throw error;
    }
  }, [storePauseRecording]);

  // Resume recording
  const resumeRecording = useCallback(async () => {
    try {
      await recordingApi.resume();
      storeResumeRecording();
    } catch (error) {
      console.error('Failed to resume recording:', error);
      throw error;
    }
  }, [storeResumeRecording]);

  // Update config
  const updateConfig = useCallback(
    async (config: Partial<RecordingConfig>) => {
      try {
        await recordingApi.updateConfig(config);
        updateRecordingConfig(config);
      } catch (error) {
        console.error('Failed to update recording config:', error);
        // Still update local store
        updateRecordingConfig(config);
      }
    },
    [updateRecordingConfig]
  );

  // Get formats
  const getFormats = useCallback(async () => {
    try {
      return await recordingApi.getFormats();
    } catch {
      return [];
    }
  }, []);

  // Get quality presets
  const getQualityPresets = useCallback(async () => {
    try {
      return await recordingApi.getQualityPresets();
    } catch {
      return [];
    }
  }, []);

  // Get history
  const getHistory = useCallback(async () => {
    try {
      return await recordingApi.getHistory();
    } catch {
      return [];
    }
  }, []);

  return {
    // State
    config: recordingConfig,
    stats: recordingStats,
    isRecording,
    isPaused,
    session: sessionRef.current,

    // Actions
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    updateConfig,
    getFormats,
    getQualityPresets,
    getHistory,
    showSettings: () => setShowRecordingSettings(true),
    hideSettings: () => setShowRecordingSettings(false),
  };
}
