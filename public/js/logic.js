// =====================================================================
// AMONG TERROR — lógica de partida (la usan el servidor online y el modo práctica)
// =====================================================================
import { MAPS, MAP_LIST, seat, buildWalls, doorRooms, LOBBY, pairTask } from './map.js';

export const COLORS = ['#b3121f', '#2f6fd6', '#2e9e55', '#e0b81c', '#8e44ad', '#e67e22', '#e8e4dc', '#1c1a22', '#e84393', '#16b5a0', '#6e3b1e', '#7fb8ff', '#9be22d', '#ff8fa3', '#5b2a86', '#c9a227', '#3d5a80', '#ff5e1a', '#8d99ae', '#00e5ff'];
export const MAX_PLAYERS = 20;
export const DEFAULTS = { map: 'mansion', maxPlayers: 10, impostors: 1, killCd: 25, speed: 1, tasks: 6, discussion: 15, voting: 60, emergencies: 1, sheriff: true, doctor: true, detective: true, engineer: true, heartbeat: true, confirm: true, public: false, voice: true, voiceProx: true, battery: true };
const BATT_RESPAWN = 45000, BATT_MAX = 2;
// asesinos recomendados según cuántos juegan (3-5: 1 · 6-10: 2 · 11-15: 3 · 16-20: 4)
export const autoImpostors = n => n <= 5 ? 1 : n <= 10 ? 2 : n <= 15 ? 3 : 4;
const MAPVOTE_TIME = 15000;
export const KILL_STYLES = ['apuñalar', 'estrangular', 'cuello', 'arrastrar'];
const KILL_RANGE = 2.6, SAB_CD = 35000, EJECT_TIME = 7000, OFFLINE_KEEP = 60000;
const SAB = { apagon: 40000, fuego: 45000, niebla: 30000, puertas: 12000 };
const CAM_BREAK = 90000, CAM_CD = 60000, DISGUISE = 15000, DISGUISE_CD = 40000, LANTERN_OFF = 12000, LANTERN_CD = 45000, TRAIL_KEEP = 14000;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clean = (s, n) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const token = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
// ¿El segmento a→b cruza alguna pared?
function crosses(ax, az, bx, bz, segs) {
  const dx = bx - ax, dz = bz - az;
  for (const [x0, z0, x1, z1] of segs) { const sx = x1 - x0, sz = z1 - z0, den = dx * sz - dz * sx; if (Math.abs(den) < 1e-9) continue; const t = ((x0 - ax) * sz - (z0 - az) * sx) / den, u = ((x0 - ax) * dz - (z0 - az) * dx) / den; if (t > 0 && t < 1 && u > 0 && u < 1) return true; }
  return false;
}
const wallSegsCache = {};
function wallSegs(map) { return wallSegsCache[map.id] ||= buildWalls(map).map(w => w.axis === 'x' ? [w.at, w.from, w.at, w.to] : [w.from, w.at, w.to, w.at]); }
const doorSeg = d => d[0] === 'x' ? [d[1], d[2], d[1], d[3]] : [d[2], d[1], d[3], d[1]];

export class GameRoom {
  constructor(code, now = () => Date.now()) {
    this.code = code; this.now = now;
    this.players = new Map(); this.host = null; this.state = 'lobby';
    this.settings = { ...DEFAULTS }; this.bodies = []; this.meeting = null; this.sabotage = null; this.timers = []; this.lockedDoors = new Set();
    this.banned = new Set(); this.closets = []; this.camsBroken = 0; this.lastCamSab = 0; this.watchers = new Set();
  }
  get map() { return MAPS[this.settings.map] || MAPS.mansion; }
  send(p, m) { if (p.offline) return; try { p.send(m); } catch { } }
  bcast(m, f) { this.players.forEach(p => { if (!f || f(p)) this.send(p, m); }); }
  pub(p) { return { id: p.id, name: p.name, color: p.color, mask: p.mask, dead: !!p.dead, bot: !!p.bot, cos: p.cos || {}, level: p.level || 1, offline: !!p.offline }; }
  later(ms, fn) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }
  clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; }
  info() { this.bcast({ t: 'room', code: this.code, host: this.host, state: this.state, settings: this.settings, players: [...this.players.values()].map(p => this.pub(p)) }); }
  freeColor(want, self) { const used = new Set([...this.players.values()].filter(p => p !== self).map(p => p.color)); return COLORS.includes(want) && !used.has(want) ? want : COLORS.find(c => !used.has(c)); }
  lobbySpot(p) { p.x = LOBBY.spawn.x + (Math.random() - .5) * 6; p.z = LOBBY.spawn.z + (Math.random() - .5) * 3; p.ry = Math.PI; this.placed(p); }
  get humans() { return [...this.players.values()].filter(p => !p.bot && !p.offline).length; }

  // ---------- jugadores ----------
  add(p) {
    if (p.cid && this.banned.has(p.cid)) return 'El anfitrión te expulsó de esta sala.';
    if (this.state !== 'lobby') return 'Esa partida ya empezó.';
    const cap = Math.min(MAX_PLAYERS, this.settings.maxPlayers || MAX_PLAYERS);
    if (this.players.size >= cap) return `La sala está llena (${cap}).`;
    p.color = this.freeColor(p.color, p); p.dead = false; p.role = null; p.token = token(); p.offline = false; this.lobbySpot(p);
    this.players.set(p.id, p); if (this.host == null) this.host = p.id;
    this.send(p, { t: 'joined', code: this.code, token: p.token });
    this.info(); return null;
  }
  remove(id) {
    const p = this.players.get(id); if (!p) return;
    this.players.delete(id);
    if (this.host === id) this.host = [...this.players.values()].find(q => !q.bot && !q.offline)?.id ?? null;
    this.bcast({ t: 'left', id, name: p.name });
    if (this.state === 'meeting' && this.meeting) { delete this.meeting.votes[id]; this.checkVotes(); }
    if (this.state === 'mapvote') { delete this.mapVote?.votes[id]; if (this.players.size < 3) { this.clearTimers(); this.state = 'lobby'; this.mapVote = null; this.bcast({ t: 'mapvoteCancel' }); } else this.checkMapVotes(); }
    if (this.state === 'playing' || this.state === 'meeting') this.checkWin();
    this.info();
  }
  // El jugador perdió la conexión: en partida se le guarda el sitio 60 s
  disconnect(id) {
    const p = this.players.get(id); if (!p) return;
    if (this.state === 'lobby' || this.state === 'over' || this.state === 'mapvote') return this.remove(id);
    p.offline = true; this.bcast({ t: 'offline', id, name: p.name }); this.info();
    p.offTimer = setTimeout(() => { if (p.offline) this.remove(id); }, OFFLINE_KEEP);
  }
  rejoin(tok, send) {
    const p = [...this.players.values()].find(q => q.token === tok); if (!p) return null;
    clearTimeout(p.offTimer); p.offline = false; p.send = send; p.jump = true; p.placedAt = null; // al volver acepta su posición
    this.send(p, this.snapshot(p)); this.bcast({ t: 'online', id: p.id, name: p.name }); this.info(); return p;
  }
  snapshot(p) {
    const imps = [...this.players.values()].filter(q => q.role === 'impostor').map(q => q.id);
    const s = { t: 'resync', id: p.id, code: this.code, token: p.token, state: this.state, host: this.host, settings: this.settings, role: p.role, tasks: p.tasks || [], done: [...(p.done || [])], mates: p.role === 'impostor' ? imps : [], nImp: imps.length,
      players: [...this.players.values()].map(q => ({ ...this.pub(q), x: q.x, z: q.z, ry: q.ry })), bodies: this.bodies.map(b => ({ ...b, investigated: undefined })), progress: this.totals(), me: { x: p.x, z: p.z, ry: p.ry, dead: !!p.dead, protect: p.protect, revived: p.revived, bullets: p.bullets, inv: p.inv || 0 }, batts: this.battList(),
      closets: this.closets.map(c => ({ open: c.open, body: c.body })), camsBroken: Math.max(0, this.camsBroken - this.now()), disguises: [...this.players.values()].filter(q => q.disguise && q.disguise.until > this.now()).map(q => ({ id: q.id, as: q.disguise.as, left: q.disguise.until - this.now() })) };
    if (this.sabotage) s.sabotage = this.sabInfo();
    if (this.state === 'meeting' && this.meeting) { const M = this.meeting; s.meeting = { ...M.msg, discuss: Math.max(0, M.voteFrom - this.now()), vote: Math.max(0, M.endAt - Math.max(this.now(), M.voteFrom)), voted: Object.keys(M.votes).map(Number), myVote: M.votes[p.id] }; }
    return s;
  }

  // ---------- votación de mapa (al darle EMPEZAR) ----------
  beginMapVote() {
    this.state = 'mapvote'; this.mapVote = { votes: {}, until: this.now() + MAPVOTE_TIME };
    this.bcast({ t: 'mapvote', maps: MAP_LIST.map(m => m.id), left: MAPVOTE_TIME });
    this.players.forEach(p => { if (p.bot) this.later(1000 + Math.random() * 6000, () => this.handle(p.id, { t: 'mapvote', map: MAP_LIST[Math.random() * MAP_LIST.length | 0].id })); });
    this.later(MAPVOTE_TIME, () => this.finishMapVote()); this.info();
  }
  mapCounts() { const c = {}; MAP_LIST.forEach(m => c[m.id] = 0); Object.values(this.mapVote?.votes || {}).forEach(v => c[v]++); return c; }
  checkMapVotes() { if (this.state === 'mapvote' && [...this.players.values()].every(q => this.mapVote.votes[q.id])) { this.clearTimers(); this.later(900, () => this.finishMapVote()); } }
  finishMapVote() {
    if (this.state !== 'mapvote' || !this.mapVote || this.mapVote.done) return; this.mapVote.done = true;
    const c = this.mapCounts(), max = Math.max(...Object.values(c)), top = Object.keys(c).filter(k => c[k] === max);
    const win = top[Math.random() * top.length | 0]; this.settings.map = win;
    this.bcast({ t: 'mapchosen', map: win, counts: c, tie: top.length > 1 });
    this.later(2600, () => { if (this.state === 'mapvote') { this.mapVote = null; this.start(); } });
  }
  // ---------- partida ----------
  start() {
    const ps = shuffle([...this.players.values()]), S = this.settings, map = this.map;
    const nImp = Math.max(1, Math.min(S.impostors, Math.floor((ps.length - 1) / 2) || 1, 4));
    const forced = ps.find(p => p.wantRole === 'impostor'); if (forced) { ps.splice(ps.indexOf(forced), 1); ps.unshift(forced); }
    const forcedCrew = ps.find(p => p.wantRole && p.wantRole !== 'impostor'); if (forcedCrew && ps.indexOf(forcedCrew) < nImp) { ps.splice(ps.indexOf(forcedCrew), 1); ps.push(forcedCrew); }
    const ids = Object.keys(map.TASKS);
    ps.forEach((p, i) => { p.role = i < nImp ? 'impostor' : 'crew'; p.dead = false; p.lastKill = this.now(); p.emerg = 0; p.tasks = shuffle([...ids]).slice(0, S.tasks); p.done = new Set(); p.protect = null; p.revived = false; p.lastTask = 0; p.lastHaunt = 0; p.investigated = new Set(); p.strikes = 0; p.bullets = 1; p.disguise = null; p.lastDisguise = 0; p.lastLantern = 0; p.dragging = null; p.deathAt = 0; p.trail = []; p.trailT = 0; p.watching = false; p.interUsed = false; p.alarms = []; });
    this.roundNear = new Set();
    // roles especiales entre los tripulantes
    const crew = ps.slice(nImp), extra = [];
    if (S.sheriff && ps.length >= 5) extra.push('sheriff'); if (S.doctor && ps.length >= 4) extra.push('doctor'); if (S.detective && ps.length >= 4) extra.push('detective'); if (S.engineer && ps.length >= 4) extra.push('engineer');
    const wanted = crew.find(p => extra.includes(p.wantRole)); if (wanted) { wanted.role = wanted.wantRole; extra.splice(extra.indexOf(wanted.wantRole), 1); }
    for (const p of crew) { if (!extra.length) break; if (p.role !== 'crew' || p.wantRole === 'crew') continue; p.role = extra.shift(); }
    ps.forEach(p => p.inv = 0); this.spawnBatts(); this.gameId = (this.gameId || 0) + 1;
    this.state = 'playing'; this.bodies = []; this.sabotage = null; this.lockedDoors.clear(); this.resetExtras(); this.lastSab = this.now() - SAB_CD + 15000; this.lastMeeting = this.now();
    this.placeAtSeats();
    const imps = ps.filter(p => p.role === 'impostor').map(p => p.id);
    const list = [...this.players.values()].map(q => ({ ...this.pub(q), x: q.x, z: q.z, ry: q.ry }));
    this.players.forEach(p => this.send(p, { t: 'start', role: p.role, tasks: p.tasks, mates: p.role === 'impostor' ? imps : [], nImp, settings: S, players: list, batts: this.battList() }));
    this.info(); this.progress();
  }
  // ---------- pilas del farol ----------
  spawnBatts() {
    const spots = shuffle([...(this.map.BATT || [])]), n = this.settings.battery ? Math.min(spots.length, Math.ceil(this.players.size * .8) + 4) : 0;
    this.batts = spots.slice(0, n).map((s, i) => ({ id: i, x: s.x, z: s.z, taken: false })); this.battFree = spots.slice(n);
  }
  battList() { return (this.batts || []).filter(b => !b.taken).map(b => ({ id: b.id, x: b.x, z: b.z })); }
  placeAtSeats() { const ps = [...this.players.values()]; ps.forEach((p, i) => { const s = seat(i, ps.length, this.map); p.x = s.x; p.z = s.z; p.ry = s.ry; this.placed(p); }); }
  // el servidor colocó al jugador: hasta que su juego no confirme estar ahí, se ignoran los movimientos viejos que aún vienen de camino
  placed(p) { p.jump = true; p.placedAt = { x: p.x, z: p.z, t: this.now(), resend: this.now() }; }
  totals() { let done = 0, total = 0; this.players.forEach(p => { if (p.role && p.role !== 'impostor') { total += p.tasks.length; done += p.done.size; } }); return { done, total }; }
  progress() { this.bcast({ t: 'progress', ...this.totals() }); }
  checkWin(forced) {
    if (this.state !== 'playing' && this.state !== 'meeting') return false;
    const alive = [...this.players.values()].filter(p => !p.dead && p.role);
    const imps = alive.filter(p => p.role === 'impostor').length, crew = alive.length - imps;
    const { done, total } = this.totals();
    let winner = null, reason = '';
    if (forced) { winner = 'impostor'; reason = forced; }
    else if (imps === 0) { winner = 'crew'; reason = 'Todos los asesinos fueron descubiertos.'; }
    else if (imps >= crew) { winner = 'impostor'; reason = 'Los asesinos se adueñaron del lugar.'; }
    else if (total > 0 && done >= total) { winner = 'crew'; reason = 'Los tripulantes completaron todas las misiones.'; }
    if (!winner) return false;
    this.state = 'over'; this.clearTimers(); this.sabotage = null; this.meeting = null; this.lockedDoors.clear(); clearTimeout(this.camTimer); this.players.forEach(q => { q.disguise = null; q.dragging = null; });
    this.bcast({ t: 'over', winner, reason, roles: [...this.players.values()].map(p => ({ ...this.pub(p), role: p.role })) });
    setTimeout(() => { this.state = 'lobby'; [...this.players.values()].filter(p => p.offline).forEach(p => this.remove(p.id)); this.players.forEach(p => { p.dead = false; p.role = null; this.lobbySpot(p); }); this.info(); }, 11000);
    return true;
  }
  kill(victim, by, style) {
    victim.dead = true; victim.deathAt = this.now(); this.stopDrag(victim); victim.watching = false; this.watchers.delete(victim.id);
    const body = { id: victim.id, x: victim.x, z: victim.z, ry: victim.ry, color: victim.color, killer: by.id, investigated: new Set(), at: this.now(), hidden: -1 };
    // quién estaba cerca (para el interrogatorio del sheriff)
    this.roundNear ||= new Set(); this.players.forEach(q => { if (q !== victim && !q.dead && dist(q, victim) < 9) this.roundNear.add(q.id); });
    this.bodies.push(body);
    const st = style === 'disparo' || KILL_STYLES.includes(style) ? style : KILL_STYLES[Math.random() * 4 | 0];
    this.bcast({ t: 'killed', victim: victim.id, by: by.id, style: st, fx: by.cos?.fx || 'sangre', body: { id: body.id, x: body.x, z: body.z, ry: body.ry, color: body.color } });
    this.checkWin();
  }
  resetExtras() {
    this.closets = (this.map.CLOSETS || []).map(() => ({ open: false, body: null, at: 0 }));
    this.camsBroken = 0; this.lastCamSab = this.now() - CAM_CD + 20000; this.watchers.clear(); clearTimeout(this.camTimer);
  }
  stopDrag(p) { if (!p.dragging) return; const b = this.bodies.find(b => b.id === p.dragging); p.dragging = null; if (b) { b.dragBy = null; this.bcast({ t: 'drag', body: b.id, by: null, x: b.x, z: b.z, ry: b.ry }); } }
  endDisguise(p) { if (!p.disguise) return; p.disguise = null; this.bcast({ t: 'disguise', id: p.id, as: null }); }
  startMeeting(caller, reason, deadId) {
    this.state = 'meeting'; this.players.forEach(q => { q.dragging = null; q.watching = false; if (q.disguise) this.endDisguise(q); }); this.watchers.clear(); this.bodies = []; this.closets.forEach(c => { c.body = null; c.open = false; }); this.endSabotage(true); this.clearTimers();
    const s = this.settings, D = s.discussion * 1000, V = s.voting * 1000, all = [...this.players.values()]; all.forEach(q => q.shared = false);
    this.placeAtSeats();
    const msg = { t: 'meeting', caller: caller.id, reason, deadId, discuss: D, vote: V, players: all.map(p => this.pub(p)), seats: Object.fromEntries(all.map(p => [p.id, { x: p.x, z: p.z, ry: p.ry }])) };
    this.meeting = { votes: {}, voteFrom: this.now() + D, endAt: this.now() + D + V, msg };
    this.bcast(msg); this.later(D + V, () => this.endMeeting());
  }
  checkVotes() { if (this.state === 'meeting' && this.meeting && [...this.players.values()].filter(q => !q.dead && !q.offline).every(q => this.meeting.votes[q.id] !== undefined)) this.later(800, () => this.endMeeting()); }
  endMeeting() {
    if (this.state !== 'meeting' || !this.meeting || this.meeting.ended) return;
    this.meeting.ended = true; this.clearTimers();
    const counts = {}; Object.values(this.meeting.votes).forEach(v => counts[v] = (counts[v] || 0) + 1);
    let top = null, max = 0, tie = false;
    for (const [k, n] of Object.entries(counts)) { if (n > max) { max = n; top = k; tie = false; } else if (n === max) tie = true; }
    let ejected = null;
    if (top && top !== 'skip' && !tie) { const p = this.players.get(+top); if (p) { p.dead = true; p.ejected = true; p.deathAt = this.now(); ejected = { ...this.pub(p), impostor: this.settings.confirm ? p.role === 'impostor' : null }; } }
    const left = [...this.players.values()].filter(p => !p.dead && p.role === 'impostor').length;
    this.bcast({ t: 'meetingEnd', ejected, votes: this.meeting.votes, tie, skip: top === 'skip' && !tie, impLeft: this.settings.confirm ? left : null });
    this.later(EJECT_TIME, () => {
      this.meeting = null; this.state = 'playing';
      if (this.checkWin()) return;
      this.placeAtSeats(); const t = this.now();
      this.players.forEach(p => { p.lastKill = t; p.interUsed = false; }); this.roundNear = new Set(); this.lastSab = t - SAB_CD + 10000; this.lastMeeting = t;
      this.bcast({ t: 'resume', players: [...this.players.values()].map(p => ({ id: p.id, x: p.x, z: p.z, ry: p.ry })) });
    });
  }
  // ---------- sabotajes ----------
  sabInfo() { const s = this.sabotage; return { kind: s.kind, left: Math.max(0, s.until - this.now()), time: SAB[s.kind], room: s.room, doors: s.doors, pts: s.pts }; }
  endSabotage(silent, by) {
    if (!this.sabotage) return; const kind = this.sabotage.kind;
    clearTimeout(this.sabotage.timer); if (kind === 'puertas') this.lockedDoors.clear();
    this.sabotage = null; this.lastSab = this.now();
    if (!silent) this.bcast({ t: 'sabotage', active: false, kind, by });
  }
  startSabotage(p, kind, room) {
    const map = this.map, now = this.now();
    const s = { kind, until: now + SAB[kind] };
    if (kind === 'puertas') {
      const ri = map.ROOMS.findIndex(r => r.id === room); if (ri < 0 || map.ROOMS[ri].open) return;
      s.room = map.ROOMS[ri].name; s.doors = map.DOORS.map((d, i) => doorRooms(d, map).includes(ri) ? i : -1).filter(i => i >= 0);
      if (!s.doors.length) return; s.doors.forEach(i => this.lockedDoors.add(i));
    }
    if (kind === 'fuego') { s.pts = [false, false]; s.room = map.FIRE.room; }
    if (kind === 'apagon') s.room = map.FUSE.room;
    this.sabotage = s; this.lastSab = now;
    s.timer = setTimeout(() => { if (this.sabotage !== s) return; if (kind === 'fuego') { this.sabotage = null; this.checkWin(`${map.FIRE.room}: el incendio lo consumió todo.`); } else this.endSabotage(false); }, SAB[kind]);
    this.bcast({ t: 'sabotage', active: true, by: p.id, ...this.sabInfo() });
  }

  fixCams(by) { if (!this.camsBroken) return; this.camsBroken = 0; clearTimeout(this.camTimer); this.bcast({ t: 'cams', broken: false, by }); }
  bcastWatch() { this.bcast({ t: 'watch', n: this.watchers.size }); }
  // ---------- mensajes ----------
  handle(id, m) {
    const p = this.players.get(id); if (!p || !m || p.offline) return;
    const S = this.settings, now = this.now(), map = this.map;
    // límite de mensajes por segundo (anti-spam / anti-hack)
    if (!p.bot) { if (now - (p.rateT || 0) > 1000) { p.rateT = now; p.rate = 0; } if (++p.rate > 90) { if (p.rate > 600) p.kick?.('Demasiados mensajes.'); return; } }
    switch (m.t) {
      case 'color': if (this.state === 'lobby') { p.color = this.freeColor(m.color, p); if (m.mask != null) p.mask = (m.mask | 0) % 6; if (m.cos) p.cos = sanitizeCos(m.cos); this.info(); } break;
      case 'name': if (this.state === 'lobby') { p.name = clean(m.name, 14) || p.name; this.info(); } break;
      case 'settings':
        if (id !== this.host || this.state !== 'lobby') return;
        for (const k in DEFAULTS) if (m.s && m.s[k] !== undefined) this.settings[k] = typeof DEFAULTS[k] === 'boolean' ? !!m.s[k] : typeof DEFAULTS[k] === 'string' ? (k === 'map' && MAPS[m.s[k]] ? m.s[k] : this.settings[k]) : Math.max(0, +m.s[k] || 0);
        const s = this.settings; s.impostors = Math.min(4, Math.max(1, s.impostors | 0)); s.maxPlayers = Math.min(MAX_PLAYERS, Math.max(3, this.players.size, s.maxPlayers | 0)); s.discussion = Math.min(120, s.discussion); s.voting = Math.min(180, Math.max(15, s.voting)); s.tasks = Math.min(12, Math.max(2, s.tasks)); s.killCd = Math.min(60, Math.max(10, s.killCd)); s.speed = Math.min(1.5, Math.max(.75, s.speed));
        this.info(); break;
      case 'start':
        if (id !== this.host || this.state !== 'lobby') return;
        if (this.players.size < 3) return this.send(p, { t: 'error', msg: 'Se necesitan al menos 3 jugadores (o juega en modo Solitario).' });
        this.beginMapVote(); break;
      case 'mapvote':
        if (this.state !== 'mapvote' || !MAPS[m.map] || this.mapVote.done) return;
        this.mapVote.votes[id] = m.map; this.bcast({ t: 'mapvotes', counts: this.mapCounts(), n: Object.keys(this.mapVote.votes).length }); this.checkMapVotes(); break;
      case 'move': {
        if (typeof m.x !== 'number' || typeof m.z !== 'number' || !isFinite(m.x) || !isFinite(m.z) || this.state === 'meeting') return;
        const dt = Math.min(2500, now - (p.okT || p.moveT || 0)), d = Math.hypot(m.x - p.x, m.z - p.z); // tiempo desde el último movimiento aceptado: si la red se atasca y llegan varios juntos, no se corrige por error
        p.moveT = now; p.ry = +m.ry || 0; p.mv = m.mv ? 1 : 0; p.sn = m.sn ? 1 : 0;
        if (p.bot) { p.jump = false; p.x = m.x; p.z = m.z; return; }
        if (p.jump) {
          const pa = p.placedAt;
          // movimiento enviado antes de recibir la nueva posición (p. ej. desde el lobby): se ignora, sin castigo
          if (pa && Math.hypot(m.x - pa.x, m.z - pa.z) > 2.5) { if (now - pa.resend > 2500) { pa.resend = now; this.send(p, { t: 'pos', x: pa.x, z: pa.z }); } return; }
          p.jump = false; p.placedAt = null; p.strikes = 0; p.x = m.x; p.z = m.z; p.okT = now; return;
        }
        // anti-trampas: velocidad máxima y atravesar paredes
        const maxD = (p.dead ? 6 : 4.6) * (p.dragging ? .6 : 1) * (S.speed || 1) * 1.3 * dt / 1000 + 1.2;
        const wall = this.state === 'playing' && !p.dead && (crosses(p.x, p.z, m.x, m.z, wallSegs(map)) || [...this.lockedDoors].some(i => crosses(p.x, p.z, m.x, m.z, [doorSeg(map.DOORS[i])])));
        if (d > maxD || wall) {
          // se corrige la posición; nunca se expulsa por esto (con lag es normal que pase a veces)
          if (now - (p.strikeT || 0) > 5000) { p.strikeT = now; p.strikes = 0; }
          if (++p.strikes > 40) { const i = [...this.players.keys()].indexOf(p.id), s = seat(Math.max(0, i), this.players.size, map); p.x = s.x; p.z = s.z; p.strikes = 0; this.placed(p); } // atascado: vuelve a su asiento
          this.send(p, { t: 'pos', x: p.x, z: p.z }); return;
        }
        p.x = m.x; p.z = m.z; p.okT = now;
        if (p.watching && dist(p, map.SECURITY) > 1.6) { p.watching = false; this.watchers.delete(p.id); this.bcastWatch(); }
        if (p.dragging) { const b = this.bodies.find(b => b.id === p.dragging); if (b) { const ax = p.x - Math.sin(p.ry) * .8, az = p.z - Math.cos(p.ry) * .8; let dx = ax - b.x, dz = az - b.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; b.x = ax - dx * 1.75; b.z = az - dz * 1.75; b.ry = Math.atan2(-dx, -dz); } } // el cuerpo va detrás como una cuerda
        if (this.state === 'playing' && !p.dead) for (const e of this.players.values()) { if (e === p || e.role !== 'engineer' || e.dead || !e.alarms?.length) continue; for (const a of e.alarms) if (dist(p, a) < 1.7 && now - a.t > 12000) { a.t = now; this.send(e, { t: 'alarm', x: a.x, z: a.z }); } }
        if (this.state === 'playing' && !p.dead && now - p.trailT > 400) { p.trailT = now; p.trail.push([+p.x.toFixed(2), +p.z.toFixed(2), now]); while (p.trail.length && now - p.trail[0][2] > TRAIL_KEEP) p.trail.shift(); }
        break;
      }
      case 'vent': {
        if (this.state !== 'playing' || p.role !== 'impostor' || p.dead) return;
        const from = map.VENTS[m.from], to = map.VENTS[m.to]; if (!from || !to || from.g !== to.g || dist(p, from) > 2.2 || p.dragging) return;
        p.x = to.x; p.z = to.z; this.placed(p); this.send(p, { t: 'pos', x: to.x, z: to.z }); break;
      }
      case 'task': {
        const t = map.TASKS[m.id];
        if (this.state !== 'playing' || !t || !p.tasks?.includes(m.id) || p.role === 'impostor' || p.done.has(m.id)) return;
        if (!p.bot && (dist(p, t) > 3.5 || now - p.lastTask < 1500)) return;
        if (!p.bot && !p.dead && pairTask(map, m.id) && ![...this.players.values()].some(q => q !== p && !q.dead && dist(q, t) < 4)) return this.send(p, { t: 'pairNeed', id: m.id });
        p.lastTask = now; p.done.add(m.id); this.progress(); this.checkWin(); break;
      }
      case 'kill': {
        if (this.state !== 'playing' || p.dead) return;
        const v = this.players.get(m.target); if (!v || v.dead || v === p) return;
        if (dist(v, p) > (p.role === 'sheriff' ? 7 : KILL_RANGE + .8)) return;
        if (p.role === 'impostor') { if (v.role === 'impostor' || p.dragging || now - p.lastKill < S.killCd * 1000 - 300) return; p.lastKill = now; if (p.disguise) this.endDisguise(p); this.kill(v, p, m.style); }
        else if (p.role === 'sheriff') {
          if (p.bullets < 1 || now - p.lastKill < 15000) return; p.bullets = 0; p.lastKill = now;
          this.bcast({ t: 'shot', x: p.x, z: p.z, by: p.id });
          if (v.role === 'impostor') this.kill(v, p, 'disparo'); else this.kill(p, p, 'disparo');
        }
        break;
      }
      case 'report': {
        if (this.state !== 'playing' || p.dead || this.sabotage?.kind === 'fuego') return;
        const b = this.bodies.find(b => b.id === m.body); if (!b || b.hidden >= 0 || b.dragBy || dist(b, p) > 4.5) return;
        this.startMeeting(p, 'report', b.id); break;
      }
      case 'emergency':
        if (this.state !== 'playing' || p.dead || this.sabotage || p.emerg >= S.emergencies || now - this.lastMeeting < 15000) return;
        if (dist(p, map.BELL) > 4.2) return;
        p.emerg++; this.startMeeting(p, 'emergency'); break;
      case 'vote': {
        if (this.state !== 'meeting' || p.dead || this.meeting.votes[id] !== undefined || now < this.meeting.voteFrom - 300) return;
        const tg = m.target === 'skip' ? 'skip' : this.players.get(m.target);
        if (!tg || (tg !== 'skip' && tg.dead)) return;
        this.meeting.votes[id] = tg === 'skip' ? 'skip' : tg.id;
        this.bcast({ t: 'voted', id }); this.checkVotes(); break;
      }
      case 'chat': {
        const text = clean(m.text, 160); if (!text || now - (p.chatT || 0) < 700) return; p.chatT = now;
        if (this.state === 'playing' && !p.dead) {
          if (p.role !== 'impostor' || !m.team) return; // chat secreto entre asesinos
          return this.bcast({ t: 'chat', from: id, name: p.name, color: p.color, text, team: true }, q => q.role === 'impostor');
        }
        const msg = { t: 'chat', from: id, name: p.name, color: p.color, text, ghost: !!p.dead && this.state !== 'lobby' && this.state !== 'over' };
        if (msg.ghost) this.bcast(msg, q => q.dead); else this.bcast(msg);
        break;
      }
      case 'sabotage':
        if (this.state !== 'playing' || p.role !== 'impostor' || p.dead || this.sabotage || now - this.lastSab < SAB_CD || !SAB[m.kind]) return;
        this.startSabotage(p, m.kind, m.room); break;
      case 'fix': {
        const s = this.sabotage; if (this.state !== 'playing' || !s || p.dead) return;
        if (s.kind === 'apagon' && dist(p, map.FUSE) < 3.5) this.endSabotage(false, p.name);
        if (s.kind === 'fuego' && s.pts[m.pt] === false && dist(p, map.FIRE.pts[m.pt]) < 3.5) { s.pts[m.pt] = true; this.bcast({ t: 'sabotage', active: true, ...this.sabInfo() }); if (s.pts.every(Boolean)) this.endSabotage(false, p.name); }
        break;
      }
      // ----- pilas del farol -----
      case 'pickBatt': {
        if (this.state !== 'playing' || p.dead || !this.settings.battery) return;
        const b = this.batts?.find(b => b.id === m.id); if (!b || b.taken || dist(b, p) > 2.4) return;
        if ((p.inv || 0) >= BATT_MAX) return this.send(p, { t: 'inv', n: p.inv, full: true });
        b.taken = true; p.inv = (p.inv || 0) + 1; this.bcast({ t: 'batt', id: b.id, taken: true, by: id }); this.send(p, { t: 'inv', n: p.inv, picked: true });
        // la pila vuelve a aparecer en otro sitio al rato
        const gid = this.gameId; setTimeout(() => { if (this.gameId !== gid || (this.state !== 'playing' && this.state !== 'meeting')) return; const s = this.battFree?.shift(); if (s) this.battFree.push({ x: b.x, z: b.z }); if (s) { b.x = s.x; b.z = s.z; } b.taken = false; this.bcast({ t: 'batt', id: b.id, taken: false, x: b.x, z: b.z }); }, BATT_RESPAWN);
        break;
      }
      case 'recharge': { // cambió las pilas en la mesa de faroles
        if (this.state !== 'playing' || p.dead || !(p.inv > 0) || !map.STATION || dist(p, map.STATION) > 3) return;
        p.inv--; this.send(p, { t: 'inv', n: p.inv, charged: true }); break;
      }
      // ----- roles -----
      case 'share': { // detective: enseña su libreta en la reunión
        if (this.state !== 'meeting' || p.role !== 'detective' || p.shared) return;
        const text = clean(m.text, 400); if (!text) return; p.shared = true;
        this.bcast({ t: 'chat', from: id, name: p.name, color: p.color, text, notebook: true }); break;
      }
      case 'interrogate': { // sheriff: ¿estuvo cerca de un muerto desde la última reunión?
        if (this.state !== 'playing' || p.role !== 'sheriff' || p.dead || p.interUsed) return;
        const v = this.players.get(m.target); if (!v || v.dead || v === p || dist(v, p) > 3.5) return;
        p.interUsed = true; this.send(p, { t: 'interro', id: v.id, name: v.name, near: this.roundNear?.has(v.id) || false, any: (this.roundNear?.size || 0) > 0 }); break;
      }
      case 'alarm': { // ingeniero: pone una alarma donde está parado (máximo 2)
        if (this.state !== 'playing' || p.role !== 'engineer' || p.dead || now - (p.alarmT || 0) < 5000) return; p.alarmT = now;
        p.alarms.push({ x: p.x, z: p.z, t: 0 }); if (p.alarms.length > 2) p.alarms.shift();
        this.send(p, { t: 'alarms', list: p.alarms.map(a => ({ x: a.x, z: a.z })) }); break;
      }
      case 'protect': { // doctor: elige a quién proteger (una vez)
        if (this.state !== 'playing' || p.role !== 'doctor' || p.dead || p.protect) return;
        const v = this.players.get(m.target); if (!v || v.dead || v === p || dist(v, p) > 3.5) return;
        p.protect = v.id; this.send(p, { t: 'protected', id: v.id, name: v.name }); break;
      }
      case 'revive': { // doctor: revive a su protegido (una vez)
        if (this.state !== 'playing' || p.role !== 'doctor' || p.dead || p.revived || !p.protect) return;
        const b = this.bodies.find(b => b.id === p.protect), v = this.players.get(p.protect); if (!b || !v || v.ejected || dist(b, p) > 3.5) return;
        p.revived = true; v.dead = false; this.bodies = this.bodies.filter(x => x !== b); v.x = b.x; v.z = b.z; this.placed(v);
        this.bcast({ t: 'revived', id: v.id, by: p.id, x: b.x, z: b.z }); break;
      }
      case 'investigate': { // detective: busca la huella en un cuerpo
        if (this.state !== 'playing' || p.role !== 'detective' || p.dead) return;
        const b = this.bodies.find(b => b.id === m.body); if (!b || b.investigated.has(p.id) || dist(b, p) > 3.5) return;
        b.investigated.add(p.id); const k = this.players.get(b.killer);
        const others = [...this.players.values()].filter(q => q.id !== b.killer && q.id !== p.id && q.id !== b.id && !q.dead);
        const decoy = others[Math.random() * others.length | 0];
        const names = shuffle([k, decoy].filter(Boolean)).map(q => ({ name: q.name, color: q.color }));
        this.send(p, { t: 'clue', body: b.id, victim: this.players.get(b.id)?.name, names, ago: Math.round((now - b.at) / 1000), trail: k && !k.dead ? k.trail.map(([x, z, t]) => [x, z, Math.round((now - t) / 100) / 10]) : [] }); break;
      }
      case 'haunt': { // fantasmas: asustar a los vivos
        if (this.state !== 'playing' || !p.dead || now - (p.lastHaunt || 0) < 12000 || !['luces', 'golpe', 'susurro', 'risa'].includes(m.kind)) return;
        p.lastHaunt = now; this.bcast({ t: 'haunt', kind: m.kind, x: p.x, z: p.z, by: id }); break;
      }
      // ----- asesino: disfraz, arrastrar cuerpos, apagar faroles, sabotear cámaras -----
      case 'disguise': {
        if (this.state !== 'playing' || p.role !== 'impostor' || p.dead || p.dragging || now - p.lastDisguise < DISGUISE_CD) return;
        const as = this.players.get(m.as); if (!as || as === p || as.dead) return;
        p.lastDisguise = now; const d = p.disguise = { as: as.id, until: now + DISGUISE };
        this.bcast({ t: 'disguise', id: p.id, as: as.id, left: DISGUISE });
        setTimeout(() => { if (p.disguise === d) this.endDisguise(p); }, DISGUISE); break;
      }
      case 'grab': {
        if (this.state !== 'playing' || p.role !== 'impostor' || p.dead || p.dragging) return;
        const b = this.bodies.find(b => b.id === m.body); if (!b || b.dragBy || b.hidden >= 0 || dist(b, p) > 2.4) return;
        if (p.disguise) this.endDisguise(p); // arrastrar delata: el disfraz se cae
        b.dragBy = p.id; p.dragging = b.id; this.bcast({ t: 'drag', body: b.id, by: p.id }); break;
      }
      case 'drop': this.stopDrag(p); break;
      case 'hide': {
        if (this.state !== 'playing' || !p.dragging) return;
        const c = this.closets[m.closet], cl = map.CLOSETS?.[m.closet]; if (!c || !cl || c.body != null || dist(p, cl) > 2.4) return;
        const b = this.bodies.find(b => b.id === p.dragging); if (!b) return;
        p.dragging = null; b.dragBy = null; b.hidden = m.closet; b.x = cl.x; b.z = cl.z; c.body = b.id; c.at = now; c.open = false;
        this.bcast({ t: 'hidden', body: b.id, closet: m.closet, by: p.id }); break;
      }
      case 'closet': { // cualquiera vivo puede abrir/cerrar un armario
        if (this.state !== 'playing' || p.dead) return;
        const c = this.closets[m.i], cl = map.CLOSETS?.[m.i]; if (!c || !cl || dist(p, cl) > 2.6 || now - (c.toggled || 0) < 500) return;
        c.toggled = now; c.open = !c.open; let found = null;
        if (c.open && c.body != null) { const b = this.bodies.find(b => b.id === c.body); if (b) { b.hidden = -1; const f = cl.ry; b.x = cl.x + Math.sin(f) * 1.1; b.z = cl.z + Math.cos(f) * 1.1; found = { id: b.id, x: b.x, z: b.z, ry: f }; } c.body = null; }
        this.bcast({ t: 'closet', i: m.i, open: c.open, by: p.id, found }); break;
      }
      case 'lantern': {
        if (this.state !== 'playing' || p.role !== 'impostor' || p.dead || now - p.lastLantern < LANTERN_CD) return;
        const v = this.players.get(m.target); if (!v || v.dead || v.role === 'impostor' || dist(v, p) > 3.2) return;
        p.lastLantern = now; this.bcast({ t: 'lantern', id: v.id, left: LANTERN_OFF }); break;
      }
      case 'camSab': {
        if (this.state !== 'playing' || p.role !== 'impostor' || p.dead || this.camsBroken > now || now - this.lastCamSab < CAM_CD || !map.CAMS) return;
        this.lastCamSab = now; this.camsBroken = now + CAM_BREAK;
        clearTimeout(this.camTimer); this.camTimer = setTimeout(() => this.fixCams(null), CAM_BREAK);
        this.bcast({ t: 'cams', broken: true, left: CAM_BREAK }); break;
      }
      case 'fixCams': {
        if (this.state !== 'playing' || p.role !== 'engineer' || p.dead || this.camsBroken <= now || dist(p, map.RACK) > 3) return;
        this.fixCams(p.name); break;
      }
      case 'watch': { // sentarse a ver las cámaras
        if (this.state !== 'playing' || p.dead || !map.SECURITY) return;
        const on = !!m.on && dist(p, map.SECURITY) < 2;
        if (on === p.watching) return; p.watching = on; on ? this.watchers.add(p.id) : this.watchers.delete(p.id); this.bcastWatch(); break;
      }
      // ----- doctor: monitor de pulso -----
      case 'pulse': {
        if (this.state !== 'playing' || p.role !== 'doctor' || p.dead || now - (p.pulseT || 0) < 800) return; p.pulseT = now;
        this.send(p, { t: 'pulse', list: [...this.players.values()].map(q => ({ id: q.id, name: q.name, color: q.color, dead: !!q.dead, ago: q.dead ? Math.round((now - q.deathAt) / 1000) : null, ejected: !!q.ejected })) }); break;
      }
      // ----- anfitrión: expulsar -----
      case 'kick': {
        if (id !== this.host || this.state !== 'lobby') return;
        const v = this.players.get(m.id); if (!v || v === p || v.bot) return;
        if (v.cid) this.banned.add(v.cid);
        this.send(v, { t: 'kicked' }); this.remove(v.id); v.kick?.('Expulsado por el anfitrión.'); break;
      }
      case 'rtc': { if (!this.settings.voice) return; const to = this.players.get(m.to); if (to) this.send(to, { t: 'rtc', from: id, data: m.data }); break; }
    }
  }
  tick() {
    if (this.state !== 'playing' && this.state !== 'lobby' && this.state !== 'mapvote') return;
    const all = [...this.players.values()].map(p => [p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.ry.toFixed(2), p.mv | 0, p.sn | 0, p.dead ? 1 : 0]);
    const living = all.filter(a => !a[6]);
    const drag = this.bodies.filter(b => b.dragBy).map(b => [b.id, +b.x.toFixed(2), +b.z.toFixed(2), +b.ry.toFixed(2)]);
    // latido: los tripulantes que están solos y con un asesino cerca
    const hb = {};
    if (this.state === 'playing' && this.settings.heartbeat) {
      const alive = [...this.players.values()].filter(p => !p.dead && p.role), imps = alive.filter(p => p.role === 'impostor'), crew = alive.filter(p => p.role !== 'impostor');
      for (const c of crew) {
        if (crew.some(o => o !== c && dist(o, c) < 7)) continue;
        let d = 99; for (const k of imps) d = Math.min(d, dist(k, c));
        if (d < 11) hb[c.id] = Math.round(Math.min(1, (11 - d) / 8) * 100) / 100;
      }
    }
    const scared = Object.keys(hb).map(Number);
    const ts = Math.round(this.now()); this.players.forEach(p => { const m = { t: 's', ts, p: p.dead ? all : living }; if (drag.length) m.b = drag; if (hb[p.id]) m.hb = hb[p.id]; if (p.role === 'impostor' && !p.dead && scared.length) m.sc = scared; this.send(p, m); });
  }
}
export function sanitizeCos(c) {
  const ok = { hat: ['', 'copa', 'corona', 'cuernos', 'aureola', 'calabaza', 'bruja'], pet: ['', 'gato', 'cuervo', 'calavera', 'fantasma'], fx: ['sangre', 'cuervos', 'cenizas', 'rosas', 'almas'], kill: ['', ...KILL_STYLES] };
  const out = {}; for (const k in ok) out[k] = ok[k].includes(c?.[k]) ? c[k] : ok[k][0]; return out;
}
