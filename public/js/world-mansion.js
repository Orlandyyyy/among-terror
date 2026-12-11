// =====================================================================
// Mapa 1: LA MANSIÓN
// =====================================================================
import { THREE, M, rnd, rep, R, mesh, box, rbox, cyl, sph, group, candle, light, addCol, painting, shelf, table, chair, armchair, rug, sconce, barrel, web, plant, bust, armor, clock, fireplace, anim, scare, blood } from './wcore.js';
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
  // sustos: figuras al fondo de los pasillos
  for (const [x, z] of [[20, 16], [48, 16], [20, 40], [48, 40], [9, 7], [59, 35], [18, 50]]) scareSpot(x, z);
  blood(9.5, 5, .8); blood(60, 37, .6, 1); blood(21, 30, .5);
}
const scareSpot = (x, z) => scare(x, z, 'figura');
