// AMONG TERROR — servidor online (sirve el juego, las partidas y las actualizaciones)
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { GameRoom, COLORS, sanitizeCos } from './public/js/logic.js';
import { MAPS } from './public/js/map.js';
import { soporte } from './support.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const WEB = path.join(DIR, 'website'); // página oficial
const PORT = +(process.env.PORT || 3000);
const VERSION = '0.1';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon', '.zip': 'application/zip', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.exe': 'application/octet-stream' };

// Manifiesto para las actualizaciones automáticas del juego de PC
function manifest() {
  const files = {};
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else files[path.relative(PUBLIC, p).split(path.sep).join('/')] = crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex'); } };
  walk(PUBLIC); return { version: VERSION, files };
}
let MANIFEST = manifest();

const server = http.createServer((req, res) => {
  let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (u === '/health') { res.writeHead(200); return res.end('ok'); }
  // soporte: inicio de sesión, chat con IA y reportes
  if (u.startsWith('/api/') || u.startsWith('/auth/')) { soporte(req, res, u).then((h) => { if (h === false && !res.headersSent) { res.writeHead(404); res.end(); } }); return; }
  if (u === '/soporte' || u === '/soporte/') u = '/soporte.html';
  // información para Among Launcher (versión del juego, descarga y noticias)
  if (u === '/launcher.json') return fs.readFile(path.join(DIR, 'launcher.json'), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' }); res.end(d); });
  // paquete MSIX para subirlo a Partner Center desde el navegador (lo trae de la release de GitHub)
  { const m = u.match(/^\/store-pkg\/(store-[\d.]+)\/(AmongTerror-[\d.]+\.msix)$/);
    if (m) { fetch(`https://github.com/Orlandyyyy/among-terror/releases/download/${m[1]}/${m[2]}`).then(async (r) => {
      if (!r.ok) { res.writeHead(r.status, { 'Access-Control-Allow-Origin': '*' }); return res.end(); }
      const h = { 'Content-Type': 'application/octet-stream', 'Access-Control-Allow-Origin': '*' }; if (r.headers.get('content-length')) h['Content-Length'] = r.headers.get('content-length'); res.writeHead(200, h);
      for await (const ch of r.body) res.write(ch); res.end(); }).catch(() => { try { res.writeHead(502); res.end(); } catch {} }); return; } }
  // página oficial en "/" · el juego en el navegador en "/jugar"
  if (u === '/privacidad' || u === '/privacy') u = '/privacidad.html';
  if (u === '/' || u === '/index.html' || u === '/privacidad.html' || u === '/soporte.html' || u.startsWith('/web/')) {
    const f = path.normalize(path.join(WEB, u === '/' || u === '/index.html' ? 'index.html' : u));
    if (!f.startsWith(WEB)) { res.writeHead(403); return res.end(); }
    return fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('No encontrado'); } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': u.startsWith('/web/') && !/\.(css|js|html)$/.test(f) ? 'public, max-age=86400' : 'no-cache', ...(u.startsWith('/web/store/') ? { 'Access-Control-Allow-Origin': '*' } : {}) }); res.end(d); });
  }
  if (u === '/jugar/') { res.writeHead(301, { Location: '/jugar' }); return res.end(); }
  if (u === '/jugar') u = '/index.html';
  if (u === '/manifest.json') { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return res.end(JSON.stringify(MANIFEST)); }
  if (u === '/stats.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ rooms: rooms.size, players: [...rooms.values()].reduce((a, r) => a + r.players.size, 0) })); }
  const f = path.normalize(path.join(PUBLIC, u));
  if (!f.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('No encontrado'); } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(d); });
});

const rooms = new Map(); let nextId = 1;
const newCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 5 }, () => L[Math.random() * L.length | 0]).join(''); } while (rooms.has(c)); return c; };
const roomList = () => [...rooms.values()].filter(r => r.settings.public && r.state === 'lobby' && r.players.size < (r.settings.maxPlayers || 20)).map(r => ({ code: r.code, host: r.players.get(r.host)?.name || '?', players: r.players.size, max: r.settings.maxPlayers || 20, impostors: r.settings.impostors })).slice(0, 50);

const wss = new WebSocketServer({ server, maxPayload: 64 * 1024 });
wss.on('connection', (ws, req) => {
  const p = { id: nextId++, name: 'Jugador', color: COLORS[0], mask: 0, cos: {}, level: 1, room: null };
  p.send = m => ws.readyState === 1 && ws.send(JSON.stringify(m));
  p.kick = why => { p.send({ t: 'error', msg: 'Expulsado: ' + why }); ws.close(); };
  p.send({ t: 'welcome', id: p.id, version: VERSION });
  const leave = () => { if (!p.room) return; const r = p.room; p.room = null; r.remove(p.id); if (!r.humans) { r.clearTimers(); rooms.delete(r.code); } };
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'hello') { p.name = String(m.name || 'Jugador').replace(/[<>]/g, '').slice(0, 14) || 'Jugador'; if (COLORS.includes(m.color)) p.color = m.color; p.mask = (m.mask | 0) % 6; p.cos = sanitizeCos(m.cos); p.level = Math.max(1, Math.min(99, m.level | 0)); if (typeof m.cid === 'string') p.cid = m.cid.slice(0, 40); return; }
    if (m.t === 'list') return p.send({ t: 'list', rooms: roomList() });
    if (m.t === 'create') { leave(); const r = new GameRoom(newCode()); r.settings.public = !!m.public; if (MAPS[m.map]) r.settings.map = m.map; rooms.set(r.code, r); p.room = r; const e = r.add(p); if (e) p.send({ t: 'error', msg: e }); return; }
    if (m.t === 'join') {
      const r = rooms.get(String(m.code || '').toUpperCase().trim());
      if (!r) return p.send({ t: 'error', msg: 'No existe una sala con ese código.' });
      if (p.room === r) return;
      const e = r.add(p); if (e) return p.send({ t: 'error', msg: e });
      if (p.room) { const old = p.room; old.remove(p.id); } p.room = r; return;
    }
    if (m.t === 'rejoin') { // volver a la partida después de perder la conexión
      const r = rooms.get(String(m.code || '').toUpperCase()); if (!r) return p.send({ t: 'rejoinFail' });
      const old = r.rejoin(m.token, p.send); if (!old) return p.send({ t: 'rejoinFail' });
      old.kick = p.kick; p.id = old.id; p.room = r; p.isRejoin = old; return;
    }
    if (m.t === 'leave') return leave();
    if (m.t === 'ping') return p.send({ t: 'pong', at: m.at });
    p.room?.handle(p.id, m);
  });
  ws.on('close', () => { const r = p.room; if (!r) return; r.disconnect(p.id); if (!r.humans && !r.players.size) { r.clearTimers(); rooms.delete(r.code); } else if (!r.humans) setTimeout(() => { if (!r.humans) { r.clearTimers(); rooms.delete(r.code); } }, 65000); });
});
setInterval(() => rooms.forEach(r => r.tick()), 50);
server.listen(PORT, () => console.log(`Among Terror v${VERSION} en http://localhost:${PORT}`));
