// =====================================================================
// Cinemática de muerte: la cámara sale del jugador y se ve, como en una película,
// al asesino acercándose y matando con su estilo (apuñalar, estrangular, cuello, arrastrar).
// Al final el asesino gira hacia la cámara, la máscara se rompe y se ve su cara real.
// Usa actores temporales (no toca a los jugadores reales) y no añade luces nuevas
// (reutiliza el farol y una luz del grupo para no recompilar shaders ni dar tirones).
// =====================================================================
import * as THREE from 'three';
import { scene } from './gfx.js';
import { makeGuest, animate, disposeGuest } from './chars.js';
import { makeTrueFace } from './face.js';

let C = null;
export function initCine(ctx) { C = ctx; }
export const CINE = { on: false, hide: new Set() };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;
// cuánto dura cada parte según quién la ve
const TL = {
  victim: { A: 1.5, B: 1.8, C: 1.25, end: 4.9 },
  killer: { A: .95, B: 1.6, C: .85, end: 3.55 },
};
// a qué distancia termina el asesino de la víctima en cada estilo
const REACH = { apuñalar: .9, estrangular: .42, cuello: .45, arrastrar: .5 };

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camPosS = new THREE.Vector3(), camLookS = new THREE.Vector3();
let S = null, rope = null;

function actor(info, lantern) {
  const c = makeGuest(info.color || '#888', '', info.mask ?? 0, { tag: false, lantern, hat: info.hat || '', keepHole: !lantern });
  c.alive = true; c.root.visible = true; c.root.scale.setScalar(1); return c; // la cinemática está encuadrada para el tamaño completo
}
function maskOf(c) { let m = null; c.rig.traverse(o => { if (o.isMesh && o.material?.map && !m) m = o; }); return m; }
// busca un lado de la cámara que no atraviese paredes
function clearSide(from, dir, dist) { for (const d of [dist, dist * .7, dist * .45]) { const p = { x: from.x + dir.x * d, z: from.z + dir.z * d }; if (C.lineClear(from.x, from.z, p.x, p.z)) return d; } return dist * .3; }

export function startCine({ style, role, killer, victim, kPos, vPos }) {
  stopCine();
  if (!REACH[style]) style = 'apuñalar';
  const T = TL[role];
  // la víctima mira hacia delante; el asesino viene desde atrás
  let fx = vPos.x - kPos.x, fz = vPos.z - kPos.z; let l = Math.hypot(fx, fz); if (l < .05) { fx = Math.sin(vPos.ry || 0); fz = Math.cos(vPos.ry || 0); l = 1; } fx /= l; fz /= l;
  const f = { x: fx, z: fz }, side = { x: fz, z: -fx };
  const back = { x: -fx, z: -fz }, startD = clearSide(vPos, back, 2.7);
  const K = actor(killer, false), Vc = actor(victim, true);
  const face = makeTrueFace(); face.g.position.set(0, 1.5, .31); face.g.visible = false; K.rig.add(face.g);
  K.knife.visible = style === 'apuñalar';
  const sideSign = C.lineClear(vPos.x, vPos.z, vPos.x + side.x * 2.5, vPos.z + side.z * 2.5) ? 1 : -1;
  S = { style, role, T, t: 0, K, V: Vc, face, mask: maskOf(K), f, side: { x: side.x * sideSign, z: side.z * sideSign }, v0: { ...vPos }, k0: { x: vPos.x + back.x * startD, z: vPos.z + back.z * startD }, startD, hits: 0, fell: false, revealed: false, cut: false, fov: C.camera.fov, kInfo: killer };
  if (style === 'estrangular') { rope = new THREE.Mesh(new THREE.TorusGeometry(.17, .012, 6, 24), new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: .9 })); rope.rotation.x = Math.PI / 2; rope.visible = false; scene.add(rope); }
  CINE.on = true; CINE.role = role; CINE.style = style;
  C.camera.fov = 45; C.camera.updateProjectionMatrix();
  place(0); camPosS.set(0, 0, 0); for (const k in pick) delete pick[k];
  return S;
}
export function stopCine() {
  if (!S) { CINE.on = false; return; }
  disposeGuest(S.K); disposeGuest(S.V); if (rope) { scene.remove(rope); rope = null; }
  C.camera.fov = S.fov; C.camera.updateProjectionMatrix();
  CINE.hide.clear(); CINE.on = false; S = null;
}

// coloca actores según el tiempo
function place(dt) {
  const s = S, K = s.K, Vc = s.V, T = s.T, t = s.t, f = s.f;
  const a = Math.min(1, t / T.A), b = Math.max(0, t - T.A), kAt = REACH[s.style];
  // posición de la víctima (en "arrastrar" se la llevan hacia atrás)
  let vx = s.v0.x, vz = s.v0.z;
  if (s.style === 'arrastrar' && b > .25) { const d = Math.min(2.6, (b - .25) * 1.9); vx -= f.x * d; vz -= f.z * d; }
  Vc.x = vx; Vc.z = vz;
  // el asesino camina hacia la víctima y se queda a su distancia
  const reachX = vx - f.x * kAt, reachZ = vz - f.z * kAt;
  const kk = ease(a);
  K.x = lerp(s.k0.x, reachX, kk); K.z = lerp(s.k0.z, reachZ, kk);
  K.speed = a < 1 ? s.startD / T.A * 1.2 : 0;
  const inC = t >= T.A + T.B;
  if (!inC) K.ry = Math.atan2(vx - K.x, vz - K.z);
  // la víctima: de espaldas; en apuñalar se da la vuelta al oírlo
  let vry = Math.atan2(f.x, f.z);
  if (s.style === 'apuñalar') vry += Math.PI * ease((t - T.A * .55) / .45);
  Vc.ry = vry; Vc.speed = s.style === 'arrastrar' && b > .25 && !s.fell ? 1 : 0;
  animate(K, dt, t); animate(Vc, dt, t);
  if (!inC) K.root.rotation.y = K.ry; if (Vc.alive) Vc.root.rotation.y = Vc.ry;
  K.root.position.set(K.x, 0, K.z); Vc.root.position.set(Vc.x, 0, Vc.z);
}

// poses de la acción (después de animate, para sobrescribir brazos y cuerpo)
function act(dt) {
  const s = S, K = s.K, Vc = s.V, b = s.t - s.T.A, B = s.T.B;
  if (b < 0) { // acercándose: brazos un poco levantados, se inclina
    K.rig.rotation.x = .12; K.arms.forEach(a => a.rotation.x = -.5);
    if (s.style === 'apuñalar') K.arms[0].rotation.x = -1.2;
    return;
  }
  const r = b / B;
  if (s.style === 'apuñalar') {
    // tres puñaladas
    const hitsAt = [.18, .45, .7];
    const ph = hitsAt.reduce((acc, h) => r > h - .12 ? h : acc, -1);
    const local = ph < 0 ? 0 : (r - (ph - .12)) / .12;
    K.arms[0].rotation.x = local < 1 ? lerp(-2.9, -.4, Math.min(1, local * 1.6)) : -2.9 + Math.min(1, (local - 1) * 3) * 0;
    K.arms[1].rotation.x = -1.1; K.rig.rotation.x = .22;
    if (s.hits < hitsAt.length && r > hitsAt[s.hits]) { s.hits++; C.hit(Vc.x, Vc.z, s.hits === hitsAt.length); Vc.recoil = .3; }
    Vc.recoil = Math.max(0, (Vc.recoil || 0) - dt * 1.6);
    if (Vc.alive) { Vc.rig.rotation.x = -Vc.recoil; Vc.arms.forEach(a => a.rotation.x = -1.6 - Vc.recoil); }
    if (r > .78 && !s.fell) fall(Vc);
  } else if (s.style === 'estrangular') {
    const pull = Math.min(1, r * 3);
    K.arms.forEach(a => { a.rotation.x = -1.35 - pull * .2; a.rotation.z = 0; }); K.rig.rotation.x = .3 + Math.sin(b * 22) * .02;
    if (rope) { rope.visible = Vc.alive; rope.position.set(Vc.x, 1.34 + Vc.rig.position.y, Vc.z); rope.scale.setScalar(1 - pull * .25); }
    if (Vc.alive) { Vc.arms.forEach((a, i) => a.rotation.x = -2.75 + Math.sin(b * 30 + i) * .18); Vc.rig.position.y = -r * .32; Vc.rig.rotation.x = r * .35 + Math.sin(b * 25) * .05; Vc.rig.rotation.z = Math.sin(b * 18) * .08; }
    if (s.hits === 0 && r > .05) { s.hits = 1; C.sfx('choke'); }
    if (r > .82 && !s.fell) { fall(Vc); C.hit(Vc.x, Vc.z, true); }
  } else if (s.style === 'cuello') {
    K.arms.forEach(a => a.rotation.x = -2.25); K.rig.rotation.x = .18;
    const snap = Math.min(1, Math.max(0, (r - .45) / .06));
    if (Vc.alive) { Vc.rig.rotation.y = snap * 1.9 + (r < .45 ? Math.sin(b * 20) * .06 : 0); Vc.arms.forEach(a => a.rotation.x = r < .45 ? -2.2 : -.3); }
    if (s.hits === 0 && r > .45) { s.hits = 1; C.sfx('crack'); C.flash(.55); C.hit(Vc.x, Vc.z, true); }
    if (r > .62 && !s.fell) fall(Vc);
  } else if (s.style === 'arrastrar') {
    K.arms.forEach(a => a.rotation.x = -1.2); K.rig.rotation.x = -.15;
    K.speed = b > .25 ? 1.5 : 0; K.ry = Math.atan2(Vc.x - K.x, Vc.z - K.z);
    if (Vc.alive) { Vc.rig.rotation.x = -Math.min(1.05, r * 2.2); Vc.rig.position.y = Math.min(.25, r * .6); Vc.arms.forEach((a, i) => a.rotation.x = -2.6 + Math.sin(b * 16 + i * 2) * .4); }
    if (Vc.lamp) Vc.lamp.visible = r < .35 || (r < .5 && Math.random() < .5);
    if (s.hits === 0 && r > .1) { s.hits = 1; C.sfx('drag'); }
    if (r > .85 && !s.fell) { fall(Vc); C.hit(Vc.x, Vc.z, true); }
  }
  // toma final: se endereza, mira a cámara y estira los brazos hacia ti
  const tc = s.t - s.T.A - s.T.B;
  if (tc > 0) { const e = Math.min(1, tc / .35); K.rig.rotation.x = lerp(K.rig.rotation.x, -.06, e); K.rig.rotation.z = 0; K.rig.position.y = 0; K.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, -1.45 + Math.sin(s.t * 7 + i) * .05, e); a.rotation.z = 0; }); }
}
function fall(Vc) { S.fell = true; Vc.alive = false; Vc.deadT = 0; Vc.speed = 0; if (rope) rope.visible = false; }

// cámara: cada toma tiene su encuadre; se mueve suave entre posiciones
function shot() {
  const s = S, K = s.K, Vc = s.V, t = s.t, T = s.T, f = s.f, sd = s.side;
  const mx = (K.x + Vc.x) / 2, mz = (K.z + Vc.z) / 2;
  if (t < T.A) { // toma 1: plano general bajo, de lado, acercándose despacio
    const k = t / T.A, d = 4.6 - k * 1.0;
    camPos.set(mx + sd.x * d - f.x * .6, 1.0 + k * .2, mz + sd.z * d - f.z * .6);
    camLook.set(mx, 1.15, mz);
  } else if (t < T.A + T.B) { // toma 2: la acción
    const b = (t - T.A) / T.B;
    if (s.style === 'apuñalar') { // por encima del hombro del asesino
      camPos.set(K.x - f.x * 1.5 + sd.x * 1.6, 2.1, K.z - f.z * 1.5 + sd.z * 1.6); camLook.set(Vc.x, 1.3 - b * .45, Vc.z);
    } else if (s.style === 'estrangular') { // de frente a la víctima, desde abajo: se ve la máscara detrás
      camPos.set(Vc.x + f.x * (2.4 - b * .5) + sd.x * .5, 1.05, Vc.z + f.z * (2.4 - b * .5) + sd.z * .5); camLook.set(Vc.x, 1.4 - b * .35, Vc.z);
    } else if (s.style === 'cuello') { // de lado, muy cerca de las cabezas
      camPos.set(Vc.x + sd.x * 2.1 + f.x * .5, 1.7, Vc.z + sd.z * 2.1 + f.z * .5); camLook.set((Vc.x + K.x) / 2, 1.45 - b * .45, (Vc.z + K.z) / 2);
    } else { // arrastrar: cámara quieta, se los llevan hacia la oscuridad
      camPos.set(s.v0.x + f.x * 3.2 + sd.x * .6, 1.4, s.v0.z + f.z * 3.2 + sd.z * .6); camLook.set(Vc.x, .9, Vc.z);
    }
  } else { // toma 3: la cara real del asesino, muy cerca
    const c = (t - T.A - T.B) / T.C;
    const toCam = { x: sd.x * .6 + f.x * .4, z: sd.z * .6 + f.z * .4 }, n = Math.hypot(toCam.x, toCam.z); toCam.x /= n; toCam.z /= n;
    const d = 1.5 - ease(c) * .55;
    camPos.set(K.x + toCam.x * d, 1.47, K.z + toCam.z * d); camLook.set(K.x + toCam.x * .2, 1.4, K.z + toCam.z * .2);
    // el asesino gira la cabeza hacia la cámara

  }
}

// devuelve true mientras dura; avisa al terminar
export function updateCine(dt, t) {
  if (!S) return false;
  const s = S; s.t += dt;
  place(dt); act(dt); shot();
  { const ph = s.t < s.T.A ? 'A' : s.t < s.T.A + s.T.B ? 'B' : 'C'; unblock(ph, ph === 'C' ? s.K : null);
    if (ph === 'C') { const K = s.K; K.ry = Math.atan2(camPos.x - K.x, camPos.z - K.z); let d = K.ry - K.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); K.root.rotation.y += d * .35; } }
  // revelación: la máscara parpadea, se rompe y aparece la cara; la boca se desencaja
  const tc = s.t - s.T.A - s.T.B;
  if (tc > 0) {
    if (s.V.root) s.V.root.visible = false;
    const flick = tc < .22 && Math.floor(tc * 40) % 2 === 0;
    if (s.mask) s.mask.visible = tc < .22 ? !flick : false;
    s.face.g.visible = tc >= .22 || flick; 
    s.K.eyes.forEach(e => e.visible = false); s.K.knife.visible = false;
    s.face.setOpen(ease((tc - .22) / .45) * .78);
    if (!s.revealed && tc >= .22) { s.revealed = true; C.reveal(s.role); }
  }
  // cámara suave
  const k = camPosS.lengthSq() === 0 ? 1 : Math.min(1, dt * (tc > 0 ? 14 : 6));
  camPosS.lerp(camPos, k); camLookS.lerp(camLook, k); if (k === 1) { camPosS.copy(camPos); camLookS.copy(camLook); }
  if (s.t >= s.T.end && !s.cut) { s.cut = true; C.done(s.role); return false; }
  return true;
}
// busca un ángulo libre: sin paredes y sin que un cuerpo tape la toma. Se decide una vez por toma.
const pick = {};
function segD(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; let u = ((px - ax) * dx + (pz - az) * dz) / L; u = Math.max(0, Math.min(1, u)); return Math.hypot(ax + dx * u - px, az + dz * u - pz); }
function okCam(x, z, ignore) {
  const L = camLook, ex = x + (x - L.x) * .12, ez = z + (z - L.z) * .12;
  if (!C.lineClear(L.x, L.z, ex, ez)) return false;
  for (const a of [S.K, S.V]) { if (a === ignore) continue; if (Math.hypot(a.x - x, a.z - z) < .75) return false; if (Math.hypot(a.x - L.x, a.z - L.z) > .5 && segD(a.x, a.z, x, z, L.x, L.z) < .62) return false; }
  return true;
}
function unblock(key, ignore) {
  const L = camLook, ox = camPos.x - L.x, oz = camPos.z - L.z;
  const rot = (a, k) => { const c = Math.cos(a), sn = Math.sin(a); return [L.x + (ox * c - oz * sn) * k, L.z + (ox * sn + oz * c) * k]; };
  let p = pick[key];
  if (!p) {
    p = { a: 0, k: 1 };
    out: for (const k of [1, .82, .66]) for (const a of [0, .45, -.45, .9, -.9, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const [x, z] = rot(a, k); if (okCam(x, z, ignore)) { p = { a, k }; break out; } }
    pick[key] = p;
  }
  const [x, z] = rot(p.a, p.k); camPos.x = x; camPos.z = z;
}
export function cineCamera(cam) {
  if (!S) return; cam.position.copy(camPosS);
  const shake = S.revealed ? .012 : 0; cam.lookAt(camLookS.x + (Math.random() - .5) * shake, camLookS.y + (Math.random() - .5) * shake, camLookS.z);
}
// luces: el farol del jugador hace de luz principal y una luz del grupo de rojo por detrás
export function cineLights(lantern, pool) {
  if (!S) return; const K = S.K, Vc = S.V, tc = S.t - S.T.A - S.T.B;
  if (tc > 0) { { const fx = camPosS.x - K.x, fz = camPosS.z - K.z, l = Math.hypot(fx, fz) || 1; lantern.position.set(K.x + fx / l * .85, 1.38, K.z + fz / l * .85); } lantern.color.set('#aebfff'); lantern.intensity = 2.3 * (.75 + Math.random() * .5) * Math.min(1, Math.max(0, (tc - .2) / .2)); lantern.distance = 2.6; }
  else { const lit = !(S.style === 'arrastrar' && S.fell); lantern.position.set(Vc.x, 1.1, Vc.z); lantern.color.set('#ffad5c'); lantern.intensity = lit ? 9 : .4; lantern.distance = 9; }
  const red = pool[0]; if (red) { red.position.set(K.x - S.f.x * .7, 1.9, K.z - S.f.z * .7); red.color.set('#ff1a10'); red.intensity = tc > 0 ? 12 : 0; red.distance = 5; }
}
