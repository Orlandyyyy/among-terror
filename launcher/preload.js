// Puente seguro entre la ventana del launcher y el sistema
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('AL', {
  state: () => ipcRenderer.invoke('state'),
  refresh: () => ipcRenderer.invoke('refresh'),
  install: () => ipcRenderer.invoke('install'),
  cancel: () => ipcRenderer.invoke('cancel'),
  play: () => ipcRenderer.invoke('play'),
  uninstall: () => ipcRenderer.invoke('uninstall'),
  pickDir: () => ipcRenderer.invoke('pickDir'),
  openDir: () => ipcRenderer.invoke('openDir'),
  set: (k, v) => ipcRenderer.invoke('set', k, v),
  open: url => ipcRenderer.invoke('open', url),
  win: a => ipcRenderer.send('win', a),
  on: (ch, fn) => { if (['state', 'progress', 'done', 'max'].includes(ch)) ipcRenderer.on(ch, (e, d) => fn(d)); },
});
