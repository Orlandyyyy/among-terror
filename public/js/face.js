// =====================================================================
// La cara real del asesino (se revela en la cinemática de muerte)
// Todo hecho desde cero: cráneo deformado, cuencas hundidas, pupilas rojas,
// mandíbula que se desencaja y dientes afilados. Piel podrida pintada a mano en canvas.
// =====================================================================
import * as THREE from 'three';
import { softDot } from './gfx.js';

const R = (a, b) => a + Math.random() * (b - a);
let skinTex = null, bumpTex = null;

// piel: textura equirectangular (u = alrededor, v = de arriba a abajo). El frente de la cara está en u = 0,25
function paintSkin() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = W; b.height = H; const gb = b.getContext('2d');
  g.fillStyle = '#8e918a'; g.fillRect(0, 0, W, H); gb.fillStyle = '#808080'; gb.fillRect(0, 0, W, H);
  // manchas: piel enferma (verdosa, morada, amarillenta)
  for (let i = 0; i < 260; i++) {
    const x = R(0, W), y = R(0, H), r = R(8, 70), col = ['rgba(70,90,80,', 'rgba(80,60,85,', 'rgba(120,115,95,', 'rgba(40,35,40,'][i % 4];
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + R(.08, .25) + ')'); gr.addColorStop(1, col + '0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // poros y granulado
  for (let i = 0; i < 26000; i++) { const x = R(0, W), y = R(0, H), d = R(0, .18); g.fillStyle = `rgba(30,20,15,${d})`; g.fillRect(x, y, 1.5, 1.5); gb.fillStyle = `rgba(0,0,0,${d * 1.6})`; gb.fillRect(x, y, 1.5, 1.5); }
  // venas oscuras que se ramifican
  const vein = (x, y, a, len, w, depth) => {
    for (let s = 0; s < len; s++) {
      const nx = x + Math.cos(a) * 4, ny = y + Math.sin(a) * 4;
      g.strokeStyle = `rgba(60,30,70,${.35 * w})`; g.lineWidth = w * 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      gb.strokeStyle = `rgba(255,255,255,${.25 * w})`; gb.lineWidth = w * 2.4; gb.beginPath(); gb.moveTo(x, y); gb.lineTo(nx, ny); gb.stroke();
      x = nx; y = ny; a += R(-.35, .35);
      if (depth < 3 && Math.random() < .06) vein(x, y, a + R(-1, 1), len * .5 | 0, w * .65, depth + 1);
    }
  };
  for (let i = 0; i < 46; i++) vein(R(0, W), R(H * .1, H * .95), R(0, 6.28), R(20, 60) | 0, R(.6, 1.3), 0);
  // grietas (como porcelana rota que dejó ver la piel)
  for (let i = 0; i < 10; i++) { let x = R(W * .1, W * .4), y = R(H * .15, H * .8); g.strokeStyle = 'rgba(20,10,12,.55)'; g.lineWidth = R(.6, 1.2); gb.strokeStyle = '#000'; gb.lineWidth = 3; g.beginPath(); gb.beginPath(); g.moveTo(x, y); gb.moveTo(x, y); for (let k = 0; k < 8; k++) { x += R(-7, 7); y += R(-7, 7); g.lineTo(x, y); gb.lineTo(x, y); } g.stroke(); gb.stroke(); }
  // ojeras negras y moradas alrededor de las cuencas (ojos en u = 0,19 y 0,31; v = 0,43)
  for (const u of [.188, .312]) {
    const x = u * W, y = .43 * H;
    let gr = g.createRadialGradient(x, y, 4, x, y, 95); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.4, 'rgba(20,6,14,.9)'); gr.addColorStop(1, 'rgba(40,15,30,0)'); g.fillStyle = gr; g.fillRect(x - 95, y - 95, 190, 190);
    // lágrimas de sangre
    for (let k = 0; k < 4; k++) { const sx = x + R(-16, 16); let sy = y + 22; g.strokeStyle = k % 2 ? 'rgba(8,2,3,.92)' : `rgba(${R(60, 95) | 0},0,4,.92)`; g.lineCap = 'round'; g.lineWidth = R(3, 7); g.beginPath(); g.moveTo(sx, sy); const L = R(60, 170); for (let s = 0; s < L; s += 6) g.lineTo(sx + Math.sin(s * .05) * 3, sy + s); g.stroke(); g.fillStyle = '#5a0006'; g.beginPath(); g.arc(sx, sy + L, g.lineWidth * .8, 0, 7); g.fill(); }
  }
  // nariz: cavidad oscura de calavera
  { const x = .25 * W, y = .52 * H; const gr = g.createRadialGradient(x, y, 2, x, y, 30); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(30,10,10,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 22, 32, 0, 0, 7); g.fill(); }
  // boca: labios podridos, sangre que chorrea por la barbilla
  { const x = .25 * W, y = .66 * H; const gr = g.createRadialGradient(x, y, 10, x, y, 120); gr.addColorStop(0, 'rgba(70,0,8,.95)'); gr.addColorStop(.5, 'rgba(90,10,15,.55)'); gr.addColorStop(1, 'rgba(90,10,15,0)'); g.fillStyle = gr; g.fillRect(x - 120, y - 120, 240, 240);
    for (let k = 0; k < 9; k++) { const sx = x + R(-80, 80); g.strokeStyle = `rgba(${R(80, 140) | 0},0,6,.85)`; g.lineWidth = R(3, 9); g.beginPath(); g.moveTo(sx, y + R(0, 20)); g.lineTo(sx + R(-6, 6), y + R(60, 160)); g.stroke(); }
    // la boca rasgada hasta las orejas
    for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(40,0,4,.95)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + sd * 70, y); g.quadraticCurveTo(x + sd * 115, y - 10, x + sd * 150, y - 55); g.stroke(); g.strokeStyle = 'rgba(120,10,15,.7)'; g.lineWidth = 2; g.stroke(); }
    // puntos de sutura (como si le hubieran cosido la boca y se la hubiera arrancado)
    for (let k = -6; k <= 6; k++) { const sx = x + k * 13; g.strokeStyle = 'rgba(20,10,8,.9)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(sx - 4, y - 26); g.lineTo(sx + 4, y - 12); g.stroke(); g.beginPath(); g.moveTo(sx - 4, y + 22); g.lineTo(sx + 4, y + 36); g.stroke(); }
  }
  skinTex = new THREE.CanvasTexture(c); skinTex.colorSpace = THREE.SRGBColorSpace; skinTex.anisotropy = 8;
  bumpTex = new THREE.CanvasTexture(b);
}

// deforma la esfera: cuencas, pómulos hundidos, frente, nariz
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
function skullGeo() {
  const geo = new THREE.SphereGeometry(1, 72, 54), p = geo.attributes.position, v = new THREE.Vector3();
  const dents = [
    { c: [.33, .16, .86], s: .19, d: .40 }, { c: [-.33, .16, .86], s: .19, d: .40 },   // cuencas de los ojos
    { c: [0, -.06, .98], s: .09, d: .16 },                                           // nariz
    { c: [.5, -.22, .7], s: .17, d: .19 }, { c: [-.5, -.22, .7], s: .17, d: .19 },     // mejillas chupadas
    { c: [.72, .25, .45], s: .14, d: .06 }, { c: [-.72, .25, .45], s: .14, d: .06 },   // sienes
  ];
  const bumps = [{ c: [.3, .32, .9], s: .1, d: .06 }, { c: [-.3, .32, .9], s: .1, d: .06 }, { c: [0, .5, .85], s: .25, d: .04 }]; // cejas y frente
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let off = 0;
    for (const t of dents) off -= t.d * gauss(n.distanceTo(new THREE.Vector3(...t.c)), t.s);
    for (const t of bumps) off += t.d * gauss(n.distanceTo(new THREE.Vector3(...t.c)), t.s);
    off += (Math.sin(n.x * 23) * Math.sin(n.y * 19) * Math.sin(n.z * 17)) * .012; // piel irregular
    v.addScaledVector(n, off); v.x *= .76; v.z *= .9; v.y *= 1.14; if (v.y < -.3) { v.x *= 1 - (-.3 - v.y) * .45; } // barbilla estrecha
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  // hueco de la boca: se quitan los triángulos del frente de la boca para que se vea la garganta
  const idx = geo.index.array, keep = [], q = geo.attributes.position;
  for (let i = 0; i < idx.length; i += 3) {
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += q.getX(idx[i + k]); cy += q.getY(idx[i + k]); cz += q.getZ(idx[i + k]); }
    cx /= 3; cy /= 3; cz /= 3;
    const inMouth = cz > .3 && ((cx / .36) ** 2 + ((cy + .54) / .07) ** 2) < 1;
    if (!inMouth) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep); return geo;
}

// dientes afilados en arco
function teethRow(n, up, mat) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    if (Math.random() < .14) continue; // dientes que faltan
    const a = (i / (n - 1) - .5) * 2.2, len = R(.06, .24) * (Math.random() < .2 ? .45 : 1), t = new THREE.Mesh(new THREE.ConeGeometry(R(.018, .034), len, 5), mat);
    t.position.set(Math.sin(a) * .36, up ? -len / 2 : len / 2, Math.cos(a) * .36 - .36); t.rotation.z = (up ? Math.PI : 0) + R(-.3, .3); t.rotation.x = up ? -.15 : .15; g.add(t);
  }
  return g;
}

export function makeTrueFace() {
  if (!skinTex) paintSkin();
  const g = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ map: skinTex, bumpMap: bumpTex, bumpScale: 2.6, roughness: .5, clearcoat: .35, clearcoatRoughness: .45, sheen: .3, sheenColor: new THREE.Color('#6a7a70') });
  const geo = skullGeo(), base = geo.attributes.position.array.slice();
  const head = new THREE.Mesh(geo, skin); g.add(head);
  // ojos: hoyos negros con una pupila roja diminuta que brilla
  const hole = new THREE.MeshBasicMaterial({ color: '#000' }), pup = new THREE.MeshBasicMaterial({ color: '#ffd0c0' });
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 16), hole); e.position.set(s * .27, .16, .5); e.scale.set(1, 1.15, .6); g.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), pup); p.position.set(s * .25, .15, .7); g.add(p);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#ff2010', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: .55 })); glow.scale.setScalar(.1); glow.position.copy(p.position); glow.position.z += .015; g.add(glow);
    eyes.push(p, glow);
  }
  // boca: hueco rojo oscuro + dientes; la mandíbula baja estirando la piel
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), new THREE.MeshBasicMaterial({ color: '#070001' })); mouth.position.set(0, -.5, .66); mouth.scale.set(1, .15, 1); g.add(mouth);
  const throat = new THREE.Mesh(new THREE.SphereGeometry(.4, 20, 14), new THREE.MeshBasicMaterial({ color: '#030000' })); throat.position.set(0, -.58, .35); throat.scale.set(1, .9, .6); g.add(throat);
  const toothM = new THREE.MeshPhysicalMaterial({ color: '#a89d7c', roughness: .4, clearcoat: .6 });
  const upper = teethRow(21, true, toothM); upper.position.set(0, -.4, .96); g.add(upper);
  const lower = teethRow(19, false, toothM); lower.position.set(0, -.55, .94); g.add(lower);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(.18, 16, 10), new THREE.MeshStandardMaterial({ color: '#4a0810', roughness: .3 })); tongue.scale.set(1, .3, 1); tongue.position.set(0, -.62, .65); g.add(tongue);
  // abrir la boca: 0 = cerrada, 1 = desencajada
  let lastK = -1;
  // la mandíbula se separa por la línea de la boca
  const setOpen = k => {
    if (Math.abs(k - lastK) < .01) return; lastK = k; const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; const w = (y < -.54 ? 1 : 0) * Math.min(1, Math.max(0, z / .5 + .6)); p.setXYZ(i, x, y - k * .55 * w, z + k * .08 * w); }
    p.needsUpdate = true; geo.computeVertexNormals();
    lower.position.y = -.55 - k * .55; tongue.position.y = -.62 - k * .5; throat.scale.y = .9 + k * 1.2; mouth.scale.y = .15 + k * 1.95; mouth.position.y = -.5 - k * .27;
  };
  setOpen(0);
  // tamaño de la cara dentro de la capucha del personaje
  g.scale.setScalar(.17);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return { g, setOpen, eyes };
}
