const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, payload) => ipcRenderer.invoke(channel, payload);

contextBridge.exposeInMainWorld('apiKeyManager', {
  getDashboard: () => invoke('api-key-manager:dashboard'),
  createProvider: provider => invoke('api-key-manager:provider:create', provider),
  suggestProvider: name => invoke('api-key-manager:provider:suggest', name),
  deleteProvider: id => invoke('api-key-manager:provider:delete', id),
  openProviderWebsite: id => invoke('api-key-manager:provider:website', id),
  listCredentials: filters => invoke('api-key-manager:list', filters),
  saveCredential: credential => invoke('api-key-manager:save', credential),
  deleteCredential: id => invoke('api-key-manager:delete', id),
  revealCredential: id => invoke('api-key-manager:reveal', id),
  copyCredential: id => invoke('api-key-manager:copy', id),
  getActivity: () => invoke('api-key-manager:activity'),
  getSettings: () => invoke('api-key-manager:settings:get'),
  saveSettings: settings => invoke('api-key-manager:settings:save', settings),
  exportBackup: () => invoke('api-key-manager:export'),
  importBackup: resolution => invoke('api-key-manager:import', resolution)
});
