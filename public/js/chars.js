// =====================================================================
// Personajes: invitados encapuchados con máscara de porcelana (todo desde cero)
// =====================================================================
import * as THREE from 'three';
import { scene, M, clothBump, maskTex, softDot, tex } from './gfx.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
  const cloth = new THREE.MeshPhysicalMaterial({ color, roughness: .78, sheen: .55, sheenRoughness: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .3), bumpMap: clothBump, bumpScale: 1.2 });
  const dark = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(.42), roughness: .8, sheen: .4, sheenColor: new THREE.Color(color), bumpMap: clothBump, bumpScale: 1 });
  const mats = [cloth, dark];
  m(ROBE, cloth, 0, 0, 0, rig);
  const ol = new THREE.Mesh(ROBE, outlineMat); ol.scale.set(1.04, 1.02, 1.04); ol.position.y = -.015; rig.add(ol);
  const hem = new THREE.Mesh(geo.hem, M.gold); hem.rotation.x = Math.PI / 2; hem.position.y = .1; rig.add(hem);
  const cape = m(CAPE, dark, 0, 0, 0, rig); cape.material.side = THREE.DoubleSide;
  const ct = new THREE.Mesh(geo.capeTrim, M.gold); ct.rotation.x = Math.PI / 2; ct.position.y = .99; rig.add(ct);
  m(geo.clasp, claspM, 0, 1.3, .3, rig).scale.set(1, 1.3, .6);
  m(HOOD, cloth, 0, 1.6, -.03, rig);
  const hol = new THREE.Mesh(HOOD, outlineMat); hol.position.set(0, 1.6, -.03); hol.scale.setScalar(1.05); rig.add(hol);
  const holeMesh = m(geo.hole, holeM, 0, 1.55, .16, rig); holeMesh.scale.set(.33, .37, .2);
  const mt = maskTex(maskStyle, color);
  const maskM = new THREE.MeshPhysicalMaterial({ map: mt, emissiveMap: mt, emissive: '#ffffff', emissiveIntensity: .22, roughness: .22, clearcoat: 1, clearcoatRoughness: .1 }); mats.push(maskM);
  m(geo.mask, maskM, 0, 1.53, .24, rig).scale.set(.26, .31, .17);
  if (maskStyle === 5) { const beak = m(new THREE.ConeGeometry(.07, .42, 12), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .5 }), 0, 1.44, .52, rig); beak.rotation.x = Math.PI / 2 + .35; }
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff1a2a' });
  const eyes = [-1, 1].map(s => { const e = m(geo.eye, eyeMat, s * .077, 1.565, .397, rig); e.scale.set(1.3, .7, .5); e.visible = false; return e; });
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * .46, 1.18, .04); rig.add(p);
    m(geo.arm, cloth, s * .04, -.22, 0, p).rotation.z = s * .12;
    m(geo.hand, skin, s * .06, -.5, 0, p);
    const cuff = new THREE.Mesh(geo.cuff, M.gold); cuff.rotation.x = Math.PI / 2; cuff.position.set(s * .055, -.42, 0); p.add(cuff);
    p.rotation.z = s * .08; return p;
  });
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .2, .22, 0); rig.add(p); m(geo.boot, bootM, 0, -.12, .14, p).scale.z = 1.35; return p; });
  let lamp = null; if (lantern) { lamp = lanternMesh(arms[1]); lamp.position.set(.07, -.66, .05); }
  const knife = knifeMesh(arms[0]); knife.position.set(-.06, -.55, .06); knife.rotation.x = Math.PI / 2; knife.visible = false;
  const blob = new THREE.Mesh(geo.blob, blobM); blob.position.y = .015; root.add(blob);
  let label = null; if (tag) { label = nameTag(name); label.position.y = 2.55; root.add(label); }
  const speak = new THREE.Sprite(new THREE.SpriteMaterial({ map: speakTex, color: '#7dffa8', depthTest: false, transparent: true, fog: false })); speak.scale.setScalar(.32); speak.position.set(0, 2.9, 0); speak.visible = false; speak.renderOrder = 51; root.add(speak);
  root.traverse(o => { if (o.material && !mats.includes(o.material) && o.material !== outlineMat) { } });
  const hatG = addHat(rig, hat, color);
  // solo las piezas grandes dan sombra (las pequeñas no se notan y cuestan 6 dibujos más cada una)
  rig.traverse(o => { if (o.isMesh) o.castShadow = o.geometry === ROBE || o.geometry === HOOD || o.geometry === CAPE; });
  const ch = { rig, arms, legs, lamp, mats };
  compactChar(ch, cloth, new Set([...eyes, knife, ...knife.children, ...(keepHole ? [holeMesh] : [])])); if (keepHole) ch.hole = holeMesh;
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
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), skin); hand.position.set(0, .02, -.06); hand.scale.set(1, .9, 1.2); arm.add(hand);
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
