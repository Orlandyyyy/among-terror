// =====================================================================
// Construcción del mundo: mapas (se cambian al empezar la partida) + sala de espera
// =====================================================================
import * as THREE from 'three';
import { hd, hdDrop, isHD } from './hd.js';
import { buildSecurity } from './world-security.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene, M, FLOORS, damask, panelTex, ceilTex, softDot, rep, rnd, tex, tileWall, paddedTex, tentTex, woodWallTex, brickTex, concreteTex, fenceTex } from './gfx.js';
import { MAP, setMap, buildWalls, LOBBY, doorRooms } from './map.js';
import { R, colliders, anchors, flames, fires, animated, wallBoxes, segs, lockPanels, scarePts, interactables, mesh, box, rbox, cyl, group, candle, light, addCol, tag } from './wcore.js';
import { dressMansion } from './world-mansion.js';
import { dressHospital } from './world-hospital.js';
import { dressCirco } from './world-circo.js';
import { buildLobby } from './world-lobby.js';
export { colliders, anchors, flames, fires, animated, segs, lockPanels, scarePts, interactables };
// hojas de las puertas (abiertas; los sustos las cierran y las abren)
export const doorLeaves = [];

export const taskMarkers = {};
export let mapRoot = null, lobbyRoot = null, builtMap = null;

// ------------- Shaders: lluvia en ventanas y vitrales -------------
export const rainMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, flash: { value: 0 } }, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float t,flash; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){
      vec3 sky=mix(vec3(.01,.015,.04),vec3(.05,.07,.15),vUv.y); float r=0.;
      for(int i=0;i<3;i++){ float fi=float(i); vec2 uv=vUv*vec2(26.+fi*14.,3.); float col=floor(uv.x); float sp=1.4+h(vec2(col,fi))*1.6;
        float y=fract(uv.y*.6+t*sp+h(vec2(col,fi+3.))); r+=smoothstep(.0,.04,fract(uv.x)-.45)*smoothstep(.1,.06,fract(uv.x)-.45)*smoothstep(.0,.25,y)*smoothstep(.55,.25,y)*.35; }
      float trees=step(vUv.y,.22+.08*sin(vUv.x*9.)+.05*sin(vUv.x*23.));
      vec3 c=sky+r*vec3(.35,.45,.7)+flash*vec3(.7,.8,1.)*(1.-trees*.9); c*=1.-trees*.85;
      gl_FragColor=vec4(c*1.4,1.);
    }` });
const stainedMat = new THREE.ShaderMaterial({
  uniforms: { flash: rainMat.uniforms.flash }, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float flash; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec2 g=vUv*vec2(4.,7.); vec2 id=floor(g); vec2 f=fract(g); float lead=step(.08,f.x)*step(.08,f.y);
      int k=int(h(id)*4.); vec3 c=k==0?vec3(.6,.05,.08):k==1?vec3(.08,.15,.6):k==2?vec3(.7,.55,.1):vec3(.1,.4,.2);
      gl_FragColor=vec4(c*lead*(.55+flash*1.5),1.); }` });
const warmWin = new THREE.MeshBasicMaterial({ fog: false, map: tex(128, 160, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .6, 5, w / 2, h / 2, 110); gr.addColorStop(0, '#d9893a'); gr.addColorStop(1, '#5a2a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#1a0a06'; g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, h * .45, w, 6); g.fillStyle = 'rgba(40,5,10,.85)'; g.fillRect(0, 0, 22, h); g.fillRect(w - 22, 0, 22, h); g.strokeStyle = '#120806'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); }) });

// ------------- materiales de pared por sala -------------
const T = .3;
const cache = {};
// un material por tipo de pared (no uno por cada trozo): el tamaño de la textura va en las UV de la geometría
const WALL_TILE = { tile: [2.6, 3.3], padded: [1.6, 1.6], tent: [2.4, 0], wood: [2.4, 2.4], brick: [2, 2], mirror: [1, 1], damask: [1.6, 1.6], ext: [2.4, 2.4] };
const wallTile = room => WALL_TILE[!room ? 'ext' : room.wall in WALL_TILE ? room.wall : 'damask'];
function wallMaterial(room) {
  const k = (room ? room.id : 'ext') + ':' + MAP.id;
  if (cache[k]) return wallHD(cache[k], room);
  let m;
  if (!room) m = new THREE.MeshStandardMaterial({ map: rep(MAP.id === 'mansion' ? FLOORS.stone.map : MAP.id === 'circo' ? woodWallTex : concreteTex, 1, 1), color: MAP.id === 'mansion' ? '#6a645e' : '#888', roughness: .95 });
  else switch (room.wall) {
    case 'tile': m = new THREE.MeshStandardMaterial({ map: rep(room._tex ||= tileWall(...room.tile), 1, 1), roughness: .55 }); break;
    case 'padded': m = new THREE.MeshStandardMaterial({ map: rep(paddedTex, 1, 1), roughness: .9 }); break;
    case 'tent': m = new THREE.MeshStandardMaterial({ map: rep(tentTex, 1, 1), roughness: .9, side: THREE.DoubleSide }); break;
    case 'wood': m = new THREE.MeshStandardMaterial({ map: rep(woodWallTex, 1, 1), roughness: .85 }); break;
    case 'brick': m = new THREE.MeshStandardMaterial({ map: rep(brickTex, 1, 1), roughness: .95 }); break;
    case 'mirror': m = new THREE.MeshPhysicalMaterial({ color: '#7f8a90', metalness: 1, roughness: .08, clearcoat: 1 }); break;
    default: m = new THREE.MeshStandardMaterial({ map: rep(room._tex ||= damask(room.paper[0], room.paper[1]), 1, 1), roughness: .8 });
  }
  return wallHD(cache[k] = m, room);
}
// escala las UV de una cara de una caja (BoxGeometry: 4 vértices por cara)
function scaleFaceUV(geo, face, su, sv) { const uv = geo.attributes.uv; for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; }
// versión HD de cada tipo de pared
function wallHD(m, room) {
  if (!room) return hd(m, MAP.id === 'mansion' ? 'stone' : MAP.id === 'circo' ? 'woodwall' : 'concrete', 1, 1);
  switch (room.wall) {
    case 'tile': return hd(m, 'plastertile', 1, 1, { tileTint: room.tile });
    case 'padded': return hd(m, 'padded', 1, 1);
    case 'tent': return hd(m, 'tent', 1, 1);
    case 'wood': return hd(m, 'woodwall', 1, 1);
    case 'brick': return hd(m, 'brick', 1, 1);
    case 'mirror': return m;
    default: return hd(m, 'damask', 1, 1, { tint: new THREE.Color(room.paper[0]).multiplyScalar(1.25), normal: .8 });
  }
}
const wainCache = {};
const wainMat = len => wainCache[Math.round(len)] ||= new THREE.MeshStandardMaterial({ map: rep(panelTex, len / 2, 1), roughness: .55 });
const fenceMat = len => new THREE.MeshStandardMaterial({ map: rep(fenceTex, len / 4, 1), roughness: .95, side: THREE.DoubleSide });

function buildWallsAll() {
  const H = MAP.WALL_H;
  for (const w of buildWalls(MAP)) {
    const len = w.to - w.from + T, mid = (w.from + w.to) / 2, along = w.axis === 'z';
    const rA = w.a >= 0 ? MAP.ROOMS[w.a] : null, rB = w.b >= 0 ? MAP.ROOMS[w.b] : null;
    const hh = w.kind === 'fence' ? 2.6 : Math.max(rA && !rA.open ? rA.H || H : 0, rB && !rB.open ? rB.H || H : 0, H);
    const sx = along ? len : T, sz = along ? T : len, cx = along ? mid : w.at, cz = along ? w.at : mid;
    if (w.kind === 'fence') {
      const fm = fenceMat(len); mesh(new THREE.BoxGeometry(along ? len : .14, hh, along ? .14 : len), fm, cx, hh / 2, cz);
      for (let k = 0; k <= len; k += 3) box(.2, hh + .3, .2, M.darkWood, along ? w.from + k : cx, (hh + .3) / 2, along ? cz : w.from + k, { cast: false });
    } else {
      const ext = (r, other) => !r || r.open ? (other && other.wall === 'tent' ? other : null) : r; // la cara exterior de una carpa sigue siendo lona
      const eA = ext(rA, rB), eB = ext(rB, rA), mA = wallMaterial(eA), mB = wallMaterial(eB);
      const mats = along ? [M.wallTop, M.wallTop, M.wallTop, M.wallTop, mB, mA] : [mB, mA, M.wallTop, M.wallTop, M.wallTop, M.wallTop];
      const wg = new THREE.BoxGeometry(sx, hh, sz);
      for (const [face, r] of along ? [[4, eB], [5, eA]] : [[0, eB], [1, eA]]) { const [tu, tv] = wallTile(r); scaleFaceUV(wg, face, len / tu, tv ? hh / tv : 1); }
      mesh(wg, mats, cx, hh / 2, cz);
      // zócalo y molduras (solo paredes con papel tapiz)
      for (const [side, r] of [[-1, rA], [1, rB]]) {
        if (!r || r.open || (r.wall && r.wall !== 'damask')) continue;
        const off = side * (T / 2 + .025), px = along ? cx : cx + off, pz = along ? cz + off : cz, wm = wainMat(len);
        mesh(new THREE.BoxGeometry(along ? len - .02 : .05, 1.05, along ? .05 : len - .02), along ? [M.darkWood, M.darkWood, M.darkWood, M.darkWood, wm, wm] : [wm, wm, M.darkWood, M.darkWood, M.darkWood, M.darkWood], px, .525, pz, { cast: false });
        mesh(new THREE.BoxGeometry(along ? len - .02 : .09, .05, along ? .09 : len - .02), M.gold, px, 1.07, pz, { cast: false });
        mesh(new THREE.BoxGeometry(along ? len - .02 : .16, .16, along ? .16 : len - .02), M.darkWood, px, hh - .08, pz, { cast: false });
      }
      // ventanas en paredes que dan al exterior
      if ((w.a < 0) !== (w.b < 0) && len > 3.2 && MAP.id !== 'circo') {
        const inSide = w.a < 0 ? 1 : -1, room = w.a < 0 ? rB : rA, n = Math.floor((len - 1) / 5.5);
        for (let i = 0; i < n; i++) { const t = w.from + (len - T) * (i + .5) / n; windowAt(along ? t : w.at, along ? w.at : t, along, inSide, room); }
      }
    }
    const c = addCol(cx - (along ? len : T) / 2, cz - (along ? T : len) / 2, cx + (along ? len : T) / 2, cz + (along ? T : len) / 2); wallBoxes.push(c);
  }
  // marcos de puertas + hojas que se cierran con el sabotaje
  const frameM = MAP.id === 'hospital' ? M.steel : M.darkWood, panelM = MAP.id === 'hospital' ? new THREE.MeshStandardMaterial({ color: '#5a6660', metalness: .6, roughness: .5 }) : M.darkWood;
  MAP.DOORS.forEach(([axis, at, a, b], i) => {
    const mid = (a + b) / 2, len = b - a, along = axis === 'z', rs = doorRooms([axis, at, a, b]).map(r => r >= 0 ? MAP.ROOMS[r] : null);
    const hh = Math.max(...rs.map(r => r && !r.open ? r.H || MAP.WALL_H : MAP.WALL_H));
    box(along ? len : T, hh - 2.75, along ? T : len, frameM, along ? mid : at, (hh + 2.75) / 2, along ? at : mid, { cast: false });
    for (const s of [-1, 1]) box(along ? .18 : T + .14, 2.75, along ? T + .14 : .18, frameM, along ? mid + s * len / 2 : at, 1.375, along ? at : mid + s * len / 2, { cast: false });
    if (MAP.id === 'mansion') box(along ? len + .3 : T + .16, .14, along ? T + .16 : len + .3, M.gold, along ? mid : at, 2.8, along ? at : mid, { cast: false });
    const panel = box(along ? len : .1, 2.7, along ? .1 : len, panelM, along ? mid : at, 1.35, along ? at : mid); panel.visible = false; panel.userData.dynamic = true;
    const stripe = box(along ? len * .9 : .12, .25, along ? .12 : len * .9, new THREE.MeshBasicMaterial({ color: '#ff2030' }), along ? mid : at, 1.6, along ? at : mid, { cast: false }); stripe.visible = false; stripe.userData.dynamic = true;
    // hoja de la puerta con bisagra (abierta hacia un lado)
    { const hinge = new THREE.Group(); hinge.position.set(along ? mid - len / 2 + .05 : at, 0, along ? at : mid - len / 2 + .05); R.root.add(hinge);
      const lw = len - .1, leafM = MAP.id === 'hospital' ? panelM : M.darkWood;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(along ? lw : .06, 2.62, along ? .06 : lw), leafM); leaf.position.set(along ? lw / 2 : 0, 1.31, along ? 0 : lw / 2); leaf.castShadow = true; leaf.receiveShadow = true; hinge.add(leaf);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), M.gold); knob.position.set(along ? lw - .12 : .06, 1.05, along ? .06 : lw - .12); hinge.add(knob);
      if (MAP.id !== 'hospital') for (const k of [-1, 1]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(along ? lw * .36 : .07, .9, along ? .07 : lw * .36), M.darkWood); pn.position.set(along ? lw / 2 + k * lw * .22 : 0, 1.75, along ? 0 : lw / 2 + k * lw * .22); hinge.add(pn); }
      else { const w = new THREE.Mesh(new THREE.BoxGeometry(along ? lw * .4 : .07, .35, along ? .07 : lw * .4), new THREE.MeshStandardMaterial({ color: '#203028', roughness: .1, metalness: .2 })); w.position.set(along ? lw / 2 : 0, 1.85, along ? 0 : lw / 2); hinge.add(w); }
      const side = i % 2 ? 1 : -1, open = side * (Math.PI / 2 - .12), closed = 0;
      hinge.rotation.y = open; hinge.userData.dynamic = true;
      const cx = along ? mid : at, cz = along ? at : mid;
      doorLeaves.push({ i, hinge, open, closed, cur: open, target: open, x: cx, z: cz, col: { x0: (along ? mid - len / 2 : at - .08), z0: (along ? at - .08 : mid - len / 2), x1: (along ? mid + len / 2 : at + .08), z1: (along ? at + .08 : mid + len / 2), owner: 'map' }, shut: false });
    }
    lockPanels[i] = { panel, stripe, col: { x0: (along ? mid - len / 2 : at - .1), z0: (along ? at - .1 : mid - len / 2), x1: (along ? mid + len / 2 : at + .1), z1: (along ? at + .1 : mid + len / 2) }, locked: false };
  });
  for (const c of wallBoxes) segs.push([c.x0, c.z0, c.x1, c.z0], [c.x1, c.z0, c.x1, c.z1], [c.x1, c.z1, c.x0, c.z1], [c.x0, c.z1, c.x0, c.z0]);
}
function windowAt(x, z, along, inSide, room) {
  const wx = 1.5, y0 = .95, y1 = 2.75, cy = (y0 + y1) / 2;
  const g = group(x, z, along ? (inSide > 0 ? 0 : Math.PI) : (inSide > 0 ? Math.PI / 2 : -Math.PI / 2));
  mesh(new THREE.PlaneGeometry(wx, y1 - y0), room.stained ? stainedMat : rainMat, 0, cy, T / 2 + .01, { cast: false, recv: false, parent: g });
  const fm = MAP.id === 'hospital' ? M.steel : M.darkWood;
  for (const s of [-1, 1]) box(.1, y1 - y0 + .2, .12, fm, s * wx / 2, cy, T / 2 + .05, { parent: g, cast: false });
  box(wx + .25, .12, .22, fm, 0, y0, T / 2 + .08, { parent: g, cast: false }); box(wx + .2, .1, .14, fm, 0, y1, T / 2 + .05, { parent: g, cast: false });
  if (MAP.id === 'hospital') for (let i = 1; i < 6; i++) cyl(.015, .015, y1 - y0, M.iron, -wx / 2 + i * wx / 6, cy, T / 2 + .08, 6, { parent: g, cast: false }); // barrotes
  else { box(.04, y1 - y0, .05, fm, 0, cy, T / 2 + .03, { parent: g, cast: false }); box(wx, .04, .05, fm, 0, 2.05, T / 2 + .03, { parent: g, cast: false }); }
  if (!room.stained && MAP.id === 'mansion') for (const s of [-1, 1]) {
    const cg = new THREE.PlaneGeometry(.6, 2.9, 8, 1), p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 18) * .05);
    cg.computeVertexNormals(); const c = mesh(cg, M.velvetRed, s * (wx / 2 + .25), 1.75, T / 2 + .15, { parent: g }); c.material.side = THREE.DoubleSide;
  }
  mesh(new THREE.PlaneGeometry(wx, y1 - y0), warmWin, 0, cy, -T / 2 - .01, { cast: false, recv: false, parent: g }).rotation.y = Math.PI;
}
const uvScale = (g, su, sv) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return g; };
function buildFloors() {
  MAP.ROOMS.forEach(r => {
    const F = FLOORS[r.floor] || FLOORS.wood;
    for (const [x0, z0, x1, z1] of r.rects) {
      const w = x1 - x0, d = z1 - z0;
      // un material por tipo de piso; el tamaño de la textura va en las UV (antes era un material por rectángulo)
      const fk = 'floor:' + r.floor + ':' + MAP.id;
      const m = hd(cache[fk] ||= new THREE.MeshStandardMaterial({ map: rep(F.map, 1, 1), roughness: F.rough, metalness: F.metal || 0, ...(F.bump ? { bumpMap: rep(F.bump, 1, 1), bumpScale: 1.5 } : {}) }), FLOORS[r.floor] ? r.floor : 'wood', 1, 1);
      mesh(uvScale(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), w / F.rep, d / F.rep), m, x0 + w / 2, 0, z0 + d / 2, { cast: false });
      if (!r.open && !(r.H > MAP.WALL_H)) {
        const ct = MAP.id === 'mansion' ? ceilTex : concreteTex;
        const cm = hd(cache['ceil:' + MAP.id] ||= new THREE.MeshStandardMaterial({ map: rep(ct, 1, 1), roughness: .9, color: MAP.id === 'mansion' ? '#fff' : '#777' }), MAP.id === 'mansion' ? 'ceiling' : 'concrete', 1, 1);
        mesh(uvScale(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), w / 3, d / 3), cm, x0 + w / 2, r.H || MAP.WALL_H, z0 + d / 2, { cast: false });
      }
    }
  });
  mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), M.grass, MAP.W / 2, -.02, MAP.H / 2, { cast: false });
}
// marcadores de misiones y pasadizos
const markGeo = new THREE.OctahedronGeometry(.13), markMat = new THREE.MeshBasicMaterial({ color: '#ffd84a', fog: false });
const ringGeo = new THREE.RingGeometry(.5, .62, 32).rotateX(-Math.PI / 2), ringMat = new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .55, depthWrite: false, fog: false });
function markers() {
  for (const k in taskMarkers) delete taskMarkers[k];
  for (const [id, t] of Object.entries(MAP.TASKS)) {
    const g = new THREE.Group(); g.position.set(t.x, 0, t.z);
    const d = new THREE.Mesh(markGeo, markMat); d.position.y = 2.15; d.scale.y = 1.6; g.add(d);
    const r = new THREE.Mesh(ringGeo, ringMat); r.position.y = .02; g.add(r);
    g.visible = false; mapRoot.add(g); taskMarkers[id] = g;
  }
  const grate = new THREE.MeshStandardMaterial({ color: '#1a1a1c', metalness: .8, roughness: .5 });
  for (const v of MAP.VENTS) { box(1, .04, .8, grate, v.x, .02, v.z, { cast: false }); for (let i = 0; i < 6; i++) box(.05, .05, .7, M.iron, v.x - .4 + i * .16, .045, v.z, { cast: false }); }
}
// fuego del sabotaje (partículas)
export const fireFx = (() => {
  const N = 220, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), c = new Float32Array(N * 3), life = new Float32Array(N), home = new Uint8Array(N);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .7, map: softDot, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  for (let i = 0; i < N; i++) { life[i] = Math.random(); home[i] = i % 2; }
  return { pts, p, c, life, home, N, on: [false, false] };
})();

// polvo y lluvia exterior
export const dust = (() => { const N = 900, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .03, map: softDot, color: '#ffe2b8', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pts); return { pts, p, N }; })();
export const rain = (() => { const N = 1500, g = new THREE.BufferGeometry(), p = new Float32Array(N * 6); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#8090b0', transparent: true, opacity: .35 })); l.frustumCulled = false; scene.add(l); for (let i = 0; i < N; i++) { const x = rnd(-20, 20), y = rnd(0, 14), z = rnd(-20, 20); p.set([x, y, z, x + .04, y - .5, z + .02], i * 6); } return { l, p, N }; })();
export const sky = (() => {
  const g = new THREE.Group(); scene.add(g);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 12), new THREE.MeshBasicMaterial({ color: '#05060e', side: THREE.BackSide, fog: false })); g.add(dome);
  const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = rnd(0, 6.28), b = rnd(.15, 1.4), r = 100; sp.set([Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); g.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: .5, color: '#cfd8ff', fog: false, transparent: true, opacity: .7 })));
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: '#dfe6ff', fog: false })); moon.scale.setScalar(14); moon.position.set(-30, 60, 70); g.add(moon);
  return g;
})();

// Une los objetos estáticos con el mismo material (miles de piezas → pocas llamadas de dibujo)
// el vidrio con 'transmission' obliga a dibujar TODA la escena dos veces por fotograma: se cambia por vidrio transparente normal (se ve casi igual)
function noTransmission(root) { root.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity < 1 ? m.opacity : .45, .55); m.depthWrite = false; m.needsUpdate = true; } }); }
const CELL = 20;
export const chunks = [];
// oculta las zonas que ya están perdidas en la niebla (no se dibujan ni dan sombra)
const _v = new THREE.Vector3();
export const farSprites = [];
export function cullChunks(cam, far) {
  for (const o of farSprites) { if (!o.parent) continue; o.getWorldPosition(_v); const near = _v.distanceTo(cam.position) < 22; if (!near && o.visible) { o.visible = false; o.userData.ch = true; } else if (near && o.userData.ch) { o.visible = true; o.userData.ch = false; } }
  for (const m of chunks) { if (!m.parent) continue; const bs = m.geometry.boundingSphere; _v.copy(bs.center).applyMatrix4(m.matrixWorld); m.visible = _v.distanceTo(cam.position) - bs.radius < far; } }
// materiales iguales (mismo color, texturas, etc.) se tratan como uno solo → muchas menos llamadas de dibujo
const matSig = new Map(), keepMat = new Set();
// el color de cada pieza pasa a los vértices: piezas que solo cambian de color comparten material
function canon(m) {
  if (keepMat.has(m) || isHD(m) || m.userData.tile || m.onBeforeCompile.toString() !== THREE.Material.prototype.onBeforeCompile.toString() || Object.keys(m.userData).length || m.vertexColors || !m.color || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial)) return { mat: m };
  const h = c => c ? c.getHex() : '', u = t => t ? t.uuid : '';
  const k = [m.type, h(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, u(m.map), u(m.normalMap), u(m.roughnessMap), u(m.bumpMap), m.bumpScale, u(m.emissiveMap), u(m.alphaMap), m.side, m.flatShading, m.fog, m.clearcoat, m.clearcoatRoughness, m.sheen, h(m.sheenColor), m.sheenRoughness, m.transmission, m.thickness, m.ior, m.envMapIntensity, m.alphaTest, m.opacity, m.depthWrite, m.polygonOffset, m.polygonOffsetFactor, m.toneMapped, m.wireframe].join('|');
  if (!matSig.has(k)) { const c = m.clone(); c.color.set(1, 1, 1); c.vertexColors = true; matSig.set(k, c); }
  return { mat: matSig.get(k), color: m.color };
}
// una parte de una geometría con varios materiales
function subGeo(geo, grp) {
  if (geo.index) { const g = geo.clone(); g.setIndex(Array.from(geo.index.array.slice(grp.start, grp.start + grp.count))); g.clearGroups(); return g.toNonIndexed(); }
  const g = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(geo.attributes)) g.setAttribute(n, new THREE.BufferAttribute(a.array.slice(grp.start * a.itemSize, (grp.start + grp.count) * a.itemSize), a.itemSize, a.normalized));
  return g;
}
function mergeStatic(root) {
  const skip = new Set(Object.values(taskMarkers)), groups = new Map(), victims = [];
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  // materiales que también usan objetos que se mueven o cambian: no se juntan con otros
  root.traverse(o => { if (!o.material) return; let dyn = !!o.userData.dynamic; for (let p = o.parent; p && !dyn; p = p.parent) if (skip.has(p) || p.userData.dynamic) dyn = true; if (dyn || o.userData.fluo || o.isSprite || o.isInstancedMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => keepMat.add(m)); });
  const add = (o, geo, mat) => {
    if (mat.transparent) return false;
    const cn = canon(mat); mat = cn.mat;
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (cn.color) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = cn.color.r; a[i * 3 + 1] = cn.color.g; a[i * 3 + 2] = cn.color.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    // por zonas: así la cámara y la sombra del farol solo dibujan lo que tienen cerca
    g.computeBoundingBox(); const bb = g.boundingBox, bc = bb.getCenter(new THREE.Vector3()), big = bb.max.x - bb.min.x > CELL * 1.5 || bb.max.z - bb.min.z > CELL * 1.5;
    const k = mat.uuid + '|' + (big ? 'big' : Math.floor(bc.x / CELL) + ',' + Math.floor(bc.z / CELL)) + (o.castShadow ? '|s' : '|n'); // lo que no da sombra va aparte
    if (!groups.has(k)) groups.set(k, { mat, cast: false, recv: true, geos: [] });
    const gr = groups.get(k); gr.cast ||= o.castShadow; gr.geos.push(g); return true;
  };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.dynamic) return;
    for (let p = o.parent; p; p = p.parent) { if (skip.has(p) || p.userData.dynamic) return; }
    if (Array.isArray(o.material)) {
      if (o.material.some(m => m.transparent) || !o.geometry.groups.length) return;
      o.geometry.groups.forEach(grp => add(o, subGeo(o.geometry, grp), o.material[grp.materialIndex]));
      victims.push(o); return;
    }
    if (o.material.transparent) return;
    if (add(o, o.geometry, o.material)) victims.push(o);
  });
  victims.forEach(o => o.parent.remove(o));
  for (const { mat, cast, recv, geos } of groups.values()) for (let i = 0; i < geos.length; i += 600) { const mg = mergeGeometries(geos.slice(i, i + 600), false); if (!mg) continue; const m = new THREE.Mesh(mg, mat); m.castShadow = cast; m.receiveShadow = recv; m.matrixAutoUpdate = false; m.updateMatrix(); mg.computeBoundingSphere(); m.userData.chunk = true; root.add(m); chunks.push(m); }
  const fl = new Set(); flames.forEach(f => { fl.add(f.f); fl.add(f.c); });
  root.traverse(o => { if (o.isSprite && !fl.has(o)) farSprites.push(o); });
  matSig.clear(); keepMat.clear();
}
const purge = arr => { for (let i = arr.length - 1; i >= 0; i--) if (arr[i].owner === 'map') arr.splice(i, 1); };
export function clearMap() {
  if (!mapRoot) return;
  scene.remove(mapRoot);
  mapRoot.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  [colliders, anchors, flames, fires, animated, scarePts, interactables].forEach(purge);
  for (let i = chunks.length - 1; i >= 0; i--) if (!chunks[i].parent || chunks[i].parent === mapRoot) chunks.splice(i, 1);
  for (let i = farSprites.length - 1; i >= 0; i--) { let q = farSprites[i]; while (q.parent && q !== mapRoot) q = q.parent; if (q === mapRoot) farSprites.splice(i, 1); }
  wallBoxes.length = 0; segs.length = 0; lockPanels.length = 0; doorLeaves.length = 0;
  mapRoot = null; builtMap = null;
}
const DRESS = { mansion: dressMansion, hospital: dressHospital, circo: dressCirco };
export function buildMap(id) {
  if (builtMap === id) return;
  clearMap(); hdDrop('map'); setMap(id);
  mapRoot = new THREE.Group(); mapRoot.name = 'map:' + id; scene.add(mapRoot);
  R.root = mapRoot; R.owner = 'map'; R.H = MAP.WALL_H;
  hd(M.stone, 'stone', 2, 2); hd(M.path, 'stone', 3, 8);
  buildWallsAll(); buildFloors(); DRESS[id](); buildSecurity(); markers();
  noTransmission(mapRoot);
  mergeStatic(mapRoot);
  sky.visible = !!MAP.sky;
  builtMap = id; R.root = scene;
}
export function buildLobbyArea() {
  lobbyRoot = new THREE.Group(); lobbyRoot.name = 'lobby'; scene.add(lobbyRoot);
  R.root = lobbyRoot; R.owner = 'lobby'; buildLobby(); noTransmission(lobbyRoot); mergeStatic(lobbyRoot); R.root = scene; R.owner = 'map';
  for (let i = 0; i < dust.N; i++) dust.p.set([rnd(0, 72), rnd(.2, 3.4), rnd(0, 60)], i * 3);
}
