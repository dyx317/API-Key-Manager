const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const electronStore = require('electron-store');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    show: false,
    autoHideMenuBar: true
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC通信：获取所有数据（平台+API Keys）
ipcMain.handle('get-all-data', async () => {
  try {
    const store = new electronStore.default();
    return {
      success: true,
      data: {
        platforms: store.get('platforms', [
          '智谱AI', 'DeepSeek', 'OpenAI', 'Anthropic', 'Google', '自定义'
        ]),
        apiKeys: store.get('apiKeys', [])
      }
    };
  } catch (error) {
    console.error('获取数据失败:', error);
    return { success: false, error: error.message, data: { platforms: [], apiKeys: [] } };
  }
});

// IPC通信：保存所有数据
ipcMain.handle('save-all-data', async (event, data) => {
  try {
    const store = new electronStore.default();
    if (data.platforms) store.set('platforms', data.platforms);
    if (data.apiKeys) store.set('apiKeys', data.apiKeys);
    return { success: true };
  } catch (error) {
    console.error('保存数据失败:', error);
    return { success: false, error: error.message };
  }
});

// IPC通信：保存文件对话框
ipcMain.handle('save-file-dialog', async (event, { content, defaultName }) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName,
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, content, 'utf8');
      return { success: true };
    }
    return { success: false, error: '用户取消' };
  } catch (error) {
    console.error('保存文件失败:', error);
    return { success: false, error: error.message };
  }
});
