// AMONG TERROR — soporte de la página: chat con IA, reportes de jugadores y panel del dueño.
// Todo sale de las variables de entorno de Render (Environment). Sin ellas, la página sigue funcionando
// y solo se apagan las partes que las necesitan.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { SABER } from './support-saber.mjs';

const e = (k, d = '') => (process.env[k] ?? d).trim();
const CFG = {
  base: e('BASE_URL', 'https://among-terror.onrender.com').replace(/\/$/, ''),
  secreto: e('SESSION_SECRET') || crypto.randomBytes(32).toString('hex'),
  mongo: e('MONGODB_URI').replace('<db_username>', encodeURIComponent(e('MONGODB_USER'))),
  mongoDb: e('MONGODB_DB') || 'amongterror',
  gemini: [e('GEMINI_API_KEY_PAGO'), e('GEMINI_API_KEY')].filter(Boolean),
  geminiModelo: e('GEMINI_MODEL'),
  discord: { id: e('DISCORD_CLIENT_ID'), secreto: e('DISCORD_CLIENT_SECRET'), token: e('DISCORD_TOKEN'), dueno: e('DISCORD_OWNER_ID') },
  google: { id: e('GOOGLE_CLIENT_ID'), secreto: e('GOOGLE_CLIENT_SECRET') },
  duenoCorreo: e('OWNER_EMAIL').toLowerCase(),
};

// ---------------- base de datos (MongoDB o, para probar, un archivo) ----------------
let DB = null;
async function db() {
  if (DB) return DB;
  if (CFG.mongo) {
    try {
      const { MongoClient } = await import('mongodb');
      const cli = new MongoClient(CFG.mongo, { serverSelectionTimeoutMS: 8000 }); await cli.connect();
      const col = cli.db(CFG.mongoDb).collection('reportes');
      await col.createIndex({ usuario: 1, creado: -1 }).catch(() => {});
      DB = {
        async insert(d) { await col.insertOne({ ...d }); return d; },
        async list(f = {}) { return col.find(f, { projection: { _id: 0, captura: 0 } }).sort({ creado: -1 }).limit(300).toArray(); },
        async get(id) { return col.findOne({ id }, { projection: { _id: 0 } }); },
        async update(id, p) { await col.updateOne({ id }, { $set: p }); return this.get(id); },
      };
      console.log('[soporte] Base de datos: MongoDB');
      return DB;
    } catch (err) { console.warn('[soporte] No pude conectar a MongoDB:', err.message); }
  }
  const ruta = path.join(process.cwd(), 'data', 'reportes.json'); fs.mkdirSync(path.dirname(ruta), { recursive: true });
  let lista = []; try { lista = JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch {}
  const guardar = () => fs.writeFile(ruta, JSON.stringify(lista), () => {});
  const sin = ({ captura, ...r }) => ({ ...r, tieneCaptura: !!captura });
  DB = {
    async insert(d) { lista.unshift(d); guardar(); return d; },
    async list(f = {}) { return lista.filter((r) => Object.entries(f).every(([k, v]) => r[k] === v)).map(sin); },
    async get(id) { return lista.find((r) => r.id === id) || null; },
    async update(id, p) { const r = lista.find((x) => x.id === id); if (r) Object.assign(r, p); guardar(); return r; },
  };
  console.log('[soporte] Base de datos: archivo local (solo para pruebas)');
  return DB;
}

// ---------------- sesión (cookie firmada) ----------------
const b64 = (s) => Buffer.from(s).toString('base64url');
const firma = (s) => crypto.createHmac('sha256', CFG.secreto).update(s).digest('base64url');
function crearSesion(u) { const datos = b64(JSON.stringify({ ...u, exp: Date.now() + 30 * 864e5 })); return `${datos}.${firma(datos)}`; }
function leerSesion(req) {
  const c = Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
  const v = c.ats; if (!v) return null; const [d, f] = v.split('.');
  if (!d || !f || f.length !== firma(d).length || !crypto.timingSafeEqual(Buffer.from(f), Buffer.from(firma(d)))) return null;
  try { const u = JSON.parse(Buffer.from(d, 'base64url').toString()); return u.exp > Date.now() ? u : null; } catch { return null; }
}
const esDueno = (u) => !!u && ((u.via === 'discord' && !!CFG.discord.dueno && u.uid === CFG.discord.dueno) || (u.via === 'google' && !!CFG.duenoCorreo && u.correo === CFG.duenoCorreo));
const cookie = (v, max) => `ats=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${max}`;

// ---------------- utilidades HTTP ----------------
const json = (res, code, d, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h }); res.end(JSON.stringify(d)); };
const ir = (res, url, h = {}) => { res.writeHead(302, { Location: url, ...h }); res.end(); };
function cuerpo(req, max = 3e6) {
  return new Promise((ok, mal) => { let n = 0; const p = []; req.on('data', (c) => { n += c.length; if (n > max) { mal(new Error('muy grande')); req.destroy(); } else p.push(c); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(p).toString() || '{}')); } catch { mal(new Error('json')); } }); req.on('error', mal); });
}
const limpiar = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
// límite de peticiones por IP (para que nadie abuse del chat o de los reportes)
const cubos = new Map();
function limite(req, clave, max, ventanaMs) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); const k = `${clave}:${ip}`, ahora = Date.now();
  const c = cubos.get(k) || []; const vivos = c.filter((t) => ahora - t < ventanaMs); if (vivos.length >= max) return false; vivos.push(ahora); cubos.set(k, vivos);
  if (cubos.size > 5000) for (const [kk, v] of cubos) if (!v.some((t) => ahora - t < 3600e3)) cubos.delete(kk);
  return true;
}

// ---------------- IA (Gemini) ----------------
const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELOS = ['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.0-flash'];
async function preguntarIA(historial) {
  if (!CFG.gemini.length) throw new Error('sin clave');
  const contents = historial.slice(-14).map((m) => ({ role: m.r === 'yo' ? 'user' : 'model', parts: [{ text: limpiar(m.t, 1200) }] })).filter((m) => m.parts[0].text);
  if (!contents.length || contents[contents.length - 1].role !== 'user') throw new Error('vacío');
  let ultimo;
  for (const clave of CFG.gemini) for (const modelo of [...new Set([CFG.geminiModelo, ...MODELOS].filter(Boolean))]) {
    try {
      const r = await fetch(`${API}/${modelo}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave }, signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ systemInstruction: { parts: [{ text: SABER }] }, contents, generationConfig: { temperature: 0.5, maxOutputTokens: 700 } }) });
      if (!r.ok) { ultimo = new Error(`${modelo}: ${r.status}`); continue; }
      const d = await r.json(); const t = d.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim();
      if (t) return t;
    } catch (err) { ultimo = err; }
  }
  throw ultimo || new Error('sin respuesta');
}

// ---------------- avisos al dueño por Discord ----------------
async function avisarDueno(rep) {
  const { token, dueno } = CFG.discord; if (!token || !dueno) return;
  try {
    const H = { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' };
    const dm = await (await fetch('https://discord.com/api/v10/users/@me/channels', { method: 'POST', headers: H, body: JSON.stringify({ recipient_id: dueno }) })).json();
    if (!dm.id) return;
    const tipo = { error: '🐞 Error del juego', jugador: '🚩 Reporte de jugador', otro: '💬 Otro' }[rep.tipo] || rep.tipo;
    await fetch(`https://discord.com/api/v10/channels/${dm.id}/messages`, { method: 'POST', headers: H, body: JSON.stringify({ embeds: [{ title: `Nuevo reporte · Among Terror`, color: 0xc4182c,
      description: `**${tipo}**\n${rep.texto.slice(0, 600)}`, fields: [{ name: 'Jugador', value: `${rep.nombreJuego || '—'} (${rep.usuarioNombre})`, inline: true }],
      url: `${CFG.base}/soporte#reportes`, timestamp: rep.creado }] }) });
  } catch (err) { console.warn('[soporte] No pude avisar por Discord:', err.message); }
}

// ---------------- inicio de sesión (Discord y Google) ----------------
const estados = new Map();
function nuevoEstado(volver) { const s = crypto.randomBytes(16).toString('hex'); estados.set(s, { volver, t: Date.now() }); for (const [k, v] of estados) if (Date.now() - v.t > 600e3) estados.delete(k); return s; }
const volverA = (v) => (typeof v === 'string' && /^\/[a-z0-9/#?=&-]*$/i.test(v) ? v : '/soporte');

async function loginDiscord(code) {
  const tok = await (await fetch('https://discord.com/api/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CFG.discord.id, client_secret: CFG.discord.secreto, grant_type: 'authorization_code', code, redirect_uri: `${CFG.base}/auth/discord/callback` }) })).json();
  if (!tok.access_token) throw new Error('Discord no aceptó el código');
  const u = await (await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${tok.access_token}` } })).json();
  return { via: 'discord', uid: u.id, nombre: u.global_name || u.username, avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : '', correo: (u.email || '').toLowerCase() };
}
async function loginGoogle(code) {
  const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CFG.google.id, client_secret: CFG.google.secreto, grant_type: 'authorization_code', code, redirect_uri: `${CFG.base}/auth/google/callback` }) })).json();
  if (!tok.access_token) throw new Error('Google no aceptó el código');
  const u = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tok.access_token}` } })).json();
  return { via: 'google', uid: u.sub, nombre: u.name || (u.email || '').split('@')[0], avatar: u.picture || '', correo: (u.email || '').toLowerCase() };
}

// ---------------- rutas ----------------
const TIPOS = ['error', 'jugador', 'otro'], ESTADOS = ['abierto', 'proceso', 'resuelto'];
const publico = (r) => ({ id: r.id, tipo: r.tipo, titulo: r.titulo, texto: r.texto, estado: r.estado, respuesta: r.respuesta || '', respondido: r.respondido || null, creado: r.creado });

export async function soporte(req, res, u) {
  try {
    if (u === '/auth/discord' || u === '/auth/google') {
      const q = new URL(req.url, 'http://x').searchParams; const st = nuevoEstado(volverA(q.get('volver')));
      if (u === '/auth/discord') { if (!CFG.discord.id) return json(res, 503, { error: 'El inicio con Discord todavía no está configurado.' });
        return ir(res, `https://discord.com/oauth2/authorize?${new URLSearchParams({ client_id: CFG.discord.id, response_type: 'code', scope: 'identify email', redirect_uri: `${CFG.base}/auth/discord/callback`, state: st, prompt: 'none' })}`); }
      if (!CFG.google.id) return json(res, 503, { error: 'El inicio con Google todavía no está configurado.' });
      return ir(res, `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: CFG.google.id, response_type: 'code', scope: 'openid email profile', redirect_uri: `${CFG.base}/auth/google/callback`, state: st, prompt: 'select_account' })}`);
    }
    if (u === '/auth/discord/callback' || u === '/auth/google/callback') {
      const q = new URL(req.url, 'http://x').searchParams; const st = estados.get(q.get('state') || ''); estados.delete(q.get('state') || '');
      if (!st || !q.get('code')) return ir(res, '/soporte?login=cancelado');
      const usuario = u.includes('discord') ? await loginDiscord(q.get('code')) : await loginGoogle(q.get('code'));
      return ir(res, st.volver, { 'Set-Cookie': cookie(crearSesion(usuario), 30 * 86400) });
    }
    if (u === '/auth/salir') return ir(res, '/soporte', { 'Set-Cookie': cookie('', 0) });

    const yo = leerSesion(req), dueno = esDueno(yo);
    if (u === '/api/yo') return json(res, 200, { usuario: yo ? { nombre: yo.nombre, avatar: yo.avatar, via: yo.via } : null, dueno, ia: CFG.gemini.length > 0, logins: { discord: !!CFG.discord.id, google: !!CFG.google.id } });

    if (u === '/api/chat' && req.method === 'POST') {
      if (!limite(req, 'chat', 20, 60e3) || !limite(req, 'chatdia', 200, 864e5)) return json(res, 429, { error: 'Vas muy rápido. Espera un momento y vuelve a preguntar.' });
      const b = await cuerpo(req, 60e3);
      try {
        let t = await preguntarIA(Array.isArray(b.mensajes) ? b.mensajes : []);
        const reporte = /\[\[REPORTE(?::(error|jugador|otro))?\]\]/i.exec(t); t = t.replace(/\[\[REPORTE[^\]]*\]\]/gi, '').trim();
        return json(res, 200, { texto: t, reporte: reporte ? (reporte[1] || 'error').toLowerCase() : null });
      } catch (err) { console.warn('[soporte] IA:', err.message); return json(res, 503, { error: 'El asistente no está disponible ahora mismo. Puedes enviar un reporte y te respondemos en persona.' }); }
    }

    if (u === '/api/reportes') {
      if (!yo) return json(res, 401, { error: 'Inicia sesión para enviar y ver tus reportes.' });
      const D = await db(), clave = `${yo.via}:${yo.uid}`;
      if (req.method === 'GET') return json(res, 200, { reportes: (await D.list({ usuario: clave })).map(publico) });
      if (req.method === 'POST') {
        if (!limite(req, 'rep', 5, 3600e3)) return json(res, 429, { error: 'Ya enviaste varios reportes seguidos. Espera un rato antes de enviar otro.' });
        const b = await cuerpo(req);
        const tipo = TIPOS.includes(b.tipo) ? b.tipo : 'otro', texto = limpiar(b.texto, 2000);
        if (texto.length < 10) return json(res, 400, { error: 'Cuéntanos un poco más de lo que pasó (mínimo 10 letras).' });
        let captura = '';
        if (typeof b.captura === 'string' && b.captura) { if (!/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(b.captura) || b.captura.length > 2.2e6) return json(res, 400, { error: 'La captura no es válida o es muy pesada.' }); captura = b.captura; }
        const rep = { id: crypto.randomBytes(8).toString('base64url'), usuario: clave, usuarioNombre: yo.nombre, usuarioAvatar: yo.avatar, via: yo.via, correo: yo.correo || '',
          tipo, titulo: limpiar(b.titulo, 90) || (texto.length > 64 ? texto.slice(0, 64).replace(/\s+\S*$/, '') + '…' : texto), texto, nombreJuego: limpiar(b.nombreJuego, 24), jugadorReportado: limpiar(b.jugadorReportado, 24),
          mapa: limpiar(b.mapa, 20), version: limpiar(b.version, 20), sistema: limpiar(req.headers['user-agent'], 160), captura,
          estado: 'abierto', respuesta: '', creado: new Date().toISOString() };
        await D.insert(rep); avisarDueno(rep);
        return json(res, 200, { ok: true, reporte: publico(rep) });
      }
    }

    if (u.startsWith('/api/admin/')) {
      if (!dueno) return json(res, 403, { error: 'Solo el dueño puede ver esto.' });
      const D = await db();
      if (u === '/api/admin/reportes' && req.method === 'GET') return json(res, 200, { reportes: await D.list() });
      const m = u.match(/^\/api\/admin\/reportes\/([\w-]{6,20})$/);
      if (m && req.method === 'GET') { const r = await D.get(m[1]); return r ? json(res, 200, { reporte: r }) : json(res, 404, { error: 'No existe' }); }
      if (m && req.method === 'POST') {
        const b = await cuerpo(req, 20e3), p = {};
        if (ESTADOS.includes(b.estado)) p.estado = b.estado;
        if (typeof b.respuesta === 'string') { p.respuesta = limpiar(b.respuesta, 2000); p.respondido = new Date().toISOString(); if (!p.estado) p.estado = 'resuelto'; }
        const r = await D.update(m[1], p); return r ? json(res, 200, { ok: true }) : json(res, 404, { error: 'No existe' });
      }
    }
    return false;
  } catch (err) {
    console.warn('[soporte]', err.message);
    if (!res.headersSent) json(res, err.message === 'muy grande' ? 413 : 500, { error: err.message === 'muy grande' ? 'El archivo es muy pesado.' : 'Algo salió mal. Intenta de nuevo.' });
    return true;
  }
}
