const fs = require('fs');
const { suggestProvider } = require('./contracts');

function validateId(id) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Invalid credential id');
  return id.trim();
}

function validateSettings(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid settings');
  const clamp = (value, fallback, min, max) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
  };
  return {
    revealTimeoutSeconds: clamp(input.revealTimeoutSeconds, 10, 5, 60),
    clipboardClearSeconds: clamp(input.clipboardClearSeconds, 30, 5, 120)
  };
}

function registerIpcHandlers({ ipcMain, dialog, clipboard, shell, keyStore, getWindow }) {
  let pendingImport = null;
  const handle = (channel, handler) => {
    ipcMain.handle(channel, async (_event, payload) => {
      try {
        return { success: true, data: await handler(payload) };
      } catch (error) {
        return { success: false, error: error.message };
      }
    });
  };

  handle('api-key-manager:dashboard', () => keyStore.getDashboard());
  handle('api-key-manager:provider:create', payload => keyStore.createProvider(payload));
  handle('api-key-manager:provider:suggest', name => suggestProvider(typeof name === 'string' ? name : ''));
  handle('api-key-manager:provider:delete', id => keyStore.deleteProvider(validateId(id)));
  handle('api-key-manager:provider:website', async id => {
    const provider = keyStore.listProviders().find(item => item.id === validateId(id));
    if (!provider?.website) throw new Error('Provider website is unavailable');
    await shell.openExternal(provider.website);
    return true;
  });
  handle('api-key-manager:list', filters => keyStore.listCredentials(filters || {}));
  handle('api-key-manager:save', payload => payload.id
    ? keyStore.updateCredential(validateId(payload.id), payload)
    : keyStore.createCredential(payload));
  handle('api-key-manager:delete', id => keyStore.deleteCredential(validateId(id)));
  handle('api-key-manager:reveal', id => keyStore.revealCredential(validateId(id)));
  handle('api-key-manager:copy', id => {
    const secret = keyStore.revealCredential(validateId(id), 'copied');
    clipboard.writeText(secret);
    const delay = keyStore.getSettings().clipboardClearSeconds * 1000;
    setTimeout(() => {
      if (clipboard.readText() === secret) clipboard.clear();
    }, delay);
    return true;
  });
  handle('api-key-manager:activity', () => keyStore.getActivity());
  handle('api-key-manager:settings:get', () => keyStore.getSettings());
  handle('api-key-manager:settings:save', input => keyStore.saveSettings(validateSettings(input)));
  handle('api-key-manager:export', async () => {
    const result = await dialog.showSaveDialog(getWindow(), {
      defaultPath: `api-key-manager-backup-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'Encrypted API Key Backup', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    fs.writeFileSync(result.filePath, JSON.stringify(keyStore.exportBackup(), null, 2), 'utf8');
    return { canceled: false };
  });
  handle('api-key-manager:import', async resolution => {
    if (resolution !== 'replace' || !pendingImport) {
      const result = await dialog.showOpenDialog(getWindow(), {
        properties: ['openFile'],
        filters: [{ name: 'Encrypted API Key Backup', extensions: ['json'] }]
      });
      if (result.canceled || !result.filePaths[0]) return { canceled: true };
      pendingImport = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8'));
    }
    const imported = keyStore.importBackup(pendingImport, resolution || 'review');
    if (!imported.requiresReview) pendingImport = null;
    return imported;
  });
}

module.exports = { registerIpcHandlers, validateId, validateSettings };
