// The only bridge between the game and the computer: opening a Spotify link,
// receiving the Spotify app's live sound, and reading the game's own recordings.
const { contextBridge, ipcRenderer } = require('electron');

let onAudio = () => {};
let onStatus = () => {};
ipcRenderer.on('tap-audio', (event, bytes) => onAudio(bytes));
ipcRenderer.on('tap-status', (event, line) => onStatus(String(line)));

contextBridge.exposeInMainWorld('desktop', {
  openSpotify: (type, id) => ipcRenderer.send('open-spotify', String(type), String(id)),
  tapStart: (rate, audio, status) => { onAudio = audio; onStatus = status; ipcRenderer.send('tap-start', Math.round(rate)); },
  tapStop: () => { onAudio = () => {}; onStatus = () => {}; ipcRenderer.send('tap-stop'); },
  // one of the game's own recordings, from its sounds folder
  sound: file => ipcRenderer.invoke('sound', String(file)),
  refreshRate: () => ipcRenderer.invoke('refresh-rate')
});
