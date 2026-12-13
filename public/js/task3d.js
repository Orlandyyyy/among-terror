// =====================================================================
// Misiones en 3D: cada misión es una escena pequeña que ves en primera persona
// con tu guante. Se toca, se arrastra y se mantiene con el ratón o el dedo.
// =====================================================================
import * as THREE from 'three';
import { SFX } from './audio.js';

let REN = null;
function renderer() {
  if (REN) return REN;
  REN = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  REN.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); REN.setSize(1120, 630, false);
  REN.toneMapping = THREE.ACESFilmicToneMapping; REN.toneMappingExposure = 1.15; REN.outputColorSpace = THREE.SRGBColorSpace; REN.shadowMap.enabled = true; REN.shadowMap.type = THREE.PCFSoftShadowMap;
  return REN;
}
// reflejos para los metales (sin esto el oro y el latón salen negros)
let ENV = null;
function envMap() {
  if (ENV) return ENV;
  const t = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a20'); gr.addColorStop(.5, '#8a5a30'); gr.addColorStop(1, '#120a08'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (const [x, y, r] of [[60, 40, 22], [190, 50, 16], [128, 30, 10]]) { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, '#fff2d0'); s.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); } });
  t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer()); ENV = pm.fromEquirectangular(t).texture; pm.dispose(); return ENV;
}
export function can3D() { try { renderer(); envMap(); return true; } catch { return false; } }

// ---------------- texturas pequeñas ----------------
const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const wallTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2a1012'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,150,90,.09)'; g.lineWidth = 3; for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 32; x < w; x += 64) { g.beginPath(); g.ellipse(x, y, 16, 26, 0, 0, 7); g.stroke(); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .15})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 30, 0, 7); g.fill(); } });
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(4, 2);
const woodTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#3a1f10'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${20 + Math.random() * 30},${8 + Math.random() * 12},4,${.3 + Math.random() * .4})`; g.lineWidth = 1 + Math.random() * 3; const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + Math.random() * 10 - 5, w * .6, y + Math.random() * 10 - 5, w, y + Math.random() * 6 - 3); g.stroke(); } });
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
function label(text, { bg = '#e8dcc0', fg = '#2a1a10', w = 128, h = 128, font = 'Georgia', size = 80, border = '#6b4f2a' } = {}) {
  return canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); } g.fillStyle = fg; g.font = `900 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4); });
}
const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: .6, color: '#9a7a66' }),
  dark: new THREE.MeshStandardMaterial({ map: woodTex, roughness: .5, color: '#5a4a40' }),
  gold: new THREE.MeshStandardMaterial({ color: '#c9a04a', metalness: 1, roughness: .3 }),
  iron: new THREE.MeshStandardMaterial({ color: '#2c2c31', metalness: .85, roughness: .45 }),
  brass: new THREE.MeshStandardMaterial({ color: '#a8823a', metalness: .9, roughness: .35 }),
  wax: new THREE.MeshStandardMaterial({ color: '#e9e0c8', roughness: .55, emissive: '#2a1a08', emissiveIntensity: .3 }),
  glove: new THREE.MeshPhysicalMaterial({ color: '#1b1515', roughness: .38, clearcoat: .6, clearcoatRoughness: .3 }),
  paper: new THREE.MeshStandardMaterial({ color: '#e0d3b4', roughness: .9 }),
  clay: new THREE.MeshStandardMaterial({ color: '#8a4a2a', roughness: .85 }),
  soil: new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1 }),
  flame: new THREE.MeshBasicMaterial({ color: '#ffc36a' }),
  flameCore: new THREE.MeshBasicMaterial({ color: '#fff3c0' }),
};

// ---------------- la escena base ----------------
// st.hit(lista) devuelve el primer objeto tocado bajo el puntero; st.planeAt(z) el punto en un plano vertical
function stage(body, ctx, { cam = [0, 1.15, 3.3], look = [0, 1.0, 0], fov = 40, wall = true, table = true, sleeve = '#5a0a12' } = {}) {
  const R = renderer(), cv = R.domElement; cv.className = 't3'; body.append(cv);
  const sc = new THREE.Scene(); sc.environment = envMap(); sc.environmentIntensity = .55; sc.background = new THREE.Color('#090505'); sc.fog = new THREE.Fog('#090505', 5, 12);
  const camera = new THREE.PerspectiveCamera(fov, 16 / 9, .05, 40); const base = new THREE.Vector3(...cam), at = new THREE.Vector3(...look);
  camera.position.copy(base); camera.lookAt(at);
  sc.add(new THREE.HemisphereLight('#ffd9b0', '#200808', .35));
  const key = new THREE.PointLight('#ffb36a', 26, 14, 1.6); key.position.set(1.2, 2.3, 2.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; sc.add(key);
  const rim = new THREE.PointLight('#6a7bff', 4, 10, 1.5); rim.position.set(-2.5, 2.2, -.2); sc.add(rim);
  if (wall) { const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: wallTex, roughness: .85 })); w.position.set(0, 2, -.8); w.receiveShadow = true; sc.add(w); }
  if (table) { const t = new THREE.Mesh(new THREE.BoxGeometry(6, .12, 2.4), MAT.wood); t.position.set(0, .14, .2); t.receiveShadow = true; sc.add(t); }
  // tu guante en primera persona, con la manga del color de tu personaje
  const hand = new THREE.Group(); sc.add(hand);
  // el brazo entra desde abajo a la derecha (como tu propio brazo), con la manopla negra delante
  const dir = new THREE.Vector3(.42, -.55, .72).normalize(), sl = new THREE.Mesh(new THREE.CylinderGeometry(.13, .17, .9, 20), new THREE.MeshStandardMaterial({ color: new THREE.Color(sleeve).multiplyScalar(.6), roughness: .9 }));
  sl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); sl.position.copy(dir).multiplyScalar(.6); hand.add(sl);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(.12, .035, 8, 20), MAT.glove); cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); cuff.position.copy(dir).multiplyScalar(.17); hand.add(cuff);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 14), MAT.glove); palm.scale.set(1.0, 1.3, .8); palm.rotation.z = -.35; hand.add(palm);
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(.042, 10, 8), MAT.glove); thumb.scale.set(.9, 1.7, .9); thumb.position.set(-.12, -.03, .04); thumb.rotation.z = .7; hand.add(thumb);
  hand.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const glow = new THREE.PointLight('#ffad5c', 3, 3, 2); hand.add(glow); glow.position.set(.3, .4, .5);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(0, -.2), tmp = new THREE.Vector3(), plane = new THREE.Plane();
  const st = {
    sc, camera, key, hand, ndc, down: false, frames: [], downs: [], ups: [], moves: [], handZ: .55, handTarget: new THREE.Vector3(0, 1, .6), press: 0,
    hit(list) { ray.setFromCamera(ndc, camera); const r = ray.intersectObjects(list, true); return r[0] || null; },
    planeAt(z, out = new THREE.Vector3()) { ray.setFromCamera(ndc, camera); plane.set(new THREE.Vector3(0, 0, 1), -z); return ray.ray.intersectPlane(plane, out); },
    planeY(y, out = new THREE.Vector3()) { ray.setFromCamera(ndc, camera); plane.set(new THREE.Vector3(0, 1, 0), -y); return ray.ray.intersectPlane(plane, out); },
    add(o) { sc.add(o); return o; },
  };
  const toNdc = e => { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  ctx.on(cv, 'pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { } toNdc(e); st.down = true; st.press = 1; st.downs.forEach(f => f(e)); });
  ctx.on(cv, 'pointermove', e => { toNdc(e); st.moves.forEach(f => f(e)); });
  ctx.on(window, 'pointerup', e => { if (!st.down) return; st.down = false; st.ups.forEach(f => f(e)); });
  let raf = 0, last = performance.now(), T = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now; T += dt;
    // la cámara respira y sigue un poco al puntero (como girar la cabeza)
    camera.position.set(base.x + ndc.x * .07, base.y + ndc.y * .04 + Math.sin(T * 1.3) * .006, base.z); camera.lookAt(at.x + ndc.x * .12, at.y + ndc.y * .06, at.z);
    // el guante va a donde apuntas
    const p = st.planeAt(st.handZ, tmp); if (p) st.handTarget.copy(p);
    hand.position.lerp(st.handTarget, 1 - Math.pow(.0005, dt)); st.press = Math.max(0, st.press - dt * 4); const push = (st.down ? .08 : 0) + st.press * .06;
    hand.position.z -= push; hand.rotation.set(-.15 + ndc.y * .15, -ndc.x * .25, ndc.x * .1);
    key.intensity = 26 * (.93 + Math.sin(T * 9) * .04 + Math.sin(T * 23) * .03);
    st.frames.forEach(f => f(dt, T));
    R.render(sc, camera);
  };
  raf = requestAnimationFrame(loop); window.__t3 = st; st.canvas = cv;
  ctx.add(() => { cancelAnimationFrame(raf); cv.remove(); sc.traverse(o => { if (o.geometry) o.geometry.dispose(); }); });
  return st;
}
function hint(body, text) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = text; body.append(p); }
const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent?.add(o); return o; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function flame(parent, y, s = 1) {
  const f = new THREE.Group(); f.position.y = y; parent.add(f);
  const o = new THREE.Mesh(new THREE.SphereGeometry(.035 * s, 10, 8), MAT.flame); o.scale.set(1, 2.2, 1); o.position.y = .05 * s; f.add(o);
  const c = new THREE.Mesh(new THREE.SphereGeometry(.018 * s, 8, 6), MAT.flameCore); c.scale.set(1, 2, 1); c.position.y = .035 * s; f.add(c);
  const l = new THREE.PointLight('#ff9a3c', 0, 2.4, 2); l.position.y = .1; f.add(l);
  f.userData.l = l; f.visible = false; return f;
}
function smoke(st, pos) {
  const ps = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#888', transparent: true, opacity: .45, depthWrite: false })); m.position.copy(pos); st.sc.add(m); ps.push({ m, v: new THREE.Vector3((Math.random() - .5) * .1, .3 + Math.random() * .2, (Math.random() - .5) * .1), t: 0 }); }
  const f = dt => { let alive = false; for (const p of ps) { p.t += dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(1 + p.t * 3); p.m.material.opacity = Math.max(0, .45 - p.t * .35); if (p.t < 1.3) alive = true; else p.m.visible = false; } if (!alive) { ps.forEach(p => st.sc.remove(p.m)); st.frames.splice(st.frames.indexOf(f), 1); } };
  st.frames.push(f);
}

// =====================================================================
// LOS MINIJUEGOS
// =====================================================================
export const GAMES3D = {
  // ----- encender velas (el viento las apaga) -----
  velas(body, def, done, ctx) {
    hint(body, 'Toca cada mecha para encender las velas. Cuidado: el viento de la casa las apaga.');
    const st = stage(body, ctx, { sleeve: ctx.color });
    const base = mesh(new THREE.BoxGeometry(2.8, .12, .5), MAT.gold, 0, .26, 0); st.add(base);
    const candles = [];
    for (let i = 0; i < 6; i++) {
      const x = -1.15 + i * .46, h = .35 + Math.random() * .35, g = new THREE.Group(); g.position.set(x, .32, Math.sin(i * 1.7) * .08); st.add(g);
      mesh(new THREE.CylinderGeometry(.09, .1, .05, 16), MAT.gold, 0, .02, 0, g);
      const w = mesh(new THREE.CylinderGeometry(.055, .06, h, 16), MAT.wax, 0, h / 2 + .04, 0, g);
      for (let k = 0; k < 3; k++) { const d = mesh(new THREE.SphereGeometry(.018, 8, 6), MAT.wax, Math.cos(k * 2.1) * .055, h + .02 - k * .06, Math.sin(k * 2.1) * .055, g); d.scale.y = 2; }
      mesh(new THREE.CylinderGeometry(.006, .006, .05, 6), new THREE.MeshBasicMaterial({ color: '#111' }), 0, h + .06, 0, g);
      const hitM = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, h + .45, 8), new THREE.MeshBasicMaterial({ visible: false })); hitM.position.y = (h + .45) / 2; g.add(hitM);
      const f = flame(g, h + .07); w.userData.i = i; candles.push({ g, w, f, lit: false, top: h + .4 });
    }
    st.dbg = { candles };
    const light = (c, on) => { c.lit = on; c.f.visible = on; c.f.userData.l.intensity = on ? 1.6 : 0; if (!on) smoke(st, new THREE.Vector3().setFromMatrixPosition(c.f.matrixWorld)); };
    st.downs.push(() => { const h = st.hit(candles.map(c => c.g)); if (!h) return; const c = candles.find(c => c.g === h.object.parent || c.g === h.object); if (!c || c.lit) return; light(c, true); SFX.click(); if (candles.every(c => c.lit)) done(); });
    st.frames.push((dt, T) => candles.forEach((c, i) => { if (!c.lit) return; c.f.scale.set(1 + Math.sin(T * 17 + i) * .08, 1 + Math.sin(T * 13 + i * 2) * .15, 1); c.f.rotation.z = Math.sin(T * 5 + i) * .12; c.f.userData.l.intensity = 1.4 + Math.sin(T * 21 + i) * .3; }));
    ctx.every(1800, () => { const lit = candles.filter(c => c.lit); if (lit.length > 1 && lit.length < 6 && Math.random() < .35) { light(lit[Math.random() * lit.length | 0], false); SFX.puff(); } });
  },

  // ----- caja fuerte con teclado de latón -----
  codigo(body, def, done, ctx) {
    const code = Array.from({ length: 4 }, () => Math.random() * 10 | 0).join('');
    hint(body, def.id === 'trapecio' ? 'La combinación está escrita en la pared. Márcala en el teclado.' : 'Hay una nota con la combinación. Márcala en el teclado de la caja fuerte.');
    const st = stage(body, ctx, { look: [0, 1.05, 0], sleeve: ctx.color });
    const safe = mesh(new THREE.BoxGeometry(1.7, 1.75, .9), new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: .75, roughness: .38 }), .25, 1.08, -.25); st.add(safe);
    mesh(new THREE.BoxGeometry(1.5, 1.55, .04), new THREE.MeshStandardMaterial({ color: '#1f2226', metalness: .8, roughness: .3 }), .25, 1.08, .22, st.sc);
    for (const [x, y] of [[-.42, 1.75], [.92, 1.75], [-.42, .4], [.92, .4]]) mesh(new THREE.SphereGeometry(.035, 10, 8), MAT.brass, x, y, .25, st.sc);
    const hd = mesh(new THREE.TorusGeometry(.13, .03, 10, 24), MAT.brass, .72, 1.08, .28, st.sc);
    // pantalla
    const dispC = document.createElement('canvas'); dispC.width = 256; dispC.height = 64; const dg = dispC.getContext('2d'); const dt_ = new THREE.CanvasTexture(dispC); dt_.colorSpace = THREE.SRGBColorSpace;
    const drawDisp = (txt, col = '#ff3b2b') => { dg.fillStyle = '#100404'; dg.fillRect(0, 0, 256, 64); dg.fillStyle = col; dg.font = '900 46px monospace'; dg.textAlign = 'center'; dg.textBaseline = 'middle'; dg.fillText(txt, 128, 34); dt_.needsUpdate = true; };
    drawDisp('····');
    mesh(new THREE.PlaneGeometry(.7, .17), new THREE.MeshBasicMaterial({ map: dt_ }), .1, 1.62, .245, st.sc);
    const keys = []; const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✔'];
    labels.forEach((k, i) => { const x = -.12 + (i % 3) * .24, y = 1.4 - Math.floor(i / 3) * .2; const b = mesh(new THREE.CylinderGeometry(.085, .085, .06, 20), [MAT.brass, new THREE.MeshStandardMaterial({ map: label(k, { bg: '#c9a04a', fg: '#2a1a08', border: null, size: 70 }), metalness: .6, roughness: .35 }), MAT.brass], x, y, .26, st.sc); b.rotation.x = Math.PI / 2; b.userData.k = k; b.userData.z0 = .26; keys.push(b); });
    // la nota con la combinación
    const note = mesh(new THREE.PlaneGeometry(.62, .45), new THREE.MeshStandardMaterial({ map: canvasTex(256, 190, (g, w, h) => { g.fillStyle = '#e6d8b5'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3a20'; g.font = 'italic 24px Georgia'; g.fillText(def.id === 'trapecio' ? 'en la pared:' : 'no lo olvides:', 20, 44); g.fillStyle = '#3a0808'; g.font = '900 72px Georgia'; g.fillText(code, 24, 140); g.strokeStyle = 'rgba(90,0,0,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 158); g.lineTo(230, 152); g.stroke(); }), roughness: .9, side: THREE.DoubleSide }), -1.25, .23, .55); note.rotation.set(-Math.PI / 2 + .25, 0, .18); st.add(note);
    let cur = ''; st.dbg = { keys, code };
    st.downs.push(() => { const h = st.hit(keys); if (!h) return; const b = h.object, k = b.userData.k; b.position.z = b.userData.z0 - .03; setTimeout(() => b.position.z = b.userData.z0, 120); SFX.click();
      if (k === '⌫') cur = cur.slice(0, -1); else if (k === '✔') { if (cur === code) { drawDisp('ABIERTO', '#5dff6a'); hd.rotation.z = 0; st.frames.push(dt => { hd.rotation.z -= dt * 3; }); done(); return; } SFX.bad(); drawDisp('ERROR'); cur = ''; setTimeout(() => drawDisp('····'), 500); return; } else if (cur.length < 4) cur += k;
      drawDisp(cur.padEnd(4, '·')); });
  },

  // ----- etiquetas numeradas en orden (barriles) -----
  secuencia(body, def, done, ctx) {
    hint(body, 'Toca las etiquetas en orden, del 1 al 8.');
    const st = stage(body, ctx, { look: [0, .95, 0], table: false, sleeve: ctx.color });
    const floor = mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: .95 }), 0, 0, 1); floor.rotation.x = -Math.PI / 2; st.add(floor);
    const barrelM = new THREE.MeshStandardMaterial({ map: woodTex, color: '#a07050', roughness: .7 });
    const tags = []; const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8]); let next = 1;
    if (def.id !== 'barril') {
      // tablero de corcho con fichas clavadas (celdas, cajones, boletos…)
      mesh(new THREE.BoxGeometry(3.6, 2, .08), new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 1 }), 0, 1.05, -.3, st.sc);
      for (const [x, y, w, h] of [[0, 2.08, 3.76, .1], [0, .02, 3.76, .1], [-1.83, 1.05, .1, 2.1], [1.83, 1.05, .1, 2.1]]) mesh(new THREE.BoxGeometry(w, h, .14), MAT.dark, x, y, -.28, st.sc);
      nums.forEach((n, i) => { const x = -1.3 + (i % 4) * .87, y = i < 4 ? 1.5 : .62, tag = mesh(new THREE.PlaneGeometry(.55, .55), new THREE.MeshStandardMaterial({ map: label(String(n), { size: 90, bg: '#efe4c8' }), roughness: .9, side: THREE.DoubleSide }), x, y, -.24, st.sc); tag.rotation.z = (Math.random() - .5) * .25; mesh(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#a01010' }), x, y + .22, -.2, st.sc); tag.userData.n = n;
        const seal = mesh(new THREE.CircleGeometry(.08, 16), new THREE.MeshStandardMaterial({ color: '#2a8a2a', emissive: '#0a3a0a' }), .14, -.14, .01, tag); seal.visible = false; tag.userData.seal = seal; tags.push(tag); });
    } else nums.forEach((n, i) => {
      const x = -1.5 + (i % 4) * 1.0, y = i < 4 ? 1.42 : .45, g = new THREE.Group(); g.position.set(x, y, 0); st.add(g);
      const b = mesh(new THREE.CylinderGeometry(.42, .42, .9, 24), barrelM, 0, 0, 0, g); b.rotation.x = Math.PI / 2;
      for (const z of [-.3, .3]) { const r = mesh(new THREE.TorusGeometry(.425, .02, 6, 28), MAT.iron, 0, 0, z, g); }
      const lid = mesh(new THREE.CircleGeometry(.4, 24), new THREE.MeshStandardMaterial({ map: woodTex, color: '#7a5038', roughness: .7 }), 0, 0, .451, g);
      const tag = mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshStandardMaterial({ map: label(String(n), { size: 90 }), roughness: .9 }), 0, 0, .46, g); tag.rotation.z = (Math.random() - .5) * .3; tag.userData.n = n;
      const seal = mesh(new THREE.CircleGeometry(.07, 16), new THREE.MeshStandardMaterial({ color: '#2a8a2a', emissive: '#0a3a0a', roughness: .3 }), .1, -.1, .465, g); seal.visible = false; tag.userData.seal = seal; tags.push(tag);
    });
    st.dbg = { tags };
    st.downs.push(() => { const h = st.hit(tags); if (!h) return; const t = h.object; if (t.userData.seal.visible) return;
      if (t.userData.n === next) { t.userData.seal.visible = true; SFX.click(); if (++next > 8) done(); }
      else { SFX.bad(); next = 1; tags.forEach(x => x.userData.seal.visible = false); let k = 0; const f = dt => { k += dt; st.camera.position.x += Math.sin(k * 60) * .02; if (k > .3) st.frames.splice(st.frames.indexOf(f), 1); }; st.frames.push(f); } });
  },

  // ----- mantener: dar cuerda al reloj / avivar la estufa -----
  mantener(body, def, done, ctx) {
    const stove = def.theme === 'estufa' && def.id !== 'noria', clockT = def.theme === 'reloj' && /reloj/i.test(def.id), crank = !stove && !clockT;
    hint(body, stove ? 'Mantén presionado el fuelle para avivar el fuego.' : clockT ? 'Mantén presionada la llave para darle cuerda al reloj.' : 'Mantén presionada la manivela para hacerla girar.');
    const st = stage(body, ctx, { look: [0, 1.05, 0], sleeve: ctx.color });
    let v = 0, hold = false, grab = null, spin = null, fire = null, gauge = null, fireL = null;
    if (stove) {
      const s = mesh(new THREE.BoxGeometry(1.5, 1.2, .9), new THREE.MeshStandardMaterial({ color: '#16161a', metalness: .6, roughness: .5 }), 0, .86, -.2); st.add(s);
      mesh(new THREE.BoxGeometry(1.6, .08, 1), MAT.iron, 0, 1.5, -.2, st.sc); mesh(new THREE.CylinderGeometry(.14, .14, 1.4, 16), MAT.iron, .45, 2.2, -.4, st.sc);
      const win = mesh(new THREE.PlaneGeometry(.7, .4), new THREE.MeshBasicMaterial({ color: '#2a0800' }), 0, .9, .26, st.sc);
      fire = new THREE.Group(); fire.position.set(0, .74, .2); st.add(fire);
      for (let i = 0; i < 7; i++) { const f = mesh(new THREE.ConeGeometry(.07, .3, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff7a1a' : '#ffc040', transparent: true, opacity: .9 }), -.27 + i * .09, .1, 0, fire); f.userData.p = Math.random() * 6; }
      fireL = new THREE.PointLight('#ff6a1a', 0, 4, 2); fireL.position.set(0, .9, .6); st.add(fireL);
      // fuelle de cuero
      spin = new THREE.Group(); spin.position.set(1.25, .5, .5); st.add(spin);
      const top = mesh(new THREE.BoxGeometry(.5, .05, .8), MAT.wood, 0, .2, 0, spin); const bot = mesh(new THREE.BoxGeometry(.5, .05, .8), MAT.wood, 0, 0, 0, spin);
      const leather = mesh(new THREE.BoxGeometry(.45, .18, .7), new THREE.MeshStandardMaterial({ color: '#4a2a18', roughness: .8 }), 0, .1, 0, spin);
      mesh(new THREE.CylinderGeometry(.03, .06, .4, 10), MAT.brass, -.38, .1, 0, spin).rotation.z = Math.PI / 2;
      grab = [top, leather, bot]; spin.userData = { top, leather };
    } else if (crank) {
      // rueda de hierro con manivela y engranajes
      const wheel = new THREE.Group(); wheel.position.set(.2, 1.1, -.1); st.add(wheel);
      const rim = mesh(new THREE.TorusGeometry(.75, .06, 12, 48), MAT.iron, 0, 0, 0, wheel);
      for (let i = 0; i < 6; i++) { const sp = mesh(new THREE.BoxGeometry(.05, 1.5, .05), MAT.iron, 0, 0, 0, wheel); sp.rotation.z = i / 6 * Math.PI; }
      mesh(new THREE.CylinderGeometry(.14, .14, .16, 20), MAT.brass, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
      const arm = mesh(new THREE.BoxGeometry(.06, .5, .06), MAT.brass, 0, -.55, .12, wheel); const handle = mesh(new THREE.CylinderGeometry(.06, .06, .3, 14), MAT.wood, 0, -.78, .26, wheel); handle.rotation.x = Math.PI / 2;
      const gear = new THREE.Group(); gear.position.set(-.85, .55, -.15); st.add(gear); mesh(new THREE.CylinderGeometry(.3, .3, .08, 12), MAT.brass, 0, 0, 0, gear).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const t = mesh(new THREE.BoxGeometry(.08, .12, .08), MAT.brass, Math.cos(i / 12 * Math.PI * 2) * .33, Math.sin(i / 12 * Math.PI * 2) * .33, 0, gear); t.rotation.z = i / 12 * Math.PI * 2; }
      mesh(new THREE.BoxGeometry(.3, 1.3, .3), MAT.dark, .2, .45, -.35, st.sc);
      spin = wheel; grab = [rim, handle, arm, ...wheel.children]; spin.userData = { gear };
    } else {
      const face = mesh(new THREE.CylinderGeometry(.85, .85, .12, 48), MAT.dark, 0, 1.2, -.2); face.rotation.x = Math.PI / 2; st.add(face);
      const dial = mesh(new THREE.CircleGeometry(.72, 48), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill(); g.fillStyle = '#2a1a10'; g.font = '900 54px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * Math.PI * 2; g.fillText(n, 256 + Math.sin(a) * 196, 256 - Math.cos(a) * 196); }); g.strokeStyle = 'rgba(60,30,10,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 120); g.lineTo(150, 200); g.lineTo(130, 260); g.stroke(); }), roughness: .7 }), 0, 1.2, -.13); st.add(dial);
      mesh(new THREE.TorusGeometry(.78, .05, 10, 48), MAT.gold, 0, 1.2, -.12, st.sc);
      const hh = mesh(new THREE.BoxGeometry(.04, .38, .02), MAT.iron, 0, 1.36, -.1, st.sc), mh = mesh(new THREE.BoxGeometry(.03, .55, .02), MAT.iron, 0, 1.45, -.09, st.sc);
      hh.geometry.translate(0, .16, 0); hh.position.y = 1.2; mh.geometry.translate(0, .24, 0); mh.position.y = 1.2; hh.rotation.z = -2.2; mh.rotation.z = 1;
      // la llave de cuerda
      spin = new THREE.Group(); spin.position.set(.32, .98, -.05); st.add(spin);
      mesh(new THREE.CylinderGeometry(.025, .025, .25, 10), MAT.brass, 0, 0, .1, spin).rotation.x = Math.PI / 2;
      const bow = mesh(new THREE.TorusGeometry(.09, .03, 8, 18), MAT.brass, 0, 0, .25, spin); const bow2 = mesh(new THREE.TorusGeometry(.09, .03, 8, 18), MAT.brass, 0, 0, .25, spin); bow2.rotation.y = Math.PI / 2;
      grab = [bow, bow2]; spin.userData = { hh, mh };
      const pend = new THREE.Group(); pend.position.set(0, .55, -.15); st.add(pend); mesh(new THREE.BoxGeometry(.03, .5, .02), MAT.gold, 0, -.25, 0, pend); mesh(new THREE.CylinderGeometry(.1, .1, .03, 20), MAT.gold, 0, -.5, 0, pend).rotation.x = Math.PI / 2; spin.userData.pend = pend;
    }
    // indicador de progreso (aguja de latón)
    gauge = new THREE.Group(); gauge.position.set(-1.35, 1.25, 0); st.add(gauge);
    mesh(new THREE.CylinderGeometry(.32, .32, .06, 32), MAT.dark, 0, 0, 0, gauge).rotation.x = Math.PI / 2;
    const gfill = mesh(new THREE.RingGeometry(.18, .27, 40, 1, Math.PI / 2, 0.001), new THREE.MeshBasicMaterial({ color: stove ? '#ff7a1a' : '#e0c070', side: THREE.DoubleSide }), 0, 0, .035, gauge);
    const setGauge = k => { gfill.geometry.dispose(); gfill.geometry = new THREE.RingGeometry(.18, .27, 40, 1, Math.PI / 2, -Math.max(.001, k * Math.PI * 2)); };
    st.dbg = { grab };
    st.downs.push(() => { if (st.hit(grab)) hold = true; });
    st.ups.push(() => hold = false);
    let tick = 0;
    st.frames.push((dt, T) => {
      if (hold && !st.down) hold = false;
      v = Math.max(0, Math.min(1, v + (hold ? .42 : -.22) * dt)); setGauge(v);
      if (hold && (tick += dt) > (stove ? .45 : crank ? .2 : .12)) { tick = 0; stove ? SFX.puff() : SFX.type(); }
      if (stove) { const sq = hold ? (Math.sin(T * 9) * .5 + .5) : 0; spin.userData.top.position.y = .2 - sq * .12; spin.userData.leather.scale.y = 1 - sq * .65; spin.userData.leather.position.y = .1 - sq * .06;
        fire.children.forEach((f, i) => { f.scale.set(1, .3 + v * 1.8 + Math.sin(T * 15 + f.userData.p) * .2 * v, 1); f.material.opacity = .4 + v * .6; }); fireL.intensity = v * 6 * (.85 + Math.sin(T * 20) * .15); }
      else if (crank) { if (hold) { spin.rotation.z -= dt * 3.5; spin.userData.gear.rotation.z += dt * 8; } }
      else { if (hold) spin.rotation.z -= dt * 5; spin.userData.mh.rotation.z = 1 - v * 6; spin.userData.hh.rotation.z = -2.2 - v * .5; spin.userData.pend.rotation.z = Math.sin(T * 3) * .25 * v; }
      if (v >= 1) { hold = false; done(); }
    });
  },

  // ----- unir cables del mismo color -----
  cables(body, def, done, ctx) {
    hint(body, 'Arrastra cada cable hasta el borne de su mismo color.');
    const st = stage(body, ctx, { look: [0, 1.05, 0], table: false, sleeve: ctx.color });
    mesh(new THREE.BoxGeometry(3.2, 2, .2), new THREE.MeshStandardMaterial({ color: '#23292e', metalness: .6, roughness: .55 }), 0, 1.05, -.2, st.sc);
    for (const [x, y] of [[-1.5, 1.95], [1.5, 1.95], [-1.5, .15], [1.5, .15]]) mesh(new THREE.SphereGeometry(.04, 10, 8), MAT.iron, x, y, -.08, st.sc);
    const warn = mesh(new THREE.PlaneGeometry(.7, .22), new THREE.MeshBasicMaterial({ map: label('⚡ PELIGRO', { w: 256, h: 80, bg: '#d8b020', fg: '#111', size: 34, border: '#111' }) }), 0, 1.85, -.09, st.sc);
    const cols = ['#e53935', '#1e88e5', '#fdd835', '#d81b60'], right = shuffle([0, 1, 2, 3]), Z = -.05;
    const L = cols.map((c, i) => new THREE.Vector3(-1.2, 1.5 - i * .4, Z)), Rp = right.map((ci, j) => ({ ci, p: new THREE.Vector3(1.2, 1.5 - j * .4, Z) }));
    const term = (p, c) => { mesh(new THREE.CylinderGeometry(.09, .1, .08, 16), MAT.brass, p.x, p.y, p.z, st.sc).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.06, .06, .1, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .25 }), p.x, p.y, p.z + .04, st.sc).rotation.x = Math.PI / 2; };
    L.forEach((p, i) => term(p, cols[i])); Rp.forEach(r => term(r.p, cols[r.ci]));
    const wires = cols.map((c, i) => {
      const m = new THREE.MeshStandardMaterial({ color: c, roughness: .4 }); const tube = new THREE.Mesh(new THREE.BufferGeometry(), m); tube.castShadow = true; st.add(tube);
      const plug = mesh(new THREE.CylinderGeometry(.05, .05, .16, 12), m, 0, 0, 0, st.sc); plug.rotation.z = Math.PI / 2; plug.userData.i = i;
      const w = { i, tube, plug, end: L[i].clone().add(new THREE.Vector3(.38, -.1, .12)), ok: false }; return w;
    });
    const rebuild = w => { const a = L[w.i].clone().setZ(Z + .08), b = w.end; const mid = a.clone().lerp(b, .5); mid.y -= .06 + a.distanceTo(b) * .12; mid.z += .1; const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, .5).setZ(.08), mid, b]); w.tube.geometry.dispose(); w.tube.geometry = new THREE.TubeGeometry(curve, 24, .03, 8, false); w.plug.position.copy(b); };
    wires.forEach(rebuild);
    let drag = null; const tmp = new THREE.Vector3(); st.dbg = { wires, Rp };
    st.downs.push(() => { const h = st.hit(wires.filter(w => !w.ok).map(w => w.plug).concat(wires.filter(w => !w.ok).map(w => w.tube))); if (!h) return; drag = wires.find(w => w.plug === h.object || w.tube === h.object); st.handZ = .1; });
    st.frames.push(() => { if (!drag) return; const p = st.planeAt(.05, tmp); if (p) { drag.end.set(Math.max(-1.4, Math.min(1.4, p.x)), Math.max(.2, Math.min(1.9, p.y)), .05); rebuild(drag); } });
    st.ups.push(() => { if (!drag) return; const w = drag; drag = null; st.handZ = .55; const t = Rp.find(r => r.p.distanceTo(w.end) < .22);
      if (t && t.ci === w.i) { w.ok = true; w.end.copy(t.p).setZ(.02); rebuild(w); SFX.click(); const s = new THREE.PointLight('#bfe0ff', 4, 1.5, 2); s.position.copy(t.p).setZ(.3); st.add(s); setTimeout(() => st.sc.remove(s), 150); if (wires.every(w => w.ok)) done(); }
      else { SFX.bad(); w.end.copy(L[w.i]).add(new THREE.Vector3(.38, -.1, .12)); rebuild(w); } });
  },

  // ----- arrastrar objetos a su sitio (libros, frascos, platos…) -----
  arrastrar(body, def, done, ctx) {
    const TH = { libros: ['Coloca cada libro en el hueco de su color.', ['#7a1e1e', '#1e3a7a', '#2e6b2e', '#7a5a1e', '#5a1e7a'], 'libro'], frascos: ['Pon cada frasco de especias en su lugar del estante.', ['#b03a2e', '#d4ac0d', '#1e8449', '#6c3483', '#ca6f1e'], 'frasco'], platos: ['Pon la mesa: lleva cada pieza a su sitio.', ['#e8e2d6', '#c9a04a', '#9a2a2a', '#2a4a8a', '#3a7a3a'], 'plato'], expedientes: ['Guarda cada expediente en el cajón de su color.', ['#8a6a2a', '#3a5a8a', '#8a2a2a', '#3a7a4a', '#6a4a7a'], 'carpeta'], dulces: ['Pon cada frasco de dulces en su estante.', ['#ff4fa0', '#ffd040', '#40c0ff', '#60e070', '#ff7030'], 'frasco'] }[def.theme] || ['Lleva cada objeto a su sitio.', ['#7a1e1e', '#1e3a7a', '#2e6b2e', '#7a5a1e', '#5a1e7a'], 'libro'];
    hint(body, TH[0]); const kind = TH[2];
    const st = stage(body, ctx, { look: [0, 1.0, 0], sleeve: ctx.color });
    // estante de madera con 5 huecos marcados
    const shelfY = 1.55; mesh(new THREE.BoxGeometry(3.2, .08, .6), MAT.dark, 0, shelfY, -.4, st.sc); mesh(new THREE.BoxGeometry(3.2, .08, .6), MAT.dark, 0, shelfY + .62, -.4, st.sc);
    for (const x of [-1.6, 1.6]) mesh(new THREE.BoxGeometry(.08, .7, .6), MAT.dark, x, shelfY + .31, -.4, st.sc);
    mesh(new THREE.BoxGeometry(3.2, .7, .04), MAT.dark, 0, shelfY + .31, -.68, st.sc);
    const order = shuffle([0, 1, 2, 3, 4]);
    const slots = order.map((ci, j) => { const p = new THREE.Vector3(-1.2 + j * .6, shelfY + .05, -.35); const m = mesh(new THREE.BoxGeometry(.4, .01, .4), new THREE.MeshStandardMaterial({ color: TH[1][ci], emissive: TH[1][ci], emissiveIntensity: .35, transparent: true, opacity: .75 }), p.x, p.y, p.z, st.sc); m.castShadow = false; const tag = mesh(new THREE.PlaneGeometry(.3, .08), new THREE.MeshStandardMaterial({ color: TH[1][ci], roughness: .6 }), p.x, shelfY - .02, -.09, st.sc); return { ci, p, m, full: false }; });
    const make = c => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: c, roughness: .55 });
      if (kind === 'libro') { mesh(new THREE.BoxGeometry(.14, .44, .32), m, 0, .22, 0, g); mesh(new THREE.BoxGeometry(.12, .42, .3), MAT.paper, .012, .22, .015, g); mesh(new THREE.BoxGeometry(.145, .03, .33), MAT.gold, 0, .36, 0, g); }
      else if (kind === 'frasco') { mesh(new THREE.CylinderGeometry(.11, .12, .3, 18), new THREE.MeshPhysicalMaterial({ color: '#cfe0e0', roughness: .05, transmission: .6, thickness: .1 }), 0, .15, 0, g); mesh(new THREE.CylinderGeometry(.095, .105, .2, 16), m, 0, .11, 0, g); mesh(new THREE.CylinderGeometry(.12, .12, .05, 18), MAT.brass, 0, .32, 0, g); }
      else if (kind === 'plato') { mesh(new THREE.CylinderGeometry(.18, .12, .04, 24), new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: .3 }), 0, .03, 0, g); mesh(new THREE.TorusGeometry(.15, .012, 6, 24), m, 0, .055, 0, g).rotation.x = Math.PI / 2; }
      else { mesh(new THREE.BoxGeometry(.32, .05, .26), m, 0, .03, 0, g); mesh(new THREE.BoxGeometry(.28, .03, .22), MAT.paper, 0, .065, 0, g); }
      return g; };
    const items = shuffle([0, 1, 2, 3, 4]).map((ci, j) => { const g = make(TH[1][ci]); const home = new THREE.Vector3(-1.2 + j * .6 + (Math.random() - .5) * .1, .2, .65 + (Math.random() - .5) * .15); g.position.copy(home); g.rotation.y = (Math.random() - .5) * .8; st.add(g); return { ci, g, home, done: false }; });
    let drag = null; const tmp = new THREE.Vector3(); st.dbg = { items, slots };
    st.downs.push(() => { const h = st.hit(items.filter(i => !i.done).map(i => i.g)); if (!h) return; let o = h.object; drag = items.find(i => { let q = o; while (q) { if (q === i.g) return true; q = q.parent; } return false; }); if (drag) SFX.click(); });
    const tgt = new THREE.Vector3(), tmp2 = new THREE.Vector3();
    // arriba se mueve por delante del estante; abajo se desliza sobre la mesa (siempre bajo tu mano)
    st.frames.push(() => { if (!drag) return; const p = st.planeAt(-.3, tmp); if (p && p.y > 1.05) tgt.set(p.x, Math.max(shelfY + .07, p.y - .1), -.32); else { const q = st.planeY(.3, tmp2); if (q) tgt.set(q.x, .22, Math.max(-.2, Math.min(1.1, q.z))); } drag.g.position.lerp(tgt, .4); drag.g.rotation.y *= .9; });
    st.ups.push(() => { if (!drag) return; const it = drag; drag = null; const s = slots.find(s => !s.full && Math.hypot(s.p.x - it.g.position.x, s.p.y - it.g.position.y) < .36);
      if (s && s.ci === it.ci) { s.full = true; it.done = true; it.g.position.copy(s.p).add(new THREE.Vector3(0, .02, 0)); it.g.rotation.y = 0; s.m.visible = false; SFX.click(); if (items.every(i => i.done)) done(); }
      else { if (s) SFX.bad(); const g = it.g, from = g.position.clone(); let k = 0; const f = dt => { k = Math.min(1, k + dt * 3); g.position.lerpVectors(from, it.home, k); g.position.y += Math.sin(k * Math.PI) * .3; if (k >= 1) st.frames.splice(st.frames.indexOf(f), 1); }; st.frames.push(f); } });
  },

  // ----- limpiar (retrato, espejo, radiografía) con un trapo -----
  limpiar(body, def, done, ctx) {
    const th = def.theme;
    hint(body, th === 'espejo' ? 'Limpia el espejo empañado con el trapo. ¿Ves algo detrás de ti?' : th === 'radiografia' ? 'Frota el negatoscopio para ver la radiografía.' : 'Quita el polvo del retrato con el trapo.');
    const st = stage(body, ctx, { look: [0, 1.15, 0], table: false, sleeve: ctx.color });
    const W = 512, H = 384;
    const under = canvasTex(W, H, (u) => {
      if (th === 'espejo') { const g = u.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#9fb3bb'); g.addColorStop(1, '#4d5f68'); u.fillStyle = g; u.fillRect(0, 0, W, H); u.fillStyle = 'rgba(10,0,0,.85)'; u.beginPath(); u.ellipse(W * .72, H * .45, 40, 56, 0, 0, 7); u.fill(); u.fillStyle = '#f0e8dc'; u.beginPath(); u.ellipse(W * .72, H * .45, 24, 31, 0, 0, 7); u.fill(); u.fillStyle = '#000'; u.fillRect(W * .72 - 13, H * .43, 8, 5); u.fillRect(W * .72 + 5, H * .43, 8, 5); }
      else if (th === 'radiografia') { u.fillStyle = '#04070c'; u.fillRect(0, 0, W, H); u.strokeStyle = '#cfe6ff'; u.lineWidth = 8; u.beginPath(); u.ellipse(W / 2, 90, 52, 62, 0, 0, 7); u.stroke(); u.fillStyle = '#04070c'; u.fillRect(W / 2 - 36, 76, 26, 18); u.fillRect(W / 2 + 10, 76, 26, 18); u.lineWidth = 6; u.beginPath(); u.moveTo(W / 2, 154); u.lineTo(W / 2, 370); u.stroke(); for (let i = 0; i < 8; i++) { u.beginPath(); u.ellipse(W / 2, 182 + i * 24, 112 - i * 5, 13, 0, 0, Math.PI); u.stroke(); } u.fillStyle = 'rgba(255,40,40,.9)'; u.beginPath(); u.arc(W / 2 + 50, 236, 12, 0, 7); u.fill(); }
      else { u.fillStyle = '#1a0f0a'; u.fillRect(0, 0, W, H); const g = u.createRadialGradient(W / 2, H * .45, 20, W / 2, H * .45, 260); g.addColorStop(0, '#3a2418'); g.addColorStop(1, '#0d0705'); u.fillStyle = g; u.fillRect(0, 0, W, H); u.fillStyle = '#6b5040'; u.beginPath(); u.ellipse(W / 2, H * .46, 84, 110, 0, 0, 7); u.fill(); u.fillStyle = '#120b09'; u.beginPath(); u.ellipse(W / 2, H * .22, 108, 60, 0, Math.PI, 0); u.fill(); u.fillStyle = '#0a0506'; u.fillRect(W / 2 - 40, H * .43, 22, 10); u.fillRect(W / 2 + 18, H * .43, 22, 10); u.fillStyle = '#1a0a08'; u.fillRect(W / 2 - 110, H * .78, 220, 120); u.strokeStyle = 'rgba(120,0,0,.7)'; u.lineWidth = 3; u.beginPath(); u.moveTo(W / 2 - 30, H * .47); u.lineTo(W / 2 - 34, H * .62); u.stroke(); }
    });
    const dirtC = document.createElement('canvas'); dirtC.width = W; dirtC.height = H; const g = dirtC.getContext('2d');
    g.fillStyle = th === 'espejo' ? 'rgba(220,228,232,.95)' : th === 'radiografia' ? 'rgba(30,35,45,.97)' : 'rgba(110,95,80,.97)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${th === 'espejo' ? '255,255,255' : '50,40,30'},${Math.random() * .25})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 18, 0, 7); g.fill(); }
    if (th !== 'radiografia') for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(200,200,200,.35)'; g.lineWidth = 1; const x = Math.random() * W, y = Math.random() * H; g.beginPath(); for (let a = 0; a < 7; a++) { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); } g.stroke(); } // telarañas
    g.globalCompositeOperation = 'destination-out';
    const dirtT = new THREE.CanvasTexture(dirtC); dirtT.colorSpace = THREE.SRGBColorSpace;
    const fw = 2.2, fh = 1.65, cy = 1.2;
    const frameM = th === 'radiografia' ? new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: .6, roughness: .4 }) : MAT.gold;
    for (const [x, y, w, h] of [[0, cy + fh / 2 + .06, fw + .24, .14], [0, cy - fh / 2 - .06, fw + .24, .14], [-fw / 2 - .06, cy, .14, fh], [fw / 2 + .06, cy, .14, fh]]) mesh(new THREE.BoxGeometry(w, h, .1), frameM, x, y, -.05, st.sc);
    const pic = mesh(new THREE.PlaneGeometry(fw, fh), th === 'espejo' ? new THREE.MeshPhysicalMaterial({ map: under, metalness: .6, roughness: .12, clearcoat: 1 }) : th === 'radiografia' ? new THREE.MeshBasicMaterial({ map: under }) : new THREE.MeshStandardMaterial({ map: under, roughness: .6 }), 0, cy, -.08, st.sc);
    const dirt = mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshStandardMaterial({ map: dirtT, transparent: true, roughness: .9, depthWrite: false }), 0, cy, -.07, st.sc); dirt.castShadow = false;
    if (th === 'radiografia') { const bl = new THREE.PointLight('#cfe6ff', 3, 3, 2); bl.position.set(0, cy, .4); st.add(bl); }
    // el trapo en la mano
    const rag = mesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshStandardMaterial({ color: '#b8a888', roughness: 1 }), 0, -.02, -.12, st.hand); rag.scale.set(1.2, .5, 1);
    st.handZ = .2; let last = 0; st.dbg = { dirt };
    const wipe = () => { const h = st.hit([dirt]); if (!h || !h.uv) return; const x = h.uv.x * W, y = (1 - h.uv.y) * H; const gr = g.createRadialGradient(x, y, 0, x, y, 44); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 44, 0, 7); g.fill(); dirtT.needsUpdate = true;
      if (performance.now() - last > 140) { last = performance.now(); SFX.type(); const d = g.getImageData(0, 0, W, H).data; let clear = 0; for (let i = 3; i < d.length; i += 64) if (d[i] < 60) clear++; if (clear / (d.length / 64) > .8) done(); } };
    st.frames.push((dt, T) => { if (st.down) { wipe(); st.hand.rotation.z += Math.sin(T * 18) * .05; } });
  },

  // ----- piano / órgano: repite la melodía -----
  simon(body, def, done, ctx) {
    const organ = def.theme === 'organo' || def.id === 'organo';
    hint(body, 'Escucha la melodía y repítela tocando las teclas. Cuatro rondas.');
    const st = stage(body, ctx, { cam: [0, 2.15, 3.3], look: [0, 1.25, -.4], table: false, sleeve: ctx.color }); st.handZ = .5;
    mesh(new THREE.BoxGeometry(3.4, .9, 1.2), organ ? MAT.dark : new THREE.MeshPhysicalMaterial({ color: '#08080a', roughness: .15, clearcoat: 1 }), 0, .45, -.3, st.sc);
    mesh(new THREE.BoxGeometry(3.4, .75, .2), organ ? MAT.dark : new THREE.MeshPhysicalMaterial({ color: '#08080a', roughness: .15, clearcoat: 1 }), 0, 1.27, -.85, st.sc);
    if (organ) for (let i = 0; i < 13; i++) mesh(new THREE.CylinderGeometry(.07, .07, 1.2 + Math.sin(i / 12 * Math.PI) * 1.1, 14), MAT.gold, -1.5 + i * .25, 1.55 + (1.2 + Math.sin(i / 12 * Math.PI) * 1.1) / 2 - .4, -1.05, st.sc);
    const notes = organ ? [48, 52, 55, 59, 60] : [60, 62, 64, 67, 69];
    const keys = notes.map((n, i) => { const m = new THREE.MeshStandardMaterial({ color: '#efe8d8', roughness: .3, emissive: '#ffcf70', emissiveIntensity: 0 }); const k = mesh(new THREE.BoxGeometry(.5, .1, .9), m, -1.2 + i * .6, .95, .2, st.sc); k.userData.i = i; return k; });
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(.22, .12, .55), new THREE.MeshStandardMaterial({ color: '#111', roughness: .3 }), -.9 + i * .6, 1.03, .02, st.sc);
    // cuatro velas marcan las rondas
    const rounds = [0, 1, 2, 3].map(i => { const g = new THREE.Group(); g.position.set(-.9 + i * .6, .9, -.55); st.add(g); mesh(new THREE.CylinderGeometry(.04, .045, .22, 12), MAT.wax, 0, .11, 0, g); return flame(g, .24, .8); });
    let seq = [], input = 0, round = 0, listening = false; const timers = []; st.dbg = { keys, get seq() { return seq; }, get listening() { return listening; } };
    ctx.add(() => timers.forEach(clearTimeout));
    const flash = i => { const k = keys[i]; k.material.emissiveIntensity = .9; k.position.y = .91; SFX.note(notes[i]); setTimeout(() => { k.material.emissiveIntensity = 0; k.position.y = .95; }, 300); };
    const play = () => { listening = false; input = 0; seq.forEach((k, j) => timers.push(setTimeout(() => flash(k), 700 + j * 540))); timers.push(setTimeout(() => listening = true, 700 + seq.length * 540)); };
    const next = () => { if (round >= 4) return done(); const f = rounds[round]; f.visible = true; f.userData.l.intensity = 1.2; round++; seq.push(Math.random() * notes.length | 0); play(); };
    st.downs.push(() => { const h = st.hit(keys); if (!h || !listening) return; const i = h.object.userData.i; flash(i);
      if (i === seq[input]) { if (++input === seq.length) { listening = false; timers.push(setTimeout(next, 600)); } }
      else { SFX.bad(); listening = false; timers.push(setTimeout(play, 700)); } });
    seq = [Math.random() * notes.length | 0]; round = 0; timers.push(setTimeout(() => { const f = rounds[0]; f.visible = true; f.userData.l.intensity = 1.2; round = 1; play(); }, 400));
  },

  // ----- regar plantas / dar de comer -----
  regar(body, def, done, ctx) {
    const food = def.theme === 'comida';
    hint(body, food ? 'Mantén presionado el saco para llenar el cubo y luego mantén sobre cada cuenco.' : 'Mantén presionado el barril para llenar la regadera y luego mantén sobre cada planta seca.');
    const st = stage(body, ctx, { look: [0, .9, 0], sleeve: ctx.color });
    const tank = new THREE.Group(); tank.position.set(-1.6, .2, -.1); st.add(tank);
    const tb = mesh(food ? new THREE.CylinderGeometry(.35, .3, .7, 16) : new THREE.CylinderGeometry(.38, .38, .8, 20), food ? new THREE.MeshStandardMaterial({ color: '#8a7550', roughness: 1 }) : new THREE.MeshStandardMaterial({ map: woodTex, color: '#a07050' }), 0, food ? .35 : .4, 0, tank);
    if (!food) { mesh(new THREE.CircleGeometry(.34, 20), new THREE.MeshStandardMaterial({ color: '#0a1a22', roughness: .05, metalness: .3 }), 0, .78, 0, tank).rotation.x = -Math.PI / 2; for (const y of [.15, .65]) mesh(new THREE.TorusGeometry(.385, .02, 6, 24), MAT.iron, 0, y, 0, tank).rotation.x = Math.PI / 2; }
    // la regadera / cubo en tu mano
    const can = new THREE.Group(); can.position.set(.05, -.1, -.1); st.hand.add(can);
    mesh(new THREE.CylinderGeometry(.12, .14, .22, 16), new THREE.MeshStandardMaterial({ color: food ? '#6a6a70' : '#5a7a6a', metalness: .7, roughness: .4 }), 0, 0, 0, can);
    if (!food) { const sp = mesh(new THREE.CylinderGeometry(.015, .03, .32, 8), MAT.iron, .18, .06, 0, can); sp.rotation.z = -1.1; }
    const lvl = mesh(new THREE.CylinderGeometry(.115, .115, .01, 16), new THREE.MeshBasicMaterial({ color: food ? '#a07a40' : '#4a8ab0' }), 0, -.1, 0, can);
    const spots = [];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.position.set(-.55 + i * .62, .2, .15 + (i % 2) * .15); st.add(g);
      if (food) { mesh(new THREE.CylinderGeometry(.2, .14, .1, 18), MAT.iron, 0, .05, 0, g); const f = mesh(new THREE.CylinderGeometry(.17, .17, .02, 16), new THREE.MeshStandardMaterial({ color: '#7a4a20' }), 0, .02, 0, g); f.visible = false; spots.push({ g, k: 0, ok: false, set: v => { f.visible = v > .1; f.position.y = .02 + v * .06; } }); }
      else { mesh(new THREE.CylinderGeometry(.18, .13, .3, 16), MAT.clay, 0, .15, 0, g); mesh(new THREE.CylinderGeometry(.16, .16, .02, 16), MAT.soil, 0, .29, 0, g);
        const stem = new THREE.Group(); stem.position.y = .3; g.add(stem); const lm = new THREE.MeshStandardMaterial({ color: '#5a4020', roughness: .8 });
        mesh(new THREE.CylinderGeometry(.012, .018, .35, 6), lm, 0, .17, 0, stem); const leaves = []; for (let k = 0; k < 5; k++) { const l = mesh(new THREE.SphereGeometry(.07, 8, 6), lm, Math.cos(k * 1.3) * .08, .2 + k * .04, Math.sin(k * 1.3) * .08, stem); l.scale.set(1.4, .35, .8); leaves.push(l); }
        stem.rotation.z = .9; spots.push({ g, k: 0, ok: false, set: v => { stem.rotation.z = .9 * (1 - v); lm.color.setRGB(.35 - v * .25, .25 + v * .2, .12 - v * .05); stem.scale.setScalar(1 + v * .25); } }); }
    }
    let water = 0; const drops = []; st.dbg = { tank, spots };
    st.frames.push((dt, T) => {
      let pouring = false;
      if (st.down) { const h = st.hit([tank, ...spots.map(s => s.g)]);
        let q = h?.object; while (q && q !== tank && !spots.some(s => s.g === q)) q = q.parent;
        if (q === tank) { water = Math.min(1, water + dt * .7); if (Math.random() < .2) SFX.type(); }
        else if (q && water > 0) { const s = spots.find(s => s.g === q); if (!s.ok) { s.k = Math.min(1, s.k + dt * .9); water = Math.max(0, water - dt * .3); s.set(s.k); pouring = true; if (s.k >= 1) { s.ok = true; SFX.click(); if (spots.every(s => s.ok)) done(); } } }
        else if (q && water <= 0) { /* vacía */ } }
      can.rotation.z = pouring ? -.9 : 0; lvl.position.y = -.1 + water * .2; lvl.visible = water > .02;
      if (pouring && Math.random() < .7) { const d = mesh(new THREE.SphereGeometry(.012, 6, 4), new THREE.MeshBasicMaterial({ color: food ? '#a07a40' : '#9fd0ff' }), 0, 0, 0, st.sc); d.castShadow = false; can.localToWorld(d.position.set(.3, -.05, 0)); drops.push({ d, v: -1.2, t: 0 }); }
      for (let i = drops.length - 1; i >= 0; i--) { const p = drops[i]; p.t += dt; p.v -= 9 * dt; p.d.position.y += p.v * dt; if (p.d.position.y < .3 || p.t > 1) { st.sc.remove(p.d); drops.splice(i, 1); } }
    });
  },
};
