// Hook for connecting the audio service to React components

import { useState, useEffect, useCallback } from 'react';
import { audioService, type AudioLevels, type AudioChannel } from '../services/audioService';
import { useAppStore } from '../stores/appStore';

export interface AudioMixerState {
  channels: AudioChannel[];
  levels: Map<string, AudioLevels>;
  masterVolume: number;
  masterMuted: boolean;
  masterLevels: AudioLevels | null;
  isInitialized: boolean;
}

export function useAudioMixer() {
  const [state, setState] = useState<AudioMixerState>({
    channels: [],
    levels: new Map(),
    masterVolume: 1,
    masterMuted: false,
    masterLevels: null,
    isInitialized: false,
  });

  const { sources, masterVolume: storeMasterVolume, masterMuted: storeMasterMuted } = useAppStore();

  // Initialize audio service
  useEffect(() => {
    const init = async () => {
      await audioService.initialize();
      setState((prev) => ({ ...prev, isInitialized: true }));
    };

    init();

    return () => {
      audioService.destroy();
    };
  }, []);

  // Subscribe to level updates
  useEffect(() => {
    const unsubscribe = audioService.onLevelUpdate((levels) => {
      const masterLevels = levels.get('master') || null;
      levels.delete('master');

      setState((prev) => ({
        ...prev,
        levels,
        masterLevels,
        channels: audioService.getChannels(),
      }));
    });

    return unsubscribe;
  }, []);

  // Sync master volume/mute from store
  useEffect(() => {
    audioService.setMasterVolume(storeMasterVolume);
    audioService.setMasterMuted(storeMasterMuted);

    setState((prev) => ({
      ...prev,
      masterVolume: storeMasterVolume,
      masterMuted: storeMasterMuted,
    }));
  }, [storeMasterVolume, storeMasterMuted]);

  // Add audio sources from sources with streams
  useEffect(() => {
    sources.forEach((source) => {
      if (source.stream && !source.muted) {
        const existingChannel = audioService.getChannel(source.id);
        if (!existingChannel) {
          audioService.addSource(source.id, source.name, source.stream);
        }
        audioService.setVolume(source.id, source.volume);
      } else {
        // Remove source if muted or no stream
        audioService.removeSource(source.id);
      }
    });

    // Remove channels for sources that no longer exist
    const sourceIds = new Set(sources.map((s) => s.id));
    audioService.getChannels().forEach((channel) => {
      if (!sourceIds.has(channel.id)) {
        audioService.removeSource(channel.id);
      }
    });

    setState((prev) => ({
      ...prev,
      channels: audioService.getChannels(),
    }));
  }, [sources]);

  // Set channel volume
  const setChannelVolume = useCallback((id: string, volume: number) => {
    audioService.setVolume(id, volume);
    setState((prev) => ({
      ...prev,
      channels: audioService.getChannels(),
    }));
  }, []);

  // Set channel pan
  const setChannelPan = useCallback((id: string, pan: number) => {
    audioService.setPan(id, pan);
    setState((prev) => ({
      ...prev,
      channels: audioService.getChannels(),
    }));
  }, []);

  // Set channel mute
  const setChannelMuted = useCallback((id: string, muted: boolean) => {
    audioService.setMuted(id, muted);
    setState((prev) => ({
      ...prev,
      channels: audioService.getChannels(),
    }));
  }, []);

  // Set channel solo
  const setChannelSolo = useCallback((id: string, solo: boolean) => {
    audioService.setSolo(id, solo);
    setState((prev) => ({
      ...prev,
      channels: audioService.getChannels(),
    }));
  }, []);

  // Set master volume
  const setMasterVolume = useCallback((volume: number) => {
    audioService.setMasterVolume(volume);
    useAppStore.getState().setMasterVolume(volume);
    setState((prev) => ({
      ...prev,
      masterVolume: volume,
    }));
  }, []);

  // Set master mute
  const setMasterMuted = useCallback((muted: boolean) => {
    audioService.setMasterMuted(muted);
    useAppStore.getState().setMasterMuted(muted);
    setState((prev) => ({
      ...prev,
      masterMuted: muted,
    }));
  }, []);

  // Get the output stream (for streaming/recording)
  const getOutputStream = useCallback((): MediaStream | null => {
    return audioService.getOutputStream();
  }, []);

  // Convert level to dB for display
  const levelToDb = useCallback((level: number): number => {
    if (level === 0) return -Infinity;
    return 20 * Math.log10(level);
  }, []);

  // Convert level to percentage for meter display
  const levelToPercent = useCallback((level: number): number => {
    // Scale 0-1 to 0-100, with log scaling for more natural appearance
    const db = 20 * Math.log10(Math.max(level, 0.0001));
    // Map -60dB to 0dB → 0% to 100%
    const percent = ((db + 60) / 60) * 100;
    return Math.max(0, Math.min(100, percent));
  }, []);

  return {
    ...state,
    setChannelVolume,
    setChannelPan,
    setChannelMuted,
    setChannelSolo,
    setMasterVolume,
    setMasterMuted,
    getOutputStream,
    levelToDb,
    levelToPercent,
  };
}
