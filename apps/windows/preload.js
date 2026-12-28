const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vrupNative', {
  platform: 'windows',
  udp: (bytes, port) => ipcRenderer.send('vrup-udp', bytes, port),
  openSteam: () => ipcRenderer.send('vrup-steam')
});
