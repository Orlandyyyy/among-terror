// =====================================================================
// Misiones: minijuegos (velas, códigos, cables, arrastrar, limpiar, música, regar, fusibles)
// =====================================================================
import { SFX, sfx1 } from './audio.js';
import { GAMES3D, can3D } from './task3d.js';
const $ = id => document.getElementById(id);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let cleanup = [], active = null;

export function openTask(def, onDone, onClose) {
  closeTask(true);
  const root = $('task'); root.classList.remove('hide');
  $('taskTitle').textContent = def.name; const body = $('taskBody'); body.innerHTML = ''; body.className = 'tbody t-' + def.type;
  active = { def, onDone, onClose, finished: false };
  const done = () => { if (active.finished) return; active.finished = true; SFX.done(); body.classList.add('won'); setTimeout(() => { const d = active?.onDone; closeTask(true); d?.(); }, 700); };
  // misiones en 3D (primera persona); si el equipo no puede, se usa la versión plana
  const g3 = !def.flat && GAMES3D[def.type] && can3D() ? GAMES3D[def.type] : null;
  root.classList.toggle('t3d', !!g3);
  if (g3) { const A = window.__AT, me = A?.G?.players?.get(A.G.myId); g3(body, def, done, { on, every, add: f => cleanup.push(f), color: me?.color || '#5a0a12' }); if (window.__t3) window.__t3.tid = def.id; return; }
  (GAMES[def.type] || GAMES.mantener)(body, def, done);
}
export function closeTask(silent) {
  cleanup.forEach(f => f()); cleanup = [];
  $('task').classList.add('hide');
  const a = active; active = null; if (a && !silent) a.onClose?.();
}
export const taskOpen = () => !!active;
const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); cleanup.push(() => el.removeEventListener(ev, fn, opt)); };
const every = (ms, fn) => { const t = setInterval(fn, ms); cleanup.push(() => clearInterval(t)); };
const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

const GAMES = {
  velas(body, def, done) {
    body.append(h('p', 'hint', 'Enciende todas las velas. Cuidado: el viento de la mansión las apaga.'));
    const row = h('div', 'candles'); body.append(row); const cs = [];
    for (let i = 0; i < 6; i++) { const c = h('div', 'candle'); c.style.height = (80 + Math.random() * 50) + 'px'; on(c, 'pointerdown', () => { if (c.classList.contains('lit')) return; c.classList.add('lit'); SFX.click(); if (cs.every(x => x.classList.contains('lit'))) done(); }); row.append(c); cs.push(c); }
    every(1500, () => { const lit = cs.filter(c => c.classList.contains('lit')); if (lit.length > 1 && lit.length < 6 && Math.random() < .5) { lit[Math.random() * lit.length | 0].classList.remove('lit'); SFX.hover(); } });
  },
  codigo(body, def, done) {
    const code = Array.from({ length: 4 }, () => Math.random() * 10 | 0).join('');
    body.append(h('div', 'note', `<small>${def.id === 'trapecio' ? 'Combinación escrita en la pared:' : 'Nota encontrada cerca:'}</small><b>${code}</b>`));
    const disp = h('div', 'disp', '····'); body.append(disp); let cur = '';
    const pad = h('div', 'keypad'); body.append(pad);
    [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✔'].forEach(k => { const b = h('button', '', k); on(b, 'pointerdown', () => { SFX.click();
      if (k === '⌫') cur = cur.slice(0, -1); else if (k === '✔') { if (cur === code) { disp.classList.add('ok'); done(); return; } SFX.bad(); disp.classList.add('err'); setTimeout(() => disp.classList.remove('err'), 400); cur = ''; } else if (cur.length < 4) cur += k;
      disp.textContent = cur.padEnd(4, '·'); }); pad.append(b); });
  },
  secuencia(body, def, done) {
    body.append(h('p', 'hint', 'Toca las etiquetas en orden, del 1 al 8.'));
    const grid = h('div', 'seq'); body.append(grid); let next = 1;
    shuffle([1, 2, 3, 4, 5, 6, 7, 8]).forEach(n => { const b = h('button', '', n); on(b, 'pointerdown', () => {
      if (n === next) { b.classList.add('ok'); SFX.click(); if (++next > 8) done(); } else { SFX.bad(); next = 1; grid.querySelectorAll('button').forEach(x => x.classList.remove('ok')); grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 300); }
    }); grid.append(b); });
  },
  mantener(body, def, done) {
    const label = def.theme === 'estufa' ? 'Mantén presionado para avivar el fuego.' : 'Mantén presionado para dar cuerda.';
    body.append(h('p', 'hint', label));
    const btn = h('div', 'crank ' + (def.theme || ''), def.theme === 'estufa' ? '🔥' : '⚙'); body.append(btn);
    const bar = h('div', 'pbar', '<i></i>'); body.append(bar);
    let v = 0, hold = false; on(btn, 'pointerdown', e => { hold = true; e.preventDefault(); }); on(window, 'pointerup', () => hold = false);
    every(40, () => { v = Math.max(0, Math.min(100, v + (hold ? 1.8 : -1))); bar.firstChild.style.width = v + '%'; btn.style.transform = `rotate(${v * 7}deg)`; if (hold && Math.random() < .3) SFX.type(); if (v >= 100) { hold = false; done(); } });
  },
  cables(body, def, done) {
    body.append(h('p', 'hint', 'Conecta cada cable con el de su mismo color.'));
    const cols = ['#e53935', '#1e88e5', '#fdd835', '#d81b60'];
    const wrap = h('div', 'wires'); body.append(wrap);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'wsvg'); wrap.append(svg);
    const L = h('div', 'wcol l'), R = h('div', 'wcol r'); wrap.append(L, R);
    const right = shuffle([0, 1, 2, 3]); const done_ = new Set();
    cols.forEach((c, i) => { const a = h('div', 'plug', ''); a.style.background = c; a.dataset.i = i; L.append(a); });
    right.forEach(i => { const b = h('div', 'plug', ''); b.style.background = cols[i]; b.dataset.i = i; R.append(b); });
    let drag = null, line = null;
    const pt = (el, side) => { const r = el.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return [side ? r.left - w.left : r.right - w.left, r.top + r.height / 2 - w.top]; };
    const mk = (c) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('stroke', c); l.setAttribute('stroke-width', 12); l.setAttribute('stroke-linecap', 'round'); svg.append(l); return l; };
    L.querySelectorAll('.plug').forEach(a => on(a, 'pointerdown', e => { if (done_.has(a.dataset.i)) return; drag = a; line = mk(cols[a.dataset.i]); const [x, y] = pt(a, 0); line.setAttribute('x1', x); line.setAttribute('y1', y); line.setAttribute('x2', x); line.setAttribute('y2', y); e.preventDefault(); }));
    on(window, 'pointermove', e => { if (!drag) return; const w = wrap.getBoundingClientRect(); line.setAttribute('x2', e.clientX - w.left); line.setAttribute('y2', e.clientY - w.top); });
    on(window, 'pointerup', e => {
      if (!drag) return; const t = document.elementFromPoint(e.clientX, e.clientY);
      if (t && t.classList.contains('plug') && t.parentNode === R && t.dataset.i === drag.dataset.i) { const [x, y] = pt(t, 1); line.setAttribute('x2', x); line.setAttribute('y2', y); done_.add(drag.dataset.i); drag.classList.add('on'); t.classList.add('on'); SFX.click(); if (done_.size === 4) done(); }
      else { line.remove(); SFX.bad(); }
      drag = null; line = null;
    });
  },
  arrastrar(body, def, done) {
    const th = { libros: ['Coloca cada libro en el estante de su color.', ['#7a1e1e', '#1e3a7a', '#2e6b2e', '#7a5a1e', '#5a1e7a'], '📕'], frascos: ['Pon cada frasco de especias en su lugar.', ['#b03a2e', '#d4ac0d', '#1e8449', '#6c3483', '#ca6f1e'], '🫙'], platos: ['Pon la mesa: arrastra cada pieza a su lugar.', ['#e8e2d6', '#c9a04a', '#e8e2d6', '#c9a04a', '#e8e2d6'], '🍽'], expedientes: ['Guarda cada expediente en el cajón de su color.', ['#8a6a2a', '#3a5a8a', '#8a2a2a', '#3a7a4a', '#6a4a7a'], ''], dulces: ['Pon cada frasco de dulces en su estante.', ['#ff4fa0', '#ffd040', '#40c0ff', '#60e070', '#ff7030'], ''] }[def.theme] || [];
    body.append(h('p', 'hint', th[0]));
    const slots = h('div', 'slots ' + (def.theme === 'dulces' ? 'frascos' : def.theme === 'expedientes' ? 'libros' : def.theme)), tray = h('div', 'tray'); body.append(slots, tray);
    const n = th[1].length; let placed = 0;
    th[1].forEach((c, i) => { const s = h('div', 'slot'); s.dataset.i = i; s.style.borderColor = c; s.style.boxShadow = `inset 0 0 0 999px ${c}22`; slots.append(s); });
    shuffle([...Array(n).keys()]).forEach(i => { const it = h('div', 'item ' + (def.theme === 'dulces' ? 'frascos' : def.theme === 'expedientes' ? 'libros' : def.theme)); it.dataset.i = i; it.style.setProperty('--c', th[1][i]); tray.append(it); });
    let drag = null, ox = 0, oy = 0;
    tray.querySelectorAll('.item').forEach(it => on(it, 'pointerdown', e => { if (it.classList.contains('set')) return; drag = it; const r = it.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top; it.classList.add('drag'); it.style.left = r.left + 'px'; it.style.top = r.top + 'px'; e.preventDefault(); }));
    on(window, 'pointermove', e => { if (!drag) return; drag.style.left = (e.clientX - ox) + 'px'; drag.style.top = (e.clientY - oy) + 'px'; });
    on(window, 'pointerup', e => {
      if (!drag) return; drag.style.pointerEvents = 'none'; const t = document.elementFromPoint(e.clientX, e.clientY); drag.style.pointerEvents = '';
      const slot = t?.closest?.('.slot');
      if (slot && slot.dataset.i === drag.dataset.i && !slot.firstChild) { drag.classList.remove('drag'); drag.classList.add('set'); drag.style.left = drag.style.top = ''; slot.append(drag); SFX.click(); if (++placed === n) done(); }
      else { drag.classList.remove('drag'); drag.style.left = drag.style.top = ''; if (slot) SFX.bad(); }
      drag = null;
    });
  },
  limpiar(body, def, done) {
    body.append(h('p', 'hint', def.theme === 'espejo' ? 'Limpia el espejo empañado. ¿Ves algo detrás de ti?' : def.theme === 'radiografia' ? 'Pasa el ratón para revelar la radiografía.' : 'Quita el polvo del retrato con el ratón.'));
    const W = 420, H = 300, c = h('canvas', 'wipe'); c.width = W; c.height = H; body.append(c);
    const under = h('canvas', 'wipe under'); under.width = W; under.height = H; body.insertBefore(under, c);
    const u = under.getContext('2d');
    if (def.theme === 'espejo') { const g = u.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#9fb3bb'); g.addColorStop(1, '#5d6f78'); u.fillStyle = g; u.fillRect(0, 0, W, H); u.fillStyle = 'rgba(10,0,0,.85)'; u.beginPath(); u.ellipse(W * .7, H * .45, 34, 46, 0, 0, 7); u.fill(); u.fillStyle = '#f0e8dc'; u.beginPath(); u.ellipse(W * .7, H * .45, 20, 26, 0, 0, 7); u.fill(); u.fillStyle = '#000'; u.fillRect(W * .7 - 11, H * .43, 7, 4); u.fillRect(W * .7 + 4, H * .43, 7, 4); }
    else if (def.theme === 'radiografia') { u.fillStyle = '#04070c'; u.fillRect(0, 0, W, H); u.strokeStyle = '#cfe6ff'; u.lineWidth = 7; u.beginPath(); u.ellipse(W / 2, 70, 44, 52, 0, 0, 7); u.stroke(); u.fillStyle = '#04070c'; u.fillRect(W / 2 - 30, 60, 22, 16); u.fillRect(W / 2 + 8, 60, 22, 16); u.lineWidth = 5; u.beginPath(); u.moveTo(W / 2, 122); u.lineTo(W / 2, 290); u.stroke(); for (let i = 0; i < 7; i++) { u.beginPath(); u.ellipse(W / 2, 145 + i * 20, 95 - i * 4, 11, 0, 0, Math.PI); u.stroke(); } u.fillStyle = 'rgba(255,40,40,.9)'; u.font = '900 22px Georgia'; u.fillText('¿QUÉ ES ESO?', W / 2 + 60, 210); u.beginPath(); u.arc(W / 2 + 40, 190, 10, 0, 7); u.fill(); }
    else { u.fillStyle = '#1a0f0a'; u.fillRect(0, 0, W, H); u.fillStyle = '#6b5040'; u.beginPath(); u.ellipse(W / 2, H * .45, 70, 92, 0, 0, 7); u.fill(); u.fillStyle = '#120b09'; u.beginPath(); u.ellipse(W / 2, H * .2, 90, 50, 0, Math.PI, 0); u.fill(); u.fillStyle = '#0a0506'; u.fillRect(W / 2 - 34, H * .42, 18, 9); u.fillRect(W / 2 + 16, H * .42, 18, 9); u.strokeStyle = '#c9a04a'; u.lineWidth = 14; u.strokeRect(7, 7, W - 14, H - 14); }
    const g = c.getContext('2d'); g.fillStyle = def.theme === 'espejo' ? 'rgba(220,228,232,.94)' : def.theme === 'radiografia' ? 'rgba(30,35,45,.97)' : 'rgba(120,105,90,.96)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${def.theme === 'espejo' ? '255,255,255' : '60,50,40'},${Math.random() * .2})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 14, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'destination-out';
    let down = false, last = 0;
    const wipe = e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height; const gr = g.createRadialGradient(x, y, 0, x, y, 34); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); if (performance.now() - last > 120) { last = performance.now(); SFX.type(); check(); } };
    const check = () => { const d = g.getImageData(0, 0, W, H).data; let clear = 0; for (let i = 3; i < d.length; i += 64) if (d[i] < 60) clear++; if (clear / (d.length / 64) > .82) done(); };
    on(c, 'pointerdown', e => { down = true; wipe(e); }); on(window, 'pointerup', () => down = false); on(c, 'pointermove', e => { if (down) wipe(e); });
  },
  simon(body, def, done) {
    const organ = def.id === 'organo';
    body.append(h('p', 'hint', 'Escucha la melodía y repítela. Cuatro rondas.'));
    const keys = h('div', 'keys' + (organ ? ' organ' : '')); body.append(keys);
    const notes = organ ? [48, 52, 55, 59, 60] : [60, 62, 64, 67, 69]; const ks = notes.map((n, i) => { const k = h('button', 'key', ''); keys.append(k); return k; });
    const lamp = h('div', 'rounds', '<i></i><i></i><i></i><i></i>'); body.append(lamp);
    let seq = [], input = 0, round = 0, listening = false;
    const flash = i => { ks[i].classList.add('hit'); SFX.note(notes[i]); setTimeout(() => ks[i].classList.remove('hit'), 300); };
    const play = () => { listening = false; input = 0; seq.forEach((k, j) => { const t = setTimeout(() => flash(k), 600 + j * 520); cleanup.push(() => clearTimeout(t)); }); const t = setTimeout(() => listening = true, 600 + seq.length * 520); cleanup.push(() => clearTimeout(t)); };
    const next = () => { if (round >= 4) return done(); round++; lamp.children[round - 1].classList.add('on'); seq.push(Math.random() * notes.length | 0); play(); };
    seq = [Math.random() * notes.length | 0]; const t0 = setTimeout(next, 300); cleanup.push(() => clearTimeout(t0));
  },
  regar(body, def, done) {
    const food = def.theme === 'comida';
    body.append(h('p', 'hint', food ? 'Llena el cubo de comida (mantén presionado) y dale de comer a cada jaula.' : 'Llena la regadera (mantén presionado) y luego toca cada planta seca.'));
    const can = h('div', 'can', food ? '🪣' : '🚿'), bar = h('div', 'pbar water', '<i></i>'); body.append(can, bar);
    const row = h('div', 'plants'); body.append(row); let water = 0, hold = false, grown = 0;
    for (let i = 0; i < 4; i++) { const p = h('div', food ? 'plant cage' : 'plant'); on(p, 'pointerdown', () => { if (p.classList.contains('ok') || water < 25) { if (water < 25) SFX.bad(); return; } water -= 25; p.classList.add('ok'); SFX.click(); if (++grown === 4) done(); }); row.append(p); }
    on(can, 'pointerdown', e => { hold = true; e.preventDefault(); }); on(window, 'pointerup', () => hold = false);
    every(40, () => { if (hold) water = Math.min(100, water + 2); bar.firstChild.style.width = water + '%'; can.style.transform = hold ? 'rotate(-12deg) scale(1.05)' : ''; });
  },
  huellas(body, def, done) {
    body.append(h('p', 'hint', 'Mueve la lupa sobre la escena y haz clic en la huella del asesino.'));
    const W = 460, H = 300, c = h('canvas', 'wipe'); c.width = W; c.height = H; c.style.cursor = 'none'; body.append(c);
    const g = c.getContext('2d'), scene = document.createElement('canvas'); scene.width = W; scene.height = H; const s = scene.getContext('2d');
    s.fillStyle = '#2a1a12'; s.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { s.fillStyle = `rgba(0,0,0,${Math.random() * .3})`; s.fillRect(0, i * 8, W, 3); }
    s.fillStyle = 'rgba(110,0,0,.85)'; s.beginPath(); s.ellipse(W * .3, H * .6, 70, 34, .3, 0, 7); s.fill();
    const fx = 60 + Math.random() * (W - 120), fy = 50 + Math.random() * (H - 100), fr = Math.random() * 6;
    s.save(); s.translate(fx, fy); s.rotate(fr); s.fillStyle = 'rgba(160,20,20,.95)'; s.beginPath(); s.ellipse(0, 0, 11, 20, 0, 0, 7); s.fill(); s.beginPath(); s.ellipse(0, 26, 9, 10, 0, 0, 7); s.fill(); for (let i = 0; i < 5; i++) { s.beginPath(); s.arc(-8 + i * 4, -24, 3, 0, 7); s.fill(); } s.restore();
    for (let i = 0; i < 6; i++) { s.fillStyle = 'rgba(90,10,10,.5)'; s.beginPath(); s.arc(Math.random() * W, Math.random() * H, 3 + Math.random() * 8, 0, 7); s.fill(); }
    let mx = W / 2, my = H / 2, found = false;
    const draw = () => { g.fillStyle = '#050304'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.arc(mx, my, 48, 0, 7); g.clip(); g.drawImage(scene, 0, 0); g.restore(); g.strokeStyle = '#c9a04a'; g.lineWidth = 5; g.beginPath(); g.arc(mx, my, 50, 0, 7); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(mx + 36, my + 36); g.lineTo(mx + 70, my + 70); g.stroke(); };
    draw();
    on(c, 'pointermove', e => { const r = c.getBoundingClientRect(); mx = (e.clientX - r.left) * W / r.width; my = (e.clientY - r.top) * H / r.height; draw(); });
    on(c, 'pointerdown', () => { if (found) return; if (Math.hypot(mx - fx, my - fy) < 34) { found = true; SFX.clue(); done(); } else SFX.bad(); });
  },
  fuego(body, def, done) {
    body.append(h('p', 'hint', 'Mantén presionado el extintor hasta apagar el fuego.'));
    const f = h('div', 'flames', '🔥🔥🔥'), btn = h('div', 'crank', '🧯'), bar = h('div', 'pbar water', '<i></i>'); body.append(f, btn, bar);
    let v = 0, hold = false; on(btn, 'pointerdown', e => { hold = true; e.preventDefault(); }); on(window, 'pointerup', () => hold = false);
    every(40, () => { v = Math.max(0, Math.min(100, v + (hold ? 2.4 * (def.fast ? 2 : 1) : -.6))); bar.firstChild.style.width = v + '%'; f.style.opacity = 1 - v / 110; f.style.transform = `scale(${1 - v / 160})`; if (hold && Math.random() < .5) SFX.type(); if (v >= 100) { hold = false; done(); } });
  },
  // cambiar las pilas del farol: desenroscar, sacar la vieja, poner la nueva (bien puesta), cerrar y probar
  pilas(body, def, done) {
    const STEPS = ['Desenrosca la tapa', 'Saca la pila vieja', 'Pon la pila nueva', 'Cierra la tapa', 'Prueba el farol'];
    const hint = h('p', 'hint', ''), dots = h('div', 'psteps', STEPS.map((t, i) => `<span data-i="${i}">${i + 1}</span>`).join('')); body.append(dots, hint);
    const st = h('div', 'pstage', `
      <div class="pmat"></div>
      <div class="plamp"><div class="ptop"></div><div class="pglass"><i></i></div><div class="pbase"><div class="pslot"></div></div><button class="psw" title="Interruptor"></button></div>
      <div class="pcap"><i></i></div>
      <div class="pbatt old"><b>VACÍA</b></div>
      <div class="pbin"><span>BASURA</span></div>
      <div class="ptray"><span>TU PILA NUEVA</span></div>
      <div class="pbatt new"><b>+</b></div>`);
    body.append(st);
    const q = c => st.querySelector(c), lamp = q('.plamp'), cap = q('.pcap'), old = q('.pbatt.old'), nb = q('.pbatt.new'), slot = q('.pslot'), bin = q('.pbin');
    let step = 0, flipped = Math.random() < .5;
    const setStep = k => { step = k; hint.textContent = ['Gira la tapa de abajo con el ratón (en círculos) para desenroscarla.', 'Arrastra la pila vieja hasta la basura.', 'Haz clic en la pila para girarla: el + va ARRIBA. Luego arrástrala al farol.', 'Pon la tapa en su sitio y gírala para cerrarla.', 'Enciende el interruptor del farol.'][k]; dots.querySelectorAll('span').forEach((d, i) => { d.classList.toggle('ok', i < k); d.classList.toggle('on', i === k); }); };
    const rel = e => { const r = st.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const center = el => { const r = el.getBoundingClientRect(), s = st.getBoundingClientRect(); return [r.left + r.width / 2 - s.left, r.top + r.height / 2 - s.top]; };
    const hit = (el, x, y, pad = 16) => { const r = el.getBoundingClientRect(), s = st.getBoundingClientRect(); return x > r.left - s.left - pad && x < r.right - s.left + pad && y > r.top - s.top - pad && y < r.bottom - s.top + pad; };
    const place = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
    nb.style.setProperty('--r', flipped ? '180deg' : '0deg');
    // girar la tapa: suma los grados que da el ratón alrededor de su centro
    let turning = false, last = 0, total = 0, need = def.fast ? 300 : 600, closing = false, snd = 0;
    const capOnBase = () => { const [cx, cy] = center(slot); place(cap, cx - 34, cy + 24); };
    capOnBase();
    on(cap, 'pointerdown', e => { e.preventDefault(); if (step === 0 || (step === 3 && closing)) { turning = true; const [x, y] = rel(e), [cx, cy] = center(cap); last = Math.atan2(y - cy, x - cx); } else if (step === 3 && !closing) dragEl = { el: cap, ox: rel(e)[0] - cap.offsetLeft, oy: rel(e)[1] - cap.offsetTop }; });
    let dragEl = null;
    for (const [el, okStep] of [[old, 1], [nb, 2]]) on(el, 'pointerdown', e => { if (step !== okStep) return; e.preventDefault(); const [x, y] = rel(e); dragEl = { el, ox: x - el.offsetLeft, oy: y - el.offsetTop, sx: el.offsetLeft, sy: el.offsetTop, moved: false }; });
    on(window, 'pointermove', e => {
      const [x, y] = rel(e);
      if (turning) { const [cx, cy] = center(cap), a = Math.atan2(y - cy, x - cx); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; total += Math.abs(d) * 180 / Math.PI; cap.style.setProperty('--a', (closing ? total : -total) + 'deg'); if (performance.now() - snd > 260) { snd = performance.now(); sfx1('screw', .35, .9 + Math.random() * .3); }
        if (total >= need) { turning = false; total = 0;
          if (!closing) { sfx1('lid_open', .8); place(cap, 300, 215); cap.classList.add('off'); lamp.classList.add('open'); setStep(1); }
          else { sfx1('lid_close', .8); lamp.classList.remove('open'); cap.classList.add('shut'); setStep(4); } } return; }
      if (dragEl) { dragEl.moved = true; place(dragEl.el, x - dragEl.ox, y - dragEl.oy); }
    });
    on(window, 'pointerup', e => {
      turning = false; if (!dragEl) return; const d = dragEl; dragEl = null; const [x, y] = rel(e);
      if (d.el === old) { if (hit(bin, x, y)) { sfx1('batt_out', .8); old.classList.add('gone'); setStep(2); } else { place(old, d.sx, d.sy); } return; }
      if (d.el === nb) {
        if (!d.moved) { flipped = !flipped; nb.style.setProperty('--r', flipped ? '180deg' : '0deg'); SFX.click(); return; }
        if (hit(slot, x, y, 26)) { if (flipped) { SFX.bad(); hint.textContent = '¡Al revés! El + tiene que ir ARRIBA. Haz clic en la pila para girarla.'; st.classList.add('shake'); setTimeout(() => st.classList.remove('shake'), 300); place(nb, d.sx, d.sy); return; }
          sfx1('batt_in', .9); const [cx, cy] = center(slot); place(nb, cx - 15, cy - 38); nb.classList.add('in'); cap.classList.remove('off'); setStep(3); }
        else place(nb, d.sx, d.sy);
        return; }
      if (d.el === cap) { const [cx, cy] = center(slot); if (Math.hypot(x - cx, y - (cy + 60)) < 70) { capOnBase(); closing = true; cap.classList.add('ready'); hint.textContent = 'Ahora gírala en círculos para enroscarla.'; SFX.click(); } else place(cap, 300, 215); }
    });
    on(q('.psw'), 'pointerdown', e => { e.preventDefault(); if (step !== 4) return; sfx1('switch', .8); q('.psw').classList.add('on'); lamp.classList.add('lit'); setStep(5); setTimeout(done, 650); });
    setStep(0);
  },
  fusibles(body, def, done) {
    body.append(h('p', 'hint', 'Sube todas las palancas para devolver la luz.'));
    const row = h('div', 'levers'); body.append(row); const st = [];
    for (let i = 0; i < (def.fast ? 3 : 6); i++) { const up = Math.random() < .3; st.push(up); const l = h('div', 'lever' + (up ? ' up' : ''), '<i></i>'); on(l, 'pointerdown', () => { st[i] = !st[i]; l.classList.toggle('up', st[i]); SFX.click(); if (st.every(Boolean)) done(); }); row.append(l); }
  },
};
