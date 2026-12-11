// Among Terror — lanzador para PC (con servidor LAN y actualizaciones automáticas)
const { app, BrowserWindow, Menu, session } = require('electron');
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, 'public');
const UPDATE_URL = process.env.AT_UPDATE_URL || 'https://among-terror.onrender.com';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
app.commandLine.appendSwitch('ignore-gpu-blocklist');
// laptops con dos tarjetas (Intel/AMD + NVIDIA): usar SIEMPRE la tarjeta potente
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
if (process.platform === 'win32') try { require('child_process').execFile('reg', ['add', 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', '/v', process.execPath, '/t', 'REG_SZ', '/d', 'GpuPreference=2;', '/f'], { windowsHide: true }, () => { }); } catch { }
app.commandLine.appendSwitch('enable-gpu-rasterization');
let CACHE = null; // carpeta con los archivos actualizados (tiene prioridad sobre los del instalador)

// ---------------- Actualizaciones automáticas ----------------
const sha1 = b => crypto.createHash('sha1').update(b).digest('hex');
function get(url) {
  return new Promise((res, rej) => {
    const r = (url.startsWith('https') ? https : http).get(url, { timeout: 15000 }, s => { if (s.statusCode !== 200) { s.resume(); return rej(new Error('HTTP ' + s.statusCode)); } const c = []; s.on('data', d => c.push(d)); s.on('end', () => res(Buffer.concat(c))); });
    r.on('error', rej); r.on('timeout', () => r.destroy(new Error('timeout')));
  });
}
function prepareCache() {
  CACHE = path.join(app.getPath('userData'), 'game');
  const stamp = path.join(CACHE, '.version');
  // si el instalador es de otra versión, la caché vieja se borra (el instalador nuevo ya trae lo último)
  try { if (fs.readFileSync(stamp, 'utf8') !== app.getVersion()) throw 0; } catch { fs.rmSync(CACHE, { recursive: true, force: true }); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(stamp, app.getVersion()); }
}
async function update() {
  const man = JSON.parse(await get(UPDATE_URL + '/manifest.json'));
  const changed = [];
  for (const [rel, h] of Object.entries(man.files || {})) {
    if (rel.includes('..') || path.isAbsolute(rel)) continue;
    const c = path.join(CACHE, rel), b = path.join(ROOT, rel), local = fs.existsSync(c) ? c : fs.existsSync(b) ? b : null;
    if (local && sha1(fs.readFileSync(local)) === h) continue;
    changed.push(rel);
  }
  if (!changed.length) return 0;
  const tmp = [];
  for (const rel of changed) { // se descarga todo primero; si algo falla no se cambia nada
    const buf = await get(UPDATE_URL + '/' + rel.split('/').map(encodeURIComponent).join('/'));
    if (sha1(buf) !== man.files[rel]) throw new Error('archivo dañado: ' + rel);
    const dst = path.join(CACHE, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst + '.part', buf); tmp.push(dst);
  }
  tmp.forEach(d => fs.renameSync(d + '.part', d));
  return changed.length;
}

// ---------------- Servidor local de archivos ----------------
function startLocal() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') u = '/index.html';
      const c = CACHE && path.normalize(path.join(CACHE, u)), f = path.normalize(path.join(ROOT, u));
      if (!f.startsWith(ROOT) || (c && !c.startsWith(CACHE))) { rsp.writeHead(403); return rsp.end(); }
      const file = c && fs.existsSync(c) ? c : f;
      fs.readFile(file, (e, d) => { if (e) { rsp.writeHead(404); return rsp.end(); } rsp.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); rsp.end(d); });
    });
    srv.listen(0, '127.0.0.1', () => res(srv.address().port));
  });
}
function lanIP() { for (const l of Object.values(os.networkInterfaces())) for (const n of l || []) if (n.family === 'IPv4' && !n.internal) return n.address; return ''; }
const SPLASH = 'data:text/html;charset=utf-8,' + encodeURIComponent('<body style="margin:0;background:#000;color:#8a7b74;font:14px sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;letter-spacing:.3em">BUSCANDO ACTUALIZACIONES…</body>');

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  const PERMS = ['media', 'pointerLock', 'fullscreen', 'clipboard-sanitized-write'];
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(PERMS.includes(perm)));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => PERMS.includes(perm));
  const win = new BrowserWindow({ width: 1440, height: 860, minWidth: 1024, minHeight: 640, backgroundColor: '#000000', title: 'Among Terror', autoHideMenuBar: true, icon: path.join(__dirname, 'public', 'icon.png'), webPreferences: { backgroundThrottling: false } });
  win.maximize(); win.loadURL(SPLASH);
  let lan = '';
  try { process.env.PORT = '3000'; await import(require('url').pathToFileURL(path.join(__dirname, 'server.mjs')).href); lan = lanIP(); } catch (e) { console.log('Servidor local no disponible:', e.message); }
  let updated = 0;
  // la versión de Microsoft Store se actualiza por la Store (no se descargan archivos por fuera)
  if (!process.windowsStore) try { prepareCache(); updated = await Promise.race([update(), new Promise(r => setTimeout(() => r(-1), 9000))]); } catch (e) { console.log('Sin actualización:', e.message); }
  const port = await startLocal();
  win.loadURL(`http://127.0.0.1:${port}/index.html?app=1&lan=${lan}${updated > 0 ? '&updated=' + updated : ''}`);
  win.webContents.on('before-input-event', (e, i) => { if (i.key === 'F11' && i.type === 'keyDown') win.setFullScreen(!win.isFullScreen()); });
});
app.on('window-all-closed', () => app.quit());
