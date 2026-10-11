const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  getPrinters: () => ipcRenderer.invoke('get-printers'),
  printTicket: (htmlContent, options) => ipcRenderer.invoke('print-ticket', htmlContent, options),
});
