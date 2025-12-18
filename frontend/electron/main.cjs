const { app, BrowserWindow, ipcMain, desktopCapturer, systemPreferences, screen } = require('electron');
const path = require('path');

let mainWindow;
let fullscreenWindows = {}; // Store fullscreen windows by display id

const createWindow = () => {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    backgroundColor: '#0a0e27',
    icon: path.join(__dirname, '../public/icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#16213e',
      symbolColor: '#00d4ff',
      height: 32,
    },
    frame: true,
    autoHideMenuBar: true,
  });

  // Load the app
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Request media permissions on macOS
  if (process.platform === 'darwin') {
    systemPreferences.askForMediaAccess('camera');
    systemPreferences.askForMediaAccess('microphone');
  }
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
  createWindow();

  // On macOS, re-create window when dock icon is clicked
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for screen capture
ipcMain.handle('get-sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 320, height: 180 },
  });

  return sources.map(source => ({
    id: source.id,
    name: source.name,
    thumbnail: source.thumbnail.toDataURL(),
    appIcon: source.appIcon ? source.appIcon.toDataURL() : null,
  }));
});

// Handle app info
ipcMain.handle('get-app-info', () => {
  return {
    name: 'TerranoMix',
    version: app.getVersion(),
    platform: process.platform,
  };
});

// Get all displays
ipcMain.handle('get-displays', () => {
  const displays = screen.getAllDisplays();
  const primaryDisplay = screen.getPrimaryDisplay();

  return displays.map((display, index) => ({
    id: display.id,
    label: `Display ${index + 1}`,
    isPrimary: display.id === primaryDisplay.id,
    bounds: display.bounds,
    workArea: display.workArea,
    size: display.size,
    scaleFactor: display.scaleFactor,
  }));
});

// Open fullscreen output window on specific display
ipcMain.handle('open-fullscreen', (event, displayId, outputType) => {
  const displays = screen.getAllDisplays();
  const targetDisplay = displays.find(d => d.id === displayId) || displays[0];

  // Close existing fullscreen window on this display
  if (fullscreenWindows[displayId]) {
    fullscreenWindows[displayId].close();
    delete fullscreenWindows[displayId];
  }

  const fullscreenWindow = new BrowserWindow({
    x: targetDisplay.bounds.x,
    y: targetDisplay.bounds.y,
    width: targetDisplay.bounds.width,
    height: targetDisplay.bounds.height,
    fullscreen: true,
    frame: false,
    backgroundColor: '#000000',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    parent: mainWindow,
    skipTaskbar: true,
    alwaysOnTop: false,
  });

  // Load fullscreen output page
  const baseUrl = process.env.VITE_DEV_SERVER_URL || `file://${path.join(__dirname, '../dist/index.html')}`;
  const url = new URL(baseUrl);
  url.hash = `/fullscreen?output=${outputType}&displayId=${displayId}`;

  if (process.env.VITE_DEV_SERVER_URL) {
    fullscreenWindow.loadURL(url.toString());
  } else {
    fullscreenWindow.loadFile(path.join(__dirname, '../dist/index.html'), {
      hash: `/fullscreen?output=${outputType}&displayId=${displayId}`,
    });
  }

  fullscreenWindow.on('closed', () => {
    delete fullscreenWindows[displayId];
    // Notify renderer that fullscreen was closed
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('fullscreen-closed', displayId);
    }
  });

  // Allow ESC to close fullscreen
  fullscreenWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'Escape') {
      fullscreenWindow.close();
    }
  });

  fullscreenWindows[displayId] = fullscreenWindow;

  return { success: true, displayId };
});

// Close fullscreen window
ipcMain.handle('close-fullscreen', (event, displayId) => {
  if (fullscreenWindows[displayId]) {
    fullscreenWindows[displayId].close();
    delete fullscreenWindows[displayId];
    return { success: true };
  }
  return { success: false, error: 'Window not found' };
});

// Get active fullscreen windows
ipcMain.handle('get-fullscreen-windows', () => {
  return Object.keys(fullscreenWindows).map(id => parseInt(id));
});
