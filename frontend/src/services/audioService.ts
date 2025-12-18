// Audio Service using Web Audio API
// Handles audio mixing, metering, and routing

export interface AudioChannel {
  id: string;
  name: string;
  source: MediaStreamAudioSourceNode | null;
  gainNode: GainNode;
  analyser: AnalyserNode;
  panNode: StereoPannerNode;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
}

export interface AudioLevels {
  left: number;
  right: number;
  peak: number;
}

class AudioService {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private destination: MediaStreamAudioDestinationNode | null = null;
  private channels: Map<string, AudioChannel> = new Map();
  private soloChannels: Set<string> = new Set();
  private masterVolume: number = 1;
  private masterMuted: boolean = false;

  private levelUpdateCallbacks: Set<(levels: Map<string, AudioLevels>) => void> = new Set();
  private animationFrameId: number | null = null;

  // Initialize the audio context
  async initialize(): Promise<void> {
    try {
      this.audioContext = new AudioContext({
        sampleRate: 48000,
        latencyHint: 'interactive',
      });

      // Create master nodes
      this.masterGain = this.audioContext.createGain();
      this.masterAnalyser = this.audioContext.createAnalyser();
      this.masterAnalyser.fftSize = 256;
      this.masterAnalyser.smoothingTimeConstant = 0.8;

      this.destination = this.audioContext.createMediaStreamDestination();

      // Connect master chain
      this.masterGain.connect(this.masterAnalyser);
      this.masterAnalyser.connect(this.destination);

      // Also connect to speakers for monitoring (optional)
      // this.masterGain.connect(this.audioContext.destination);

      // Resume if suspended
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      // Start level metering
      this.startLevelMetering();

      console.log('Audio service initialized');
    } catch (error) {
      console.error('Failed to initialize audio service:', error);
    }
  }

  // Add an audio source (from MediaStream)
  addSource(id: string, name: string, stream: MediaStream): AudioChannel | null {
    if (!this.audioContext || !this.masterGain) return null;

    // Check if stream has audio tracks
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      console.warn(`Stream ${id} has no audio tracks`);
      return null;
    }

    // Remove existing channel if any
    this.removeSource(id);

    try {
      // Create nodes
      const source = this.audioContext.createMediaStreamSource(stream);
      const gainNode = this.audioContext.createGain();
      const panNode = this.audioContext.createStereoPanner();
      const analyser = this.audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;

      // Connect chain: source -> gain -> pan -> analyser -> master
      source.connect(gainNode);
      gainNode.connect(panNode);
      panNode.connect(analyser);
      analyser.connect(this.masterGain);

      const channel: AudioChannel = {
        id,
        name,
        source,
        gainNode,
        analyser,
        panNode,
        volume: 1,
        pan: 0,
        muted: false,
        solo: false,
      };

      this.channels.set(id, channel);
      this.updateSoloState();

      return channel;
    } catch (error) {
      console.error(`Failed to add audio source ${id}:`, error);
      return null;
    }
  }

  // Remove an audio source
  removeSource(id: string): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    try {
      channel.source?.disconnect();
      channel.gainNode.disconnect();
      channel.panNode.disconnect();
      channel.analyser.disconnect();
    } catch (error) {
      // Ignore disconnect errors
    }

    this.channels.delete(id);
    this.soloChannels.delete(id);
    this.updateSoloState();
  }

  // Set channel volume (0-1)
  setVolume(id: string, volume: number): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    channel.volume = Math.max(0, Math.min(1, volume));
    this.updateChannelGain(channel);
  }

  // Set channel pan (-1 to 1)
  setPan(id: string, pan: number): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    channel.pan = Math.max(-1, Math.min(1, pan));
    channel.panNode.pan.value = channel.pan;
  }

  // Set channel mute
  setMuted(id: string, muted: boolean): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    channel.muted = muted;
    this.updateChannelGain(channel);
  }

  // Set channel solo
  setSolo(id: string, solo: boolean): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    channel.solo = solo;

    if (solo) {
      this.soloChannels.add(id);
    } else {
      this.soloChannels.delete(id);
    }

    this.updateSoloState();
  }

  // Set master volume
  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.updateMasterGain();
  }

  // Set master mute
  setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.updateMasterGain();
  }

  // Get master volume
  getMasterVolume(): number {
    return this.masterVolume;
  }

  // Get master muted state
  getMasterMuted(): boolean {
    return this.masterMuted;
  }

  // Update channel gain based on volume, mute, and solo states
  private updateChannelGain(channel: AudioChannel): void {
    let gain = channel.volume;

    // Apply mute
    if (channel.muted) {
      gain = 0;
    }

    // Apply solo logic
    if (this.soloChannels.size > 0 && !channel.solo) {
      gain = 0;
    }

    channel.gainNode.gain.setTargetAtTime(gain, this.audioContext?.currentTime || 0, 0.01);
  }

  // Update all channels based on solo state
  private updateSoloState(): void {
    this.channels.forEach((channel) => {
      this.updateChannelGain(channel);
    });
  }

  // Update master gain
  private updateMasterGain(): void {
    if (!this.masterGain || !this.audioContext) return;

    const gain = this.masterMuted ? 0 : this.masterVolume;
    this.masterGain.gain.setTargetAtTime(gain, this.audioContext.currentTime, 0.01);
  }

  // Get audio levels for a channel
  getChannelLevels(id: string): AudioLevels | null {
    const channel = this.channels.get(id);
    if (!channel) return null;

    return this.calculateLevels(channel.analyser);
  }

  // Get master audio levels
  getMasterLevels(): AudioLevels | null {
    if (!this.masterAnalyser) return null;

    return this.calculateLevels(this.masterAnalyser);
  }

  // Calculate audio levels from analyser
  private calculateLevels(analyser: AnalyserNode): AudioLevels {
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);

    // Calculate RMS
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i] * dataArray[i];
    }
    const rms = Math.sqrt(sum / dataArray.length) / 255;

    // Calculate peak
    const peak = Math.max(...dataArray) / 255;

    return {
      left: rms,
      right: rms, // Mono for now, could split for stereo
      peak,
    };
  }

  // Start level metering loop
  private startLevelMetering(): void {
    const updateLevels = () => {
      if (this.levelUpdateCallbacks.size > 0) {
        const levels = new Map<string, AudioLevels>();

        // Get channel levels
        this.channels.forEach((channel, id) => {
          const channelLevels = this.calculateLevels(channel.analyser);
          levels.set(id, channelLevels);
        });

        // Get master levels
        if (this.masterAnalyser) {
          levels.set('master', this.calculateLevels(this.masterAnalyser));
        }

        // Notify callbacks
        this.levelUpdateCallbacks.forEach((callback) => callback(levels));
      }

      this.animationFrameId = requestAnimationFrame(updateLevels);
    };

    updateLevels();
  }

  // Subscribe to level updates
  onLevelUpdate(callback: (levels: Map<string, AudioLevels>) => void): () => void {
    this.levelUpdateCallbacks.add(callback);

    return () => {
      this.levelUpdateCallbacks.delete(callback);
    };
  }

  // Get the output stream for recording/streaming
  getOutputStream(): MediaStream | null {
    return this.destination?.stream || null;
  }

  // Get all channels
  getChannels(): AudioChannel[] {
    return Array.from(this.channels.values());
  }

  // Get a specific channel
  getChannel(id: string): AudioChannel | undefined {
    return this.channels.get(id);
  }

  // Cleanup
  destroy(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    this.channels.forEach((_, id) => this.removeSource(id));

    if (this.audioContext) {
      this.audioContext.close();
    }

    this.audioContext = null;
    this.masterGain = null;
    this.masterAnalyser = null;
    this.destination = null;
    this.levelUpdateCallbacks.clear();
  }
}

// Singleton instance
export const audioService = new AudioService();
