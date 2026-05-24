const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('surveyAPI', {
  saveSurvey: (payload) => ipcRenderer.invoke('survey:save', payload),
  getStorageInfo: () => ipcRenderer.invoke('survey:getStorageInfo'),
  openResponsesFolder: () => ipcRenderer.invoke('survey:openResponsesFolder')
});
