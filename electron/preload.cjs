// Runs in a sandboxed context. Exposes ONLY the small API the app needs.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  isElectron: true,
  keys: {
    status: () => ipcRenderer.invoke('keys:status'),
    set: (name, value) => ipcRenderer.invoke('keys:set', name, value),
    get: (name) => ipcRenderer.invoke('keys:get', name),
    remove: (name) => ipcRenderer.invoke('keys:remove', name),
  },
})