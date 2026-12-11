// =====================================================================
// Interfaz: ajustes guardados, teclas, perfil/nivel, desbloqueos, mapa
// =====================================================================
import { vol, applyVolumes, SFX } from './audio.js';
import { V, getMic, listMics, applyTx, myLevel } from './voice.js';
import { setQuality, Q } from './gfx.js';
import { MAP } from './map.js';
import { T, LANGS, LANG } from './i18n.js';
export const $ = id => document.getElementById(id);

// ---------------- Teclas ----------------
export const ACTIONS = [
  ['forward', 'Avanzar', 'KeyW'], ['back', 'Retroceder', 'KeyS'], ['left', 'Izquierda', 'KeyA'], ['right', 'Derecha', 'KeyD'],
  ['sneak', 'Sigilo (mantener)', 'ShiftLeft'], ['use', 'Usar / misión', 'KeyE'], ['report', 'Reportar cadáver', 'KeyR'], ['kill', 'Matar / disparar', 'KeyQ'],
  ['ability', 'Habilidad (rol o fantasma)', 'KeyF'], ['vent', 'Pasadizo', 'KeyV'], ['sabotage', 'Sabotajes', 'KeyB'], ['map', 'Mapa', 'Tab'],
  ['drag', 'Arrastrar cuerpo (asesino, mantener)', 'KeyG'], ['disguise', 'Disfraz (asesino)', 'KeyX'], ['lantern', 'Apagar farol (asesino)', 'KeyZ'], ['pulse', 'Monitor de pulso (doctor)', 'KeyC'],
  ['talk', 'Hablar (pulsar)', 'KeyT'], ['mute', 'Silenciar micrófono', 'KeyM'], ['chat', 'Chat', 'Enter'],
];
export const keyLabel = c => !c ? '—' : c.startsWith('Key') ? c.slice(3) : c.startsWith('Digit') ? c.slice(5) : { ShiftLeft: 'Shift', ShiftRight: 'Shift D', ControlLeft: 'Ctrl', ControlRight: 'Ctrl D', AltLeft: 'Alt', Space: 'Espacio', Tab: 'Tab', Enter: 'Enter', CapsLock: 'Bloq Mayús', Backquote: 'º', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[c] || c.replace('Numpad', 'Num ');

// ---------------- Ajustes guardados ----------------
const DEF = { name: '', color: '#b3121f', mask: 1, srv: 'online', server: '', quality: '', shadows: null, scale: null, sens: 1, invertY: false, fov: 78, bob: true, showFps: false,
  vol: { master: .8, music: .45, sfx: .8, voice: 1 }, micMode: 'open', micDevice: '', keys: {}, cos: { hat: '', pet: '', fx: 'sangre', kill: '' }, profile: { xp: 0, games: 0, wins: 0, kills: 0, tasks: 0 }, tutorialDone: false, introSeen: false };
export const S = (() => { try { const s = JSON.parse(localStorage.getItem('at3') || '{}'); return { ...DEF, ...s, vol: { ...DEF.vol, ...s.vol }, cos: { ...DEF.cos, ...s.cos }, profile: { ...DEF.profile, ...s.profile }, keys: { ...s.keys } }; } catch { return { ...DEF }; } })();
for (const [a, , d] of ACTIONS) if (!S.keys[a]) S.keys[a] = d;
export function save() { try { localStorage.setItem('at3', JSON.stringify(S)); } catch { } }
// calidad automática la primera vez según la tarjeta gráfica
function autoQuality(renderer) {
  try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), r = (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '').toLowerCase();
    if (/rtx|radeon rx [67]|rx 7|rtx|arc a7/.test(r)) return 'ultra'; if (/gtx|radeon|arc|m1|m2|m3/.test(r)) return 'alto'; if (/intel|uhd|iris|mali|adreno/.test(r)) return 'medio'; if (/swiftshader|llvmpipe/.test(r)) return 'bajo'; } catch { }
  return 'alto';
}
export function applySaved(camera, renderer) {
  Object.assign(vol, S.vol); applyVolumes();
  V.mode = S.micMode; V.deviceId = S.micDevice;
  if (!S.quality) { S.quality = autoQuality(renderer); save(); }
  setQuality(S.quality, { ...(S.shadows != null ? { shadows: S.shadows } : {}), ...(S.scale != null ? { scale: S.scale } : {}) });
  camera.fov = S.fov; camera.updateProjectionMatrix();
  $('fps').classList.toggle('hide', !S.showFps);
}
let toastT;
export function toast(t, ms = 2800) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }

// ---------------- Perfil, nivel y desbloqueos ----------------
export const levelOf = xp => Math.floor(Math.sqrt(xp / 120)) + 1;
export const xpFor = lvl => (lvl - 1) ** 2 * 120;
export const UNLOCKS = {
  mask: [['Lágrima', 1], ['Dorada', 1], ['Rota', 1], ['Colmillos', 2], ['Payaso', 4], ['Peste', 6]],
  hat: [['', 'Ninguno', 1], ['copa', 'Sombrero de copa', 2], ['bruja', 'Sombrero de bruja', 3], ['calabaza', 'Calabaza', 5], ['cuernos', 'Cuernos', 7], ['corona', 'Corona', 9], ['aureola', 'Aureola', 12]],
  pet: [['', 'Ninguna', 1], ['gato', 'Gato negro', 3], ['cuervo', 'Cuervo', 5], ['calavera', 'Calavera', 8], ['fantasma', 'Fantasmita', 10]],
  fx: [['sangre', 'Sangre', 1], ['cenizas', 'Cenizas', 4], ['cuervos', 'Cuervos', 6], ['rosas', 'Pétalos', 8], ['almas', 'Almas', 11]],
  kill: [['', 'Aleatoria', 1], ['apuñalar', 'Apuñalar', 1], ['estrangular', 'Estrangular', 2], ['cuello', 'Romper el cuello', 4], ['arrastrar', 'Arrastrar a la oscuridad', 6]],
};
export const myLevel_ = () => levelOf(S.profile.xp);
export function addXP(n, why) { const before = levelOf(S.profile.xp); S.profile.xp += n; save(); const after = levelOf(S.profile.xp); return { gained: n, why, up: after > before, level: after }; }

// ---------------- Panel de ajustes ----------------
let tab = 'audio', meterI = null, waitingKey = null;
export function openSettings(camera, { inGame, onLeave, onClose }) {
  $('settings').classList.remove('hide'); $('setLeave').classList.toggle('hide', !inGame);
  $('setResume').onclick = () => closeSettings(onClose); $('setLeave').onclick = () => { closeSettings(); onLeave(); };
  document.querySelectorAll('#setTabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; document.querySelectorAll('#setTabs button').forEach(x => x.classList.toggle('sel', x === b)); draw(camera); SFX.click(); });
  draw(camera);
}
export function closeSettings(cb) { $('settings').classList.add('hide'); clearInterval(meterI); waitingKey = null; save(); cb?.(); }
export const settingsOpen = () => !$('settings').classList.contains('hide');
export const capturingKey = () => !!waitingKey;
addEventListener('keydown', e => { if (!waitingKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape') { for (const k in S.keys) if (S.keys[k] === e.code && k !== waitingKey.a) S.keys[k] = ''; S.keys[waitingKey.a] = e.code; save(); } const cb = waitingKey.cb; waitingKey = null; cb(); }, true);
function slider(label, val, min, max, step, fmt, onInput) { const r = document.createElement('div'); r.className = 'srow'; r.innerHTML = `<div>${label}</div><input type="range" min="${min}" max="${max}" step="${step}" value="${val}"><div class="v">${fmt(val)}</div>`; const i = r.querySelector('input'); i.oninput = () => { r.querySelector('.v').textContent = fmt(+i.value); onInput(+i.value); }; return r; }
function toggle(label, on, cb) { const r = document.createElement('div'); r.className = 'srow'; r.innerHTML = `<div>${label}</div><div><button class="tog ${on ? 'on' : ''}"></button></div><div></div>`; const b = r.querySelector('button'); b.onclick = () => { on = !on; b.classList.toggle('on', on); cb(on); SFX.click(); }; return r; }
function seg(label, opts, cur, cb) { const r = document.createElement('div'); r.className = 'srow'; r.style.gridTemplateColumns = '200px 1fr'; r.innerHTML = `<div>${label}</div><div class="seg3">${opts.map(([v, t]) => `<button data-v="${v}" class="${v === cur ? 'sel' : ''}">${t}</button>`).join('')}</div>`; r.querySelectorAll('button').forEach(b => b.onclick = () => { r.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); cb(b.dataset.v); SFX.click(); }); return r; }
const pct = v => Math.round(v * 100) + '%';
async function draw(camera) {
  const p = $('setPane'); p.innerHTML = ''; clearInterval(meterI);
  const info = html => { const d = document.createElement('p'); d.className = 'sinfo'; d.innerHTML = html; p.append(d); };
  if (tab === 'lang') {
    const r = document.createElement('div'); r.className = 'langs';
    r.innerHTML = LANGS.map(([c, n, f]) => `<button data-l="${c}" class="${c === LANG ? 'sel' : ''}"><span>${f}</span>${n}</button>`).join('');
    r.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.l === LANG) return; S.lang = b.dataset.l; save(); location.reload(); });
    p.append(r); info('El juego se recarga al cambiar el idioma. / The game reloads when changing language.');
  }
  if (tab === 'audio') {
    p.append(slider('Volumen general', S.vol.master, 0, 1, .01, pct, v => { S.vol.master = vol.master = v; applyVolumes(); }));
    p.append(slider('Música', S.vol.music, 0, 1, .01, pct, v => { S.vol.music = vol.music = v; applyVolumes(); }));
    p.append(slider('Efectos y ambiente', S.vol.sfx, 0, 1, .01, pct, v => { S.vol.sfx = vol.sfx = v; applyVolumes(); }));
    p.append(slider('Voces de los jugadores', S.vol.voice, 0, 1.5, .01, pct, v => { S.vol.voice = vol.voice = v; applyVolumes(); }));
  }
  if (tab === 'mic') {
    p.append(seg('Modo del micrófono', [['open', 'Siempre abierto'], ['ptt', `Pulsar ${keyLabel(S.keys.talk)} para hablar`]], S.micMode, v => { S.micMode = V.mode = v; applyTx(); }));
    const mics = await listMics(); const r = document.createElement('div'); r.className = 'srow'; r.style.gridTemplateColumns = '200px 1fr';
    r.innerHTML = `<div>Micrófono</div><select class="inp" style="font-size:14px;padding:8px">${['<option value="">Predeterminado</option>', ...mics.map(m => `<option value="${m.deviceId}" ${m.deviceId === S.micDevice ? 'selected' : ''}>${m.label || 'Micrófono'}</option>`)].join('')}</select>`;
    r.querySelector('select').onchange = e => { S.micDevice = e.target.value; getMic(S.micDevice); }; p.append(r);
    const m = document.createElement('div'); m.className = 'srow'; m.style.gridTemplateColumns = '200px 1fr 120px';
    m.innerHTML = `<div>Prueba tu voz</div><div class="meter"><i></i></div><button class="btn dark" style="padding:8px;font-size:11px">${V.status === 'on' ? 'ACTIVO' : 'ACTIVAR'}</button>`;
    m.querySelector('button').onclick = async () => { const ok = await getMic(S.micDevice); m.querySelector('button').textContent = ok ? 'ACTIVO' : 'BLOQUEADO'; }; p.append(m);
    info(`En la partida solo te oyen los que están <b>cerca de ti</b> (y menos si hay paredes). En reuniones y en la sala de espera se oyen todos. Los fantasmas solo se oyen entre ellos. <b>${keyLabel(S.keys.mute)}</b> silencia tu micrófono.`);
    meterI = setInterval(() => { m.querySelector('i').style.width = Math.min(100, (V.analyser ? myLevel() : 0) * 4) + '%'; }, 60);
  }
  if (tab === 'gfx') {
    p.append(seg('Calidad', [['bajo', 'Bajo'], ['medio', 'Medio'], ['alto', 'Alto'], ['ultra', 'Ultra']], S.quality, v => { S.quality = v; S.shadows = null; S.scale = null; setQuality(v); draw(camera); }));
    p.append(slider('Resolución', Q.scale, .5, 2, .05, pct, v => { S.scale = v; setQuality(S.quality, { scale: v, ...(S.shadows != null ? { shadows: S.shadows } : {}) }); }));
    p.append(toggle('Sombras', Q.shadows, v => { S.shadows = v; setQuality(S.quality, { shadows: v, ...(S.scale != null ? { scale: S.scale } : {}) }); }));
    p.append(slider('Campo de visión', S.fov, 60, 100, 1, v => v + '°', v => { S.fov = v; camera.fov = v; camera.updateProjectionMatrix(); }));
    p.append(toggle('Mostrar FPS', S.showFps, v => { S.showFps = v; $('fps').classList.toggle('hide', !v); }));
    info(`Calidad actual: <b>${Q.preset.toUpperCase()}</b> · resolución ${pct(Q.scale)} · sombras ${Q.shadows ? 'sí (' + Q.shadowSize + ')' : 'no'} · brillo ${Q.bloom ? 'sí' : 'no'} · oclusión ${Q.ao ? 'sí' : 'no'} · luces ${Q.lights}.<br><b>Ultra</b> necesita una tarjeta gráfica buena. Si va lento, baja a <b>Alto</b> o <b>Medio</b>.`);
  }
  if (tab === 'ctl') {
    p.append(slider('Sensibilidad del ratón', S.sens, .2, 3, .05, v => v.toFixed(2), v => S.sens = v));
    p.append(toggle('Invertir eje Y', S.invertY, v => S.invertY = v));
    p.append(toggle('Movimiento de cámara al caminar', S.bob, v => S.bob = v));
    const h = document.createElement('h4'); h.className = 'kh'; h.textContent = 'TECLAS — haz clic en una para cambiarla'; p.append(h);
    const grid = document.createElement('div'); grid.className = 'keys2'; p.append(grid);
    const drawKeys = () => { grid.innerHTML = ACTIONS.map(([a, n]) => `<div class="kr"><span>${n}</span><button class="kbtn ${waitingKey?.a === a ? 'wait' : ''}" data-a="${a}">${waitingKey?.a === a ? 'Pulsa una tecla…' : keyLabel(S.keys[a])}</button></div>`).join('');
      grid.querySelectorAll('.kbtn').forEach(b => b.onclick = () => { waitingKey = { a: b.dataset.a, cb: () => { drawKeys(); onKeys.forEach(f => f()); } }; drawKeys(); }); };
    drawKeys();
    const rs = document.createElement('button'); rs.className = 'btn dark'; rs.style.cssText = 'margin-top:14px;padding:10px 16px;font-size:12px'; rs.textContent = 'RESTABLECER TECLAS';
    rs.onclick = () => { for (const [a, , d] of ACTIONS) S.keys[a] = d; save(); drawKeys(); onKeys.forEach(f => f()); }; p.append(rs);
    info('<b>Sigilo:</b> mientras lo mantienes caminas despacio y los demás <b>no oyen tus pasos</b>. Sin sigilo, tus pasos se escuchan en 3D.');
  }
}
export const onKeys = [];

// ---------------- Mapa ----------------
export function drawMap(ctx, { me, tasks, done, role, sab, extra = [] }) {
  const c = ctx.canvas, S2 = Math.min((c.width - 20) / MAP.W, (c.height - 20) / MAP.H), ox = (c.width - MAP.W * S2) / 2, oz = (c.height - MAP.H * S2) / 2;
  ctx.clearRect(0, 0, c.width, c.height); ctx.fillStyle = '#0c0a0c'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.save(); ctx.translate(ox, oz);
  for (const r of MAP.ROOMS) for (const [x0, z0, x1, z1] of r.rects) { ctx.fillStyle = r.meeting ? '#3a1018' : r.open ? '#18201a' : r.corridor ? '#1e1418' : '#2a2026'; ctx.fillRect(x0 * S2, z0 * S2, (x1 - x0) * S2, (z1 - z0) * S2); ctx.strokeStyle = 'rgba(214,178,94,.3)'; ctx.lineWidth = 1; ctx.strokeRect(x0 * S2 + .5, z0 * S2 + .5, (x1 - x0) * S2 - 1, (z1 - z0) * S2 - 1); }
  ctx.font = '700 12px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(240,225,200,.8)';
  for (const r of MAP.ROOMS) { if (r.corridor) continue; const [x0, z0, x1, z1] = r.rects[0]; ctx.fillText(T(r.name).toUpperCase(), (x0 + x1) / 2 * S2, (z0 + z1) / 2 * S2 + 4); }
  ctx.fillStyle = '#d6b25e'; ctx.beginPath(); ctx.arc(MAP.BELL.x * S2, MAP.BELL.z * S2, 6, 0, 7); ctx.fill();
  if (role !== 'impostor') for (const id of tasks) { if (done.has(id)) continue; const t = MAP.TASKS[id]; ctx.fillStyle = '#ffd84a'; ctx.font = '900 20px Inter'; ctx.fillText('!', t.x * S2, t.z * S2 + 7); }
  if (role === 'impostor') for (const v of MAP.VENTS) { ctx.strokeStyle = '#ff6b78'; ctx.strokeRect(v.x * S2 - 5, v.z * S2 - 4, 10, 8); }
  if (sab) { ctx.fillStyle = '#ff2f43'; ctx.font = '900 22px Inter'; const pts = sab.kind === 'fuego' ? MAP.FIRE.pts : sab.kind === 'apagon' ? [MAP.FUSE] : []; pts.forEach((p, i) => { if (!sab.pts || !sab.pts[i]) ctx.fillText('⚠', p.x * S2, p.z * S2 + 8); }); }
  for (const p of extra) { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x * S2, p.z * S2, 5, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(me.x * S2, me.z * S2); ctx.rotate(-me.ry + Math.PI);
  ctx.fillStyle = '#ff2f43'; ctx.shadowColor = '#ff2f43'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.restore();
  return { S2, ox, oz };
}
export function avatarSVG(color, dead, mask = 0) {
  const face = mask === 5 ? '#2a2018' : '#efe8dc';
  return `<svg class="av" viewBox="0 0 40 40"><path d="M6 38 C6 20 10 6 20 4 C30 6 34 20 34 38 Z" fill="${color}" stroke="#000" stroke-width="2"/><ellipse cx="20" cy="17" rx="8" ry="9.5" fill="#050304"/><ellipse cx="20" cy="17.5" rx="6.3" ry="7.6" fill="${face}"/><path d="M15.5 16 q2 -1.5 4 0 M20.5 16 q2 -1.5 4 0" stroke="${mask === 5 ? '#c9a04a' : '#000'}" stroke-width="2.2" fill="none"/>${mask === 4 ? '<circle cx="20" cy="20" r="1.6" fill="#c01020"/>' : ''}${dead ? '<path d="M8 8 L32 32 M32 8 L8 32" stroke="#a00" stroke-width="4"/>' : ''}</svg>`;
}
