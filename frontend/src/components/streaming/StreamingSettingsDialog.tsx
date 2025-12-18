import { useState, useEffect } from 'react';
import {
  X,
  Settings,
  ChevronDown,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useStreaming } from '../../hooks/useStreaming';
import { StreamingQualityDialog, DEFAULT_QUALITY_SETTINGS, type StreamingQualitySettings } from './StreamingQualityDialog';
import styles from './StreamingSettingsDialog.module.css';

// Quality presets like vMix
const QUALITY_PRESETS = [
  { label: 'H264 360p 1.5mbps AAC 96kbps', width: 640, height: 360, videoBitrate: 1500, audioBitrate: 96 },
  { label: 'H264 480p 2mbps AAC 128kbps', width: 854, height: 480, videoBitrate: 2000, audioBitrate: 128 },
  { label: 'H264 720p 4mbps AAC 128kbps', width: 1280, height: 720, videoBitrate: 4000, audioBitrate: 128 },
  { label: 'H264 1080p 6mbps AAC 128kbps', width: 1920, height: 1080, videoBitrate: 6000, audioBitrate: 128 },
  { label: 'H264 1080p 8mbps AAC 192kbps', width: 1920, height: 1080, videoBitrate: 8000, audioBitrate: 192 },
  { label: 'H264 1080p60 12mbps AAC 192kbps', width: 1920, height: 1080, videoBitrate: 12000, audioBitrate: 192, fps: 60 },
];

// Streaming destinations (platforms) - matches vMix
const DESTINATIONS = [
  { value: 'custom', label: 'Custom RTMP Server', showUrlFields: true, showLiveLan: false },
  { value: 'none', label: 'None', showUrlFields: false, showLiveLan: false },
  { value: 'castr', label: 'Castr', showUrlFields: true, showLiveLan: false },
  { value: 'dacast', label: 'DaCast', showUrlFields: true, showLiveLan: false },
  { value: 'dacast-api', label: 'DaCast API', showUrlFields: true, showLiveLan: false },
  { value: 'espxcloud', label: 'ESPxCloud', showUrlFields: true, showLiveLan: false },
  { value: 'facebook-stream-key', label: 'Facebook Stream Key', showUrlFields: true, showLiveLan: false },
  { value: 'facebook', label: 'Facebook', showUrlFields: true, showLiveLan: false },
  { value: 'ibm-cloud-video', label: 'IBM Cloud Video', showUrlFields: true, showLiveLan: false },
  { value: 'lightcast', label: 'Lightcast', showUrlFields: true, showLiveLan: false },
  { value: 'livelan', label: 'LiveLAN', showUrlFields: false, showLiveLan: true },
  { value: 'meridix', label: 'Meridix', showUrlFields: true, showLiveLan: false },
  { value: 'ministeriotv', label: 'ministerioTV', showUrlFields: true, showLiveLan: false },
  { value: 'restream', label: 'Restream', showUrlFields: true, showLiveLan: false },
  { value: 'scaleengine', label: 'ScaleEngine', showUrlFields: true, showLiveLan: false },
  { value: 'streamingchurch-tv', label: 'StreamingChurch.tv', showUrlFields: true, showLiveLan: false },
  { value: 'streamshark-io', label: 'StreamShark.io', showUrlFields: true, showLiveLan: false },
  { value: 'twitch', label: 'Twitch', showUrlFields: true, showLiveLan: false },
  { value: 'ustream', label: 'Ustream', showUrlFields: true, showLiveLan: false },
  { value: 'vimeo', label: 'Vimeo', showUrlFields: true, showLiveLan: false },
  { value: 'wowza-cloud', label: 'Wowza Cloud', showUrlFields: true, showLiveLan: false },
  { value: 'youtube-live-stream-now', label: 'YouTube Live Stream Now', showUrlFields: true, showLiveLan: false },
  { value: 'youtube-live', label: 'YouTube Live', showUrlFields: true, showLiveLan: false },
  { value: 'stream1-multibitrate', label: 'Stream 1 Multi-Bitrate', showUrlFields: false, showLiveLan: false },
];

// Encoder applications
const APPLICATIONS = [
  { value: 'ffmpeg', label: 'FFMPEG' },
];

interface StreamingProfile {
  id: number; // 1-5
  name: string;
  destination: string;
  serverUrl: string;
  streamKey: string;
  enabled: boolean;
  quality: typeof QUALITY_PRESETS[0];
  useHardwareEncoder: boolean;
  qualitySettings: StreamingQualitySettings;
  useStream1Quality: boolean; // For multi-bitrate: use Stream 1's quality settings
  // Advanced settings
  username: string;
  password: string;
  backupUrl: string;
  saveToFile: boolean;
  saveFilePath: string;
}

interface StreamingSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StreamingSettingsDialog({ isOpen, onClose }: StreamingSettingsDialogProps) {
  const {
    streamingDestinations,
    addStreamingDestination,
    removeStreamingDestination,
    updateStreamingConfig,
  } = useAppStore();

  // Use the streaming hook for actual streaming
  const { startStreaming } = useStreaming();

  // Local state for profiles (1-5)
  const [profiles, setProfiles] = useState<StreamingProfile[]>(() => {
    // Initialize 5 profiles
    return Array.from({ length: 5 }, (_, i) => ({
      id: i + 1,
      name: `Profile ${i + 1}`,
      destination: 'custom',
      serverUrl: '',
      streamKey: '',
      enabled: false,
      quality: QUALITY_PRESETS[3], // Default to 1080p 6mbps
      useHardwareEncoder: true,
      qualitySettings: DEFAULT_QUALITY_SETTINGS,
      useStream1Quality: i > 0, // Channels 2-5 default to using Stream 1 quality
      username: '',
      password: '',
      backupUrl: '',
      saveToFile: false,
      saveFilePath: '',
    }));
  });

  const [activeProfile, setActiveProfile] = useState(1);
  const [showStreamKey, setShowStreamKey] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState(QUALITY_PRESETS[3]);
  const [showQualityDialog, setShowQualityDialog] = useState(false);
  const [showAdvancedDialog, setShowAdvancedDialog] = useState(false);

  // Sync with store on mount
  useEffect(() => {
    if (streamingDestinations.length > 0) {
      const newProfiles = [...profiles];
      streamingDestinations.forEach((dest, index) => {
        if (index < 5) {
          newProfiles[index] = {
            ...newProfiles[index],
            name: dest.name,
            destination: dest.platform,
            serverUrl: dest.serverUrl,
            streamKey: dest.streamKey,
            enabled: dest.enabled,
          };
        }
      });
      setProfiles(newProfiles);
    }
  }, []);

  const currentProfile = profiles[activeProfile - 1];
  const stream1Profile = profiles[0];

  // Get destination config
  const currentDestination = DESTINATIONS.find(d => d.value === currentProfile.destination);
  const showUrlFields = currentDestination?.showUrlFields ?? true;
  const showLiveLan = currentDestination?.showLiveLan ?? false;
  const isMultiBitrate = currentProfile.destination === 'stream1-multibitrate';

  // Check if any profile uses multi-bitrate (affects tab count)
  const hasMultiBitrateProfiles = profiles.some(p => p.destination === 'stream1-multibitrate');

  const updateProfile = (updates: Partial<StreamingProfile>) => {
    const newProfiles = [...profiles];
    newProfiles[activeProfile - 1] = { ...currentProfile, ...updates };
    setProfiles(newProfiles);
  };

  const handleSaveAndClose = () => {
    // Clear existing destinations and add configured ones
    streamingDestinations.forEach(dest => removeStreamingDestination(dest.id));

    // Add profiles that have URL configured
    profiles.forEach(profile => {
      if (profile.serverUrl) {
        addStreamingDestination({
          name: profile.name,
          platform: profile.destination as 'youtube' | 'twitch' | 'facebook' | 'custom',
          serverUrl: profile.serverUrl,
          streamKey: profile.streamKey,
          enabled: profile.enabled,
        });
      }
    });

    // Update config with selected quality
    updateStreamingConfig({
      width: selectedQuality.width,
      height: selectedQuality.height,
      videoBitrate: selectedQuality.videoBitrate,
      audioBitrate: selectedQuality.audioBitrate,
      fps: selectedQuality.fps || 30,
    });

    onClose();
  };

  const handleStartAll = () => {
    handleSaveAndClose();
    startStreaming();
  };

  const handleStartSelected = () => {
    // Enable only the active profile
    const newProfiles = profiles.map((p, i) => ({
      ...p,
      enabled: i === activeProfile - 1 && !!p.serverUrl,
    }));
    setProfiles(newProfiles);

    handleSaveAndClose();
    startStreaming();
  };

  const handleViewStatus = () => {
    // Could open a status dialog or navigate to status view
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.dialog}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerTitle}>
            <Settings size={18} />
            <span>Streaming Settings</span>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* Profile selector row */}
          <div className={styles.profileRow}>
            <label>Profile</label>
            <div className={styles.profileSelect}>
              <select value="Default" disabled>
                <option>Default</option>
              </select>
              <ChevronDown size={14} />
            </div>
            <button className={styles.actionBtn}>Add</button>
            <button className={styles.actionBtn}>Delete</button>
          </div>

          {/* Channel tabs (1-3 for multi-bitrate, 1-5 for multiple destinations) */}
          <div className={styles.channelTabs}>
            {(hasMultiBitrateProfiles ? [1, 2, 3] : [1, 2, 3, 4, 5]).map((num) => (
              <button
                key={num}
                className={`${styles.channelTab} ${activeProfile === num ? styles.active : ''}`}
                onClick={() => setActiveProfile(num)}
              >
                {num}
              </button>
            ))}
          </div>

          {/* Destination */}
          <div className={styles.formRow}>
            <label>Destination</label>
            <div className={styles.selectWrapper}>
              <select
                value={currentProfile.destination}
                onChange={(e) => updateProfile({ destination: e.target.value })}
              >
                {DESTINATIONS
                  .filter(dest => {
                    // Stream 1 Multi-Bitrate only available for channels 2-3
                    if (dest.value === 'stream1-multibitrate' && activeProfile === 1) {
                      return false;
                    }
                    return true;
                  })
                  .map((dest) => (
                    <option key={dest.value} value={dest.value}>
                      {dest.label}
                    </option>
                  ))}
              </select>
              <ChevronDown size={14} />
            </div>
          </div>

          {/* URL - only show for destinations that need it */}
          {showUrlFields && (
            <div className={styles.formRow}>
              <label>URL</label>
              <input
                type="text"
                value={currentProfile.serverUrl}
                onChange={(e) => updateProfile({ serverUrl: e.target.value })}
                placeholder="rtmp://example.com/live"
                className={styles.textInput}
              />
            </div>
          )}

          {/* Stream Name or Key - only show for destinations that need it */}
          {showUrlFields && (
            <div className={styles.formRow}>
              <label>Stream Name or Key</label>
              <div className={styles.streamKeyWrapper}>
                <input
                  type={showStreamKey ? 'text' : 'password'}
                  value={currentProfile.streamKey}
                  onChange={(e) => updateProfile({ streamKey: e.target.value })}
                  placeholder="Your stream key"
                  className={styles.textInput}
                />
                <button
                  className={styles.visibilityBtn}
                  onClick={() => setShowStreamKey(!showStreamKey)}
                >
                  {showStreamKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          )}

          {/* LiveLAN panel - shows when LiveLAN destination is selected */}
          {showLiveLan && (
            <div className={styles.liveLanPanel}>
              <div className={styles.liveLanLogo}>
                <span className={styles.liveLanLive}>LIVE</span>
                <span className={styles.liveLanText}>LAN</span>
              </div>
              <button
                className={styles.viewStreamBtn}
                onClick={() => window.open(`http://localhost:8088/livelan/stream.m3u8`, '_blank')}
              >
                View Stream
              </button>
            </div>
          )}

          {/* Advanced button - only show when URL fields are visible */}
          {showUrlFields && (
            <div className={styles.advancedRow}>
              <button
                className={styles.advancedBtn}
                onClick={() => setShowAdvancedDialog(true)}
              >
                Advanced
              </button>
            </div>
          )}

          {/* Use Stream 1 Quality checkbox - for all channels 2+ */}
          {activeProfile > 1 && (
            <div className={styles.useStream1Row}>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={currentProfile.useStream1Quality}
                  onChange={(e) => updateProfile({ useStream1Quality: e.target.checked })}
                />
                <span>Use Stream 1 Quality</span>
              </label>
            </div>
          )}

          {/* Quality - disabled when using Stream 1 Quality */}
          <div className={styles.formRow}>
            <label>Quality</label>
            <div className={styles.qualityRow}>
              <div className={styles.selectWrapper}>
                <select
                  value={QUALITY_PRESETS.findIndex(q =>
                    q.width === (currentProfile.useStream1Quality ? stream1Profile.quality.width : selectedQuality.width) &&
                    q.height === (currentProfile.useStream1Quality ? stream1Profile.quality.height : selectedQuality.height) &&
                    q.videoBitrate === (currentProfile.useStream1Quality ? stream1Profile.quality.videoBitrate : selectedQuality.videoBitrate)
                  )}
                  onChange={(e) => setSelectedQuality(QUALITY_PRESETS[parseInt(e.target.value)])}
                  disabled={currentProfile.useStream1Quality && activeProfile > 1}
                >
                  {QUALITY_PRESETS.map((preset, index) => (
                    <option key={index} value={index}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </div>
              <button
                className={styles.settingsBtn}
                onClick={() => setShowQualityDialog(true)}
                title="Quality Settings"
                disabled={currentProfile.useStream1Quality && activeProfile > 1}
              >
                <Settings size={14} />
              </button>
            </div>
          </div>

          {/* Application and Hardware Encoder */}
          <div className={styles.formRow}>
            <label>Application</label>
            <div className={styles.applicationRow}>
              <div className={styles.selectWrapper}>
                <select defaultValue="ffmpeg">
                  {APPLICATIONS.map((app) => (
                    <option key={app.value} value={app.value}>
                      {app.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </div>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={currentProfile.useHardwareEncoder}
                  onChange={(e) => updateProfile({ useHardwareEncoder: e.target.checked })}
                />
                <span>Use Hardware Encoder</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className={styles.footer}>
          <button className={styles.footerBtn} onClick={handleStartAll}>
            Start All
          </button>
          <button className={styles.footerBtn} onClick={handleStartSelected}>
            Start {activeProfile}
          </button>
          <button className={styles.footerBtn} onClick={handleViewStatus}>
            Afficher l'état
          </button>
          <button className={styles.footerBtnPrimary} onClick={handleSaveAndClose}>
            Enregistrer et fermer
          </button>
        </div>
      </div>

      {/* Quality Settings Dialog */}
      <StreamingQualityDialog
        isOpen={showQualityDialog}
        settings={currentProfile.qualitySettings}
        useHardwareEncoder={currentProfile.useHardwareEncoder}
        onSave={(newSettings) => {
          updateProfile({ qualitySettings: newSettings });
          // Also update the quality preset display based on new settings
          setSelectedQuality({
            label: `Custom ${newSettings.encodeHeight}p ${newSettings.videoBitrate / 1000}mbps`,
            width: newSettings.encodeWidth,
            height: newSettings.encodeHeight,
            videoBitrate: newSettings.videoBitrate,
            audioBitrate: newSettings.audioBitrate,
          });
          setShowQualityDialog(false);
        }}
        onCancel={() => setShowQualityDialog(false)}
      />

      {/* Advanced Settings Dialog */}
      {showAdvancedDialog && (
        <div className={styles.overlay}>
          <div className={styles.advancedDialog}>
            <div className={styles.header}>
              <span className={styles.headerTitle}>Advanced Settings</span>
              <button className={styles.closeBtn} onClick={() => setShowAdvancedDialog(false)}>
                <X size={16} />
              </button>
            </div>
            <div className={styles.advancedContent}>
              {/* Stream section */}
              <div className={styles.advancedSection}>
                <h3>Stream</h3>
                <div className={styles.formRow}>
                  <label>Username</label>
                  <input
                    type="text"
                    value={currentProfile.username}
                    onChange={(e) => updateProfile({ username: e.target.value })}
                    placeholder="Optional"
                    className={styles.textInput}
                  />
                </div>
                <div className={styles.formRow}>
                  <label>Password</label>
                  <input
                    type="password"
                    value={currentProfile.password}
                    onChange={(e) => updateProfile({ password: e.target.value })}
                    placeholder="Optional"
                    className={styles.textInput}
                  />
                </div>
              </div>

              {/* Backup Stream section */}
              <div className={styles.advancedSection}>
                <h3>Backup Stream</h3>
                <div className={styles.formRow}>
                  <label>URL</label>
                  <input
                    type="text"
                    value={currentProfile.backupUrl}
                    onChange={(e) => updateProfile({ backupUrl: e.target.value })}
                    placeholder="Backup URL (optional)"
                    className={styles.textInput}
                  />
                </div>
              </div>

              {/* Save to File section */}
              <div className={styles.advancedSection}>
                <h3>Save to File</h3>
                <div className={styles.formRow}>
                  <label></label>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={currentProfile.saveToFile}
                      onChange={(e) => updateProfile({ saveToFile: e.target.checked })}
                    />
                    <span>Save a copy to file</span>
                  </label>
                </div>
                {currentProfile.saveToFile && (
                  <div className={styles.formRow}>
                    <label>File Path</label>
                    <input
                      type="text"
                      value={currentProfile.saveFilePath}
                      onChange={(e) => updateProfile({ saveFilePath: e.target.value })}
                      placeholder="C:\Videos\stream.mp4"
                      className={styles.textInput}
                    />
                  </div>
                )}
              </div>
            </div>
            <div className={styles.advancedFooter}>
              <button
                className={styles.primaryBtn}
                onClick={() => setShowAdvancedDialog(false)}
              >
                OK
              </button>
              <button
                className={styles.secondaryBtn}
                onClick={() => setShowAdvancedDialog(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
