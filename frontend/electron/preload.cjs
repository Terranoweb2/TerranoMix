const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Get screen sources for screen capture
  getSources: () => ipcRenderer.invoke('get-sources'),

  // Get app info
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),

  // Platform detection
  platform: process.platform,

  // Check if running in Electron
  isElectron: true,

  // Fullscreen/Display management
  getDisplays: () => ipcRenderer.invoke('get-displays'),
  openFullscreen: (displayId, outputType) => ipcRenderer.invoke('open-fullscreen', displayId, outputType),
  closeFullscreen: (displayId) => ipcRenderer.invoke('close-fullscreen', displayId),
  getFullscreenWindows: () => ipcRenderer.invoke('get-fullscreen-windows'),

  // Event listeners
  onFullscreenClosed: (callback) => {
    ipcRenderer.on('fullscreen-closed', (event, displayId) => callback(displayId));
  },
  removeFullscreenClosedListener: () => {
    ipcRenderer.removeAllListeners('fullscreen-closed');
  },
});
