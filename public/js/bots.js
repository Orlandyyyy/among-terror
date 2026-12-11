// =====================================================================
// Bots del modo práctica: caminan, hacen misiones, matan, sabotean, apagan fuegos, reportan y votan
// =====================================================================
import { MAP, roomAt } from './map.js';
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const LINES = {
  any: ['¿Dónde estaban todos?', 'Yo estaba haciendo mis misiones.', 'No vi nada, lo juro.', 'Esto da miedo...', 'Salto, no hay pruebas.', 'Alguien estaba muy callado.', 'Escuché pasos detrás de mí...', 'Las luces parpadearon y oí un grito.'],
  saw: n => [`¡Fue ${n}! Lo vi con mis propios ojos.`, `${n} estaba al lado del cuerpo.`, `Voten a ${n}, lo vi matar.`],
  defend: ['Yo no fui, estaba en otra sala.', 'Estaba haciendo una misión lejos.', 'Estuve con otro todo el rato.'],
  clue: n => [`Soy detective: la huella apunta a ${n}.`, `Investigué el cuerpo… ${n} es sospechoso.`],
};

export function createBotKit({ colliders, lineClear, mapReady }) {
  // ------- rejilla de navegación (1 m), se rehace al cambiar de mapa -------
  const R = .5; let W = 0, H = 0, free = null, gridKey = null;
  const blocked = (x, z) => colliders.some(c => x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R);
  function ensureGrid() {
    const k = mapReady(); if (!k) return false; if (k === gridKey) return true;
    gridKey = k; W = MAP.W; H = MAP.H; free = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) free[j * W + i] = roomAt(i + .5, j + .5) && !blocked(i + .5, j + .5) ? 1 : 0;
    return true;
  }
  const clearSeg = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / .3); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (colliders.some(c => x > c.x0 - .42 && x < c.x1 + .42 && z > c.z0 - .42 && z < c.z1 + .42)) return false; } return true; };
  const nearestFree = (x, z) => { let best = null, bd = 1e9; for (let r = 0; r < 4; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = Math.floor(x) + di, j = Math.floor(z) + dj; if (i < 0 || j < 0 || i >= W || j >= H || !free[j * W + i]) continue; const d = Math.hypot(i + .5 - x, j + .5 - z); if (d < bd) { bd = d; best = [i, j]; } } return best; };
  function path(ax, az, bx, bz) {
    if (!ensureGrid()) return null;
    const s = nearestFree(ax, az), g = nearestFree(bx, bz); if (!s || !g) return null;
    const key = (i, j) => j * W + i, open = [[0, s[0], s[1]]], came = new Map(), cost = new Map([[key(...s), 0]]);
    let found = false, it = 0;
    while (open.length && it++ < 7000) {
      let bi = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[bi][0]) bi = q;
      const [, i, j] = open.splice(bi, 1)[0];
      if (i === g[0] && j === g[1]) { found = true; break; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H || !free[key(ni, nj)]) continue;
        if (di && dj && (!free[key(i + di, j)] || !free[key(i, j + dj)])) continue;
        const nc = cost.get(key(i, j)) + (di && dj ? 1.414 : 1);
        if (nc < (cost.get(key(ni, nj)) ?? 1e9)) { cost.set(key(ni, nj), nc); came.set(key(ni, nj), [i, j]); open.push([nc + Math.hypot(g[0] - ni, g[1] - nj), ni, nj]); }
      }
    }
    if (!found) return null;
    const pts = []; let c = g; while (c) { pts.unshift([c[0] + .5, c[1] + .5]); c = came.get(key(...c)); }
    pts.push([bx, bz]);
    const out = [[ax, az]]; let a = 0;
    while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clearSeg(...(a === 0 ? [ax, az] : pts[a]), ...pts[b])) b--; out.push(pts[b]); a = b; }
    return out.slice(1);
  }
  const randomSpot = () => { for (let k = 0; k < 60; k++) { const i = Math.random() * W | 0, j = Math.random() * H | 0; if (free?.[j * W + i]) return [i + .5, j + .5]; } return [MAP.BELL.x, MAP.BELL.z + 4]; };

  return function makeBot(info) {
    // dificultad: qué tan listos son (fácil = despistados, difícil = el asesino caza mejor y los demás votan con cabeza)
    const SK = { facil: { see: 8, wit: 12, vote: .55, lie: .2 }, normal: { see: 11, wit: 10, vote: .85, lie: .5 }, dificil: { see: 14, wit: 8, vote: 1, lie: .85 } }[info.diff || 'normal'];
    const b = { ...info, x: 0, z: 0, ry: 0, role: null, tasks: [], done: new Set(), dead: false, path: null, wait: 0, goal: null, others: {}, bodies: [], suspect: null, killCdEnd: 0, mates: [], state: 'lobby', sab: null, clue: null };
    b.send = m => {
      switch (m.t) {
        case 'start': { b.role = m.role; b.tasks = m.tasks; b.mates = m.mates; b.dead = false; b.done = new Set(); b.suspect = null; b.clue = null; b.state = 'play'; b.sab = null; b.camsBroken = false; const me = m.players.find(p => p.id === b.id); b.x = me.x; b.z = me.z; b.path = null; b.wait = rnd(5.5, 8); b.killCdEnd = performance.now() + (m.settings.killCd + 6) * 1000; b.killCd = m.settings.killCd; b.sabAt = performance.now() + rnd(30000, 60000); b.bodies = []; break; }
        case 's': b.others = {}; for (const [id, x, z, , , , d] of m.p) if (id !== b.id && !d) b.others[id] = { x, z }; break;
        case 'pos': b.x = m.x; b.z = m.z; b.path = null; break;
        case 'killed': {
          b.bodies.push(m.body); if (m.victim === b.id) { b.dead = true; return; }
          const k = b.others[m.by] || (m.by === b.id ? { x: b.x, z: b.z } : null);
          if (k && m.by !== b.id && Math.hypot(k.x - b.x, k.z - b.z) < SK.see && lineClear(b.x, b.z, k.x, k.z)) b.suspect = m.by;
          if (m.by === b.id) { b.killCdEnd = performance.now() + b.killCd * 1000; b.path = null; b.flee = true; }
          break;
        }
        case 'revived': if (m.id === b.id) { b.dead = false; b.x = m.x; b.z = m.z; b.path = null; } b.bodies = b.bodies.filter(x => x.id !== m.id); break;
        case 'clue': b.clue = m.names[0]; break;
        case 'cams': b.camsBroken = m.broken; if (!m.broken && b.goal?.rack) { b.goal = null; b.path = null; } break;
        case 'hidden': b.bodies = b.bodies.filter(x => x.id !== m.body); break;
        case 'closet': if (m.found) b.bodies.push({ id: m.found.id, x: m.found.x, z: m.found.z }); break;
        case 'drag': if (m.by != null) b.bodies = b.bodies.filter(x => x.id !== m.body); break;
        case 'sabotage': b.sab = m.active ? m : null; if (!m.active) { b.path = null; b.goal = null; } break;
        case 'meeting': {
          b.state = 'meeting'; b.bodies = []; b.path = null; b.sab = null; b.frame = null;
          const alive = id => m.players.find(p => p.id === id && !p.dead);
          if (!b.dead && Math.random() < .6) setTimeout(() => {
            let text = pick(Math.random() < .5 ? LINES.any : LINES.defend);
            b.frame = null;
            if (b.suspect && alive(b.suspect)) text = pick(LINES.saw(alive(b.suspect).name));
            else if (b.role === 'impostor' && Math.random() < SK.lie * .6) { const c = m.players.filter(p => !p.dead && p.id !== b.id && !b.mates.includes(p.id)); if (c.length) { const f = pick(c); b.frame = f.id; text = pick([`Vi a ${f.name} salir corriendo de ahí.`, `${f.name} estaba muy cerca, sospechoso…`]); } } else if (b.role === 'detective' && b.clue) text = pick(LINES.clue(b.clue.name));
            b.handle({ t: 'chat', text });
          }, rnd(1500, 7000));
          setTimeout(() => {
            if (b.dead) return; const al = m.players.filter(p => !p.dead && p.id !== b.id);
            let target = 'skip';
            if (b.suspect && al.some(p => p.id === b.suspect) && Math.random() < SK.vote) target = b.suspect;
            else if (b.role === 'impostor' && b.frame && al.some(p => p.id === b.frame)) target = b.frame;
            else if (b.role === 'impostor') { const c = al.filter(p => !b.mates.includes(p.id)); if (c.length && Math.random() < SK.lie) target = pick(c).id; }
            else if (Math.random() < .3 && al.length) target = pick(al).id;
            b.handle({ t: 'vote', target });
          }, m.discuss + rnd(2000, 12000));
          break;
        }
        case 'meetingEnd': if (m.ejected && m.ejected.id === b.suspect) b.suspect = null; if (m.ejected?.id === b.id) b.dead = true; break;
        case 'resume': { const me = m.players.find(p => p.id === b.id); if (me) { b.x = me.x; b.z = me.z; } b.state = 'play'; b.wait = rnd(1, 3); b.path = null; b.killCdEnd = performance.now() + b.killCd * 1000; break; }
        case 'over': b.state = 'lobby'; break;
        case 'room': if (m.state === 'lobby') b.state = 'lobby'; break;
      }
    };
    b.update = (dt) => {
      if (b.state !== 'play' || b.dead || !ensureGrid()) return;
      const now = performance.now();
      // sabotajes que hay que arreglar
      if (b.sab && b.role !== 'impostor') {
        const pts = b.sab.kind === 'fuego' ? MAP.FIRE.pts.map((p, i) => ({ ...p, i })).filter(p => !b.sab.pts[p.i]) : b.sab.kind === 'apagon' ? [{ ...MAP.FUSE, i: 0 }] : [];
        if (pts.length) {
          const tgt = pts.reduce((a, p) => Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? p : a);
          const d = Math.hypot(tgt.x - b.x, tgt.z - b.z);
          if (d < 2.2) { if (!b.fixT) b.fixT = now + rnd(2500, 4500); if (now > b.fixT) { b.fixT = 0; b.handle({ t: 'fix', pt: tgt.i }); } b.mv = 0; send(); return; }
          if (b.goal?.fix !== tgt.i + ':' + b.sab.kind) { b.goal = { fix: tgt.i + ':' + b.sab.kind }; b.path = path(b.x, b.z, tgt.x, tgt.z); b.wait = 0; }
        }
      }
      // ingeniero: arreglar las cámaras en el rack
      if (b.role === 'engineer' && b.camsBroken && MAP.RACK) {
        const d = Math.hypot(MAP.RACK.x - b.x, MAP.RACK.z - b.z);
        if (d < 2.2) { if (!b.fixT) b.fixT = now + rnd(2000, 3500); if (now > b.fixT) { b.fixT = 0; b.handle({ t: 'fixCams' }); } b.mv = 0; send(); return; }
        if (!b.goal?.rack) { b.goal = { rack: true }; b.path = path(b.x, b.z, MAP.RACK.x + Math.sin(MAP.RACK.ry) * 1.2, MAP.RACK.z + Math.cos(MAP.RACK.ry) * 1.2); b.wait = 0; }
      }
      // reportar cuerpos que ve
      if (b.role !== 'impostor' || Math.random() < .002) for (const bd of b.bodies) { const d = Math.hypot(bd.x - b.x, bd.z - b.z); if (d < 8 && lineClear(b.x, b.z, bd.x, bd.z)) {
        if (d < 2.5) { if (b.role === 'detective' && !bd.inv) { bd.inv = true; b.handle({ t: 'investigate', body: bd.id }); } b.handle({ t: 'report', body: bd.id }); b.bodies = []; return; }
        if (!b.goal || b.goal.body !== bd.id) { b.goal = { body: bd.id }; b.path = path(b.x, b.z, bd.x, bd.z); } } }
      // asesino: sabotear de vez en cuando
      if (b.role === 'impostor' && now > b.sabAt && !b.sab) { b.sabAt = now + rnd(45000, 80000); const kind = pick(['apagon', 'fuego', 'niebla', 'apagon']); if (Math.random() < .3) b.handle({ t: 'camSab' }); else b.handle({ t: 'sabotage', kind }); }
      // asesino: buscar víctima sola
      if (b.role === 'impostor' && now > b.killCdEnd) {
        const ids = Object.keys(b.others).map(Number).filter(id => !b.mates.includes(id));
        for (const id of ids) {
          const o = b.others[id], d = Math.hypot(o.x - b.x, o.z - b.z); if (d > 9 || !lineClear(b.x, b.z, o.x, o.z)) continue;
          const witnesses = Object.entries(b.others).filter(([oid, p]) => +oid !== id && !b.mates.includes(+oid) && Math.hypot(p.x - o.x, p.z - o.z) < SK.wit && lineClear(p.x, p.z, o.x, o.z));
          if (witnesses.length) continue;
          if (d < 1.9) { b.handle({ t: 'kill', target: id }); b.killCdEnd = now + 4000; return; }
          b.path = [[o.x, o.z]]; b.goal = { chase: id }; break;
        }
      }
      if (b.wait > 0) { b.wait -= dt; b.mv = 0; if (b.wait <= 0 && b.goal?.task) { if (b.role !== 'impostor') { b.done.add(b.goal.task); b.handle({ t: 'task', id: b.goal.task }); } b.goal = null; } send(); return; }
      if (!b.path || !b.path.length) {
        if (b.goal?.task) { b.wait = rnd(3, 6); return; }
        const pending = b.tasks.filter(t => !b.done.has(t));
        let tx, tz;
        if (b.flee || !pending.length || b.role === 'impostor' && Math.random() < .5) { [tx, tz] = randomSpot(); b.goal = null; b.flee = false; }
        else { const id = pick(pending), t = MAP.TASKS[id]; tx = t.x; tz = t.z; b.goal = { task: id }; }
        b.path = path(b.x, b.z, tx, tz); if (!b.path) { b.wait = 1; b.goal = null; }
        return;
      }
      const [px, pz] = b.path[0], dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz), sp = 3.7 * dt;
      if (d < .25) { b.path.shift(); if (!b.path.length && b.goal?.task) b.wait = rnd(3, 6); return; }
      b.x += dx / d * Math.min(sp, d); b.z += dz / d * Math.min(sp, d); b.ry = Math.atan2(dx, dz); b.mv = 1;
      send();
    };
    let lastSend = 0;
    function send() { const t = performance.now(); if (t - lastSend < 60) return; lastSend = t; b.handle({ t: 'move', x: b.x, z: b.z, ry: b.ry, mv: b.mv }); }
    return b;
  };
}
