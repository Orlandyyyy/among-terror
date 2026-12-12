// =====================================================================
// Personajes: invitados encapuchados con máscara de porcelana (todo desde cero)
// =====================================================================
import * as THREE from 'three';
import { scene, M, clothBump, maskTex, softDot, tex } from './gfx.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as BufferUtils from 'three/addons/utils/BufferGeometryUtils.js';

const outlineMat = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide });
const ROBE = new THREE.LatheGeometry([[0, .04], [.64, .04], [.66, .1], [.6, .3], [.53, .62], [.47, .92], [.42, 1.12], [.33, 1.27], [.18, 1.34], [0, 1.36]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
const CAPE = new THREE.LatheGeometry([[.66, .98], [.6, 1.04], [.5, 1.2], [.38, 1.33], [.24, 1.4], [.0, 1.42]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
const HOOD = (() => {
  const g = new THREE.SphereGeometry(.5, 36, 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const back = Math.max(0, -z / .5), up = Math.max(0, y / .5);
    y += back * back * up * .55; z -= back * back * up * .32; x *= 1 - up * .12;
    if (y < -.2) { x *= 1.12; z *= 1.08; }
    if (z > 0) z *= .62;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
})();
// ---------------- El frijol encapuchado (mismo diseño que el modelo aprobado de Blender) ----------------
// FS pasa las medidas del modelo de Blender al rig; CHAR_S hace a los personajes más pequeños que el mundo (= mapas más grandes)
const FS = 1.14;
export const CHAR_S = .78;
const FR_BODY = (() => {
  const prof = [[.47, .30], [.50, .40], [.52, .60], [.51, .85], [.47, 1.05], [.40, 1.20], [.28, 1.30], [.12, 1.34], [0, 1.345]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * FS, y * FS)), 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), yb = y / FS, baja = Math.max(0, 1 - (yb - .3) / .8);
    const k = 1 + .035 * baja * Math.sin(a * 9) + .015 * baja * Math.sin(a * 17 + 1); x *= k; z *= k * .9;
    if (yb < .35) y += .025 * FS * Math.sin(a * 9 + .5);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
})();
const FR_HOOD = (() => {
  const R = .42 * FS, cy = -.01 * FS, ax = .235 * FS, ay = .225 * FS, t = .15 * FS;
  const g = new THREE.SphereGeometry(R, 72, 44).toNonIndexed(), p = g.attributes.position, n = p.count;
  const inside = i => p.getZ(i) > 0 && (p.getX(i) / ax) ** 2 + ((p.getY(i) - cy) / ay) ** 2 < 1;
  const keep = [], rim = new Set();
  for (let f = 0; f < n; f += 3) { const ins = [f, f + 1, f + 2].map(inside); if (ins.some(Boolean)) { [f, f + 1, f + 2].forEach((v, j) => { if (!ins[j]) rim.add(v); }); } else keep.push(f); }
  // los vértices del borde se pegan a la elipse de la abertura (borde limpio)
  const snap = new Map();
  for (const v of rim) { const x = p.getX(v), y = p.getY(v), e = Math.sqrt((x / ax) ** 2 + ((y - cy) / ay) ** 2); if (e > 1.35) continue; const nx = x / e, ny = cy + (y - cy) / e; snap.set(v, [nx, ny, Math.sqrt(Math.max(0, R * R - nx * nx - ny * ny))]); }
  const out = new Float32Array(keep.length * 9);
  keep.forEach((f, k) => { for (let j = 0; j < 3; j++) { const v = f + j; let [x, y, z] = snap.get(v) || [p.getX(v), p.getY(v), p.getZ(v)];
    // punta hacia arriba y atrás; abajo cae sobre los hombros
    if (y > t) { const d = y - t; y += d * .7; z -= d * .5; }
    if (y < -.18 * FS) { x *= 1.12; z *= 1.05; }
    out.set([x, y, z], k * 9 + j * 3); } });
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(out, 3)); h.computeVertexNormals();
  // las normales del borde a veces salen raras: suavizado juntando vértices
  return mergeVerts(h);
})();
function mergeVerts(g) { try { const u = g.clone(); u.deleteAttribute('normal'); const m = (BufferUtils.mergeVertices || (x => x))(u, 1e-4); m.computeVertexNormals(); return m; } catch { return g; } }
const FR_MASK = (() => {
  const g = new THREE.SphereGeometry(1, 48, 32, 0, Math.PI, 0, Math.PI); g.scale(.2 * FS, .24 * FS, .12 * FS);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const xb = p.getX(i) / FS, zb = p.getY(i) / FS;
    p.setZ(i, p.getZ(i) + FS * (.025 * Math.exp(-((xb / .03) ** 2 + ((zb + .02) / .06) ** 2)) - .012 * Math.exp(-(((Math.abs(xb) - .07) / .04) ** 2 + ((zb - .03) / .03) ** 2)))); }
  g.computeVertexNormals(); return g;
})();
const FR_SLEEVE = new THREE.LatheGeometry([[.145, -.32], [.14, -.3], [.12, -.22], [.115, -.12], [.11, 0], [.0, .02]].map(([r, y]) => new THREE.Vector2(r * FS, y * FS)), 28);
const fr = {
  void: new THREE.SphereGeometry(.36 * FS, 24, 16), glove: new THREE.SphereGeometry(.065 * FS, 14, 10), thumb: new THREE.SphereGeometry(.03 * FS, 8, 6),
  gcuff: new THREE.TorusGeometry(.07 * FS, .018 * FS, 6, 18), leg: new THREE.CylinderGeometry(.13 * FS, .13 * FS, .32 * FS, 14), boot: new THREE.SphereGeometry(.15 * FS, 16, 10),
  belt: new THREE.TorusGeometry(.52 * FS, .022 * FS, 6, 48), knot: new THREE.CylinderGeometry(.016 * FS, .016 * FS, .22 * FS, 6), under: new THREE.CircleGeometry(.47 * FS, 32).rotateX(Math.PI / 2),
};
const gloveM = new THREE.MeshStandardMaterial({ color: '#0b0909', roughness: .45 });
const ropeM = new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: .9 });
// la máscara del frijol: porcelana sucia, grietas, ojos rasgados y la lágrima de sangre
const frMaskTex = (() => { let t = null; return () => t ||= tex(512, 512, (g, w, h) => {
  const gr = g.createRadialGradient(w * .45, h * .38, 20, w / 2, h / 2, 330); gr.addColorStop(0, '#f4ede2'); gr.addColorStop(.6, '#ddd3c4'); gr.addColorStop(1, '#9d9284'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + Math.random() * 40 | 0},${70 + Math.random() * 30 | 0},50,${Math.random() * .06})`; const r = 2 + Math.random() * 14; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(40,28,22,.7)'; g.lineWidth = 1.6; for (const [x0, y0] of [[.6, .08], [.33, .72], [.72, .6]]) { let x = x0 * w, y = y0 * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 40; y += 14 + Math.random() * 22; g.lineTo(x, y); } g.stroke(); }
  const eye = s => { g.save(); g.translate(w * (.5 + s * .122), h * .433); g.rotate(s * .32); const e = g.createRadialGradient(0, 0, 4, 0, 0, 52); e.addColorStop(0, '#000'); e.addColorStop(.75, '#050203'); e.addColorStop(1, 'rgba(30,15,15,.0)'); g.fillStyle = e; g.beginPath(); g.ellipse(0, 0, 50, 19, 0, 0, 7); g.fill(); g.fillStyle = '#5a0a08'; g.beginPath(); g.arc(-s * 4, 2, 4.5, 0, 7); g.fill(); g.restore(); };
  eye(-1); eye(1);
  // lágrima de sangre debajo del ojo izquierdo (el de la izquierda de quien mira)
  const tx = w * .379; g.lineCap = 'round';
  for (let k = 0; k < 24; k++) { const a = k / 24, b = (k + 1) / 24; g.strokeStyle = '#3a0207'; g.lineWidth = 11 * (1 - a * .55); g.beginPath(); g.moveTo(tx + Math.sin(a * 5) * 4, h * (.46 + a * .29)); g.lineTo(tx + Math.sin(b * 5) * 4, h * (.46 + b * .29)); g.stroke(); }
  g.fillStyle = '#3a0207'; g.beginPath(); g.ellipse(tx + Math.sin(5) * 4, h * .765, 8, 11, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,170,170,.35)'; g.beginPath(); g.ellipse(tx - 2, h * .55, 1.6, 14, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(w * .4, h * .26, 60, 20, -.3, 0, 7); g.fill();
}); })();
const geo = {
  hole: new THREE.SphereGeometry(1, 24, 16), mask: new THREE.SphereGeometry(1, 28, 18, 0, Math.PI, .12, Math.PI - .24),
  eye: new THREE.SphereGeometry(.028, 8, 6), arm: new THREE.CapsuleGeometry(.105, .3, 5, 10), hand: new THREE.SphereGeometry(.075, 12, 8),
  cuff: new THREE.TorusGeometry(.1, .018, 6, 16), boot: new THREE.CapsuleGeometry(.11, .1, 5, 10), hem: new THREE.TorusGeometry(.645, .03, 6, 48),
  capeTrim: new THREE.TorusGeometry(.655, .022, 6, 48), clasp: new THREE.OctahedronGeometry(.07), blob: new THREE.CircleGeometry(.6, 20).rotateX(-Math.PI / 2),
};
const skin = new THREE.MeshStandardMaterial({ color: '#cfc3b4', roughness: .6 });
const bootM = new THREE.MeshStandardMaterial({ color: '#120c0d', roughness: .35 });
const holeM = new THREE.MeshStandardMaterial({ color: '#010001', roughness: 1 });
const claspM = new THREE.MeshStandardMaterial({ color: '#c01020', emissive: '#5a0008', metalness: .3, roughness: .15 });
const blobM = new THREE.MeshBasicMaterial({ map: softDot, color: '#000', transparent: true, opacity: .55, depthWrite: false });
const glowM = new THREE.MeshStandardMaterial({ color: '#ffcf80', emissive: '#ff9b3d', emissiveIntensity: 3.5, roughness: .2 });

function m(g, mat, x, y, z, parent) { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; }

export function lanternMesh(parent) {
  const lamp = new THREE.Group(); parent.add(lamp);
  m(new THREE.CylinderGeometry(.07, .07, .03, 12), M.iron, 0, .1, 0, lamp); m(new THREE.CylinderGeometry(.08, .08, .03, 12), M.iron, 0, -.1, 0, lamp);
  const glass = m(new THREE.CylinderGeometry(.055, .055, .17, 12), glowM, 0, 0, 0, lamp); glass.castShadow = false;
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; m(new THREE.BoxGeometry(.012, .2, .012), M.iron, Math.cos(a) * .065, 0, Math.sin(a) * .065, lamp); }
  const hd = new THREE.Mesh(new THREE.TorusGeometry(.05, .008, 6, 16, Math.PI), M.iron); hd.position.y = .12; lamp.add(hd);
  return lamp;
}
export function knifeMesh(parent) {
  const k = new THREE.Group(); parent.add(k);
  m(new THREE.BoxGeometry(.035, .14, .05), M.darkWood, 0, 0, 0, k);
  const blade = new THREE.Shape(); blade.moveTo(-.025, 0); blade.lineTo(.025, 0); blade.lineTo(.015, .3); blade.lineTo(-.025, .38); blade.closePath();
  m(new THREE.ExtrudeGeometry(blade, { depth: .008, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#e8eef5', metalness: 1, roughness: .12 }), 0, .07, -.004, k);
  m(new THREE.BoxGeometry(.12, .02, .05), M.gold, 0, .07, 0, k);
  return k;
}
export function nameTag(text, color = '#f3e9dc') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.font = '700 46px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(text, 256, 62); g.fillStyle = color; g.fillText(text, 256, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }));
  s.scale.set(1.9, .36, 1); s.renderOrder = 50; return s;
}
const speakTex = tex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 24); g.lineTo(22, 24); g.lineTo(34, 12); g.lineTo(34, 52); g.lineTo(22, 40); g.lineTo(10, 40); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; for (const r of [10, 18]) { g.beginPath(); g.arc(36, 32, r, -.8, .8); g.stroke(); } });

// ---------------- Cosméticos ----------------
const hatM = { black: new THREE.MeshStandardMaterial({ color: '#0c0a0c', roughness: .5 }), pumpkin: new THREE.MeshStandardMaterial({ color: '#d0661a', roughness: .6, emissive: '#3a1400' }), halo: new THREE.MeshBasicMaterial({ color: '#ffe9a0' }), horn: new THREE.MeshStandardMaterial({ color: '#2a0a0a', roughness: .3 }) };
export function addHat(rig, kind, color) {
  if (!kind) return null; const g = new THREE.Group(); g.position.set(0, 2.08, -.08); rig.add(g);
  if (kind === 'copa') { m(new THREE.CylinderGeometry(.24, .24, .4, 18), hatM.black, 0, .18, 0, g); m(new THREE.CylinderGeometry(.42, .42, .03, 20), hatM.black, 0, 0, 0, g); m(new THREE.CylinderGeometry(.245, .245, .07, 18), new THREE.MeshStandardMaterial({ color }), 0, .05, 0, g); }
  if (kind === 'corona') { m(new THREE.CylinderGeometry(.24, .26, .16, 16, 1, true), M.gold, 0, .06, 0, g).material.side = THREE.DoubleSide; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; m(new THREE.ConeGeometry(.05, .16, 6), M.gold, Math.cos(a) * .24, .2, Math.sin(a) * .24, g); m(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#c01020', emissive: '#400' }), Math.cos(a) * .25, .08, Math.sin(a) * .25, g); } }
  if (kind === 'cuernos') for (const s of [-1, 1]) { const h = m(new THREE.ConeGeometry(.07, .42, 10), hatM.horn, s * .22, .1, .1, g); h.rotation.z = -s * .5; h.rotation.x = -.3; }
  if (kind === 'aureola') { const r = new THREE.Mesh(new THREE.TorusGeometry(.26, .025, 8, 32), hatM.halo); r.rotation.x = Math.PI / 2; r.position.y = .25; g.add(r); }
  if (kind === 'calabaza') { const p = m(new THREE.SphereGeometry(.28, 16, 12), hatM.pumpkin, 0, .12, 0, g); p.scale.y = .75; m(new THREE.CylinderGeometry(.03, .04, .12, 6), M.leaf, 0, .32, 0, g); }
  if (kind === 'bruja') { m(new THREE.CylinderGeometry(.48, .48, .03, 24), hatM.black, 0, 0, 0, g); const c = m(new THREE.ConeGeometry(.26, .7, 18), hatM.black, 0, .34, -.04, g); c.rotation.x = -.25; m(new THREE.CylinderGeometry(.265, .265, .06, 18), new THREE.MeshStandardMaterial({ color }), 0, .05, 0, g); }
  return g;
}
export function makePet(kind, parent = scene) {
  if (!kind) return null; const g = new THREE.Group(); parent.add(g);
  if (kind === 'gato') { const b = new THREE.MeshStandardMaterial({ color: '#0c0a0e', roughness: .6 }); m(new THREE.CapsuleGeometry(.12, .25, 4, 8), b, 0, .2, 0, g).rotation.x = Math.PI / 2; m(new THREE.SphereGeometry(.11, 12, 8), b, 0, .32, .2, g); for (const s of [-1, 1]) { m(new THREE.ConeGeometry(.04, .08, 4), b, s * .06, .43, .2, g); m(new THREE.SphereGeometry(.018, 6, 4), new THREE.MeshBasicMaterial({ color: '#d0ff40' }), s * .045, .34, .3, g); } const t = m(new THREE.CylinderGeometry(.015, .02, .35, 6), b, 0, .35, -.25, g); t.rotation.x = -.6; g.userData.fly = 0; }
  if (kind === 'cuervo') { const b = new THREE.MeshStandardMaterial({ color: '#0a0a10', roughness: .4 }); m(new THREE.SphereGeometry(.11, 10, 8), b, 0, 0, 0, g).scale.z = 1.5; m(new THREE.SphereGeometry(.07, 10, 8), b, 0, .06, .14, g); m(new THREE.ConeGeometry(.025, .1, 6), new THREE.MeshStandardMaterial({ color: '#333' }), 0, .05, .24, g).rotation.x = Math.PI / 2; g.userData.wings = [-1, 1].map(s => { const w = m(new THREE.BoxGeometry(.25, .01, .12), b, s * .14, .02, 0, g); return w; }); g.userData.fly = 2.3; }
  if (kind === 'calavera') { const b = new THREE.MeshStandardMaterial({ color: '#e8e0cc', roughness: .5, emissive: '#201a10' }); m(new THREE.SphereGeometry(.13, 14, 10), b, 0, 0, 0, g); m(new THREE.BoxGeometry(.13, .07, .1), b, 0, -.1, .04, g); for (const s of [-1, 1]) m(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2030' }), s * .05, .01, .11, g); g.userData.fly = 2; }
  if (kind === 'fantasma') { const b = new THREE.MeshStandardMaterial({ color: '#e8eeff', emissive: '#506080', transparent: true, opacity: .75 }); m(new THREE.ConeGeometry(.14, .35, 12, 1, true), b, 0, -.1, 0, g).material.side = THREE.DoubleSide; m(new THREE.SphereGeometry(.12, 12, 8), b, 0, .1, 0, g); for (const s of [-1, 1]) m(new THREE.SphereGeometry(.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#000' }), s * .045, .12, .1, g); g.userData.fly = 1.6; }
  g.traverse(o => o.castShadow = false); g.userData.kind = kind; return g;
}
export function updatePet(pet, x, z, ry, dt, t) {
  if (!pet) return; const side = 1.0, bx = x + Math.cos(ry) * -side * .9 - Math.sin(ry) * .5, bz = z - Math.sin(ry) * -side * .9 - Math.cos(ry) * .5;
  const k = 1 - Math.pow(.02, dt); pet.position.x += (bx - pet.position.x) * k; pet.position.z += (bz - pet.position.z) * k;
  const fly = pet.userData.fly || 0; pet.position.y = fly ? fly + Math.sin(t * 2) * .12 : 0;
  pet.rotation.y = Math.atan2(bx - pet.position.x, bz - pet.position.z) || ry;
  if (pet.userData.wings) pet.userData.wings.forEach((w, i) => w.rotation.z = Math.sin(t * 14) * .7 * (i ? 1 : -1));
}
// ---------- menos llamadas de dibujo: cada personaje pasa de ~36 piezas a ~12 ----------
// las piezas que no se mueven entre sí se juntan en una sola malla; el color de cada pieza va en los vértices
const _m4 = new THREE.Matrix4();
function relMatrix(o, to) { const m = new THREE.Matrix4(); for (let q = o; q && q !== to; q = q.parent) { q.updateMatrix(); m.premultiply(q.matrix); } return m; }
function bake(meshes, to, mat) {
  const geos = meshes.map(o => {
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); g.applyMatrix4(relMatrix(o, to));
    const c = o.material.color || new THREE.Color(1, 1, 1), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  });
  meshes.forEach(o => o.parent.remove(o));
  const mesh = new THREE.Mesh(mergeGeometries(geos, false), mat); mesh.castShadow = meshes.some(o => o.castShadow); mesh.receiveShadow = true; to.add(mesh); return mesh;
}
function compactChar(c, cloth, keep) {
  const vc = cloth.clone(); vc.color.set(1, 1, 1); vc.vertexColors = true; vc.sheenColor = cloth.sheenColor.clone().multiplyScalar(.6);
  const trim = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .32 });
  const own = (g, fn) => { const out = []; g.traverse(o => { if (o.isMesh && !keep.has(o) && fn(o)) out.push(o); }); return out; };
  const isOutline = o => o.material === outlineMat, isMask = o => o.material.map;
  const isTrim = o => o.material === M.gold || o.material === claspM || o.material === holeM || o.material.metalness > .2 || o.parent !== c.rig;
  // cuerpo (sin brazos ni piernas)
  const under = (o, g) => { for (let q = o.parent; q; q = q.parent) if (q === g) return true; return false; };
  const body = own(c.rig, o => !c.arms.some(a => under(o, a)) && !c.legs.some(l => under(o, l)) && !isOutline(o) && !isMask(o));
  const tr = body.filter(isTrim), cl = body.filter(o => !tr.includes(o));
  bake(cl, c.rig, vc); if (tr.length) bake(tr, c.rig, trim).castShadow = false;
  const ol = own(c.rig, o => isOutline(o) && o.parent === c.rig); if (ol.length > 1) bake(ol, c.rig, outlineMat).castShadow = false;
  // brazos: manga + mano + puño en una pieza
  c.arms.forEach(a => { const ms = []; a.children.forEach(o => { if (o.isMesh && !keep.has(o)) ms.push(o); }); if (ms.length > 1) bake(ms, a, vc).castShadow = false; });
  // farol: todas las piezas de hierro juntas
  if (c.lamp) { const ir = c.lamp.children.filter(o => o.isMesh && o.material === M.iron); if (ir.length > 1) bake(ir, c.lamp, M.iron).castShadow = false; }
  c.mats.push(vc, trim);
}
export function makeGuest(color, name, maskStyle = 0, { tag = true, lantern = true, parent = scene, hat = '', keepHole = false } = {}) {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const cloth = new THREE.MeshPhysicalMaterial({ color, roughness: .82, sheen: .25, sheenRoughness: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .3), bumpMap: clothBump, bumpScale: 1.1 });
  const dark = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(.35), roughness: .85, bumpMap: clothBump, bumpScale: 1 });
  const mats = [cloth, dark];
  // cuerpo de frijol con pliegues
  m(FR_BODY, cloth, 0, 0, 0, rig);
  const ol = new THREE.Mesh(FR_BODY, outlineMat); ol.scale.set(1.035, 1.012, 1.035); ol.position.y = -.01; rig.add(ol);
  m(fr.under, holeM, 0, .36 * FS, 0, rig);
  // cinturón de cuerda con el nudo colgando
  const belt = m(fr.belt, ropeM, 0, .72 * FS, 0, rig); belt.rotation.x = Math.PI / 2; belt.scale.set(1, .9, 1);
  for (const [dx, dy, rz] of [[.06, .6, .15], [.11, .52, .3]]) { const k = m(fr.knot, ropeM, dx * FS, dy * FS, .47 * FS, rig); k.rotation.set(-.1, 0, rz); }
  // capucha con la abertura ovalada y el vacío negro dentro
  const HY = 1.36 * FS;
  m(FR_HOOD, cloth, 0, HY, 0, rig);
  const hol = new THREE.Mesh(FR_HOOD, outlineMat); hol.position.set(0, HY, 0); hol.scale.setScalar(1.04); rig.add(hol);
  const holeMesh = m(fr.void, holeM, 0, HY, -.04 * FS, rig);
  // máscara de porcelana
  const mt = maskStyle === 0 ? frMaskTex() : maskTex(maskStyle, color);
  const maskM = new THREE.MeshPhysicalMaterial({ map: mt, emissiveMap: mt, emissive: '#ffffff', emissiveIntensity: .04, roughness: .35, clearcoat: .5, clearcoatRoughness: .2, color: '#cfc8bd' }); mats.push(maskM);
  m(FR_MASK, maskM, 0, 1.34 * FS, .26 * FS, rig);
  if (maskStyle === 5) { const beak = m(new THREE.ConeGeometry(.07, .42, 12), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .5 }), 0, 1.47, .6, rig); beak.rotation.x = Math.PI / 2 + .35; }
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff1a2a' });
  const eyes = [-1, 1].map(s => { const e = m(geo.eye, eyeMat, s * .085, 1.585, .425, rig); e.scale.set(1, .7, .5); e.visible = false; return e; });
  // mangas cortas con guantes de manopla
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * .44 * FS, 1.02 * FS, .02 * FS); rig.add(p);
    const sl = m(FR_SLEEVE, cloth, 0, 0, 0, p); sl.material.side = THREE.DoubleSide;
    const gl = m(fr.glove, gloveM, 0, -.36 * FS, 0, p); gl.scale.set(1.05, 1.3, .8);
    m(fr.thumb, gloveM, -s * .055 * FS, -.33 * FS, .035 * FS, p).scale.set(.9, 1.6, .9);
    const cf = m(fr.gcuff, gloveM, 0, -.29 * FS, 0, p); cf.rotation.x = Math.PI / 2;
    p.rotation.z = s * .26; return p;
  });
  // piernas cortas con botas
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .2 * FS, .4 * FS, 0); rig.add(p); m(fr.leg, dark, 0, -.2 * FS, 0, p); m(fr.boot, bootM, 0, -.32 * FS, .04 * FS, p).scale.set(1, .6, 1.35); return p; });
  let lamp = null; if (lantern) { lamp = lanternMesh(arms[1]); lamp.position.set(0, -.56, .04); }
  const knife = knifeMesh(arms[0]); knife.position.set(0, -.45, .06); knife.rotation.x = Math.PI / 2; knife.visible = false;
  const blob = new THREE.Mesh(geo.blob, blobM); blob.position.y = .015; root.add(blob);
  let label = null; if (tag) { label = nameTag(name); label.position.y = 2.5; root.add(label); }
  const speak = new THREE.Sprite(new THREE.SpriteMaterial({ map: speakTex, color: '#7dffa8', depthTest: false, transparent: true, fog: false })); speak.scale.setScalar(.32); speak.position.set(0, 2.85, 0); speak.visible = false; speak.renderOrder = 51; root.add(speak);
  const hatG = addHat(rig, hat, color); if (hatG) hatG.position.set(0, 2.12, -.14);
  rig.traverse(o => { if (o.isMesh) o.castShadow = o.geometry === FR_BODY || o.geometry === FR_HOOD; });
  const ch = { rig, arms, legs, lamp, mats };
  compactChar(ch, cloth, new Set([...eyes, knife, ...knife.children, ...(keepHole ? [holeMesh] : [])])); if (keepHole) ch.hole = holeMesh;
  // en el mundo los personajes son más pequeños: así los mapas se sienten más grandes
  if (parent === scene) { root.scale.setScalar(CHAR_S); if (label) label.scale.multiplyScalar(1 / CHAR_S * .85); speak.scale.multiplyScalar(1 / CHAR_S * .85); }
  parent.add(root);
  return { hole: ch.hole, root, rig, arms, hatG, legs, eyes, knife, lamp, label, speak, blob, mats, color, name, phase: Math.random() * 6, x: 0, z: 0, ry: 0, alive: true, deadT: 0, speed: 0, mv: 0 };
}
export function setGhost(c, on) {
  c.root.traverse(o => { if (o.isMesh && o.material && o.material !== outlineMat) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(mm => { if (!mm.userData.ghostClone && on) { } }); } });
  c.root.traverse(o => { if (o.isMesh) { if (on) { if (!o.userData.orig) { o.userData.orig = o.material; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .32; o.material.depthWrite = false; } o.castShadow = false; } else if (o.userData.orig) { o.material = o.userData.orig; delete o.userData.orig; o.castShadow = true; } } });
  if (c.lamp) c.lamp.visible = !on; c.ghost = on;
}
export function animate(c, dt, t) {
  if (!c.alive && !c.ghost) {
    c.deadT = Math.min(1, c.deadT + dt * 1.6); const k = c.deadT, e = 1 - Math.pow(1 - k, 3);
    c.rig.rotation.x = -Math.PI / 2 * e; c.rig.position.y = .42 * e + Math.sin(k * Math.PI) * .25;
    c.arms[0].rotation.x = -1.2 * e; c.arms[1].rotation.x = -2 * e; c.legs[0].rotation.x = .4 * e;
    if (c.pool) { c.poolT = Math.min(1, (c.poolT || 0) + dt * .3); c.pool.scale.setScalar(.25 + c.poolT); }
    c.root.position.set(c.x, 0, c.z); return;
  }
  if (c.speed > .1) c.phase += dt * (6 + c.speed * 1.4);
  c.mv += ((c.speed > .1 ? 1 : 0) - c.mv) * Math.min(1, dt * 10);
  const s = Math.sin(c.phase), k = c.mv;
  c.legs[0].rotation.x = s * .7 * k; c.legs[1].rotation.x = -s * .7 * k;
  if (!c.attack) { c.arms[0].rotation.x = -s * .55 * k; c.arms[1].rotation.x = s * .35 * k - .15 * k; }
  c.rig.position.y = Math.abs(Math.cos(c.phase)) * .07 * k + (c.ghost ? .25 + Math.sin(t * 2) * .08 : 0);
  c.rig.rotation.z = s * .045 * k; c.rig.rotation.x = .08 * k;
  c.rig.scale.y = 1 + Math.sin(t * 2.2 + c.phase) * .012 * (1 - k);
  if (c.lamp) c.lamp.rotation.x = -c.arms[1].rotation.x * .9 + Math.sin(t * 3) * .05;
  c.root.position.set(c.x, 0, c.z);
  let d = c.ry - c.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.root.rotation.y += d * Math.min(1, dt * 12);
}
export function resetPose(c) { c.alive = true; c.deadT = 0; c.rig.rotation.set(0, 0, 0); c.rig.position.set(0, 0, 0); c.arms.forEach(a => a.rotation.x = 0); c.legs.forEach(l => l.rotation.x = 0); if (c.lamp) c.lamp.visible = true; if (c.pool) { c.pool.parent?.remove(c.pool); c.pool = null; } }
export function disposeGuest(c) { c.root.parent?.remove(c.root); if (c.pool) c.pool.parent?.remove(c.pool); }

// ---------------- Vista en primera persona: manos, farol y cuchillo ----------------
export function makeViewmodel(camera, color) {
  const g = new THREE.Group(); camera.add(g);
  const sleeve = new THREE.MeshPhysicalMaterial({ color, roughness: .8, sheen: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .3), bumpMap: clothBump, bumpScale: 1, fog: false });
  const mk = (side) => {
    const arm = new THREE.Group(); g.add(arm);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .3, 6, 12), sleeve); a.rotation.x = Math.PI / 2 - .5; a.position.set(0, -.06, .12); arm.add(a);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), gloveM); hand.position.set(0, .02, -.06); hand.scale.set(1, .9, 1.2); arm.add(hand);
    arm.position.set(side * .25, -.29, -.5); arm.traverse(o => { o.castShadow = false; if (o.material) o.material.fog = false; });
    return arm;
  };
  const left = mk(-1), right = mk(1); left.visible = false;
  const lamp = lanternMesh(right); lamp.position.set(0, -.07, -.1); lamp.scale.setScalar(.6); lamp.traverse(o => { if (o.material === glowM) { o.material = glowM.clone(); o.material.emissiveIntensity = .3; } });
  const knife = knifeMesh(left); knife.position.set(0, .02, -.08); knife.rotation.set(-Math.PI / 2 + .3, 0, 0); knife.visible = false;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .42, 6), new THREE.MeshStandardMaterial({ color: '#8a7050', roughness: .9, fog: false })); rope.rotation.z = Math.PI / 2; rope.position.set(0, -.25, -.55); rope.visible = false; g.add(rope);
  g.traverse(o => { o.castShadow = false; o.renderOrder = 10; });
  return { g, left, right, lamp, knife, rope, sleeve, setColor(c) { sleeve.color.set(c); sleeve.sheenColor.set(new THREE.Color(c).lerp(new THREE.Color('#fff'), .3)); } };
}
