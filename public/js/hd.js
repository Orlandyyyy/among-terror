// =====================================================================
// Texturas HD (hechas desde cero con tools/gentex.py): color + relieve (normal) + rugosidad
// Bajo = 1K · Medio / Alto = 2K · Ultra = 4K. Una sola descarga; la calidad elige cuál se usa.
// Mientras cargan, se ve la textura anterior (no se queda nada en negro).
// =====================================================================
import * as THREE from 'three';
import { Q, onQuality, renderer } from './gfx.js';

const RES = { bajo: '1k', medio: '2k', alto: '2k', ultra: '4k' };
const ANISO = renderer.capabilities.getMaxAnisotropy();
const loader = new THREE.TextureLoader();
const base = new Map();   // 'nombre_k_res' -> Promise<Texture>
const users = new Map();  // material -> { name, rx, ry, owner, opt, clones[], res }
let off = new URLSearchParams(location.search).has('nohd'); // ?nohd = sin HD (para comparar)

export const hdRes = () => RES[Q.preset] || '2k';
const file = (name, k, res) => `tex/${name}_${k}_${k === 'r' && res === '4k' ? '2k' : res}.jpg`; // rugosidad máx 2K (casi no se nota y ahorra memoria)

function fetchTex(name, k, res) {
  // si falta una resolución (por ejemplo en la versión web) se usa la siguiente más pequeña
  const down = { '4k': '2k', '2k': '1k' }[res];
  return new Promise(ok => loader.load(file(name, k, res), t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(ANISO, res === '1k' ? 4 : 16);
    if (k === 'c') t.colorSpace = THREE.SRGBColorSpace;
    ok(t);
  }, undefined, () => down ? fetchTex(name, k, down).then(ok) : ok(null)));
}
function load(name, k, res) {
  const key = file(name, k, res);
  if (!base.has(key)) base.set(key, fetchTex(name, k, res));
  return base.get(key);
}

// Registra un material para que use la textura HD `name`, repetida rx × ry veces.
// opt: { normal: fuerza del relieve, rough: multiplicador de rugosidad, tint: color, tileTint: [arriba, abajo] }
export const isHD = m => users.has(m);
export function hd(mat, name, rx, ry, opt = {}) {
  if (!mat || off) return mat;
  const prev = users.get(mat);
  if (prev && prev.name === name) { prev.owner = opt.owner || prev.owner; return mat; }
  const u = { name, rx, ry, opt, owner: opt.owner || 'map', clones: [], res: null };
  users.set(mat, u);
  apply(mat, u);
  return mat;
}
async function apply(mat, u) {
  const res = hdRes(); if (u.res === res) return; u.res = res;
  const [c, n, r] = await Promise.all(['c', 'n', 'r'].map(k => load(u.name, k, res)));
  if (users.get(mat) !== u || u.res !== res) return; // cambió algo mientras cargaba
  if (!c) return;
  const cl = t => { if (!t) return null; const x = t.clone(); x.repeat.set(u.rx, u.ry); x.needsUpdate = true; return x; };
  const old = u.clones; u.clones = [cl(c), cl(n), cl(r)];
  mat.map = u.clones[0]; mat.normalMap = u.clones[1]; mat.roughnessMap = u.clones[2];
  const ns = u.opt.normal ?? 1; mat.normalScale.set(ns, ns);
  mat.roughness = u.opt.rough ?? 1; mat.bumpMap = null;
  if (u.opt.tint) mat.color.set(u.opt.tint);
  if (u.opt.tileTint && !mat.userData.tile) tileTint(mat, u.opt.tileTint);
  mat.needsUpdate = true;
  old.forEach(t => t?.dispose());
  sweep();
}
// suelta de la memoria de video las resoluciones que ya nadie usa
function sweep() {
  const need = new Set();
  for (const u of users.values()) for (const k of 'cnr') need.add(file(u.name, k, u.res || hdRes()));
  for (const [key, p] of base) if (!need.has(key)) { base.delete(key); p.then(t => t?.dispose()); }
}
// al cambiar de mapa: se olvidan los materiales del mapa anterior
export function hdDrop(owner = 'map') {
  for (const [m, u] of users) if (u.owner === owner) { users.delete(m); }
  sweep();
}
// espera a que carguen las texturas del mapa (para la pantalla de carga)
export async function hdReady(timeout = 15000) {
  const res = hdRes(), all = [];
  for (const u of users.values()) for (const k of 'cnr') all.push(load(u.name, k, res));
  await Promise.race([Promise.all(all), new Promise(r => setTimeout(r, timeout))]);
  await new Promise(r => setTimeout(r, 30));
}
onQuality.push(() => { for (const [m, u] of users) apply(m, u); });

// paredes con yeso arriba y azulejos abajo: cada parte con su color
function tileTint(mat, [top, bot]) {
  const T = new THREE.Color(top), B = new THREE.Color(bot);
  // los azulejos de abajo se aclaran un poco porque la textura ya es oscura en las juntas
  B.multiplyScalar(1.35);
  mat.userData.tile = { top: { value: T }, bot: { value: B } };
  mat.onBeforeCompile = sh => {
    sh.uniforms.tTop = mat.userData.tile.top; sh.uniforms.tBot = mat.userData.tile.bot;
    sh.fragmentShader = 'uniform vec3 tTop; uniform vec3 tBot;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
       #ifdef USE_MAP
         diffuseColor.rgb *= fract(vMapUv.y) > .45 ? tTop : tBot;
       #endif`);
  };
  mat.customProgramCacheKey = () => 'tileTint';
}
