// Socket.io service for real-time communication with backend

import { io, Socket } from 'socket.io-client';

// In production, use the current host; in development, use localhost:3001
const getSocketUrl = (): string => {
  // If we're on localhost (dev), connect to backend on port 3001
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:3001';
  }
  // In production, the backend is proxied through NGINX on the same host
  return window.location.origin;
};

const SOCKET_URL = getSocketUrl();

type EventCallback = (...args: unknown[]) => void;

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve();
        return;
      }

      this.socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        console.log('Socket connected:', this.socket?.id);
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        reject(error);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
      });

      // Re-attach all existing listeners
      this.listeners.forEach((callbacks, event) => {
        callbacks.forEach((callback) => {
          this.socket?.on(event, callback);
        });
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  emit(event: string, data?: unknown): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn('Socket not connected, cannot emit:', event);
    }
  }

  on(event: string, callback: EventCallback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event: string, callback?: EventCallback): void {
    if (callback) {
      this.listeners.get(event)?.delete(callback);
      this.socket?.off(event, callback);
    } else {
      this.listeners.delete(event);
      this.socket?.off(event);
    }
  }

  // Streaming events
  startStreaming(destinations: string[]): void {
    this.emit('streaming:start', { destinations });
  }

  stopStreaming(): void {
    this.emit('streaming:stop');
  }

  onStreamingStatus(callback: (status: { isStreaming: boolean; destinations: string[] }) => void): void {
    this.on('streaming:status', callback as EventCallback);
  }

  // Recording events
  startRecording(filePath: string): void {
    this.emit('recording:start', { filePath });
  }

  stopRecording(): void {
    this.emit('recording:stop');
  }

  onRecordingStatus(callback: (status: { isRecording: boolean; filePath?: string }) => void): void {
    this.on('recording:status', callback as EventCallback);
  }

  // Scene events
  switchScene(sceneId: string): void {
    this.emit('scene:switch', { sceneId });
  }

  previewScene(sceneId: string): void {
    this.emit('scene:preview', { sceneId });
  }

  onSceneSwitched(callback: (data: { sceneId: string }) => void): void {
    this.on('scene:switched', callback as EventCallback);
  }

  // Transition events
  executeTransition(type: string, duration: number): void {
    this.emit('transition:execute', { type, duration });
  }

  onTransitionExecuted(callback: (data: { type: string; duration: number }) => void): void {
    this.on('transition:executed', callback as EventCallback);
  }

  // Source events
  updateSource(sourceId: string, updates: unknown): void {
    this.emit('source:update', { sourceId, updates });
  }

  onSourceUpdated(callback: (data: { sourceId: string; updates: unknown }) => void): void {
    this.on('source:updated', callback as EventCallback);
  }

  // Audio events
  updateAudio(channelId: string, updates: unknown): void {
    this.emit('audio:update', { channelId, updates });
  }

  onAudioUpdated(callback: (data: { channelId: string; updates: unknown }) => void): void {
    this.on('audio:updated', callback as EventCallback);
  }

  // State sync
  onStateSync(callback: (state: unknown) => void): void {
    this.on('state:sync', callback as EventCallback);
  }
}

// Singleton instance
export const socketService = new SocketService();
