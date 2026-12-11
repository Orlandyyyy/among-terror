// =====================================================================
// Efectos: cara del susto, sangre en pantalla, efectos de muerte y sustos del mapa
// =====================================================================
import * as THREE from 'three';
import { scene, softDot, rnd } from './gfx.js';
const $ = id => document.getElementById(id);

// ---------------- Cara del susto (se dibuja con la máscara y el color del asesino) ----------------
export function drawScareFace(color, mask = 0, style = 'apuñalar') {
  const c = $('scareC'), g = c.getContext('2d'), W = c.width, H = c.height, cx = W / 2, cy = H * .52;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  // capucha
  const hood = g.createRadialGradient(cx, cy - 40, 60, cx, cy, W * .55); hood.addColorStop(0, '#000'); hood.addColorStop(.55, shade(color, .35)); hood.addColorStop(1, '#000');
  g.fillStyle = hood; g.beginPath(); g.ellipse(cx, cy + 40, W * .46, H * .56, 0, 0, 7); g.fill();
  g.fillStyle = '#020102'; g.beginPath(); g.ellipse(cx, cy, W * .3, H * .36, 0, 0, 7); g.fill();
  // máscara
  const face = mask === 5 ? '#2c2219' : '#e9e1d2';
  const mg = g.createRadialGradient(cx - 40, cy - 80, 20, cx, cy, W * .3); mg.addColorStop(0, mask === 5 ? '#4a3a28' : '#fffaf0'); mg.addColorStop(1, mask === 5 ? '#140e08' : '#8c8070');
  g.fillStyle = mg; g.beginPath(); g.ellipse(cx, cy, W * .24, H * .3, 0, 0, 7); g.fill();
  // grietas
  g.strokeStyle = 'rgba(30,10,10,.75)'; g.lineWidth = 3;
  for (let k = 0; k < 6; k++) { g.beginPath(); let x = cx + rnd(-120, 120), y = cy - H * .28; g.moveTo(x, y); for (let i = 0; i < 6; i++) { x += rnd(-22, 22); y += rnd(20, 40); g.lineTo(x, y); } g.stroke(); }
  // ojos: agujeros negros con pupila roja brillante
  for (const s of [-1, 1]) {
    const ex = cx + s * W * .095, ey = cy - H * .06;
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(ex, ey, 56, 40 + (s > 0 ? 6 : 0), s * .25, 0, 7); g.fill();
    const pg = g.createRadialGradient(ex, ey, 2, ex, ey, 30); pg.addColorStop(0, '#fff'); pg.addColorStop(.2, '#ff2a2a'); pg.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = pg; g.beginPath(); g.arc(ex + s * 4, ey + 4, 30, 0, 7); g.fill();
    // lágrimas de sangre
    g.fillStyle = '#7a0008'; g.beginPath(); g.moveTo(ex - 6, ey + 34); g.quadraticCurveTo(ex - 10, ey + 120, ex, ey + 160 + rnd(0, 60)); g.quadraticCurveTo(ex + 10, ey + 120, ex + 6, ey + 34); g.fill();
  }
  // boca
  const my = cy + H * .15;
  if (mask === 4) { // payaso
    g.fillStyle = '#c4101c'; g.beginPath(); g.arc(cx, cy + 30, 34, 0, 7); g.fill();
    g.strokeStyle = '#b00010'; g.lineWidth = 26; g.beginPath(); g.arc(cx, my - 40, 150, .2, Math.PI - .2); g.stroke();
  }
  g.fillStyle = '#050000'; g.beginPath(); g.moveTo(cx - 140, my); g.quadraticCurveTo(cx, my + (style === 'estrangular' ? 70 : 130), cx + 140, my); g.quadraticCurveTo(cx, my + 30, cx - 140, my); g.fill();
  g.fillStyle = '#d8cfb8';
  for (let i = 0; i < 12; i++) { const x = cx - 120 + i * 22; g.beginPath(); g.moveTo(x - 9, my + 6 + Math.abs(i - 5.5) * 2); g.lineTo(x + 9, my + 6 + Math.abs(i - 5.5) * 2); g.lineTo(x, my + 40 + rnd(0, 18)); g.fill(); }
  if (mask === 5) { g.fillStyle = '#1a120a'; g.beginPath(); g.moveTo(cx - 60, cy + 10); g.lineTo(cx + 60, cy + 10); g.lineTo(cx, cy + 260); g.fill(); }
  // sangre salpicada y grano
  splatter(g, W, H, 22, 'rgba(120,0,8,.9)');
  const id = g.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 46; d[i] += n; d[i + 1] += n * .6; d[i + 2] += n * .6; } g.putImageData(id, 0, 0);
  const v = g.createRadialGradient(cx, cy, W * .2, cx, cy, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,0,0,.9)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
const shade = (hex, k) => { const v = parseInt(hex.slice(1), 16); return `rgb(${(v >> 16) * k | 0},${(v >> 8 & 255) * k | 0},${(v & 255) * k | 0})`; };
function splatter(g, W, H, n, col) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = rnd(0, W), y = rnd(0, H), r = rnd(6, 40); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    for (let k = 0; k < 8; k++) { const a = rnd(0, 6.28), d = r * rnd(1.2, 2.6); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rnd(.08, .25), 0, 7); g.fill(); }
    if (Math.random() < .5) { g.fillRect(x - r * .12, y, r * .24, rnd(30, 160)); }
  }
}
// Sangre en la pantalla (al morir / al matar de cerca)
export function screenBlood(strength = 1) {
  const c = $('splat'); c.width = innerWidth / 2 | 0; c.height = innerHeight / 2 | 0; const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height); splatter(g, c.width, c.height, 10 * strength | 0, 'rgba(110,0,6,.85)');
  c.style.transition = 'none'; c.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = 'opacity 3.5s'; c.style.opacity = 0; }));
}

// ---------------- Efectos de muerte (cosméticos) ----------------
const bursts = [];
const FX = {
  sangre: { n: 40, col: ['#8a0010', '#4a0008'], vy: [1, 3], spread: 1.8, g: -9, size: .12, life: 1.2, add: false },
  cenizas: { n: 70, col: ['#5a5550', '#9a948c', '#ff7a30'], vy: [.4, 1.4], spread: .5, g: .4, size: .1, life: 4, add: false },
  cuervos: { n: 14, col: ['#050508'], vy: [2, 3.5], spread: 2.5, g: .6, size: .35, life: 3.5, add: false, bird: true },
  rosas: { n: 60, col: ['#c8102a', '#7a0618', '#ff4060'], vy: [.6, 1.8], spread: 1.4, g: -.6, size: .13, life: 4, add: false },
  almas: { n: 30, col: ['#7fb8ff', '#d0e8ff'], vy: [.8, 1.6], spread: .3, g: .5, size: .4, life: 4, add: true },
};
const birdTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.beginPath(); g.moveTo(4, 26); g.quadraticCurveTo(20, 14, 32, 30); g.quadraticCurveTo(44, 14, 60, 26); g.quadraticCurveTo(44, 24, 32, 38); g.quadraticCurveTo(20, 24, 4, 26); g.fill(); const t = new THREE.CanvasTexture(c); return t; })();
export function deathFx(kind, x, z) {
  const f = FX[kind] || FX.sangre, N = f.n, geo = new THREE.BufferGeometry(), p = new Float32Array(N * 3), col = new Float32Array(N * 3), v = [];
  for (let i = 0; i < N; i++) { p.set([x + rnd(-.3, .3), rnd(.3, 1.2), z + rnd(-.3, .3)], i * 3); const c = new THREE.Color(f.col[i % f.col.length]); col.set([c.r, c.g, c.b], i * 3); const a = rnd(0, 6.28), s = rnd(.2, 1) * f.spread; v.push([Math.cos(a) * s, rnd(...f.vy), Math.sin(a) * s]); }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: f.size, map: f.bird ? birdTex : softDot, vertexColors: true, transparent: true, depthWrite: false, blending: f.add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 1, alphaTest: f.bird ? .3 : 0 });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  bursts.push({ pts, p, v, f, t: 0 });
}
export function updateFx(dt) {
  for (let k = bursts.length - 1; k >= 0; k--) {
    const b = bursts[k]; b.t += dt;
    for (let i = 0; i < b.v.length; i++) { const v = b.v[i]; v[1] += b.f.g * dt; b.p[i * 3] += v[0] * dt; b.p[i * 3 + 1] = Math.max(.02, b.p[i * 3 + 1] + v[1] * dt); b.p[i * 3 + 2] += v[2] * dt; if (b.f.bird) { v[0] += Math.sin(b.t * 3 + i) * dt; } }
    b.pts.geometry.attributes.position.needsUpdate = true; b.pts.material.opacity = Math.max(0, 1 - b.t / b.f.life);
    if (b.t > b.f.life) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(k, 1); }
  }
}
export function clearFx() { bursts.splice(0).forEach(b => scene.remove(b.pts)); }

// ---------------- Ojos rojos en la oscuridad ----------------
const eyeMat = new THREE.SpriteMaterial({ map: softDot, color: '#ff1020', blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
export function redEyes(x, z, y = 1.6, life = 2.2) {
  const g = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Sprite(eyeMat); e.scale.set(.16, .09, 1); e.position.set(s * .09, 0, 0); g.add(e); }
  g.position.set(x, y, z); scene.add(g); return { obj: g, life, t: 0, blink: true };
}
