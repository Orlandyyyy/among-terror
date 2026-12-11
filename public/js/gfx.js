// =====================================================================
// Gráficos: renderer, calidad (Bajo → Ultra), texturas hechas a mano, post-procesado
// =====================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
export const scene = new THREE.Scene();
scene.background = new THREE.Color('#020103');
scene.fog = new THREE.FogExp2('#05030a', .045);
export const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .05, 140);
camera.rotation.order = 'YXZ';
scene.add(camera);

// ---------------- Calidad ----------------
export const PRESETS = {
  bajo: { scale: .7, shadows: false, shadowSize: 256, bloom: false, ao: false, msaa: 0, lights: 5, fog: .055 },
  medio: { scale: .9, shadows: true, shadowSize: 256, bloom: true, ao: false, msaa: 0, lights: 7, fog: .048 },
  alto: { scale: 1, shadows: true, shadowSize: 512, bloom: true, ao: false, msaa: 4, lights: 9, fog: .045 },
  ultra: { scale: 1.25, shadows: true, shadowSize: 1024, bloom: true, ao: true, msaa: 4, lights: 12, fog: .042 },
};
export const Q = { ...PRESETS.alto, preset: 'alto' };
let composer, bloomPass, aoPass, gradePass;
export const Grade = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, flash: { value: 0 }, danger: { value: 0 }, ca: { value: .0025 }, ghost: { value: 0 }, vig: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time,flash,danger,ca,ghost,vig; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c=vUv-.5; float r=length(c); float k=ca*(1.+danger*4.);
      vec3 col=vec3(texture2D(tDiffuse,vUv-c*k).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv+c*k).b);
      float l=dot(col,vec3(.3,.59,.11));
      col=mix(col*vec3(.86,.92,1.12), col*vec3(1.1,.98,.86), smoothstep(.02,.6,l));
      col=mix(col, vec3(l)*vec3(.7,.85,1.1), ghost*.75);
      col+=flash*vec3(.35,.42,.6);
      col=mix(col, vec3(l*1.6,l*.15,l*.18)+vec3(.06,0,0), danger*.65);
      col*=mix(1.-.82*vig, 1., smoothstep(.85,.25,r));
      col+=(h(vUv*vec2(1920.,1080.)+fract(time)*91.)-.5)*.018;
      gl_FragColor=vec4(col,1.);
    }`
};
// resolución interna: nunca más de ~1440p de píxeles reales (en 4K se ve igual de bien y va mucho más fluido)
// y una escala automática (dyn) que baja un poco si el juego no llega a los FPS de la pantalla
export const DYN = { k: 1 };
function pixelRatio() { const cap = Math.sqrt((2560 * 1440) / (innerWidth * innerHeight)); return Math.min(devicePixelRatio, 1.5, Math.max(.5, cap)) * Q.scale * DYN.k; }
export function setDyn(k) { DYN.k = k; if (!composer) return; const pr = pixelRatio(); renderer.setPixelRatio(pr); composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); renderer.setSize(innerWidth, innerHeight, false); }
export function buildPipeline() {
  const pr = pixelRatio();
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  canvas.style.width = '100vw'; canvas.style.height = '100vh';
  const rt = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: Q.msaa });
  composer?.dispose?.();
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  aoPass = null;
  if (Q.ao) { aoPass = new GTAOPass(scene, camera, innerWidth * pr, innerHeight * pr); aoPass.output = GTAOPass.OUTPUT.Default; aoPass.blendIntensity = .9; aoPass.updateGtaoMaterial({ radius: .4, distanceExponent: 1.4, thickness: 1, scale: 1.2 }); composer.addPass(aoPass); }
  bloomPass = null;
  if (Q.bloom) { bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .55, .5, .88); composer.addPass(bloomPass); }
  gradePass = new ShaderPass(Grade); Grade.live = gradePass.uniforms; composer.addPass(gradePass);
  composer.addPass(new OutputPass());
  renderer.shadowMap.enabled = Q.shadows; renderer.shadowMap.needsUpdate = true;
  scene.fog.density = Q.fog;
  scene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); } });
}
export function setQuality(name, overrides = {}) {
  Object.assign(Q, PRESETS[name] || PRESETS.alto, overrides, { preset: name });
  buildPipeline();
  onQuality.forEach(f => f(Q));
}
export const onQuality = [];
export function render(r = renderer) { composer.render(); }
export function renderTo(sc, cam) { // escenas especiales (revelación / expulsión) con el mismo post-procesado
  composer.passes[0].scene = sc; composer.passes[0].camera = cam; if (aoPass) aoPass.enabled = false;
  composer.render();
  composer.passes[0].scene = scene; composer.passes[0].camera = camera; if (aoPass) aoPass.enabled = true;
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); buildPipeline(); onResize.forEach(f => f()); });
export const onResize = [];

// ---------------- Texturas procedurales ----------------
const ANISO = renderer.capabilities.getMaxAnisotropy();
export function tex(w, h, draw, { rx = 1, ry = 1, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
export const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
const noiseDots = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${rnd(0, a)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } };

function parquet(bump) {
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = bump ? '#808080' : '#2a160c'; g.fillRect(0, 0, w, h);
    const L = 128, T = 32;
    for (let y = -L; y < h + L; y += T) for (let x = -L * 2; x < w + L; x += L * 2) for (const f of [0, 1]) {
      g.save(); g.translate(x + f * L, y + (f ? T : 0)); g.rotate(f ? -Math.PI / 4 : Math.PI / 4);
      const l = bump ? rnd(120, 150) : rnd(30, 44);
      g.fillStyle = bump ? `rgb(${l},${l},${l})` : `hsl(${rnd(18, 28)},${rnd(45, 58)}%,${l * .42}%)`; g.fillRect(0, 0, L, T - 2);
      if (!bump) for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(0,0,0,${rnd(.05, .14)})`; g.fillRect(rnd(0, L), rnd(0, T), rnd(20, 90), 1); }
      g.fillStyle = bump ? '#202020' : 'rgba(0,0,0,.55)'; g.fillRect(0, T - 2, L, 2); g.fillRect(L - 2, 0, 2, T); g.restore();
    }
  }, { srgb: !bump });
}
const planks = (hue, lum) => tex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 42) { const off = rnd(0, 300); g.fillStyle = `hsl(${hue},40%,${rnd(lum - 3, lum + 3)}%)`; g.fillRect(0, y, w, 42); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(0,0,0,${rnd(.04, .12)})`; g.fillRect(rnd(0, w), y + rnd(3, 39), rnd(40, 160), 1); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, y, w, 2); g.fillRect(off, y, 2, 42); g.fillRect((off + 260) % w, y, 2, 42); } });
export const FLOORS = {
  parquet: { map: parquet(false), bump: parquet(true), rough: .4, rep: 4 },
  wood: { map: planks(24, 17), rough: .55, rep: 4 },
  wood2: { map: planks(14, 13), rough: .5, rep: 4 },
  stone: { map: tex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 42) for (let x = (y / 42 % 2) * 40 - 40; x < w; x += 80) { g.fillStyle = `hsl(25,6%,${rnd(15, 25)}%)`; g.fillRect(x + 2, y + 2, 76, 38); } noiseDots(g, w, h, 3000, .15); }), rough: .95, rep: 3 },
  marble: { map: tex(512, 512, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#bdb6ad' : '#2a2626'; g.fillRect(x * 128, y * 128, 128, 128); } for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${rnd(.03, .1)})`; g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-40, 40); y += rnd(-40, 40); g.lineTo(x, y); } g.stroke(); } }), rough: .18, rep: 6 },
  checker: { map: tex(256, 256, (g, w, h) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#d8d0c2' : '#141014'; g.fillRect(x * 128, y * 128, 128, 128); } noiseDots(g, w, h, 2000, .1); }), rough: .22, rep: 2.5 },
  tiles: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#1e1a16'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? `hsl(40,18%,${rnd(46, 54)}%)` : `hsl(200,25%,${rnd(22, 28)}%)`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } }), rough: .3, rep: 3 },
  carpet: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#2b0a12'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,150,70,.35)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w / 2, i * h / 4); g.lineTo(w, h / 2); g.lineTo(w / 2, h - i * h / 4); g.lineTo(0, h / 2); g.closePath(); g.stroke(); } noiseDots(g, w, h, 4000, .12); }), rough: .95, rep: 2 },
  metal: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#2a2c30'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.strokeStyle = 'rgba(0,0,0,.5)'; g.strokeRect(x + 1, y + 1, 62, 62); for (const [a, b] of [[6, 6], [56, 6], [6, 56], [56, 56]]) { g.fillStyle = '#555'; g.beginPath(); g.arc(x + a, y + b, 2.5, 0, 7); g.fill(); } for (let k = 0; k < 20; k++) { g.fillStyle = `rgba(255,255,255,${rnd(0, .04)})`; g.fillRect(x + rnd(0, 64), y + rnd(0, 64), rnd(4, 30), 1); } } }), rough: .45, metal: .7, rep: 3 },
};
const dirtSpots = (g, w, h, n, c) => { for (let i = 0; i < n; i++) { const r = rnd(4, 40), x = rnd(0, w), y = rnd(0, h), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } };
Object.assign(FLOORS, {
  linoleum: { map: tex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#8f8c80' : '#6e7468'; g.fillRect(x * 64, y * 64, 64, 64); } dirtSpots(g, w, h, 30, 'rgba(40,30,10,.25)'); noiseDots(g, w, h, 3000, .12); g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }), rough: .45, rep: 3 },
  tilesG: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#1d2a26'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `hsl(160,18%,${rnd(36, 44)}%)`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } dirtSpots(g, w, h, 18, 'rgba(60,0,0,.35)'); }), rough: .25, rep: 2.5 },
  tilesW: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#3a3c3a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `hsl(80,5%,${rnd(66, 74)}%)`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } dirtSpots(g, w, h, 25, 'rgba(50,40,20,.3)'); }), rough: .2, rep: 2.5 },
  sawdust: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#6b5232'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = `hsl(${rnd(25, 40)},${rnd(30, 50)}%,${rnd(25, 50)}%)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), 1); } }), rough: 1, rep: 3 },
  dirt: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#2a2219'; g.fillRect(0, 0, w, h); dirtSpots(g, w, h, 60, 'rgba(70,55,35,.5)'); dirtSpots(g, w, h, 30, 'rgba(10,8,5,.6)'); noiseDots(g, w, h, 5000, .25); }), rough: 1, rep: 4 },
  hay: { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#4a3a1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.strokeStyle = `hsl(${rnd(38, 50)},${rnd(40, 60)}%,${rnd(25, 50)}%)`; g.beginPath(); const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.28); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); } }), rough: 1, rep: 3 },
});
export const tileWall = (top, bot) => tex(256, 256, (g, w, h) => {
  g.fillStyle = top; g.fillRect(0, 0, w, h * .55); dirtSpots(g, w, h * .55, 14, 'rgba(60,50,20,.25)');
  for (let y = h * .55; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 32) { g.fillStyle = bot; g.fillRect(x, y, 31, 15); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, y, 31, 2); }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h * .55 - 3, w, 4);
  for (let i = 0; i < 5; i++) { const x = rnd(0, w); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,40,10,.0)'); gr.addColorStop(.3, 'rgba(60,40,10,.25)'); gr.addColorStop(1, 'rgba(60,40,10,0)'); g.fillStyle = gr; g.fillRect(x, 0, rnd(2, 6), h); }
  if (Math.random() < .5) { g.fillStyle = 'rgba(90,0,0,.55)'; for (let i = 0; i < 6; i++) g.fillRect(rnd(0, w), rnd(h * .2, h * .5), rnd(1, 3), rnd(10, 60)); }
  noiseDots(g, w, h, 2500, .1);
});
export const paddedTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#c8c0a8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const gr = g.createRadialGradient(x + 32, y + 32, 4, x + 32, y + 32, 46); gr.addColorStop(0, '#ddd6c0'); gr.addColorStop(1, '#8d8670'); g.fillStyle = gr; g.fillRect(x, y, 64, 64); g.fillStyle = '#5a5444'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } dirtSpots(g, w, h, 20, 'rgba(80,60,30,.35)'); for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(40,20,10,.5)'; g.lineWidth = 1; g.beginPath(); const x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); g.lineTo(x + rnd(-10, 10), y + rnd(20, 50)); g.stroke(); } });
export const tentTex = tex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#e8dcc4' : '#8a1018'; g.fillRect(x, 0, 32, h); } dirtSpots(g, w, h, 30, 'rgba(30,20,10,.35)'); noiseDots(g, w, h, 4000, .15); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.65)'; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(3, 10), rnd(6, 18), rnd(0, 3), 0, 7); g.fill(); } });
export const woodWallTex = tex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(${rnd(20, 30)},${rnd(25, 40)}%,${rnd(14, 22)}%)`; g.fillRect(x, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, 0, 2, h); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(0,0,0,${rnd(.05, .15)})`; g.fillRect(x + rnd(2, 30), rnd(0, h), 1, rnd(20, 90)); } g.fillStyle = '#111'; g.beginPath(); g.arc(x + 16, 20, 2, 0, 7); g.arc(x + 16, h - 20, 2, 0, 7); g.fill(); } dirtSpots(g, w, h, 12, 'rgba(0,0,0,.3)'); });
export const brickTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#2a1e1a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 24) for (let x = (y / 24 % 2) * 24 - 24; x < w; x += 48) { g.fillStyle = `hsl(${rnd(5, 18)},${rnd(30, 45)}%,${rnd(18, 28)}%)`; g.fillRect(x + 2, y + 2, 44, 20); } dirtSpots(g, w, h, 20, 'rgba(0,0,0,.4)'); });
export const concreteTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#4a4a46'; g.fillRect(0, 0, w, h); dirtSpots(g, w, h, 40, 'rgba(20,20,15,.35)'); noiseDots(g, w, h, 6000, .2); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd(-15, 15); y += rnd(5, 20); g.lineTo(x, y); } g.stroke(); } });
export const fenceTex = tex(256, 128, (g, w, h) => { for (let x = 0; x < w; x += 22) { g.fillStyle = `hsl(25,${rnd(20, 30)}%,${rnd(12, 20)}%)`; g.fillRect(x, rnd(0, 8), 20, h); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 20, 0, 2, h); } g.fillStyle = '#1a120c'; g.fillRect(0, h * .2, w, 10); g.fillRect(0, h * .75, w, 10); });
export const damask = (base, ink) => tex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = ink;
  const motif = (cx, cy) => { g.save(); g.translate(cx, cy);
    g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(22, -26, 26, -6, 0, 10); g.bezierCurveTo(-26, -6, -22, -26, 0, -40); g.fill();
    g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(30, 6, 36, 34, 14, 40); g.bezierCurveTo(26, 28, 12, 18, 0, 22); g.bezierCurveTo(-12, 18, -26, 28, -14, 40); g.bezierCurveTo(-36, 34, -30, 6, 0, 6); g.fill();
    g.beginPath(); g.arc(0, 46, 5, 0, 7); g.fill(); g.restore(); };
  motif(64, 70); motif(192, 70); motif(0, 198); motif(128, 198); motif(256, 198);
  noiseDots(g, w, h, 2500, .08);
});
export const panelTex = tex(256, 128, (g, w, h) => {
  g.fillStyle = '#1e0f08'; g.fillRect(0, 0, w, h);
  for (let x = 8; x < w; x += 128) { g.fillStyle = '#2b170c'; g.fillRect(x, 14, 112, h - 28); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.strokeRect(x, 14, 112, h - 28); g.strokeStyle = 'rgba(214,178,94,.18)'; g.lineWidth = 1; g.strokeRect(x + 6, 20, 100, h - 40); }
  g.fillStyle = 'rgba(214,178,94,.35)'; g.fillRect(0, 0, w, 3);
});
export const ceilTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#120a08'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d110b'; g.fillRect(16, 16, w - 32, h - 32); g.strokeStyle = 'rgba(214,178,94,.15)'; g.lineWidth = 2; g.strokeRect(28, 28, w - 56, h - 56); g.fillStyle = '#0a0504'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h); noiseDots(g, w, h, 1500, .2); });
export const marbleTex = tex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d9d3cb'); gr.addColorStop(1, '#a9a198'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(60,50,55,${rnd(.08, .35)})`; g.lineWidth = rnd(.5, 2.2); g.beginPath(); let x = rnd(0, w), y = 0; g.moveTo(x, y); while (y < h) { x += rnd(-18, 18); y += rnd(10, 30); g.lineTo(x, y); } g.stroke(); } });
export const rugTex = tex(1024, 640, (g, w, h) => {
  g.fillStyle = '#4d0710'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c59a4a'; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
  g.lineWidth = 3; g.strokeRect(48, 48, w - 96, h - 96); g.fillStyle = '#2a0308'; g.fillRect(54, 54, w - 108, h - 108);
  g.save(); g.translate(w / 2, h / 2);
  for (let r = 230; r > 30; r -= 40) { g.fillStyle = r / 40 % 2 < 1 ? '#6b0a15' : '#3a050b'; g.beginPath(); for (let a = 0; a <= 64; a++) { const an = a / 64 * Math.PI * 2, rr = r * (1 + .12 * Math.cos(an * 8)); g.lineTo(Math.cos(an) * rr * 1.5, Math.sin(an) * rr); } g.fill(); g.strokeStyle = '#c59a4a66'; g.lineWidth = 2; g.stroke(); }
  g.restore(); noiseDots(g, w, h, 9000, .12);
});
export const clothBump = tex(128, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) { const x = rnd(0, w), gr = g.createLinearGradient(x - 6, 0, x + 6, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 6, 0, 12, h); }
}, { srgb: false });
export const softDot = tex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
export const bookTex = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#1a0d06'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) { let x = 4; const y0 = r * 64; g.fillStyle = '#3b2010'; g.fillRect(0, y0 + 58, w, 6);
    while (x < w - 6) { const bw = rnd(7, 15), bh = rnd(38, 54); g.fillStyle = `hsl(${rnd(0, 360)},${rnd(25, 50)}%,${rnd(14, 30)}%)`; g.fillRect(x, y0 + 58 - bh, bw, bh); g.fillStyle = 'rgba(214,178,94,.35)'; g.fillRect(x + 1, y0 + 58 - bh + 6, bw - 2, 2); x += bw + 1; } }
});
export const webTex = tex(256, 256, g => {
  g.strokeStyle = 'rgba(230,230,240,.55)'; g.lineWidth = 1.2;
  for (let a = 0; a < 9; a++) { const an = a / 8 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * 250, Math.sin(an) * 250); g.stroke(); }
  for (let r = 24; r < 250; r += rnd(18, 28)) { g.beginPath(); for (let a = 0; a <= 8; a++) { const an = a / 8 * Math.PI / 2, rr = r * rnd(.9, 1.05); a ? g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : g.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.stroke(); }
});
export function portrait(seed) {
  return tex(256, 320, (g, w, h) => {
    const bg = g.createRadialGradient(w / 2, h * .4, 10, w / 2, h / 2, 220); bg.addColorStop(0, `hsl(${20 + seed * 37 % 80},25%,16%)`); bg.addColorStop(1, '#050304'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b0809'; g.beginPath(); g.ellipse(w / 2, h * .95, 110, 90, 0, Math.PI, 0); g.fill();
    g.fillStyle = `hsl(25,${15 + seed % 4 * 5}%,${34 + seed % 3 * 5}%)`; g.beginPath(); g.ellipse(w / 2, h * .42, 52, 68, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(w / 2 + 22, h * .44, 34, 66, 0, 0, 7); g.fill();
    g.fillStyle = '#1a1012'; g.beginPath(); g.ellipse(w / 2, h * .3, 60, 34, 0, Math.PI, 0); g.fill();
    const red = seed % 5 === 0;
    for (const s of [-1, 1]) { g.fillStyle = red ? '#ff1a1a' : '#0a0506'; g.beginPath(); g.ellipse(w / 2 + s * 20, h * .41, red ? 5 : 10, 6, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 - 14, h * .56); g.quadraticCurveTo(w / 2, h * .54, w / 2 + 14, h * .56); g.stroke();
    noiseDots(g, w, h, 4000, .05);
  });
}
export function maskTex(style, accent) {
  return tex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w * .45, h * .35, 10, w / 2, h / 2, 170); gr.addColorStop(0, '#fffaf1'); gr.addColorStop(.7, '#e6ddd0'); gr.addColorStop(1, '#a99f92');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const eye = s => { g.save(); g.translate(w / 2 + s * 46, h * .44); g.rotate(s * -.18); g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(0, -24, 30, 2); g.quadraticCurveTo(0, 18, -30, 0); g.closePath(); g.fillStyle = '#050304'; g.fill(); g.lineWidth = 4; g.strokeStyle = style === 1 ? '#d6b25e' : 'rgba(60,40,40,.6)'; g.stroke(); g.restore(); };
    eye(-1); eye(1);
    if (style === 0) { g.strokeStyle = accent; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2 + 46, h * .52); g.bezierCurveTo(w / 2 + 50, h * .62, w / 2 + 40, h * .7, w / 2 + 46, h * .84); g.stroke(); g.fillStyle = accent; g.beginPath(); g.arc(w / 2 + 46, h * .86, 7, 0, 7); g.fill(); }
    if (style === 1) { g.strokeStyle = '#d6b25e'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 16, h * .36); g.bezierCurveTo(w / 2 + s * 40, h * .2, w / 2 + s * 80, h * .26, w / 2 + s * 92, h * .4); g.stroke(); } }
    if (style === 2) { g.strokeStyle = 'rgba(40,25,25,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 - 6, 0); g.lineTo(w / 2 - 14, h * .2); g.lineTo(w / 2 + 2, h * .3); g.lineTo(w / 2 - 8, h * .5); g.lineTo(w / 2 + 6, h * .62); g.stroke(); }
    if (style === 3) { g.fillStyle = accent; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 46, h * .5); g.lineTo(w / 2 + s * 38, h * .64); g.lineTo(w / 2 + s * 54, h * .64); g.fill(); } }
    if (style === 4) { g.fillStyle = '#c01020'; g.beginPath(); g.arc(w / 2, h * .6, 16, 0, 7); g.fill(); g.strokeStyle = '#a00'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2 - 60, h * .7); g.quadraticCurveTo(w / 2, h * .92, w / 2 + 60, h * .7); g.stroke(); g.fillStyle = '#2a4aa0'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + sx * 46, h * .3); g.lineTo(w / 2 + sx * 56, h * .44); g.lineTo(w / 2 + sx * 46, h * .58); g.lineTo(w / 2 + sx * 36, h * .44); g.fill(); } return; }
    if (style === 5) { g.fillStyle = '#2a2018'; g.fillRect(0, 0, w, h); for (const sx of [-1, 1]) { g.fillStyle = '#c9a04a'; g.beginPath(); g.arc(w / 2 + sx * 48, h * .42, 26, 0, 7); g.fill(); g.fillStyle = '#0a1a14'; g.beginPath(); g.arc(w / 2 + sx * 48, h * .42, 20, 0, 7); g.fill(); g.fillStyle = 'rgba(160,255,200,.25)'; g.beginPath(); g.arc(w / 2 + sx * 42, h * .38, 6, 0, 7); g.fill(); } return; }
    g.strokeStyle = 'rgba(40,20,20,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 20, h * .74); g.quadraticCurveTo(w / 2, h * (style === 3 ? .8 : .72), w / 2 + 20, h * .74); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(w * .38, h * .24, 30, 12, -.4, 0, 7); g.fill();
  });
}

// ---------------- Materiales ----------------
export const M = {
  wallTop: new THREE.MeshStandardMaterial({ color: '#0d0809', roughness: 1 }),
  wood: new THREE.MeshStandardMaterial({ color: '#2a150b', roughness: .55 }),
  darkWood: new THREE.MeshStandardMaterial({ color: '#160b06', roughness: .5 }),
  lightWood: new THREE.MeshStandardMaterial({ color: '#5a3820', roughness: .6 }),
  gold: new THREE.MeshStandardMaterial({ color: '#c9a04a', metalness: 1, roughness: .28 }),
  iron: new THREE.MeshStandardMaterial({ color: '#2a2a2e', metalness: .9, roughness: .45 }),
  steel: new THREE.MeshStandardMaterial({ color: '#8b9096', metalness: .9, roughness: .3 }),
  copper: new THREE.MeshStandardMaterial({ color: '#b06a3a', metalness: 1, roughness: .35 }),
  marble: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: .2 }),
  stone: new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 2, 2), roughness: .95 }),
  velvetRed: new THREE.MeshPhysicalMaterial({ color: '#5a0710', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#ff6a72'), sheenRoughness: .4 }),
  velvetGreen: new THREE.MeshPhysicalMaterial({ color: '#0f2a1f', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#6ad19a'), sheenRoughness: .45 }),
  velvetBlue: new THREE.MeshPhysicalMaterial({ color: '#141a3a', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#8a9aff'), sheenRoughness: .45 }),
  piano: new THREE.MeshPhysicalMaterial({ color: '#050405', roughness: .12, clearcoat: 1, clearcoatRoughness: .08 }),
  ivory: new THREE.MeshStandardMaterial({ color: '#efe8da', roughness: .3 }),
  linen: new THREE.MeshPhysicalMaterial({ color: '#d8cfc0', roughness: .85, sheen: .6, sheenColor: new THREE.Color('#fff'), side: THREE.DoubleSide }),
  wax: new THREE.MeshStandardMaterial({ color: '#efe4cc', roughness: .6, emissive: '#3a2410', emissiveIntensity: .4 }),
  black: new THREE.MeshStandardMaterial({ color: '#030203', roughness: 1 }),
  books: new THREE.MeshStandardMaterial({ map: bookTex, roughness: .8 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#1e4a22', roughness: .7 }),
  deadLeaf: new THREE.MeshStandardMaterial({ color: '#3a3018', roughness: .9 }),
  clay: new THREE.MeshStandardMaterial({ color: '#7a3e22', roughness: .9 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#9fb8c0', roughness: .05, transparent: true, opacity: .35, depthWrite: false }),
  porcelain: new THREE.MeshPhysicalMaterial({ color: '#f2efe8', roughness: .2, clearcoat: 1 }),
  bottle: new THREE.MeshPhysicalMaterial({ color: '#1a3a1a', roughness: .1, metalness: .1, clearcoat: 1 }),
  barrel: new THREE.MeshStandardMaterial({ color: '#4a2a14', roughness: .75 }),
  grass: new THREE.MeshStandardMaterial({ color: '#0d140c', roughness: 1 }),
  path: new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 3, 8), roughness: .9 }),
};
