import { useState } from 'react';
import {
  Settings,
  Monitor,
  Wifi,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Youtube,
  Twitch,
  Facebook,
  Globe,
  Eye,
  EyeOff,
  ChevronDown,
} from 'lucide-react';
import styles from './StreamSettings.module.css';

export interface StreamDestination {
  id: string;
  name: string;
  platform: 'youtube' | 'twitch' | 'facebook' | 'custom';
  serverUrl: string;
  streamKey: string;
  enabled: boolean;
}

export interface StreamingConfig {
  width: number;
  height: number;
  fps: number;
  videoBitrate: number;
  audioBitrate: number;
  preset: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium';
  keyframeInterval: number;
}

interface StreamSettingsProps {
  destinations: StreamDestination[];
  config: StreamingConfig;
  onAddDestination: (dest: Omit<StreamDestination, 'id'>) => void;
  onUpdateDestination: (id: string, dest: Partial<StreamDestination>) => void;
  onDeleteDestination: (id: string) => void;
  onUpdateConfig: (config: Partial<StreamingConfig>) => void;
  onClose: () => void;
}

const PLATFORM_ICONS = {
  youtube: Youtube,
  twitch: Twitch,
  facebook: Facebook,
  custom: Globe,
};

const PLATFORM_SERVERS: Record<string, { name: string; url: string }[]> = {
  youtube: [
    { name: 'Primary', url: 'rtmp://a.rtmp.youtube.com/live2' },
    { name: 'Backup', url: 'rtmp://b.rtmp.youtube.com/live2' },
  ],
  twitch: [
    { name: 'Auto', url: 'rtmp://live.twitch.tv/app' },
    { name: 'Paris', url: 'rtmp://live-cdg.twitch.tv/app' },
    { name: 'Frankfurt', url: 'rtmp://live-fra.twitch.tv/app' },
    { name: 'Amsterdam', url: 'rtmp://live-ams.twitch.tv/app' },
  ],
  facebook: [
    { name: 'Live API', url: 'rtmps://live-api-s.facebook.com:443/rtmp/' },
  ],
};

const RESOLUTION_PRESETS = [
  { label: '1080p', width: 1920, height: 1080 },
  { label: '720p', width: 1280, height: 720 },
  { label: '480p', width: 854, height: 480 },
];

const FPS_OPTIONS = [24, 30, 60];

const BITRATE_PRESETS = [
  { label: '2500 kbps (720p)', value: 2500 },
  { label: '4500 kbps (1080p)', value: 4500 },
  { label: '6000 kbps (1080p HQ)', value: 6000 },
  { label: '8000 kbps (1080p60)', value: 8000 },
];

export function StreamSettings({
  destinations,
  config,
  onAddDestination,
  onUpdateDestination,
  onDeleteDestination,
  onUpdateConfig,
  onClose,
}: StreamSettingsProps) {
  const [activeTab, setActiveTab] = useState<'destinations' | 'output'>('destinations');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showStreamKey, setShowStreamKey] = useState<Record<string, boolean>>({});

  const [newDestination, setNewDestination] = useState<Omit<StreamDestination, 'id'>>({
    name: '',
    platform: 'youtube',
    serverUrl: PLATFORM_SERVERS.youtube[0].url,
    streamKey: '',
    enabled: true,
  });

  const handlePlatformChange = (platform: StreamDestination['platform']) => {
    const servers = PLATFORM_SERVERS[platform];
    setNewDestination({
      ...newDestination,
      platform,
      serverUrl: servers ? servers[0].url : '',
    });
  };

  const handleAddDestination = () => {
    if (newDestination.name && newDestination.serverUrl) {
      onAddDestination(newDestination);
      setNewDestination({
        name: '',
        platform: 'youtube',
        serverUrl: PLATFORM_SERVERS.youtube[0].url,
        streamKey: '',
        enabled: true,
      });
      setShowAddForm(false);
    }
  };

  const toggleStreamKeyVisibility = (id: string) => {
    setShowStreamKey((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>
            <Settings size={20} />
            Stream Settings
          </h2>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'destinations' ? styles.active : ''}`}
            onClick={() => setActiveTab('destinations')}
          >
            <Wifi size={16} />
            Destinations
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'output' ? styles.active : ''}`}
            onClick={() => setActiveTab('output')}
          >
            <Monitor size={16} />
            Output
          </button>
        </div>

        <div className={styles.content}>
          {activeTab === 'destinations' && (
            <div className={styles.destinationsTab}>
              <div className={styles.destinationsList}>
                {destinations.map((dest) => {
                  const Icon = PLATFORM_ICONS[dest.platform];
                  const isEditing = editingId === dest.id;

                  return (
                    <div
                      key={dest.id}
                      className={`${styles.destinationItem} ${!dest.enabled ? styles.disabled : ''}`}
                    >
                      <div className={styles.destIcon}>
                        <Icon size={20} />
                      </div>

                      {isEditing ? (
                        <div className={styles.editForm}>
                          <input
                            type="text"
                            value={dest.name}
                            onChange={(e) =>
                              onUpdateDestination(dest.id, { name: e.target.value })
                            }
                            placeholder="Destination name"
                          />
                          <div className={styles.streamKeyInput}>
                            <input
                              type={showStreamKey[dest.id] ? 'text' : 'password'}
                              value={dest.streamKey}
                              onChange={(e) =>
                                onUpdateDestination(dest.id, { streamKey: e.target.value })
                              }
                              placeholder="Stream Key"
                            />
                            <button
                              onClick={() => toggleStreamKeyVisibility(dest.id)}
                              className={styles.toggleVisibility}
                            >
                              {showStreamKey[dest.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>
                          <button
                            className={styles.saveButton}
                            onClick={() => setEditingId(null)}
                          >
                            <Check size={16} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className={styles.destInfo}>
                            <span className={styles.destName}>{dest.name}</span>
                            <span className={styles.destServer}>{dest.serverUrl}</span>
                          </div>

                          <div className={styles.destActions}>
                            <label className={styles.enableToggle}>
                              <input
                                type="checkbox"
                                checked={dest.enabled}
                                onChange={(e) =>
                                  onUpdateDestination(dest.id, { enabled: e.target.checked })
                                }
                              />
                              <span className={styles.toggleSlider} />
                            </label>
                            <button onClick={() => setEditingId(dest.id)}>
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => onDeleteDestination(dest.id)}
                              className={styles.deleteButton}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}

                {destinations.length === 0 && !showAddForm && (
                  <div className={styles.emptyState}>
                    <Wifi size={40} />
                    <p>No streaming destinations configured</p>
                    <button onClick={() => setShowAddForm(true)}>
                      <Plus size={16} />
                      Add Destination
                    </button>
                  </div>
                )}
              </div>

              {showAddForm && (
                <div className={styles.addForm}>
                  <h3>Add Streaming Destination</h3>

                  <div className={styles.formGroup}>
                    <label>Platform</label>
                    <div className={styles.platformSelector}>
                      {(['youtube', 'twitch', 'facebook', 'custom'] as const).map((platform) => {
                        const Icon = PLATFORM_ICONS[platform];
                        return (
                          <button
                            key={platform}
                            className={`${styles.platformButton} ${
                              newDestination.platform === platform ? styles.selected : ''
                            }`}
                            onClick={() => handlePlatformChange(platform)}
                          >
                            <Icon size={20} />
                            <span>{platform.charAt(0).toUpperCase() + platform.slice(1)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Name</label>
                    <input
                      type="text"
                      value={newDestination.name}
                      onChange={(e) =>
                        setNewDestination({ ...newDestination, name: e.target.value })
                      }
                      placeholder="e.g., My YouTube Channel"
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Server</label>
                    {PLATFORM_SERVERS[newDestination.platform] ? (
                      <div className={styles.selectWrapper}>
                        <select
                          value={newDestination.serverUrl}
                          onChange={(e) =>
                            setNewDestination({ ...newDestination, serverUrl: e.target.value })
                          }
                        >
                          {PLATFORM_SERVERS[newDestination.platform].map((server) => (
                            <option key={server.url} value={server.url}>
                              {server.name} - {server.url}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={16} />
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={newDestination.serverUrl}
                        onChange={(e) =>
                          setNewDestination({ ...newDestination, serverUrl: e.target.value })
                        }
                        placeholder="rtmp://..."
                      />
                    )}
                  </div>

                  <div className={styles.formGroup}>
                    <label>Stream Key</label>
                    <div className={styles.streamKeyInput}>
                      <input
                        type={showStreamKey['new'] ? 'text' : 'password'}
                        value={newDestination.streamKey}
                        onChange={(e) =>
                          setNewDestination({ ...newDestination, streamKey: e.target.value })
                        }
                        placeholder="Paste your stream key here"
                      />
                      <button
                        onClick={() => toggleStreamKeyVisibility('new')}
                        className={styles.toggleVisibility}
                      >
                        {showStreamKey['new'] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className={styles.formActions}>
                    <button onClick={() => setShowAddForm(false)} className={styles.cancelButton}>
                      Cancel
                    </button>
                    <button onClick={handleAddDestination} className={styles.addButton}>
                      <Plus size={16} />
                      Add Destination
                    </button>
                  </div>
                </div>
              )}

              {!showAddForm && destinations.length > 0 && (
                <button className={styles.addDestButton} onClick={() => setShowAddForm(true)}>
                  <Plus size={16} />
                  Add Destination
                </button>
              )}
            </div>
          )}

          {activeTab === 'output' && (
            <div className={styles.outputTab}>
              <div className={styles.settingsSection}>
                <h3>Video</h3>

                <div className={styles.formGroup}>
                  <label>Resolution</label>
                  <div className={styles.resolutionButtons}>
                    {RESOLUTION_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        className={`${styles.presetButton} ${
                          config.width === preset.width && config.height === preset.height
                            ? styles.selected
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ width: preset.width, height: preset.height })
                        }
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Frame Rate</label>
                  <div className={styles.fpsButtons}>
                    {FPS_OPTIONS.map((fps) => (
                      <button
                        key={fps}
                        className={`${styles.presetButton} ${
                          config.fps === fps ? styles.selected : ''
                        }`}
                        onClick={() => onUpdateConfig({ fps })}
                      >
                        {fps} FPS
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Video Bitrate</label>
                  <div className={styles.selectWrapper}>
                    <select
                      value={config.videoBitrate}
                      onChange={(e) =>
                        onUpdateConfig({ videoBitrate: parseInt(e.target.value) })
                      }
                    >
                      {BITRATE_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Encoder Preset</label>
                  <div className={styles.selectWrapper}>
                    <select
                      value={config.preset}
                      onChange={(e) =>
                        onUpdateConfig({
                          preset: e.target.value as StreamingConfig['preset'],
                        })
                      }
                    >
                      <option value="ultrafast">Ultrafast (Low CPU)</option>
                      <option value="superfast">Superfast</option>
                      <option value="veryfast">Veryfast (Recommended)</option>
                      <option value="faster">Faster</option>
                      <option value="fast">Fast</option>
                      <option value="medium">Medium (High Quality)</option>
                    </select>
                    <ChevronDown size={16} />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Keyframe Interval (seconds)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={config.keyframeInterval}
                    onChange={(e) =>
                      onUpdateConfig({ keyframeInterval: parseInt(e.target.value) || 2 })
                    }
                  />
                </div>
              </div>

              <div className={styles.settingsSection}>
                <h3>Audio</h3>

                <div className={styles.formGroup}>
                  <label>Audio Bitrate</label>
                  <div className={styles.selectWrapper}>
                    <select
                      value={config.audioBitrate}
                      onChange={(e) =>
                        onUpdateConfig({ audioBitrate: parseInt(e.target.value) })
                      }
                    >
                      <option value="96">96 kbps</option>
                      <option value="128">128 kbps</option>
                      <option value="160">160 kbps (Recommended)</option>
                      <option value="192">192 kbps</option>
                      <option value="256">256 kbps</option>
                      <option value="320">320 kbps</option>
                    </select>
                    <ChevronDown size={16} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
