// =====================================================================
// Sala de cámaras, cámaras de seguridad, armarios/taquillas/baúles y rack del ingeniero
// (se construye en los 3 mapas a partir de SECURITY, CAMS, CLOSETS y RACK de map.js)
// =====================================================================
import * as THREE from 'three';
import { M, softDot, tex, rep } from './gfx.js';
import { R, mesh, box, rbox, cyl, group, wpos, light, addCol, tag } from './wcore.js';
import { MAP } from './map.js';

export const SEC = { screens: [], camObjs: [], closets: [], rackLeds: [], deskLight: null, station: null };
const dyn = o => (o.userData.dynamic = true, o);
const ledMat = c => new THREE.SpriteMaterial({ map: softDot, color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

// ---------- materiales ----------
const plastic = new THREE.MeshStandardMaterial({ color: '#2b2824', roughness: .55 });
const beige = new THREE.MeshStandardMaterial({ color: '#8f8470', roughness: .6 });
const lockerM = new THREE.MeshStandardMaterial({ color: '#4d5a55', metalness: .6, roughness: .45, map: tex(128, 256, (g, w, h) => { g.fillStyle = '#5d6b66'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,50,30,${Math.random() * .35})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, Math.random() * 14, Math.random() * 20, 0, 0, 7); g.fill(); } for (let y = 30; y < 70; y += 7) { g.fillStyle = '#1e2422'; g.fillRect(30, y, 68, 3); } }) });
const wardM = new THREE.MeshStandardMaterial({ color: '#2a170c', roughness: .5, map: tex(128, 256, (g, w, h) => { g.fillStyle = '#3b2213'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${Math.random() * .25})`; g.fillRect(x, 0, 2, h); } g.strokeStyle = '#1a0d06'; g.lineWidth = 5; g.strokeRect(12, 14, w - 24, h * .42); g.strokeRect(12, h * .52, w - 24, h * .42); }) });
const trunkM = new THREE.MeshStandardMaterial({ color: '#5a1a14', roughness: .7, map: tex(256, 128, (g, w, h) => { g.fillStyle = '#6a1e18'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 40) { g.fillStyle = '#c9a04a'; g.fillRect(x, 0, 8, h); } g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 20, 2); }) });
const rackM = new THREE.MeshStandardMaterial({ color: '#15171a', metalness: .6, roughness: .5 });
const gridM = new THREE.MeshStandardMaterial({ color: '#0c0d0f', metalness: .4, roughness: .6, map: tex(64, 256, (g, w, h) => { g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 18) { g.fillStyle = '#25282c'; g.fillRect(4, y, w - 8, 12); g.fillStyle = '#060607'; for (let x = 8; x < w - 8; x += 5) g.fillRect(x, y + 2, 2, 8); } }) });
export const staticTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.draw = () => { const g = c.getContext('2d'), d = g.createImageData(128, 96); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 96; y += 3) g.fillRect(0, y, 128, 1); t.needsUpdate = true; }; t.userData.draw(); return t; })();

// ---------- sala de seguridad ----------
function securityRoom() {
  const S = MAP.SECURITY, D = S.desk, g = group(D.x, D.z, D.ry);
  // escritorio largo de metal
  rbox(2.9, .07, .95, .02, plastic, 0, .78, 0, { parent: g });
  for (const sx of [-1.35, 1.35]) box(.06, .78, .85, M.iron, sx, .39, 0, { parent: g });
  box(2.6, .5, .05, M.iron, 0, .5, -.42, { parent: g });
  addCol(...aabb(D, 3, 1.05));
  // panel de control con botones y palanca
  rbox(1, .12, .32, .02, beige, 0, .86, .22, { parent: g });
  for (let i = 0; i < 8; i++) { const b = cyl(.022, .022, .02, new THREE.MeshStandardMaterial({ color: ['#c02020', '#20a040', '#d0a020', '#2050c0'][i % 4], emissive: ['#601010', '#105020', '#605010', '#102060'][i % 4] }), -.38 + i * .11, .93, .2, 10, { parent: g }); b.castShadow = false; }
  // muro de monitores CRT (2 filas de 3) — las pantallas muestran las cámaras en vivo
  const crt = (x, y, w, h) => {
    rbox(w + .12, h + .1, .55, .04, beige, x, y, -.22, { parent: g }); box(w * .7, h * .6, .35, beige, x, y, -.58, { parent: g });
    const scr = dyn(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: staticTex, toneMapped: false }), x, y, .06, { parent: g, cast: false }));
    SEC.screens.push(scr);
  };
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) crt(-.95 + c * .95, 1.18 + r * .62, .74, .52);
  box(3, .06, .7, plastic, 0, 1.5, -.25, { parent: g });
  // silla giratoria
  const cg = group(S.x, S.z, D.ry);
  cyl(.28, .28, .04, M.iron, 0, .04, 0, 5, { parent: cg }); cyl(.03, .03, .42, M.iron, 0, .25, 0, 8, { parent: cg });
  rbox(.52, .09, .5, .04, M.black, 0, .48, 0, { parent: cg }); rbox(.5, .62, .08, .04, M.black, 0, .84, .25, { parent: cg });
  // cartel y luz fría del muro de monitores
  const sign = tex(512, 96, gg => { gg.fillStyle = '#101418'; gg.fillRect(0, 0, 512, 96); gg.fillStyle = '#c8d8e0'; gg.font = '700 44px Arial'; gg.textAlign = 'center'; gg.fillText(S.name.toUpperCase(), 256, 64); gg.fillStyle = '#c01020'; gg.beginPath(); gg.arc(40, 48, 12, 0, 7); gg.fill(); });
  mesh(new THREE.PlaneGeometry(1.4, .26), new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: .3 }), 0, 2.05, -.4, { parent: g, cast: false });
  const p = wpos(g, 0, 1.4, .9); light(p.x, 1.4, p.z, '#7fa8c8', 7, 5, .15, { always: true });
}
const aabb = (o, w, d) => { const sw = Math.abs(Math.cos(o.ry)) * w / 2 + Math.abs(Math.sin(o.ry)) * d / 2, sd = Math.abs(Math.sin(o.ry)) * w / 2 + Math.abs(Math.cos(o.ry)) * d / 2; return [o.x - sw, o.z - sd, o.x + sw, o.z + sd]; };

// ---------- cámaras de seguridad ----------
function cameras() {
  for (const c of MAP.CAMS) {
    const room = MAP.ROOMS.find(r => r.rects.some(([x0, z0, x1, z1]) => c.x >= x0 && c.x <= x1 && c.z >= z0 && c.z <= z1));
    const y = c.y ?? (c.pole ? 3.3 : (room?.H || MAP.WALL_H) - .35);
    const yaw = Math.atan2(c.look[0] - c.x, c.look[1] - c.z);
    if (c.pole) { cyl(.06, .08, y, M.iron, c.x, y / 2, c.z, 8); addCol(c.x - .12, c.z - .12, c.x + .12, c.z + .12); }
    const g = dyn(group(c.x, c.z, yaw)); g.position.y = y;
    box(.12, .1, .08, M.iron, 0, .02, -.04, { parent: g });
    const body = new THREE.Group(); body.rotation.x = .38; g.add(body);
    rbox(.16, .14, .34, .03, beige, 0, -.06, .12, { parent: body }); cyl(.05, .05, .06, M.black, 0, -.06, .31, 14, { parent: body }).rotation.x = Math.PI / 2;
    box(.2, .02, .38, beige, 0, .02, .12, { parent: body });
    const led = new THREE.Sprite(ledMat('#ff1020')); led.scale.setScalar(.09); led.position.set(.05, -.01, .3); body.add(led); led.visible = false;
    SEC.camObjs.push({ g, led, pos: new THREE.Vector3(c.x, y - .12, c.z), look: new THREE.Vector3(c.look[0], .6, c.look[1]), name: c.name });
  }
}

// ---------- armarios / taquillas / baúles (con puerta que se abre) ----------
function closets() {
  MAP.CLOSETS.forEach((c, i) => {
    const kind = c.kind || MAP.closetKind, g = dyn(group(c.x, c.z, c.ry));
    let door, hinge;
    if (kind === 'baul') {
      rbox(1.15, .62, .62, .04, trunkM, 0, .31, 0, { parent: g }); for (const sx of [-.5, .5]) box(.05, .64, .64, M.gold, sx, .32, 0, { parent: g });
      hinge = new THREE.Group(); hinge.position.set(0, .62, -.31); g.add(hinge);
      door = rbox(1.17, .16, .64, .05, trunkM, 0, .08, .31, { parent: hinge }); box(.12, .1, .03, M.gold, 0, -.02, .64, { parent: hinge });
      addCol(...aabb(c, 1.15, .62));
    } else {
      const H = kind === 'taquilla' ? 2 : 2.15, W = 1.1, D = .62, mat = kind === 'taquilla' ? lockerM : wardM;
      box(W, H, .04, mat, 0, H / 2, -D / 2 + .02, { parent: g }); for (const sx of [-1, 1]) box(.04, H, D, mat, sx * (W / 2 - .02), H / 2, 0, { parent: g });
      box(W, .05, D, mat, 0, H, 0, { parent: g }); box(W, .05, D, mat, 0, .03, 0, { parent: g });
      if (kind !== 'taquilla') { rbox(W + .1, .12, D + .08, .02, M.darkWood, 0, H + .06, 0, { parent: g }); }
      // interior oscuro
      box(W - .1, H - .12, .02, M.black, 0, H / 2, -D / 2 + .05, { parent: g, cast: false });
      hinge = new THREE.Group(); hinge.position.set(-W / 2 + .02, 0, D / 2); g.add(hinge);
      door = box(W - .04, H - .06, .04, mat, (W - .04) / 2, H / 2, 0, { parent: hinge });
      const handle = cyl(.015, .015, .18, kind === 'taquilla' ? M.steel : M.gold, W - .16, H / 2, .05, 8, { parent: hinge }); handle.castShadow = false;
      if (kind === 'taquilla') for (let k = 0; k < 4; k++) box(.4, .015, .01, M.black, (W - .04) / 2, H * .8 + k * .04, .025, { parent: hinge, cast: false });
      addCol(...aabb(c, W, D));
    }
    // moscas (aparecen cuando hay un cuerpo escondido hace rato)
    const flyG = new THREE.BufferGeometry(), fp = new Float32Array(18 * 3); flyG.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const flies = new THREE.Points(flyG, new THREE.PointsMaterial({ color: '#050505', size: .035 })); flies.visible = false; flies.frustumCulled = false; R.root.add(dyn(flies));
    const front = wpos(g, 0, 0, .9);
    SEC.closets.push({ i, kind, g, hinge, open: 0, target: 0, flies, fp, x: c.x, z: c.z, front, body: false, bodyAt: 0 });
  });
}

// ---------- rack del ingeniero ----------
function rack() {
  const r = MAP.RACK, g = group(r.x, r.z, r.ry);
  rbox(.8, 2, .7, .02, rackM, 0, 1, 0, { parent: g }); box(.7, 1.8, .02, gridM, 0, 1, .36, { parent: g, cast: false });
  for (let i = 0; i < 14; i++) { const l = new THREE.Sprite(ledMat(i % 3 ? '#30ff60' : '#ffb020')); l.scale.setScalar(.05); l.position.set(-.28 + (i % 2) * .08, .3 + i * .11, .38); g.add(l); SEC.rackLeds.push(l); }
  // cables que cuelgan
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-.2 + i * .1, 1.9, .36), new THREE.Vector3(-.15 + i * .1, 1.2, .5), new THREE.Vector3(-.1 + i * .08, .1, .45)]), 12, .012, 5), new THREE.MeshStandardMaterial({ color: ['#c02020', '#2060c0', '#e0c020', '#20a040', '#111'][i], roughness: .6 })); g.add(t); }
  const sign = tex(256, 64, gg => { gg.fillStyle = '#d8c020'; gg.fillRect(0, 0, 256, 64); gg.fillStyle = '#111'; gg.font = '900 26px Arial'; gg.textAlign = 'center'; gg.fillText('⚡ SOLO INGENIERO', 128, 42); });
  mesh(new THREE.PlaneGeometry(.7, .17), new THREE.MeshStandardMaterial({ map: sign, roughness: .6 }), 0, 2.15, .36, { parent: g, cast: false });
  addCol(...aabb(r, .8, .7));
  const p = wpos(g, 0, 1.2, .7); light(p.x, 1.2, p.z, '#40ff80', 2.5, 3, .05, { always: true });
}

// ---------- mesa para cambiar las pilas del farol ----------
const benchM = new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: .75, map: tex(256, 128, (g, w, h) => { g.fillStyle = '#4a3422'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${Math.random() * .25})`; g.fillRect(0, y, w, 1); } for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(20,10,5,${Math.random() * .5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 6, 0, 7); g.fill(); } }) });
const battM = new THREE.MeshStandardMaterial({ color: '#c88a1c', metalness: .5, roughness: .35, map: tex(64, 128, (g, w, h) => { g.fillStyle = '#d4a020'; g.fillRect(0, 0, w, h); g.fillStyle = '#151515'; g.fillRect(0, h * .45, w, h * .55); g.fillStyle = '#d4a020'; g.font = '900 26px Arial'; g.textAlign = 'center'; g.fillText('+', w / 2, 34); }) });
export const battMat = battM;
export function battMesh(parent) {
  const g = new THREE.Group(); parent?.add(g);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .2, 16), battM); b.rotation.z = Math.PI / 2; b.position.y = .045; b.castShadow = true; g.add(b);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .02, 10), M.gold); tip.rotation.z = Math.PI / 2; tip.position.set(.11, .045, 0); g.add(tip);
  // brillo suave para encontrarla en la oscuridad
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#ffd060', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); glow.scale.setScalar(.7); glow.position.y = .1; g.add(glow); g.userData.glow = glow;
  return g;
}
function station() {
  const s = MAP.STATION; if (!s) return; const g = group(s.x, s.z, s.ry);
  rbox(1.7, .08, .8, .02, benchM, 0, .86, 0, { parent: g });
  for (const [x, z] of [[-.78, -.32], [.78, -.32], [-.78, .32], [.78, .32]]) box(.07, .86, .07, M.darkWood, x, .43, z, { parent: g });
  box(1.6, .05, .7, M.darkWood, 0, .25, 0, { parent: g });
  // tablero de herramientas en la pared con faroles colgados
  box(1.7, 1.1, .04, benchM, 0, 1.75, -.38, { parent: g });
  for (const x of [-.55, 0, .55]) { const l = new THREE.Group(); l.position.set(x, 1.55, -.3); g.add(l); cyl(.06, .07, .18, M.iron, 0, 0, 0, 10, { parent: l }); cyl(.05, .05, .14, new THREE.MeshStandardMaterial({ color: '#3a3020', roughness: .2, transparent: true, opacity: .6 }), 0, .16, 0, 10, { parent: l }); cyl(.065, .03, .05, M.iron, 0, .26, 0, 10, { parent: l }); }
  // caja de pilas, alicate, destornillador y un farol abierto encima de la mesa
  box(.34, .1, .22, new THREE.MeshStandardMaterial({ color: '#7a1a14', roughness: .6 }), .5, .95, .1, { parent: g });
  for (let i = 0; i < 4; i++) { const b = battMesh(g); b.position.set(.38 + i * .08, .92, .1); b.rotation.y = Math.PI / 2; b.userData.glow.visible = false; }
  cyl(.012, .012, .22, new THREE.MeshStandardMaterial({ color: '#c02020' }), -.25, .91, .2, 8, { parent: g }).rotation.z = Math.PI / 2;
  cyl(.006, .006, .16, M.iron, -.08, .91, .2, 8, { parent: g }).rotation.z = Math.PI / 2;
  cyl(.07, .08, .2, M.iron, -.5, 1, 0, 12, { parent: g }); cyl(.075, .075, .02, M.gold, -.5, .9, .15, 16, { parent: g });
  // lámpara de trabajo
  cyl(.012, .012, .5, M.iron, .7, 1.15, -.25, 8, { parent: g }); const sh = cyl(.02, .1, .12, M.iron, .62, 1.38, -.18, 12, { parent: g }); sh.rotation.z = .6;
  const pl = wpos(g, .55, 1.25, -.05); light(pl.x, 1.25, pl.z, '#ffd9a0', 4, 4.5, .04, { always: true });
  // letrero
  const sign = tex(256, 64, gg => { gg.fillStyle = '#e8d8a0'; gg.fillRect(0, 0, 256, 64); gg.strokeStyle = '#3a2a1c'; gg.lineWidth = 6; gg.strokeRect(3, 3, 250, 58); gg.fillStyle = '#2a1a0c'; gg.font = '900 24px Georgia'; gg.textAlign = 'center'; gg.fillText('PILAS DEL FAROL', 128, 42); });
  mesh(new THREE.PlaneGeometry(.9, .22), new THREE.MeshStandardMaterial({ map: sign, roughness: .7 }), 0, 2.45, -.35, { parent: g, cast: false });
  addCol(...aabb(s, 1.8, .9)); SEC.station = g;
}

export function buildSecurity() {
  SEC.screens.length = 0; SEC.camObjs.length = 0; SEC.closets.length = 0; SEC.rackLeds.length = 0;
  if (!MAP.SECURITY) return;
  securityRoom(); cameras(); closets(); rack(); station();
}
