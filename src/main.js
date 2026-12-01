// Desktop shell: one native window, no browser chrome and no network access.
// To play Spotify in the room, a small helper listens to the Spotify app only.
const { app, BrowserWindow, Menu, session, ipcMain, shell, screen } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

app.setName('ALTERED');
app.setAppUserModelId('local.altered.game');
app.commandLine.appendSwitch('force_high_performance_gpu');

let win = null;
let tap = null;

const helper = () => path.join(__dirname, 'bin', 'SpotifyTap.exe');
const stateFile = () => path.join(app.getPath('userData'), 'spotify-volume.txt');

function stopTap() {
  if (!tap) return;
  const child = tap;
  tap = null;
  child.stdout.removeAllListeners('data');
  child.stdout.resume();
  // closing its input asks it to restore Spotify's volume and exit
  child.stdin.end();
  setTimeout(() => { if (child.exitCode === null) child.kill(); }, 3000).unref();
}

function startTap(sampleRate) {
  stopTap();
  const send = (channel, data) => { if (win && !win.isDestroyed()) win.webContents.send(channel, data); };
  if (!fs.existsSync(helper())) { send('tap-status', 'MISSING'); return; }
  const child = spawn(helper(), ['Spotify', String(sampleRate), stateFile()], { windowsHide: true });
  tap = child;
  let rest = Buffer.alloc(0);
  child.stdout.on('data', chunk => {
    const all = rest.length ? Buffer.concat([rest, chunk]) : chunk;
    const usable = all.length - (all.length % 8);        // whole stereo frames only
    rest = all.subarray(usable);
    if (usable) send('tap-audio', Uint8Array.prototype.slice.call(all, 0, usable));
  });
  child.stderr.on('data', d => String(d).split(/\r?\n/).filter(Boolean).forEach(line => send('tap-status', line)));
  child.on('error', () => send('tap-status', 'MISSING'));
  child.on('exit', () => { if (tap === child) { tap = null; send('tap-status', 'STOPPED'); } });
  child.stdin.on('error', () => {});
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'ALTERED',
    icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#000000',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });

  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });

  // F11 or Alt+Enter toggles fullscreen
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });

  // never navigate away or open other windows
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('did-start-navigation', (e, url, inPage, isMainFrame) => { if (isMainFrame && !inPage) stopTap(); });

  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('closed', () => { stopTap(); win = null; });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    const allowed = ['pointerLock', 'fullscreen'];
    session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(allowed.includes(permission)));
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
      (details, done) => done({ cancel: true }));

    // undo anything left behind if the game was force-closed last time
    if (fs.existsSync(helper()) && fs.existsSync(stateFile())) {
      spawn(helper(), ['Spotify', '48000', stateFile(), 'restore'], { windowsHide: true, stdio: 'ignore' }).on('error', () => {});
    }

    // hand a validated link to the Spotify app (or the default browser)
    ipcMain.on('open-spotify', async (event, type, id) => {
      if (!/^(track|album|playlist|artist|episode|show)$/.test(type) || !/^[A-Za-z0-9]{8,40}$/.test(id)) return;
      try { await shell.openExternal(`spotify:${type}:${id}`); }
      catch { shell.openExternal(`https://open.spotify.com/${type}/${id}`); }
    });
    ipcMain.on('tap-start', (event, rate) => {
      if (Number.isInteger(rate) && rate >= 8000 && rate <= 192000) startTap(rate);
    });
    ipcMain.on('tap-stop', stopTap);
    // how many times a second the monitor showing the game redraws
    ipcMain.handle('refresh-rate', () => win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()).displayFrequency : 0);
    // only plain names inside the sounds folder
    ipcMain.handle('sound', async (event, file) => {
      if (!/^[a-z0-9_]+\.(ogg|mp3|wav|flac)$/.test(file)) return null;
      try { return await fs.promises.readFile(path.join(__dirname, 'sounds', file)); } catch { return null; }
    });

    createWindow();
  });

  app.on('before-quit', stopTap);
  app.on('window-all-closed', () => app.quit());
}
