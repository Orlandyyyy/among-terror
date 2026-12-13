// =====================================================================
// Mapa 2: HOSPITAL PSIQUIÁTRICO ABANDONADO
// =====================================================================
import { THREE, M, rnd, R, mesh, box, rbox, cyl, sph, group, candle, light, addCol, table, chair, rug, plant, anim, scare, blood, wpos, bulb, inter } from './wcore.js';
import { SFX } from './audio.js';
import { tex, portrait } from './gfx.js';
import { MAP, seat } from './map.js';
import { fuseBox } from './world-mansion.js';

const H = () => MAP.WALL_H;
const metal = new THREE.MeshStandardMaterial({ color: '#8a9290', metalness: .7, roughness: .45 });
const rust = new THREE.MeshStandardMaterial({ color: '#5a4a3a', metalness: .5, roughness: .8 });
const sheet = new THREE.MeshPhysicalMaterial({ color: '#d8d4c8', roughness: .9, sheen: .4, sheenColor: new THREE.Color('#fff') });
const dirtySheet = new THREE.MeshStandardMaterial({ map: tex(128, 128, (g, w, h) => { g.fillStyle = '#cfc8b4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(5, 25), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,10,10,.7)'); gr.addColorStop(1, 'rgba(110,10,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }), roughness: .9 });
const leather = new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: .6 });
const greenM = new THREE.MeshStandardMaterial({ color: '#3f6a5f', roughness: .6 });
const fluoM = new THREE.MeshStandardMaterial({ color: '#e8fff0', emissive: '#d8ffe8', emissiveIntensity: 2.2 });

function fluo(x, z, along = true, dim = 1) {
  box(along ? 1.4 : .25, .08, along ? .25 : 1.4, metal, x, H() - .05, z, { cast: false });
  const t = box(along ? 1.2 : .12, .05, along ? .12 : 1.2, fluoM, x, H() - .1, z, { cast: false }); t.userData.dynamic = true; t.userData.fluo = true;
  light(x, H() - .4, z, '#cfe8d8', 11 * dim, 10, .1, { fluo: true });
}
function bed(x, z, ry, straps = true) {
  const g = group(x, z, ry);
  for (const [a, b] of [[-.45, -1], [.45, -1], [-.45, 1], [.45, 1]]) cyl(.025, .025, .55, metal, a, .28, b, 6, { parent: g });
  box(1, .08, 2.1, metal, 0, .55, 0, { parent: g }); rbox(.95, .16, 2, .06, Math.random() < .4 ? dirtySheet : sheet, 0, .66, 0, { parent: g }); rbox(.6, .14, .35, .06, sheet, 0, .8, -.75, { parent: g });
  box(1, .7, .05, metal, 0, .9, -1.05, { parent: g });
  if (straps) for (const zz of [-.3, .3]) box(1.02, .05, .12, leather, 0, .75, zz, { parent: g });
  const c = wpos(g, 0, 0, 0), hw = Math.abs(Math.cos(ry)) * .5 + Math.abs(Math.sin(ry)) * 1.05, hd = Math.abs(Math.sin(ry)) * .5 + Math.abs(Math.cos(ry)) * 1.05; addCol(c.x - hw, c.z - hd, c.x + hw, c.z + hd);
}
function wheelchair(x, z, ry, collide = true) {
  const g = group(x, z, ry);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .025, 6, 20), metal); w.position.set(s * .3, .3, 0); w.rotation.y = Math.PI / 2; g.add(w); }
  box(.5, .05, .45, leather, 0, .5, 0, { parent: g }); box(.5, .5, .05, leather, 0, .8, -.22, { parent: g });
  for (const s of [-1, 1]) cyl(.015, .015, .6, metal, s * .25, .75, -.25, 6, { parent: g });
  if (collide) addCol(x - .4, z - .4, x + .4, z + .4);
  return g;
}
function gurney(x, z, ry, body = false) {
  const g = group(x, z, ry);
  for (const [a, b] of [[-.3, -.9], [.3, -.9], [-.3, .9], [.3, .9]]) { cyl(.02, .02, .75, metal, a, .4, b, 6, { parent: g }); sph(.05, M.black, a, .05, b, { parent: g }); }
  box(.7, .06, 2, metal, 0, .8, 0, { parent: g });
  if (body) { const b = rbox(.55, .28, 1.7, .12, sheet, 0, .96, 0, { parent: g }); sph(.15, sheet, 0, 1.03, -.85, { parent: g }); blood(x, z, .5); }
  const c = wpos(g, 0, 0, 0), hw = Math.abs(Math.cos(ry)) * .4 + Math.abs(Math.sin(ry)) * 1, hd = Math.abs(Math.sin(ry)) * .4 + Math.abs(Math.cos(ry)) * 1; addCol(c.x - hw, c.z - hd, c.x + hw, c.z + hd);
}
function iv(x, z) { cyl(.015, .015, 1.9, metal, x, .95, z, 6); cyl(.25, .25, .03, metal, x, .02, z, 10); const bag = rbox(.16, .26, .06, .03, new THREE.MeshPhysicalMaterial({ color: '#a8c8d0', transmission: .4, roughness: .1, transparent: true, opacity: .8 }), x + .08, 1.75, z); bag.castShadow = false; }
function locker(x, z, ry, n = 3) { const g = group(x, z, ry); for (let i = 0; i < n; i++) { rbox(.55, 1.9, .5, .02, i % 2 ? metal : greenM, (i - (n - 1) / 2) * .57, .95, 0, { parent: g }); for (let k = 0; k < 3; k++) box(.3, .02, .02, M.black, (i - (n - 1) / 2) * .57, 1.6 - k * .05, .26, { parent: g, cast: false }); } const c = wpos(g, 0, 0, 0), w = n * .57 / 2; const hw = Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * .26, hd = Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * .26; addCol(c.x - hw, c.z - hd, c.x + hw, c.z + hd); }
function sign(x, z, ry, text, y = 2.6) { const t = tex(512, 96, g => { g.fillStyle = '#1d3a30'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#cfd8c8'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 84); g.fillStyle = '#e8efe0'; g.font = '700 46px Arial'; g.textAlign = 'center'; g.fillText(text, 256, 64); }); const g = group(x, z, ry); mesh(new THREE.PlaneGeometry(1.3, .25), new THREE.MeshStandardMaterial({ map: t, roughness: .7 }), 0, y, .02, { parent: g, cast: false }); }
function papers(x, z, n = 8, r = 1.2) { const pm = new THREE.MeshStandardMaterial({ color: '#d8d0b8', roughness: .9 }); for (let i = 0; i < n; i++) { const p = box(.22, .004, .3, pm, x + rnd(-r, r), .006, z + rnd(-r, r), { cast: false }); p.rotation.y = rnd(0, 6); } }
function scratches(x, z, ry, y = 1.4) { const t = tex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(60,10,10,.8)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(60 + k * 30, 30); g.bezierCurveTo(70 + k * 30, 100, 50 + k * 30, 160, 70 + k * 32, 230); g.stroke(); } g.fillStyle = 'rgba(80,0,0,.85)'; g.font = '900 34px Georgia'; g.fillText('SÁCAME', 40, 140); }); const g = group(x, z, ry); mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), 0, y, .03, { parent: g, cast: false }); }

export function dressHospital() {
  // ----- pasillo principal -----
  for (let x = 4; x < 72; x += 7) fluo(x, 23, true, x % 3 ? 1 : .5);
  for (const [x, t] of [[7, 'RECEPCIÓN'], [22, 'CELDAS'], [37, 'QUIRÓFANO'], [50, 'FARMACIA'], [64, 'RAYOS X']]) sign(x, 20.16, 0, t);
  for (const [x, t] of [[7, 'MORGUE'], [21, 'DUCHAS'], [36, 'SALA COMÚN'], [51, 'DIRECCIÓN'], [65, 'CALDERAS']]) sign(x, 25.84, Math.PI, t);
  gurney(28, 21, Math.PI / 2, true); wheelchair(46, 24.8, 2.4); wheelchair(57, 21, -1);
  for (const x of [14, 31.5, 44.5]) { const g = group(x, 25.45, Math.PI); rbox(1.8, .1, .5, .03, leather, 0, .48, 0, { parent: g }); for (const s of [-1, 1]) box(.06, .46, .45, metal, s * .8, .23, 0, { parent: g }); addCol(x - .9, 25.2, x + .9, 25.7); }
  // panel del fluorescente (misión)
  { const g = group(12, 25.85, Math.PI); box(.6, .5, .1, metal, 0, 1.5, 0, { parent: g }); box(.04, .3, .03, new THREE.MeshStandardMaterial({ color: '#c33', emissive: '#400' }), -.1, 1.5, .06, { parent: g, cast: false }); }
  papers(34, 22.5, 10, 2); blood(56, 23, .5); scratches(26, 20.18, 0, 1.6);
  // ----- recepción -----
  rbox(6, 1.1, 1, .03, new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: .6 }), 7, .55, 10); box(6.1, .06, 1.1, M.marble, 7, 1.12, 10); addCol(4, 9.5, 10, 10.5);
  const phone = rbox(.3, .12, .2, .03, M.black, 5.5, 1.21, 10); candle(8.5, 1.15, 10, .14);
  locker(.35, 12, Math.PI / 2, 4); // archivadores (misión: expedientes)
  { const g = group(13.85, 16.5, -Math.PI / 2); rbox(1.4, 1.2, .3, .03, new THREE.MeshStandardMaterial({ color: '#3a3020', roughness: .6 }), 0, 1.4, 0, { parent: g }); for (let i = 0; i < 12; i++) box(.06, .06, .05, new THREE.MeshStandardMaterial({ color: i % 3 ? '#ccc' : '#c22', emissive: i % 3 ? '#000' : '#600' }), -.5 + (i % 6) * .2, 1.6 - Math.floor(i / 6) * .3, .17, { parent: g, cast: false }); addCol(13.6, 15.8, 14, 17.2); }
  for (let i = 0; i < 3; i++) chair(10.5 + i * .7, 18.6, Math.PI, leather, metal);
  plant(1, 19, 1.4, true); fluo(7, 13); light(7, 2.6, 15, '#ffd0a0', 5, 6, .3);
  // ----- celdas acolchadas -----
  for (const x of [19.5, 25]) { box(.2, H(), 5, M.wallTop, x, H() / 2, 6.5); addCol(x - .1, 4, x + .1, 9); }
  for (const [x0, x1] of [[14.2, 19.4], [25.1, 29.8]]) { for (let x = x0; x <= x1; x += .45) cyl(.02, .02, 2.6, M.iron, x, 1.3, 9.05, 6); box(x1 - x0, .06, .06, M.iron, (x0 + x1) / 2, 2.6, 9.05, { cast: false }); addCol(x0, 8.95, x1, 9.15); }
  for (const cx of [16.8, 22.2, 27.6]) { rbox(1.6, .4, .7, .05, sheet, cx, .2, 5, {}); }
  // camisa de fuerza sobre la cama
  const jacket = rbox(.5, .14, .7, .05, new THREE.MeshStandardMaterial({ color: '#d0c8a8' }), 22.2, .48, 5); for (const z of [4.8, 5.2]) box(.9, .02, .05, leather, 22.2, .56, z);
  // silla de contención en el centro
  { const g = group(22, 14, Math.PI); rbox(.7, .1, .7, .03, M.darkWood, 0, .55, 0, { parent: g }); rbox(.7, 1.3, .1, .03, M.darkWood, 0, 1.1, -.32, { parent: g }); for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) box(.08, .55, .08, M.darkWood, a, .27, b, { parent: g }); for (const y of [.62, 1.3]) box(.75, .05, .12, leather, 0, y, -.2, { parent: g }); addCol(21.6, 13.6, 22.4, 14.4); }
  scratches(16.5, 4.16, 0); scratches(28, 4.16, 0, 1.2); blood(22, 14.8, .6); fluo(22, 12, true, .6);
  // ----- quirófano -----
  rbox(.8, .9, 2.2, .04, metal, 37, .45, 12); rbox(.75, .1, 2.1, .04, greenM, 37, .95, 12); addCol(36.6, 10.9, 37.4, 13.1); blood(37, 12, .9); blood(36.2, 13.5, .4);
  // lámpara quirúrgica
  cyl(.03, .03, 1.2, metal, 37, H() - .6, 12, 6); const lamp = cyl(.55, .35, .2, metal, 37, H() - 1.25, 12, 20); const lg = cyl(.45, .45, .02, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#eaf6ff', emissiveIntensity: 1.6 }), 37, H() - 1.36, 12, 20); lg.castShadow = false;
  light(37, H() - 1.5, 12, '#eaf6ff', 16, 9, .12, { fluo: true });
  rbox(1, .9, .55, .03, metal, 39.2, .45, 11.2); for (let i = 0; i < 6; i++) box(.02, .01, .22, M.steel, 38.9 + i * .1, .92, 11.2, { cast: false }); addCol(38.7, 10.9, 39.7, 11.5);
  rbox(1.6, 1.6, .6, .04, metal, 37, .8, 4.35); box(1.2, .9, .02, new THREE.MeshPhysicalMaterial({ color: '#99aabb', roughness: .1, transmission: .5, transparent: true, opacity: .6 }), 37, .95, 4.66, { cast: false }); addCol(36.2, 4, 37.8, 4.7); // autoclave
  { const g = group(43.85, 16, -Math.PI / 2); rbox(.9, 1, .2, .03, metal, 0, 1.4, 0, { parent: g }); addCol(43.6, 15.5, 44, 16.5); }
  iv(35, 13); iv(39, 13.5); locker(30.35, 15.5, Math.PI / 2, 3); fluo(33, 8, false, .5);
  // ----- farmacia -----
  for (const x of [46.5, 50, 53.5]) { rbox(3.2, 2.4, .55, .02, M.darkWood, x, 1.2, 8.35); for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) { const b = cyl(.05, .05, .18, new THREE.MeshPhysicalMaterial({ color: `hsl(${rnd(0, 360)},40%,35%)`, roughness: .1, clearcoat: 1 }), x - 1.3 + i * .32, .7 + s * .7, 8.55, 8); b.castShadow = false; } }
  addCol(44.8, 8, 55.2, 8.65);
  rbox(4, 1, 1, .03, new THREE.MeshStandardMaterial({ color: '#4a3a2a' }), 50, .5, 15); addCol(48, 14.5, 52, 15.5); papers(50, 17, 6, 1.5); fluo(50, 14);
  // ----- rayos X -----
  for (let i = 0; i < 3; i++) { const lb = box(1.2, .9, .05, new THREE.MeshStandardMaterial({ map: xray, emissive: '#bfe0ff', emissiveMap: xray, emissiveIntensity: .9 }), 62.6 + i * 1.4, 1.7, 4.2, { cast: false }); }
  rbox(2.2, .7, .9, .04, metal, 64, .35, 11); rbox(2, .1, .8, .03, sheet, 64, .72, 11); cyl(.15, .15, 2.4, metal, 62.8, 1.2, 11, 10); rbox(.8, .4, .8, .05, metal, 64, 2.2, 11); addCol(62.7, 10.5, 65.2, 11.5);
  rbox(1.6, .8, .7, .03, M.darkWood, 69.5, .4, 16.5); addCol(68.7, 16.1, 70.3, 16.9); box(.6, .4, .06, new THREE.MeshStandardMaterial({ color: '#223', emissive: '#0a2a1a' }), 69.5, 1.05, 16.4, { cast: false });
  fluo(64, 13, true, .7); wheelchair(59, 6, .4);
  // ----- morgue -----
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { box(.08, .55, 1.6, metal, .45, .5 + j * .65, 29 + i * 1.9); box(.04, .04, .4, M.steel, .52, .5 + j * .65, 29 + i * 1.9, { cast: false }); }
  box(.8, 2.2, 12, metal, .3, 1.1, 34, { cast: false }); addCol(0, 28, .85, 40);
  for (const z of [31, 37]) { rbox(.9, .9, 2.1, .03, metal, 8, .45, z); const b = rbox(.55, .28, 1.8, .12, sheet, 8, 1.03, z); sph(.15, sheet, 8, 1.1, z - .9); addCol(7.5, z - 1.05, 8.5, z + 1.05); }
  const toe = box(.08, .01, .05, new THREE.MeshStandardMaterial({ color: '#d8c090' }), 8.2, 1.18, 31.95, { cast: false });
  rbox(1.2, .9, .6, .03, metal, 12.9, .45, 40.9); addCol(12.3, 40.5, 13.5, 41.4); blood(8, 34, .7); blood(3, 38, .4);
  fluo(8, 34, false, .6);
  // ----- duchas -----
  for (const z of [29.5, 32.5, 35.5]) { box(3, 2, .08, new THREE.MeshStandardMaterial({ color: '#b8c4c2', roughness: .3 }), 26.5, 1, z); addCol(25, z - .05, 28, z + .05); }
  for (const z of [28, 31, 34, 36.8]) { cyl(.02, .02, .4, M.steel, 27.7, 2.2, z, 6).rotation.z = Math.PI / 2; cyl(.09, .06, .05, M.steel, 27.5, 2.15, z, 10); }
  for (const z of [27.6, 29]) { rbox(.5, .2, .4, .05, M.porcelain, 14.45, .9, z); } // lavabos
  const mir = mesh(new THREE.PlaneGeometry(.8, 1), new THREE.MeshPhysicalMaterial({ color: '#8a9aa0', metalness: 1, roughness: .2 }), 14.17, 1.65, 27.6, { cast: false }); mir.rotation.y = Math.PI / 2;
  addCol(14, 27, 14.75, 29.4);
  rbox(1.8, .6, .9, .2, M.porcelain, 20, .3, 34); addCol(19.1, 33.55, 20.9, 34.45); blood(20, 34, .5, .5);
  fluo(20, 30, true, .6);
  // ----- sala común (reuniones) -----
  const B = MAP.BELL; cyl(MAP.TABLE_R, MAP.TABLE_R, .08, new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: .6 }), B.x, .78, B.z, 40); cyl(.25, .4, .75, metal, B.x, .38, B.z, 12); addCol(B.x - MAP.TABLE_R, B.z - MAP.TABLE_R, B.x + MAP.TABLE_R, B.z + MAP.TABLE_R);
  const bellM = new THREE.MeshStandardMaterial({ color: '#d0d4d8', metalness: .9, roughness: .2, emissive: '#202020' }); sph(.16, bellM, B.x, .92, B.z).scale.y = .55; cyl(.03, .03, .1, M.black, B.x, 1, B.z, 8);
  for (let i = 0; i < 10; i++) { const s = seat(i, 10), a = Math.atan2(s.z - B.z, s.x - B.x); chair(B.x + Math.cos(a) * 4.4, B.z + Math.sin(a) * 4.4, Math.atan2(-Math.cos(a), -Math.sin(a)), new THREE.MeshStandardMaterial({ color: '#4a5a50' }), metal); }
  rbox(2.2, 1.3, .7, .03, M.piano, 33, .65, 41.55); box(2, .05, .25, M.ivory, 33, 1.0, 41.15, { cast: false }); addCol(31.9, 41.15, 34.1, 42);
  { const g = group(43.55, 30, -Math.PI / 2); rbox(1, .7, .6, .03, M.darkWood, 0, .35, 0, { parent: g }); rbox(.9, .7, .6, .08, new THREE.MeshStandardMaterial({ color: '#2a2620' }), 0, 1.05, 0, { parent: g }); const scr = box(.7, .5, .02, new THREE.MeshStandardMaterial({ color: '#111', emissive: '#203028', emissiveIntensity: 1 }), 0, 1.05, .31, { parent: g, cast: false }); addCol(43.1, 29.5, 44, 30.5); }
  for (const [x, z, r] of [[30, 29, .3], [42, 38, -2.4]]) { const g = group(x, z, r); rbox(2, .45, .9, .1, new THREE.MeshStandardMaterial({ color: '#4a3a40' }), 0, .3, 0, { parent: g }); rbox(2, .7, .2, .1, new THREE.MeshStandardMaterial({ color: '#4a3a40' }), 0, .7, -.4, { parent: g }); const c = wpos(g, 0, 0, 0); addCol(c.x - 1, c.z - .6, c.x + 1, c.z + .6); }
  fluo(36, 30, true); fluo(36, 38, true, .6); light(36, 2.4, 34, '#ffe0b0', 10, 10, .05);
  // ----- dirección -----
  table(51, 31, 2.4, 1.2, .8, M.darkWood); chair(51, 32.1, Math.PI, leather); candle(50, .84, 31, .2); papers(51, 31, 5, .8);
  rbox(1, 1.2, .9, .05, new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: .7, roughness: .4 }), 44.75, .6, 30); cyl(.15, .15, .05, M.gold, 45.26, .75, 30, 20).rotation.z = Math.PI / 2; addCol(44.15, 29.5, 45.3, 30.5);
  { const g = group(51, 26.18, 0); mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshStandardMaterial({ map: portrait(15), roughness: .6 }), 0, 2, .04, { parent: g, cast: false }); box(1.25, 1.55, .05, M.gold, 0, 2, .01, { parent: g, cast: false }); scare(51, 28, 'ojos'); }
  locker(57.6, 35.5, -Math.PI / 2, 3); rug(51, 32, 4, 3, new THREE.MeshStandardMaterial({ color: '#3a1a14', roughness: .95 })); light(51, 2.6, 32, '#ffc078', 9, 9, .15);
  // ----- calderas -----
  for (const z of [30, 36.5]) { const b = cyl(1.1, 1.1, 4, rust, 65, 1.3, z, 24); b.rotation.z = Math.PI / 2; for (const x of [63.2, 66.8]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.12, .05, 6, 24), M.iron); r.rotation.y = Math.PI / 2; r.position.set(x, 1.3, z); R.root.add(r); } addCol(62.9, z - 1.1, 67.1, z + 1.1); }
  for (const y of [2.6, 2.9]) { const p = cyl(.08, .08, 14, M.copper, 65, y, 27, 8); p.rotation.z = Math.PI / 2; }
  fuseBox(71.8, MAP.FUSE.z, -Math.PI / 2);
  { const g = group(71.8, 38, -Math.PI / 2); rbox(1.2, 1.3, .25, .03, new THREE.MeshStandardMaterial({ color: '#2a3036', metalness: .6, roughness: .5 }), 0, 1.4, 0, { parent: g }); addCol(71.5, 37.3, 72, 38.7); }
  light(65, 2.4, 33, '#ff8040', 9, 10, .3); bulb(65, 2.3, 33.2, '#ff6020', .25);
  // ----- pabellón -----
  for (let i = 0; i < 4; i++) { bed(17, 40 + i * 2.1 - .5 + .5, Math.PI / 2); bed(25.5, 40 + i * 2.1, -Math.PI / 2); }
  rbox(.6, .9, 1.6, .03, M.darkWood, 14.5, .45, 44); for (let i = 0; i < 4; i++) candle(14.5, .9, 43.4 + i * .4, .12); addCol(14.15, 43.2, 14.85, 44.8);
  fluo(21, 43, true, .5);
  // ----- pabellón infantil -----
  for (let i = 0; i < 4; i++) { const x = 46.5 + i * 3; const g = group(x, 40.6, 0); for (const [a, b] of [[-.4, -.7], [.4, -.7], [-.4, .7], [.4, .7]]) cyl(.03, .03, 1, M.porcelain, a, .5, b, 6, { parent: g }); rbox(.8, .1, 1.4, .03, M.porcelain, 0, .6, 0, { parent: g }); for (let k = 0; k < 7; k++) cyl(.012, .012, .45, M.porcelain, -.38, .85, -.6 + k * .2, 4, { parent: g }); addCol(x - .45, 39.8, x + .45, 41.4); }
  const horse = group(55.5, 44.5, -.6); rbox(.9, .45, .3, .1, new THREE.MeshStandardMaterial({ color: '#d8c8b0' }), 0, .7, 0, { parent: horse }); rbox(.3, .4, .25, .08, new THREE.MeshStandardMaterial({ color: '#d8c8b0' }), .5, 1, 0, { parent: horse }); const rk = new THREE.Mesh(new THREE.TorusGeometry(.6, .03, 6, 20, Math.PI), M.darkWood); rk.rotation.z = Math.PI; rk.position.y = .45; horse.add(rk); horse.userData.dynamic = true; anim(t => horse.rotation.z = Math.sin(t * 1.4) * .12); addCol(55, 44, 56, 45);
  for (const [x, z] of [[48, 44], [53, 42.5], [46, 46.8]]) { const bear = group(x, z, rnd(0, 6)); const fur = new THREE.MeshStandardMaterial({ color: '#6a4a30', roughness: 1 }); sph(.18, fur, 0, .18, 0, { parent: bear }); sph(.13, fur, 0, .42, 0, { parent: bear }); for (const s of [-1, 1]) sph(.05, fur, s * .1, .53, 0, { parent: bear }); }
  rbox(1.2, .8, .6, .03, M.darkWood, 51, .4, 47.55); const mb = rbox(.3, .2, .25, .03, M.gold, 51, .9, 47.5); addCol(50.4, 47.2, 51.6, 48);
  { const t = tex(512, 256, g => { g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, 512, 256); g.lineWidth = 5; for (let i = 0; i < 3; i++) { const x = 90 + i * 160; g.strokeStyle = ['#111', '#a00', '#111'][i]; g.beginPath(); g.arc(x, 90, 30, 0, 7); g.moveTo(x, 120); g.lineTo(x, 190); g.moveTo(x - 40, 150); g.lineTo(x + 40, 150); g.moveTo(x, 190); g.lineTo(x - 30, 240); g.moveTo(x, 190); g.lineTo(x + 30, 240); g.stroke(); } g.fillStyle = '#a00'; g.font = '900 30px Georgia'; g.fillText('NO NOS DEJAN SALIR', 90, 40); }); const g = group(51, 38.18, 0); mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), 0, 1.7, .03, { parent: g, cast: false }); }
  light(51, 2.6, 43, '#ffb8c8', 7, 9, .2); fluo(51, 45, true, .4);
  { const n0 = R.root.children.length; masCosas(); interactivos(); sinSombraPequenos(n0); }
  // puntos de susto
  for (const [x, z] of [[1.5, 23], [70.5, 23], [36, 23], [7, 40], [55, 46], [22, 6], [65, 39]]) scare(x, z, 'figura');
}
const xray = tex(256, 192, g => { g.fillStyle = '#05080c'; g.fillRect(0, 0, 256, 192); g.strokeStyle = 'rgba(200,230,255,.85)'; g.lineWidth = 6; g.beginPath(); g.ellipse(128, 40, 26, 30, 0, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(128, 70); g.lineTo(128, 180); g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(128, 90 + i * 15, 50 - i * 2, 7, 0, 0, Math.PI); g.stroke(); } });

// =====================================================================
// Más objetos por sala
// =====================================================================
const dyn = o => { o.userData.dynamic = true; return o; };
const cardboard = new THREE.MeshStandardMaterial({ color: '#7a6040', roughness: 1 });
function boxes(x, z, n = 3) { for (let i = 0; i < n; i++) { const b = rbox(.5, .35, .4, .02, cardboard, x + rnd(-.3, .3), .18 + (i > 1 ? .35 : 0), z + rnd(-.3, .3)); b.rotation.y = rnd(-.5, .5); } addCol(x - .4, z - .35, x + .4, z + .35); }
function shelfUnit(x, z, ry, w = 1.6) { const g = group(x, z, ry); for (let i = 0; i < 4; i++) box(w, .04, .45, metal, 0, .2 + i * .55, 0, { parent: g }); for (const s of [-1, 1]) box(.04, 2, .45, metal, s * w / 2, 1, 0, { parent: g }); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (Math.random() < .7) rbox(.35, .25, .3, .02, cardboard, -w / 2 + .3 + k * .5, .35 + i * .55, 0, { parent: g }); const c = wpos(g, 0, 0, 0), hw = Math.abs(Math.cos(ry)) * w / 2 + Math.abs(Math.sin(ry)) * .25, hd = Math.abs(Math.sin(ry)) * w / 2 + Math.abs(Math.cos(ry)) * .25; addCol(c.x - hw, c.z - hd, c.x + hw, c.z + hd); }
function tank(x, z) { cyl(.12, .12, 1.1, new THREE.MeshStandardMaterial({ color: '#2a6a4a', metalness: .6, roughness: .4 }), x, .55, z, 12); sph(.12, M.steel, x, 1.12, z); }
function tray(x, y, z) { box(.5, .02, .35, M.steel, x, y, z, { cast: false }); for (let i = 0; i < 5; i++) { const t = box(.015, .01, .22, M.steel, x - .18 + i * .09, y + .015, z, { cast: false }); t.rotation.y = rnd(-.2, .2); } }
function drawing(x, z, ry, seed) { const t = tex(128, 128, g => { g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 128, 128); g.lineWidth = 3; g.strokeStyle = seed % 2 ? '#a00' : '#222'; g.beginPath(); g.arc(64, 40, 16, 0, 7); g.moveTo(64, 56); g.lineTo(64, 96); g.moveTo(40, 70); g.lineTo(88, 70); g.moveTo(64, 96); g.lineTo(44, 120); g.moveTo(64, 96); g.lineTo(84, 120); g.stroke(); if (seed % 3 === 0) { g.fillStyle = '#000'; g.fillRect(20, 20, 20, 90); } }); const g = group(x, z, ry); mesh(new THREE.PlaneGeometry(.45, .45), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), 0, 1.5 + rnd(-.2, .2), .02, { parent: g, cast: false }).rotation.z = rnd(-.2, .2); }
function masCosas() {
  // pasillo: fluorescente roto colgando, silla volcada, carteles, camilla vacía
  { const g = dyn(group(52, 22.2)); g.position.y = H() - .1; const b = box(1.2, .05, .12, fluoM.clone(), .6, 0, 0, { parent: g, cast: false }); b.material.emissiveIntensity = .4; g.rotation.z = -.9; anim(t => { g.rotation.z = -.9 + Math.sin(t * 1.3) * .08; b.material.emissiveIntensity = Math.sin(t * 17) > .7 ? 2 : .2; }); }
  { const c = chair(40, 22.6, 1.2, leather, metal); c.rotation.x = 1.4; c.position.y = .25; }
  iv(66, 24.8); papers(10, 23, 8, 1.6); papers(60, 23.5, 6, 1.4); blood(18, 24.5, .35, 1);
  // recepción: dispensador de agua, cajas, reloj parado
  cyl(.2, .2, 1, new THREE.MeshStandardMaterial({ color: '#c8ccd0' }), 1, .5, 7.2, 12); cyl(.16, .16, .45, new THREE.MeshPhysicalMaterial({ color: '#8ac0d8', transmission: .5, transparent: true, opacity: .6 }), 1, 1.22, 7.2, 12); addCol(.75, 6.95, 1.25, 7.45);
  boxes(12.8, 7.2); { const g = group(7, 6.17, 0); cyl(.32, .32, .05, M.darkWood, 0, 2.4, 0, 20, { parent: g }).rotation.x = Math.PI / 2; mesh(new THREE.CircleGeometry(.28, 20), new THREE.MeshStandardMaterial({ color: '#e8e0c8' }), 0, 2.4, .03, { parent: g, cast: false }); box(.02, .2, .01, M.black, 0, 2.48, .04, { parent: g, cast: false }); }
  // celdas: cubos, inodoro, colchones tirados
  for (const [x, z] of [[15.2, 7.6], [20.5, 7.6], [26.2, 7.6]]) cyl(.16, .13, .3, rust, x, .15, z, 10);
  for (const x of [18.4, 29.2]) { rbox(.4, .45, .5, .1, M.porcelain, x, .22, 4.6); }
  // quirófano: tanques de oxígeno, bandeja de instrumentos, cubo con sangre, monitor
  tank(31, 4.6); tank(31.35, 4.7); tray(35.6, 1, 11.2); cyl(.2, .16, .35, M.steel, 38.5, .18, 14, 12); cyl(.17, .17, .01, new THREE.MeshStandardMaterial({ color: '#3a0004', roughness: .1 }), 38.5, .34, 14, 12);
  // farmacia: cajas por el suelo y pastillas
  boxes(45.5, 18.6); boxes(55, 18.4, 2); for (let i = 0; i < 25; i++) sph(.015, new THREE.MeshStandardMaterial({ color: i % 2 ? '#e8e8e0' : '#c03030' }), 50 + rnd(-1.5, 1.5), .015, 12.5 + rnd(-1, 1));
  // rayos X: delantales de plomo y cajas de placas
  { const g = group(71.6, 9, -Math.PI / 2); box(1.4, .05, .05, metal, 0, 1.9, 0, { parent: g }); for (let i = 0; i < 3; i++) rbox(.4, .8, .05, .05, new THREE.MeshStandardMaterial({ color: ['#2a4a6a', '#6a2a2a', '#3a3a3a'][i] }), -.45 + i * .45, 1.45, .05, { parent: g }); }
  boxes(57.2, 18.5, 2);
  // morgue: carrito de autopsia, balanza, cubos
  tray(11.6, .92, 30.5); rbox(.7, .85, .45, .03, metal, 11.6, .43, 30.5); addCol(11.25, 30.25, 11.95, 30.75);
  { cyl(.02, .02, 1.2, metal, 12.5, 1.6, 36, 6); const pan = cyl(.25, .2, .08, M.steel, 12.5, 1, 36, 14); cyl(.1, .1, .1, M.steel, 12.5, 2.2, 36, 10); }
  cyl(.18, .15, .35, M.steel, 5.5, .18, 40.9, 12); blood(5.5, 40.5, .3);
  // duchas: toallas, cubo, jabón
  for (const z of [28.5, 31.5, 34.5]) { const t = box(.6, .02, .4, new THREE.MeshStandardMaterial({ color: '#b8b0a0', roughness: 1 }), 24 + rnd(-.5, .5), .012, z + rnd(-.3, .3), { cast: false }); t.rotation.y = rnd(0, 3); }
  cyl(.17, .14, .32, rust, 16, .16, 36.8, 10);
  // sala común: estantería, ajedrez, rompecabezas por el suelo
  shelfUnit(28.4, 33.5, Math.PI / 2); for (let i = 0; i < 14; i++) { const p = box(.08, .01, .08, new THREE.MeshStandardMaterial({ color: `hsl(${rnd(0, 360)},40%,45%)` }), 39 + rnd(-1, 1), .006, 27.5 + rnd(-.6, .6), { cast: false }); p.rotation.y = rnd(0, 3); }
  rbox(.8, .7, .8, .03, M.darkWood, 42.4, .35, 41.2); addCol(42, 40.8, 42.8, 41.6);
  // dirección: archivadores, cajas, banderín, máquina de escribir
  shelfUnit(57.6, 30.5, -Math.PI / 2, 1.4); boxes(45.6, 37.2, 2);
  // calderas: montón de carbón, palas, manómetros
  for (let i = 0; i < 30; i++) sph(rnd(.08, .16), new THREE.MeshStandardMaterial({ color: '#141414', roughness: .7 }), 59.5 + rnd(-.6, .6), rnd(.05, .35), 40.6 + rnd(-.6, .6)); addCol(58.8, 39.9, 60.2, 41.3);
  { const sh = box(.05, 1.2, .05, M.darkWood, 61, .7, 41.7); sh.rotation.z = .25; box(.25, .3, .03, M.iron, 61.15, .15, 41.7); }
  for (const z of [28, 33.5]) { const g = cyl(.15, .15, .05, M.steel, 71.9, 1.7, z, 16); g.rotation.z = Math.PI / 2; }
  // pabellón: biombos entre camas
  for (const z of [41, 45]) { const g = group(21.2, z, 0); for (let i = 0; i < 3; i++) { const p = box(.6, 1.6, .02, new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 1, transparent: true, opacity: .85 }), -.6 + i * .6, 1, 0, { parent: g }); p.rotation.y = (i - 1) * .3; } for (const s of [-1, 1]) cyl(.015, .015, 1.8, metal, s * .9, .9, 0, 6, { parent: g }); }
  // infantil: dibujos en la pared, cubos de juguete
  for (let i = 0; i < 6; i++) drawing(45 + i * 2, 38.17, 0, i);
  for (let i = 0; i < 9; i++) { const c = box(.14, .14, .14, new THREE.MeshStandardMaterial({ color: ['#c03030', '#3050c0', '#d0b030'][i % 3] }), 49 + rnd(-.8, .8), .07 + (i > 5 ? .14 : 0), 44 + rnd(-.6, .6)); c.rotation.y = rnd(0, 3); }
}
// =====================================================================
// Cosas para tocar
// =====================================================================
function interactivos() {
  // recepción: el timbre del mostrador… y alguien responde desde lejos
  { const x = 9.2, z = 10; cyl(.08, .1, .04, M.steel, x, 1.17, z, 14); const b = sph(.06, M.steel, x, 1.21, z); b.scale.y = .6;
    inter(x, z + 1.1, 'Tocar el timbre', () => { SFX.note(96); setTimeout(() => SFX.note(96), 260); setTimeout(() => SFX.knock({ x: 22, y: 1.4, z: 6 }), 2200); }); }
  // recepción: el teléfono suena… contestas y solo se oye respirar
  inter(5.5, 11.1, 'Contestar el teléfono', () => { SFX.breath?.(.9, true); setTimeout(() => SFX.breath?.(.9, false), 900); setTimeout(() => SFX.whisper({ x: 5.5, y: 1.2, z: 10 }), 1700); });
  // celdas: sacudir los barrotes (algo golpea desde dentro)
  inter(16.8, 10, 'Sacudir los barrotes', () => { SFX.creak({ x: 16.8, y: 1.3, z: 9 }); setTimeout(() => SFX.slam({ x: 16.8, y: 1.3, z: 6 }), 900); });
  // quirófano: el monitor cardíaco pita… y se queda plano
  { const x = 35.4, z = 10.6; rbox(.5, .9, .4, .03, metal, x, .45, z); const scr = dyn(box(.42, .3, .02, new THREE.MeshStandardMaterial({ color: '#031008', emissive: '#0a5a2a', emissiveIntensity: .6 }), x, 1.1, z + .21, { cast: false })); rbox(.5, .4, .35, .03, M.black, x, 1.1, z); addCol(x - .28, z - .23, x + .28, z + .23);
    let until = 0; anim(t => { const on = performance.now() < until; scr.material.emissiveIntensity = on ? (Math.sin(t * 9) > .8 ? 2.4 : .7) : .3; });
    inter(x, z + 1, 'Encender el monitor', () => { until = performance.now() + 3000; [0, 700, 1400, 2100].forEach(d => setTimeout(() => SFX.note(90), d)); setTimeout(() => SFX.note(90), 2900); }); }
  // morgue: abrir un cajón… y hay unos pies con su etiqueta
  { const z = 34.7, y = 1.15, dr = dyn(group(.9, z)); dr.position.y = y; box(.7, .12, .58, M.steel, 0, 0, 0, { parent: dr }); const feet = sph(.12, sheet, .25, .1, 0, { parent: dr }); feet.scale.set(1.4, .7, 1.6); box(.06, .005, .04, new THREE.MeshStandardMaterial({ color: '#d8c090' }), .38, .16, .08, { parent: dr, cast: false });
    let t0 = 0; anim(() => { const e = t0 ? (performance.now() - t0) / 1000 : 9; const k = e < .6 ? e / .6 : e < 6 ? 1 : Math.max(0, 1 - (e - 6) / .6); dr.position.x = .9 + k * .9; });
    inter(2.4, z, 'Abrir un cajón de la morgue', () => { t0 = performance.now(); SFX.creak({ x: 1, y, z }); }); }
  // duchas: abrir la ducha
  { const x = 27.5, z = 31, drops = []; for (let i = 0; i < 18; i++) { const d = dyn(box(.01, .12, .01, new THREE.MeshBasicMaterial({ color: '#b0d8e8', transparent: true, opacity: .6 }), x + rnd(-.1, .1), 2.1 - rnd(0, 2), z + rnd(-.1, .1), { cast: false })); d.visible = false; drops.push(d); }
    let on = false; anim((t, dt) => { drops.forEach(d => { d.visible = on; if (on) { d.position.y -= (dt || .016) * 5; if (d.position.y < .1) d.position.y = 2.1; } }); });
    inter(26.2, z, 'Abrir la ducha', () => { on = !on; SFX.puff(); }); }
  // sala común: el tocadiscos
  { const x = 42.4, z = 41.2; const disc = dyn(cyl(.18, .18, .01, M.black, x, .72, z, 24)); const arm = box(.02, .01, .18, M.steel, x + .15, .74, z, { cast: false });
    let until = 0; anim((t, dt) => { if (performance.now() < until) disc.rotation.y += (dt || .016) * 4; });
    inter(x, z - 1, 'Poner el tocadiscos', () => { until = performance.now() + 4000; SFX.music({ x, y: 1, z }); }); }
  // dirección: la máquina de escribir escribe sola
  { const x = 51.7, z = 30.8; rbox(.42, .16, .32, .03, M.black, x, .9, z); const paper = dyn(box(.3, .3, .005, new THREE.MeshStandardMaterial({ color: '#eee8d8' }), x, 1.1, z - .1, { cast: false }));
    inter(x, z + 1.1, 'Usar la máquina de escribir', () => { for (let i = 0; i < 12; i++) setTimeout(() => SFX.type(), i * 120); setTimeout(() => { for (let i = 0; i < 18; i++) setTimeout(() => SFX.type(), i * 90); }, 2600); }); }
  // calderas: girar la válvula (sale vapor)
  { const x = 62.5, z = 41.85; const wh = dyn(new THREE.Mesh(new THREE.TorusGeometry(.22, .03, 8, 20), new THREE.MeshStandardMaterial({ color: '#a02020', metalness: .5, roughness: .4 }))); wh.position.set(x, 1.3, z); R.root.add(wh); cyl(.05, .05, .3, M.copper, x, 1.3, z + .05, 8).rotation.x = Math.PI / 2;
    const steam = []; for (let i = 0; i < 10; i++) { const s = dyn(sph(.12, new THREE.MeshBasicMaterial({ color: '#cfd8dc', transparent: true, opacity: .0, depthWrite: false }), x, 1.6, z - .1)); steam.push(s); }
    let t0 = 0; anim(() => { const e = t0 ? (performance.now() - t0) / 1000 : 9; wh.rotation.z = Math.min(e, 1.2) * 4; steam.forEach((s, i) => { const k = (e * 1.5 + i / 10) % 1; const on = e < 3; s.position.set(x + Math.sin(i) * k * .4, 1.6 + k * 1.4, z - .1 - k * .6); s.scale.setScalar(.5 + k * 2); s.material.opacity = on ? (1 - k) * .4 : 0; }); });
    inter(x, z - 1, 'Girar la válvula', () => { t0 = performance.now(); SFX.puff(); setTimeout(() => SFX.puff(), 300); }); }
  // pabellón: mirar debajo de la cama
  { const eyes = [-1, 1].map(s => { const e = dyn(sph(.025, new THREE.MeshBasicMaterial({ color: '#ff1525', fog: false }), 17.4, .18, 42.1 + s * .06)); e.visible = false; return e; });
    let t0 = 0; anim(() => { const e = t0 ? performance.now() - t0 : 9e9; eyes.forEach(o => o.visible = e > 400 && e < 2200); });
    inter(18.6, 42.1, 'Mirar debajo de la cama', () => { t0 = performance.now(); setTimeout(() => SFX.sting(), 400); }); }
  // pabellón infantil: el caballito se mece solo
  { const hz = 44.5; let t0 = 0; const horse = R.root.children.find(o => o.isGroup && Math.abs(o.position.x - 55.5) < .01 && Math.abs(o.position.z - hz) < .01);
    if (horse) { dyn(horse); anim(t => { const e = t0 ? (performance.now() - t0) / 1000 : 99; horse.rotation.z = e < 8 ? Math.sin(e * 4) * .25 * (1 - e / 8) : 0; }); }
    inter(55.5, hz, 'Mecer el caballito', () => { t0 = performance.now(); SFX.creak({ x: 55.5, y: .5, z: hz }); setTimeout(() => SFX.laugh?.({ x: 55.5, y: 1, z: hz }), 1500); }); }
}

// los objetos pequeños no dan sombra (la sombra del farol se dibuja 6 veces: así no hay lag)
function sinSombraPequenos(from) { const kids = R.root.children.slice(from); kids.forEach(k => k.traverse(o => { if (!o.isMesh || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = Math.max(o.scale.x, o.scale.y, o.scale.z); if (o.geometry.boundingSphere.radius * s < .6) o.castShadow = false; })); }
