// =====================================================================
// Mapa 3: CIRCO ABANDONADO
// =====================================================================
import { THREE, M, rnd, R, mesh, box, rbox, cyl, sph, group, candle, light, addCol, table, chair, rug, anim, scare, blood, wpos, bulb, barrel, plant, inter } from './wcore.js';
import { SFX } from './audio.js';
import { tex, tentTex, softDot, FLOORS, rep } from './gfx.js';
import { hd } from './hd.js';
import { MAP, seat } from './map.js';
import { fuseBox } from './world-mansion.js';

const red = new THREE.MeshStandardMaterial({ color: '#8a1018', roughness: .6 });
const cream = new THREE.MeshStandardMaterial({ color: '#e8dcc4', roughness: .6 });
const paintW = new THREE.MeshStandardMaterial({ color: '#5a3a24', roughness: .7 });
const goldM = M.gold, iron = M.iron;
const tentM = new THREE.MeshStandardMaterial({ map: rep(tentTex, 8, 2), roughness: .9, side: THREE.DoubleSide });
const hayM = new THREE.MeshStandardMaterial({ map: rep(FLOORS.hay.map, 1, 1), roughness: 1 });
const COLS = ['#ff3040', '#ffd040', '#40a0ff', '#40ff80', '#ff60d0', '#ffffff'];

function bulbLine(x0, z0, x1, z1, y = 3.2, step = 1.1, sag = .5) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(len / step));
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, y2 = y - Math.sin(t * Math.PI) * sag; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y2, z0 + (z1 - z0) * t)); }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#111' })); R.root.add(line);
  pts.forEach((p, i) => { if (i % 1 === 0) { const c = COLS[i % COLS.length]; bulb(p.x, p.y - .08, p.z, c, .22); sph(.05, new THREE.MeshBasicMaterial({ color: c }), p.x, p.y - .08, p.z, { cast: false }); } });
  const mid = pts[Math.floor(pts.length / 2)]; light(mid.x, mid.y - .3, mid.z, '#ffc890', 6, 9, .12, {});
}
function pole(x, z, h = 3.6) { cyl(.07, .09, h, paintW, x, h / 2, z, 8); addCol(x - .12, z - .12, x + .12, z + .12); }
function hay(x, z, ry = 0) { const b = rbox(1.1, .6, .7, .1, hayM, x, .3, z); b.rotation.y = ry; addCol(x - .55, z - .55, x + .55, z + .55); }
function crate(x, z, s = 1) { rbox(.9 * s, .9 * s, .9 * s, .03, M.lightWood, x, .45 * s, z); addCol(x - .45 * s, z - .45 * s, x + .45 * s, z + .45 * s); }
function lampPost(x, z) { cyl(.06, .1, 3.2, iron, x, 1.6, z, 8); const l = cyl(.2, .14, .4, new THREE.MeshStandardMaterial({ color: '#ffd08a', emissive: '#ffa040', emissiveIntensity: 2.2 }), x, 3.3, z, 8); l.castShadow = false; light(x, 3.1, z, '#ffb060', 11, 11, .2); addCol(x - .15, z - .15, x + .15, z + .15); }
function balloon(x, z, h = 2.6, color = '#c22') { const s = sph(.28, new THREE.MeshPhysicalMaterial({ color, roughness: .2, clearcoat: 1 }), x, h, z); s.scale.y = 1.2; s.userData.dynamic = true; const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, h - .35, z), new THREE.Vector3(x + .05, .9, z)]), new THREE.LineBasicMaterial({ color: '#ddd' })); R.root.add(l); const ph = rnd(0, 6); anim(t => { s.position.y = h + Math.sin(t * .8 + ph) * .06; }); }
function sign(x, z, ry, text, w = 3, color = '#e8c050') { const t = tex(768, 192, g => { g.fillStyle = '#2a0a0c'; g.fillRect(0, 0, 768, 192); g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(10, 10, 748, 172); g.fillStyle = color; g.font = '900 86px Georgia'; g.textAlign = 'center'; g.fillText(text, 384, 128); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#ffe080' : '#ff4040'; g.beginPath(); g.arc(20 + i * 31.5, 18, 6, 0, 7); g.arc(20 + i * 31.5, 174, 6, 0, 7); g.fill(); } }); const g = group(x, z, ry); mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .45, roughness: .7 }), 0, 3.3, .02, { parent: g, cast: false }); box(w + .12, w / 4 + .12, .06, M.darkWood, 0, 3.3, -.02, { parent: g, cast: false }); return g; }
const clownTex = tex(512, 512, g => {
  g.fillStyle = '#0a0606'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#e8e0d0'; g.beginPath(); g.ellipse(256, 270, 170, 200, 0, 0, 7); g.fill();
  g.fillStyle = '#b0202a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 190, 210, 70, 90, 0, 0, 7); g.fill(); }
  g.fillStyle = '#000'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 65, 220, 38, 52, s * .3, 0, 7); g.fill(); g.fillStyle = '#d01020'; g.beginPath(); g.arc(256 + s * 65, 230, 7, 0, 7); g.fill(); g.fillStyle = '#000'; }
  g.fillStyle = '#c01020'; g.beginPath(); g.arc(256, 300, 32, 0, 7); g.fill();
  g.fillStyle = '#7a0a12'; g.beginPath(); g.moveTo(130, 360); g.quadraticCurveTo(256, 470, 382, 360); g.quadraticCurveTo(256, 410, 130, 360); g.fill();
  g.fillStyle = '#e8e0c0'; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(160 + i * 20, 372 + Math.sin(i / 9 * Math.PI) * 30); g.lineTo(170 + i * 20, 395 + Math.sin(i / 9 * Math.PI) * 35); g.lineTo(180 + i * 20, 374 + Math.sin(i / 9 * Math.PI) * 30); g.fill(); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .25})`; g.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
});
export { clownTex };

function horse(parent, a, r, color) {
  const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.rotation.y = -a; parent.add(g);
  const body = new THREE.MeshStandardMaterial({ color, roughness: .4 });
  const h = new THREE.Group(); g.add(h);
  rbox(.25, .35, .9, .1, body, 0, 1.2, 0, { parent: h }); rbox(.2, .45, .25, .08, body, 0, 1.55, .45, { parent: h }).rotation.x = -.5; rbox(.18, .18, .32, .06, body, 0, 1.74, .62, { parent: h });
  for (const [x, z] of [[-.08, -.35], [.08, -.35], [-.08, .35], [.08, .35]]) box(.06, .45, .06, body, x, .85, z, { parent: h });
  rbox(.3, .06, .4, .02, red, 0, 1.4, 0, { parent: h });
  cyl(.03, .03, 3, goldM, 0, 1.5, 0, 8, { parent: g });
  return h;
}

export function dressCirco() {
  hd(tentM, 'tent', 8, 2, { normal: .7 });
  const B = MAP.BELL;
  // =============== CARPA PRINCIPAL (reuniones) ===============
  const roof = new THREE.Mesh(new THREE.ConeGeometry(18.5, 7, 4, 1, true), tentM); roof.rotation.y = Math.PI / 4; roof.position.set(35, 7 + 3.5, 30); roof.scale.set(.72, 1, .66); R.root.add(roof);
  cyl(.25, .3, 14, cream, 35, 7, 30, 14, {}); // mástil central atraviesa el podio
  // pista central
  const ringM = new THREE.MeshStandardMaterial({ color: '#7a1018', roughness: .6 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(6.4, .25, 8, 64), ringM); ring.rotation.x = Math.PI / 2; ring.position.set(B.x, .2, B.z); R.root.add(ring);
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; bulb(B.x + Math.cos(a) * 6.4, .5, B.z + Math.sin(a) * 6.4, i % 2 ? '#ffd040' : '#ff3040', .16); }
  mesh(new THREE.CircleGeometry(6.2, 48).rotateX(-Math.PI / 2), hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.sawdust.map, 3, 3), color: '#c8a070', roughness: 1 }), 'sawdust', 3, 3), B.x, .015, B.z, { cast: false });
  // podio (mesa de reuniones) con rayas y campana
  const drum = cyl(MAP.TABLE_R, MAP.TABLE_R + .1, .9, new THREE.MeshStandardMaterial({ map: rep(tentTex, 6, .5), roughness: .6 }), B.x, .45, B.z, 40); cyl(MAP.TABLE_R + .05, MAP.TABLE_R + .05, .08, goldM, B.x, .92, B.z, 40);
  addCol(B.x - MAP.TABLE_R, B.z - MAP.TABLE_R, B.x + MAP.TABLE_R, B.z + MAP.TABLE_R);
  sph(.3, new THREE.MeshStandardMaterial({ color: '#d4a84b', metalness: .95, roughness: .2, emissive: '#3a2000' }), B.x + .9, 1.15, B.z).scale.y = .7; cyl(.03, .03, .4, goldM, B.x + .9, 1.4, B.z, 6);
  const hat = group(B.x - .8, B.z + .3); cyl(.22, .22, .32, M.black, 0, 1.12, 0, 16, { parent: hat }); cyl(.36, .36, .03, M.black, 0, .97, 0, 16, { parent: hat }); cyl(.225, .225, .06, red, 0, 1.0, 0, 16, { parent: hat });
  // gradas
  const tierM = new THREE.MeshStandardMaterial({ color: '#3a2216', roughness: .8 });
  for (const [x0, x1, z, dir] of [[26, 32, 18.3, 1], [38, 47.6, 18.3, 1], [22.6, 32, 41.7, -1], [38, 44.6, 41.7, -1]]) { for (let t = 0; t < 3; t++) box(x1 - x0, .45 + t * .45, .75, t % 2 ? red : tierM, (x0 + x1) / 2, (.45 + t * .45) / 2, z + dir * (2.1 - t * .75 - .375)); addCol(x0, dir > 0 ? z - .1 : z - 2.25, x1, dir > 0 ? z + 2.25 : z + .1); }
  // trapecio y cuerdas
  for (const s of [-1, 1]) { cyl(.015, .015, 3, M.lightWood, 35 + s * .8, 8.5, 24, 4); }
  cyl(.04, .04, 1.7, goldM, 35, 7, 24, 8).rotation.z = Math.PI / 2;
  { const g = group(23, 18.55, 0); rbox(.8, 1.2, .3, .03, M.iron, 0, 1.3, 0, { parent: g }); const w = cyl(.25, .25, .2, M.lightWood, 0, 1.3, .25, 16, { parent: g }); w.rotation.x = Math.PI / 2; addCol(22.5, 18.3, 23.5, 18.9); }
  // órgano de vapor (calíope)
  { const g = group(46.7, 41.2, Math.PI); rbox(1.8, 1.1, 1, .04, red, 0, .55, 0, { parent: g }); for (let i = 0; i < 8; i++) cyl(.07, .07, .6 + i * .12, goldM, -.7 + i * .2, 1.1 + (.6 + i * .12) / 2, .2, 10, { parent: g }); box(1.4, .04, .25, M.ivory, 0, 1.12, -.35, { parent: g, cast: false }); addCol(45.8, 40.7, 47.6, 41.7); }
  // focos de colores
  for (const [x, z, c] of [[24, 20, '#ff3040'], [46, 20, '#40a0ff'], [24, 40, '#ffd040'], [46, 40, '#ff60d0']]) { cyl(.18, .25, .45, M.iron, x, 6.4, z, 12); light(x, 6, z, c, 18, 18, .05); bulb(x, 6.2, z, c, .5); }
  light(B.x, 6, B.z, '#fff0d8', 24, 16, .06);
  // payaso gigante sobre la entrada
  mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ map: clownTex, emissive: '#ffffff', emissiveMap: clownTex, emissiveIntensity: .35, roughness: .8 }), 35, 5.2, 17.8, { cast: false }).rotation.y = Math.PI;
  sign(35, 12.4, Math.PI, '¡PASEN Y VEAN!', 5);
  // =============== FERIA ===============
  for (const [x, z] of [[16.5, 12.5], [35, 12.5], [53.5, 12.5], [16.5, 47.5], [35, 47.5], [53.5, 47.5], [16.5, 30], [53.5, 30]]) pole(x, z);
  bulbLine(16.5, 12.5, 35, 12.5); bulbLine(35, 12.5, 53.5, 12.5); bulbLine(16.5, 47.5, 35, 47.5); bulbLine(35, 47.5, 53.5, 47.5); bulbLine(16.5, 12.5, 16.5, 30); bulbLine(16.5, 30, 16.5, 47.5); bulbLine(53.5, 12.5, 53.5, 30); bulbLine(53.5, 30, 53.5, 47.5);
  for (const [x, z] of [[19, 15], [51, 45], [19, 45], [50, 15.5]]) hay(x, z, rnd(0, 1));
  for (const [x, z, c] of [[20.5, 20, '#c22'], [20.8, 20.6, '#2a6'], [49.6, 40, '#26c'], [30, 44.8, '#cc2']]) balloon(x, z, 2.6, c);
  { const g = group(16.15, 23, Math.PI / 2); rbox(.6, .8, .25, .03, M.iron, 0, 1.3, 0, { parent: g }); for (let i = 0; i < 3; i++) box(.05, .25, .04, new THREE.MeshStandardMaterial({ color: COLS[i], emissive: COLS[i], emissiveIntensity: .4 }), -.15 + i * .15, 1.05, .14, { parent: g, cast: false }); addCol(16, 22.6, 16.45, 23.4); }
  crate(52, 20); crate(52.6, 21, .7); barrel(18.5, 40, false);
  // =============== CARRUSEL ===============
  const car = group(8, 10); car.userData.dynamic = true;
  cyl(3.6, 3.6, .3, new THREE.MeshStandardMaterial({ color: '#4a2010', roughness: .5 }), 0, .15, 0, 40, { parent: car }); cyl(3.62, 3.62, .08, goldM, 0, .32, 0, 40, { parent: car });
  cyl(.4, .4, 3.4, new THREE.MeshStandardMaterial({ color: '#e8dcc4' }), 0, 1.8, 0, 16, { parent: car });
  const cano = new THREE.Mesh(new THREE.ConeGeometry(4, 1.6, 16, 1, true), tentM); cano.position.y = 3.8; car.add(cano);
  const horses = []; for (let i = 0; i < 8; i++) horses.push(horse(car, i / 8 * Math.PI * 2, 2.7, ['#efe6d6', '#3a2a20', '#c8a070'][i % 3]));
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; bulb(Math.cos(a) * 3.9, 3.05, Math.sin(a) * 3.9, COLS[i % COLS.length], .2, car); }
  anim(t => { car.rotation.y = t * .25; horses.forEach((h, i) => h.position.y = Math.sin(t * 1.6 + i * 1.3) * .2); });
  light(8, 3, 10, '#ffd8a0', 14, 12, .15); addCol(4.4, 6.4, 11.6, 13.6);
  rbox(.6, 1, .5, .04, red, 8, .5, 14.1); box(.08, .4, .08, M.iron, 8.15, 1.2, 14.1); addCol(7.6, 13.8, 8.4, 14.4); // palanca (misión)
  { const g = group(.15, 3, Math.PI / 2); rbox(.7, .9, .25, .03, M.iron, 0, 1.3, 0, { parent: g }); addCol(0, 2.5, .4, 3.5); }
  sign(8, 19.6, 0, 'CARRUSEL', 3.2); lampPost(14.5, 1.5); lampPost(1.5, 18.5);
  // =============== CASA DE ESPEJOS ===============
  const mirrorM = new THREE.MeshPhysicalMaterial({ color: '#9aa8b0', metalness: 1, roughness: .05, clearcoat: 1 });
  for (const [x, z, w, d] of [[5, 24.5, 4, .15], [11, 24.5, 3, .15], [8, 29, .15, 4], [4, 32, .15, 3], [12, 32.5, 4, .15]]) { box(w, 2.8, d, mirrorM, x, 1.4, z); addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
  for (const [x, z] of [[3, 22], [13, 34], [8, 27]]) bulb(x, 3.1, z, '#c080ff', .3); light(8, 3, 28, '#b090ff', 10, 12, .2, { fluo: true });
  scare(13, 28, 'payaso');
  // =============== JAULAS ===============
  for (const z0 of [38, 42.2, 46.4]) { const z1 = z0 + 3.8; for (let z = z0; z <= z1; z += .35) cyl(.025, .025, 2.6, iron, 3.6, 1.3, z, 6); for (let x = .3; x < 3.6; x += .35) { cyl(.025, .025, 2.6, iron, x, 1.3, z0, 6); } box(3.4, .08, 3.9, iron, 2, 2.6, (z0 + z1) / 2); mesh(new THREE.PlaneGeometry(3.3, 3.7).rotateX(-Math.PI / 2), hayM, 1.95, .02, (z0 + z1) / 2, { cast: false }); addCol(0, z0, 3.7, z1); }
  // carro-jaula del león
  { const g = group(10.5, 45, .3); rbox(2.2, 2.2, 3.6, .05, red, 0, 1.6, 0, { parent: g }); for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.45, .08, 8, 16), goldM); w.position.set(s * 1.15, .45, z); w.rotation.y = Math.PI / 2; g.add(w); } const c = wpos(g, 0, 0, 0); addCol(c.x - 1.5, c.z - 2, c.x + 1.5, c.z + 2); }
  for (let i = 0; i < 5; i++) { const b = cyl(.04, .05, .5, M.ivory, rnd(5, 14), .04, rnd(38, 51), 6); b.rotation.z = Math.PI / 2; b.rotation.y = rnd(0, 6); }
  blood(2, 44, .6); blood(9, 40, .4); hay(14, 38.5); lampPost(14.5, 50.5); scare(10, 50, 'figura');
  // =============== NORIA ===============
  const wheel = group(26, 4); wheel.position.y = 8.2; wheel.userData.dynamic = true;
  const rimM = new THREE.MeshStandardMaterial({ color: '#d8d0c0', metalness: .5, roughness: .5 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6.5, .1, 8, 64), rimM); wheel.add(rim); const rim2 = rim.clone(); rim2.position.z = .7; wheel.add(rim2);
  const cabins = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const sp = cyl(.04, .04, 6.5, rimM, Math.cos(a) * 3.25, Math.sin(a) * 3.25, .35, 6, { parent: wheel }); sp.rotation.z = a - Math.PI / 2; bulb(Math.cos(a) * 6.5, Math.sin(a) * 6.5, .35, COLS[i % COLS.length], .4, wheel); const cab = new THREE.Group(); cab.position.set(Math.cos(a) * 6.5, Math.sin(a) * 6.5, .35); wheel.add(cab); rbox(1, .8, .8, .1, i % 2 ? red : new THREE.MeshStandardMaterial({ color: '#2a5a8a' }), 0, -.6, 0, { parent: cab }); cabins.push(cab); }
  anim(t => { wheel.rotation.z = t * .06; cabins.forEach(c => c.rotation.z = -wheel.rotation.z + Math.sin(t + c.position.x) * .05); });
  for (const s of [-1, 1]) for (const zz of [3.3, 5.1]) { const leg = cyl(.15, .2, 9.5, rimM, 26 + s * 2.4, 4.1, zz, 8); leg.rotation.z = s * .28; }
  addCol(22.8, 2.8, 29.2, 5.4); rbox(1, 1.2, .8, .04, new THREE.MeshStandardMaterial({ color: '#4a3020' }), 26, .6, 9.1); box(.08, .5, .08, M.iron, 26.2, 1.4, 9.1); addCol(25.5, 8.7, 26.5, 9.5);
  light(26, 6, 8, '#ffd0a0', 10, 14, .15); sign(31, 10.8, 0, 'NORIA', 2.4);
  // =============== TAQUILLA ===============
  rbox(4, 1.1, .8, .03, red, 45, .55, .45); box(4.1, .06, .9, M.lightWood, 45, 1.12, .45); addCol(43, 0, 47, .9);
  for (let i = 0; i < 6; i++) { const r = cyl(.12, .12, .12, new THREE.MeshStandardMaterial({ color: i % 2 ? '#c22' : '#2a6' }), 43.6 + i * .5, 1.21, .4, 12); }
  for (let i = 0; i < 4; i++) { const g = group(38 + i * 1.6, .18, 0); mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ map: clownTex, roughness: .9 }), 0, 1.9, .02, { parent: g, cast: false }); }
  table(50, 6, 2, 1, .8, M.lightWood); chair(50, 7, Math.PI, red); crate(52.6, 10.6); crate(39, 10.5);
  light(45, 2.8, 6, '#ffc890', 10, 11, .15);
  // =============== PUESTO DE COMIDA ===============
  { const g = group(62, 7); rbox(1.6, 1, 1, .04, red, 0, .5, 0, { parent: g }); const glass = rbox(1.2, .9, .8, .04, new THREE.MeshPhysicalMaterial({ color: '#ffe8b0', transmission: .5, roughness: .1, transparent: true, opacity: .55 }), 0, 1.45, 0, { parent: g }); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .06, 8, 16), M.black); w.position.set(s * .7, .3, .55); w.rotation.y = Math.PI / 2; g.add(w); } const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, .5, 4, 1, true), tentM); top.position.y = 2.15; top.rotation.y = Math.PI / 4; g.add(top); addCol(61.2, 6.5, 62.8, 7.5); light(62, 1.6, 7, '#ffd080', 6, 6, .2); }
  { const g = group(69.4, 13, -Math.PI / 2); rbox(3, 1, .8, .04, new THREE.MeshStandardMaterial({ color: '#2a5a8a' }), 0, .5, 0, { parent: g }); for (let i = 0; i < 9; i++) cyl(.09, .09, .3, new THREE.MeshPhysicalMaterial({ color: COLS[i % 6], roughness: .1, transmission: .3, transparent: true, opacity: .85 }), -1.2 + i * .3, 1.15, 0, 10, { parent: g }); const aw = box(3.2, .05, 1.2, tentM, 0, 2.4, .3, { parent: g }); aw.rotation.x = .3; for (const s of [-1, 1]) cyl(.04, .04, 2.4, M.darkWood, s * 1.5, 1.2, .8, 6, { parent: g }); addCol(69, 11.5, 70, 14.5); }
  for (const [x, z] of [[57, 12], [65, 3]]) { table(x, z, 1.2, 1.2, .75, M.lightWood); const um = new THREE.Mesh(new THREE.ConeGeometry(1.2, .5, 8, 1, true), tentM); um.position.set(x, 2.4, z); R.root.add(um); cyl(.03, .03, 2.4, M.iron, x, 1.2, z, 6); }
  sign(62, 17.6, Math.PI, 'PALOMITAS', 3); lampPost(55, 1); lampPost(69, 1); lampPost(55.5, 16.5);
  // =============== CAMERINOS ===============
  for (const z of [21, 27, 31.5]) { rbox(.6, .8, 2, .03, M.darkWood, 69.6, .4, z); const mir = mesh(new THREE.PlaneGeometry(1.4, 1), new THREE.MeshPhysicalMaterial({ color: '#8a9aa0', metalness: 1, roughness: .15 }), 69.84, 1.6, z, { cast: false }); mir.rotation.y = -Math.PI / 2; for (let i = 0; i < 6; i++) bulb(69.8, 1.1 + (i % 3) * .5, z - .8 + Math.floor(i / 3) * 1.6, '#fff0c0', .12); addCol(69.3, z - 1, 70, z + 1); }
  light(68.5, 2, 27, '#fff0c0', 9, 8, .1);
  for (const [x, z] of [[58, 20], [58, 31]]) { cyl(.02, .02, 2, M.iron, x - .8, 1, z, 6); cyl(.02, .02, 2, M.iron, x + .8, 1, z, 6); cyl(.02, .02, 1.6, M.iron, x, 1.9, z, 6).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) { const c = rbox(.35, 1.1, .15, .05, new THREE.MeshStandardMaterial({ color: COLS[i] }), x - .6 + i * .4, 1.3, z); } addCol(x - .9, z - .3, x + .9, z + .3); }
  for (const [x, z] of [[66.5, 33.4], [67.5, 33.4]]) { cyl(.08, .12, 1.4, M.darkWood, x, .7, z, 8); sph(.18, new THREE.MeshStandardMaterial({ color: '#e8e0d0' }), x, 1.55, z); sph(.22, new THREE.MeshStandardMaterial({ color: x > 67 ? '#c22' : '#2a6' }), x, 1.68, z - .05).scale.y = .6; addCol(x - .2, z - .2, x + .2, z + .2); }
  // =============== CASA DEL TERROR ===============
  for (const [x, z, r] of [[57, 38, .3], [57, 48, -.4], [62.5, 50.5, 1.4]]) { const g = group(x, z, r); rbox(.8, .5, 2, .05, M.darkWood, 0, .25, 0, { parent: g }); const lid = rbox(.82, .08, 2.05, .03, M.darkWood, .3, .55, 0, { parent: g }); lid.rotation.z = -.4; const c = wpos(g, 0, 0, 0); addCol(c.x - .7, c.z - .9, c.x + .7, c.z + .9); }
  const ghost = group(62, 42); ghost.userData.dynamic = true; const gm = new THREE.MeshStandardMaterial({ color: '#e8e8f0', emissive: '#404858', transparent: true, opacity: .85, side: THREE.DoubleSide }); const cone = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.6, 16, 1, true), gm); cone.position.y = 2.1; ghost.add(cone); const head = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 12), gm); head.position.y = 2.95; ghost.add(head); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#000' })); e.position.set(s * .11, 3, .28); ghost.add(e); }
  anim(t => { ghost.rotation.y = Math.sin(t * .7) * .6; ghost.position.y = Math.sin(t * 1.3) * .15; });
  { const g = group(69.8, 44, -Math.PI / 2); rbox(1.2, 1.3, .25, .03, M.iron, 0, 1.4, 0, { parent: g }); for (let i = 0; i < 4; i++) cyl(.08, .08, .04, new THREE.MeshStandardMaterial({ color: '#c22', emissive: '#600' }), -.4 + i * .27, 1.6, .14, 10, { parent: g }).rotation.x = Math.PI / 2; addCol(69.5, 43.3, 70, 44.7); }
  for (const [x, z] of [[56, 36], [68, 50], [60, 44]]) { light(x, 2.6, z, '#ff1020', 7, 7, .35); bulb(x, 2.9, z, '#ff2030', .3); }
  blood(60, 40, .7); blood(66, 47, .5); scare(65, 38, 'figura'); scare(57, 50, 'payaso');
  // =============== CARAVANAS ===============
  for (const [x, z, r, c] of [[21, 53.5, .2, '#2a5a6a'], [31, 54, -.15, '#6a2a3a']]) { const g = group(x, z, r); rbox(5, 2.4, 2.4, .4, new THREE.MeshStandardMaterial({ color: c, roughness: .6 }), 0, 1.5, 0, { parent: g }); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.35, .1, 8, 16), M.black); w.position.set(s * 1.4, .35, 1.2); g.add(w); } for (const xx of [-1.2, .6]) { const wn = box(.8, .6, .05, new THREE.MeshBasicMaterial({ color: '#d08a40' }), xx, 1.8, 1.22, { parent: g, cast: false }); } box(.7, 1.8, .05, M.darkWood, 1.6, 1.2, 1.22, { parent: g }); const cc = wpos(g, 0, 0, 0); addCol(cc.x - 2.6, cc.z - 1.4, cc.x + 2.6, cc.z + 1.4); light(cc.x, 1.8, cc.z + 1.8, '#ffa050', 5, 5, .3); }
  // fogata
  { const fx = 26, fz = 52; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; sph(.18, M.stone, fx + Math.cos(a) * .6, .1, fz + Math.sin(a) * .6); } for (let i = 0; i < 3; i++) { const l = cyl(.06, .06, 1, M.darkWood, fx, .15, fz, 6); l.rotation.z = Math.PI / 2; l.rotation.y = i; } candle(fx, .1, fz, 0); addCol(fx - .7, fz - .7, fx + .7, fz + .7); light(fx, .8, fz, '#ff6a1f', 14, 9, .35, { always: true }); }
  for (let x = 18; x < 35; x += 4) { cyl(.05, .07, 2.2, M.iron, x, 1.1, 59.4, 6); candle(x, 2.2, 59.4, .0); }
  { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(18, 2.1, 50), new THREE.Vector3(24, 1.9, 51)]), new THREE.LineBasicMaterial({ color: '#ccc' })); R.root.add(l); }
  // =============== GENERADOR ===============
  rbox(3, 1.6, 1.8, .05, new THREE.MeshStandardMaterial({ color: '#4a4a30', metalness: .6, roughness: .5 }), 47, .8, 53); for (let i = 0; i < 3; i++) cyl(.12, .12, .8, M.iron, 46 + i, 2, 53, 10); addCol(45.5, 52.1, 48.5, 53.9);
  { const g = group(39, 48.5, 0); cyl(.7, .7, 1.6, new THREE.MeshStandardMaterial({ color: '#8a2a1a', metalness: .5, roughness: .5 }), 0, .8, 0, 16, { parent: g }); addCol(38.3, 48, 39.7, 49); }
  for (const [x, z] of [[52.5, 50], [52.5, 51.2], [51.4, 50.5]]) barrel(x, z, false);
  fuseBox(MAP.FUSE.x, 59.8, Math.PI);
  light(45, 2.8, 54, '#ffd890', 9, 11, .3, { fluo: true }); bulb(47, 2.2, 53, '#ffcc40', .25);
  // =============== VALLA EXTERIOR: luces ===============
  for (const [x, z] of [[34, 59.2], [17, 58.5]]) lampPost(x, z);
  for (const [x, z] of [[33, 8], [5, 30], [60, 40], [44, 56], [26, 45], [58, 9]]) scare(x, z, Math.random() < .5 ? 'payaso' : 'figura');
  { const n0 = R.root.children.length; masCosas(); interactivos(); sinSombraPequenos(n0); }
}

// =====================================================================
// Más objetos
// =====================================================================
const dyn = o => { o.userData.dynamic = true; return o; };
function popcorn(x, z) { const b = cyl(.08, .06, .18, new THREE.MeshStandardMaterial({ color: '#e8e0d0' }), x, .09, z, 10); b.rotation.z = rnd(-1.4, 1.4); for (let i = 0; i < 6; i++) sph(.025, new THREE.MeshStandardMaterial({ color: '#f4e8b0' }), x + rnd(-.25, .25), .02, z + rnd(-.25, .25)); }
function bench(x, z, ry) { const g = group(x, z, ry); rbox(1.6, .08, .4, .02, red, 0, .45, 0, { parent: g }); for (const s of [-1, 1]) box(.06, .45, .38, iron, s * .7, .22, 0, { parent: g }); const c = wpos(g, 0, 0, 0); addCol(c.x - .8, c.z - .8, c.x + .8, c.z + .8); }
function pin(x, z) { const p = cyl(.02, .05, .3, new THREE.MeshStandardMaterial({ color: '#f0f0f0' }), x, .04, z, 8); p.rotation.z = Math.PI / 2; p.rotation.y = rnd(0, 6); }
function masCosas() {
  // feria: bancos, cajas de palomitas tiradas, más globos y un payaso de cartón
  bench(19.5, 26, Math.PI / 2); bench(50.5, 34, -Math.PI / 2);
  for (const [x, z] of [[25, 14.5], [40, 15.5], [45, 44.5], [20, 36]]) popcorn(x, z);
  for (const [x, z, c] of [[46.6, 16.2, '#2c2'], [23.4, 43.2, '#c2c'], [50.4, 25, '#c80']]) balloon(x, z, 2.4, c);
  { const g = group(17.2, 37, Math.PI / 2); mesh(new THREE.PlaneGeometry(1, 1.9), new THREE.MeshStandardMaterial({ map: clownTex, roughness: .9, side: THREE.DoubleSide }), 0, .95, 0, { parent: g, cast: false }); box(.05, .6, .05, M.darkWood, 0, .3, -.1, { parent: g }); }
  // jaulas: cubos, látigo, más paja
  cyl(.2, .16, .35, M.iron, 14.6, .18, 41, 10); cyl(.2, .16, .35, M.iron, 15, .18, 49, 10); hay(13.6, 46.6, .4);
  { const w = cyl(.015, .015, 1.6, new THREE.MeshStandardMaterial({ color: '#2a1a10' }), 12.5, .02, 40.5, 6); w.rotation.z = Math.PI / 2; w.rotation.y = .6; }
  // comida: basureros, palomitas regadas
  for (const [x, z] of [[55.6, 9], [68.8, 6]]) { cyl(.3, .26, .9, new THREE.MeshStandardMaterial({ color: '#3a5a3a', metalness: .4, roughness: .6 }), x, .45, z, 14); addCol(x - .32, z - .32, x + .32, z + .32); }
  for (let i = 0; i < 40; i++) sph(.03, new THREE.MeshStandardMaterial({ color: '#f4e8b0' }), 61 + rnd(-2, 2), .02, 10 + rnd(-1.5, 1.5));
  // camerinos: baúl, malabares, monociclo
  rbox(1.2, .6, .6, .05, red, 56.5, .3, 26); box(1.22, .05, .62, goldM, 56.5, .55, 26, { cast: false }); addCol(55.9, 25.7, 57.1, 26.3);
  for (let i = 0; i < 4; i++) pin(62 + rnd(-1, 1), 29 + rnd(-1, 1));
  { const g = group(63.5, 32.5, .4); const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .04, 8, 20), M.black); w.position.y = .3; w.rotation.y = Math.PI / 2; g.add(w); cyl(.02, .02, 1, M.steel, 0, .8, 0, 6, { parent: g }); rbox(.2, .05, .3, .02, red, 0, 1.3, 0, { parent: g }); g.rotation.z = .35; }
  // casa del terror: calaveras y velas
  for (const [x, z] of [[55.5, 41], [68.5, 36.5], [64, 51]]) { sph(.13, new THREE.MeshStandardMaterial({ color: '#e8e0cc' }), x, .13, z); candle(x + .3, 0, z, .2); }
  // caravanas: sillas alrededor de la fogata y una guitarra
  for (const a of [0, 2.1, 4.2]) chair(26 + Math.cos(a) * 1.7, 52 + Math.sin(a) * 1.7, Math.atan2(-Math.cos(a), -Math.sin(a)), red, M.darkWood);
  { const gt = group(24, 50.6, .5); const b = sph(.22, new THREE.MeshStandardMaterial({ color: '#8a4a20', roughness: .4 }), 0, .12, 0, { parent: gt }); b.scale.set(1, .35, 1.4); box(.06, .04, .7, M.darkWood, 0, .14, .55, { parent: gt }); }
  // generador: bidones y cables por el suelo
  for (const [x, z] of [[50.8, 57.8], [51.5, 57.8]]) { rbox(.35, .5, .25, .03, new THREE.MeshStandardMaterial({ color: '#a01818', metalness: .4 }), x, .25, z); }
  for (let i = 0; i < 3; i++) { const c = cyl(.03, .03, 4, M.black, 43 + i * .6, .03, 55.5, 6); c.rotation.z = Math.PI / 2; c.rotation.y = rnd(-.4, .4); }
}
// =====================================================================
// Cosas para tocar
// =====================================================================
function interactivos() {
  // feria: martillo de fuerza (sube la pesa y suena la campana)
  { const x = 52.8, z = 38; box(.3, 4, .15, new THREE.MeshStandardMaterial({ color: '#e8dcc4' }), x, 2, z); for (let i = 0; i < 8; i++) box(.32, .04, .16, new THREE.MeshStandardMaterial({ color: COLS[i % 6] }), x, .5 + i * .45, z + .01, { cast: false });
    const bell = sph(.14, goldM, x, 4.1, z); rbox(.5, .25, .5, .03, red, x, .12, z + .4); addCol(x - .3, z - .2, x + .3, z + .7);
    const puck = dyn(box(.2, .12, .12, M.steel, x, .3, z + .12)); let t0 = 0, top = 1;
    anim(() => { const e = t0 ? (performance.now() - t0) / 1000 : 9; const h = e < .5 ? e / .5 : Math.max(0, 1 - (e - .5) / .7); puck.position.y = .3 + h * top * 3.6; });
    inter(x - .8, z + .4, 'Golpear con el martillo', () => { t0 = performance.now(); top = Math.random() < .35 ? 1 : rnd(.3, .85); SFX.stab?.(); if (top === 1) setTimeout(() => { SFX.note(84); SFX.note(88); }, 480); }); }
  // feria: caja sorpresa (sale el payaso)
  { const x = 19.3, z = 33.4; rbox(.45, .45, .45, .03, new THREE.MeshStandardMaterial({ color: '#2a4ab0' }), x, .23, z); addCol(x - .25, z - .25, x + .25, z + .25); const crank = dyn(box(.04, .2, .04, M.gold, x + .25, .3, z));
    const head = dyn(group(x, z)); head.position.y = .3; sph(.15, new THREE.MeshStandardMaterial({ color: '#f0e8e0' }), 0, .25, 0, { parent: head }); sph(.04, new THREE.MeshStandardMaterial({ color: '#d01010' }), 0, .25, .14, { parent: head }); const spring = cyl(.04, .04, .25, M.steel, 0, .1, 0, 6, { parent: head }); head.visible = false;
    let t0 = 0; anim(t => { const e = t0 ? (performance.now() - t0) / 1000 : 99; crank.rotation.x = e < 1.6 ? e * 8 : 0; head.visible = e > 1.6 && e < 6; if (head.visible) head.position.y = .3 + Math.min(1, (e - 1.6) * 6) * .25 + Math.sin(e * 12) * .03 * Math.max(0, 3 - e); });
    inter(x, z, 'Girar la caja sorpresa', () => { t0 = performance.now(); [0, 300, 600, 900, 1200].forEach((d, i) => setTimeout(() => SFX.note([72, 74, 76, 77, 79][i]), d)); setTimeout(() => SFX.laugh?.({ x, y: .8, z }), 1650); }); }
  // taquilla: la máquina de la fortuna
  { const x = 37.3, z = 10.8; rbox(.9, 2.2, .7, .05, red, x, 1.1, z); box(.7, .8, .02, new THREE.MeshPhysicalMaterial({ color: '#203040', transmission: .3, roughness: .1, transparent: true, opacity: .5 }), x, 1.6, z - .36, { cast: false }); addCol(x - .45, z - .35, x + .45, z + .35);
    const face = sph(.18, new THREE.MeshStandardMaterial({ color: '#c8a080' }), x, 1.6, z - .05); const eyes = [-1, 1].map(s => dyn(sph(.025, new THREE.MeshBasicMaterial({ color: '#ff2020' }), x + s * .06, 1.65, z - .2)));
    const card = dyn(box(.15, .01, .22, new THREE.MeshStandardMaterial({ color: '#e8dcb0' }), x, .8, z - .3, { cast: false })); card.visible = false;
    let t0 = 0; anim(t => { const e = t0 ? (performance.now() - t0) / 1000 : 99; eyes.forEach(o => o.visible = e < 3 && Math.sin(e * 20) > -.5); card.visible = e > 2 && e < 10; card.position.z = z - .3 - Math.min(1, Math.max(0, e - 2)) * .15; });
    inter(x, z - 1, 'Pedir tu fortuna', () => { t0 = performance.now(); setTimeout(() => SFX.whisper({ x, y: 1.6, z }), 500); setTimeout(() => SFX.note(60), 2000); }); }
  // comida: la ruleta de premios (siempre cae en la calavera)
  { const x = 59.5, z = .35; const g = dyn(group(x, z)); g.position.y = 2; const disc = mesh(new THREE.CircleGeometry(.8, 24), new THREE.MeshStandardMaterial({ map: tex(256, 256, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i === 0 ? '#111' : COLS[i % 6]; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 128, i / 12 * Math.PI * 2, (i + 1) / 12 * Math.PI * 2); c.fill(); } c.fillStyle = '#fff'; c.font = '40px serif'; c.fillText('☠', 180, 150); }), roughness: .5 }), 0, 0, .05, { parent: g, cast: false });
    box(.15, 2, .1, M.darkWood, x, 1, z - .05); box(.08, .25, .02, goldM, x, 2.9, z + .1, { cast: false });
    let v = 0; anim((t, dt) => { disc.rotation.z += v * (dt || .016); v *= .985; if (v < .05) v = 0; });
    inter(x, z + 1.5, 'Girar la ruleta', () => { v = 14; for (let i = 0; i < 14; i++) setTimeout(() => SFX.type(), i * (60 + i * 18)); }); }
  // camerinos: la bocina del payaso
  { const x = 69.5, z = 22.6; const b = sph(.1, new THREE.MeshStandardMaterial({ color: '#c02020' }), x, .9, z); const h = new THREE.Mesh(new THREE.ConeGeometry(.08, .3, 12, 1, true), goldM); h.position.set(x - .2, .9, z); h.rotation.z = Math.PI / 2; R.root.add(h);
    inter(x - 1.1, z, 'Tocar la bocina', () => { SFX.note(50); setTimeout(() => SFX.note(50), 250); setTimeout(() => SFX.laugh?.({ x: 60, y: 1.4, z: 30 }), 1400); }); }
  // casa del terror: la palanca suelta el grito
  { const x = 55.3, z = 51.6; rbox(.3, .6, .2, .03, M.iron, x, 1.2, z); const lev = dyn(group(x, z)); lev.position.y = 1.2; box(.04, .35, .04, M.steel, 0, .18, .1, { parent: lev }); sph(.05, new THREE.MeshStandardMaterial({ color: '#c01010' }), 0, .36, .1, { parent: lev });
    let t0 = 0; anim(() => { const e = t0 ? (performance.now() - t0) / 1000 : 99; lev.rotation.x = e < 3 ? -1 : 0; });
    inter(x, z - 1, 'Tirar de la palanca', () => { t0 = performance.now(); SFX.creak({ x, y: 1, z }); setTimeout(() => SFX.scream({ x: 62, y: 2, z: 42 }), 700); }); }
  // caravanas: llamar a la puerta
  inter(31, 52.4, 'Llamar a la caravana', () => { SFX.knock({ x: 31, y: 1.5, z: 53 }); setTimeout(() => SFX.creak({ x: 31, y: 1.5, z: 54 }), 1600); setTimeout(() => SFX.steps?.({ x: 31, y: 1, z: 55 }), 2400); });
  // generador: arrancarlo (se oye y las bombillas parpadean)
  { const x = 47, z = 51.2; const bl = dyn(sph(.09, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffcc40', emissiveIntensity: 2 }), 47, 2.5, 55)); let t0 = 0;
    anim(t => { const e = t0 ? (performance.now() - t0) / 1000 : 99; bl.material.emissiveIntensity = e < 3 ? (Math.sin(t * 35) > 0 ? 3 : .1) : 2; });
    inter(x, z, 'Arrancar el generador', () => { t0 = performance.now(); SFX.buzz(); setTimeout(() => SFX.buzz(), 500); setTimeout(() => SFX.vent?.(), 900); }); }
  // jaulas: golpear la jaula del león… algo gruñe
  inter(8.4, 43.6, 'Golpear la jaula', () => { SFX.slam({ x: 10.5, y: 1.2, z: 45 }); setTimeout(() => { SFX.note(26); SFX.note(27); }, 700); });
}

// los objetos pequeños no dan sombra (la sombra del farol se dibuja 6 veces: así no hay lag)
function sinSombraPequenos(from) { const kids = R.root.children.slice(from); kids.forEach(k => k.traverse(o => { if (!o.isMesh || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = Math.max(o.scale.x, o.scale.y, o.scale.z); if (o.geometry.boundingSphere.radius * s < .6) o.castShadow = false; })); }
