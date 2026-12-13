// =====================================================================
// Núcleo para construir mapas: ayudantes de modelado y listas compartidas
// =====================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { scene, M, softDot, webTex, portrait, rep, rnd, FLOORS } from './gfx.js';
import { WALL_H_DEFAULT } from './const.js';

// R.root = grupo donde se agrega todo · R.owner = 'map' o 'lobby' (para poder borrar el mapa)
export const R = { root: scene, owner: 'map', H: WALL_H_DEFAULT };
export const colliders = [], anchors = [], flames = [], fires = [], animated = [], wallBoxes = [], segs = [], lockPanels = [], scarePts = [], ambSpots = [], interactables = [];
// objetos con los que se puede interactuar (tecla de usar): solo se ven/oyen en tu pantalla
export const inter = (x, z, label, fn, r = 1.7) => interactables.push(tag({ x, z, label, fn, r, cd: 0 }));
export const tag = o => (o.owner = R.owner, o);
export const addCol = (x0, z0, x1, z1) => { const c = tag({ x0, z0, x1, z1 }); colliders.push(c); return c; };
export function mesh(g, mat, x, y, z, { cast = true, recv = true, parent = R.root } = {}) { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = recv; parent.add(o); return o; }
export const box = (w, h, d, mat, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
export const rbox = (w, h, d, r, mat, x, y, z, o) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z, o);
export const cyl = (rt, rb, h, mat, x, y, z, seg = 20, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, o);
export const sph = (r, mat, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 16, 12), mat, x, y, z, o);
export const group = (x, z, ry = 0, parent = R.root) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); g.updateMatrixWorld(true); return g; };
export const wpos = (g, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
export const flameMat = new THREE.SpriteMaterial({ map: softDot, color: '#ffb25a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const coreMat = new THREE.SpriteMaterial({ map: softDot, color: '#fff3c4', blending: THREE.AdditiveBlending, depthWrite: false });
export function candle(x, y, z, h = .22, parent = R.root) {
  if (h > 0) cyl(.035, .04, h, M.wax, x, y + h / 2, z, 10, { cast: false, parent });
  const f = new THREE.Sprite(flameMat); f.position.set(x, y + h + .06, z); f.scale.set(.12, .2, 1); parent.add(f);
  const c = new THREE.Sprite(coreMat); c.scale.set(.05, .09, 1); c.position.copy(f.position); parent.add(c);
  flames.push(tag({ f, c, s: Math.random() * 100 }));
}
export function bulb(x, y, z, color, size = .18, parent = R.root) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s); flames.push(tag({ f: s, c: s, s: Math.random() * 100, bulb: true })); return s; }
// luz de ambiente (se reparte entre las luces reales más cercanas)
export const light = (x, y, z, color, intensity = 14, dist = 11, flick = .1, opts = {}) => anchors.push(tag({ x, y, z, color: new THREE.Color(color), intensity, dist, flick, always: !!opts.always, fluo: !!opts.fluo, seed: Math.random() * 99 }));
export const anim = fn => animated.push(tag({ fn }));
export const scare = (x, z, kind = 'figura') => scarePts.push(tag({ x, z, kind }));

// ---------------- muebles comunes ----------------
export function painting(x, z, ry, w = 1.1, h = 1.4, y = 1.95, seed = 0) { const g = group(x, z, ry); mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: portrait(seed), roughness: .6 }), 0, y, .04, { parent: g, cast: false }); box(w + .16, h + .16, .05, M.gold, 0, y, .01, { parent: g, cast: false }); if (seed % 5 === 0) scare(x + Math.sin(ry) * 1.2, z + Math.cos(ry) * 1.2, 'ojos'); return g; }
export function shelf(x, z, w, d, h = 3) {
  const along = w > d, bm = rep(M.books.map, Math.max(w, d) / 2, h / 2.4), front = new THREE.MeshStandardMaterial({ map: bm, roughness: .8 });
  mesh(new THREE.BoxGeometry(w, h, d), along ? [M.darkWood, M.darkWood, M.darkWood, M.darkWood, front, front] : [front, front, M.darkWood, M.darkWood, M.darkWood, M.darkWood], x, h / 2, z);
  addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
}
export function table(x, z, w, d, h = .82, top = M.wood, legs = M.darkWood) {
  rbox(w, .08, d, .02, top, x, h, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.08, h, .08, legs, x + sx * (w / 2 - .15), h / 2, z + sz * (d / 2 - .15));
  addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
}
export function chair(x, z, ry, mat = M.velvetRed, frame = M.darkWood) { const g = group(x, z, ry); rbox(.5, .08, .5, .03, mat, 0, .48, 0, { parent: g }); rbox(.5, .75, .07, .03, frame, 0, .88, -.22, { parent: g }); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) box(.05, .46, .05, frame, a, .23, b, { parent: g }); return g; }
export function armchair(x, z, ry, mat = M.velvetGreen) { const g = group(x, z, ry); rbox(1, .4, .9, .08, mat, 0, .35, 0, { parent: g }); rbox(1, 1.05, .22, .1, mat, 0, .85, -.4, { parent: g }); for (const a of [-1, 1]) rbox(.2, .3, .9, .08, mat, a * .5, .65, 0, { parent: g }); addCol(x - .55, z - .55, x + .55, z + .55); }
export function rug(x, z, w, d, mat) { mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat, x, .012, z, { cast: false }); }
export function sconce(x, z, ry, color = '#ffad66') { const g = group(x, z, ry); box(.16, .26, .1, M.iron, 0, 2.3, .06, { parent: g }); candle(0, 2.15, .2, .14, g); const p = wpos(g, 0, 2.4, .35); light(p.x, 2.4, p.z, color, 6, 7, .25); }
export function barrel(x, z, lying = true) { const b = cyl(.42, .42, 1, M.barrel, x, lying ? .42 : .5, z, 18); if (lying) b.rotation.z = Math.PI / 2; for (const o of [-.32, .32]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.43, .025, 6, 24), M.iron); if (lying) { r.rotation.y = Math.PI / 2; r.position.set(x + o, .42, z); } else { r.rotation.x = Math.PI / 2; r.position.set(x, .5 + o, z); } R.root.add(r); } }
export function web(x, z, ry, y = R.H - .6) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: webTex, transparent: true, depthWrite: false, opacity: .45, side: THREE.DoubleSide })); w.position.set(x, y, z); w.rotation.y = ry; R.root.add(w); }
export function plant(x, z, s = 1, dead = false) { cyl(.22 * s, .16 * s, .35 * s, M.clay, x, .175 * s, z, 12); for (let i = 0; i < 6; i++) { const l = mesh(new THREE.SphereGeometry(.18 * s, 8, 6), dead ? M.deadLeaf : M.leaf, x + rnd(-.15, .15) * s, .45 * s + rnd(0, .3) * s, z + rnd(-.15, .15) * s); l.scale.set(1, rnd(.6, 1.4), 1); } }
export function bust(x, z) { rbox(.7, 1.15, .7, .03, M.marble, x, .575, z); const b = mesh(new THREE.SphereGeometry(.26, 16, 12), M.marble, x, 1.5, z); b.scale.set(.9, 1.15, .9); rbox(.6, .22, .35, .05, M.marble, x, 1.25, z); addCol(x - .38, z - .38, x + .38, z + .38); }
export function armor(x, z, ry = 0) { const g = group(x, z, ry); cyl(.2, .26, .9, M.steel, 0, .95, 0, 14, { parent: g }); cyl(.28, .28, .2, M.iron, 0, .1, 0, 14, { parent: g }); const h = mesh(new THREE.SphereGeometry(.2, 16, 12), M.steel, 0, 1.65, 0, { parent: g }); h.scale.y = 1.2; box(.24, .03, .02, M.black, 0, 1.67, .19, { parent: g, cast: false }); cyl(.018, .018, 2.4, M.iron, .32, 1.2, 0, 6, { parent: g }); box(.3, .45, .02, M.steel, .32, 2.35, 0, { parent: g }); addCol(x - .35, z - .35, x + .35, z + .35); }
export function clock(x, z, ry) { const g = group(x, z, ry); rbox(.8, 2.4, .5, .04, M.darkWood, 0, 1.2, 0, { parent: g }); mesh(new THREE.CircleGeometry(.26, 24), new THREE.MeshStandardMaterial({ color: '#e8dcc0', emissive: '#3a3020' }), 0, 2.05, .26, { parent: g, cast: false }); const pend = box(.05, .7, .03, M.gold, 0, 1.15, .26, { parent: g, cast: false }); pend.geometry.translate(0, -.3, 0); pend.position.y = 1.5; pend.userData.dynamic = true; anim(t => pend.rotation.z = Math.sin(t * 2.2) * .3); addCol(x - .45, z - .45, x + .45, z + .45); }
export function fireplace(x, z, ry) {
  const g = group(x, z, ry); box(3.2, 1.5, .7, M.stone, 0, .75, .35, { parent: g }); box(1.6, 1.0, .1, M.black, 0, .5, .71, { parent: g, cast: false }); box(3.5, .14, .9, M.marble, 0, 1.55, .4, { parent: g }); box(2.4, 2.1, .4, M.stone, 0, 2.6, .2, { parent: g });
  for (const s of [-1, 1]) candle(s * 1.3, 1.62, .5, .3, g);
  const p = wpos(g, 0, .5, .9); fires.push(tag({ x: p.x, y: .5, z: p.z })); light(p.x, .8, p.z, '#ff6a1f', 14, 8, .3, { always: true });
  const hw = Math.abs(Math.cos(ry)) * 1.75 + Math.abs(Math.sin(ry)) * .45, hd = Math.abs(Math.sin(ry)) * 1.75 + Math.abs(Math.cos(ry)) * .45, c = wpos(g, 0, 0, .35); addCol(c.x - hw, c.z - hd, c.x + hw, c.z + hd);
  mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshStandardMaterial({ map: portrait(7), roughness: .6 }), 0, 2.6, .42, { parent: g, cast: false }); box(1.36, 1.66, .04, M.gold, 0, 2.6, .4, { parent: g, cast: false });
}
export const blood = (x, z, s = 1, rot = 0) => { const m = mesh(new THREE.CircleGeometry(.6 * s, 18).rotateX(-Math.PI / 2), bloodMat, x, .013, z, { cast: false }); m.rotation.y = rot; m.scale.set(1, 1, rnd(.5, 1)); };
export const bloodMat = new THREE.MeshStandardMaterial({ color: '#3a0408', roughness: .25, transparent: true, opacity: .85, depthWrite: false });
export { THREE, M, rnd, rep, FLOORS };
