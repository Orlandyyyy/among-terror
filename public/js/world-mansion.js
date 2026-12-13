// =====================================================================
// Mapa 1: LA MANSIÓN
// =====================================================================
import { THREE, M, rnd, rep, R, mesh, box, rbox, cyl, sph, group, candle, light, addCol, painting, shelf, table, chair, armchair, rug, sconce, barrel, web, plant, bust, armor, clock, fireplace, anim, scare, blood, inter, bulb } from './wcore.js';
import { SFX } from './audio.js';
import { rugTex, portrait } from './gfx.js';
import { MAP, seat } from './map.js';
export function fuseBox(x, z, ry) { const g = group(x, z, ry); rbox(1, 1.2, .3, .04, new THREE.MeshStandardMaterial({ color: '#5a2a1a', metalness: .5, roughness: .5, emissive: '#200800' }), 0, 1.4, 0, { parent: g }); box(.6, .08, .05, new THREE.MeshStandardMaterial({ color: '#ffcc00', emissive: '#aa7700' }), 0, 1.9, .17, { parent: g, cast: false }); for (let i = 0; i < 4; i++) box(.08, .22, .06, M.steel, -.3 + i * .2, 1.35, .17, { parent: g, cast: false }); }
function salon() {
  const { x: cx, z: cz } = MAP.BELL; const TABLE_R = MAP.TABLE_R, BELL = MAP.BELL;
  rug(cx, cz, 13, 10, new THREE.MeshStandardMaterial({ map: rugTex, roughness: .95 }));
  // mesa redonda de reuniones + campana
  cyl(TABLE_R, TABLE_R, .1, M.darkWood, cx, .86, cz, 48); cyl(TABLE_R + .03, TABLE_R + .03, .04, M.gold, cx, .8, cz, 48);
  cyl(.5, .9, .8, M.darkWood, cx, .4, cz, 24); addCol(cx - TABLE_R, cz - TABLE_R, cx + TABLE_R, cz + TABLE_R);
  const bell = mesh(new THREE.SphereGeometry(.32, 20, 14, 0, 6.3, 0, 1.9), new THREE.MeshStandardMaterial({ color: '#d4a84b', metalness: .95, roughness: .2, emissive: '#3a2000' }), cx, 1.32, cz);
  cyl(.04, .04, .3, M.gold, cx, 1.62, cz, 8); cyl(.45, .5, .06, M.darkWood, cx, .94, cz, 24);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; candle(cx + Math.cos(a) * 1.7, .91, cz + Math.sin(a) * 1.7, .2); }
  for (let i = 0; i < 12; i++) { const s = seat(i, 12); const a = Math.atan2(s.z - cz, s.x - cx); chair(cx + Math.cos(a) * 4.5, cz + Math.sin(a) * 4.5, Math.atan2(-Math.cos(a), -Math.sin(a))); }
  // candelabro colgante
  const ch = group(cx, cz); ch.position.y = 2.9;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, .04, 10, 48), M.gold); ring.rotation.x = Math.PI / 2; ch.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(.7, .035, 10, 40), M.gold); ring2.rotation.x = Math.PI / 2; ring2.position.y = .25; ch.add(ring2);
  cyl(.04, .04, .8, M.gold, 0, .5, 0, 8, { parent: ch, cast: false });
  const crys = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0, transmission: .6, thickness: .2, emissive: '#ffcf8a', emissiveIntensity: .25 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; candle(Math.cos(a) * 1.2, .03, Math.sin(a) * 1.2, .14, ch); const c = new THREE.Mesh(new THREE.OctahedronGeometry(.05), crys); c.scale.y = 2; c.position.set(Math.cos(a + .2) * 1.2, -.14, Math.sin(a + .2) * 1.2); ch.add(c); }
  light(cx, 2.6, cz, '#ffc27a', 40, 16, .08, 'salon');
  // columnas
  for (const [x, z] of [[25.5, 21.5], [42.5, 21.5], [25.5, 34.5], [42.5, 34.5]]) {
    rbox(.9, .22, .9, .04, M.marble, x, .11, z); cyl(.3, .33, MAP.WALL_H - .7, M.marble, x, MAP.WALL_H / 2, z, 28); rbox(.82, .3, .82, .04, M.marble, x, MAP.WALL_H - .15, z); cyl(.36, .3, .12, M.gold, x, MAP.WALL_H - .36, z, 28);
    addCol(x - .4, z - .4, x + .4, z + .4); light(x, 2.2, z, '#ffb067', 5, 6, .2, 'salon');
  }
  // piano de cola (misión)
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.5, 0); sh.lineTo(1.5, .7); sh.bezierCurveTo(1.5, 1.7, .7, 1.4, .55, 2.25); sh.lineTo(0, 2.25); sh.closePath();
  const pb = new THREE.ExtrudeGeometry(sh, { depth: .36, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 20 }); pb.rotateX(Math.PI / 2);
  const pg = group(43.25, 33.4); mesh(pb, M.piano, 0, .94, 0, { parent: pg });
  const lid = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false, curveSegments: 20 }); lid.rotateX(Math.PI / 2); const lm = mesh(lid, M.piano, 0, 1.0, 0, { parent: pg }); lm.rotation.z = -.5;
  for (const [x, z] of [[.15, .15], [1.35, .2], [.4, 2.0]]) cyl(.06, .045, .6, M.piano, x, .3, z, 10, { parent: pg });
  box(1.4, .06, .22, M.ivory, .75, .92, -.08, { parent: pg }); for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) box(.035, .04, .12, M.piano, .1 + i * .065, .96, -.04, { parent: pg, cast: false });
  candle(1.25, .96, .6, .2, pg); addCol(43.1, 33.3, 44.9, 35.8);
  fireplace(22.35, 34, Math.PI / 2);
  for (const [x, z, r] of [[30, 18.2, 0], [38, 18.2, 0], [30, 37.8, Math.PI], [38, 37.8, Math.PI]]) painting(x, z, r, 1.2, 1.5, 2.1, x + z | 0);
  for (const [x, z] of [[23, 19], [45, 19], [23, 37], [45, 37]]) web(x, z, Math.atan2(cx - x, cz - z) + Math.PI);
  armchair(24.2, 31.4, Math.PI / 2 + .3);
}
function biblioteca() {
  shelf(.45, 21, .7, 13.4); shelf(3.3, 14.45, 6.4, .6); shelf(14.6, 14.45, 6.4, .6); shelf(3.3, 27.55, 6.4, .6); shelf(14.6, 27.55, 6.4, .6);
  shelf(6, 18.5, 4, .7, 2.2); shelf(6, 24, 4, .7, 2.2);
  table(11, 21, 3, 1.5, .82, M.darkWood); candle(10, .86, 21, .2); candle(12, .86, 21, .2); candle(11, .86, 20.6, .25);
  for (let i = 0; i < 5; i++) { const b = box(.3, .06, .22, new THREE.MeshStandardMaterial({ color: `hsl(${i * 70},40%,25%)` }), 11.4 + rnd(-.3, .3), .9 + i * .06, 21.4, { cast: false }); b.rotation.y = rnd(-.3, .3); }
  chair(11, 22.2, Math.PI); armchair(14.5, 18, -Math.PI / 4, M.velvetRed); armchair(14.5, 24.5, -Math.PI * .75, M.velvetRed);
  const gl = mesh(new THREE.SphereGeometry(.35, 24, 16), new THREE.MeshStandardMaterial({ color: '#5a6a3a', roughness: .5 }), 16, 1.1, 26.4); cyl(.05, .2, .8, M.darkWood, 16, .4, 26.4, 10); const gr = new THREE.Mesh(new THREE.TorusGeometry(.4, .02, 6, 32), M.gold); gr.position.set(16, 1.1, 26.4); gr.rotation.y = Math.PI / 2; R.root.add(gr); addCol(15.6, 26, 16.4, 26.8);
  rug(10, 21, 6, 5, new THREE.MeshStandardMaterial({ color: '#2a1830', roughness: .95 }));
  light(9, 2.6, 21, '#ffb867', 16, 13, .1, 'biblioteca'); light(11, 1.2, 21, '#ffb060', 6, 5, .25, 'biblioteca');
  web(.5, 14.5, Math.PI / 4); web(17.5, 27.5, -Math.PI * .75);
}
function invernadero() {
  for (const [x, z, w] of [[5, 32, 6], [5, 38.5, 6], [12.5, 40.7, 6]]) { table(x, z, w, 1.1, .8, M.lightWood); for (let i = 0; i < w / 1.1; i++) plant(x - w / 2 + .5 + i * 1.1, z, .9, Math.random() < .35); }
  // fuente
  const fx = 11, fz = 34; cyl(1.3, 1.4, .5, M.marble, fx, .25, fz, 32); cyl(1.15, 1.15, .05, new THREE.MeshPhysicalMaterial({ color: '#0a1a20', roughness: 0, transmission: .2, clearcoat: 1 }), fx, .48, fz, 32); cyl(.15, .2, 1.2, M.marble, fx, .8, fz, 12); cyl(.5, .3, .15, M.marble, fx, 1.45, fz, 20); addCol(fx - 1.4, fz - 1.4, fx + 1.4, fz + 1.4);
  // árbol seco
  const tr = cyl(.18, .3, 3, new THREE.MeshStandardMaterial({ color: '#2a1d12', roughness: 1 }), 15.5, 1.5, 31); for (let i = 0; i < 6; i++) { const b = cyl(.04, .09, 1.3, tr.material, 15.5, 2.3 + i * .15, 31); b.rotation.set(rnd(-1, 1), 0, rnd(-1.2, 1.2)); b.position.x += rnd(-.4, .4); } addCol(15.2, 30.7, 15.8, 31.3);
  plant(1, 29, 1.4); plant(1, 41, 1.6, true); plant(17, 41, 1.3);
  const can = cyl(.14, .16, .3, M.copper, 7.6, .97, 32, 14); cyl(.02, .03, .35, M.copper, 7.85, 1.05, 32, 6).rotation.z = -1;
  light(9, 2.8, 35, '#b8ffcf', 12, 14, .05, 'invernadero');
}
function bodega() {
  for (let x = 1.6; x < 17; x += 1.05) barrel(x, .7);
  for (let x = 2.1; x < 16; x += 2.1) { const b = cyl(.42, .42, 1, M.barrel, x, 1.25, .7, 18); b.rotation.z = Math.PI / 2; }
  addCol(.5, 0, 17.5, 1.3);
  for (let z = 3; z < 12; z += 2) { box(.6, 2.6, 1.9, M.darkWood, .4, 1.3, z); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const b = cyl(.04, .04, .3, M.bottle, .65, .5 + i * .6, z - .7 + j * .45, 8); b.rotation.z = Math.PI / 2; } }
  addCol(0, 2, .75, 12);
  for (const [x, z] of [[13, 11], [14.4, 11.2], [13.6, 9.9]]) { rbox(1.1, .9, 1.1, .04, M.lightWood, x, .45, z); addCol(x - .55, z - .55, x + .55, z + .55); }
  rbox(1, .8, 1, .04, M.lightWood, 13.7, 1.3, 10.7);
  barrel(8, 7, false); barrel(9, 7.4, false); addCol(7.5, 6.5, 9.5, 7.9);
  light(9, 2.8, 6, '#ff9a50', 9, 11, .25, 'bodega'); candle(8.5, 1, 7.2, .25);
  web(.5, .5, Math.PI / 4, 3); web(17.5, .5, -Math.PI / 4, 3); web(.5, 13.5, Math.PI * .75, 3);
}
function galeria() {
  for (let i = 0; i < 5; i++) painting(20 + i * 3, .18, 0, 1.2, 1.6, 2, i + 3);
  for (let i = 0; i < 5; i++) if (i !== 2) painting(20 + i * 3, 13.82, Math.PI, 1.1, 1.4, 2, i + 9);
  painting(26, .18, 0, 1.6, 2, 2, 10);
  bust(22, 5); bust(30, 5); bust(22, 10); bust(30, 10);
  rbox(2.6, .45, .7, .05, M.velvetRed, 26, .45, 7.5); addCol(24.7, 7.15, 27.3, 7.85);
  for (const x of [23, 29]) { cyl(.05, .07, 1, M.gold, x, .5, 3.4, 8); }
  rug(26, 7, 12, 2.4, new THREE.MeshStandardMaterial({ color: '#3a0a12', roughness: .95 }));
  light(26, 2.8, 7, '#ffd29a', 15, 13, .05, 'galeria');
}
function estudio() {
  table(42, 5, 3, 1.5, .82, M.darkWood); chair(42, 6.2, Math.PI); candle(41, .86, 4.7, .2);
  for (let i = 0; i < 6; i++) { const p = box(.25, .005, .34, new THREE.MeshStandardMaterial({ color: '#e8dfc8' }), 42 + rnd(-.8, .8), .87, 5 + rnd(-.4, .4), { cast: false }); p.rotation.y = rnd(-1, 1); }
  shelf(37.5, .45, 5, .6); shelf(46.5, .45, 5, .6);
  // caja fuerte
  rbox(1.1, 1.3, 1, .05, new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: .7, roughness: .4 }), 48.75, .65, 12.8); const d = cyl(.16, .16, .05, M.gold, 48.75, .8, 12.27, 20); d.rotation.x = Math.PI / 2; addCol(48.2, 12.3, 49.3, 13.3);
  clock(35.4, 12.8, Math.PI);
  armchair(37, 8, Math.PI / 2, M.velvetBlue);
  fireplace(45.8, 13.65, Math.PI);
  rug(42, 8, 6, 4, new THREE.MeshStandardMaterial({ color: '#1a2a20', roughness: .95 }));
  light(42, 2.8, 7, '#ffc078', 14, 12, .1, 'estudio');
}
function electrico() {
  for (let i = 0; i < 4; i++) { const x = 52.5 + i * 1.6; rbox(1.2, 1.5, .25, .03, new THREE.MeshStandardMaterial({ color: '#3e4a3a', metalness: .6, roughness: .5 }), x, 1.5, .25); for (let j = 0; j < 6; j++) box(.12, .12, .05, new THREE.MeshStandardMaterial({ color: j % 2 ? '#c33' : '#3c3', emissive: j % 2 ? '#a00' : '#0a0', emissiveIntensity: .8 }), x - .3 + (j % 3) * .3, 1.75 - Math.floor(j / 3) * .35, .4, { cast: false }); }
  addCol(51.7, 0, 58.1, .45);
  const boiler = cyl(1.2, 1.2, 2.8, M.copper, 64.5, 1.4, 4, 28); addCol(63.3, 2.8, 65.7, 5.2);
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.22, .04, 6, 28), M.iron); r.rotation.x = Math.PI / 2; r.position.set(64.5, .4 + i * .55, 4); R.root.add(r); }
  for (const z of [.25, .55]) { const p = cyl(.08, .08, 17.5, M.copper, 59, 3.2 - z, z + .1, 10); p.rotation.z = Math.PI / 2; }
  const p2 = cyl(.1, .1, 3.2, M.copper, 64.5, 3.2, 4, 10);
  rbox(2.2, 1.2, 1.4, .05, new THREE.MeshStandardMaterial({ color: '#3a3020', metalness: .5, roughness: .5 }), 54.5, .6, 11.6); addCol(53.4, 10.9, 55.6, 12.3);
  // panel de cables (misión)
  rbox(.3, 1.3, 1.2, .03, new THREE.MeshStandardMaterial({ color: '#2a3036', metalness: .6, roughness: .5 }), 67.7, 1.4, 10); addCol(67.5, 9.4, 68, 10.6);
  // caja de fusibles (apagón)
  fuseBox(MAP.FUSE.x, .2, 0);
  light(59, 2.9, 7, '#9fd0ff', 12, 14, .15, 'electrico');
}
function cocina() {
  for (const [x0, x1] of [[50.5, 56], [62, 67.5]]) { const w = x1 - x0, x = (x0 + x1) / 2; rbox(w, .9, 1.1, .02, new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: .6 }), x, .45, 14.6); box(w + .05, .06, 1.15, M.marble, x, .93, 14.6); addCol(x0, 14, x1, 15.2); }
  rbox(1.6, .95, 1.1, .03, M.black, 53.5, .48, 14.6); for (const a of [-.4, .4]) for (const b of [-.25, .25]) cyl(.17, .17, .03, M.iron, 53.5 + a, .98, 14.6 + b, 16);
  rbox(1.1, .9, 13, .02, new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: .6 }), 67.4, .45, 21.5); box(1.15, .06, 13, M.marble, 67.4, .93, 21.5); addCol(66.8, 15, 68, 28);
  for (let i = 0; i < 8; i++) { const j = cyl(.08, .08, .22, new THREE.MeshPhysicalMaterial({ color: `hsl(${i * 45},50%,35%)`, roughness: .1, clearcoat: 1 }), 67.5, 1.07, 22.8 + i * .3, 10); }
  table(58.5, 21, 4, 2, .9, M.lightWood); for (let i = 0; i < 4; i++) cyl(.12, .1, .08, M.porcelain, 57.2 + i * .8, .98, 21, 14);
  for (let i = 0; i < 5; i++) { const p = cyl(.18, .14, .2, M.copper, 56.5 + i * .9, 2.6, 21, 14); cyl(.01, .01, .9, M.iron, 56.5 + i * .9, 3.15, 21, 4); }
  box(5, .05, .05, M.iron, 58.5, 3.05, 21, { cast: false });
  rbox(1.2, 2.2, .8, .04, new THREE.MeshStandardMaterial({ color: '#c8c0b0', roughness: .4 }), 51, 1.1, 27.4); addCol(50.4, 27, 51.6, 27.9);
  light(58.5, 2.9, 21, '#ffd59a', 15, 13, .05, 'cocina');
}
function dormitorio() {
  const bx = 62, bz = 36.5;
  rbox(3.4, .45, 4.4, .05, M.darkWood, bx, .25, bz); rbox(3.2, .3, 4.1, .1, new THREE.MeshPhysicalMaterial({ color: '#d9d2c3', roughness: .9, sheen: .5 }), bx, .6, bz);
  rbox(3.25, .12, 2.6, .05, M.velvetBlue, bx, .76, bz + .7); rbox(2.6, .22, .6, .1, M.porcelain, bx, .8, bz - 1.6);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(.07, .07, 2.8, M.darkWood, bx + a * 1.6, 1.4, bz + b * 2.1, 10);
  box(3.4, .1, 4.4, M.darkWood, bx, 2.8, bz, { cast: false }); for (const s of [-1, 1]) { const c = box(.03, 2.1, 4.2, M.velvetRed, bx + s * 1.66, 1.75, bz, { cast: false }); }
  rbox(3.4, 1.7, .15, .05, M.darkWood, bx, 1, bz - 2.2); addCol(bx - 1.75, bz - 2.3, bx + 1.75, bz + 2.25);
  rbox(.8, .7, .8, .04, M.darkWood, 59.5, .35, 34.5); candle(59.5, .7, 34.5, .22); candle(59.7, .7, 34.3, .15); addCol(59.1, 34.1, 59.9, 34.9);
  rbox(.8, .7, .8, .04, M.darkWood, 64.5, .35, 34.5); candle(64.5, .7, 34.5, .2); addCol(64.1, 34.1, 64.9, 34.9);
  rbox(1, 2.6, 3, .04, M.darkWood, 67.4, 1.3, 31); addCol(66.9, 29.5, 68, 32.5);
  // tocador con espejo (misión)
  rbox(2, .8, .7, .04, M.darkWood, 55, .4, 41.6); const mir = mesh(new THREE.PlaneGeometry(1.4, 1.3), new THREE.MeshPhysicalMaterial({ color: '#8a9aa0', metalness: 1, roughness: .15 }), 55, 1.65, 41.8, { cast: false }); mir.rotation.y = Math.PI; box(1.6, 1.5, .05, M.gold, 55, 1.65, 41.84, { cast: false }); addCol(54, 41.2, 56, 42);
  candle(54.3, .8, 41.6, .2); candle(55.7, .8, 41.6, .2);
  const rc = group(56, 31, .5); rbox(.7, .1, .7, .03, M.darkWood, 0, .45, 0, { parent: rc }); rbox(.7, .9, .08, .03, M.darkWood, 0, .9, -.32, { parent: rc }); addCol(55.6, 30.6, 56.4, 31.4);
  rug(60, 36, 6, 5, new THREE.MeshStandardMaterial({ color: '#2b0a12', roughness: .95 }));
  light(60, 2.8, 35, '#a8b4ff', 10, 13, .1, 'dormitorio');
}
function capilla() {
  for (const z of [46, 48.4, 50.8, 53.2]) for (const x of [14, 22]) { const g = group(x, z); rbox(4.4, .1, .5, .02, M.darkWood, 0, .48, 0, { parent: g }); rbox(4.4, .6, .08, .02, M.darkWood, 0, .8, .28, { parent: g }); for (const s of [-1, 1]) box(.08, .9, .6, M.darkWood, s * 2.15, .45, .05, { parent: g }); addCol(x - 2.2, z - .3, x + 2.2, z + .35); }
  rbox(5, 1.2, 1.4, .03, new THREE.MeshStandardMaterial({ color: '#e9e3d4', roughness: .6 }), 18, .6, 57); box(5.05, .04, .7, M.velvetRed, 18, 1.22, 57); addCol(15.5, 56.3, 20.5, 58);
  for (let i = -2; i <= 2; i++) candle(18 + i * .9, 1.22, 56.8, .3 + Math.abs(i) * .05);
  box(.12, 1.4, .12, M.gold, 18, 2.1, 57.3); box(.7, .12, .12, M.gold, 18, 2.45, 57.3);
  // órgano (misión)
  rbox(1.3, 1.2, 3, .03, M.darkWood, 10.75, .6, 56); for (let i = 0; i < 9; i++) cyl(.08, .08, 1.6 + Math.sin(i * .9) * .5 + i * .08, M.gold, 10.5, 1.2 + .9, 54.6 + i * .35, 10); box(.4, .05, 2.4, M.ivory, 11.4, 1.05, 56, { cast: false }); addCol(10, 54.5, 11.45, 57.5);
  rug(18, 50, 1.6, 12, new THREE.MeshStandardMaterial({ color: '#5a0c14', roughness: .95 }));
  light(18, 2.9, 52, '#ff9a4a', 10, 13, .2, 'capilla'); light(18, 1.6, 56.6, '#ff9040', 7, 6, .3, 'capilla');
  web(10.5, 42.5, Math.PI / 4); web(25.5, 57.5, -Math.PI * .75);
}
function vestibulo() {
  rug(34, 50, 10, 8, new THREE.MeshStandardMaterial({ map: rugTex, roughness: .95 }));
  cyl(.9, .9, .06, M.darkWood, 34, .82, 50, 32); cyl(.12, .3, .8, M.darkWood, 34, .4, 50, 12); addCol(33.1, 49.1, 34.9, 50.9);
  const vase = cyl(.12, .2, .5, M.porcelain, 34, 1.1, 50, 16); for (let i = 0; i < 5; i++) { const s = mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#4a0a10' }), 34 + rnd(-.15, .15), 1.45 + rnd(0, .2), 50 + rnd(-.15, .15)); }
  armor(30.5, 56.8, Math.PI); armor(37.5, 56.8, Math.PI); clock(40.9, 43.4, -Math.PI / 2);
  // gran puerta principal (cerrada)
  for (const s of [-1, 1]) { rbox(1.9, 3, .15, .02, M.darkWood, 34 + s * .97, 1.5, 57.8); cyl(.05, .05, .1, M.gold, 34 + s * .25, 1.3, 57.7, 10).rotation.x = Math.PI / 2; }
  box(4.4, .4, .3, M.gold, 34, 3.15, 57.85, { cast: false });
  const rack = cyl(.04, .05, 2, M.darkWood, 27.2, 1, 56.8, 8); for (let i = 0; i < 3; i++) { const h = mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshStandardMaterial({ color: ['#2a2a40', '#402020', '#203020'][i] }), 27.2 + rnd(-.2, .2), 1.6 - i * .15, 56.8 + rnd(-.2, .2)); h.scale.y = 1.6; } addCol(26.9, 56.5, 27.5, 57.1);
  light(34, 2.9, 50, '#ffcf8a', 16, 14, .06, 'vestibulo');
  for (const [x, z, r] of [[26.2, 45, Math.PI / 2], [41.8, 54, -Math.PI / 2]]) painting(x, z, r, 1.1, 1.4, 2, x | 0);
}
function comedor() {
  const tx = 50, tz = 50;
  rbox(8, .1, 2.2, .02, M.darkWood, tx, .86, tz); box(7.8, .01, 1, M.velvetRed, tx, .92, tz, { cast: false });
  for (const sx of [-3.7, 3.7]) for (const sz of [-.9, .9]) box(.1, .86, .1, M.darkWood, tx + sx, .43, tz + sz);
  addCol(tx - 4, tz - 1.1, tx + 4, tz + 1.1);
  for (let i = -3; i <= 3; i += 1.5) { chair(tx + i, tz - 1.55, 0); chair(tx + i, tz + 1.55, Math.PI); cyl(.16, .14, .02, M.porcelain, tx + i, .92, tz - .6, 16); }
  for (const dx of [-2.5, 0, 2.5]) { cyl(.06, .1, .3, M.gold, tx + dx, 1.05, tz, 10); for (const o of [-.2, 0, .2]) candle(tx + dx + o, 1.2, tz, .18); }
  rbox(.8, 2.2, 4, .04, M.darkWood, 57.4, 1.1, 50); for (let i = 0; i < 6; i++) cyl(.16, .16, .02, M.porcelain, 57.05, 1.6, 48.5 + i * .55, 16).rotation.z = Math.PI / 2; addCol(56.9, 48, 58, 52);
  for (const [x, z, r] of [[46, 42.2, 0], [54, 42.2, 0]]) painting(x, z, r, 1.2, 1.5, 2.1, x | 0);
  light(tx, 2.9, tz, '#ffb46b', 14, 13, .1, 'comedor');
}
function pasillo() {
  rug(34, 16, 30, 1.4, new THREE.MeshStandardMaterial({ color: '#3a0910', roughness: .95 })); rug(34, 40, 30, 1.4, new THREE.MeshStandardMaterial({ color: '#3a0910', roughness: .95 }));
  rug(20, 28, 1.4, 18, new THREE.MeshStandardMaterial({ color: '#3a0910', roughness: .95 })); rug(48, 28, 1.4, 18, new THREE.MeshStandardMaterial({ color: '#3a0910', roughness: .95 }));
  for (const x of [21, 30, 38, 47]) sconce(x, 14.15, 0); for (const x of [25, 30, 38, 43]) sconce(x, 41.85, Math.PI);
  for (const z of [19, 27, 37]) { sconce(18.15, z, Math.PI / 2); sconce(49.85, z, -Math.PI / 2); }
  armor(20.8, 15.2); armor(47.2, 40.8, Math.PI); armor(47.2, 15.2);
  for (const [x, z, r] of [[34, 14.18, 0], [26, 41.82, Math.PI], [42, 41.82, Math.PI]]) painting(x, z, r, 1, 1.3, 1.95, x + z | 0);
  // aplique roto (misión)
  const g = group(18.2, 28, Math.PI / 2); box(.5, .7, .12, M.iron, 0, 1.4, .06, { parent: g }); for (let i = 0; i < 3; i++) box(.04, .3, .03, new THREE.MeshStandardMaterial({ color: ['#c33', '#33c', '#cc3'][i], emissive: ['#300', '#003', '#330'][i] }), -.12 + i * .12, 1.05, .14, { parent: g, cast: false });
  rbox(.9, .8, .45, .04, M.darkWood, 28, .4, 41.5); addCol(27.55, 41.2, 28.45, 42); candle(28, .8, 41.5);
  web(18.5, 14.5, Math.PI / 4); web(49.5, 41.5, -Math.PI * .75);
}

export function dressMansion() {
  salon(); biblioteca(); invernadero(); bodega(); galeria(); estudio(); electrico(); cocina(); dormitorio(); capilla(); vestibulo(); comedor(); pasillo();
  { const n0 = R.root.children.length; masCosas(); interactivos(); sinSombraPequenos(n0); }
  // sustos: figuras al fondo de los pasillos
  for (const [x, z] of [[20, 16], [48, 16], [20, 40], [48, 40], [9, 7], [59, 35], [18, 50]]) scareSpot(x, z);
  blood(9.5, 5, .8); blood(60, 37, .6, 1); blood(21, 30, .5);
}
const scareSpot = (x, z) => scare(x, z, 'figura');

// =====================================================================
// Más objetos en cada sala (que no se vean vacías)
// =====================================================================
const dyn = o => { o.userData.dynamic = true; return o; };
function crate(x, z, s = 1, ry = 0) { const g = group(x, z, ry); rbox(.9 * s, .8 * s, .9 * s, .03, M.lightWood, 0, .4 * s, 0, { parent: g }); for (const y of [.15, .65]) box(.92 * s, .06 * s, .92 * s, M.darkWood, 0, y * s, 0, { parent: g, cast: false }); addCol(x - .45 * s, z - .45 * s, x + .45 * s, z + .45 * s); return g; }
function sack(x, z) { const s = sph(.32, new THREE.MeshStandardMaterial({ color: '#8a7550', roughness: 1 }), x, .25, z); s.scale.set(1, .75, .85); }
function vase(x, y, z, h = .5, mat = M.porcelain) { cyl(.1 * h * 2, .16 * h * 2, h, mat, x, y + h / 2, z, 16); cyl(.08 * h * 2, .1 * h * 2, .08, mat, x, y + h + .04, z, 16); }
function sideTable(x, z, ry = 0) { const g = group(x, z, ry); rbox(.7, .06, .5, .02, M.darkWood, 0, .78, 0, { parent: g }); for (const [a, b] of [[-.3, -.2], [.3, -.2], [-.3, .2], [.3, .2]]) box(.04, .78, .04, M.darkWood, a, .39, b, { parent: g }); addCol(x - .38, z - .3, x + .38, z + .3); return g; }
function bookStack(x, y, z, n = 5) { for (let i = 0; i < n; i++) { const b = box(.36, .07, .26, new THREE.MeshStandardMaterial({ color: `hsl(${rnd(0, 360)},35%,${rnd(14, 26)}%)`, roughness: .8 }), x + rnd(-.03, .03), y + .035 + i * .07, z + rnd(-.03, .03), { cast: false }); b.rotation.y = rnd(-.4, .4); } }
function hangLamp(x, z, color = '#ffb060', y = 2.7) { cyl(.01, .01, R.H - y, M.iron, x, (R.H + y) / 2, z, 4, { cast: false }); cyl(.05, .22, .18, M.iron, x, y, z, 12); bulb(x, y - .08, z, color, .3); }
function candleStand(x, z, h = 1.3) { cyl(.04, .05, h, M.iron, x, h / 2, z, 8); cyl(.2, .22, .04, M.iron, x, .02, z, 12); cyl(.1, .06, .05, M.iron, x, h, z, 10); candle(x, h + .02, z, .25); }
function dollM() { return { body: new THREE.MeshStandardMaterial({ color: '#e8e0d0', roughness: .5 }), dress: new THREE.MeshStandardMaterial({ color: '#5a1020', roughness: .8 }) }; }
function doll(x, y, z, ry = 0) { const m = dollM(), g = group(x, z, ry); g.position.y = y; const d = cyl(.07, .14, .26, m.dress, 0, .13, 0, 12, { parent: g }); const h = sph(.08, m.body, 0, .33, 0, { parent: g }); box(.02, .02, .01, M.black, -.03, .34, .075, { parent: g, cast: false }); box(.02, .02, .01, M.black, .03, .34, .075, { parent: g, cast: false }); return g; }

function masCosas() {
  // BODEGA: cajas apiladas, sacos, mesa con botellas, lámpara colgante
  crate(16.4, 2.2); crate(16.4, 3.3, .8, .3); rbox(.7, .6, .7, .03, M.lightWood, 16.4, 1.1, 2.2);
  sack(15, 2); sack(14.4, 2.6); sack(5.2, 12.8);
  table(5, 9.5, 2, 1, .8, M.darkWood); for (let i = 0; i < 5; i++) cyl(.04, .045, .32, M.bottle, 4.4 + i * .3, .98, 9.5 + rnd(-.2, .2), 8); candle(5.8, .84, 9.2, .15);
  hangLamp(5, 5); hangLamp(13, 6); light(5, 2.5, 5, '#ff9a50', 6, 8, .2, 'bodega');
  web(9, 13.5, Math.PI, 3);
  // GALERÍA: cordones de terciopelo, armaduras, jarrones en pedestal
  for (const x of [20.5, 31.5]) for (const z of [3, 12]) { cyl(.04, .05, .95, M.gold, x, .48, z, 8); sph(.06, M.gold, x, .98, z); }
  for (const z of [3, 12]) { const r = cyl(.025, .025, 11, M.velvetRed, 26, .85, z, 6); r.rotation.z = Math.PI / 2; }
  armor(19.2, 1.2, Math.PI / 4); armor(32.8, 1.2, -Math.PI / 4);
  rbox(.6, 1.1, .6, .03, M.marble, 19.2, .55, 12.8); vase(19.2, 1.1, 12.8, .55);
  hangLamp(22, 7, '#ffd29a'); hangLamp(30, 7, '#ffd29a');
  // ESTUDIO: mesa de ajedrez, globo, montones de libros, máquina de escribir
  table(39.5, 10.5, 1, 1, .7, M.darkWood); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) box(.11, .005, .11, (i + j) % 2 ? M.black : M.ivory, 39.5 - .385 + i * .11, .745, 10.5 - .385 + j * .11, { cast: false });
  for (let i = 0; i < 6; i++) cyl(.025, .035, .09, i % 2 ? M.black : M.ivory, 39.2 + i * .1, .79, 10.2 + (i % 3) * .3, 8);
  chair(39.5, 11.5, Math.PI); chair(39.5, 9.5, 0);
  bookStack(35, 1.2, 1.4, 7); bookStack(44.6, 1.2, 1.2, 4); bookStack(35.6, 0, 13.3, 6);
  rbox(.45, .18, .35, .03, M.black, 42.6, .95, 4.8); for (let i = 0; i < 9; i++) cyl(.02, .02, .02, M.ivory, 42.45 + (i % 3) * .08, 1.05, 4.75 + Math.floor(i / 3) * .06, 6);
  painting(42, .18, 0, 1.8, 1.1, 2.2, 22);
  // ELÉCTRICO: escalera, caja de herramientas, manómetros, bombillas
  const lad = group(64.6, 13.55, Math.PI); for (const s of [-1, 1]) { const r = box(.05, 3, .05, M.lightWood, s * .22, 1.5, 0, { parent: lad }); } for (let i = 0; i < 9; i++) box(.44, .04, .04, M.lightWood, 0, .3 + i * .32, 0, { parent: lad }); lad.rotation.x = -.12;
  rbox(.6, .3, .3, .03, new THREE.MeshStandardMaterial({ color: '#8a1a10', metalness: .4, roughness: .5 }), 58.5, .15, 12.9); addCol(58.2, 12.7, 58.8, 13.1);
  for (const x of [52.5, 54.1, 55.7, 57.3]) { const g = cyl(.12, .12, .05, M.steel, x, 2.55, .28, 16); g.rotation.x = Math.PI / 2; }
  for (const z of [5, 9]) { const p = cyl(.06, .06, 2.4, M.copper, 67.85, 1.6, z, 8); }
  hangLamp(55, 7, '#cfe6ff'); hangLamp(62, 9, '#cfe6ff');
  // BIBLIOTECA: escalera de biblioteca, libros por el suelo, lámpara de lectura
  const lb = group(1.15, 17.5, Math.PI / 2); for (const s of [-1, 1]) box(.05, 3.2, .05, M.darkWood, s * .25, 1.6, 0, { parent: lb }); for (let i = 0; i < 9; i++) box(.5, .04, .05, M.darkWood, 0, .35 + i * .33, 0, { parent: lb }); lb.rotation.x = .18;
  bookStack(13, 0, 27.3, 6); bookStack(16.8, 0, 25, 4); bookStack(2, 0, 14.9, 5);
  for (let i = 0; i < 4; i++) { const b = box(.3, .05, .22, M.velvetRed, 7 + rnd(-1, 1), .025, 25.5 + rnd(-.5, .5), { cast: false }); b.rotation.y = rnd(0, 3); }
  cyl(.02, .025, 1.5, M.gold, 15.7, .75, 21, 8); cyl(.18, .26, .26, new THREE.MeshStandardMaterial({ color: '#2a4a2a', emissive: '#1a3a10', emissiveIntensity: .6 }), 15.7, 1.55, 21, 16); light(15.7, 1.4, 21, '#ffd28a', 4, 5, .05, 'biblioteca');
  // INVERNADERO: carretilla, macetas colgantes, herramientas
  const wb = group(15.2, 40.6, .6); cyl(.18, .18, .06, M.iron, 0, .18, .55, 12, { parent: wb }).rotation.z = Math.PI / 2; rbox(.6, .3, .8, .05, M.iron, 0, .45, 0, { parent: wb }); for (const s of [-1, 1]) box(.04, .04, .9, M.lightWood, s * .22, .5, -.6, { parent: wb }); addCol(14.7, 40, 15.7, 41.3);
  for (const [x, z] of [[4, 30], [9, 30], [14, 30], [4, 40.5]]) { cyl(.005, .005, 1.2, M.iron, x, R.H - .6, z, 4, { cast: false }); cyl(.16, .12, .2, M.clay, x, R.H - 1.3, z, 10); for (let i = 0; i < 5; i++) { const l = sph(.09, M.leaf, x + rnd(-.15, .15), R.H - 1.45 - rnd(0, .4), z + rnd(-.15, .15)); l.scale.y = 2; } }
  for (let i = 0; i < 3; i++) { const t = box(.04, 1.1, .04, M.lightWood, 1 + i * .25, .55, 41.7); t.rotation.z = .15; }
  // COCINA: sacos de harina, ganchos con carne, tabla con cuchillo
  sack(54.5, 27.3); sack(55.3, 27.4); sack(54.9, 26.8);
  for (let i = 0; i < 3; i++) { const x = 64 + i * .9; cyl(.006, .006, .8, M.iron, x, R.H - .4, 26.5, 4, { cast: false }); const m = sph(.2, new THREE.MeshStandardMaterial({ color: '#6a1a18', roughness: .5 }), x, R.H - 1.05, 26.5); m.scale.set(.8, 1.6, .6); }
  box(.6, .05, .4, M.lightWood, 59.6, .95, 21.3, { cast: false }); const kn = box(.03, .01, .3, M.steel, 59.7, .985, 21.3, { cast: false }); kn.rotation.y = .4; blood(59.4, 21.6, .3);
  hangLamp(54, 21, '#ffd59a'); hangLamp(63, 21, '#ffd59a');
  // DORMITORIO: baúl, muñeca en la mecedora, cuna, alfombra, cuadros
  rbox(1.6, .55, .7, .05, M.darkWood, 62, .28, 39.3); box(1.62, .04, .72, M.gold, 62, .5, 39.3, { cast: false }); addCol(61.2, 38.95, 62.8, 39.65);
  doll(56, .5, 31, .5);
  const crib = group(66.8, 40.6, -Math.PI / 2); box(1.2, .05, .7, M.lightWood, 0, .45, 0, { parent: crib }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(.03, .6, .03, M.lightWood, -.55 + i * .137, .75, s * .33, { parent: crib }); for (const s of [-1, 1]) box(1.2, .04, .04, M.lightWood, 0, 1.05, s * .33, { parent: crib }); addCol(66.4, 39.9, 67.3, 41.3);
  painting(67.85, 36.5, -Math.PI / 2, .9, 1.1, 2, 31); painting(50.15, 38, Math.PI / 2, .9, 1.1, 2, 32);
  // CAPILLA: candelabros de pie, estatua, cojines
  for (const [x, z] of [[11, 46], [25, 46], [11, 51], [25, 51]]) candleStand(x, z);
  const sta = group(24.5, 57, -Math.PI / 4); rbox(.7, .9, .7, .03, M.marble, 0, .45, 0, { parent: sta }); cyl(.2, .3, 1.2, M.marble, 0, 1.5, 0, 16, { parent: sta }); sph(.17, M.marble, 0, 2.25, 0, { parent: sta }); addCol(24.1, 56.6, 24.9, 57.4);
  for (const z of [46, 48.4, 50.8, 53.2]) for (const x of [14, 22]) { const c = rbox(.35, .08, .25, .03, M.velvetRed, x + rnd(-1.5, 1.5), .04, z + .55); }
  // VESTÍBULO: paragüero, mesitas con jarrones, bancos, lámparas
  cyl(.15, .15, .6, M.iron, 41.3, .3, 56.8, 12); for (let i = 0; i < 3; i++) { const u = cyl(.02, .02, .95, M.black, 41.3 + rnd(-.06, .06), .6, 56.8 + rnd(-.06, .06), 6); u.rotation.z = rnd(-.15, .15); }
  sideTable(28, 43, 0); vase(28, .8, 43, .4); sideTable(31.2, 43, 0); candle(31.2, .82, 43, .2);
  rbox(1.6, .45, .5, .05, M.velvetRed, 27, .3, 52.5); addCol(26.2, 52.2, 27.8, 52.8);
  hangLamp(30, 47, '#ffcf8a'); hangLamp(38, 47, '#ffcf8a');
  // COMEDOR: sillas en la cabecera, aparador con botellas, chimenea, cuadros, gramófono
  chair(45.2, 50, Math.PI / 2); chair(54.8, 50, -Math.PI / 2);
  for (let i = 0; i < 4; i++) cyl(.04, .045, .32, M.bottle, 57.1, 2.38, 48.7 + i * .35, 8);
  fireplace(50, 57.65, Math.PI);
  painting(42.15, 45, Math.PI / 2, 1, 1.3, 2.1, 41); painting(57.85, 45, -Math.PI / 2, 1, 1.3, 2.1, 42);
  for (let k = 0; k < 4; k++) { const x = 47 + k * 2; cyl(.04, .05, .16, new THREE.MeshPhysicalMaterial({ color: '#4a0008', roughness: .1, clearcoat: 1 }), x, 1, 49.5, 10); }
  // PASILLO: bancos, plantas, jarrones, relojes
  for (const [x, z, r] of [[26, 14.6, 0], [42, 14.6, 0], [30, 41.4, Math.PI], [38, 41.4, Math.PI]]) { const g = group(x, z, r); rbox(1.4, .1, .4, .03, M.velvetRed, 0, .45, 0, { parent: g }); for (const s of [-1, 1]) box(.06, .45, .4, M.darkWood, s * .65, .22, 0, { parent: g }); }
  for (const [x, z] of [[18.8, 17.2], [49.2, 17.2], [18.8, 38.8], [49.2, 38.8]]) plant(x, z, 1.2);
  for (const [x, z] of [[18.6, 33], [49.4, 23]]) { rbox(.4, 1, .4, .03, M.marble, x, .5, z); vase(x, 1, z, .45); addCol(x - .22, z - .22, x + .22, z + .22); }
  blood(33, 16.2, .4, 1); blood(21, 22, .35);
}

// =====================================================================
// Cosas con las que puedes interactuar (botón de usar)
// =====================================================================
function interactivos() {
  // Bodega: el grifo del barril suelta vino… o algo más espeso
  { const x = 8.5, z = 7.25; const tap = cyl(.03, .03, .2, M.brass || M.gold, x, .55, z + .55, 8); tap.rotation.x = Math.PI / 2;
    const stream = dyn(cyl(.012, .012, .5, new THREE.MeshStandardMaterial({ color: '#3a0005', roughness: .1 }), x, .28, z + .66, 6)); stream.visible = false;
    const pool = dyn(cyl(.4, .4, .005, new THREE.MeshStandardMaterial({ color: '#2a0004', roughness: .05, metalness: .2 }), x, .005, z + .7, 20)); pool.scale.setScalar(.01);
    let until = 0; anim((t, dt) => { const on = performance.now() < until; stream.visible = on; if (on) pool.scale.setScalar(Math.min(1, pool.scale.x + (dt || .016) * .25)); });
    inter(x, z + .8, 'Abrir el grifo del barril', () => { until = performance.now() + 3500; SFX.creak({ x, y: .5, z }); }); }
  // Galería: el busto gira la cabeza hacia ti
  { const x = 30, z = 10; const head = dyn(sph(.27, M.marble, x, 1.52, z)); head.scale.set(.9, 1.15, .9); const nose = dyn(box(.05, .1, .08, M.marble, 0, 0, 0)); R.root.remove(nose); head.add(nose); nose.position.set(0, 0, .26);
    let look = 0, back = 0; anim(() => { const n = performance.now(); const want = n < back ? look : 0; head.rotation.y += (want - head.rotation.y) * .04; });
    inter(x, z, 'Mirar el busto', () => { const me = window.__AT?.G?.me; look = me ? Math.atan2(me.x - x, me.z - z) : Math.PI; back = performance.now() + 5000; setTimeout(() => SFX.creak({ x, y: 1.5, z }), 300); }); }
  // Estudio: girar el globo terráqueo
  { const x = 48.6, z = 2.4; cyl(.05, .22, .9, M.darkWood, x, .45, z, 10); const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .02, 6, 32), M.gold); ring.position.set(x, 1.3, z); ring.rotation.y = Math.PI / 2; R.root.add(ring);
    const gl = dyn(mesh(new THREE.SphereGeometry(.38, 24, 16), new THREE.MeshStandardMaterial({ map: globeTex(), roughness: .5 }), x, 1.3, z)); gl.rotation.z = .4; addCol(x - .4, z - .4, x + .4, z + .4);
    let v = .05; anim((t, dt) => { gl.rotation.y += v * (dt || .016); v = Math.max(.05, v * .985); });
    inter(x, z, 'Girar el globo', () => { v = 9; SFX.type(); }); }
  // Cuarto eléctrico: la palanca hace parpadear las bombillas
  { const x = 67.8, z = 6.8; rbox(.15, .5, .4, .02, M.iron, x, 1.3, z); const lev = dyn(group(x - .1, z)); lev.position.y = 1.3; box(.04, .4, .04, M.steel, 0, .2, 0, { parent: lev }); sph(.05, new THREE.MeshStandardMaterial({ color: '#c01010' }), 0, .4, 0, { parent: lev }); lev.rotation.z = .6;
    const bulbs = []; for (const [bx, bz] of [[57, 3], [62, 5], [57, 11]]) { const b = dyn(sph(.08, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#cfe6ff', emissiveIntensity: 2 }), bx, 2.9, bz)); bulbs.push(b); }
    let until = 0; anim(t => { const on = performance.now() < until; lev.rotation.z += ((on ? -.6 : .6) - lev.rotation.z) * .2; bulbs.forEach((b, i) => b.material.emissiveIntensity = on ? (Math.sin(t * 40 + i * 3) > .2 ? 2.5 : 0) : 2); });
    inter(x - .5, z, 'Bajar la palanca', () => { until = performance.now() + 2500; SFX.buzz(); }); }
  // Biblioteca: sacar un libro… y algo susurra
  { const x = 14.6, z = 15.2; const bk = dyn(box(.07, .38, .3, new THREE.MeshStandardMaterial({ color: '#4a0a10', roughness: .7 }), x - .6, 1.55, 14.85)); let t0 = 0;
    anim(() => { if (!t0) return; const e = (performance.now() - t0) / 1000; if (e < .5) bk.position.z = 14.85 + e * .8; else if (e < 1.1) { bk.position.y = Math.max(.05, 1.55 - (e - .5) ** 2 * 12); bk.rotation.x = Math.min(1.5, (e - .5) * 4); } else if (e > 12) { t0 = 0; bk.position.set(x - .6, 1.55, 14.85); bk.rotation.x = 0; } });
    inter(x - .6, z, 'Sacar un libro', () => { if (t0) return; t0 = performance.now(); setTimeout(() => SFX.whisper({ x: x - 3, y: 1.5, z: z + 3 }), 1200); }); }
  // Invernadero: abrir la fuente
  { const x = 11, z = 34; const jet = dyn(cyl(.02, .06, .7, new THREE.MeshStandardMaterial({ color: '#9fd0ff', transparent: true, opacity: .55, roughness: 0 }), x, 1.85, z, 8)); jet.visible = false;
    let on = false; anim(t => { jet.visible = on; if (on) jet.scale.y = .9 + Math.sin(t * 20) * .1; });
    inter(x, z, 'Abrir la fuente', () => { on = !on; SFX.puff(); }); }
  // Cocina: las sartenes colgantes chocan entre sí
  { const x = 63.5, z = 18.5, pans = []; box(2.2, .04, .04, M.iron, x, 2.75, z, { cast: false });
    for (let i = 0; i < 4; i++) { const g = dyn(group(x - .8 + i * .55, z)); g.position.y = 2.72; cyl(.008, .008, .3, M.iron, 0, -.15, 0, 4, { parent: g }); const p = cyl(.18, .15, .06, M.copper, 0, -.38, 0, 16, { parent: g }); p.rotation.x = Math.PI / 2; pans.push(g); }
    let amp = 0; anim(t => { amp *= .985; pans.forEach((p, i) => p.rotation.z = Math.sin(t * 7 + i * 1.3) * amp); });
    inter(x, z + .5, 'Golpear las sartenes', () => { amp = .6; for (let i = 0; i < 3; i++) setTimeout(() => SFX.note(90 + Math.random() * 6), i * 160); }); }
  // Dormitorio: caja de música con bailarina
  { const x = 64.5, z = 34.5; rbox(.32, .14, .24, .02, new THREE.MeshStandardMaterial({ color: '#5a1a2a', roughness: .4 }), x, .78, z); const lid = dyn(group(x, z - .12)); lid.position.y = .85; rbox(.32, .03, .24, .01, new THREE.MeshStandardMaterial({ color: '#5a1a2a', roughness: .4 }), 0, 0, .12, { parent: lid });
    const bal = dyn(group(x, z)); bal.position.y = .85; cyl(.005, .005, .08, M.gold, 0, .04, 0, 4, { parent: bal }); cyl(.035, .005, .05, new THREE.MeshStandardMaterial({ color: '#f0d0e0' }), 0, .1, 0, 10, { parent: bal }); sph(.018, M.porcelain, 0, .145, 0, { parent: bal }); bal.visible = false;
    let until = 0; anim((t, dt) => { const on = performance.now() < until; lid.rotation.x += ((on ? -1.7 : 0) - lid.rotation.x) * .1; bal.visible = on; if (on) bal.rotation.y += (dt || .016) * 3; });
    inter(x, z, 'Abrir la caja de música', () => { until = performance.now() + 4500; SFX.music({ x, y: .9, z }); }); }
  // Capilla: la campanilla del altar
  { const x = 20.8, z = 56.7; const b = dyn(mesh(new THREE.SphereGeometry(.07, 14, 10, 0, 6.3, 0, 1.9), M.gold, x, 1.32, z)); cyl(.01, .01, .1, M.darkWood, x, 1.42, z, 6);
    let amp = 0; anim(t => { amp *= .96; b.rotation.z = Math.sin(t * 25) * amp; });
    inter(x, z - .8, 'Tocar la campanilla', () => { amp = .5; [88, 88, 91].forEach((n, i) => setTimeout(() => SFX.note(n), i * 220)); }); }
  // Vestíbulo: llamar a la puerta principal… y alguien responde desde fuera
  inter(34, 56.9, 'Llamar a la puerta', () => { SFX.knock({ x: 34, y: 1.5, z: 57.6 }); setTimeout(() => SFX.knock({ x: 34, y: 1.5, z: 59.5 }), 2200); }, 1.9);
  // Comedor: gramófono
  { const x = 43.3, z = 56.8; rbox(.5, .7, .5, .03, M.darkWood, x, .35, z); addCol(x - .28, z - .28, x + .28, z + .28); const disc = dyn(cyl(.2, .2, .01, M.black, x, .72, z, 24));
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(.32, .03, .55, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#b08a3a', metalness: .9, roughness: .3, side: THREE.DoubleSide })); horn.position.set(x + .15, 1.05, z - .1); horn.rotation.set(-.9, 0, -.5); R.root.add(horn);
    let until = 0; anim((t, dt) => { if (performance.now() < until) disc.rotation.y += (dt || .016) * 4; });
    inter(x, z, 'Poner el gramófono', () => { until = performance.now() + 4000; SFX.music({ x, y: 1, z }); }); }
}
let _globe = null;
function globeTex() {
  if (_globe) return _globe; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#7a6a3a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#3a4a2a'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(rnd(0, 256), rnd(20, 108), rnd(10, 34), rnd(6, 20), rnd(0, 3), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(40,20,10,.4)'; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  _globe = new THREE.CanvasTexture(c); _globe.colorSpace = THREE.SRGBColorSpace; return _globe;
}

// los objetos pequeños no dan sombra (la sombra del farol se dibuja 6 veces: así no hay lag)
function sinSombraPequenos(from) { const kids = R.root.children.slice(from); kids.forEach(k => k.traverse(o => { if (!o.isMesh || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = Math.max(o.scale.x, o.scale.y, o.scale.z); if (o.geometry.boundingSphere.radius * s < .6) o.castShadow = false; })); }
