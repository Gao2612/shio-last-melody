const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shioTracks', { list:() => ipcRenderer.invoke('list'), read:n => ipcRenderer.invoke('read', n) });
