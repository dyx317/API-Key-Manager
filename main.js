const { app, BrowserWindow, ipcMain, dialog, clipboard, safeStorage, shell } = require('electron');
const path = require('path');
const ElectronStoreModule = require('electron-store');
const { createSecurityAdapter } = require('./src/main/security');
const { KeyStore } = require('./src/main/key-store');
const { registerIpcHandlers } = require('./src/main/ipc');

const ElectronStore = ElectronStoreModule.default || ElectronStoreModule;
let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    backgroundColor: '#f7f5f1',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'renderer', 'index.html'));
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(() => {
  const store = new ElectronStore({ name: 'api-key-manager' });
  const security = createSecurityAdapter(safeStorage);
  const keyStore = new KeyStore({ store, security });
  registerIpcHandlers({ ipcMain, dialog, clipboard, shell, keyStore, getWindow: () => mainWindow });
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
