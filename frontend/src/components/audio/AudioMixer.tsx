import { useState, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Headphones, Settings } from 'lucide-react';
import { audioService, type AudioLevels, type AudioChannel as ServiceAudioChannel } from '../../services/audioService';
import { useAppStore } from '../../stores/appStore';
import styles from './AudioMixer.module.css';

interface AudioChannel {
  id: string;
  name: string;
  volume: number;
  muted: boolean;
  level: number;
  solo: boolean;
}

export function AudioMixer() {
  const [activeTab, setActiveTab] = useState<'outputs' | 'inputs'>('outputs');
  const { masterVolume, masterMuted, setMasterVolume, setMasterMuted } = useAppStore();

  const [channels, setChannels] = useState<AudioChannel[]>([
    { id: 'master', name: 'Master', volume: masterVolume * 100, muted: masterMuted, level: 0, solo: false },
  ]);

  const [audioLevels, setAudioLevels] = useState<Map<string, AudioLevels>>(new Map());

  // Initialize audio service
  useEffect(() => {
    audioService.initialize();
    return () => {
      audioService.destroy();
    };
  }, []);

  // Subscribe to level updates
  useEffect(() => {
    const unsubscribe = audioService.onLevelUpdate((levels) => {
      setAudioLevels(levels);
    });
    return unsubscribe;
  }, []);

  // Update channels from audio service
  useEffect(() => {
    const updateChannels = () => {
      const serviceChannels = audioService.getChannels();
      const newChannels: AudioChannel[] = [
        {
          id: 'master',
          name: 'Master',
          volume: masterVolume * 100,
          muted: masterMuted,
          level: (audioLevels.get('master')?.peak || 0) * 100,
          solo: false,
        },
        ...serviceChannels.map((ch: ServiceAudioChannel) => ({
          id: ch.id,
          name: ch.name,
          volume: ch.volume * 100,
          muted: ch.muted,
          level: (audioLevels.get(ch.id)?.peak || 0) * 100,
          solo: ch.solo,
        })),
      ];
      setChannels(newChannels);
    };

    updateChannels();
    const interval = setInterval(updateChannels, 100);
    return () => clearInterval(interval);
  }, [audioLevels, masterVolume, masterMuted]);

  const handleVolumeChange = useCallback((id: string, volume: number) => {
    if (id === 'master') {
      const normalizedVolume = volume / 100;
      setMasterVolume(normalizedVolume);
      audioService.setMasterVolume(normalizedVolume);
    } else {
      audioService.setVolume(id, volume / 100);
    }
  }, [setMasterVolume]);

  const handleMuteToggle = useCallback((id: string) => {
    if (id === 'master') {
      setMasterMuted(!masterMuted);
      audioService.setMasterMuted(!masterMuted);
    } else {
      const channel = audioService.getChannel(id);
      if (channel) {
        audioService.setMuted(id, !channel.muted);
      }
    }
  }, [masterMuted, setMasterMuted]);

  const handleSoloToggle = useCallback((id: string) => {
    if (id === 'master') return; // Master cannot be soloed
    const channel = audioService.getChannel(id);
    if (channel) {
      audioService.setSolo(id, !channel.solo);
    }
  }, []);

  return (
    <div className={styles.audioMixer}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerIcon}>
          <Volume2 size={14} />
        </div>
        <span className={styles.headerTitle}>audio Mixer</span>
        <button className={styles.settingsBtn}>
          <Settings size={12} />
        </button>
      </div>

      {/* Main content area */}
      <div className={styles.content}>
        {/* Tabs on the left */}
        <div className={styles.tabsVertical}>
          <button
            className={`${styles.tabVertical} ${activeTab === 'outputs' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('outputs')}
          >
            <span className={styles.tabText}>OUTPUTS</span>
          </button>
          <button
            className={`${styles.tabVertical} ${activeTab === 'inputs' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('inputs')}
          >
            <span className={styles.tabText}>INPUTS</span>
          </button>
        </div>

        {/* Channels */}
        <div className={styles.channels}>
          {channels.map((channel) => (
            <AudioChannelStrip
              key={channel.id}
              channel={channel}
              onVolumeChange={(vol) => handleVolumeChange(channel.id, vol)}
              onMuteToggle={() => handleMuteToggle(channel.id)}
              onSoloToggle={() => handleSoloToggle(channel.id)}
            />
          ))}
        </div>
      </div>

      {/* Bottom controls */}
      <div className={styles.bottomControls}>
        <button className={styles.bottomBtn}>
          <Headphones size={12} />
        </button>
        <div className={styles.bottomDivider} />
      </div>
    </div>
  );
}

interface AudioChannelStripProps {
  channel: AudioChannel;
  onVolumeChange: (volume: number) => void;
  onMuteToggle: () => void;
  onSoloToggle: () => void;
}

function AudioChannelStrip({
  channel,
  onVolumeChange,
  onMuteToggle,
  onSoloToggle
}: AudioChannelStripProps) {
  const getLevelColor = (level: number) => {
    if (level > 85) return 'var(--recording)';
    if (level > 60) return 'var(--warning)';
    return 'var(--streaming)';
  };

  return (
    <div className={styles.channelStrip}>
      <span className={styles.channelName}>{channel.name}</span>

      <div className={styles.meterContainer}>
        <div className={styles.meter}>
          <div
            className={styles.level}
            style={{
              height: `${channel.level}%`,
              background: getLevelColor(channel.level)
            }}
          />
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={channel.volume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          className={styles.fader}
        />
      </div>

      <div className={styles.channelControls}>
        <button
          className={`${styles.controlBtn} ${channel.muted ? styles.muted : ''}`}
          onClick={onMuteToggle}
          title="Mute"
        >
          {channel.muted ? <VolumeX size={10} /> : <Volume2 size={10} />}
        </button>
        <button
          className={`${styles.controlBtn} ${channel.solo ? styles.solo : ''}`}
          onClick={onSoloToggle}
          title="Solo"
        >
          <Headphones size={10} />
        </button>
      </div>

      <span className={styles.volumeValue}>{channel.volume}</span>
    </div>
  );
}
