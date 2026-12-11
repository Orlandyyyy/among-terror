// =====================================================================
// AMONG LAUNCHER — instala, actualiza y abre Among Terror (por Orlandy.dev)
// =====================================================================
const { app, BrowserWindow, ipcMain, shell, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const extract = require('extract-zip');

// Dónde está la información del juego (versión, descarga y noticias). Se puede cambiar sin tocar el launcher.
const API = process.env.AL_API || 'https://among-terror.onrender.com/launcher.json';
// Si el servidor no contesta, se usa esta copia que viene dentro del launcher
const FALLBACK = require('./launcher.json');

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.setAppUserModelId('dev.orlandy.amonglauncher');

const DATA = app.getPath('userData');
const SET_FILE = path.join(DATA, 'settings.json');
const DEF_DIR = path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'Among Launcher', 'Juegos', 'Among Terror');
const DEF = { installDir: DEF_DIR, lang: '', closeOnPlay: false, autostart: false, limitMbps: 0 };
let S = { ...DEF };
try { S = { ...DEF, ...JSON.parse(fs.readFileSync(SET_FILE, 'utf8')) }; } catch { }
const saveSet = () => { try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(SET_FILE, JSON.stringify(S, null, 2)); } catch { } };

let win = null, info = FALLBACK, job = null;
const send = (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d);

// ---------------- red ----------------
function get(url, { json = false, headers = {}, timeout = 15000 } = {}, hops = 0) {
  return new Promise((res, rej) => {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.get(url, { headers: { 'User-Agent': 'AmongLauncher/' + app.getVersion(), ...headers } }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && hops < 8) { r.resume(); return res(get(new URL(r.headers.location, url).href, { json, headers, timeout }, hops + 1)); }
      if (json) { if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); } const c = []; r.on('data', d => c.push(d)); r.on('end', () => { try { res(JSON.parse(Buffer.concat(c).toString())); } catch (e) { rej(e); } }); return; }
      res(r);
    });
    req.on('error', rej); req.setTimeout(timeout, () => req.destroy(new Error('Tiempo agotado')));
  });
}
async function refreshInfo() {
  try { const j = await get(API + '?t=' + Date.now(), { json: true, timeout: 70000 }); if (j?.game?.version) info = j; } catch { }
  return info;
}

// ---------------- estado del juego instalado ----------------
const instFile = () => path.join(S.installDir, '.among-launcher.json');
function installed() { try { const j = JSON.parse(fs.readFileSync(instFile(), 'utf8')); return fs.existsSync(path.join(S.installDir, j.exe)) ? j : null; } catch { return null; } }
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
function state() {
  const ins = installed(), g = info.game;
  return { settings: S, info, installed: ins, update: !!(ins && newer(g.version, ins.version)), busy: job ? job.phase : null, launcherVersion: app.getVersion(), launcherUpdate: !!(info.launcher?.version && newer(info.launcher.version, app.getVersion())) };
}
async function freeBytes(dir) {
  let d = dir; while (d && !fs.existsSync(d)) { const p = path.dirname(d); if (p === d) break; d = p; }
  try { const s = await fs.promises.statfs(d); return s.bavail * s.bsize; } catch { return Infinity; }
}

// ---------------- instalar / actualizar ----------------
async function install() {
  if (job) return;
  const g = info.game, dir = S.installDir, parent = path.dirname(dir);
  job = { phase: 'download', abort: false };
  const part = path.join(parent, `AmongTerror-${g.version}.zip.part`), stage = dir + '.nuevo';
  try {
    fs.mkdirSync(parent, { recursive: true });
    const need = (g.size || 0) * 2.3; // zip + juego descomprimido
    if (await freeBytes(parent) < need) throw new Error(`No hay espacio suficiente en el disco (se necesitan ${(need / 1e9).toFixed(1)} GB).`);
    // descarga (si se cortó antes, sigue donde iba)
    let have = fs.existsSync(part) ? fs.statSync(part).size : 0;
    if (g.size && have > g.size) { fs.unlinkSync(part); have = 0; }
    if (!g.size || have < g.size) {
      const r = await get(g.url, { headers: have ? { Range: `bytes=${have}-` } : {}, timeout: 30000 });
      if (r.statusCode === 416) { r.resume(); } // ya estaba completo
      else {
        if (r.statusCode !== 200 && r.statusCode !== 206) { r.resume(); throw new Error('No se pudo descargar (error ' + r.statusCode + ').'); }
        if (r.statusCode === 200) have = 0;
        const total = g.size || (have + +(r.headers['content-length'] || 0));
        const out = fs.createWriteStream(part, { flags: have ? 'a' : 'w' });
        let got = have, t0 = Date.now(), last = 0, win5 = [[Date.now(), got]];
        await new Promise((ok, bad) => {
          r.on('data', d => {
            if (job.abort) { r.destroy(); out.close(); return bad(new Error('cancelado')); }
            got += d.length; const t = Date.now();
            if (t - last > 250) { last = t; win5.push([t, got]); while (win5.length > 2 && t - win5[0][0] > 5000) win5.shift(); const sp = (got - win5[0][1]) / Math.max(.25, (t - win5[0][0]) / 1000); send('progress', { phase: 'download', got, total, speed: sp, eta: sp > 0 ? (total - got) / sp : 0 }); }
          });
          r.on('error', bad); out.on('error', bad); r.pipe(out); out.on('finish', ok);
        });
      }
    }
    // comprobar que el archivo llegó completo y sin daños
    job.phase = 'verify'; send('progress', { phase: 'verify' });
    if (g.sha256) {
      const h = crypto.createHash('sha256'); await new Promise((ok, bad) => fs.createReadStream(part).on('data', d => h.update(d)).on('end', ok).on('error', bad));
      if (h.digest('hex') !== g.sha256) { fs.unlinkSync(part); throw new Error('El archivo descargado llegó dañado. Vuelve a intentarlo.'); }
    }
    // descomprimir
    job.phase = 'extract'; send('progress', { phase: 'extract', got: 0, total: 1 });
    fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(stage, { recursive: true });
    let n = 0; await extract(part, { dir: stage, onEntry: (e, z) => { if (++n % 40 === 0) send('progress', { phase: 'extract', got: n, total: z.entryCount }); } });
    // si el zip trae una carpeta principal, se usa su contenido
    let src = stage; const top = fs.readdirSync(stage); if (top.length === 1 && fs.statSync(path.join(stage, top[0])).isDirectory()) src = path.join(stage, top[0]);
    if (!fs.existsSync(path.join(src, g.exe))) throw new Error('La descarga no contiene el juego.');
    fs.writeFileSync(path.join(src, '.among-launcher.json'), JSON.stringify({ version: g.version, exe: g.exe, at: Date.now() }));
    // cambiar la versión vieja por la nueva
    fs.rmSync(dir, { recursive: true, force: true });
    fs.renameSync(src, dir); fs.rmSync(stage, { recursive: true, force: true }); fs.rmSync(part, { force: true });
    job = null; send('done', { ok: true, msg: 'ok' }); send('state', state());
  } catch (e) {
    const cancel = e.message === 'cancelado'; job = null; fs.rmSync(stage, { recursive: true, force: true });
    send('done', { ok: false, cancel, msg: cancel ? '' : e.message }); send('state', state());
  }
}

function play() {
  const ins = installed(); if (!ins) return { ok: false, msg: 'El juego no está instalado.' };
  const exe = path.join(S.installDir, ins.exe);
  // Windows: que el juego use siempre la tarjeta gráfica potente (NVIDIA/AMD) y no la integrada
  try { require('child_process').execFileSync('reg', ['add', 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', '/v', exe, '/t', 'REG_SZ', '/d', 'GpuPreference=2;', '/f'], { stdio: 'ignore', windowsHide: true }); } catch { }
  const ch = spawn(exe, ['--from-launcher'], { cwd: S.installDir, detached: true, stdio: 'ignore' }); ch.unref();
  if (S.closeOnPlay) setTimeout(() => app.quit(), 1500); else win?.minimize();
  return { ok: true };
}
function uninstall() { if (job) return false; fs.rmSync(S.installDir, { recursive: true, force: true }); send('state', state()); return true; }

// ---------------- ventana ----------------
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 760, minWidth: 1024, minHeight: 640, frame: false, backgroundColor: '#0b0809', show: false, title: 'Among Launcher',
    icon: path.join(__dirname, 'ui', 'img', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('maximize', () => send('max', true)); win.on('unmaximize', () => send('max', false));
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => { createWindow(); refreshInfo().then(() => send('state', state())); setInterval(() => refreshInfo().then(() => send('state', state())), 10 * 60 * 1000); });
app.on('window-all-closed', () => app.quit());

ipcMain.handle('state', () => state());
ipcMain.handle('refresh', async () => { await refreshInfo(); return state(); });
ipcMain.handle('install', () => { install(); return true; });
ipcMain.handle('cancel', () => { if (job) job.abort = true; return true; });
ipcMain.handle('play', () => play());
ipcMain.handle('uninstall', async () => {
  const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Desinstalar', 'Cancelar'], defaultId: 1, cancelId: 1, title: 'Desinstalar Among Terror', message: '¿Seguro que quieres desinstalar Among Terror?', detail: 'Se borrarán los archivos del juego de tu PC. Tu perfil y tus ajustes del launcher se quedan.' });
  return r.response === 0 ? uninstall() : false;
});
ipcMain.handle('pickDir', async () => {
  if (job) return S.installDir;
  const r = await dialog.showOpenDialog(win, { title: 'Carpeta donde se instala el juego', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return S.installDir;
  const nd = path.join(r.filePaths[0], 'Among Terror');
  if (installed()) { try { fs.mkdirSync(path.dirname(nd), { recursive: true }); fs.renameSync(S.installDir, nd); } catch { await dialog.showMessageBox(win, { type: 'info', message: 'No se pudo mover el juego a esa carpeta. Desinstálalo primero y vuelve a instalarlo ahí.' }); return S.installDir; } }
  S.installDir = nd; saveSet(); send('state', state()); return nd;
});
ipcMain.handle('openDir', () => { if (fs.existsSync(S.installDir)) shell.openPath(S.installDir); });
ipcMain.handle('set', (e, k, v) => {
  if (!(k in DEF) || k === 'installDir') return S;
  S[k] = v; saveSet();
  if (k === 'autostart') app.setLoginItemSettings({ openAtLogin: !!v, args: ['--minimized'] });
  return S;
});
ipcMain.handle('open', (e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
ipcMain.on('win', (e, a) => { if (!win) return; if (a === 'min') win.minimize(); if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize(); if (a === 'close') win.close(); });
