// Builds the Windows app into dist/ALTERED from the Electron runtime already
// cached on this machine. No packages to install.   Usage: node build.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const root = __dirname;
const src = path.join(root, 'src');
const out = path.join(root, 'dist', 'ALTERED');
const exe = path.join(out, 'ALTERED.exe');

function findElectronZip() {
  const cache = path.join(process.env.LOCALAPPDATA || '', 'electron', 'Cache');
  const found = [];
  if (fs.existsSync(cache)) {
    for (const dir of fs.readdirSync(cache, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue;
      for (const name of fs.readdirSync(path.join(cache, dir.name))) {
        const m = name.match(/^electron-v(\d+)\.(\d+)\.(\d+)-win32-x64\.zip$/);
        if (m) found.push({ file: path.join(cache, dir.name, name), v: m.slice(1).map(Number) });
      }
    }
  }
  found.sort((a, b) => b.v[0] - a.v[0] || b.v[1] - a.v[1] || b.v[2] - a.v[2]);
  if (!found.length) {
    throw new Error('No Electron runtime found in ' + cache + '. Run "npx electron --version" once to fetch it.');
  }
  return found[0];
}

// A small spiral icon, drawn here so the project needs no binary assets.
function makeIcon(size = 256) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size * 2 - 1, v = (y + 0.5) / size * 2 - 1;
      const r = Math.hypot(u, v), a = Math.atan2(v, u);
      const wave = 0.5 + 0.5 * Math.sin(a * 3 + r * 14);
      const color = [0, 0.33, 0.66].map(p => 0.5 + 0.5 * Math.cos(6.283 * (r * 0.8 + p + 0.55)));
      const light = 0.15 + 0.85 * wave * wave;
      const i = y * (size * 4 + 1) + 1 + x * 4;
      for (let c = 0; c < 3; c++) raw[i + c] = Math.round(255 * color[c] * light);
      raw[i + 3] = Math.round(255 * Math.max(0, Math.min(1, (0.96 - r) * size / 4)));
    }
  }
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = buf => {
    let c = 0xffffffff;
    for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const b = Buffer.alloc(body.length + 8);
    b.writeUInt32BE(data.length, 0);
    body.copy(b, 4);
    b.writeUInt32BE(crc(body), body.length + 4);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  // ICO container holding the PNG
  const ico = Buffer.alloc(22);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(1, 4);
  ico.writeUInt16LE(1, 10);
  ico.writeUInt16LE(32, 12);
  ico.writeUInt32LE(png.length, 14);
  ico.writeUInt32LE(22, 18);
  return Buffer.concat([ico, png]);
}

fs.writeFileSync(path.join(src, 'icon.ico'), makeIcon());

// unpack the runtime once; later builds only refresh the game files
if (!fs.existsSync(exe)) {
  const zip = findElectronZip();
  console.log('Unpacking Electron ' + zip.v.join('.') + '...');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  execFileSync(tar, ['-xf', zip.file, '-C', out], { stdio: 'inherit' });
  fs.renameSync(path.join(out, 'electron.exe'), exe);
  fs.rmSync(path.join(out, 'resources', 'default_app.asar'), { force: true });
}

// the list of recordings the game can ask for, from what is in src/sounds
const soundDir = path.join(src, 'sounds');
const sounds = fs.readdirSync(soundDir).filter(f => /\.(ogg|mp3|wav|flac)$/.test(f)).sort();
fs.writeFileSync(path.join(src, 'js', 'soundlist.js'), '// written by build.js: the recordings in src/sounds\nwindow.SOUND_FILES = '
  + JSON.stringify(Object.fromEntries(sounds.map(f => [f.replace(/\.\w+$/, ''), f])), null, 1) + ';\n');

// credit every trip report the game adapts
const sandbox = { window: {} };
new Function('window', fs.readFileSync(path.join(src, 'js', 'trips.js'), 'utf8').replace(/window\.TRIPS = /, 'const TRIPS = window.TRIPS = '))(sandbox.window);
const credits = ['# Trip report credits', '',
  'The scripted trips are adapted from first-person reports on PsychonautWiki (https://psychonautwiki.org),',
  'licensed Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).',
  'They are retold in new words, heavily shortened and turned into places and visuals; doses, preparation',
  'and some passages are omitted. Reports whose writers say they were under 18 are not used. The adaptations are shared under the same licence. The authors and PsychonautWiki',
  'do not endorse this game. Original page names are part of each address.', ''];
for (const [group, trips] of Object.entries(sandbox.window.TRIPS)) {
  credits.push('## ' + group, '');
  for (const t of trips) credits.push('- **' + t.title + '**: ' + t.source);
  credits.push('');
}
const recorded = JSON.parse(fs.readFileSync(path.join(soundDir, 'credits.json'), 'utf8'));
credits.push('# Sound credits', '',
  'Recordings in src/sounds, from Wikimedia Commons and OpenGameArt under the licences shown. In the game they are',
  'trimmed, levelled, looped, filtered and played at other speeds. Files marked "excerpt" are only the start of',
  'the original. Adapted CC BY-SA recordings are shared under the same licence.', '');
for (const f of sounds) {
  const c = recorded[f.replace(/\.\w+$/, '')];
  if (!c) throw new Error('no credit recorded for sound ' + f);
  const licence = c.licence + (c.licenceUrl ? ' (' + c.licenceUrl + ')' : '') + (c.shortened ? ', excerpt' : '');
  credits.push('- `' + f + '`: "' + c.title + '" by ' + c.author + ', ' + licence + '. ' + c.page);
}
credits.push('');
fs.writeFileSync(path.join(root, 'SOURCES.md'), credits.join('\n'));
fs.copyFileSync(path.join(root, 'SOURCES.md'), path.join(out, 'SOURCES.md'));

const appDir = path.join(out, 'resources', 'app');
// clear out old files but leave bin alone: its helper is locked while a game is using Spotify
if (fs.existsSync(appDir)) {
  for (const name of fs.readdirSync(appDir)) if (name !== 'bin') fs.rmSync(path.join(appDir, name), { recursive: true, force: true });
}
fs.cpSync(src, appDir, { recursive: true, filter: f => path.basename(f) !== 'native' });

// the Spotify listener is compiled with the C# compiler that ships with Windows
const csc = path.join(process.env.SystemRoot || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
const tapSource = path.join(src, 'native', 'SpotifyTap.cs');
const tapExe = path.join(appDir, 'bin', 'SpotifyTap.exe');
if (fs.existsSync(tapExe) && fs.statSync(tapExe).mtimeMs >= fs.statSync(tapSource).mtimeMs) {
  // already up to date
} else if (fs.existsSync(csc)) {
  fs.mkdirSync(path.dirname(tapExe), { recursive: true });
  execFileSync(csc, ['/nologo', '/platform:x64', '/optimize+', '/out:' + tapExe, tapSource], { stdio: 'inherit' });
} else console.warn('C# compiler not found: Spotify playback in the room will be unavailable.');
console.log('Built ' + exe);
