// =====================================================================
// AMONG TERROR — sistemas:
// cámaras de seguridad, armarios, arrastrar cuerpos, disfraz, apagar faroles,
// revólver del sheriff, monitor de pulso, pisadas del detective, ingeniero,
// latido del corazón y "Director del miedo" con eventos de cada mapa.
// =====================================================================
import * as THREE from 'three';
import { renderer, scene, softDot, rnd, clamp, Grade, tex } from './gfx.js';
import { MAP, roomAt } from './map.js';
import { SEC, staticTex } from './world-security.js';
import { segs, rain, dust, doorLeaves, colliders } from './world.js';
import { SFX, fall, door as doorSfx, whisperName, dragLoop, grabBody, dropBody, strain } from './audio.js';
import { makeGuest, animate, disposeGuest } from './chars.js';
import { $ } from './ui.js';
import { makeTrueFace } from './face.js';

let C = null; // contexto que nos pasa main.js
export function initExtras(ctx) {
  C = ctx;
  // cara para los pantallazos: se crea una vez y queda escondida (así no se traba al salir)
  FF = makeTrueFace(); FF.g.position.set(0, -500, 0); FF.g.traverse(o => { o.castShadow = false; }); scene.add(FF.g);
}
let FF = null, flashes = 0;
const now = () => performance.now();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const X = {
  camsBroken: 0, watchers: 0, watching: false, camPage: 0, camFocus: -1, camSabCdEnd: 0,
  lampOff: new Map(), myLampUntil: 0, disgUntil: 0, disgCdEnd: 0, lampCdEnd: 0, drag: null, grabT: 0,
  hbS: 0, scared: [], fear: 0, spike: 0, beatT: 0, breathN: 0, heartI: 0, nextEvent: 0, bullets: 1,
  pulseOpen: false, pulseT: 0, pulseList: null, startT: 0,
};

// =====================================================================
// RESETEO POR RONDA
// =====================================================================
export function resetExtras() {
  Object.assign(X, { camsBroken: 0, watchers: 0, camPage: 0, camFocus: -1, camSabCdEnd: now() + 20000, myLampUntil: 0, disgUntil: 0, disgCdEnd: now() + 10000, lampCdEnd: now() + 10000, drag: null, grabT: 0, jolt: 0, strainAt: 0, hbS: 0, scared: [], fear: 0, spike: 0, heartI: 0, nextEvent: now() + rnd(25000, 40000), bullets: 1, pulseList: null, startT: now() }); flashes = 0;
  X.lampOff.clear(); stopWatching(true); closePulse(); closeDisguiseMenu();
  SEC.closets.forEach(c => { c.open = c.target = 0; c.body = false; c.flies.visible = false; });
  clearDecals(); clearEvents();
  for (const d of doorLeaves) { if (d.shut) { const i = colliders.indexOf(d.col); if (i >= 0) colliders.splice(i, 1); } d.shut = false; d.cur = d.target = d.open; d.hinge.rotation.y = d.open; }
}

// =====================================================================
// CÁMARAS DE SEGURIDAD
// =====================================================================
const camCams = [], rts = [];
let rr = 0, staticN = 0;
function ensureCams() {
  if (camCams.length === SEC.camObjs.length && camCams[0]?.userData.map === MAP.id) return;
  camCams.length = 0;
  for (const o of SEC.camObjs) { const c = new THREE.PerspectiveCamera(72, 4 / 3, .1, 45); c.position.copy(o.pos); c.lookAt(o.look); c.userData.map = MAP.id; c.userData.name = o.name; camCams.push(c); }
  while (rts.length < 6) rts.push(new THREE.WebGLRenderTarget(224, 168, { samples: 0 }));
}
// render "visión nocturna": las cámaras ven sin las luces cercanas al jugador
const nightAmb = new THREE.AmbientLight('#ffffff', 0); scene.add(nightAmb);
function camRender(cam, target, w, h, x = 0, y = 0) {
  const hemi = C.hemi, hi = hemi.intensity, fd = scene.fog.density, vmv = C.vm.g.visible, li = C.lantern.intensity, rv = rain.l.visible, dv = dust.pts.visible;
  hemi.intensity = 3; nightAmb.intensity = 2.2; scene.fog.density = .015; C.vm.g.visible = false; C.lantern.intensity = 0; rain.l.visible = false; dust.pts.visible = false;
  const tm = renderer.toneMappingExposure; renderer.toneMappingExposure = 1.8;
  if (target) { renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null); }
  else { renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, cam); }
  hemi.intensity = hi; nightAmb.intensity = 0; scene.fog.density = fd; C.vm.g.visible = vmv; C.lantern.intensity = li; rain.l.visible = rv; dust.pts.visible = dv; renderer.toneMappingExposure = tm;
}
function updateScreens(t) {
  if (!SEC.screens.length || !MAP.SECURITY) return;
  const broken = X.camsBroken > now();
  if (broken) { if (++staticN % 3 === 0) staticTex.userData.draw(); SEC.screens.forEach(s => { if (s.material.map !== staticTex) { s.material.map = staticTex; s.material.needsUpdate = true; } }); return; }
  const d = Math.hypot(MAP.SECURITY.x - C.G.me.x, MAP.SECURITY.z - C.G.me.z); if (d > 11 || X.watching) return;
  ensureCams();
  const i = rr++ % SEC.screens.length, k = (i + X.camPage * 6) % camCams.length, s = SEC.screens[i];
  camRender(camCams[k], rts[i]);
  if (s.material.map !== rts[i].texture) { s.material.map = rts[i].texture; s.material.color.set('#b8f0c0'); s.material.needsUpdate = true; }
}
// luces rojas de las cámaras: se prenden cuando alguien está mirando
function updateCamLeds(t) { const on = X.watchers > 0 && X.camsBroken < now(); SEC.camObjs.forEach(o => { o.led.visible = on && Math.sin(t * 6) > -.4; }); }
export function startWatching() {
  if (!MAP.SECURITY) return; ensureCams(); X.watching = true; X.camFocus = -1;
  C.G.me.x = MAP.SECURITY.x; C.G.me.z = MAP.SECURITY.z; C.G.me.ry = MAP.SECURITY.ry; C.G.me.pitch = -.15;
  C.unlock(); C.G.conn?.send({ t: 'watch', on: true }); $('camUI').classList.remove('hide'); renderer.domElement.classList.add('cams'); SFX.click(); drawCamUI();
}
export function stopWatching(silent) {
  if (!X.watching) return; X.watching = false; $('camUI').classList.add('hide'); renderer.domElement.classList.remove('cams');
  renderer.setScissorTest(false); const s = new THREE.Vector2(); renderer.getSize(s); renderer.setViewport(0, 0, s.x, s.y);
  if (!silent) { C.G.conn?.send({ t: 'watch', on: false }); SFX.click(); C.lockSoonReq(); }
}
function drawCamUI() {
  const n = camCams.length, pages = Math.ceil(n / 4), broken = X.camsBroken > now();
  $('camGrid').className = X.camFocus >= 0 ? 'one' : '';
  const ids = X.camFocus >= 0 ? [X.camFocus] : [0, 1, 2, 3].map(i => X.camPage * 4 + i).filter(i => i < n);
  $('camGrid').innerHTML = ids.map(i => `<div class="cell" data-i="${i}"><b>CAM ${String(i + 1).padStart(2, '0')}</b><span>${esc(camCams[i].userData.name.toUpperCase())}</span><i class="rec">● REC</i></div>`).join('');
  $('camGrid').querySelectorAll('.cell').forEach(c => c.onclick = () => { X.camFocus = X.camFocus >= 0 ? -1 : +c.dataset.i; SFX.click(); drawCamUI(); });
  $('camInfo').innerHTML = broken ? '<b style="color:#ff4b5c">SIN SEÑAL — CÁMARAS SABOTEADAS</b>' : `PÁGINA ${X.camPage + 1}/${pages} · <b>◀ ▶</b> cambiar · <b>clic</b> ampliar · <b>${C.K('use')}</b> / <b>Esc</b> levantarse`;
  $('camStatic').classList.toggle('hide', !broken);
}
export function camKey(code) {
  if (!X.watching) return false;
  const pages = Math.ceil(camCams.length / 4);
  if (code === 'ArrowRight' || code === C.S.keys.right) { X.camPage = (X.camPage + 1) % pages; X.camFocus = -1; SFX.click(); drawCamUI(); return true; }
  if (code === 'ArrowLeft' || code === C.S.keys.left) { X.camPage = (X.camPage + pages - 1) % pages; X.camFocus = -1; SFX.click(); drawCamUI(); return true; }
  if (code === 'Escape' || code === C.S.keys.use) { stopWatching(); return true; }
  return true; // mientras miras, las demás teclas no hacen nada
}
// dibuja las cámaras en la pantalla completa (en vez del render normal)
export function renderWatch(t) {
  const broken = X.camsBroken > now();
  const s = new THREE.Vector2(); renderer.getSize(s);
  renderer.setScissorTest(true); renderer.setClearColor('#000'); renderer.setViewport(0, 0, s.x, s.y); renderer.setScissor(0, 0, s.x, s.y); renderer.clear();
  if (!broken) {
    const top = 70, pad = 10, W = s.x, H = s.y - top - 50;
    if (X.camFocus >= 0) camRender(camCams[X.camFocus], null, W - pad * 2, H, pad, 50);
    else { const cw = (W - pad * 3) / 2, ch = (H - pad) / 2; for (let k = 0; k < 4; k++) { const i = X.camPage * 4 + k; if (i >= camCams.length) break; camCams[i].aspect = cw / ch; camCams[i].updateProjectionMatrix(); camRender(camCams[i], null, cw, ch, pad + (k % 2) * (cw + pad), 50 + (k < 2 ? ch + pad : 0)); } }
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, s.x, s.y);
  if (Math.floor(t) !== X._clk) { X._clk = Math.floor(t); const d = new Date(); $('camClock').textContent = d.toLocaleTimeString('es', { hour12: false }); }
}
export function onCams(m) {
  X.camsBroken = m.broken ? now() + m.left : 0;
  if (m.broken) { SFX.sab(); if (C.G.role === 'engineer' && !C.G.dead) C.toast(`📷 Sabotearon las cámaras. Solo tú puedes arreglarlas: ve al rack (${MAP.RACK.room}).`, 5000); else if (X.watching) C.toast('📷 ¡Las cámaras perdieron la señal!'); X.camSabCdEnd = now() + 60000 + m.left; }
  else { if (m.by) C.toast(`📷 ${m.by} arregló las cámaras.`); else if (C.G.mode === 'play') C.toast('📷 Las cámaras volvieron a funcionar.'); X.camSabCdEnd = now() + 60000; }
  if (X.watching) drawCamUI(); C.renderTasks();
}

// =====================================================================
// ARMARIOS Y CUERPOS ESCONDIDOS
// =====================================================================
export function closetNear() { let best = null, bd = 1.7; for (const c of SEC.closets) { const d = Math.hypot(c.front.x - C.G.me.x, c.front.z - C.G.me.z); if (d < bd) { bd = d; best = c; } } return best; }
export function onCloset(m) {
  const c = SEC.closets[m.i]; if (!c) return; c.target = m.open ? 1 : 0; SFX.locker({ x: c.x, y: 1, z: c.z }, m.open);
  if (m.found) {
    c.body = false; c.flies.visible = false; const b = C.G.bodies.get(m.found.id);
    if (b) { b.hidden = false; b.x = m.found.x; b.z = m.found.z; b.ry = m.found.ry; b.info.x = b.x; b.info.z = b.z; b.root.visible = true; }
    if (Math.hypot(c.x - C.G.me.x, c.z - C.G.me.z) < 14) { SFX.sting(); C.toast('¡Había un cuerpo escondido dentro!', 3500); X.spike = 1; }
  }
}
export function onHidden(m) {
  const b = C.G.bodies.get(m.body), c = SEC.closets[m.closet]; if (!b || !c) return;
  b.hidden = true; b.dragBy = null; b.root.visible = false; c.body = true; c.bodyAt = now(); c.target = 0;
  SFX.locker({ x: c.x, y: 1, z: c.z }, false);
  if (m.by === C.G.myId) { X.drag = null; C.toast('Escondiste el cuerpo. Con el tiempo empezará a oler…'); }
}
function updateClosets(dt, t) {
  for (const c of SEC.closets) {
    c.open += (c.target - c.open) * Math.min(1, dt * 7);
    if (c.kind === 'baul') c.hinge.rotation.x = -c.open * 1.7; else c.hinge.rotation.y = -c.open * 1.9;
    // moscas: aparecen 40 s después de esconder un cuerpo
    const flies = c.body && now() - c.bodyAt > 40000; c.flies.visible = flies;
    if (flies) { for (let i = 0; i < 18; i++) { const a = t * (2 + i * .3) + i, r = .25 + (i % 5) * .08; c.fp.set([c.front.x + Math.cos(a) * r - Math.sin(c.g.rotation.y) * .5, 1.2 + Math.sin(t * 3 + i) * .4, c.front.z + Math.sin(a) * r - Math.cos(c.g.rotation.y) * .5], i * 3); } c.flies.geometry.attributes.position.needsUpdate = true;
      if (Math.random() < dt * .6 && Math.hypot(c.x - C.G.me.x, c.z - C.G.me.z) < 6) SFX.buzz(); }
  }
}

// =====================================================================
// ARRASTRAR CUERPOS + RASTRO DE SANGRE
// =====================================================================
const decals = [], dropGeo = new THREE.CircleGeometry(.16, 10).rotateX(-Math.PI / 2);
const dropMat = new THREE.MeshStandardMaterial({ color: '#4a0008', roughness: .15, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function addDrop(x, z) { const m = new THREE.Mesh(dropGeo, dropMat.clone()); m.position.set(x + rnd(-.12, .12), .016, z + rnd(-.12, .12)); m.scale.set(rnd(.6, 1.5), 1, rnd(1.4, 2.6)); m.rotation.y = rnd(0, 3); scene.add(m); decals.push({ m, t: now() }); if (decals.length > 400) { const o = decals.shift(); scene.remove(o.m); } }
function clearDecals() { decals.splice(0).forEach(d => scene.remove(d.m)); }
// --- arrastre realista: el asesino tira de las muñecas, los brazos van estirados
// por encima de la cabeza y las piernas se arrastran detrás como una cuerda ---
const ROPE = 1.75, HAND = .8, dragLoops = new Map();
function addSmear(x, z, ang) { const m = new THREE.Mesh(dropGeo, dropMat.clone()); m.position.set(x + rnd(-.05, .05), .016, z + rnd(-.05, .05)); m.scale.set(rnd(.7, 1.2), 1, rnd(2.6, 4.2)); m.rotation.y = ang; m.material.opacity = rnd(.45, .75); scene.add(m); decals.push({ m, t: now() }); if (decals.length > 400) { const o = decals.shift(); scene.remove(o.m); } }
export function onDrag(m) {
  const b = C.G.bodies.get(m.body); if (!b) return;
  const pos = { x: b.x, y: .3, z: b.z };
  if (m.by != null) {
    b.dragBy = m.by; b.F = { x: b.x, z: b.z }; b.settle = null; b.lastDrop = { x: b.x, z: b.z };
    if (Math.hypot(b.x - C.G.me.x, b.z - C.G.me.z) < 18) grabBody(pos);
    if (m.by === C.G.myId) { X.drag = m.body; X.jolt = 1; X.strainAt = now() + 900; C.toast(`Arrastras el cuerpo. Busca un armario (${C.K('use')}) o suéltalo (${C.K('drag')}).`, 4000); }
  } else {
    b.dragBy = null; if (X.drag === m.body) { X.drag = null; X.jolt = .6; }
    if (m.x != null) { b.settle = { x: m.x, z: m.z, ry: m.ry ?? b.ry }; b.info.x = m.x; b.info.z = m.z; }
    if (Math.hypot(b.x - C.G.me.x, b.z - C.G.me.z) < 20) dropBody(pos);
  }
}
// el servidor manda dónde está el cuerpo; si no vemos al que lo arrastra, lo usamos
export function onBodyPos(list) { for (const [id, x, z, ry] of list) { const b = C.G.bodies.get(id); if (!b) continue; b.srv = { x, z, ry }; b.info.x = x; b.info.z = z; } }
export const speedMul = () => X.drag ? .55 : 1;
// cámara del asesino: se agacha para agarrar, va encorvado y cada tirón da un jalón
export function dragCam(t, moving) {
  X.jolt = Math.max(0, (X.jolt || 0) - .03);
  const crouch = X.grabT > 0 ? Math.min(1, X.grabT / .6) * .55 : 0;
  const pull = X.drag != null ? .16 + (moving ? Math.max(0, Math.sin(t * 7.85)) * .045 : 0) : 0;
  return { dy: -(crouch + pull) + Math.sin(X.jolt * 9) * X.jolt * .06, roll: X.drag != null && moving ? Math.sin(t * 3.9) * .012 : 0 };
}
const L = (a, b, k) => a + (b - a) * k;
export function updateDrag(dt, t) {
  const G = C.G;
  for (const [id, c] of G.bodies) {
    if (c.hidden) { c.dragK = 0; continue; }
    let k = c.dragK || 0, moved = 0, sp = 0;
    if (c.dragBy != null) {
      let dx_, dz_, ry;
      if (c.dragBy === G.myId) { dx_ = G.me.x; dz_ = G.me.z; ry = G.me.ry; }
      else { const p = G.players.get(c.dragBy); if (p?.c?.root.visible) { dx_ = p.c.x; dz_ = p.c.z; ry = p.c.root.rotation.y;
          p.c.rig.rotation.x = .3; p.c.arms[0].rotation.x = 1.05 + Math.sin(t * 7.85) * .08; p.c.arms[0].rotation.z = -.15; } // se inclina y tira hacia atrás
        else if (c.srv) { c.F = { x: c.srv.x, z: c.srv.z }; dx_ = null; } }
      if (dx_ != null) {
        const ax = dx_ - Math.sin(ry) * HAND, az = dz_ - Math.cos(ry) * HAND;
        if (!c.F) c.F = { x: c.x, z: c.z };
        let ddx = ax - c.F.x, ddz = az - c.F.z; const l = Math.hypot(ddx, ddz) || 1; ddx /= l; ddz /= l;
        const nx = ax - ddx * ROPE, nz = az - ddz * ROPE; moved = Math.hypot(nx - c.F.x, nz - c.F.z);
        c.F.x = nx; c.F.z = nz; c.dir = [ddx, ddz];
        let d = Math.atan2(-ddx, -ddz) - c.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); c.ry += d * Math.min(1, dt * 14);
      }
      if (c.F) { c.x = c.F.x; c.z = c.F.z; }
      k = Math.min(1, k + dt * 4);
    } else {
      k = Math.max(0, k - dt * 2.2);
      if (c.settle) { const e = Math.min(1, dt * 6); c.x = L(c.x, c.settle.x, e); c.z = L(c.z, c.settle.z, e); let d = c.settle.ry - c.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); c.ry += d * e;
        if (Math.hypot(c.x - c.settle.x, c.z - c.settle.z) < .01) { c.x = c.settle.x; c.z = c.settle.z; c.settle = null; } }
      c.F = null;
    }
    c.dragK = k; sp = moved / Math.max(dt, 1e-3); c.spd = L(c.spd || 0, sp, Math.min(1, dt * 6));
    c.dist = (c.dist || 0) + moved;
    if (k <= 0 && !c.settle) { stopLoop(id); continue; }
    c.info.x = c.x; c.info.z = c.z; c.root.position.set(c.x, 0, c.z); c.root.rotation.y = c.ry;
    // pose: tumbado boca arriba, hombros levantados por las manos, brazos estirados sobre la cabeza
    const w = Math.sin(c.dist * 3.6), w2 = Math.sin(c.dist * 1.8 + 1), r = c.rig;
    r.rotation.x = L(r.rotation.x, -Math.PI / 2 + .2, k); r.position.y = L(r.position.y, .36, k);
    r.rotation.z = w * .16 * k * Math.min(1, c.spd); r.rotation.y = w2 * .06 * k;
    c.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.x = L(a.rotation.x, -2.95 + Math.sin(c.dist * 3.6 + i * 2) * .07, k); a.rotation.z = L(s * .08, -s * .24, k); });
    c.legs[0].rotation.x = L(c.legs[0].rotation.x, .12 + w * .14, k); c.legs[1].rotation.x = L(0, .05 - w * .12, k);
    c.legs.forEach((g, i) => g.rotation.z = (i ? .12 : -.12) * k);
    if (c.dragBy == null) continue;
    // rastro de sangre en el piso bajo la espalda
    if (c.dir) { const tx = c.x + c.dir[0] * .9, tz = c.z + c.dir[1] * .9;
      if (!c.lastDrop || Math.hypot(tx - c.lastDrop.x, tz - c.lastDrop.z) > .32) { addSmear(tx, tz, Math.atan2(c.dir[0], c.dir[1])); if (Math.random() < .3) addDrop(tx, tz); c.lastDrop = { x: tx, z: tz }; } }
    // roce de la ropa contra el piso, sigue al cuerpo
    const near = Math.hypot(c.x - G.me.x, c.z - G.me.z) < 24;
    let lp = dragLoops.get(id); if (near && !lp) { lp = dragLoop(); if (lp) dragLoops.set(id, lp); } else if (!near && lp) stopLoop(id);
    if (lp) lp.set(c.x + (c.dir?.[0] || 0) * .9, c.z + (c.dir?.[1] || 0) * .9, c.spd, C.surfAt ? C.surfAt(c.x, c.z) : 'wood');
    // el asesino resopla del esfuerzo
    if (c.dragBy === G.myId && c.spd > .6 && now() > (X.strainAt || 0)) { X.strainAt = now() + rnd(2200, 3800); strain(); }
  }
  for (const id of [...dragLoops.keys()]) { const c = G.bodies.get(id); if (!c || c.hidden || c.dragBy == null) stopLoop(id); }
}
function stopLoop(id) { const lp = dragLoops.get(id); if (lp) { lp.stop(); dragLoops.delete(id); } }
// mantener la tecla para agarrar un cuerpo (1,5 s): se agacha y lo agarra por las muñecas
export function grabUpdate(dt, held) {
  if (C.G.role !== 'impostor' || C.G.dead || X.drag) { X.grabT = 0; return null; }
  const id = bodyNear(); if (id == null || !held) { X.grabT = 0; return id; }
  X.grabT += dt; if (X.grabT >= 1.5) { X.grabT = 0; C.G.conn.send({ t: 'grab', body: id }); }
  return id;
}
export function bodyNear(r = 2.2) { for (const [id, c] of C.G.bodies) { if (c.hidden || c.dragBy) continue; if (Math.hypot(c.x - C.G.me.x, c.z - C.G.me.z) < r) return id; } return null; }

// =====================================================================
// DISFRAZ (15 s) Y APAGAR FAROLES
// =====================================================================
export function openDisguiseMenu() {
  const G = C.G; if (G.role !== 'impostor' || G.dead || X.drag) return;
  if (now() < X.disgCdEnd) return C.toast(`Disfraz disponible en ${Math.ceil((X.disgCdEnd - now()) / 1000)} s`);
  C.unlock(); const list = [...G.players.values()].filter(p => p.id !== G.myId && !p.dead);
  $('disgList').innerHTML = list.map(p => `<button data-id="${p.id}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}</button>`).join('');
  $('disgList').querySelectorAll('button').forEach(b => b.onclick = () => { G.conn.send({ t: 'disguise', as: +b.dataset.id }); closeDisguiseMenu(); C.lockSoonReq(); });
  $('disgMenu').classList.remove('hide');
}
export function closeDisguiseMenu() { $('disgMenu')?.classList.add('hide'); }
export function onDisguise(m) {
  const G = C.G, p = G.players.get(m.id), as = m.as != null ? G.players.get(m.as) : null;
  const x = m.id === G.myId ? G.me.x : p?.c?.x, z = m.id === G.myId ? G.me.z : p?.c?.z;
  if (x != null && Math.hypot(x - G.me.x, z - G.me.z) < 18) { C.deathFx('cenizas', x, z); SFX.disguise(); }
  if (m.id === G.myId) {
    if (as) { X.disgUntil = now() + m.left; X.disgCdEnd = now() + 40000; C.vm.setColor(as.color); C.toast(`Disfrazado de ${as.name} durante 15 s.`); }
    else { X.disgUntil = 0; C.vm.setColor(C.S.color); C.toast('Tu disfraz se acabó.'); }
    return;
  }
  if (!p) return; p.disg = as ? as.id : null; C.refreshGuest(p);
}
export function lampTarget() {
  const G = C.G; if (G.role !== 'impostor' || G.dead) return null; let best = null, bd = 3;
  G.players.forEach((p, id) => { if (id === G.myId || p.dead || !p.c || G.mates.includes(id) || X.lampOff.get(id) > now()) return; const d = Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z); if (d < bd && C.facing(p.c.x, p.c.z, 3, .4)) { bd = d; best = id; } });
  return best;
}
export function doLamp() { const t = lampTarget(); if (t == null || now() < X.lampCdEnd) return; X.lampCdEnd = now() + 45000; C.G.conn.send({ t: 'lantern', target: t }); }
export function onLantern(m) {
  X.lampOff.set(m.id, now() + m.left); const G = C.G;
  if (m.id === G.myId) { X.myLampUntil = now() + m.left; SFX.puff(); X.spike = 1; C.toast('¡Algo apagó tu farol!', 3000); }
}
export const lampOn = id => !(X.lampOff.get(id) > now());
export const myLampK = () => X.myLampUntil > now() ? 0 : 1;

// =====================================================================
// SHERIFF: un solo disparo que se oye en todo el mapa
// =====================================================================
export function onShot(m) {
  SFX.gunshot({ x: m.x, z: m.z }); X.spike = Math.max(X.spike, .7);
  if (m.by === C.G.myId) X.bullets = 0; else if (C.G.mode === 'play') C.toast('💥 ¡Se escuchó un disparo!', 3000);
}

// =====================================================================
// DOCTOR: monitor de pulso
// =====================================================================
let ecgRaf = 0;
export function togglePulse() { if (C.G.role !== 'doctor' || C.G.dead) return; X.pulseOpen ? closePulse() : openPulse(); }
function openPulse() { X.pulseOpen = true; $('pulseUI').classList.remove('hide'); C.G.conn.send({ t: 'pulse' }); X.pulseT = now(); SFX.click(); }
export function closePulse() { X.pulseOpen = false; $('pulseUI')?.classList.add('hide'); }
export function onPulse(m) {
  X.pulseList = m.list.filter(p => p.id !== C.G.myId);
  $('pulseRows').innerHTML = X.pulseList.map(p => `<div class="pr ${p.dead ? 'dead' : ''}"><span class="dot" style="background:${p.color}"></span><b>${esc(p.name)}</b><canvas width="150" height="30" data-d="${p.dead ? 1 : 0}"></canvas><small>${p.dead ? (p.ejected ? 'expulsado' : 'murió hace ' + fmtAgo(p.ago)) : 'vivo'}</small></div>`).join('');
}
const fmtAgo = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function drawEcg(t) {
  if (!X.pulseOpen) return;
  if (now() - X.pulseT > 1200) { X.pulseT = now(); C.G.conn.send({ t: 'pulse' }); }
  document.querySelectorAll('#pulseRows canvas').forEach((cv, i) => {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, dead = cv.dataset.d === '1'; g.clearRect(0, 0, W, H);
    g.strokeStyle = dead ? '#ff3040' : '#40ff80'; g.lineWidth = 2; g.shadowColor = g.strokeStyle; g.shadowBlur = 6; g.beginPath();
    for (let x = 0; x < W; x++) { let y = H / 2; if (!dead) { const ph = ((x / W) * 2.2 + t * (1 + i * .07)) % 1; if (ph > .4 && ph < .44) y -= 12; else if (ph >= .44 && ph < .47) y += 8; else if (ph > .55 && ph < .62) y -= 3; } x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  });
}

// =====================================================================
// DETECTIVE: pisadas del asesino y hora de la muerte
// =====================================================================
const steps = [];
const footTex = tex(64, 128, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 44, 16, 30, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 100, 12, 16, 0, 0, 7); g.fill(); }, { srgb: false });
const footMat = new THREE.MeshBasicMaterial({ color: '#5fd8ff', alphaMap: footTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const footGeo = new THREE.PlaneGeometry(.16, .32).rotateX(-Math.PI / 2);
export function showFootprints(trail) {
  if (!trail?.length) return;
  for (let i = 1; i < trail.length; i++) {
    const [x0, z0] = trail[i - 1], [x1, z1] = trail[i], a = Math.atan2(x1 - x0, z1 - z0), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / .5));
    for (let k = 0; k < n; k++) { const f = k / n, side = (steps.length % 2 ? 1 : -1) * .1; const m = new THREE.Mesh(footGeo, footMat.clone()); m.position.set(x0 + (x1 - x0) * f + Math.cos(a) * side, .02, z0 + (z1 - z0) * f - Math.sin(a) * side); m.rotation.y = a; m.material.opacity = 0; m.userData.age = trail[i][2]; scene.add(m); steps.push({ m, t: now(), delay: (trail.length - i) * 40 }); }
  }
}
function updateSteps() { for (let i = steps.length - 1; i >= 0; i--) { const s = steps[i], e = now() - s.t - s.delay; s.m.material.opacity = e < 0 ? 0 : Math.max(0, Math.min(1, e / 400) * (1 - e / 12000)) * (.9 - Math.min(.6, s.m.userData.age / 25)); if (e > 12000) { scene.remove(s.m); steps.splice(i, 1); } } }

// =====================================================================
// LATIDO DEL CORAZÓN + DIRECTOR DEL MIEDO
// =====================================================================
const pulseSprites = new Map(); const pulseMat = new THREE.SpriteMaterial({ map: softDot, color: '#ff1a2a', blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false });
function updateHeart(dt, t) {
  const G = C.G, play = G.mode === 'play' && !G.dead && !G.scare;
  // ¿estoy solo?
  let alone = true; G.players.forEach((p, id) => { if (id !== G.myId && !p.dead && p.c && Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z) < 7) alone = false; });
  let nearBody = false; G.bodies.forEach(b => { if (!b.hidden && Math.hypot(b.x - G.me.x, b.z - G.me.z) < 6) nearBody = true; });
  const dark = G.blackout || X.myLampUntil > now();
  // el Director sube el miedo si estás solo, a oscuras o cerca de un cadáver
  X.fear = clamp(X.fear + dt * ((alone ? .018 : -.09) + (dark ? .035 : 0) + (nearBody ? .06 : 0)), 0, 1);
  X.spike = Math.max(0, X.spike - dt * .25);
  let I = 0;
  if (play && G.settings.heartbeat !== false && G.role !== 'impostor') I = Math.max(X.hbS, alone ? X.fear * .55 : 0, X.spike * .8);
  X.heartI += (I - X.heartI) * Math.min(1, dt * 2);
  const k = X.heartI;
  if (k > .06) {
    X.beatT -= dt;
    if (X.beatT <= 0) { X.beatT = 60 / (62 + k * 100); SFX.heart(k); $('heartFx').style.transition = 'none'; $('heartFx').style.opacity = (.15 + k * .65).toFixed(2); requestAnimationFrame(() => { $('heartFx').style.transition = 'opacity .45s'; $('heartFx').style.opacity = 0; }); if (k > .55 && ++X.breathN % 2 === 0) SFX.breath(k, X.breathN % 4 === 0); }
    if (Grade.live) Grade.live.vig.value = 1 + k * .6 + Math.max(0, Math.sin(t * Math.PI * 2 * (62 + k * 100) / 60)) * k * .25;
  } else if (Grade.live && !G.scare) Grade.live.vig.value += (1 - Grade.live.vig.value) * Math.min(1, dt * 2);
  // el asesino ve el pulso rojo de los que están solos y asustados
  const show = G.mode === 'play' && G.role === 'impostor' && !G.dead ? new Set(X.scared) : new Set();
  for (const [id, s] of pulseSprites) if (!show.has(id)) { scene.remove(s); pulseSprites.delete(id); }
  for (const id of show) {
    const p = G.players.get(id); if (!p?.c) continue; let s = pulseSprites.get(id);
    if (!s) { s = new THREE.Sprite(pulseMat.clone()); s.renderOrder = 10; scene.add(s); pulseSprites.set(id, s); }
    const d = Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z), beat = Math.pow(Math.max(0, Math.sin(t * 7 + id)), 6);
    s.position.set(p.c.x, 1.2, p.c.z); s.scale.setScalar(.5 + beat * .5); s.material.opacity = d > 14 ? 0 : (.25 + beat * .55) * (1 - d / 16);
  }
}

// ---------------- eventos del Director ----------------
const events = [];
function clearEvents() { events.splice(0).forEach(e => e.dispose?.()); }
const PHRASES = { hospital: ['«Paciente… regrese a su celda»', '«Doctor Valdés… a quirófano»', '«No… salgan… de sus… camas»', '«Hora de… la medicina»'] };
function subtitle(txt, ms = 4000) { const s = $('subtitle'); s.textContent = txt; s.classList.add('on'); clearTimeout(subtitle.t); subtitle.t = setTimeout(() => s.classList.remove('on'), ms); }
// raya un rayo hacia delante para encontrar la pared que está mirando el jugador
function wallAhead(maxD = 12) {
  const G = C.G, fx = Math.sin(G.me.ry), fz = Math.cos(G.me.ry), ax = G.me.x, az = G.me.z, bx = ax + fx * maxD, bz = az + fz * maxD; let best = null;
  for (const [x0, z0, x1, z1] of segs) { const dx = bx - ax, dz = bz - az, sx = x1 - x0, sz = z1 - z0, den = dx * sz - dz * sx; if (Math.abs(den) < 1e-9) continue; const tt = ((x0 - ax) * sz - (z0 - az) * sx) / den, u = ((x0 - ax) * dz - (z0 - az) * dx) / den; if (tt > .2 && tt < 1 && u >= 0 && u <= 1 && (!best || tt < best.t)) best = { t: tt, x: ax + dx * tt, z: az + dz * tt, nx: -sz, nz: sx }; }
  if (!best) return null; const L = Math.hypot(best.nx, best.nz); best.nx /= L; best.nz /= L; if (best.nx * fx + best.nz * fz > 0) { best.nx *= -1; best.nz *= -1; } return best;
}
function evNameBlood() {
  const w = wallAhead(); if (!w || w.t * 12 < 2) return false;
  const name = (C.S.name || 'TÚ').toUpperCase();
  const tx = tex(512, 192, g => { g.clearRect(0, 0, 512, 192); g.font = '900 96px Georgia'; g.textAlign = 'center'; g.fillStyle = '#7a0008'; g.fillText(name, 256, 120); for (let i = 0; i < 26; i++) { const x = 60 + Math.random() * 390; g.fillRect(x, 100 + Math.random() * 20, 3 + Math.random() * 4, 30 + Math.random() * 60); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, .75), new THREE.MeshStandardMaterial({ map: tx, transparent: true, opacity: 0, roughness: .2, depthWrite: false }));
  m.position.set(w.x + w.nx * .04, 1.65, w.z + w.nz * .04); m.rotation.y = Math.atan2(w.nx, w.nz); scene.add(m);
  const t0 = now(); SFX.whisper({ x: m.position.x, y: 1.6, z: m.position.z });
  events.push({ update: () => { const e = now() - t0; m.material.opacity = Math.min(1, e / 2500); if (e > 2600 && !m.userData.s) { m.userData.s = 1; SFX.sting(); X.spike = 1; } return e < 30000; }, dispose: () => scene.remove(m) });
  return true;
}
function evBehind() {
  const G = C.G, c = makeGuest('#060608', '', MAP.id === 'circo' ? 4 : 2, { tag: false, lantern: false });
  c.x = G.me.x - Math.sin(G.me.ry) * 1.9; c.z = G.me.z - Math.cos(G.me.ry) * 1.9; if (!C.lineClear(G.me.x, G.me.z, c.x, c.z)) { disposeGuest(c); return false; }
  c.ry = G.me.ry; c.root.rotation.y = c.ry; c.root.position.set(c.x, 0, c.z); c.eyes.forEach(e => e.visible = true);
  SFX.whisper({ x: c.x, y: 1.6, z: c.z }); const t0 = now();
  events.push({ update: dt => { animate(c, dt, now() / 1000); const dx = c.x - G.me.x, dz = c.z - G.me.z, d = Math.hypot(dx, dz), dot = (dx * Math.sin(G.me.ry) + dz * Math.cos(G.me.ry)) / d; if (dot > .35 && !c.seen) { c.seen = true; SFX.sting(); X.spike = 1; C.flick(.4); setTimeout(() => c.root.visible = false, 180); } return now() - t0 < 3500 && !(c.seen && now() - t0 > 400); }, dispose: () => disposeGuest(c) });
  return true;
}
function evWheelchair() {
  const G = C.G, fx = Math.sin(G.me.ry), fz = Math.cos(G.me.ry), rx = -fz, rz = fx, cx = G.me.x + fx * 6, cz = G.me.z + fz * 6;
  if (!C.lineClear(G.me.x, G.me.z, cx, cz) || !roomAt(cx, cz)) return false;
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#8b9096', metalness: .9, roughness: .35 }), seat = new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: .8 });
  const add = (geo, mat, x, y, z, rx_ = 0, ry_ = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx_, ry_, 0); g.add(m); return m; };
  add(new THREE.BoxGeometry(.5, .06, .45), seat, 0, .5, 0); add(new THREE.BoxGeometry(.5, .5, .05), seat, 0, .8, -.22);
  for (const s of [-1, 1]) { add(new THREE.TorusGeometry(.3, .02, 6, 24), steel, s * .3, .32, -.05, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.05, .05, .04, 10), steel, s * .2, .07, .25, 0, 0).rotation.z = Math.PI / 2; }
  scene.add(g); const t0 = now(), from = { x: cx - rx * 3, z: cz - rz * 3 }; g.rotation.y = Math.atan2(rx, rz);
  SFX.wheel({ x: cx, y: .5, z: cz });
  events.push({ update: () => { const e = (now() - t0) / 4500; g.position.set(from.x + rx * 6 * e, 0, from.z + rz * 6 * e); g.children.forEach(m => { if (m.geometry.type === 'TorusGeometry') m.rotation.x = e * 20; }); if (e > .3 && !g.userData.s) { g.userData.s = 1; X.spike = .8; } return e < 1; }, dispose: () => scene.remove(g) });
  return true;
}
function evIntercom() { SFX.intercom(); const P = PHRASES.hospital; subtitle('🔊 ' + P[Math.random() * P.length | 0]); X.spike = .5; return true; }
function evMannequin() {
  const G = C.G, pts = C.scarePts.filter(p => { const d = Math.hypot(p.x - G.me.x, p.z - G.me.z); return d > 8 && d < 16 && C.lineClear(G.me.x, G.me.z, p.x, p.z); });
  const p = pts[Math.random() * pts.length | 0]; if (!p) return false;
  const c = makeGuest('#e8e4dc', '', 4, { tag: false, lantern: false }); c.x = p.x; c.z = p.z; c.root.position.set(c.x, 0, c.z); c.speed = 0;
  let moves = 0, hiddenT = 0; const face = () => { c.ry = Math.atan2(G.me.x - c.x, G.me.z - c.z); c.root.rotation.y = c.ry; c.root.position.set(c.x, 0, c.z); }; face();
  events.push({ update: dt => {
    const dx = c.x - G.me.x, dz = c.z - G.me.z, d = Math.hypot(dx, dz), dot = (dx * Math.sin(G.me.ry) + dz * Math.cos(G.me.ry)) / d;
    if (dot < .2) { hiddenT += dt; if (hiddenT > 1.4) { hiddenT = 0; const nx = G.me.x + dx * .55, nz = G.me.z + dz * .55; if (C.lineClear(G.me.x, G.me.z, nx, nz)) { c.x = nx; c.z = nz; face(); moves++; SFX.creak({ x: c.x, y: 1, z: c.z }); } } } else hiddenT = 0;
    if (d < 2.6 || moves >= 3 && dot > .5) { SFX.sting(); SFX.laugh({ x: c.x, y: 1.6, z: c.z }); X.spike = 1; C.flick(.5); return false; }
    return moves < 4 && d < 30; }, dispose: () => disposeGuest(c) });
  return true;
}
// ---------- v0.6: puertas que se cierran solas, objetos que caen y susurros con tu nombre ----------
function setDoor(d, closed, slam) {
  d.target = closed ? d.closed : d.open; d.slam = !!slam; d.moveT = now(); d.dur = slam ? 900 : 2200;
  d.from = d.cur; doorSfx({ x: d.x, y: 1.3, z: d.z }, false);
}
export function doorNear() { const G = C.G; return doorLeaves.find(d => d.shut && Math.hypot(d.x - G.me.x, d.z - G.me.z) < 2.2) || null; }
export function openDoor(d) { if (!d?.shut) return; d.shut = false; const i = colliders.indexOf(d.col); if (i >= 0) colliders.splice(i, 1); setDoor(d, false); }
function updateDoors() {
  for (const d of doorLeaves) {
    if (d.cur === d.target) continue;
    const k = Math.min(1, (now() - d.moveT) / d.dur), e = d.slam ? k * k * k : k * k * (3 - 2 * k); d.cur = d.from + (d.target - d.from) * e; d.hinge.rotation.y = d.cur;
    if (k >= 1) { d.cur = d.target; if (d.slam) { doorSfx({ x: d.x, y: 1.3, z: d.z }, true); C.flick(.25); X.spike = 1; d.slam = false; } }
  }
}
function evDoor() {
  const G = C.G, cand = doorLeaves.filter(d => { const dd = Math.hypot(d.x - G.me.x, d.z - G.me.z); return !d.shut && d.cur === d.open && dd > 3.5 && dd < 14; });
  if (!cand.length) return false;
  // mejor una que el jugador esté mirando
  const fx = Math.sin(G.me.ry), fz = Math.cos(G.me.ry);
  cand.sort((a, b) => ((b.x - G.me.x) * fx + (b.z - G.me.z) * fz) / Math.hypot(b.x - G.me.x, b.z - G.me.z) - ((a.x - G.me.x) * fx + (a.z - G.me.z) * fz) / Math.hypot(a.x - G.me.x, a.z - G.me.z));
  const d = cand[0]; d.shut = true; colliders.push(d.col);
  // primero cruje despacio… y de golpe ¡PUM!
  setDoor(d, true, false); d.dur = 1500; d.target = d.open + (d.closed - d.open) * .55;
  const t0 = now();
  events.push({ update: () => { const e = now() - t0; if (e > 1900 && !d.done1) { d.done1 = true; d.from = d.cur; d.target = d.closed; d.slam = true; d.moveT = now(); d.dur = 380; } if (e > 9000 + Math.random() * 3000 && d.shut) { openDoor(d); return false; } return d.shut; }, dispose: () => { d.done1 = false; } });
  return true;
}
const PROPS = {
  mansion: [['glass', 'botella'], ['book', 'libro'], ['metal', 'candelabro'], ['frame', 'cuadro']],
  hospital: [['glass', 'frasco'], ['metal', 'bandeja'], ['book', 'carpeta'], ['glass', 'frasco']],
  circo: [['metal', 'cubo'], ['glass', 'botella'], ['book', 'caja'], ['frame', 'espejo']],
};
function propMesh(kind) {
  const g = new THREE.Group(), m = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  if (kind === 'botella' || kind === 'frasco') { const gl = new THREE.MeshStandardMaterial({ color: kind === 'frasco' ? '#c8d8d0' : '#2d5a2a', roughness: .08, metalness: .1, transparent: true, opacity: .75 }); m(new THREE.CylinderGeometry(.045, .05, kind === 'frasco' ? .14 : .2, 12), gl); if (kind === 'botella') m(new THREE.CylinderGeometry(.015, .03, .08, 10), gl, 0, .13, 0); }
  else if (kind === 'libro' || kind === 'carpeta' || kind === 'caja') m(new THREE.BoxGeometry(kind === 'caja' ? .25 : .22, kind === 'caja' ? .18 : .05, .16), new THREE.MeshStandardMaterial({ color: ['#5a1a14', '#1f3a5a', '#3a2a14', '#6a5a2a'][Math.random() * 4 | 0], roughness: .7 }));
  else if (kind === 'candelabro') { const gd = new THREE.MeshStandardMaterial({ color: '#b08a3a', metalness: .9, roughness: .3 }); m(new THREE.CylinderGeometry(.015, .07, .3, 10), gd); m(new THREE.CylinderGeometry(.06, .06, .02, 12), gd, 0, .16, 0); }
  else if (kind === 'bandeja' || kind === 'cubo') { const st = new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: .9, roughness: .3 }); kind === 'cubo' ? m(new THREE.CylinderGeometry(.13, .1, .22, 14, 1, true), st) : m(new THREE.BoxGeometry(.34, .03, .24), st); }
  else { m(new THREE.BoxGeometry(.4, .3, .03), new THREE.MeshStandardMaterial({ color: '#4a2a12', roughness: .6 })); m(new THREE.PlaneGeometry(.32, .22), new THREE.MeshStandardMaterial({ color: kind === 'espejo' ? '#8090a0' : '#3a2a20', metalness: kind === 'espejo' ? .9 : 0, roughness: .2 }), 0, 0, .017); }
  return g;
}
function shards(x, z, n = 10) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#a8c0b8', roughness: .05, metalness: .2, transparent: true, opacity: .8, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(.02 + Math.random() * .04, 3), mat); t.rotation.set(-Math.PI / 2, 0, Math.random() * 6); t.position.set(x + rnd(-.35, .35), .006, z + rnd(-.35, .35)); g.add(t); }
  scene.add(g); return g;
}
function evFall() {
  const G = C.G, list = PROPS[MAP.id] || PROPS.mansion, [snd, kind] = list[Math.random() * list.length | 0];
  // la mitad de las veces delante (lo ves caer), la otra mitad detrás (solo lo oyes)
  const behind = Math.random() < .5; let x, z, vx, vz;
  if (!behind) { const w = wallAhead(9); if (!w || w.t * 9 < 2.5) return false; x = w.x + w.nx * .25; z = w.z + w.nz * .25; vx = w.nx * .9; vz = w.nz * .9; }
  else { const a = G.me.ry + Math.PI + rnd(-.6, .6), r = rnd(2.2, 4); x = G.me.x + Math.sin(a) * r; z = G.me.z + Math.cos(a) * r; if (!C.lineClear(G.me.x, G.me.z, x, z) || !roomAt(x, z)) return false; vx = rnd(-.5, .5); vz = rnd(-.5, .5); }
  const o = propMesh(kind); o.position.set(x, behind ? 1.4 : 1.9, z); scene.add(o);
  let vy = 0, hits = 0, sh = null; const spin = new THREE.Vector3(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6)), t0 = now();
  events.push({ update: dt => {
    dt = Math.min(dt, .05);
    if (hits < 3) { vy -= 9.8 * dt; o.position.x += vx * dt; o.position.z += vz * dt; o.position.y += vy * dt; o.rotation.x += spin.x * dt; o.rotation.y += spin.y * dt; o.rotation.z += spin.z * dt;
      if (o.position.y < .06) { o.position.y = .06; if (!hits) { fall(snd, { x: o.position.x, y: .2, z: o.position.z }); X.spike = behind ? .9 : .7; if (snd === 'glass') { sh = shards(o.position.x, o.position.z); o.visible = false; hits = 3; } } vy = -vy * .3; vx *= .5; vz *= .5; spin.multiplyScalar(.4); hits++; if (hits >= 3) { o.rotation.x = Math.round(o.rotation.x / (Math.PI / 2)) * Math.PI / 2; o.rotation.z = Math.round(o.rotation.z / (Math.PI / 2)) * Math.PI / 2; } } }
    return now() - t0 < 90000 && G.mode !== 'meeting'; }, dispose: () => { scene.remove(o); if (sh) scene.remove(sh); } });
  return true;
}
const WHISPERS = ['ven', 'aquí', 'te veo'];
function evWhisper() {
  const G = C.G; if (G.role === 'impostor') return false;
  // solo cuando estás solo
  let alone = true; G.players.forEach((p, id) => { if (id !== G.myId && !p.dead && p.c && Math.hypot(p.c.x - G.me.x, p.c.z - G.me.z) < 9) alone = false; }); if (!alone) return false;
  const name = (C.S.name || '').trim(); if (!name) return false;
  const spot = () => { const a = G.me.ry + Math.PI + rnd(-1.3, 1.3), r = rnd(3.5, 7); return { x: G.me.x + Math.sin(a) * r, y: 1.6, z: G.me.z + Math.cos(a) * r }; };
  whisperName(name, spot()).then(ok => { if (ok) X.spike = .8; });
  setTimeout(() => { if (G.mode === 'play' && !G.dead) whisperName(Math.random() < .6 ? name : WHISPERS[Math.random() * WHISPERS.length | 0], spot()); }, rnd(2200, 3600));
  const t0 = now(); events.push({ update: () => now() - t0 < 6000 });
  return true;
}
function evMapMusic() { const t = MAP.id === 'mansion' ? MAP.TASKS.piano : MAP.id === 'circo' ? MAP.TASKS.cuerdaCarrusel : MAP.TASKS.cajaMusica; if (!t) return false; const d = Math.hypot(t.x - C.G.me.x, t.z - C.G.me.z); if (d > 26) return false; SFX.music({ x: t.x, y: 1.2, z: t.z }); return true; }
// ---------- pantallazo: la cara real aparece pegada a tu cara un instante ----------
function evFlash() {
  const G = C.G, cam = C.camera; if (!FF || !cam || flashes >= 2 || now() - X.startT < 90000) return false;
  flashes++; const t0 = now(), dur = 150 + Math.random() * 70, L = C.lantern, f = new THREE.Vector3();
  SFX.sting(); SFX.glitch?.(); X.spike = 1; C.flick(.35);
  events.push({ update: () => {
    const e = now() - t0; if (e > dur) return false;
    cam.getWorldDirection(f); FF.g.position.copy(cam.position).addScaledVector(f, .4); FF.g.position.y -= .04; L.color.set('#9fb2ff'); FF.g.quaternion.copy(cam.quaternion);
    FF.setOpen(.55 + e / dur * .3); L.position.copy(cam.position).addScaledVector(f, .25); L.position.y -= .3;
    return true; }, dispose: () => { FF.g.position.set(0, -500, 0); L.color.set('#ffad5c'); C.flick(.3); } });
  return true;
}
// ---------- tu farol se muere… y cuando vuelve la luz, hay algo delante de ti ----------
function evLampFace() {
  const G = C.G; if (X.myLampUntil > now()) return false;
  const fx = Math.sin(G.me.ry), fz = Math.cos(G.me.ry), x = G.me.x + fx * 1.35, z = G.me.z + fz * 1.35;
  if (!C.lineClear(G.me.x, G.me.z, G.me.x + fx * 2.2, G.me.z + fz * 2.2) || !roomAt(x, z)) return false;
  const c = makeGuest('#0a0a0c', '', 0, { tag: false, lantern: false, keepHole: true }), face = makeTrueFace();
  face.g.position.set(0, 1.5, .31); c.rig.add(face.g); face.setOpen(.7); c.eyes.forEach(e => e.visible = false); c.knife.visible = false;
  { let mk = null; c.rig.traverse(o => { if (!mk && o.isMesh && o.material?.map) mk = o; }); if (mk) mk.visible = false; }
  c.x = x; c.z = z; c.root.position.set(x, 0, z); c.ry = Math.atan2(G.me.x - x, G.me.z - z); c.root.rotation.y = c.ry; c.root.visible = false;
  const off = 1500 + Math.random() * 600, t0 = now(); X.myLampUntil = t0 + off; SFX.puff(); setTimeout(() => SFX.breath(.9, true), 500); setTimeout(() => SFX.breath(.9, false), 1100);
  let shown = false;
  events.push({ update: dt => {
    const e = now() - t0;
    if (!shown && e < off) C.flick(.12);
    if (!shown && e > off) { shown = true; c.root.visible = true; SFX.sting(); SFX.glitch?.(); X.spike = 1; C.lantern.color.set('#b9c6ff'); }
    if (shown) { const k = Math.min(1, (e - off) / 520), d = 1.35 - k * k * .75; c.x = G.me.x + fx * d; c.z = G.me.z + fz * d; c.root.position.set(c.x, 0, c.z); c.ry = Math.atan2(G.me.x - c.x, G.me.z - c.z); c.root.rotation.y = c.ry; face.setOpen(.6 + k * .25); c.arms.forEach(a => a.rotation.x = -1.5 - k * .3); }
    return e < off + 560; }, dispose: () => { disposeGuest(c); C.lantern.color.set('#ffad5c'); C.flick(.25); } });
  return true;
}
const EVENTS = {
  mansion: [evNameBlood, evBehind, evMapMusic, evDoor, evFall, evWhisper, evDoor, evFall, evLampFace, evFlash], hospital: [evWheelchair, evIntercom, evNameBlood, evBehind, evDoor, evFall, evWhisper, evDoor, evLampFace, evFlash], circo: [evMannequin, evMapMusic, evBehind, evNameBlood, evDoor, evFall, evWhisper, evFall, evLampFace, evFlash],
};
function updateDirector(dt) {
  const G = C.G;
  for (let i = events.length - 1; i >= 0; i--) if (!events[i].update(dt)) { events[i].dispose?.(); events.splice(i, 1); }
  if (G.mode !== 'play' || G.dead || G.scare || C.taskOpen() || X.watching || events.length) return;
  if (now() < X.nextEvent) return;
  // más miedo y más avanzada la partida = eventos más seguidos
  const prog = Math.min(1, (now() - X.startT) / 480000), k = clamp(X.fear * .6 + prog * .4, 0, 1);
  X.nextEvent = now() + (70000 - k * 48000) * rnd(.75, 1.25);
  const pool = [...(EVENTS[MAP.id] || [])].sort(() => Math.random() - .5);
  if (Math.random() < .35 || !pool.some(f => f())) C.mapScare();
}

// =====================================================================
// BUCLE
// =====================================================================
export const __ev = { evDoor: () => evDoor(), evFall: () => evFall(), evWhisper: () => evWhisper(), evNameBlood: () => evNameBlood(), evBehind: () => evBehind(), evWheelchair: () => evWheelchair(), evIntercom: () => evIntercom(), evMannequin: () => evMannequin(), evFlash: () => { flashes = 0; const s0 = X.startT; X.startT = -1e9; const r = evFlash(); X.startT = s0; return r; }, evLampFace: () => evLampFace() };
export function updateExtras(dt, t) {
  if (!C) return;
  updateDoors(); updateClosets(dt, t); updateCamLeds(t); updateScreens(t); updateSteps(); updateHeart(dt, t); updateDirector(dt); drawEcg(t);
  // decals de sangre que se secan
  for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i], e = now() - d.t; if (e > 90000) { d.m.material.opacity = Math.max(0, .85 - (e - 90000) / 20000); if (e > 110000) { scene.remove(d.m); decals.splice(i, 1); } } }
  // guests con el farol apagado
  C.G.players.forEach((p, id) => { if (p.c?.lamp) p.c.lamp.visible = lampOn(id); });
  if (X.disgUntil && now() > X.disgUntil + 500) { X.disgUntil = 0; }
}
