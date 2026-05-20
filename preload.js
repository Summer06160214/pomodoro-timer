const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  showNotification: (options) => ipcRenderer.invoke('show-notification', options),
  updateBadge: (text) => ipcRenderer.invoke('update-badge', text),
  updateTrayTitle: (title) => ipcRenderer.invoke('update-tray-title', title)
});
