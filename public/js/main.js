// =====================================================================
// AMONG TERROR v0.1 — juego principal (primera persona)
// =====================================================================
import * as THREE from 'three';
import { renderer, scene, camera, Q, Grade, setQuality, render, renderTo, onQuality, softDot, rnd, clamp, tex, DYN, setDyn } from './gfx.js';
import { hdReady } from './hd.js';
import { buildMap, buildLobbyArea, colliders, segs, anchors, flames, fires, animated, lockPanels, scarePts, interactables, taskMarkers, rainMat, dust, rain, fireFx, sky, builtMap, mapRoot, lobbyRoot, chunks, cullChunks } from './world.js';
import { MAP, MAPS, MAP_LIST, LOBBY, roomAt, pairTask } from './map.js';
import { drawBoard } from './world-lobby.js';
import { makeGuest, animate, setGhost, resetPose, disposeGuest, makeViewmodel, makePet, updatePet } from './chars.js';
import { initAudio, SFX, setMusic, setAmbience, stepAt, setListener, setVoice, voiceLevel, voices, AC, setVerb, SURF, scream, sfx1 } from './audio.js';
import { V, getMic, onSignal, syncPeers, dropAll, dropPeer, applyTx, transmitting, myLevel } from './voice.js';
import { openTask, closeTask, taskOpen } from './tasks.js';
import { can3D } from './task3d.js';
import { OnlineConn, LocalConn } from './net.js';
import { createBotKit } from './bots.js';
import { COLORS, KILL_STYLES } from './logic.js';
import { drawScareFace, screenBlood, deathFx, updateFx, clearFx, redEyes } from './fx.js';
import * as EX from './extras.js';
import { CINE, initCine, startCine, stopCine, updateCine, cineCamera, cineLights } from './cine.js';
import { startI18n, T } from './i18n.js';
import { SEC, battMesh } from './world-security.js';
import { $, S, save, applySaved, toast, openSettings, closeSettings, settingsOpen, capturingKey, drawMap, avatarSVG, ACTIONS, keyLabel, onKeys, levelOf, xpFor, UNLOCKS, addXP } from './ui.js';

const ONLINE_URL = 'wss://among-terror.onrender.com';
const Q_ = new URLSearchParams(location.search), IS_APP = Q_.has('app'), LAN_IP = Q_.get('lan');
const ROLE = { impostor: ['ASESINO', '#ff2338'], crew: ['TRIPULANTE', '#7fd1ff'], sheriff: ['SHERIFF', '#e8c060'], doctor: ['DOCTOR', '#6fffb0'], detective: ['DETECTIVE', '#9fd0ff'], engineer: ['INGENIERO', '#ffb347'] };
const ROLE_DESC = {
  impostor: n => n > 1 ? `Elimina a los tripulantes con tus compañeros. Hay <b>${n}</b> asesinos.` : 'Elimina a los tripulantes sin que te descubran.',
  crew: n => `Completa tus misiones y descubre quién es el asesino. Hay <b>${n}</b> asesino${n > 1 ? 's' : ''} entre nosotros.`,
  sheriff: () => 'Tienes un revólver con <b>una sola bala</b>: si fallas, mueres tú. Cada ronda puedes <b>interrogar</b> a alguien para saber si estuvo cerca de un muerto.',
  doctor: () => 'Protege a una persona y puedes <b>revivirla una vez</b>. Tu <b>monitor de pulso</b> te dice quién murió y cuándo.',
  detective: () => 'Investiga los cuerpos: <b>huella, pisadas y hora de la muerte</b>. Todo se apunta en tu <b>libreta</b> y la puedes enseñar en la reunión.',
  engineer: () => 'Arreglas sabotajes <b>el doble de rápido</b>, eres el único que repara <b>las cámaras</b> y puedes poner <b>2 alarmas</b> que te avisan cuando alguien pasa.',
};
let bgFrame = 0; const taskEl = document.getElementById('task');
const EYE = 1.24, RAD = .34; // personajes más pequeños que el mundo (mapas más grandes)
const HAUNTS = [['luces', 'PARPADEAR LUCES'], ['golpe', 'GOLPES'], ['susurro', 'SUSURRAR'], ['risa', 'REÍR']];
const STYLE_TXT = { apuñalar: 'Te apuñalaron', estrangular: 'Te estrangularon', cuello: 'Te rompieron el cuello', arrastrar: 'Te arrastraron a la oscuridad' };
const TIPS = [
  'Mantén <b>Shift</b> para caminar en sigilo: nadie oirá tus pasos.', 'Si ves un cuerpo, repórtalo rápido: el asesino puede estar cerca.',
  'El <b>doctor</b> puede revivir a su protegido una sola vez. ¡Que no lo maten a él primero!', 'El <b>detective</b> encuentra la huella: el asesino es uno de los dos nombres.',
  'Durante un <b>incendio</b> no se pueden hacer reuniones: corran a apagarlo.', 'Los fantasmas pueden asustar a los vivos con golpes, risas y luces.',
  'Escucha bien: los pasos, la voz y los gritos se oyen en 3D.', 'En el apagón el asesino ve todo. Tú solo ves la luz de tu farol.',
  'Si fallas con el revólver del <b>sheriff</b>, mueres tú.', 'Los pasadizos conectan salas lejanas: solo los asesinos pueden usarlos.',
  'Sube de nivel jugando y desbloquea sombreros, máscaras, mascotas y efectos.', 'Las puertas cerradas atrapan a todos durante 12 segundos.',
  'No confíes en nadie que siempre "estaba haciendo misiones".', 'Puedes cambiar todas las teclas en <b>Ajustes › Controles</b>.',
];

// =====================================================================
// INICIO
// =====================================================================
startI18n();
applySaved(camera, renderer);
const vm = makeViewmodel(camera, S.color);
const lantern = new THREE.PointLight('#ffad5c', 13, 10, 1.4); lantern.castShadow = true; lantern.shadow.camera.far = 8; lantern.shadow.bias = -.004; lantern.shadow.radius = 3; scene.add(lantern);
const hemi = new THREE.HemisphereLight('#5a5f9a', '#1a0c0a', .3); scene.add(hemi);
let pool = [];
function buildPool() { pool.forEach(l => scene.remove(l)); pool = []; for (let i = 0; i < Q.lights; i++) { const l = new THREE.PointLight('#fff', 0, 10, 1.5); scene.add(l); pool.push(l); } lantern.castShadow = Q.shadows; lantern.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); lantern.shadow.map?.dispose(); lantern.shadow.map = null; dust.pts.visible = Q.preset !== 'bajo'; }
buildPool(); onQuality.push(buildPool);
const lineClear = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < .01) return true; for (const [x0, z0, x1, z1] of segs) { const sx = x1 - x0, sz = z1 - z0, den = dx * sz - dz * sx; if (Math.abs(den) < 1e-9) continue; const t = ((x0 - ax) * sz - (z0 - az) * sx) / den, u = ((x0 - ax) * dz - (z0 - az) * dx) / den; if (t > 0 && t < 1 && u >= 0 && u <= 1) return false; } return true; };
let botKit = null;
const now = () => performance.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frameWait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const K = a => keyLabel(S.keys[a]);

// =====================================================================
// ESTADO
// =====================================================================
const G = {
  mode: 'boot', conn: null, myId: null, room: null, role: null, mates: [], tasks: [], done: new Set(), dead: false, nImp: 1, settings: {},
  players: new Map(), bodies: new Map(), me: { x: LOBBY.spawn.x, z: LOBBY.spawn.z, ry: Math.PI, pitch: 0 }, blackout: false, killCdEnd: 0, sabCdEnd: 0,
  meeting: null, myVote: null, scare: null, killAnim: null, ventCd: 0, progress: 0, emergUsed: 0, lastMeeting: 0, locked: false,
  sab: null, fogK: 0, flickT: 0, tensionT: 0, myKills: 0, protect: null, revived: false, investigated: new Set(), hauntIdx: 0, hauntCd: 0, abilCd: 0,
  nextScare: 0, shadow: null, eyes: [], roll: 0, rejoin: null, reconnecting: false, tut: null, afterTut: null, myPet: null, practice: false,
};

const lookSrc = p => (p.disg != null && G.players.get(p.disg)) || p;
function guestFor(p) {
  if (p.c) return p.c;
  const L = lookSrc(p);
  p.c = makeGuest(L.color, L.name, L.mask ?? 0, { hat: L.cos?.hat || '' }); p.c.x = p.tx ?? LOBBY.spawn.x; p.c.z = p.tz ?? LOBBY.spawn.z; p.c.root.position.set(p.c.x, 0, p.c.z);
  if (p.cos?.pet) { p.pet = makePet(p.cos.pet); p.pet.position.set(p.c.x, 0, p.c.z); }
  tagColor(p); return p.c;
}
function dropGuest(p) { if (p.c) disposeGuest(p.c); p.c = null; if (p.pet) { scene.remove(p.pet); p.pet = null; } }
const tagColor = p => { if (!p.c?.label) return; p.c.label.material.color.set(G.role === 'impostor' && G.mates.includes(p.id) && p.id !== G.myId ? '#ff6070' : G.protect === p.id ? '#6fffb0' : '#ffffff'); };
const looks = p => [p.color, p.name, p.mask, p.cos?.hat, p.cos?.pet, p.disg].join('|');
function refreshGuest(p) { if (!p.c) return; const o = p.c, x = o.x, z = o.z, ry = o.ry, vis = o.root.visible; dropGuest(p); guestFor(p); p.c.x = x; p.c.z = z; p.c.ry = ry; p.c.root.position.set(x, 0, z); p.c.root.visible = vis; }
function syncPlayers(list) {
  const ids = new Set(list.map(p => p.id));
  for (const [id, p] of G.players) if (!ids.has(id)) { dropGuest(p); G.players.delete(id); dropPeer(id); }
  for (const info of list) {
    let p = G.players.get(info.id);
    if (!p) { p = { ...info, tx: info.x ?? LOBBY.spawn.x, tz: info.z ?? LOBBY.spawn.z, ry: info.ry ?? 0 }; G.players.set(info.id, p); }
    const before = looks(p);
    Object.assign(p, { name: info.name, color: info.color, mask: info.mask, bot: info.bot, cos: info.cos || {}, level: info.level || 1, offline: info.offline });
    if (G.mode === 'play' || G.mode === 'meeting' || G.mode === 'splash' || G.mode === 'eject') p.dead = !!info.dead;
    if (before !== looks(p) && p.c) dropGuest(p);
    if (info.id !== G.myId) guestFor(p); else dropGuest(p);
  }
  if (!G.conn?.local) syncPeers(G.settings?.voice === false ? [] : list.filter(p => !p.bot && !p.offline).map(p => p.id));
}
function refreshMyPet() { if (G.myPet) scene.remove(G.myPet); G.myPet = makePet(S.cos.pet); if (G.myPet) G.myPet.position.set(G.me.x, 0, G.me.z); }
refreshMyPet();

// =====================================================================
// ESCENAS ESPECIALES: revelación, expulsión, final
// =====================================================================
function stageScene(bg = '#000') {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(bg); sc.fog = new THREE.Fog(bg, 7, 22);
  const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .1, 80); sc.add(new THREE.HemisphereLight('#334', '#100', .3));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#160407', roughness: .35 })); floor.receiveShadow = true; sc.add(floor);
  const smokeG = new THREE.BufferGeometry(), sp = new Float32Array(160 * 3); for (let i = 0; i < 160; i++) { const a = rnd(0, 6.28), r = rnd(.8, 5); sp.set([Math.cos(a) * r, rnd(0, .6), Math.sin(a) * r], i * 3); } smokeG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sc.add(new THREE.Points(smokeG, new THREE.PointsMaterial({ size: 1.2, map: softDot, color: '#5a0610', transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending })));
  return { sc, cam, sp, smokeG, actors: [] };
}
const ST = { reveal: stageScene(), end: stageScene() };
const ej = (() => {
  const s = stageScene('#03040a'); s.sc.fog = new THREE.FogExp2('#05070f', .09);
  s.sc.add(new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0c100c', roughness: 1 })));
  const iron = new THREE.MeshStandardMaterial({ color: '#1a1a1e', metalness: .8, roughness: .5 });
  for (let i = -12; i <= 12; i++) { if (Math.abs(i) < 3) continue; const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 3, 6), iron); b.position.set(i * .3, 1.5, -3); s.sc.add(b); }
  for (const x of [-1.1, 1.1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.6, 4, .6), new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 1 })); p.position.set(x * 1.3, 2, -3); s.sc.add(p); }
  const moon = new THREE.DirectionalLight('#8ea8ff', 1.2); moon.position.set(-3, 6, 4); s.sc.add(moon);
  const back = new THREE.PointLight('#ff6a3a', 20, 12, 1.5); back.position.set(0, 2, 4); s.sc.add(back);
  s.cam.position.set(0, 1.7, 5.5); s.cam.lookAt(0, 1.2, -3); return s;
})();
function stageActors(st, list, spacing = 1.5) {
  st.actors.forEach(a => disposeGuest(a)); st.actors = [];
  const n = list.length; list.forEach((p, i) => { const a = makeGuest(p.color, '', p.mask ?? 0, { tag: false, parent: st.sc, hat: p.cos?.hat || '' }); a.x = (i - (n - 1) / 2) * spacing; a.z = -Math.abs(i - (n - 1) / 2) * .5; a.root.position.set(a.x, 0, a.z); if (p.eyes) a.eyes.forEach(e => e.visible = true); if (p.knife) { a.knife.visible = true; a.arms[0].rotation.x = -.6; a.attack = true; } st.actors.push(a); });
  st.light?.parent?.remove(st.light);
  st.light = new THREE.SpotLight(list.color || '#ff3040', 60, 16, .6, .6, 1); st.light.position.set(0, 7, 3); st.light.target.position.set(0, .8, 0); st.sc.add(st.light, st.light.target);
}

// =====================================================================
// INTRO Y PANTALLA DE CARGA
// =====================================================================
let tipI = 0, tipTimer = null;
function showLoading(on) {
  const l = $('loading');
  if (on) {
    l.classList.remove('hide'); l.style.opacity = 1; $('lBar').style.width = '0%';
    if (!$('drips').children.length) for (let i = 0; i < 16; i++) { const d = document.createElement('i'); d.style.left = rnd(2, 98) + '%'; d.style.animationDelay = rnd(0, 3) + 's'; d.style.width = rnd(3, 8) + 'px'; $('drips').append(d); }
    const tip = () => { $('lTip').style.opacity = 0; setTimeout(() => { $('lTip').innerHTML = '<span class="lt">CONSEJO</span>' + TIPS[tipI++ % TIPS.length]; $('lTip').style.opacity = 1; }, 250); };
    tipI = Math.random() * TIPS.length | 0; tip(); clearInterval(tipTimer); tipTimer = setInterval(tip, 4000);
  } else { clearInterval(tipTimer); l.style.opacity = 0; setTimeout(() => l.classList.add('hide'), 800); }
}
const setBar = (p, txt) => { $('lBar').style.width = p + '%'; if (txt) $('lText').textContent = txt.toUpperCase(); };
async function boot() {
  // ORLANDY.DEV PRESENTA
  await new Promise(res => { let done = false; const fin = () => { if (done) return; done = true; removeEventListener('keydown', fin); $('intro').removeEventListener('click', fin); res(); }; setTimeout(fin, 3600); addEventListener('keydown', fin); $('intro').addEventListener('click', fin); });
  showLoading(true); $('intro').style.opacity = 0; setTimeout(() => $('intro').classList.add('hide'), 1000);
  const t0 = now();
  setBar(8, 'Abriendo el portón'); await frameWait(); buildLobbyArea();
  setBar(35, 'Levantando ' + MAPS[S.lastMap || 'mansion'].name); await frameWait(); buildMap(S.lastMap || 'mansion'); afterMapBuilt();
  setBar(52, 'Cargando texturas HD'); await hdReady();
  setBar(70, 'Preparando las sombras'); await frameWait(); try { renderer.compile(scene, camera); } catch { }
  setBar(88, 'Afinando los gritos'); await sleep(Math.max(0, 2800 - (now() - t0)));
  setBar(100, 'Listo… si te atreves'); await sleep(500);
  showLoading(false); setMode('menu'); $('menu').classList.remove('hide'); drawProfile();
  if (Q_.get('updated')) setTimeout(() => toast(`Juego actualizado a la última versión (${Q_.get('updated')} archivos nuevos).`, 5000), 800);
}
async function ensureMap(id) {
  if (builtMap === id) return;
  showLoading(true); setBar(15, 'Viajando a ' + MAPS[id].name); await frameWait();
  buildMap(id); afterMapBuilt(); setBar(45, 'Cargando texturas HD'); await hdReady(); setBar(70, 'Encendiendo las velas'); await frameWait();
  warmUp(); setBar(100, MAPS[id].name); await sleep(700); showLoading(false);
}
let fluoMeshes = [];
// superficie bajo los pies (para el sonido de los pasos) y eco de cada lugar
const surfAt = (x, z) => { if (G.mode === 'lobby' || G.mode === 'menu') return 'dirt'; const r = roomAt(x, z); return r ? SURF[r.floor] || 'wood' : 'dirt'; };
function verbKind(r, outside) {
  if (outside || !r) return 'outside';
  if (r.wall === 'tent') return 'tent';
  if (r.wall === 'tile' && /tiles/.test(r.floor)) return 'tiled';
  if (r.floor === 'stone' || r.wall === 'brick') return 'stone';
  const area = r.rects.reduce((a, [x0, z0, x1, z1]) => a + (x1 - x0) * (z1 - z0), 0);
  return area > 300 ? 'hall' : r.wall === 'tile' ? 'tiled' : 'room';
}
// precarga shaders y texturas en la GPU para que no haya tirones la primera vez que se ve algo
function warmUp() {
  // los sustos y la cinemática crean personajes en plena partida: se compilan ahora para que no haya tirón luego
  try { const g = makeGuest('#08080a', '', 0, { tag: false, lantern: false, keepHole: true }); g.eyes.forEach(e => e.visible = true); g.knife.visible = true; g.root.position.set(camera.position.x, 0, camera.position.z); renderer.compile(scene, camera); disposeGuest(g); } catch { }
  setTimeout(() => { try { can3D(); } catch { } }, 2500); // el visor de las misiones 3D se prepara en segundo plano
  try { chunks.forEach(m => m.visible = true); renderer.compile(scene, camera);
    const seen = new Set(); scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'metalnessMap', 'aoMap']) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); renderer.initTexture(t); } } }); } catch { }
}
function afterMapBuilt() { fluoMeshes = []; mapRoot?.traverse(o => { if (o.userData.fluo) fluoMeshes.push(o); }); fireFx.on = [false, false]; S.lastMap = MAP.id; save(); }

// =====================================================================
// MENÚ
// =====================================================================
const subs = ['online', 'practice', 'custom', 'gameSet'];
const showSub = id => { subs.forEach(s => $(s).classList.toggle('hide', s !== id)); SFX.click(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.sub').classList.add('hide'); SFX.click(); drawProfile(); if (G.mode === 'lobby') lockSoon(); });
function needTutorial(then) { if (S.tutorialDone) return false; G.afterTut = then; toast('Primera vez: un tutorial corto para aprender a jugar (puedes saltarlo).', 4500); startPractice({ tutorial: true }); return true; }
$('mOnline').onclick = () => { initAudio(); setMusic('menu'); if (needTutorial('online')) return; openOnline(); };
$('mPractice').onclick = () => { initAudio(); setMusic('menu'); if (needTutorial('practice')) return; openPractice(); };
$('mTutorial').onclick = () => { initAudio(); G.afterTut = null; startPractice({ tutorial: true }); };
$('mCustom').onclick = () => { initAudio(); setMusic('menu'); openCustom(); };
$('mSettings').onclick = () => { initAudio(); setMusic('menu'); openSettings(camera, { inGame: false, onClose: () => { } }); };
$('mQuit').onclick = () => { if (IS_APP) window.close(); else toast('Cierra la pestaña para salir.'); };
if (!IS_APP) $('mQuit').classList.add('hide');
document.querySelectorAll('.btn, .act, .sq').forEach(b => b.addEventListener('mouseenter', () => SFX.hover()));

function drawProfile() {
  const xp = S.profile.xp, l = levelOf(xp), a = xpFor(l), b = xpFor(l + 1);
  $('pName').textContent = S.name || 'Jugador'; $('pLv').textContent = `NIVEL ${l} · ${xp - a}/${b - a} XP`; $('pXp').style.width = ((xp - a) / (b - a) * 100) + '%';
  $('pGames').textContent = S.profile.games + ' partidas'; $('pWins').textContent = S.profile.wins + ' victorias'; $('pKills').textContent = S.profile.kills + ' asesinatos';
}
// mini-mapas para elegir mapa
function mapCards(el, sel, onPick, disabled = false) {
  el.innerHTML = MAP_LIST.map(m => `<button class="mapc ${m.id === sel ? 'sel' : ''}" data-m="${m.id}" ${disabled ? 'disabled' : ''}><canvas width="240" height="110"></canvas><div>${m.name}<small>${m.desc}</small></div></button>`).join('');
  el.querySelectorAll('.mapc').forEach(b => { miniMap(b.querySelector('canvas'), MAPS[b.dataset.m]); b.onclick = () => { if (disabled) return; SFX.click(); onPick(b.dataset.m); }; });
}
function miniMap(c, m) {
  const g = c.getContext('2d'), s = Math.min((c.width - 10) / m.W, (c.height - 10) / m.H), ox = (c.width - m.W * s) / 2, oz = (c.height - m.H * s) / 2;
  g.fillStyle = '#0a0708'; g.fillRect(0, 0, c.width, c.height);
  for (const r of m.ROOMS) for (const [x0, z0, x1, z1] of r.rects) { g.fillStyle = r.meeting ? '#5a1420' : r.open ? '#1f2a1c' : r.corridor ? '#2a1c20' : '#3a2c30'; g.fillRect(ox + x0 * s, oz + z0 * s, (x1 - x0) * s, (z1 - z0) * s); g.strokeStyle = 'rgba(214,178,94,.35)'; g.strokeRect(ox + x0 * s + .5, oz + z0 * s + .5, (x1 - x0) * s - 1, (z1 - z0) * s - 1); }
}
// ---------------- Solitario (contra bots): mapa y rol al azar ----------------
let soloDiff = S.soloDiff || 'normal';
function openPractice() { showSub('practice'); document.querySelectorAll('#prDiff button').forEach(x => x.classList.toggle('sel', x.dataset.d === soloDiff)); }
document.querySelectorAll('#prDiff button').forEach(b => b.onclick = () => { soloDiff = S.soloDiff = b.dataset.d; save(); document.querySelectorAll('#prDiff button').forEach(x => x.classList.toggle('sel', x === b)); SFX.click(); });
$('prGo').onclick = () => { $('practice').classList.add('hide'); startPractice(); };
function startPractice({ tutorial = false } = {}) {
  initAudio(); myName(); closeConn(); subs.forEach(s => $(s).classList.add('hide'));
  if (!botKit) botKit = createBotKit({ colliders, lineClear, mapReady: () => builtMap });
  G.practice = true; G.tut = tutorial ? { step: 0, start: null, map: false } : null;
  G.conn = new LocalConn(onMsg, { name: S.name, color: S.color, mask: S.mask, cos: S.cos, level: levelOf(S.profile.xp), role: tutorial ? 'crew' : (window.__soloRole || 'random'), map: tutorial ? 'mansion' : (window.__soloMap || null), diff: tutorial ? 'facil' : soloDiff }, botKit);
  setTimeout(() => { if (tutorial) Object.assign(G.conn.room.settings, { killCd: 60, tasks: 4 }); G.conn?.send({ t: 'start' }); }, 400);
}
// ---------------- Online ----------------
function defaultServer() {
  if (location.protocol.startsWith('http') && !IS_APP && location.port) return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  return S.srv === 'lan' ? 'ws://localhost:3000' : S.srv === 'custom' && S.server ? S.server : ONLINE_URL;
}
function drawSrv() { document.querySelectorAll('#srvSeg button').forEach(b => b.classList.toggle('sel', b.dataset.s === S.srv)); $('serverInp').value = defaultServer(); $('serverInp').readOnly = S.srv !== 'custom'; $('lanInfo').innerHTML = S.srv === 'lan' && LAN_IP ? `Tu PC es el servidor. Tus amigos en tu misma WiFi eligen <b>✎ Otro</b> y escriben <b style="color:var(--gold)">ws://${LAN_IP}:3000</b>` : S.srv === 'online' ? 'Servidor en internet: juega con amigos desde cualquier lugar.' : ''; }
document.querySelectorAll('#srvSeg button').forEach(b => b.onclick = () => { S.srv = b.dataset.s; save(); drawSrv(); SFX.click(); closeConn(); listRooms(); });
if (!LAN_IP) document.querySelector('#srvSeg [data-s=lan]').classList.add('hide');
drawSrv();
$('serverInp').onchange = e => { S.server = e.target.value.trim(); save(); };
const myName = () => (S.name = ($('nameInp').value || S.name || '').trim().slice(0, 14) || 'Jugador' + (Math.random() * 90 + 10 | 0), save(), S.name);
let pubRoom = true, listTimer = null;
document.querySelectorAll('#onTabs button').forEach(b => b.onclick = () => { document.querySelectorAll('#onTabs button').forEach(x => x.classList.toggle('sel', x === b)); ['pub', 'new', 'code'].forEach(t => $('on' + t[0].toUpperCase() + t.slice(1)).classList.toggle('hide', t !== b.dataset.t)); SFX.click(); });
document.querySelectorAll('#pubSeg button').forEach(b => b.onclick = () => { pubRoom = b.dataset.p === '1'; document.querySelectorAll('#pubSeg button').forEach(x => x.classList.toggle('sel', x === b)); SFX.click(); });
function openOnline() {
  showSub('online'); $('nameInp').value = S.name; $('onErr').textContent = ''; listRooms();
  clearInterval(listTimer); listTimer = setInterval(() => { if ($('online').classList.contains('hide')) return clearInterval(listTimer); G.conn?.send({ t: 'list' }); }, 4000);
}
$('refreshBtn').onclick = () => listRooms();
async function connect() {
  if (G.conn && !G.conn.local && G.conn.ws.readyState === 1) return G.conn;
  closeConn(); const url = $('serverInp').value.trim() || defaultServer();
  const c = new OnlineConn(url, onMsg, onDisconnect); G.conn = c; V.send = m => c.send(m);
  try { await Promise.race([c.ready, sleep(45000).then(() => { throw 0; })]); } catch { if (G.conn === c) closeConn(); throw new Error('no'); }
  return c;
}
if (!S.cid) { S.cid = Math.random().toString(36).slice(2) + Date.now().toString(36); save(); }
const hello = () => ({ t: 'hello', name: S.name, color: S.color, mask: S.mask, cos: S.cos, level: levelOf(S.profile.xp), cid: S.cid });
async function listRooms() {
  $('roomList').innerHTML = '<div class="empty">Buscando partidas… (el servidor puede tardar ~40 s en despertar)</div>';
  try { const c = await connect(); c.send({ t: 'list' }); } catch { $('roomList').innerHTML = `<div class="empty">${location.protocol.startsWith('http') && !IS_APP && !location.port ? 'En esta vista previa solo funciona el Modo Práctica. Para jugar online usa el juego descargado.' : 'No se pudo conectar al servidor. Toca ACTUALIZAR para intentarlo otra vez.'}</div>`; }
}
function drawRoomList(rooms) {
  if (!rooms.length) { $('roomList').innerHTML = '<div class="empty">No hay partidas públicas ahora mismo.<br>¡Crea una en la pestaña <b>Crear sala</b>!</div>'; return; }
  $('roomList').innerHTML = rooms.map(r => `<div class="rr"><b>${esc(r.code)}</b><div class="g"><span>Sala de ${esc(r.host)}</span>${esc(r.map || '')} · ${r.players}/12 jugadores · ${r.impostors} asesino${r.impostors > 1 ? 's' : ''}</div><button class="btn" data-code="${esc(r.code)}" style="padding:9px 14px;font-size:12px">UNIRSE</button></div>`).join('');
  $('roomList').querySelectorAll('[data-code]').forEach(b => b.onclick = () => goOnline(c => c.send({ t: 'join', code: b.dataset.code })));
}
$('createBtn').onclick = () => goOnline(c => c.send({ t: 'create', public: pubRoom, map: S.lastMap || 'mansion' }));
$('joinBtn').onclick = () => { const code = $('codeInp').value.trim().toUpperCase(); if (code.length < 4) return $('onErr').textContent = 'Escribe el código de la sala.'; goOnline(c => c.send({ t: 'join', code })); };
$('codeInp').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('joinBtn').click(); };
$('nameInp').onkeydown = e => e.stopPropagation();
async function goOnline(then) {
  initAudio(); myName(); $('onErr').textContent = 'Conectando…';
  let c; try { c = await connect(); } catch { $('onErr').textContent = 'No se pudo conectar. Si es el servidor online, puede tardar ~40 s en despertar: inténtalo otra vez.'; return; }
  G.practice = false;
  if (V.status !== 'on') { $('onErr').textContent = 'Activando micrófono…'; const ok = await Promise.race([getMic(S.micDevice), sleep(8000).then(() => false)]); if (!ok) toast('Sin micrófono: podrás oír a los demás, pero no hablar. Actívalo en Ajustes › Micrófono.', 5000); }
  $('onErr').textContent = ''; c.send(hello()); then(c);
}
function closeConn() { if (G.conn) { G.conn.close(); G.conn = null; } dropAll(); }
function onDisconnect() {
  if (G.mode === 'menu' || G.mode === 'boot') { G.conn = null; return; }
  reconnect();
}
// ---------------- Reconexión ----------------
async function reconnect() {
  if (G.reconnecting) return;
  if (!G.rejoin || !G.conn || G.conn.local) { toast('Se perdió la conexión con el servidor.', 4000); return backToMenu(); }
  G.reconnecting = true; $('reconn').classList.remove('hide'); unlock(); dropAll();
  const t0 = now(), c = G.conn;
  while (G.reconnecting && now() - t0 < 60000) {
    try { await Promise.race([c.reopen(), sleep(8000).then(() => { throw 0; })]); c.send(hello()); c.send({ t: 'rejoin', code: G.rejoin.code, token: G.rejoin.token }); return; }
    catch { await sleep(2000); }
  }
  if (G.reconnecting) { G.reconnecting = false; $('reconn').classList.add('hide'); toast('No se pudo volver a conectar.', 4000); backToMenu(); }
}
$('reconnCancel').onclick = () => { G.reconnecting = false; $('reconn').classList.add('hide'); backToMenu(); };

function backToMenu() {
  closeConn(); closeTask(true); closeSettings(); unlock(); G.reconnecting = false; $('reconn').classList.add('hide');
  G.players.forEach(p => dropGuest(p)); G.players.clear(); clearBodies(); clearSab(); clearScares(); clearFx(); clearBatts(); $('battHud').classList.add('hide');
  G.dead = false; G.role = null; G.scare = null; G.killAnim = null; G.room = null; G.rejoin = null; G.practice = false; endTutorial(false);
  document.body.classList.remove('cine'); if (Grade.live) { Grade.live.ghost.value = 0; Grade.live.danger.value = 0; }
  ['meeting', 'splash', 'ejectT', 'reveal', 'endT', 'lbChat', 'ghostTag', 'clue', 'sabMenu', 'mapUI', 'scare'].forEach(id => $(id).classList.add('hide')); $('dead').classList.remove('on'); clearInterval(meetTimer);
  setMode('menu'); setMusic('menu'); $('menu').classList.remove('hide'); drawProfile(); TOUR.shots = null; $('veil').style.opacity = 0;
  if (G.afterTut && S.tutorialDone) { const a = G.afterTut; G.afterTut = null; setTimeout(() => a === 'online' ? openOnline() : openPractice(), 300); }
}

// ---------------- Personalizar ----------------
function openCustom() {
  showSub('custom'); $('cName').value = S.name; const lvl = levelOf(S.profile.xp);
  $('cLvl').textContent = `Nivel ${lvl} — sube de nivel jugando para desbloquear más cosas.`;
  const taken = G.room ? G.room.players.filter(p => p.id !== G.myId).map(p => p.color) : [];
  $('cColors').innerHTML = COLORS.map(c => `<div class="sw ${c === S.color ? 'sel' : ''} ${taken.includes(c) ? 'taken' : ''}" data-c="${c}" style="background:${c}"></div>`).join('');
  $('cColors').querySelectorAll('.sw').forEach(d => d.onclick = () => { if (d.classList.contains('taken')) return; S.color = d.dataset.c; save(); vm.setColor(S.color); sendLook(); openCustom(); });
  const grid = (el, items, cur, set) => { el.innerHTML = items.map(([v, n, l]) => `<div class="mk ${v === cur ? 'sel' : ''} ${l > lvl ? 'lock' : ''}" data-v="${v}" data-lv="${l}">${n}</div>`).join(''); el.querySelectorAll('.mk').forEach(d => d.onclick = () => { if (d.classList.contains('lock')) { SFX.bad(); return toast(`Se desbloquea en el nivel ${d.dataset.lv}.`); } set(d.dataset.v); save(); sendLook(); openCustom(); }); };
  grid($('cMasks'), UNLOCKS.mask.map(([n, l], i) => [String(i), n, l]), String(S.mask), v => S.mask = +v);
  grid($('cHats'), UNLOCKS.hat, S.cos.hat, v => S.cos.hat = v);
  grid($('cPets'), UNLOCKS.pet, S.cos.pet, v => { S.cos.pet = v; refreshMyPet(); });
  grid($('cKill'), UNLOCKS.kill, S.cos.kill, v => S.cos.kill = v);
  grid($('cFx'), UNLOCKS.fx, S.cos.fx, v => S.cos.fx = v);
  $('cName').onkeydown = e => e.stopPropagation();
  $('cName').onchange = e => { S.name = e.target.value.trim().slice(0, 14) || S.name; save(); G.conn?.send({ t: 'name', name: S.name }); drawProfile(); };
}
const sendLook = () => G.conn?.send({ t: 'color', color: S.color, mask: S.mask, cos: S.cos });

// =====================================================================
// MENSAJES DEL SERVIDOR
// =====================================================================
function onMsg(m) {
  switch (m.t) {
    case 'welcome': G.myId = V.myId = m.id; break;
    case 'error': $('onErr').textContent = m.msg; toast(m.msg, 3500); break;
    case 'list': drawRoomList(m.rooms); break;
    case 'joined': G.rejoin = { code: m.code, token: m.token }; break;
    case 'room': onRoom(m); break;
    case 'start': onStart(m); break;
    case 'resync': onResync(m); break;
    case 'rejoinFail': G.reconnecting = false; $('reconn').classList.add('hide'); if (G.mode === 'lobby' && G.room) { G.conn.send({ t: 'join', code: G.room.code }); toast('Reconectado a la sala.'); } else { toast('La partida ya no existe.', 4000); backToMenu(); } break;
    case 's': { let tn = performance.now(); if (m.ts != null) { const o = tn - m.ts; G.tsOff = G.tsOff == null || o < G.tsOff || o - G.tsOff > 1000 ? o : G.tsOff + (o - G.tsOff) * .01; tn = m.ts + G.tsOff; } for (const [id, x, z, ry, mv, sn, dead] of m.p) { if (id === G.myId) continue; const p = G.players.get(id); if (!p) continue; pushSnap(p, tn, x, z, ry); p.tx = x; p.tz = z; p.ry = ry; p.mv = mv; p.sn = sn; if (dead) p.dead = true; } EX.X.hbS = m.hb || 0; EX.X.scared = m.sc || []; if (m.b) EX.onBodyPos(m.b); break; }
    case 'pos': G.me.x = m.x; G.me.z = m.z; break;
    case 'progress': G.progress = m.total ? m.done / m.total : 0; $('tBar').style.width = G.progress * 100 + '%'; break;
    case 'killed': onKilled(m); break;
    case 'revived': onRevived(m); break;
    case 'protected': G.protect = m.id; toast(`Proteges a ${m.name}. Si lo matan, ve a su cuerpo y pulsa ${K('ability')} para revivirlo.`, 5000); SFX.ok(); G.players.forEach(tagColor); break;
    case 'clue': showClue(m); break;
    case 'haunt': onHaunt(m); break;
    case 'meeting': onMeeting(m); break;
    case 'voted': { const c = document.querySelector(`.vc[data-id="${m.id}"]`); if (c && !c.querySelector('.voted')) c.insertAdjacentHTML('beforeend', '<span class="voted">VOTÓ</span>'); SFX.vote(); break; }
    case 'chat': addChat(m); break;
    case 'meetingEnd': onMeetingEnd(m); break;
    case 'resume': onResume(m); break;
    case 'sabotage': onSab(m); break;
    case 'left': { const p = G.players.get(m.id); if (p) dropGuest(p); G.players.delete(m.id); dropPeer(m.id); if (G.mode !== 'menu') toast(`${m.name} salió de la partida.`); break; }
    case 'offline': if (m.id !== G.myId) toast(`${m.name} perdió la conexión… (tiene 60 s para volver)`); break;
    case 'online': if (m.id !== G.myId) toast(`${m.name} volvió a la partida.`); break;
    case 'over': onOver(m); break;
    case 'rtc': onSignal(m.from, m.data); break;
    case 'drag': EX.onDrag(m); break;
    case 'hidden': EX.onHidden(m); break;
    case 'closet': EX.onCloset(m); break;
    case 'lantern': EX.onLantern(m); break;
    case 'cams': EX.onCams(m); break;
    case 'watch': EX.X.watchers = m.n; break;
    case 'disguise': EX.onDisguise(m); break;
    case 'shot': EX.onShot(m); if (m.by === G.myId) renderTasks(); break;
    case 'pulse': EX.onPulse(m); break;
    case 'interro': SFX.clue(); toast(m.near ? `🔎 ${m.name} SÍ estuvo cerca de un muerto desde la última reunión…` : m.any ? `🔎 ${m.name} no estuvo cerca de ningún muerto.` : `🔎 ${m.name}: todavía no ha muerto nadie esta ronda.`, 7000); G.notes.push(`Interrogué a ${m.name}: ${m.near ? 'estuvo cerca de un muerto' : 'no estuvo cerca de ningún muerto'}.`); renderTasks(); break;
    case 'alarms': G.alarms = m.list; drawAlarmMarks(); renderTasks(); toast(`🔔 Alarma colocada (${m.list.length}/2). Te avisará cuando alguien pase.`, 3500); break;
    case 'alarm': { const r = roomAt(m.x, m.z); SFX.bell(); toast(`🔔 ¡Tu alarma sonó en ${r?.name || 'el exterior'}! Alguien pasó por ahí.`, 5000); G.notes.push(`Mi alarma sonó en ${r?.name || 'el exterior'}.`); break; }
    case 'pairNeed': if (G.done.has(m.id)) { G.done.delete(m.id); renderTasks(); } toast('👥 Esa misión es en pareja: necesitas a alguien a tu lado.', 4000); SFX.bad(); break;
    case 'batt': if (m.taken) { const o = battMeshes.get(m.id); if (o) scene.remove(o); battMeshes.delete(m.id); } else addBatt(m); break;
    case 'inv': G.inv = m.n; if (m.picked) { sfx1('pickup', .8); toast(`🔋 Pila recogida (${m.n}/2). Cámbiala en la mesa de faroles (${MAP.STATION?.room || ''}).`, 4000); } if (m.full) toast('Ya llevas 2 pilas: no te caben más.'); if (m.charged) { G.battery = 1; battWarn = 1; toast('🔦 ¡Farol con pila nueva!', 2500); } renderTasks(); break;
    case 'mapvote': onMapVote(m); break;
    case 'mapvotes': drawMapVote(m.counts, m.n); break;
    case 'mapchosen': onMapChosen(m); break;
    case 'mapvoteCancel': $('mapVote').classList.add('hide'); toast('Se canceló: quedan menos de 3 jugadores.', 4000); if (G.mode === 'lobby') lockSoon(); break;
    case 'kicked': G.rejoin = null; backToMenu(); toast('El anfitrión te expulsó de la sala.', 5000); break;
  }
}
function onRoom(m) {
  G.room = m; G.settings = m.settings;
  syncPlayers(m.players);
  if (m.state === 'lobby' && (G.mode === 'menu' || G.mode === 'over') && !G.conn?.local) enterLobby();
  if (G.mode === 'lobby') drawLobby();
}
function enterLobby() {
  subs.forEach(s => $(s).classList.add('hide')); $('menu').classList.add('hide'); $('endT').classList.add('hide');
  clearBodies(); clearSab(); clearScares(); clearBatts(); G.dead = false; G.role = null; G.mates = []; G.protect = null; vm.setColor(S.color); if (Grade.live) Grade.live.ghost.value = 0; $('ghostTag').classList.add('hide'); $('clue').classList.add('hide');
  G.players.forEach(p => { p.dead = false; if (p.c) { setGhost(p.c, false); resetPose(p.c); p.c.root.visible = true; } tagColor(p); });
  const me = G.room.players.findIndex(p => p.id === G.myId);
  G.me.x = LOBBY.spawn.x + (me % 4 - 1.5) * 1.6; G.me.z = LOBBY.spawn.z + Math.floor(me / 4) * 1.2; G.me.ry = Math.PI; G.me.pitch = 0;
  setMode('lobby'); setMusic('menu'); drawLobby();
  if (!G.conn?.local) { toast('Pasa el código a tus amigos. El libro de visitas cambia tu aspecto y el tablón, la partida.', 5000); lockSoon(); }
}
function drawLobby() {
  const r = G.room; if (!r) return; const host = r.host === G.myId, s = r.settings;
  $('lbCodeT').textContent = r.code; $('lbCount').textContent = `${r.players.length}/${s.maxPlayers || 20}`; $('lbMap').textContent = 'Se vota al empezar'; $('lbPub').textContent = s.public ? '🌍 Pública' : '🔒 Privada';
  $('lbPlayers').innerHTML = r.players.map(p => `<div class="pl" data-id="${p.id}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.id === G.myId ? ' <span style="color:var(--mut)">(tú)</span>' : ''} <span class="lvl">Nv ${p.level || 1}</span><span class="spk">🔊</span>${p.id === r.host ? '<span class="host">👑</span>' : ''}${host && p.id !== G.myId && !p.bot ? `<button class="kick" data-kick="${p.id}" title="Expulsar">✖</button>` : ''}</div>`).join('');
  $('lbPlayers').querySelectorAll('[data-kick]').forEach(b => b.onclick = () => { if (b.classList.contains('sure')) { G.conn.send({ t: 'kick', id: +b.dataset.kick }); SFX.bad(); } else { b.classList.add('sure'); b.textContent = '¿Expulsar?'; setTimeout(() => { b.classList.remove('sure'); b.textContent = '✖'; }, 3000); } });
  $('lbStart').classList.toggle('hide', !host); $('lbWait').classList.toggle('hide', host); $('lbStart').disabled = r.players.length < 3;
  $('lbStart').textContent = r.players.length < 3 ? `EMPEZAR (mín. 3)` : 'EMPEZAR';
  drawBoard(T('PRÓXIMA PARTIDA'), T('Mapa: se vota'), [`Jugadores: ${r.players.length}/${s.maxPlayers || 20}`, `Asesinos: ${Math.min(s.impostors, Math.max(1, Math.floor((r.players.length - 1) / 2)))}`, `Debate ${s.discussion} s · Voto ${s.voting} s`, `Misiones: ${s.tasks}`, `Roles: ${[s.sheriff && 'Sheriff', s.doctor && 'Doctor', s.detective && 'Detective', s.engineer && 'Ingeniero'].filter(Boolean).join(', ') || 'ninguno'}`, `Sala ${s.public ? 'pública' : 'privada'} · ${r.code}`].map(T));
  if (!$('gameSet').classList.contains('hide')) drawGameSet();
}
$('lbCode').onclick = async () => { const code = G.room?.code; try { await navigator.clipboard.writeText(code); $('lbCopy').textContent = '¡copiado!'; } catch { $('lbCopy').textContent = code; } setTimeout(() => $('lbCopy').textContent = 'clic para copiar', 2500); };
$('lbStart').onclick = () => G.conn?.send({ t: 'start' });
$('lbLeave').onclick = () => { G.conn?.send({ t: 'leave' }); backToMenu(); };
$('lbCustom').onclick = () => { unlock(); openCustom(); };
$('lbGame').onclick = () => { unlock(); showSub('gameSet'); drawGameSet(); };
$('lbChatBtn').onclick = () => { $('lbChat').classList.toggle('hide'); if (!$('lbChat').classList.contains('hide')) { unlock(); $('lbInp').focus(); } };
$('tcInp').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.value.trim()) G.conn?.send({ t: 'chat', text: e.target.value.trim(), team: true }); if (e.key === 'Enter' || e.key === 'Escape') { e.target.value = ''; e.target.blur(); $('teamChat').classList.remove('open'); lockSoon(); } };
$('lbInp').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.value.trim()) { G.conn?.send({ t: 'chat', text: e.target.value.trim() }); e.target.value = ''; } if (e.key === 'Escape') { e.target.blur(); $('lbChat').classList.add('hide'); lockSoon(); } };
const GS = [['maxPlayers', 'Máximo de jugadores', 3, 20, 1, v => v], ['impostors', 'Asesinos', 1, 4, 1, v => v], ['discussion', 'Segundos para hablar', 0, 120, 5, v => v + ' s'], ['voting', 'Segundos para votar', 15, 180, 5, v => v + ' s'], ['killCd', 'Tiempo entre muertes', 10, 60, 2.5, v => v + ' s'], ['tasks', 'Misiones por jugador', 2, 12, 1, v => v], ['speed', 'Velocidad', .75, 1.5, .05, v => v.toFixed(2) + 'x'], ['emergencies', 'Reuniones de emergencia', 0, 3, 1, v => v]];
function drawGameSet() {
  const s = G.room.settings, host = G.room.host === G.myId; const box = $('gsRows'); box.innerHTML = '';
  const n = G.room.players.length, rec = n <= 5 ? 1 : n <= 10 ? 2 : n <= 15 ? 3 : 4;
  $('gsRec').textContent = `Recomendado: ${rec} asesino(s) para ${n} jugador(es). El mapa lo votan todos al empezar.`;
  for (const [k, label, a, b, st, f] of GS) { const r = document.createElement('div'); r.className = 'srow'; r.innerHTML = `<div>${label}</div><input type="range" min="${a}" max="${b}" step="${st}" value="${s[k]}" ${host ? '' : 'disabled'}><div class="v">${f(s[k])}</div>`; const i = r.querySelector('input'); i.oninput = () => r.querySelector('.v').textContent = f(+i.value); i.onchange = () => G.conn.send({ t: 'settings', s: { [k]: +i.value } }); box.append(r); }
  for (const [k, label] of [['battery', 'Batería del farol (hay que buscar pilas)'], ['voice', 'Chat de voz'], ['voiceProx', 'Voz por cercanía (si no, se oye a todos)'], ['sheriff', 'Sheriff (5+ jugadores)'], ['doctor', 'Doctor (4+ jugadores)'], ['detective', 'Detective (4+ jugadores)'], ['engineer', 'Ingeniero (4+ jugadores)'], ['heartbeat', 'Latido del corazón'], ['confirm', 'Revelar si el expulsado era asesino'], ['public', 'Sala pública (aparece en la lista)']]) { const r = document.createElement('div'); r.className = 'srow'; r.innerHTML = `<div>${label}</div><div><button class="tog ${s[k] ? 'on' : ''}" ${host ? '' : 'disabled'}></button></div><div></div>`; r.querySelector('button').onclick = () => host && G.conn.send({ t: 'settings', s: { [k]: !s[k] } }); box.append(r); }
  if (!host) box.insertAdjacentHTML('afterbegin', '<p style="color:var(--mut);font-size:13px">Solo el anfitrión 👑 puede cambiar los ajustes.</p>');
}

// =====================================================================
// INICIO DE PARTIDA Y REVELACIÓN
// =====================================================================
let revealT = 0;
function resetRound(m) {
  G.role = m.role; G.mates = m.mates; G.tasks = m.tasks; G.done = new Set(m.done || []); G.dead = false; G.nImp = m.nImp; G.settings = m.settings;
  G.killCdEnd = now() + (m.settings.killCd + 4) * 1000; G.sabCdEnd = now() + 15000; G.emergUsed = 0; G.lastMeeting = now(); G.progress = 0;
  G.myKills = 0; G.protect = null; G.revived = false; G.investigated = new Set(); G.interUsed = false; G.alarms = []; G.alarmCd = 0; G.notes = []; clearAlarmMarks(); G.battery = 1; battWarn = 1; G.inv = m.me?.inv || 0; setBatts(m.batts); G.hauntCd = 0; G.tensionT = 0; G.nextScare = now() + rnd(25000, 45000);
  clearBodies(); clearSab(); clearScares(); clearFx(); $('clue').classList.add('hide'); vm.setColor(S.color); EX.resetExtras(); G.players.forEach(p => { if (p.disg != null) { p.disg = null; refreshGuest(p); } });
}
async function onStart(m) {
  $('mapVote').classList.add('hide'); clearInterval(mvTimer);
  closeTask(true); subs.forEach(s => $(s).classList.add('hide')); $('menu').classList.add('hide'); unlock();
  resetRound(m); setMode('x'); setMusic('none');
  await ensureMap(m.settings.map);
  syncPlayers(m.players);
  for (const info of m.players) { const p = G.players.get(info.id); if (!p) continue; p.dead = false; p.tx = info.x; p.tz = info.z; p.ry = info.ry; if (p.c) { setGhost(p.c, false); resetPose(p.c); p.c.x = info.x; p.c.z = info.z; p.c.ry = info.ry; p.c.root.visible = true; } tagColor(p); if (info.id === G.myId) { G.me.x = info.x; G.me.z = info.z; G.me.ry = info.ry; G.me.pitch = -.1; } }
  // revelación del rol
  const mine = m.players.find(p => p.id === G.myId);
  const team = G.role === 'impostor' ? m.players.filter(p => G.mates.includes(p.id)) : m.players;
  const arr = [mine, ...team.filter(p => p.id !== G.myId)].slice(0, 7).map(p => ({ ...p, eyes: G.role === 'impostor', knife: G.role === 'impostor' && p.id === G.myId }));
  const mid = Math.floor(arr.length / 2); [arr[0], arr[mid]] = [arr[mid], arr[0]];
  arr.color = ROLE[G.role][1]; stageActors(ST.reveal, arr);
  const [name, col] = ROLE[G.role];
  $('revWho').textContent = name; $('revWho').style.color = col; $('revWho').style.textShadow = `0 0 30px ${col}, 0 0 90px ${col}88`;
  $('revDesc').innerHTML = ROLE_DESC[G.role](G.nImp); $('revMap').textContent = MAP.name.toUpperCase();
  const mates = G.role === 'impostor' ? m.players.filter(p => G.mates.includes(p.id) && p.id !== G.myId) : [];
  $('revMates').innerHTML = mates.length ? `TUS COMPAÑEROS: ${mates.map(p => `<b style="color:${p.color}">● ${esc(p.name)}</b>`).join(' &nbsp; ')}` : G.role === 'impostor' ? 'ESTÁS SOLO. NADIE PUEDE SABERLO.' : '';
  $('reveal').classList.remove('hide', 'on'); setTimeout(() => $('reveal').classList.add('on'), 300);
  setMode('reveal'); revealT = 0; SFX.reveal();
  setTimeout(() => { if (G.mode !== 'reveal') return; revealT = 99; }, 5600);
}
function beginPlay(quiet) {
  setMode('play'); setMusic('game'); renderTasks(); lockSoon();
  $('roleTag').textContent = ROLE[G.role][0]; $('roleTag').style.color = ROLE[G.role][1];
  $('killLbl').textContent = G.role === 'sheriff' ? 'DISPARAR' : 'MATAR';
  $('aKill').classList.toggle('hide', !(G.role === 'impostor' || G.role === 'sheriff')); $('aVent').classList.toggle('hide', G.role !== 'impostor'); $('aSab').classList.toggle('hide', G.role !== 'impostor');
  $('aAbil').classList.toggle('hide', !['doctor', 'detective', 'sheriff', 'engineer'].includes(G.role)); $('aRep').classList.remove('hide');
  ['aDisg', 'aLamp', 'aDrag'].forEach(id => $(id).classList.toggle('hide', G.role !== 'impostor')); $('aPulse').classList.toggle('hide', G.role !== 'doctor');
  $('tcLog').innerHTML = ''; $('teamChat').classList.toggle('hide', !(G.role === 'impostor' && G.nImp > 1)); $('teamChat').classList.remove('open');
  setAbilIcon(G.role); setMainAct(G.role); $('ghostTag').classList.add('hide'); vm.g.visible = true;
  if (!quiet) toast(G.role === 'impostor' ? `Acércate a un tripulante y pulsa ${K('kill')}. Pasadizos: ${K('vent')}. Sabotajes: ${K('sabotage')}.` : G.role === 'doctor' ? `Acércate a alguien y pulsa ${K('ability')} para protegerlo.` : G.role === 'detective' ? `Si encuentras un cuerpo, pulsa ${K('ability')} para buscar la huella.` : G.role === 'engineer' ? `Pon alarmas con ${K('ability')}: te avisan si alguien pasa. Cámaras saboteadas: rack en ${MAP.RACK?.room}.` : G.role === 'sheriff' ? `Tienes UNA bala (${K('kill')}). Interroga con ${K('ability')} (1 por ronda).` : `Abre el mapa con ${K('map')} para ver tus misiones.`, 5000);
  if (G.tut && !G.tut.shown) { G.tut.shown = true; tutStep(0); }
}
const ICONS = {
  doctor: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M12 9v6M9 12h6"/>', detective: '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6M8 9a2 2 0 0 1 2-2"/>',
  sheriff: '<path d="M4 5h16v10H9l-5 4z"/><path d="M12 8.5c0-1 .8-1.5 1.6-1.5s1.4.6 1.4 1.4c0 1.3-2 1.4-2 2.6M13 13v.1"/>', engineer: '<path d="M6 18V11a6 6 0 0 1 12 0v7"/><path d="M4 18h16v3H4zM12 2v2M3.5 6l1.6 1.2M20.5 6l-1.6 1.2"/>',
  ghost: '<path d="M12 2a8 8 0 0 0-8 8v12l3-2 2.5 2 2.5-2 2.5 2 2.5-2 3 2V10a8 8 0 0 0-8-8z"/><path d="M9 10h.01M15 10h.01"/>',
};
const ABIL_LBL = { doctor: 'PROTEGER', detective: 'INVESTIGAR', sheriff: 'INTERROGAR', engineer: 'ALARMA', ghost: 'ASUSTAR' };
function setAbilIcon(kind) { $('abIco').innerHTML = ICONS[kind] || ''; $('abLbl').textContent = ABIL_LBL[kind] || 'HABILIDAD'; }
// botón principal de cada rol (grande y de su color)
const MAIN_ACT = { impostor: 'aKill', sheriff: 'aKill', doctor: 'aAbil', detective: 'aAbil', engineer: 'aAbil' };
function setMainAct(role) { document.querySelectorAll('#acts .act').forEach(b => { b.classList.remove('main'); b.style.removeProperty('--c'); }); const id = G.dead ? 'aAbil' : MAIN_ACT[role]; if (id) { $(id).classList.add('main'); $(id).style.setProperty('--c', G.dead ? '#a9b8ff' : ROLE[role][1]); } }
function renderTasks() {
  let html = '';
  const sb = G.sab; if (sb && !G.dead) html += `<li class="sab">${sabLine(sb)}</li>`;
  if (EX.X.camsBroken > now() && !G.dead) html += `<li class="sab">📷 Cámaras sin señal${G.role === 'engineer' ? ` — arréglalas en el rack (${MAP.RACK.room})` : ''}</li>`;
  if (battOn() && MAP.STATION && !G.dead) html += `<li class="info">🔦 Mesa de pilas: ${MAP.STATION.room}${G.inv ? ` · llevas ${G.inv} 🔋` : ''}</li>`;
  if (G.role === 'impostor') html += `<li class="info" style="color:#ff9a9a">Disfraz ${K('disguise')} · Apagar farol ${K('lantern')} · Arrastrar ${K('drag')}</li>` + (G.nImp > 1 ? `<li class="info" style="color:#ff9a9a">Chat secreto: ${K('chat')}</li>` : '');
  if (G.role === 'impostor') html += '<li class="fake">Mata a los tripulantes sin que te vean.</li><li class="fake">Finge que haces misiones.</li>' + G.tasks.slice(0, 3).map(id => `<li class="fake">Falsa · ${roomName(MAP.TASKS[id])}: ${MAP.TASKS[id].name}</li>`).join('');
  else {
    if (G.role === 'doctor') html += `<li class="info">${G.protect ? (G.revived ? 'Ya usaste tu revivir.' : `Si matan a tu protegido, revívelo (${K('ability')}).`) : `Protege a alguien (${K('ability')}).`}</li>`;
    if (G.role === 'detective') html += `<li class="info">Investiga cuerpos (${K('ability')}) para ver la huella.</li>`;
    if (G.role === 'sheriff') html += `<li class="info">${EX.X.bullets ? `Revólver: 1 bala (${K('kill')}). Si fallas, mueres.` : 'Ya usaste tu bala.'}</li>`;
    if (G.role === 'doctor') html += `<li class="info">Monitor de pulso: ${K('pulse')}</li>`;
    if (G.role === 'engineer') html += `<li class="info">Sabotajes x2 de rápido. Cámaras: rack en ${MAP.RACK?.room}.</li>`;
    if (G.role === 'engineer') html += `<li class="info">Alarmas: ${G.alarms.length}/2 (${K('ability')})</li>`;
    if (G.role === 'sheriff') html += `<li class="info">${G.interUsed ? 'Ya interrogaste esta ronda.' : `Interrogar: ${K('ability')} (1 por ronda)`}</li>`;
    html += G.tasks.map(id => `<li class="${G.done.has(id) ? 'done' : ''}">${roomName(MAP.TASKS[id])}: ${MAP.TASKS[id].name}${pairTask(MAP, id) ? ' 👥' : ''}${G.done.has(id) ? ' ✔' : ''}</li>`).join('');
  }
  $('tList').innerHTML = html;
  for (const id in taskMarkers) taskMarkers[id].visible = G.role !== 'impostor' && G.tasks.includes(id) && !G.done.has(id) && (G.mode === 'play' || G.mode === 'reveal' || G.mode === 'x');
}
const roomName = t => roomAt(t.x, t.z)?.name || '';
const sabLine = s => s.kind === 'apagon' ? `⚡ Apagón: arregla los fusibles (${s.room})` : s.kind === 'fuego' ? `🔥 ¡Incendio en ${s.room}! Apaga los fuegos (${s.pts.filter(Boolean).length}/2)` : s.kind === 'niebla' ? '🌫 Niebla espesa…' : `🚪 Puertas cerradas: ${s.room}`;

// ---------------- Pilas del farol ----------------
const BATT_LIFE = 200; // segundos que dura una pila llena
const battOn = () => G.settings?.battery !== false;
const battMeshes = new Map();
function clearBatts() { battMeshes.forEach(o => scene.remove(o)); battMeshes.clear(); }
function addBatt(b) { if (battMeshes.has(b.id)) scene.remove(battMeshes.get(b.id)); const o = battMesh(scene); o.position.set(b.x, 0, b.z); o.rotation.y = Math.random() * 6; o.userData.b = b; battMeshes.set(b.id, o); }
function setBatts(list) { clearBatts(); (list || []).forEach(addBatt); }
function battNear() { if (G.dead || !battOn()) return null; for (const [id, o] of battMeshes) { const d = Math.hypot(o.position.x - G.me.x, o.position.z - G.me.z); if (d < 1.7 && facing(o.position.x, o.position.z, 1.7, -.3)) return id; } return null; }
let vmGlow = null, battWarn = 1;
function battK(t) { // cuánto alumbra el farol según la pila
  if (!battOn()) return 1; const b = G.battery;
  if (b <= 0) return 0;
  if (b < .1) return (.35 + Math.random() * .25) * (Math.sin(t * 23) > .6 ? .1 : 1);
  if (b < .25) return .8 * (Math.sin(t * 17) * Math.sin(t * 5.3) > .82 ? .25 : 1);
  return 1;
}
function updateBattery(dt, t) {
  const hudOn = G.mode === 'play' && !G.dead && battOn(); $('battHud').classList.toggle('hide', !hudOn); if (!hudOn) return;
  if (!EX.X.watching && !taskOpen() && !G.scare) G.battery = Math.max(0, G.battery - dt / BATT_LIFE);
  const b = G.battery;
  if (b < .25 && battWarn > .25) toast(`🔋 Tu farol se está quedando sin pila… Busca una y cámbiala en la mesa de faroles (${MAP.STATION?.room || ''}).`, 6000);
  if (b <= 0 && battWarn > 0) { sfx1('lamp_die', .9); toast(`Tu farol se apagó. Recoge una pila 🔋 y cámbiala en la mesa de faroles (${MAP.STATION?.room || ''}).`, 7000); }
  battWarn = b;
  $('battLvl').style.width = b * 100 + '%'; $('battHud').classList.toggle('low', b < .25); $('battHud').classList.toggle('dead', b <= 0);
  $('battPct').textContent = Math.ceil(b * 100) + '%'; $('battInv').textContent = '×' + (G.inv || 0); $('battInv').classList.toggle('has', G.inv > 0);
  if (!vmGlow) vm.g.traverse(o => { if (o.material?.emissiveIntensity === .3 && o.material.emissive) vmGlow = o.material; });
  if (vmGlow) vmGlow.emissiveIntensity = .3 * battK(t);
  for (const o of battMeshes.values()) { const gl = o.userData.glow; gl.material.opacity = .35 + Math.sin(t * 3 + o.position.x) * .2; }
}
// ---------------- Alarmas del ingeniero (solo las ve él) ----------------
let alarmMarks = [];
function clearAlarmMarks() { alarmMarks.forEach(m => scene.remove(m)); alarmMarks = []; }
function drawAlarmMarks() {
  clearAlarmMarks();
  for (const a of G.alarms) {
    const g = new THREE.Group(); g.position.set(a.x, .02, a.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.35, .45, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .8, depthWrite: false }));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3b3b' })); dot.position.y = .08;
    g.add(ring, dot); g.userData.alarm = true; scene.add(g); alarmMarks.push(g);
  }
}
// ---------------- Votación de mapa ----------------
let mvTimer = null;
function onMapVote(m) {
  closeTask(true); subs.forEach(x => $(x).classList.add('hide')); $('lbChat').classList.add('hide'); unlock();
  G.myMapVote = null; const end = now() + m.left;
  $('mvCards').innerHTML = m.maps.map(id => `<button class="mvc" data-m="${id}"><canvas width="300" height="150"></canvas><b>${esc(MAPS[id].name)}</b><small>${esc(MAPS[id].desc)}</small><div class="mvn">0 votos</div><div class="mvbar"><i></i></div></button>`).join('');
  $('mvCards').querySelectorAll('.mvc').forEach(b => { miniMap(b.querySelector('canvas'), MAPS[b.dataset.m]); b.onclick = () => { if (G.myMapVote) return; G.myMapVote = b.dataset.m; b.classList.add('mine'); G.conn.send({ t: 'mapvote', map: b.dataset.m }); SFX.vote(); }; });
  $('mvTitle').textContent = 'VOTA EL MAPA'; $('mvSub').textContent = 'El mapa con más votos gana. Si hay empate, la suerte decide.';
  $('mapVote').classList.remove('hide'); SFX.bell();
  clearInterval(mvTimer); mvTimer = setInterval(() => { const l = Math.max(0, Math.ceil((end - now()) / 1000)); $('mvTime').textContent = l + ' s'; if (!l) clearInterval(mvTimer); }, 200);
}
function drawMapVote(c, n) {
  const tot = Math.max(1, Object.values(c).reduce((a, b) => a + b, 0));
  $('mvCards').querySelectorAll('.mvc').forEach(b => { const v = c[b.dataset.m] || 0; b.querySelector('.mvn').textContent = v + (v === 1 ? ' voto' : ' votos'); b.querySelector('.mvbar i').style.width = v / tot * 100 + '%'; });
  if (n != null) $('mvSub').textContent = `${n} de ${G.room?.players.length || n} jugadores ya votaron.`;
}
function onMapChosen(m) {
  clearInterval(mvTimer); drawMapVote(m.counts); $('mvTime').textContent = '';
  $('mvCards').querySelectorAll('.mvc').forEach(b => b.classList.toggle('win', b.dataset.m === m.map) || b.classList.toggle('lose', b.dataset.m !== m.map));
  $('mvTitle').textContent = MAPS[m.map].name.toUpperCase(); $('mvSub').textContent = m.tie ? 'Hubo empate… la suerte eligió este mapa.' : '¡Este es el mapa elegido!'; SFX.reveal();
}
// ---------------- Reconexión: volver a la partida ----------------
async function onResync(m) {
  G.reconnecting = false; $('reconn').classList.add('hide'); G.myId = V.myId = m.id; G.rejoin = { code: m.code, token: m.token };
  toast('¡Reconectado!');
  if (m.state === 'lobby' || m.state === 'over') { G.mode = 'over'; return; } // el mensaje 'room' que sigue nos lleva a la sala de espera
  resetRound(m); G.done = new Set(m.done);
  await ensureMap(m.settings.map);
  syncPlayers(m.players);
  for (const info of m.players) { const p = G.players.get(info.id); if (!p) continue; p.dead = info.dead; p.tx = info.x; p.tz = info.z; if (p.c) { p.c.x = info.x; p.c.z = info.z; } }
  m.bodies.forEach(makeBody);
  m.bodies.forEach(b => { if (b.hidden >= 0) { const c = G.bodies.get(b.id); if (c) { c.hidden = true; c.root.visible = false; } } });
  (m.closets || []).forEach((c, i) => { const o = SEC.closets[i]; if (o) { o.target = o.open = c.open ? 1 : 0; o.body = c.body != null; o.bodyAt = performance.now(); } });
  if (m.camsBroken) EX.onCams({ broken: true, left: m.camsBroken });
  (m.disguises || []).forEach(d => EX.onDisguise({ id: d.id, as: d.as, left: d.left }));
  if (m.me.bullets != null) EX.X.bullets = m.me.bullets;
  Object.assign(G.me, { x: m.me.x, z: m.me.z, ry: m.me.ry }); G.protect = m.me.protect; G.revived = m.me.revived;
  G.progress = m.progress.total ? m.progress.done / m.progress.total : 0; $('tBar').style.width = G.progress * 100 + '%';
  beginPlay(true); if (m.me.dead) becomeGhost(true);
  if (m.sabotage) onSab({ active: true, ...m.sabotage });
  if (m.state === 'meeting' && m.meeting) { onMeeting(m.meeting, true); m.meeting.voted.forEach(id => onMsg({ t: 'voted', id })); if (m.meeting.myVote !== undefined) { G.myVote = m.meeting.myVote; $('skipBtn').disabled = true; } }
}

// =====================================================================
// MUERTES, CUERPOS, SUSTOS
// =====================================================================
const poolTex = tex(256, 256, g => { g.fillStyle = '#fff'; g.beginPath(); for (let a = 0; a <= 40; a++) { const an = a / 40 * 6.283, r = 80 + Math.sin(an * 5) * 12 + rnd(-8, 8); g.lineTo(128 + Math.cos(an) * r, 128 + Math.sin(an) * r * .8); } g.fill(); for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(128 + rnd(-115, 115), 128 + rnd(-100, 100), rnd(4, 12), 0, 7); g.fill(); } }, { srgb: false });
const poolMat = new THREE.MeshPhysicalMaterial({ color: '#8a0010', emissive: '#2a0004', alphaMap: poolTex, transparent: true, roughness: .05, clearcoat: 1, depthWrite: false });
function makeBody(b) {
  if (G.bodies.has(b.id)) return;
  const p = G.players.get(b.id); const c = makeGuest(b.color, '', p?.mask ?? 0, { tag: false, lantern: false, hat: p?.cos?.hat || '' });
  c.x = b.x; c.z = b.z; c.ry = b.ry; c.root.rotation.y = b.ry; c.alive = false; c.deadT = 0;
  const pl = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32).rotateX(-Math.PI / 2), poolMat); pl.position.set(b.x - Math.sin(b.ry) * 1, .014, b.z - Math.cos(b.ry) * 1); pl.scale.setScalar(.2); scene.add(pl); c.pool = pl;
  c.info = b; G.bodies.set(b.id, c);
}
function clearBodies() { G.bodies.forEach(c => disposeGuest(c)); G.bodies.clear(); }
// apariencia de un jugador para los actores de la cinemática
const lookInfo = p => { const L = p ? lookSrc(p) : null; return { color: L?.color || '#5a1010', mask: L?.mask ?? 0, hat: L?.cos?.hat || '', name: p?.name || '' }; };
// durante la cinemática solo se ven el asesino y la víctima (nadie se mete delante de la cámara)
function hideForCine(m) { const b = G.bodies.get(m.victim); if (b) CINE.hide.add(b); G.players.forEach(p => { if (p.c) CINE.hide.add(p.c); if (p.pet) CINE.hide.add(p.pet); }); if (G.myPet) CINE.hide.add(G.myPet); }
function cineDone(role) {
  stopCine(); lantern.color.set('#ffad5c'); lantern.distance = 10;
  if (role === 'killer') { G.scare = null; document.body.classList.remove('cine'); if (!G.dead) vm.g.visible = true; return; }
  const s = G.scare; screenBlood(2);
  $('deadP').textContent = (STYLE_TXT[s?.style] || 'Te asesinaron') + (s?.by ? ` · ${s.by.name}` : '') + ' · AHORA ERES UN FANTASMA'; $('dead').classList.add('on');
  setTimeout(() => { $('dead').classList.remove('on'); if (Grade.live) { Grade.live.vig.value = 1; Grade.live.danger.value = 0; } G.roll = 0; if (G.scare?.cine) becomeGhost(); }, 2000);
}
const KILL_SFX = { apuñalar: () => SFX.stab(), estrangular: () => SFX.choke(), cuello: () => SFX.crack(), arrastrar: () => SFX.drag(), disparo: () => { } };
function onKilled(m) {
  // la víctima grita y se oye en todo el mapa (lejos suena apagado y con eco)
  if (m.style !== 'disparo') scream({ x: m.body.x, z: m.body.z }, m.victim === G.myId ? null : G.me, m.victim === G.myId || lineClear(G.me.x, G.me.z, m.body.x, m.body.z));
  makeBody(m.body); if (m.style !== 'disparo') deathFx(m.fx, m.body.x, m.body.z);
  if (m.victim === G.myId) { EX.stopWatching(); EX.closePulse(); EX.closeDisguiseMenu(); }
  const d = Math.hypot(m.body.x - G.me.x, m.body.z - G.me.z);
  if (m.victim === G.myId) {
    const k = G.players.get(m.by);
    if (m.by === G.myId) { toast('¡Disparaste a un inocente! Pagaste el error con tu vida.', 4500); screenBlood(1); becomeGhost(); return; }
    closeTask(true); closeMapUI(); closeSabMenu(); setMusic('none'); unlock();
    // cinemática: la cámara sale de tus ojos y ves cómo te matan
    G.scare = { t: 0, by: k, style: m.style, ry0: G.me.ry, cine: true }; document.body.classList.add('cine'); vm.g.visible = false;
    startCine({ style: m.style, role: 'victim', killer: lookInfo(k), victim: lookInfo(G.players.get(G.myId)), kPos: k?.c ? { x: k.c.x, z: k.c.z } : { x: m.body.x - Math.sin(G.me.ry) * 2, z: m.body.z - Math.cos(G.me.ry) * 2 }, vPos: { x: G.me.x, z: G.me.z, ry: G.me.ry } });
    hideForCine(m); CINE.fx = m.fx; SFX.sting();
    return;
  }
  const p = G.players.get(m.victim); if (p) { p.dead = true; if (p.c) { if (G.dead) setGhost(p.c, true); else p.c.root.visible = false; } if (p.pet) p.pet.visible = false; }
  if (m.by === G.myId) {
    G.killCdEnd = now() + G.settings.killCd * 1000; G.myKills += G.role === 'impostor' ? 1 : 0;
    if (G.role === 'sheriff') { toast('¡Le diste al asesino!'); flash(.35); }
    else if (!G.dead) { // el asesino también ve su cinemática (más corta)
      G.killAnim = null; G.scare = { t: 0, style: m.style, cine: true, killer: true }; document.body.classList.add('cine'); vm.g.visible = false;
      startCine({ style: m.style, role: 'killer', killer: lookInfo(G.players.get(G.myId)), victim: lookInfo(p), kPos: { x: G.me.x, z: G.me.z }, vPos: { x: m.body.x, z: m.body.z, ry: m.body.ry } });
      hideForCine(m); CINE.fx = m.fx; SFX.sting();
    }
  } else if (!G.dead && d < 12 && lineClear(G.me.x, G.me.z, m.body.x, m.body.z)) { SFX.kill(); (KILL_SFX[m.style] || (() => { }))(); G.tensionT = now() + 25000; }
  else if (!G.dead && d < 22) { SFX.scream({ x: m.body.x, y: 1.4, z: m.body.z }); G.tensionT = now() + 20000; }
  if (G.role === 'doctor' && m.victim === G.protect && !G.dead && !G.revived) toast(`¡Mataron a tu protegido! Ve a su cuerpo y pulsa ${K('ability')} para revivirlo.`, 5000);
}
function onRevived(m) {
  const c = G.bodies.get(m.id); if (c) { disposeGuest(c); G.bodies.delete(m.id); }
  SFX.revive(); flash(.25);
  const p = G.players.get(m.id); if (p) { p.dead = false; if (p.c) { setGhost(p.c, false); resetPose(p.c); p.c.x = m.x; p.c.z = m.z; p.tx = m.x; p.tz = m.z; } if (p.pet) p.pet.visible = true; }
  if (m.id === G.myId) {
    G.dead = false; vm.g.visible = true; $('ghostTag').classList.add('hide'); if (Grade.live) Grade.live.ghost.value = 0;
    G.me.x = m.x; G.me.z = m.z; toast('¡El doctor te revivió! Vuelves a estar vivo.', 4500); beginPlay(true);
    G.players.forEach(q => { if (q.dead && q.c) q.c.root.visible = false; });
  } else if (m.by === G.myId) { G.revived = true; toast(`¡Reviviste a ${p?.name || 'tu protegido'}!`); renderTasks(); }
  else if (!G.dead) toast(`${p?.name || 'Alguien'} volvió de la muerte…`);
}
function becomeGhost(quiet) {
  G.dead = true; G.scare = null; document.body.classList.remove('cine'); vm.g.visible = false; $('ghostTag').classList.remove('hide'); if (Grade.live) { Grade.live.ghost.value = 1; Grade.live.danger.value = 0; }
  G.players.forEach(p => { if (p.dead && p.c) { p.c.root.visible = true; setGhost(p.c, true); } });
  ['aKill', 'aVent', 'aSab', 'aRep', 'aDisg', 'aLamp', 'aDrag', 'aPulse'].forEach(id => $(id).classList.add('hide')); $('aAbil').classList.remove('hide'); setAbilIcon('ghost'); setMainAct(G.role); clearAlarmMarks();
  setMusic('game'); renderTasks(); if (!quiet) toast(`Ahora eres un fantasma. Termina tus misiones y asusta a los vivos con ${K('ability')}.`, 5000); lockSoon();
}
const flash = (v = 1) => { $('flash').style.transition = 'none'; $('flash').style.opacity = v; requestAnimationFrame(() => { $('flash').style.transition = 'opacity .6s'; $('flash').style.opacity = 0; }); };
function showClue(m) {
  SFX.clue(); const [a, b] = m.names;
  $('clueTxt').innerHTML = `La huella en el cuerpo de <b>${esc(m.victim || '???')}</b> apunta a uno de estos dos:<br><b style="color:${a.color}">● ${esc(a.name)}</b>${b ? ` o <b style="color:${b.color}">● ${esc(b.name)}</b>` : ''}`;
  if (m.ago != null) $('clueTxt').insertAdjacentHTML('beforeend', `<br><span style="color:var(--mut)">⏱ Murió hace <b style="color:#fff">${m.ago < 60 ? m.ago + ' s' : Math.floor(m.ago / 60) + ' min ' + (m.ago % 60) + ' s'}</b></span>${m.trail?.length ? '<br><span style="color:#5fd8ff">👣 Las pisadas del asesino brillan unos segundos…</span>' : ''}`);
  EX.showFootprints(m.trail);
  G.notes.push(`Cuerpo de ${m.victim || '???'}: la huella apunta a ${m.names.map(n => n.name).join(' o ')}${m.ago != null ? ` (murió hace ${m.ago} s)` : ''}.`);
  $('clue').classList.remove('hide'); clearTimeout(showClue.t); showClue.t = setTimeout(() => $('clue').classList.add('hide'), 25000);
}

// ---------------- Sustos del mapa ----------------
function clearScares() { if (G.shadow) { disposeGuest(G.shadow.c); G.shadow = null; } G.eyes.forEach(e => scene.remove(e.obj)); G.eyes = []; G.flickT = 0; }
function scarePoint(minD, maxD, needFront = true) {
  const [fx, fz] = fwd(), c = scarePts.filter(p => { const dx = p.x - G.me.x, dz = p.z - G.me.z, d = Math.hypot(dx, dz); return d > minD && d < maxD && (!needFront || (dx * fx + dz * fz) / d > .55) && lineClear(G.me.x, G.me.z, p.x, p.z); });
  return c[Math.random() * c.length | 0];
}
function mapScare() {
  const at = (d, side = 0) => { const [fx, fz] = fwd(), a = Math.atan2(fx, fz) + side; return { x: G.me.x + Math.sin(a) * d, y: 1.5, z: G.me.z + Math.cos(a) * d }; };
  const opts = ['figura', 'figura', 'ojos', 'pasos', 'portazo', 'susurro', 'parpadeo', MAP.id === 'circo' ? 'risa' : 'musica'];
  let kind = opts[Math.random() * opts.length | 0];
  if (kind === 'figura') { const p = scarePoint(6, 15); if (!p) kind = 'pasos'; else { const c = makeGuest('#08080a', '', MAP.id === 'circo' ? 4 : MAP.id === 'hospital' ? 2 : 0, { tag: false, lantern: false }); c.x = p.x; c.z = p.z; c.ry = Math.atan2(G.me.x - p.x, G.me.z - p.z); c.root.rotation.y = c.ry; c.root.position.set(p.x, 0, p.z); c.eyes.forEach(e => e.visible = true); G.shadow = { c, t: 0, life: rnd(.7, 1.2) }; SFX.sting(); return; } }
  if (kind === 'ojos') { const p = scarePoint(4, 14, false); if (!p) kind = 'susurro'; else { G.eyes.push(redEyes(p.x, p.z, rnd(1.3, 1.9))); SFX.whisper({ x: p.x, y: 1.5, z: p.z }); return; } }
  if (kind === 'pasos') SFX.steps(at(3, Math.PI));
  if (kind === 'portazo') SFX.slam(at(rnd(5, 8), rnd(-2, 2)));
  if (kind === 'susurro') SFX.whisper(at(1.2, Math.random() < .5 ? 1.6 : -1.6));
  if (kind === 'parpadeo') { G.flickT = 1.4; SFX.buzz(); }
  if (kind === 'risa') SFX.laugh(at(rnd(6, 10), rnd(-2.5, 2.5)));
  if (kind === 'musica') SFX.music(at(rnd(5, 9), rnd(-2.5, 2.5)));
}
function onHaunt(m) {
  if (m.by === G.myId) { toast('Asustaste a los vivos 👻', 1800); return; }
  if (G.dead || G.mode !== 'play') return;
  const d = Math.hypot(m.x - G.me.x, m.z - G.me.z); if (d > 18) return;
  const pos = { x: m.x, y: 1.5, z: m.z };
  if (m.kind === 'luces') { G.flickT = 2.2; SFX.buzz(); } if (m.kind === 'golpe') SFX.knock(pos); if (m.kind === 'susurro') SFX.whisper(pos); if (m.kind === 'risa') SFX.laugh(pos);
}
function updateScares(dt, t) {
  if (G.shadow) { const s = G.shadow; s.t += dt; animate(s.c, dt, t); const d = Math.hypot(s.c.x - G.me.x, s.c.z - G.me.z); if (s.t > s.life || d < 3.5) { G.flickT = Math.max(G.flickT, .35); disposeGuest(s.c); G.shadow = null; } }
  for (let i = G.eyes.length - 1; i >= 0; i--) { const e = G.eyes[i]; e.t += dt; e.obj.visible = !(Math.sin(e.t * 7) > .93); if (e.t > e.life) { scene.remove(e.obj); G.eyes.splice(i, 1); } }
  if (G.flickT > 0) G.flickT -= dt;
}

// =====================================================================
// SABOTAJES
// =====================================================================
function clearSab() {
  G.sab = null; G.blackout = false; fireFx.on = [false, false];
  lockPanels.forEach(lp => { if (!lp?.locked) return; lp.locked = false; lp.panel.visible = lp.stripe.visible = false; const i = colliders.indexOf(lp.col); if (i >= 0) colliders.splice(i, 1); });
  $('sabBar').classList.add('hide');
}
function onSab(m) {
  if (!m.active) {
    clearSab(); G.sabCdEnd = now() + 35000; if (m.by && G.mode === 'play') toast(`${m.by} arregló el sabotaje.`); closeTaskIf('fix'); renderTasks(); return;
  }
  const fresh = !G.sab || G.sab.kind !== m.kind;
  G.sab = { ...m, endAt: now() + m.left }; G.blackout = m.kind === 'apagon';
  if (m.kind === 'fuego') fireFx.on = m.pts.map(x => !x);
  if (m.kind === 'puertas') for (const i of m.doors) { const lp = lockPanels[i]; if (!lp || lp.locked) continue; lp.locked = true; lp.panel.visible = lp.stripe.visible = true; lp.col.owner = 'map'; colliders.push(lp.col); }
  if (fresh) {
    if (m.kind === 'fuego') SFX.siren(); else if (m.kind === 'puertas') SFX.slam(); else SFX.sab();
    if (G.mode === 'play' && G.role !== 'impostor' && !G.dead) toast(sabLine(G.sab), 4000);
    G.sabCdEnd = now() + 35000 + m.left;
  }
  if (currentTask === 'fix' && m.kind === 'fuego' && G.fixPt != null && m.pts[G.fixPt]) closeTaskIf('fix');
  $('sabBar').classList.remove('hide'); $('sabBar').classList.toggle('crit', m.kind === 'fuego'); $('sabTxt').textContent = sabLine(G.sab).toUpperCase(); renderTasks();
}
function openSabMenu() {
  if (G.role !== 'impostor' || G.dead) return; unlock(); $('sabMenu').classList.remove('hide'); $('sabRooms').classList.add('hide');
  const cd = Math.max(0, (G.sabCdEnd - now()) / 1000), busy = !!G.sab || cd > 0;
  document.querySelectorAll('#sabMenu .sabs button').forEach(b => { b.disabled = busy; b.onclick = () => { SFX.click(); if (b.dataset.s === 'puertas') return showSabRooms(); G.conn.send({ t: 'sabotage', kind: b.dataset.s }); closeSabMenu(); lockSoonReq(); }; });
  $('sabCd').textContent = G.sab ? 'Ya hay un sabotaje activo.' : cd > 0 ? `Disponible en ${Math.ceil(cd)} s` : 'Elige un sabotaje.';
  const cb = $('sabCams'), ccd = Math.max(0, (EX.X.camSabCdEnd - now()) / 1000); cb.disabled = ccd > 0 || EX.X.camsBroken > now();
  cb.querySelector('small').textContent = EX.X.camsBroken > now() ? 'Ya están sin señal.' : ccd > 0 ? `Disponible en ${Math.ceil(ccd)} s` : 'Deja las cámaras sin señal. Solo el ingeniero las arregla.';
  cb.onclick = () => { SFX.click(); G.conn.send({ t: 'camSab' }); closeSabMenu(); lockSoonReq(); };
}
function showSabRooms() {
  const el = $('sabRooms'); el.classList.remove('hide');
  el.innerHTML = MAP.ROOMS.filter(r => !r.open && !r.corridor && !r.meeting).map(r => `<button data-r="${r.id}">${esc(r.name)}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => { G.conn.send({ t: 'sabotage', kind: 'puertas', room: b.dataset.r }); closeSabMenu(); lockSoonReq(); });
}
const closeSabMenu = () => $('sabMenu').classList.add('hide');
$('sabMenu').onclick = e => { if (e.target.id === 'sabMenu') { closeSabMenu(); lockSoonReq(); } };

// =====================================================================
// REUNIONES Y VOTACIÓN
// =====================================================================
let meetTimer = null;
const SKULL = '<path d="M12 2C7 2 4 5.6 4 9.8c0 2.6 1.2 4.4 3 5.5V18c0 .6.4 1 1 1h1v2h2v-2h2v2h2v-2h1c.6 0 1-.4 1-1v-2.7c1.8-1.1 3-2.9 3-5.5C20 5.6 17 2 12 2zm-3.5 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm7 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>';
const BELLI = '<path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/>';
function onMeeting(m, skipSplash) {
  closeTask(true); closeMapUI(); closeSabMenu(); unlock(); stopCine(); G.scare = null; G.killAnim = null; document.body.classList.remove('cine'); $('scare').classList.add('hide'); $('dead').classList.remove('on');
  EX.stopWatching(true); EX.closePulse(); EX.closeDisguiseMenu(); EX.X.drag = null; SEC.closets.forEach(c => { c.target = 0; c.body = false; });
  G.players.forEach(p => { if (p.disg != null) { p.disg = null; refreshGuest(p); } }); if (EX.X.disgUntil) { EX.X.disgUntil = 0; vm.setColor(S.color); }
  clearBodies(); clearSab(); clearScares(); G.meeting = m; G.myVote = null; G.lastMeeting = now();
  const caller = m.players.find(p => p.id === m.caller) || { name: '?' }, dead = m.players.find(p => p.id === m.deadId);
  for (const [id, s] of Object.entries(m.seats)) { const p = G.players.get(+id); if (+id === G.myId) { G.me.x = s.x; G.me.z = s.z; G.me.ry = s.ry; G.me.pitch = -.12; } else if (p) { p.tx = s.x; p.tz = s.z; p.ry = s.ry; if (p.c) { p.c.x = s.x; p.c.z = s.z; p.c.ry = s.ry; p.c.root.rotation.y = s.ry; } } }
  const go = () => {
    $('splash').classList.add('hide'); setMode('meeting'); setMusic('meeting'); buildVote(m);
    const D = m.discuss, Vt = m.vote, t0 = now();
    clearInterval(meetTimer); meetTimer = setInterval(() => {
      const e = now() - t0; const disc = e < D;
      $('vTimer').textContent = disc ? `Discusión: ${Math.ceil((D - e) / 1000)} s` : `Votación termina en: ${Math.max(0, Math.ceil((D + Vt - e) / 1000))} s`;
      document.querySelectorAll('.vc,#skipBtn').forEach(c => c.classList.toggle('locked', disc)); $('skipBtn').disabled = disc || G.dead || G.myVote != null;
    }, 200);
  };
  if (skipSplash) return go();
  $('splashIcon').innerHTML = m.reason === 'report' ? SKULL : BELLI;
  $('splashT').textContent = m.reason === 'report' ? '¡CADÁVER ENCONTRADO!' : '¡REUNIÓN DE EMERGENCIA!';
  $('splashP').textContent = m.reason === 'report' ? `${caller.name.toUpperCase()} ENCONTRÓ A ${dead?.name.toUpperCase() || '...'}` : `${caller.name.toUpperCase()} TOCÓ ${MAP.bellName.toUpperCase()}`;
  const sp = $('splash'); const cl = sp.cloneNode(true); sp.replaceWith(cl); cl.classList.remove('hide');
  m.reason === 'report' ? SFX.report() : SFX.bell(); setMusic('none'); setMode('splash');
  setTimeout(go, 2600);
}
function buildVote(m) {
  $('meeting').classList.remove('hide');
  $('vWhy').innerHTML = G.dead ? 'Estás muerto: no puedes votar. Solo otros fantasmas leen tu chat.' : m.reason === 'report' ? 'Se encontró un cuerpo. Hablen (con el micrófono o el chat) y voten.' : 'Alguien llamó a una reunión de emergencia.';
  $('vGrid').innerHTML = m.players.map(p => `<button class="vc ${p.dead ? 'dead' : ''}" data-id="${p.id}">${p.id === m.caller ? '<span class="caller">📢</span>' : ''}${avatarSVG(p.color, p.dead, p.mask)}<div><div class="nm">${esc(p.name)}${p.id === G.myId ? ' (tú)' : ''}</div><div class="tag">${p.dead ? 'Muerto' : p.offline ? 'Desconectado' : 'Nivel ' + (p.level || 1)}</div><div class="dots"></div></div><span class="spk">🔊</span></button>`).join('');
  $('skipDots').innerHTML = '';
  document.querySelectorAll('.vc').forEach(b => b.onclick = e => {
    if (e.target.closest('.confirm')) return;
    if (G.dead || G.myVote != null || b.classList.contains('dead') || b.classList.contains('locked')) return;
    document.querySelectorAll('.vc .confirm').forEach(x => x.remove()); document.querySelectorAll('.vc').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel'); SFX.click();
    b.insertAdjacentHTML('beforeend', '<span class="confirm"><button class="ok">✔</button><button class="no">✖</button></span>');
    b.querySelector('.ok').onclick = ev => { ev.stopPropagation(); G.myVote = +b.dataset.id; G.conn.send({ t: 'vote', target: G.myVote }); b.querySelector('.confirm').remove(); $('skipBtn').disabled = true; SFX.vote(); };
    b.querySelector('.no').onclick = ev => { ev.stopPropagation(); b.querySelector('.confirm').remove(); b.classList.remove('sel'); };
  });
  $('skipBtn').onclick = () => { if (G.myVote != null || G.dead) return; G.myVote = 'skip'; G.conn.send({ t: 'vote', target: 'skip' }); $('skipBtn').disabled = true; SFX.vote(); };
  $('mLog').innerHTML = ''; addChat({ sys: true, text: 'La reunión ha comenzado.' });
  const nb = $('noteBtn'); nb.classList.toggle('hide', !(G.role === 'detective' || G.role === 'sheriff' || G.role === 'engineer') || !G.notes.length);
  nb.textContent = G.role === 'detective' ? '📓 ENSEÑAR MI LIBRETA' : '📓 CONTAR LO QUE SÉ';
  nb.onclick = () => { if (G.role === 'detective') G.conn.send({ t: 'share', text: G.notes.join(' ') }); else G.notes.forEach((t, i) => setTimeout(() => G.conn.send({ t: 'chat', text: t.slice(0, 160) }), i * 800)); nb.classList.add('hide'); SFX.ok(); };
  $('vGrid').classList.toggle('big', m.players.length > 10); $('vote').classList.toggle('big', m.players.length > 10);
}
$('mInp').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.value.trim()) { G.conn?.send({ t: 'chat', text: e.target.value.trim() }); e.target.value = ''; } };
function addChat(m) {
  for (const log of m.team ? [$('tcLog')] : [$('mLog'), $('lbLog')]) {
    const d = document.createElement('div'); d.className = 'm' + (m.sys ? ' sys' : '') + (m.ghost ? ' ghost' : '');
    d.innerHTML = m.sys ? esc(m.text) : `<b style="color:${readable(m.color)}">${esc(m.name)}${m.ghost ? ' 👻' : ''}${m.team ? ' 🔪' : ''}${m.notebook ? ' 📓' : ''}</b>${esc(m.text)}`;
    if (m.notebook) d.classList.add('note'); if (m.team) d.classList.add('team');
    log.append(d); log.scrollTop = 1e9;
  }
  if (!m.sys) SFX.type();
  if (G.mode === 'lobby' && !m.sys && $('lbChat').classList.contains('hide')) toast(`${m.name}: ${m.text}`);
  if (m.team) $('teamChat').classList.remove('hide');
}
const readable = c => { const v = parseInt(c.slice(1), 16), l = ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11); return l < 70 ? '#b8b0c8' : c; };
let ejectT = 0;
function onMeetingEnd(m) {
  clearInterval(meetTimer); $('vTimer').textContent = 'Resultados';
  document.querySelectorAll('.vc .confirm').forEach(x => x.remove());
  let i = 0;
  for (const [voter, target] of Object.entries(m.votes)) {
    const p = G.players.get(+voter) || { color: S.color }; const col = +voter === G.myId ? S.color : p.color;
    const where = target === 'skip' ? $('skipDots') : document.querySelector(`.vc[data-id="${target}"] .dots`);
    setTimeout(() => { where?.insertAdjacentHTML('beforeend', `<i style="background:${col}"></i>`); SFX.vote(); }, 300 + i++ * 180);
  }
  setTimeout(() => {
    $('meeting').classList.add('hide'); setMode('eject'); setMusic('none'); SFX.eject();
    const e = m.ejected; ejectT = 0;
    ej.actors.forEach(a => disposeGuest(a)); ej.actors = [];
    if (e) { const a = makeGuest(e.color, '', e.mask ?? 0, { tag: false, parent: ej.sc, hat: e.cos?.hat || '' }); ej.actors.push(a); }
    const txt = e ? (e.impostor === true ? `${e.name} era un asesino.` : e.impostor === false ? `${e.name} no era un asesino.` : `${e.name} fue expulsado.`) : (m.tie ? 'Empate. Nadie fue expulsado.' : 'Nadie fue expulsado. (Se saltó el voto)');
    const sub = m.impLeft != null ? `Queda${m.impLeft === 1 ? '' : 'n'} ${m.impLeft} asesino${m.impLeft === 1 ? '' : 's'}.` : '';
    $('ejectT').classList.remove('hide'); $('ejTxt').textContent = ''; $('ejSub').textContent = '';
    let k = 0; const typer = setInterval(() => { $('ejTxt').textContent = txt.slice(0, ++k); SFX.type(); if (k >= txt.length) { clearInterval(typer); setTimeout(() => $('ejSub').textContent = sub, 500); } }, 60);
    if (e) { const p = G.players.get(e.id); if (e.id === G.myId) G.pendingGhost = true; if (p) { p.dead = true; if (p.c) p.c.root.visible = false; } }
  }, 300 + Object.keys(m.votes).length * 180 + 2200);
}
function onResume(m) {
  $('ejectT').classList.add('hide'); ej.actors.forEach(a => disposeGuest(a)); ej.actors = [];
  for (const s of m.players) { const p = G.players.get(s.id); if (s.id === G.myId) { G.me.x = s.x; G.me.z = s.z; G.me.ry = s.ry; G.me.pitch = 0; } else if (p) { p.tx = s.x; p.tz = s.z; p.ry = s.ry; if (p.c) { p.c.x = s.x; p.c.z = s.z; } } }
  G.killCdEnd = now() + G.settings.killCd * 1000; G.sabCdEnd = now() + 10000; G.lastMeeting = now(); G.meeting = null; G.nextScare = now() + rnd(20000, 40000);
  setMode('play'); setMusic('game');
  if (G.pendingGhost) { G.pendingGhost = false; becomeGhost(true); toast('Fuiste expulsado. Ahora eres un fantasma: sigue con tus misiones.', 4500); }
  G.players.forEach(p => { if (p.dead && p.c) { if (G.dead) { p.c.root.visible = true; setGhost(p.c, true); } else p.c.root.visible = false; } });
  renderTasks(); lockSoon();
}
function onOver(m) {
  closeTask(true); closeMapUI(); closeSabMenu(); clearInterval(meetTimer); unlock(); stopCine(); G.scare = null; G.killAnim = null; document.body.classList.remove('cine'); $('scare').classList.add('hide'); $('dead').classList.remove('on');
  ['meeting', 'splash', 'ejectT', 'reveal', 'clue'].forEach(id => $(id).classList.add('hide')); clearSab(); clearScares();
  const meRole = m.roles.find(r => r.id === G.myId)?.role, win = (m.winner === 'impostor') === (meRole === 'impostor');
  const winners = m.roles.filter(r => (r.role === 'impostor') === (m.winner === 'impostor'));
  const arr = winners.map(r => ({ ...r, eyes: r.role === 'impostor' })); arr.color = m.winner === 'impostor' ? '#ff2030' : '#6fa8ff'; stageActors(ST.end, arr, 1.4);
  $('endH').textContent = win ? 'VICTORIA' : 'DERROTA'; $('endH').style.color = win ? '#7fd1ff' : '#ff2338'; $('endH').style.textShadow = `0 0 40px ${win ? '#3a8cff' : '#ff0020'}`;
  $('endP').textContent = (m.winner === 'impostor' ? 'Ganan los asesinos. ' : 'Ganan los tripulantes. ') + m.reason;
  $('endNames').innerHTML = m.roles.map(r => `<div><span class="dot" style="background:${r.color};display:inline-block"></span><br>${esc(r.name)}<small style="color:${ROLE[r.role]?.[1] || '#ccc'}">${ROLE[r.role]?.[0] || ''}</small></div>`).join('');
  // experiencia
  if (meRole) {
    let xp = 30 + (win ? 70 : 0) + G.myKills * 25 + G.done.size * 8 + (G.dead ? 0 : 15); if (G.practice) xp = Math.round(xp * .5);
    const before = levelOf(S.profile.xp), r = addXP(xp); S.profile.games++; if (win) S.profile.wins++; S.profile.kills += G.myKills; S.profile.tasks += G.done.size; save();
    const news = []; for (const [cat, list] of Object.entries(UNLOCKS)) for (const it of list) { const l = it.length === 2 ? it[1] : it[2], n = it.length === 2 ? it[0] : it[1]; if (l > before && l <= r.level) news.push(n); }
    $('endXP').innerHTML = `<b>+${xp} XP</b> · Nivel ${r.level}${r.up ? ` — <b>¡SUBISTE DE NIVEL!</b>${news.length ? '<br>Desbloqueaste: ' + news.map(esc).join(', ') : ''}` : ''}`;
    $('endXP').classList.remove('hide'); G.conn?.send({ t: 'color', color: S.color, mask: S.mask, cos: S.cos });
  }
  $('endT').classList.remove('hide'); setMode('over'); win ? SFX.win() : SFX.lose(); setMusic('menu');
  G.blackout = false; if (Grade.live) Grade.live.ghost.value = 0; vm.g.visible = true; $('ghostTag').classList.add('hide');
  if (G.tut) { finishTutorial(); }
  if (G.conn?.local) setTimeout(() => { if (G.mode === 'over') { toast('Fin de la práctica.'); backToMenu(); } }, 9000);
}
let currentTask = null;
const closeTaskIf = id => { if (currentTask === id) { closeTask(true); currentTask = null; } };

// =====================================================================
// TUTORIAL
// =====================================================================
const TUT = [
  ['Muévete', () => `Haz clic en la pantalla para controlar la cámara. Camina con <kbd>${K('forward')}</kbd><kbd>${K('left')}</kbd><kbd>${K('back')}</kbd><kbd>${K('right')}</kbd> y mira con el ratón.`, () => Math.hypot(G.me.x - G.tut.start.x, G.me.z - G.tut.start.z) > 4],
  ['El mapa', () => `Pulsa <kbd>${K('map')}</kbd> para abrir el mapa. Los signos <b style="color:#ffd84a">!</b> amarillos son tus misiones.`, () => G.tut.map],
  ['Tu primera misión', () => `Ve a una misión (los rombos amarillos), mírala y pulsa <kbd>${K('use')}</kbd>. Completa el minijuego.`, () => G.done.size > 0],
  ['Cuerpos y reuniones', () => `Si ves un cadáver pulsa <kbd>${K('report')}</kbd>. En la reunión hablen y voten a quien crean que es el asesino. ${MAP.bellName[0].toUpperCase() + MAP.bellName.slice(1)} llama a una reunión de emergencia.`],
  ['Los roles', () => `<b style="color:#ff2338">Asesino</b>: mata (<kbd>${K('kill')}</kbd>), usa pasadizos y sabotea. <b style="color:#e8c060">Sheriff</b>: dispara al asesino; si falla, muere. <b style="color:#6fffb0">Doctor</b>: protege a alguien y puede revivirlo una vez. <b style="color:#9fd0ff">Detective</b>: busca la huella del asesino en los cuerpos.`],
  ['Sabotajes', () => '<b>Apagón</b>: arregla los fusibles. <b>Incendio</b>: apaguen los 2 fuegos antes de que acabe el tiempo o ganan los asesinos. <b>Niebla</b> y <b>puertas cerradas</b> se pasan solas.'],
  ['¡Listo!', () => 'Ya sabes jugar. Termina esta partida de práctica o sal con <kbd>Esc</kbd>. ¡Buena suerte… la vas a necesitar!'],
];
function tutStep(i) {
  G.tut.step = i; if (i === 0) G.tut.start = { x: G.me.x, z: G.me.z };
  const [h, p, cond] = TUT[i]; $('tut').classList.remove('hide'); $('tutStep').textContent = `TUTORIAL · ${i + 1}/${TUT.length}`; $('tutH').textContent = h; $('tutP').innerHTML = p();
  $('tutNext').classList.toggle('hide', !!cond); $('tutNext').textContent = i === TUT.length - 1 ? 'TERMINAR (Enter)' : 'SIGUIENTE (Enter)'; SFX.ok();
}
function tutCheck() { if (!G.tut || G.mode !== 'play' || $('tut').classList.contains('hide')) return; const c = TUT[G.tut.step][2]; if (c && c()) nextTut(); }
function nextTut() { if (!G.tut) return; if (G.tut.step >= TUT.length - 1) { finishTutorial(); return; } tutStep(G.tut.step + 1); }
function finishTutorial() { $('tut').classList.add('hide'); if (!S.tutorialDone) { S.tutorialDone = true; addXP(50); save(); toast('¡Tutorial completado! +50 XP', 3500); } G.tut = null; }
function endTutorial() { $('tut').classList.add('hide'); G.tut = null; }
$('tutNext').onclick = () => nextTut();
$('tutSkip').onclick = () => { S.tutorialDone = true; save(); endTutorial(); G.conn?.send({ t: 'leave' }); backToMenu(); };

// =====================================================================
// MODOS Y PANTALLA
// =====================================================================
function setMode(m) {
  if (m !== 'play') { EX.stopWatching(true); EX.closePulse(); EX.closeDisguiseMenu(); }
  G.mode = m;
  $('hud').classList.toggle('hide', m !== 'play');
  $('lobbyHud').classList.toggle('hide', m !== 'lobby' || !!G.conn?.local);
  $('cross').classList.toggle('hide', m !== 'play' && m !== 'lobby');
  if (m !== 'play' && m !== 'lobby') { $('prompt').classList.add('hide'); $('sneak').classList.add('hide'); }
  if (m !== 'play') $('tut').classList.add('hide'); else if (G.tut) $('tut').classList.remove('hide');
  vm.g.visible = (m === 'play' || m === 'lobby') && !G.dead;
  if (lobbyRoot) lobbyRoot.visible = m === 'lobby';
  document.body.classList.toggle('cine', m === 'eject' || !!G.scare);
  for (const id in taskMarkers) if (m === 'lobby' || m === 'menu') taskMarkers[id].visible = false;
}
// ---------------- Puntero / entrada ----------------
const canvas = renderer.domElement;
let wantLock = false;
function lockSoon() { wantLock = true; }
function lockSoonReq() { wantLock = true; canvas.requestPointerLock?.(); }
function unlock() { wantLock = false; if (document.pointerLockElement) { G.unlocking = true; document.exitPointerLock(); } }
const overlayOpen = () => EX.X.watching || !$('disgMenu').classList.contains('hide') || taskOpen() || settingsOpen() || !$('mapUI').classList.contains('hide') || !$('sabMenu').classList.contains('hide') || subs.some(s => !$(s).classList.contains('hide')) || document.activeElement?.tagName === 'INPUT';
canvas.addEventListener('click', () => { initAudio(); if ((G.mode === 'play' || G.mode === 'lobby') && !overlayOpen()) canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => {
  G.locked = document.pointerLockElement === canvas;
  if (!G.locked && !G.unlocking && (G.mode === 'play' || G.mode === 'lobby') && !overlayOpen() && !G.scare) openPause();
  G.unlocking = false;
});
function openPause() { openSettings(camera, { inGame: true, onLeave: () => { G.conn?.send({ t: 'leave' }); backToMenu(); }, onClose: () => { if (G.mode === 'play' || G.mode === 'lobby') canvas.requestPointerLock?.(); } }); }
addEventListener('mousemove', e => {
  if (!G.locked || G.scare) return; const k = .0022 * S.sens;
  G.me.ry -= e.movementX * k; G.me.pitch = clamp(G.me.pitch - e.movementY * k * (S.invertY ? -1 : 1), -1.35, 1.35);
});
const down = new Set();
const actOf = code => ACTIONS.find(([a]) => S.keys[a] === code)?.[0];
const held = a => down.has(S.keys[a]);
function updKeyLabels() { document.querySelectorAll('[data-k]').forEach(el => el.textContent = K(el.dataset.k).toUpperCase().slice(0, 6)); if (G.mode === 'play') renderTasks(); if (G.tut) $('tutP').innerHTML = TUT[G.tut.step][1](); }
onKeys.push(updKeyLabels); updKeyLabels();
addEventListener('keydown', e => {
  if (capturingKey()) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  down.add(e.code); const a = actOf(e.code);
  if (e.code === 'Tab' || a === 'map') e.preventDefault();
  if (G.mode === 'reveal' && revealT > 1.5) { revealT = 99; return; }
  if (EX.X.watching && G.mode === 'play') { if (actOf(e.code) !== 'mute' && actOf(e.code) !== 'talk') { EX.camKey(e.code); e.preventDefault(); return; } }
  if (e.code === 'Escape' && !$('disgMenu').classList.contains('hide')) { EX.closeDisguiseMenu(); return; }
  if (e.code === 'Escape' && EX.X.pulseOpen) { EX.closePulse(); return; }
  if (e.code === 'Escape') { if (taskOpen()) { closeTask(); currentTask = null; } else if (!$('mapUI').classList.contains('hide')) closeMapUI(); else if (!$('sabMenu').classList.contains('hide')) closeSabMenu(); else if (settingsOpen()) closeSettings(); else if (G.mode === 'meeting') openSettings(camera, { inGame: true, onLeave: () => { G.conn?.send({ t: 'leave' }); backToMenu(); } }); return; }
  if (e.code === 'Enter' && G.tut && !$('tutNext').classList.contains('hide') && G.mode === 'play') { nextTut(); return; }
  if (a === 'mute') { V.muted = !V.muted; applyTx(); toast(V.muted ? 'Micrófono silenciado' : 'Micrófono activado', 1500); }
  if (a === 'talk') { V.ptt = true; applyTx(); }
  if (a === 'chat' && G.mode === 'lobby' && !G.conn?.local) { $('lbChat').classList.remove('hide'); unlock(); setTimeout(() => $('lbInp').focus(), 0); }
  if (a === 'chat' && G.mode === 'play' && G.role === 'impostor' && !G.dead && G.nImp > 1 && !taskOpen()) { $('teamChat').classList.add('open'); unlock(); setTimeout(() => $('tcInp').focus(), 0); return; }
  if (G.mode === 'lobby' && a === 'use') { if (nearBook()) { unlock(); openCustom(); } else if (nearBoard()) { unlock(); showSub('gameSet'); drawGameSet(); } }
  if (G.mode !== 'play' || taskOpen() || G.scare) return;
  if (a === 'map') toggleMap();
  if (a === 'use') doUse(); if (a === 'report') doReport(); if (a === 'kill') doKill(); if (a === 'vent') doVent(); if (a === 'sabotage') openSabMenu(); if (a === 'ability') doAbility();
  if (a === 'disguise') EX.openDisguiseMenu(); if (a === 'lantern') EX.doLamp(); if (a === 'pulse') EX.togglePulse();
  if (a === 'drag' && EX.X.drag != null) G.conn.send({ t: 'drop' });
});
addEventListener('keyup', e => { down.delete(e.code); if (actOf(e.code) === 'talk') { V.ptt = false; applyTx(); } });
addEventListener('blur', () => down.clear());
$('aDisg').onclick = () => EX.openDisguiseMenu(); $('aLamp').onclick = () => EX.doLamp(); $('aPulse').onclick = () => EX.togglePulse(); $('aDrag').onclick = () => { if (EX.X.drag != null) G.conn.send({ t: 'drop' }); else toast(`Mantén ${K('drag')} junto a un cuerpo para arrastrarlo.`); };
$('pulseX').onclick = () => EX.closePulse(); $('disgX').onclick = () => { EX.closeDisguiseMenu(); lockSoonReq(); };
$('aUse').onclick = () => doUse(); $('aRep').onclick = () => doReport(); $('aKill').onclick = () => doKill(); $('aVent').onclick = () => doVent(); $('aSab').onclick = () => openSabMenu(); $('aAbil').onclick = () => doAbility();
$('bMap').onclick = () => toggleMap(); $('bSet').onclick = () => { unlock(); openPause(); }; $('bSet2').onclick = $('bSet').onclick;
$('bMic').onclick = $('bMic2').onclick = () => { if (V.status !== 'on') { getMic(S.micDevice).then(ok => toast(ok ? 'Micrófono activado' : 'No se pudo usar el micrófono (permiso bloqueado).')); return; } V.muted = !V.muted; applyTx(); };
$('taskX').onclick = () => { closeTask(); currentTask = null; lockSoonReq(); };
$('mapUI').onclick = () => { closeMapUI(); lockSoonReq(); };
function toggleMap() { if ($('mapUI').classList.contains('hide')) { unlock(); $('mapUI').classList.remove('hide'); drawMapNow(); if (G.tut) G.tut.map = true; } else { closeMapUI(); lockSoonReq(); } }
function closeMapUI() { $('mapUI').classList.add('hide'); }
function drawMapNow() { drawMap($('mapC').getContext('2d'), { me: G.me, tasks: G.tasks, done: G.done, role: G.role, sab: G.sab }); $('mapTitle').textContent = MAP.name.toUpperCase() + ' — ' + (roomAt(G.me.x, G.me.z)?.name || 'Exterior').toUpperCase(); }

// ---------------- Acciones ----------------
const fwd = () => [Math.sin(G.me.ry), Math.cos(G.me.ry)];
function facing(x, z, maxD, minDot = .25) { const dx = x - G.me.x, dz = z - G.me.z, d = Math.hypot(dx, dz); if (d > maxD) return false; if (d < .9) return true; const [fx, fz] = fwd(); return (dx * fx + dz * fz) / d > minDot; }
const nearBook = () => Math.hypot(LOBBY.book.x - G.me.x, LOBBY.book.z - G.me.z) < 2;
const nearBoard = () => Math.hypot(LOBBY.board.x - G.me.x, LOBBY.board.z - G.me.z) < 2;
function useTarget() {
  const s = G.sab;
  if (s && !G.dead) {
    if (s.kind === 'apagon' && Math.hypot(MAP.FUSE.x - G.me.x, MAP.FUSE.z - G.me.z) < 2.3) return { k: 'fuse', label: 'Arreglar los fusibles' };
    if (s.kind === 'fuego') for (let i = 0; i < 2; i++) { const p = MAP.FIRE.pts[i]; if (!s.pts[i] && Math.hypot(p.x - G.me.x, p.z - G.me.z) < 2.4) return { k: 'fire', pt: i, label: 'Apagar el fuego' }; }
  }
  if (!G.dead && EX.X.drag != null) { const c = EX.closetNear(); if (c) return c.body ? { k: 'none', label: 'Ese escondite ya está ocupado' } : { k: 'hide', i: c.i, label: 'Esconder el cuerpo aquí' }; return null; }
  if (!G.dead && MAP.RACK && EX.X.camsBroken > now() && Math.hypot(MAP.RACK.x - G.me.x, MAP.RACK.z - G.me.z) < 2.4) return G.role === 'engineer' ? { k: 'rack', label: 'Reparar las cámaras' } : { k: 'none', label: '⚡ Solo el ingeniero puede reparar las cámaras' };
  if (!G.dead) { const bn = battNear(); if (bn != null) return { k: 'batt', id: bn, label: `Recoger la pila (${G.inv || 0}/2)` }; }
  if (!G.dead && battOn() && MAP.STATION && Math.hypot(MAP.STATION.x - G.me.x, MAP.STATION.z - G.me.z) < 2.3) return G.inv > 0 ? { k: 'station', label: 'Cambiar las pilas del farol' } : { k: 'none', label: '🔋 Necesitas una pila nueva: búscalas por el mapa' };
  if (!G.dead) { const dn = EX.doorNear(); if (dn) return { k: 'door', d: dn, label: 'Abrir la puerta' }; }
  if (G.role !== 'impostor') for (const id of G.tasks) { if (G.done.has(id)) continue; const t = MAP.TASKS[id]; if (facing(t.x, t.z, 1.7, -.2)) return { k: 'task', id, label: t.name }; }
  if (!G.dead && MAP.SECURITY && Math.hypot(MAP.SECURITY.x - G.me.x, MAP.SECURITY.z - G.me.z) < 1.5) return { k: 'cams', label: 'Ver las cámaras de seguridad' };
  if (!G.dead) { const c = EX.closetNear(); if (c) return { k: 'closet', i: c.i, label: c.target ? 'Cerrar' : (c.kind === 'baul' ? 'Abrir el baúl' : c.kind === 'taquilla' ? 'Abrir la taquilla' : 'Abrir el armario') }; }
  if (!G.dead) for (const it of interactables) if (now() > it.cd && facing(it.x, it.z, it.r, -.2)) return { k: 'inter', it, label: it.label };
  if (!G.dead && Math.hypot(MAP.BELL.x - G.me.x, MAP.BELL.z - G.me.z) < 3.7) {
    if (G.sab) return { k: 'none', label: 'No se puede llamar a reunión durante un sabotaje' };
    const left = (G.settings.emergencies ?? 1) - G.emergUsed, cd = 15000 - (now() - G.lastMeeting);
    if (left > 0 && cd <= 0) return { k: 'bell', label: `Tocar ${MAP.bellName} (${left})` }; return { k: 'none', label: left > 0 ? `Disponible en ${Math.ceil(cd / 1000)} s` : 'Ya usaste tus reuniones de emergencia' };
  }
  return null;
}
function bodyTarget() { if (G.dead) return null; for (const [id, c] of G.bodies) { if (c.hidden || c.dragBy) continue; const b = c.info; if (Math.hypot(b.x - G.me.x, b.z - G.me.z) < 3.2 && lineClear(G.me.x, G.me.z, b.x, b.z)) return id; } return null; }
function killTarget() {
  if (G.dead || !(G.role === 'impostor' || G.role === 'sheriff') || (G.role === 'sheriff' && !EX.X.bullets) || EX.X.drag != null) return null; let best = null, bd = G.role === 'sheriff' ? 6 : 2.5;
  G.players.forEach((p, id) => { if (id === G.myId || p.dead || !p.c || (G.role === 'impostor' && G.mates.includes(id))) return; const d = Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z); if (d < bd && facing(p.c.x, p.c.z, bd, G.role === 'sheriff' ? .9 : .45) && lineClear(G.me.x, G.me.z, p.c.x, p.c.z)) { bd = d; best = id; } });
  return best;
}
function abilTarget() {
  if (G.dead) { const k = HAUNTS[G.hauntIdx]; return { k: 'haunt', label: `Asustar: ${k[1].toLowerCase()}`, cd: Math.max(0, (G.hauntCd - now()) / 1000), max: 12 }; }
  if (G.role === 'doctor') {
    if (!G.protect) { let best = null, bd = 2.6; G.players.forEach((p, id) => { if (id === G.myId || p.dead || !p.c) return; const d = Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z); if (d < bd && facing(p.c.x, p.c.z, 2.6, .4)) { bd = d; best = id; } }); return best != null ? { k: 'protect', id: best, label: `Proteger a ${G.players.get(best).name}` } : { k: 'off' }; }
    if (!G.revived && G.bodies.has(G.protect)) { const b = G.bodies.get(G.protect).info; if (Math.hypot(b.x - G.me.x, b.z - G.me.z) < 3) return { k: 'revive', label: `Revivir a ${G.players.get(G.protect)?.name || ''}` }; }
    return { k: 'off' };
  }
  if (G.role === 'sheriff') {
    if (G.interUsed) return { k: 'off', count: 0 };
    let best = null, bd = 2.8; G.players.forEach((p, id) => { if (id === G.myId || p.dead || !p.c) return; const d = Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z); if (d < bd && facing(p.c.x, p.c.z, 2.8, .4)) { bd = d; best = id; } });
    return best != null ? { k: 'interrogate', id: best, label: `Interrogar a ${G.players.get(best).name}`, count: 1 } : { k: 'off', count: 1 };
  }
  if (G.role === 'engineer') { const cd = Math.max(0, (G.alarmCd - now()) / 1000); return { k: 'alarm', label: `Poner una alarma aquí (${G.alarms.length}/2)`, cd, max: 5, count: 2 - G.alarms.length }; }
  if (G.role === 'detective') { for (const [id, c] of G.bodies) { if (G.investigated.has(id)) continue; const b = c.info; if (Math.hypot(b.x - G.me.x, b.z - G.me.z) < 3 && lineClear(G.me.x, G.me.z, b.x, b.z)) return { k: 'investigate', id, label: 'Buscar la huella del asesino' }; } return { k: 'off' }; }
  return null;
}
const ventHere = () => G.role === 'impostor' && !G.dead ? MAP.VENTS.find(v => Math.hypot(v.x - G.me.x, v.z - G.me.z) < 1.3) : null;
function doUse() {
  const u = useTarget(); if (!u) return;
  const fast = G.role === 'engineer';
  if (u.k === 'hide') { G.conn.send({ t: 'hide', closet: u.i }); return; }
  if (u.k === 'closet') { G.conn.send({ t: 'closet', i: u.i }); return; }
  if (u.k === 'cams') { EX.startWatching(); return; }
  if (u.k === 'batt') { G.conn.send({ t: 'pickBatt', id: u.id }); return; }
  if (u.k === 'door') { EX.openDoor(u.d); return; }
  if (u.k === 'station') { unlock(); currentTask = 'pilas'; openTask({ name: 'Cambiar las pilas del farol', type: 'pilas', fast, battery: G.battery }, () => { G.conn.send({ t: 'recharge' }); currentTask = null; lockSoonReq(); }); return; }
  if (u.k === 'rack') { unlock(); currentTask = 'rack'; openTask({ name: 'Reparar las cámaras', type: 'cables' }, () => { G.conn.send({ t: 'fixCams' }); currentTask = null; lockSoonReq(); }); return; }
  if (u.k === 'fuse') { unlock(); currentTask = 'fix'; openTask({ name: 'Caja de fusibles', type: 'fusibles', fast }, () => { G.conn.send({ t: 'fix', pt: 0 }); currentTask = null; lockSoonReq(); }); }
  if (u.k === 'fire') { unlock(); currentTask = 'fix'; G.fixPt = u.pt; openTask({ name: '¡Apaga el fuego!', type: 'fuego', fast }, () => { G.conn.send({ t: 'fix', pt: u.pt }); currentTask = null; lockSoonReq(); }); }
  if (u.k === 'task' && pairTask(MAP, u.id) && ![...G.players.values()].some(p => p.id !== G.myId && !p.dead && p.c && Math.hypot(p.c.x - MAP.TASKS[u.id].x, p.c.z - MAP.TASKS[u.id].z) < 3.8)) { toast('👥 Misión en pareja: necesitas que alguien esté a tu lado. ¿En quién confías?', 4000); SFX.bad(); return; }
  if (u.k === 'task') { unlock(); currentTask = u.id; openTask({ ...MAP.TASKS[u.id], id: u.id }, () => { G.done.add(u.id); G.conn.send({ t: 'task', id: u.id }); renderTasks(); toast('¡Misión completada!'); currentTask = null; lockSoonReq(); }); }
  if (u.k === 'inter') { u.it.cd = now() + 1500; u.it.fn(); return; }
  if (u.k === 'bell') { G.emergUsed++; G.conn.send({ t: 'emergency' }); }
}
function doReport() { if (G.sab?.kind === 'fuego') return toast('¡Primero apaguen el incendio!'); const b = bodyTarget(); if (b != null) G.conn.send({ t: 'report', body: b }); }
function doKill() {
  const t = killTarget(); if (t == null || (G.role !== 'sheriff' && now() < G.killCdEnd)) return;
  const style = G.role === 'sheriff' ? 'apuñalar' : (KILL_STYLES.includes(S.cos.kill) ? S.cos.kill : KILL_STYLES[Math.random() * 4 | 0]);
  G.killAnim = { t: 0, style: G.role === 'sheriff' ? 'disparo' : style }; SFX.swing();
  if (G.role === 'sheriff') { G.conn?.send({ t: 'kill', target: t, style }); flash(.5); return; }
  setTimeout(() => G.conn?.send({ t: 'kill', target: t, style }), 250);
  G.killCdEnd = now() + G.settings.killCd * 1000;
}
function doVent() {
  const v = ventHere(); if (!v || now() < G.ventCd || EX.X.drag != null) return; const grp = MAP.VENTS.filter(x => x.g === v.g); const nx = grp[(grp.indexOf(v) + 1) % grp.length];
  G.ventCd = now() + 700; SFX.vent(); $('veil').style.transition = 'opacity .15s'; $('veil').style.opacity = 1;
  G.conn.send({ t: 'vent', from: MAP.VENTS.indexOf(v), to: MAP.VENTS.indexOf(nx) });
  setTimeout(() => { G.me.x = nx.x; G.me.z = nx.z; collide(G.me); $('veil').style.opacity = 0; toast(`Pasadizo → ${nx.room}`, 1500); setTimeout(() => $('veil').style.transition = 'opacity .5s', 200); }, 180);
}
function doAbility() {
  const a = abilTarget(); if (!a || a.k === 'off') return;
  if (a.k === 'haunt') { if (a.cd > 0) return; G.conn.send({ t: 'haunt', kind: HAUNTS[G.hauntIdx][0] }); G.hauntCd = now() + 12000; G.hauntIdx = (G.hauntIdx + 1) % HAUNTS.length; return; }
  if (a.k === 'protect') G.conn.send({ t: 'protect', target: a.id });
  if (a.k === 'interrogate') { G.interUsed = true; G.conn.send({ t: 'interrogate', target: a.id }); SFX.click(); }
  if (a.k === 'alarm') { if (a.cd > 0) return; G.alarmCd = now() + 5000; G.conn.send({ t: 'alarm' }); SFX.ok(); }
  if (a.k === 'revive') G.conn.send({ t: 'revive' });
  if (a.k === 'investigate') { unlock(); currentTask = 'clue'; openTask({ name: 'Buscar la huella', type: 'huellas' }, () => { G.investigated.add(a.id); G.conn.send({ t: 'investigate', body: a.id }); currentTask = null; lockSoonReq(); }); }
}

// =====================================================================
// COLISIONES
// =====================================================================
function collide(p) {
  for (let pass = 0; pass < 2; pass++) for (const c of colliders) {
    if (Math.abs(c.x0 - p.x) > 30 && Math.abs(c.x1 - p.x) > 30) continue;
    const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < RAD * RAD) { if (d2 > 1e-7) { const d = Math.sqrt(d2); p.x = cx + dx / d * RAD; p.z = cz + dz / d * RAD; } else { const l = p.x - c.x0, r = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z, m = Math.min(l, r, t, b); if (m === l) p.x = c.x0 - RAD; else if (m === r) p.x = c.x1 + RAD; else if (m === t) p.z = c.z0 - RAD; else p.z = c.z1 + RAD; } }
  }
  bounds(p);
}
function bounds(p) { if (G.mode === 'lobby') { p.x = clamp(p.x, LOBBY.x0 + .5, LOBBY.x1 - .5); p.z = clamp(p.z, LOBBY.z0 + .5, LOBBY.z1 - .5); } else { p.x = clamp(p.x, .4, MAP.W - .4); p.z = clamp(p.z, .4, MAP.H - .4); } }

// =====================================================================
// BUCLE PRINCIPAL
// =====================================================================
const clock = new THREE.Clock();
let fpsT = 0, fpsN = 0, sendT = 0, bolt = -1, nextBolt = 8, lastRoom = '', bobY = 0, stepPhase = 0;
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const lightCands = [];
// resolución automática: si el juego no llega a los FPS de tu pantalla baja un poco la resolución interna, y la sube cuando sobra
const AR = { t: 0, n: 0, best: 0, good: 0 };
function autoRes(dt) {
  if (!(G.mode === 'play' || G.mode === 'lobby' || G.mode === 'menu') || document.hidden) { AR.t = AR.n = 0; return; }
  AR.t += dt; AR.n++; if (AR.t < 2) return;
  const fps = AR.n / AR.t; AR.t = AR.n = 0; AR.best = Math.max(AR.best * .98, fps);
  // objetivo: nunca por debajo de ~60 FPS (en pantallas de 120-240 Hz no se baja la calidad solo por no llegar a 240)
  const low = Math.min(55, AR.best * .9);
  if (fps < low && DYN.k > .6) { setDyn(Math.max(.6, +(DYN.k - .1).toFixed(2))); AR.good = 0; }
  else if ((fps > 72 || fps > AR.best * .95) && DYN.k < 1 && ++AR.good >= 4) { setDyn(Math.min(1, +(DYN.k + .05).toFixed(2))); AR.good = 0; }
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), window.__maxDt || .05), t = clock.elapsedTime;
  fpsN++; fpsT += dt; if (fpsT > .5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS · ' + Q.preset.toUpperCase() + (DYN.k < 1 ? ' · ' + Math.round(DYN.k * 100) + '%' : ''); fpsN = 0; fpsT = 0; }
  if (G.mode === 'boot') return;
  const GL = Grade.live; if (GL) GL.time.value = t;

  // ---------- ambiente ----------
  const room = G.mode === 'lobby' ? null : G.mode === 'menu' ? roomAt(camera.position.x, camera.position.z) : roomAt(G.me.x, G.me.z);
  const outside = G.mode === 'lobby' ? false : !room || !!room.open; // el lobby es la capilla (dentro)
  const rainy = G.mode === 'lobby' || MAP.rainOut;
  nextBolt -= dt; if (nextBolt < 0) { nextBolt = rnd(9, 20); if (rainy) { bolt = 0; if (AC) SFX.thunder(); } }
  let fl = 0; if (bolt >= 0) { bolt += dt; fl = bolt < .08 ? 1 : bolt < .16 ? .1 : bolt < .25 ? .8 : Math.max(0, 1 - (bolt - .25) * 3) * .5; if (bolt > 1) bolt = -1; }
  rainMat.uniforms.t.value = t; rainMat.uniforms.flash.value = fl;
  if (GL) GL.flash.value = fl * (outside ? .12 : .03);
  hemi.intensity = (outside ? (MAP.sky && G.mode !== 'lobby' ? .45 : .55) : .28) + fl * (outside ? 2.5 : .3);
  const lightsOn = !G.blackout;
  const cpx = camera.position.x, cpz = camera.position.z;
  for (const f of flames) { if (!f.wp) { f.wp = new THREE.Vector3(); f.f.getWorldPosition(f.wp); } const near = Math.abs(f.wp.x - cpx) < 24 && Math.abs(f.wp.z - cpz) < 24; f.f.visible = f.c.visible = lightsOn && near; if (!near) continue; const k = .85 + .15 * Math.sin(t * 13 + f.s) * Math.sin(t * 7.3 + f.s * 2); if (!f.bulb) f.f.scale.set(.12 * k, .2 * (2 - k), 1); }
  for (const a of animated) a.fn(t, dt);
  if (dust.pts.visible) { for (let i = 0; i < dust.N; i++) dust.p[i * 3 + 1] += Math.sin(t * .3 + i) * dt * .04; dust.pts.geometry.attributes.position.needsUpdate = true; }
  rain.l.visible = outside && rainy; if (rain.l.visible) { const p = rain.p; for (let i = 0; i < rain.N; i++) { const o = i * 6; p[o + 1] -= dt * 16; p[o + 4] -= dt * 16; if (p[o + 1] < 0) { const x = camera.position.x + rnd(-14, 14), z = camera.position.z + rnd(-14, 14), y = rnd(8, 14); p.set([x, y, z, x + .04, y - .55, z + .02], o); } } rain.l.geometry.attributes.position.needsUpdate = true; }
  let fireNear = 0; for (const f of fires) fireNear = Math.max(fireNear, 1 - Math.hypot(f.x - G.me.x, f.z - G.me.z) / 8);
  if (G.sab?.kind === 'fuego') MAP.FIRE.pts.forEach((p, i) => { if (fireFx.on[i]) fireNear = Math.max(fireNear, 1.4 - Math.hypot(p.x - G.me.x, p.z - G.me.z) / 10); });
  setAmbience(G.mode === 'lobby' ? ['viento'] : room?.wall === 'tent' ? [...(room.amb || []), 'carpa'] : room?.amb || ['viento'], { outside, fire: clamp(fireNear, 0, 1), rainy });
  setVerb(verbKind(room, outside));
  for (const m of fluoMeshes) m.material.emissiveIntensity = G.blackout ? .05 : G.flickT > 0 && Math.random() < .5 ? .1 : 2.2;
  updateFire(dt); updateFx(dt); updateScares(dt, t); EX.updateExtras(dt, t); updateBattery(dt, t);

  cullChunks(camera, 40); autoRes(dt);
  // ---------- modos ----------
  if (G.mode === 'menu') { menuCam(t); updateGuests(dt, t); updateLights(t); render(); return; }
  if (G.mode === 'reveal') { revealT += dt; stageAnim(ST.reveal, dt, t, revealT); if (revealT >= 99) { revealT = 0; $('veil').style.opacity = 1; G.mode = 'x'; setTimeout(() => { $('reveal').classList.add('hide'); $('veil').style.opacity = 0; beginPlay(); }, 500); } renderTo(ST.reveal.sc, ST.reveal.cam); return; }
  if (G.mode === 'x') { renderTo(ST.reveal.sc, ST.reveal.cam); return; }
  if (G.mode === 'over') { stageAnim(ST.end, dt, t, t); renderTo(ST.end.sc, ST.end.cam); return; }
  if (G.mode === 'eject') { ejectAnim(dt, t); renderTo(ej.sc, ej.cam); voiceRoute(); return; }

  // ---------- movimiento en primera persona ----------
  const canMove = (G.mode === 'play' || G.mode === 'lobby') && !taskOpen() && !G.scare && !settingsOpen() && document.activeElement?.tagName !== 'INPUT' && $('sabMenu').classList.contains('hide') && !EX.X.watching && $('disgMenu').classList.contains('hide');
  let mx = 0, mz = 0;
  if (canMove) { if (held('forward') || down.has('ArrowUp')) mz++; if (held('back') || down.has('ArrowDown')) mz--; if (held('left') || down.has('ArrowLeft')) mx--; if (held('right') || down.has('ArrowRight')) mx++; }
  const sneak = held('sneak') && !G.dead && G.mode === 'play';
  const moving = !!(mx || mz);
  if (moving) {
    const [fx, fz] = fwd(), rx = -fz, rz = fx, l = Math.hypot(mx, mz);
    const sp = (G.dead ? 5.4 : sneak ? 1.9 : 4.0) * EX.speedMul() * (G.settings.speed || 1) * dt;
    G.me.x += (fx * mz + rx * mx) / l * sp; G.me.z += (fz * mz + rz * mx) / l * sp;
    if (!G.dead) collide(G.me); else bounds(G.me);
    const prev = stepPhase; stepPhase += dt * (sneak ? 6 : 9.5);
    if (Math.floor(prev / Math.PI) !== Math.floor(stepPhase / Math.PI) && !G.dead) SFX.step(sneak, surfAt(G.me.x, G.me.z));
  }
  $('sneak').classList.toggle('hide', !(sneak && G.mode === 'play'));
  const bobAmt = S.bob && moving && !G.dead ? (sneak ? .025 : .05) : 0;
  bobY += (Math.abs(Math.sin(stepPhase)) * bobAmt - bobY) * Math.min(1, dt * 12);
  if (G.mode === 'meeting' || G.mode === 'splash') {
    const look = Math.atan2(MAP.BELL.x - G.me.x, MAP.BELL.z - G.me.z); G.me.ry += Math.atan2(Math.sin(look - G.me.ry), Math.cos(look - G.me.ry)) * Math.min(1, dt * 3); G.me.pitch += (-.2 - G.me.pitch) * Math.min(1, dt * 3);
  }
  let eye = G.dead ? 1.55 + Math.sin(t * 1.5) * .05 : EYE, shake = 0;
  if (G.scare?.cine) { if (CINE.on) updateCine(dt, t); if (Grade.live) Grade.live.danger.value = CINE.on ? .35 : Grade.live.danger.value; } else if (G.scare) { const r = scareAnim(dt); eye += r.dy; shake = r.shake; } else G.roll *= .9;
  let dragRoll = 0; if (G.mode === 'play' && !G.dead) { const dc = EX.dragCam(t, moving); eye += dc.dy; dragRoll = dc.roll; }
  camera.position.set(G.me.x + (Math.random() - .5) * shake, eye + bobY + (Math.random() - .5) * shake, G.me.z);
  camera.rotation.set(G.me.pitch, G.me.ry + Math.PI, Math.sin(stepPhase) * bobAmt * .15 + G.roll + dragRoll);
  if (CINE.on) cineCamera(camera);
  camera.updateMatrixWorld();
  updateViewmodel(dt, t, moving, bobAmt);
  // farol propio
  camera.getWorldDirection(tmp2); tmp.copy(camera.position).addScaledVector(tmp2, .2); tmp.y += .32; if (!vm.g.visible) tmp.set(G.me.x, 1.3, G.me.z);
  const dark = G.blackout && G.role !== 'impostor';
  lantern.position.copy(tmp); lantern.intensity = G.dead ? 0 : (dark ? 3.5 : 9) * (.95 + Math.sin(t * 9) * .05) * (G.scare?.style === 'arrastrar' ? Math.max(0, 1 - G.scare.t) : 1) * EX.myLampK() * (G.mode === 'play' ? battK(t) : 1);
  lantern.distance = dark ? 5 : 10;
  G.fogK += ((G.sab?.kind === 'niebla' ? 1 : 0) - G.fogK) * Math.min(1, dt * .8);
  scene.fog.density = Q.fog * (dark && !G.dead ? 2.4 : 1) * (outside ? .6 : 1) * (1 + G.fogK * (G.role === "impostor" ? 2 : 6));
  scene.fog.color.setRGB(.0015 + G.fogK * .035, .001 + G.fogK * .035, .003 + G.fogK * .04);
  // red
  sendT += dt; if (sendT > .05 && (G.mode === 'play' || G.mode === 'lobby')) { sendT = 0; G.conn?.send({ t: 'move', x: +G.me.x.toFixed(2), z: +G.me.z.toFixed(2), ry: +G.me.ry.toFixed(2), mv: moving ? 1 : 0, sn: sneak ? 1 : 0 }); }
  if (G.conn?.local) for (const b of G.conn.bots) b.update(dt);
  // música de tensión (sabotajes y muertes cercanas)
  if (G.mode === 'play' && !G.dead && !G.scare) setMusic(G.sab || now() < G.tensionT ? 'tension' : 'game');

  updateGuests(dt, t);
  updateLights(t); if (CINE.on) cineLights(lantern, pool);
  if (G.mode === 'play') { EX.grabUpdate(dt, held('drag') && !taskOpen()); $('hud').classList.toggle('hide', !!G.scare || EX.X.watching); if (EX.X.watching) { $('prompt').classList.add('hide'); $('cross').classList.add('hide'); } if (G.scare) { $('prompt').classList.add('hide'); $('cross').classList.add('hide'); } else if (!EX.X.watching) { $('cross').classList.remove('hide'); updateHud(t); tutCheck(); } }
  if (G.mode === 'lobby') { const nb = nearBook(), nd = nearBoard(); $('prompt').classList.toggle('hide', !nb && !nd); if (nb) $('prompt').innerHTML = `<b>${K('use')}</b> Libro de visitas: personalizar`; else if (nd) $('prompt').innerHTML = `<b>${K('use')}</b> Tablón: ajustes de la partida`; }
  camera.getWorldDirection(tmp2); setListener(camera.position, tmp2);
  voiceRoute();
  const rn = G.mode === 'lobby' ? 'PATIO DE ENTRADA' : (room?.name || '').toUpperCase();
  if (rn !== lastRoom) { lastRoom = rn; $('roomName').style.opacity = 0; setTimeout(() => { $('roomName').textContent = rn; $('roomName').style.opacity = 1; }, 250); }
  // con una misión 3D abierta el mapa de fondo se dibuja menos (la misión va más fluida)
  const t3 = taskEl.classList.contains('t3d') && !taskEl.classList.contains('hide');
  if (EX.X.watching && G.mode === 'play') EX.renderWatch(t); else if (!t3 || (bgFrame++ % 6) === 0) render();
}
// ---------------- Menú: recorrido por los 3 mapas (vuelta por la sala y paseo por un pasillo) ----------------
const SHOT_T = 9, TOUR = { shots: null, k: 0, t0: 0, busy: false, map: null };
function tourShots(m) {
  const out = [{ k: 'orbit' }];
  const c = m.ROOMS.filter(r => r.corridor).flatMap(r => r.rects).map(([x0, z0, x1, z1]) => ({ x0, z0, x1, z1, L: Math.max(x1 - x0, z1 - z0) })).sort((a, b) => b.L - a.L)[0];
  if (c) { const ax = c.x1 - c.x0 >= c.z1 - c.z0, mid = ax ? (c.z0 + c.z1) / 2 : (c.x0 + c.x1) / 2, a = (ax ? c.x0 : c.z0) + 2, b = (ax ? c.x1 : c.z1) - 2, L = Math.min(17, b - a), st = a + Math.random() * Math.max(0, b - a - L), rev = Math.random() < .5; out.push({ k: 'dolly', ax, mid, from: rev ? st + L : st, to: rev ? st : st + L }); }
  return out;
}
async function nextShot() {
  if (TOUR.busy) return; TOUR.busy = true;
  const veil = $('veil'); veil.style.transition = 'opacity .6s'; veil.style.opacity = 1; await sleep(650);
  let k = TOUR.k + 1;
  if (k >= TOUR.shots.length) { // siguiente mapa
    const ids = MAP_LIST.map(m => m.id), nid = ids[(ids.indexOf(MAP.id) + 1) % ids.length];
    if (G.mode !== 'menu') { veil.style.opacity = 0; TOUR.busy = false; return; }
    buildMap(nid); afterMapBuilt(); await Promise.race([hdReady(), sleep(2500)]); warmUp();
    TOUR.shots = tourShots(MAP); k = 0;
  }
  TOUR.k = k; TOUR.t0 = now(); TOUR.map = MAP.id; veil.style.opacity = 0; TOUR.busy = false;
}
function menuCam(t) {
  if (!TOUR.shots || TOUR.map !== MAP.id) { TOUR.shots = tourShots(MAP); TOUR.k = 0; TOUR.t0 = now(); TOUR.map = MAP.id; }
  const e = (now() - TOUR.t0) / 1000, sh = TOUR.shots[TOUR.k];
  if (e > SHOT_T && !TOUR.busy && !G.mode.startsWith('x')) nextShot();
  if (sh.k === 'dolly') { // caminar despacio por el pasillo mirando a los lados
    const f = Math.min(1, e / SHOT_T), p = sh.from + (sh.to - sh.from) * f, dir = Math.sign(sh.to - sh.from), yaw = Math.sin(e * .45) * .45, bob = Math.sin(e * 3.2) * .03;
    const x = sh.ax ? p : sh.mid + Math.sin(e * .3) * .3, z = sh.ax ? sh.mid + Math.sin(e * .3) * .3 : p;
    camera.position.set(x, 1.58 + bob, z);
    const fx = sh.ax ? dir : 0, fz = sh.ax ? 0 : dir, c = Math.cos(yaw), s = Math.sin(yaw);
    camera.lookAt(x + fx * c - fz * s, 1.45 + Math.sin(e * .7) * .05, z + fx * s + fz * c);
    lantern.position.copy(camera.position); lantern.position.y += .25; lantern.intensity = 9 + Math.sin(e * 13) * .6;
  } else {
    const c = MAP.menuCam, a = t * .05; camera.position.set(c.x + Math.cos(a) * c.r, c.y + Math.sin(t * .2) * .2, c.z + Math.sin(a) * c.r * .8); camera.lookAt(c.x, 1.3, c.z);
    lantern.intensity = 0;
  }
  scene.fog.density = Q.fog; camera.getWorldDirection(tmp2); setListener(camera.position, tmp2); vm.g.visible = false;
}
function updateFire(dt) {
  const f = fireFx, on = f.on[0] || f.on[1]; f.pts.visible = on; if (!on) return;
  for (let i = 0; i < f.N; i++) {
    const h = f.home[i]; f.life[i] += dt * rnd(.6, 1.2);
    if (f.life[i] > 1 || !f.on[h]) { f.life[i] = 0; const p = MAP.FIRE.pts[h]; f.p.set(f.on[h] ? [p.x + rnd(-1, 1), rnd(0, .3), p.z + rnd(-1, 1)] : [0, -50, 0], i * 3); }
    else { f.p[i * 3 + 1] += dt * rnd(1.2, 2.4); f.p[i * 3] += Math.sin(f.life[i] * 9 + i) * dt * .3; }
    const k = f.life[i]; f.c.set([1, .75 - k * .6, .25 - k * .25].map(v => Math.max(0, v) * (1 - k * .7)), i * 3);
  }
  f.pts.geometry.attributes.position.needsUpdate = true; f.pts.geometry.attributes.color.needsUpdate = true;
}
function updateViewmodel(dt, t, moving, bobAmt) {
  if (!vm.g.visible) return;
  const sway = moving ? Math.sin(stepPhase) * .012 : Math.sin(t * 1.6) * .004;
  vm.g.position.set(sway, -Math.abs(Math.cos(stepPhase)) * bobAmt * .5, 0);
  vm.right.rotation.set(Math.sin(t * 2) * .02, 0, 0); vm.right.position.set(.25, -.29, -.5);
  const ka = G.killAnim; if (!ka) return;
  ka.t += dt; const k = ka.t;
  const reset = () => { G.killAnim = null; vm.knife.visible = false; vm.rope.visible = false; vm.left.visible = false; vm.left.position.set(-.25, -.29, -.5); vm.left.rotation.set(0, 0, 0); vm.right.rotation.set(0, 0, 0); };
  if (ka.style === 'apuñalar') { vm.left.visible = vm.knife.visible = true; vm.left.position.set(-.16 + Math.min(k, .2) * .5, -.24 + (k < .15 ? k * 1.4 : .21 - (k - .15) * 2.2), -.4 - (k > .15 && k < .3 ? (k - .15) * 2 : 0)); vm.left.rotation.x = k < .15 ? k * 6 : .9 - (k - .15) * 4; if (k > .7) reset(); }
  else if (ka.style === 'estrangular') { vm.left.visible = vm.rope.visible = true; const pull = Math.min(1, k * 3) * (1 + Math.sin(k * 30) * .08); vm.left.position.set(-.12 - pull * .1, -.24, -.5); vm.right.position.set(.12 + pull * .1, -.24, -.5); vm.rope.scale.x = 1 + pull * .4; G.roll = Math.sin(k * 25) * .01; if (k > .9) reset(); }
  else if (ka.style === 'cuello') { vm.left.visible = true; vm.left.position.set(-.13, -.18, -.5); vm.right.position.set(.13, -.18, -.5); const tw = k < .3 ? 0 : Math.min(1, (k - .3) * 8); vm.left.rotation.z = tw * .9; vm.right.rotation.z = tw * .9; if (k > .8) reset(); }
  else if (ka.style === 'arrastrar') { vm.left.visible = true; const r = k < .3 ? k / .3 : 1 - (k - .3) / .5; vm.left.position.set(-.18, -.25, -.45 - r * .25); vm.left.rotation.x = -r * .5; if (k > .8) reset(); }
  else { vm.right.rotation.x = k < .1 ? -k * 6 : -.6 + (k - .1) * 2; if (k > .4) reset(); } // disparo del sheriff
}
// interpolación: los demás se dibujan ~110 ms en el pasado, entre dos posiciones reales del servidor → movimiento suave aunque la red tenga tirones
const INTERP = 100;
function pushSnap(p, t, x, z, ry) {
  const b = p.buf || (p.buf = []), l = b[b.length - 1];
  if (l && Math.hypot(x - l.x, z - l.z) > 4) b.length = 0; // teletransporte (ventila, reunión): sin deslizar
  b.push({ t, x, z, ry }); if (b.length > 12) b.shift();
}
function interp(p, c) {
  const b = p.buf; if (!b || !b.length) return false;
  const rt = performance.now() - INTERP, last = b[b.length - 1];
  if (performance.now() - last.t > 600) { p.buf = null; return false; }
  let a = b[0], z = last;
  if (rt <= b[0].t) z = a; else for (let i = 0; i < b.length - 1; i++) if (b[i].t <= rt && b[i + 1].t >= rt) { a = b[i]; z = b[i + 1]; break; }
  let k = z.t > a.t ? (rt - a.t) / (z.t - a.t) : 1;
  if (rt > last.t && b.length > 1) { const pv = b[b.length - 2]; a = pv; z = last; k = 1 + Math.min(100, rt - last.t) / Math.max(1, last.t - pv.t); } // se adelanta un poco si llega tarde
  k = Math.max(0, Math.min(1.6, k));
  c.x = a.x + (z.x - a.x) * k; c.z = a.z + (z.z - a.z) * k;
  let d = z.ry - a.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); c.ry = a.ry + d * Math.min(1, k);
  return true;
}
function updateGuests(dt, t) {
  G.players.forEach((p, id) => {
    const c = p.c; if (!c) return;
    const k = 1 - Math.pow(.0008, dt), px = c.x, pz = c.z;
    if (G.mode !== 'meeting' && G.mode !== 'splash' && !(G.scare && G.scare.by === p)) { if (!interp(p, c)) { c.x += (p.tx - c.x) * k; c.z += (p.tz - c.z) * k; c.ry = p.ry; } }
    c.speed = Math.hypot(c.x - px, c.z - pz) / Math.max(dt, 1e-4); if (c.speed < .4) c.speed = 0;
    const show = G.mode === 'menu' ? false : p.dead ? G.dead && G.mode === 'play' : true;
    c.root.visible = show && !CINE.hide.has(c);
    if (p.pet) { p.pet.visible = show && !p.dead && !CINE.hide.has(p.pet); if (p.pet.visible) updatePet(p.pet, c.x, c.z, c.ry, dt, t); }
    if (!show) return;
    animate(c, dt, t);
    const d = Math.hypot(c.x - G.me.x, c.z - G.me.z);
    if (c.label) c.label.visible = d < 13 && (G.mode !== 'play' || lineClear(G.me.x, G.me.z, c.x, c.z));
    if (c.speed > 1 && !p.sn && !p.dead && d < 16 && G.mode === 'play') { const ph = Math.floor(c.phase / Math.PI); if (ph !== c.lastStep) { c.lastStep = ph; stepAt(c.x, .1, c.z, false, surfAt(c.x, c.z)); } }
    const lvl = voices.has(id) ? voiceLevel(id) : 0, speaking = lvl > 4;
    c.speak.visible = speaking && (G.mode !== 'play' || d < 14);
    document.querySelector(`.pl[data-id="${id}"] .spk`)?.classList.toggle('on', speaking);
    document.querySelector(`.vc[data-id="${id}"] .spk`)?.classList.toggle('on', speaking);
  });
  if (G.myPet) { G.myPet.visible = (G.mode === 'play' || G.mode === 'lobby') && !G.dead && !CINE.hide.has(G.myPet); if (G.myPet.visible) updatePet(G.myPet, G.me.x, G.me.z, G.me.ry, dt, t); }
  const mine = myLevel() > 4; document.querySelector(`.pl[data-id="${G.myId}"] .spk`)?.classList.toggle('on', mine); document.querySelector(`.vc[data-id="${G.myId}"] .spk`)?.classList.toggle('on', mine);
  for (const b of ['bMic', 'bMic2']) { $(b).classList.toggle('off', V.status !== 'on' || V.muted); $(b).classList.toggle('live', transmitting() && mine); }
  G.bodies.forEach(c => { animate(c, dt, t); c.root.visible = G.mode === 'play' && !c.hidden && !CINE.hide.has(c); if (c.pool) c.pool.visible = G.mode === 'play'; });
  if (G.mode === 'play') EX.updateDrag(dt, t);
}
function updateLights(t) {
  const cx = camera.position.x, cz = camera.position.z; lightCands.length = 0;
  for (const a of anchors) { if (G.blackout && !a.always) continue; const d = Math.hypot(a.x - cx, a.z - cz); if (d > a.dist + 12) continue; lightCands.push([d - a.intensity * .1, a]); }
  G.players.forEach((p, pid) => { if (p.c && p.c.root.visible && !p.dead && G.mode !== 'menu' && EX.lampOn(pid)) { const d = Math.hypot(p.c.x - cx, p.c.z - cz); if (d < 14) lightCands.push([d, { x: p.c.x + Math.cos(p.c.ry) * .55 + Math.sin(p.c.ry) * .25, y: .75, z: p.c.z - Math.sin(p.c.ry) * .55 + Math.cos(p.c.ry) * .25, color: { r: 1, g: .68, b: .36 }, intensity: G.blackout ? 2.5 : 5, dist: G.blackout ? 4.5 : 7, flick: .05, seed: p.id }]); } });
  if (G.sab?.kind === 'fuego') MAP.FIRE.pts.forEach((p, i) => { if (fireFx.on[i]) lightCands.push([Math.hypot(p.x - cx, p.z - cz) - 3, { x: p.x, y: 1, z: p.z, color: { r: 1, g: .45, b: .12 }, intensity: 30, dist: 12, flick: .35, seed: i * 7 }]); });
  lightCands.sort((a, b) => a[0] - b[0]);
  const flick = G.flickT > 0;
  pool.forEach((l, i) => {
    const c = lightCands[i]; if (!c) { l.intensity = 0; return; } const a = c[1];
    l.position.set(a.x, a.y, a.z); l.color.setRGB(a.color.r, a.color.g, a.color.b); l.distance = a.dist;
    let k = 1 - a.flick + a.flick * Math.sin(t * 11 + a.seed) * Math.sin(t * 4.3 + a.seed * 2);
    if (a.fluo && Math.sin(t * 3.1 + a.seed * 7) > .985) k *= Math.random() < .6 ? .05 : 1; // fluorescentes que fallan
    if (flick) k *= Math.random() < .45 ? .03 : 1;
    l.intensity = a.intensity * k;
  });
}
function updateHud(t) {
  const u = useTarget(), b = bodyTarget(), kt = killTarget(), vh = ventHere(), ab = abilTarget();
  const kcd = Math.max(0, (G.killCdEnd - now()) / 1000), scd = Math.max(0, (G.sabCdEnd - now()) / 1000);
  setAct($('aUse'), !!u && u.k !== 'none', 0, 1); setAct($('aRep'), b != null && G.sab?.kind !== 'fuego', 0, 1);
  if (G.role === 'impostor' && !G.dead) setAct($('aKill'), kt != null && kcd <= 0, kcd, G.settings.killCd);
  if (G.role === 'sheriff' && !G.dead) setAct($('aKill'), kt != null, 0, 1, EX.X.bullets ? 1 : 0);
  if (G.role === 'impostor' && !G.dead) { setAct($('aVent'), !!vh, 0, 1); setAct($('aSab'), !G.sab, G.sab ? 0 : scd, 35); }
  if (ab) setAct($('aAbil'), ab.k !== 'off' && !(ab.cd > 0), ab.cd || 0, ab.max || 1, ab.count);
  if (ab?.k === 'haunt') $('abLbl').textContent = HAUNTS[G.hauntIdx][1].split(' ')[0];
  const X = EX.X, lt = EX.lampTarget(), gb = G.role === 'impostor' && !G.dead ? EX.bodyNear() : null;
  if (G.role === 'impostor' && !G.dead) {
    const dcd = Math.max(0, (X.disgCdEnd - now()) / 1000), lcd = Math.max(0, (X.lampCdEnd - now()) / 1000);
    setAct($('aDisg'), X.drag == null && !X.disgUntil, X.disgUntil ? 0 : dcd, 40); $('aDisg').classList.toggle('live', !!X.disgUntil);
    setAct($('aLamp'), lt != null, lcd, 45); setAct($('aDrag'), gb != null || X.drag != null, 0, 1); $('aDrag').querySelector('.lbl').textContent = X.drag != null ? 'SOLTAR' : 'ARRASTRAR';
  }
  if (G.role === 'doctor' && !G.dead) { setAct($('aPulse'), true, 0, 1); $('aPulse').classList.toggle('live', X.pulseOpen); }
  if (G.role === 'sheriff') $('aKill').classList.toggle('hide', !X.bullets || G.dead);
  // botones de contexto: solo aparecen cuando se pueden usar
  const show = (id, on) => { const el = $(id); if (el.classList.contains('hide')) return false; const was = !el.classList.contains('gone'); if (was !== on) { el.classList.toggle('gone', !on); if (on) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } } return on; };
  const useOn = show('aUse', !!u && u.k !== 'none'), repOn = show('aRep', b != null && G.sab?.kind !== 'fuego'), ventOn = show('aVent', !!vh);
  if (G.role === 'impostor' && !G.dead) { show('aDrag', gb != null || X.drag != null); show('aLamp', lt != null); }
  if (useOn) { const L = { bell: 'REUNIÓN', closet: 'ABRIR', hide: 'ESCONDER', cams: 'CÁMARAS', rack: 'REPARAR', fuse: 'REPARAR', fire: 'APAGAR', batt: 'RECOGER', station: 'PILAS', door: 'ABRIR' }[u.k] || 'USAR'; const nm = $('aUse').querySelector('.nm'); if (nm.textContent !== L) nm.textContent = L; $('aUse').querySelector('svg').innerHTML = u.k === 'bell' ? BELL_ICO : HAND_ICO; }
  $('actSep').classList.toggle('hide', !(useOn || repOn || ventOn));
  const p = $('prompt'); let txt = '';
  if (b != null && G.role === 'impostor' && X.drag == null) txt = X.grabT > 0 ? `Agarrando… ${'▮'.repeat(Math.ceil(X.grabT / 1.5 * 10)).padEnd(10, '▯')}` : `<b>${K('drag')}</b> (mantener) Arrastrar el cuerpo · <b>${K('report')}</b> Reportar`;
  else if (b != null) txt = `<b>${K('report')}</b> Reportar el cadáver` + (ab?.k === 'investigate' ? ` · <b>${K('ability')}</b> Investigar` : ab?.k === 'revive' ? ` · <b>${K('ability')}</b> ${ab.label}` : '');
  else if (X.drag != null) txt = u?.k === 'hide' ? `<b>${K('use')}</b> ${u.label}` : `Arrastrando el cuerpo… <b>${K('drag')}</b> soltar · busca un armario`;
  else if (gb != null && G.role === 'impostor') txt = X.grabT > 0 ? `Agarrando… ${'▮'.repeat(Math.ceil(X.grabT / 1.5 * 10)).padEnd(10, '▯')}` : `<b>${K('drag')}</b> (mantener) Arrastrar el cuerpo` + (kt != null && kcd <= 0 ? ` · <b>${K('kill')}</b> Matar` : '');
  else if (kt != null && (kcd <= 0 || G.role === 'sheriff')) txt = `<b>${K('kill')}</b> ${G.role === 'sheriff' ? 'Disparar a' : 'Matar a'} ${esc(G.players.get(kt).name)}` + (lt != null && now() > X.lampCdEnd ? ` · <b>${K('lantern')}</b> Apagar su farol` : '');
  else if (lt != null && now() > X.lampCdEnd) txt = `<b>${K('lantern')}</b> Apagar el farol de ${esc(G.players.get(lt).name)}`;
  else if (u) txt = u.k === 'none' ? u.label : `<b>${K('use')}</b> ${u.label}`;
  else if (ab && ab.k !== 'off' && ab.k !== 'haunt') txt = `<b>${K('ability')}</b> ${ab.label}`;
  else if (vh) txt = `<b>${K('vent')}</b> Entrar al pasadizo secreto`;
  p.classList.toggle('hide', !txt); if (txt) p.innerHTML = txt;
  $('cross').classList.toggle('t', !!txt);
  for (const id in taskMarkers) { const m = taskMarkers[id]; if (m.visible) { m.children[0].rotation.y = t * 2; m.children[0].position.y = 2.15 + Math.sin(t * 3) * .1; } }
  if (G.sab && G.role === 'engineer' && !G.dead) { const pts = G.sab.kind === 'fuego' ? MAP.FIRE.pts.filter((q, i) => !G.sab.pts[i]) : G.sab.kind === 'apagon' ? [MAP.FUSE] : []; if (pts.length) { const q = pts.reduce((a, b) => Math.hypot(a.x - G.me.x, a.z - G.me.z) < Math.hypot(b.x - G.me.x, b.z - G.me.z) ? a : b); $('sabTxt').textContent = sabLine(G.sab).toUpperCase() + ` · 📍 ${Math.round(Math.hypot(q.x - G.me.x, q.z - G.me.z))} m`; } }
  if (G.sab) { const left = Math.max(0, (G.sab.endAt - now()) / 1000); $('sabTm').textContent = G.sab.kind === 'fuego' || G.sab.kind === 'apagon' || left < 60 ? Math.ceil(left) + 's' : ''; }
}
const HAND_ICO = '<path d="M8 13V5a2 2 0 0 1 4 0v6M12 11V4a2 2 0 0 1 4 0v8M16 10a2 2 0 0 1 4 0v4a8 8 0 0 1-8 8h-1a7 7 0 0 1-6-4l-2-4a2 2 0 0 1 3.5-2L8 14"/>';
const BELL_ICO = '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>';
function setAct(el, ok, cd, max, count) {
  el.classList.toggle('off', !ok || cd > 0); const ic = el.querySelector('.ic');
  let o = ic.querySelector('.cdo'); if (!o) { o = document.createElement('div'); o.className = 'cdo'; ic.appendChild(o); } o.style.setProperty('--p', (cd > 0 ? 100 - Math.min(1, cd / max) * 100 : 100) + '%');
  let n = ic.querySelector('.cdn'); if (cd > 0) { if (!n) { n = document.createElement('div'); n.className = 'cdn'; ic.appendChild(n); } n.textContent = Math.ceil(cd); } else if (n) n.remove();
  let c = ic.querySelector('.cnt'); if (count != null) { if (!c) { c = document.createElement('span'); c.className = 'cnt'; ic.appendChild(c); } c.textContent = count; } else if (c) c.remove();
}
function voiceRoute() {
  if (G.conn?.local) return;
  G.players.forEach((p, id) => {
    if (!voices.has(id)) return; const c = p.c; let o = { gain: 1, spatial: false };
    if (G.mode === 'play') {
      if (!G.dead) { if (p.dead) o.gain = 0; else if (c && G.settings?.voiceProx === false) o = { gain: 1, spatial: false }; else if (c) { const d = Math.hypot(c.x - G.me.x, c.z - G.me.z); o = { gain: d > 14 ? 0 : 1, spatial: true, x: c.x, y: 1.5, z: c.z, muffled: !lineClear(G.me.x, G.me.z, c.x, c.z) }; if (o.muffled) o.gain *= .45; } }
      else if (!p.dead && c) o = { gain: .8, spatial: true, x: c.x, y: 1.5, z: c.z };
    } else if (G.mode === 'meeting' || G.mode === 'splash' || G.mode === 'eject') { if (p.dead && !G.dead) o.gain = 0; }
    else if (G.mode === 'lobby' && c) o = { gain: 1, spatial: true, x: c.x, y: 1.5, z: c.z };
    setVoice(id, o);
  });
}

// ---------------- Animaciones de escenas ----------------
function stageAnim(st, dt, t, k) {
  const z = Math.min(1, k / 4); st.cam.position.set(Math.sin(t * .2) * .5, 2.1, 9 - z * 2); st.cam.lookAt(0, .9, 0);
  st.actors.forEach((a, i) => { a.speed = 0; animate(a, dt, t + i); a.root.rotation.y = Math.sin(t * .4 + i) * .15; });
  for (let i = 0; i < 160; i++) { st.sp[i * 3 + 1] += dt * .08; if (st.sp[i * 3 + 1] > 1.4) st.sp[i * 3 + 1] = 0; } st.smokeG.attributes.position.needsUpdate = true;
  if (st.light) st.light.intensity = 60 + (Math.random() < .04 ? -30 : 0);
}
function ejectAnim(dt, t) {
  ejectT += dt; const a = ej.actors[0];
  ej.cam.position.set(Math.sin(t * .2) * .3, 1.7, 5.5 - Math.min(ejectT, 6) * .15); ej.cam.lookAt(0, 1.2, -3);
  if (a) { a.speed = 0; animate(a, dt, t); const k = Math.max(0, ejectT - 1.5); a.z = -k * k * .9; a.root.position.z = a.z; a.rig.rotation.x = Math.min(.5, k * .2); a.root.rotation.y = Math.sin(t * 3) * .1 * Math.min(1, k); }
}
// ---------------- Muerte de cine (vista de la víctima) ----------------
function scareAnim(dt) {
  const s = G.scare; s.t += dt; const k = s.by?.c, T = s.t; let dy = 0, shake = 0;
  const [fx, fz] = fwd();
  const place = (dist, side = 0) => { if (!k) return; k.root.visible = true; const a = Math.atan2(fx, fz) + side; k.x = G.me.x + Math.sin(a) * dist; k.z = G.me.z + Math.cos(a) * dist; k.ry = Math.atan2(G.me.x - k.x, G.me.z - k.z); k.root.rotation.y = k.ry; k.root.position.set(k.x, 0, k.z); k.eyes.forEach(e => e.visible = true); };
  if (T < 1.25) {
    if (s.style === 'estrangular') { place(.7); if (k) { k.arms.forEach(a => a.rotation.x = -1.6); } G.me.pitch += (.22 - G.me.pitch) * dt * 4; shake = Math.min(.05, T * .05); if (Grade.live) Grade.live.vig.value = 1 + T * 1.2; }
    else if (s.style === 'cuello') { const turn = Math.min(1, T / .35); G.me.ry = s.ry0 + Math.PI * (1 - Math.pow(1 - turn, 3)); if (k) { s.kp ||= { x: G.me.x - Math.sin(s.ry0) * 1.05, z: G.me.z - Math.cos(s.ry0) * 1.05 }; k.root.visible = true; k.x = s.kp.x; k.z = s.kp.z; k.ry = Math.atan2(G.me.x - k.x, G.me.z - k.z); k.root.rotation.y = k.ry; k.root.position.set(k.x, 0, k.z); k.eyes.forEach(e => e.visible = true); k.arms.forEach(a => a.rotation.x = -1.4); } if (T > .6) { if (!s.cr) { s.cr = 1; flash(.6); } G.roll += (1.1 - G.roll) * dt * 10; dy = -Math.min(.55, (T - .6) * 1.4); } }
    else if (s.style === 'arrastrar') { place(1.1); G.me.pitch += (-.55 - G.me.pitch) * dt * 3; G.me.x -= fx * dt * 1.6; G.me.z -= fz * dt * 1.6; bounds(G.me); dy = -Math.min(.6, T * .8); shake = .015; if (k) k.arms.forEach(a => a.rotation.x = -1.2); }
    else { const dist = Math.max(.75, 1.6 - T * 1.5); place(dist); if (k) { k.attack = true; k.knife.visible = true; k.arms[0].rotation.x = T < .5 ? -2.6 * (T / .5) : -2.6 + Math.min(1, (T - .5) / .1) * 2; } G.me.pitch += (.08 - G.me.pitch) * dt * 5; if (T > .55 && !s.hit) { s.hit = true; flash(1); screenBlood(1); } }
    if (Grade.live) Grade.live.danger.value = Math.min(1, T * 1.4);
  }
  if (T >= 1.25 && !s.face) { s.face = true; $('scare').classList.remove('hide'); $('scare').classList.remove('on'); void $('scare').offsetWidth; $('scare').classList.add('on'); SFX.jumpscare(); SFX.glitch(); }
  if (T >= 2.05 && !s.over) { s.over = true; $('scare').classList.add('hide'); screenBlood(2); $('deadP').textContent = (STYLE_TXT[s.style] || 'Te asesinaron') + (s.by ? ` · ${s.by.name}` : '') + ' · AHORA ERES UN FANTASMA'; $('dead').classList.add('on'); if (k) { k.eyes.forEach(e => e.visible = false); k.attack = false; k.knife.visible = false; k.arms.forEach(a => a.rotation.x = 0); } }
  if (T >= 4.3) { $('dead').classList.remove('on'); if (Grade.live) Grade.live.vig.value = 1; G.roll = 0; becomeGhost(); }
  return { dy, shake };
}

// =====================================================================
initCine({ camera, lineClear, flash, sfx: n => SFX[n]?.(), hit: (x, z, big) => { deathFx('sangre', x, z); if (big && CINE.fx && CINE.fx !== 'sangre') deathFx(CINE.fx, x, z); SFX.stab(); }, reveal: role => { SFX.jumpscare(); SFX.glitch(); flash(role === 'victim' ? .5 : .25); if (role === 'victim') screenBlood(.8); }, done: cineDone });
EX.initExtras({ G, S, K, surfAt, vm, hemi, lantern, camera, toast, unlock, lockSoonReq, facing, lineClear, deathFx, refreshGuest, renderTasks, mapScare, scarePts, taskOpen, flick: v => { G.flickT = Math.max(G.flickT, v); } });
setMode('boot');
addEventListener('pointerdown', () => { initAudio(); if (G.mode === 'menu') setMusic('menu'); }, { once: true });
frame();
boot();
window.__AT = { G, S, startPractice, onMsg, MAP: () => MAP, EX, scene, THREE, renderer, camera, Q };
