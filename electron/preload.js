const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('awsApi', {
  getProfiles: () => ipcRenderer.invoke('aws:getProfiles'),

  fetchFindings: (profile, region) =>
    ipcRenderer.invoke('aws:fetchFindings', { profile, region }),

  onProgress: (callback) => {
    const handler = (_, data) => callback(data)
    ipcRenderer.on('aws:fetchFindings:progress', handler)
    return () => ipcRenderer.removeListener('aws:fetchFindings:progress', handler)
  },

  saveCSV: (csvContent) => ipcRenderer.invoke('save-csv', csvContent),
})
