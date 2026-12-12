// =====================================================================
// Sala de espera: la capilla del cementerio (de noche, tormenta afuera)
// =====================================================================
import { THREE, M, rnd, rep, R, mesh, box, rbox, cyl, sph, group, candle, light, addCol, bulb, anim, inter } from './wcore.js';
import { FLOORS, tex } from './gfx.js';
import { hd } from './hd.js';
import { LOBBY } from './map.js';
import { rainMat } from './world.js';
import { SFX } from './audio.js';

export let boardTex = null;
export function drawBoard(title, sub, lines = []) {
  if (!boardTex) return; const c = boardTex.image, g = c.getContext('2d');
  // una esquela de funeral: papel viejo con borde negro
  g.fillStyle = '#d9ccb0'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,60,30,${Math.random() * .06})`; g.beginPath(); g.arc(Math.random() * c.width, Math.random() * c.height, Math.random() * 30, 0, 7); g.fill(); }
  g.strokeStyle = '#111'; g.lineWidth = 16; g.strokeRect(14, 14, c.width - 28, c.height - 28); g.lineWidth = 2; g.strokeRect(34, 34, c.width - 68, c.height - 68);
  g.textAlign = 'center'; g.fillStyle = '#3a0a0a'; g.font = '700 26px Cinzel, Georgia'; g.fillText('✝  PRÓXIMO DESTINO  ✝', c.width / 2, 82);
  g.fillStyle = '#140a08'; g.font = '900 56px Cinzel, Georgia'; g.fillText(title.toUpperCase(), c.width / 2, 160);
  g.fillStyle = '#4a3020'; g.font = 'italic 26px Georgia'; wrap(g, sub, c.width / 2, 212, c.width - 100, 32);
  g.font = '600 25px Georgia'; g.fillStyle = '#2a1a10'; lines.forEach((l, i) => g.fillText(l, c.width / 2, 300 + i * 36));
  boardTex.needsUpdate = true;
}
function wrap(g, text, x, y, maxW, lh) { const words = text.split(' '); let line = ''; for (const w of words) { const t = line + w + ' '; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = w + ' '; y += lh; } else line = t; } g.fillText(line, x, y); }

const dyn = o => { o.userData.dynamic = true; return o; };
// arco gótico (ventanas y puerta); u/v normalizados para los shaders
function archGeo(w, h) {
  const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r * 1.3); s.quadraticCurveTo(-r, h - r * .2, 0, h); s.quadraticCurveTo(r, h - r * .2, r, h - r * 1.3); s.lineTo(r, 0); s.lineTo(-r, 0);
  const g = new THREE.ShapeGeometry(s, 16), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + r) / w, p.getY(i) / h);
  return g;
}
// rosetón de vitral con la luz de los relámpagos
const roseMat = new THREE.ShaderMaterial({
  uniforms: { flash: { value: 0 }, t: { value: 0 } }, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float flash,t; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec2 p=vUv*2.-1.; float r=length(p), a=atan(p.y,p.x); if(r>1.) discard;
      float seg=floor((a+3.1416)/6.2832*16.), ringI=floor(r*5.);
      float edgeA=abs(fract((a+3.1416)/6.2832*16.)-.5), edgeR=abs(fract(r*5.)-.5);
      float lead=smoothstep(.42,.36,edgeA)*smoothstep(.46,.38,edgeR)*step(.12,r)*step(r,.95);
      float k=h(vec2(seg,ringI)); vec3 c=k<.3?vec3(.45,.03,.05):k<.55?vec3(.06,.1,.4):k<.75?vec3(.45,.3,.06):vec3(.12,.25,.12);
      if(r<.12) c=vec3(.55,.05,.05);
      float grime=.7+.3*h(floor(p*30.));
      gl_FragColor=vec4(c*lead*grime*(.32+flash*1.4+.04*sin(t*1.3)),1.); }` });

export function buildLobby() {
  const L = LOBBY, cx = (L.x0 + L.x1) / 2, W = L.x1 - L.x0, D = L.z1 - L.z0, H = 7;
  const stone = hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 6, 2.5), color: '#6e6862', roughness: .95 }), 'stone', 6, 2.5, { owner: 'lobby' });
  const floorM = hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 7, 6), color: '#8a837a', roughness: .8 }), 'stone', 7, 6, { owner: 'lobby' });
  const wood = M.darkWood, iron = M.iron;
  // ---------- suelo, paredes y techo de madera ----------
  mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), floorM, cx, 0, (L.z0 + L.z1) / 2, { cast: false });
  mesh(new THREE.PlaneGeometry(2.2, D - 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a0a10', roughness: .95 }), cx, .012, (L.z0 + L.z1) / 2 + .5, { cast: false });
  for (const s of [-1, 1]) box(.05, .02, D - 2, M.gold, cx + s * 1.1, .02, (L.z0 + L.z1) / 2 + .5, { cast: false });
  const wall = (x, z, w, d, h = H) => { box(w, h, d, stone, x, h / 2, z); addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
  wall(L.x0 - .3, (L.z0 + L.z1) / 2, .6, D + .6); wall(L.x1 + .3, (L.z0 + L.z1) / 2, .6, D + .6); wall(cx, L.z0 - .3, W + 1.2, .6);
  wall(L.x0 + 4.2, L.z1 + .3, 8.4, .6); wall(L.x1 - 4.2, L.z1 + .3, 8.4, .6); box(3.2, H - 4.3, .6, stone, cx, 4.3 + (H - 4.3) / 2, L.z1 + .3);
  addCol(cx - 1.6, L.z1, cx + 1.6, L.z1 + .6); // la puerta está abierta, pero nadie sale
  // columnas y arcos de piedra a lo largo de la nave
  for (let z = 2.5; z < D; z += 4.5) for (const s of [-1, 1]) { const x = cx + s * (W / 2 - .7); rbox(.9, H, .9, .06, stone, x, H / 2, L.z0 + z); addCol(x - .45, L.z0 + z - .45, x + .45, L.z0 + z + .45); }
  // techo a dos aguas con vigas
  const roofM = new THREE.MeshStandardMaterial({ map: rep(FLOORS.wood?.map || FLOORS.stone.map, 6, 4), color: '#3a2418', roughness: .9, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const r = mesh(new THREE.PlaneGeometry(W / 2 / Math.cos(.5) + .6, D + 1).rotateX(Math.PI / 2), roofM, cx + s * W / 4, H + Math.tan(.5) * W / 4, (L.z0 + L.z1) / 2, { cast: false }); r.rotation.z = -s * .5; }
  for (let z = 1; z < D; z += 3) { const b = box(W, .25, .3, wood, cx, H - .1, L.z0 + z, { cast: false }); for (const s of [-1, 1]) { const k = box(W / 2 / Math.cos(.5), .22, .26, wood, cx + s * W / 4, H + Math.tan(.5) * W / 4, L.z0 + z, { cast: false }); k.rotation.z = -s * .5; } }
  // ---------- ventanas góticas con lluvia y relámpagos ----------
  for (const z of [4.7, 9.2, 13.7]) for (const s of [-1, 1]) {
    const x = s < 0 ? L.x0 + .02 : L.x1 - .02, w = mesh(archGeo(1.5, 3.6), rainMat, x, 2.4, L.z0 + z, { cast: false }); w.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    const fr = new THREE.Mesh(new THREE.TorusGeometry(.75, .07, 6, 20, Math.PI), stone); fr.position.set(x, 2.4 + 2.6, L.z0 + z); fr.rotation.y = w.rotation.y; R.root.add(fr);
    for (const d of [-.75, .75]) box(.12, 2.6, .12, stone, x, 2.4 + 1.3, L.z0 + z + d);
    box(.3, .1, 1.7, stone, x + (s < 0 ? .1 : -.1), 2.35, L.z0 + z);
  }
  // ---------- rosetón y altar ----------
  const rose = mesh(new THREE.CircleGeometry(2, 48), roseMat, cx, 4.6, L.z0 + .02, { cast: false }); rose.userData.dynamic = true;
  const rr = new THREE.Mesh(new THREE.TorusGeometry(2.05, .14, 8, 48), stone); rr.position.set(cx, 4.6, L.z0 + .1); R.root.add(rr);
  anim(t => { roseMat.uniforms.flash.value = rainMat.uniforms.flash.value; roseMat.uniforms.t.value = t; });
  rbox(1.6, .3, 4, .05, stone, cx, .15, L.z0 + 1.6); // escalón
  rbox(3.2, 1.05, 1.1, .04, stone, cx, .3 + .52, L.z0 + 1.2); box(3.3, .04, .8, new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: .85 }), cx, 1.38, L.z0 + 1.2); box(3.3, .55, .02, new THREE.MeshStandardMaterial({ color: '#5a0a12', roughness: .9 }), cx, 1.1, L.z0 + 1.76, { cast: false });
  addCol(cx - 1.7, L.z0, cx + 1.7, L.z0 + 1.8);
  for (let i = 0; i < 9; i++) candle(cx - 1.4 + i * .35, 1.4, L.z0 + 1.05 + (i % 2) * .2, .18 + Math.random() * .25);
  box(.1, 1.6, .1, M.gold, cx, 2.2, L.z0 + .9); box(.8, .1, .1, M.gold, cx, 2.6, L.z0 + .9);
  for (const s of [-1, 1]) { const x = cx + s * 2.4; cyl(.06, .1, 2, M.gold, x, 1, L.z0 + 1.2, 10); cyl(.25, .3, .06, M.gold, x, .03, L.z0 + 1.2, 16); for (let k = -1; k <= 1; k++) { cyl(.015, .015, .3, M.gold, x + k * .22, 2, L.z0 + 1.2, 6); candle(x + k * .22, 2.15, L.z0 + 1.2, .22); } addCol(x - .3, L.z0 + .9, x + .3, L.z0 + 1.5); }
  light(cx, 2.4, L.z0 + 2.4, '#ffb060', 18, 12, .2, { always: true });
  // ---------- bancos de madera (algunos rotos) ----------
  const pew = (x, z, broken) => { const g = group(x, z, broken ? rnd(-.25, .25) : 0); rbox(4.6, .1, .5, .02, wood, 0, .48, 0, { parent: g }); rbox(4.6, .7, .08, .02, wood, 0, .85, .27, { parent: g }); for (const s of [-1, 1]) { const e = rbox(.1, 1.05, .62, .03, wood, s * 2.3, .52, .05, { parent: g }); } if (broken) { g.rotation.z = rnd(-.08, .08); } addCol(x - 2.35, z - .3, x + 2.35, z + .35); };
  for (const z of [3.9, 5.7, 7.5, 9.3, 13.8, 15.6]) { pew(cx - 5.2, L.z0 + z, Math.random() < .2); pew(cx + 5.2, L.z0 + z, Math.random() < .2); }
  // ---------- el ataúd abierto en medio de la nave ----------
  const C = L.fountain, coffin = group(C.x, C.z);
  for (const s of [-1, 1]) { box(.08, .75, .9, wood, s * .8, .37, 0, { parent: coffin }); box(.08, .75, .9, wood, s * .8, .37, 0, { parent: coffin }); }
  const cof = new THREE.Shape(); cof.moveTo(-.3, -1.1); cof.lineTo(.3, -1.1); cof.lineTo(.42, .55); cof.lineTo(.3, 1.1); cof.lineTo(-.3, 1.1); cof.lineTo(-.42, .55); cof.closePath();
  const cofG = new THREE.ExtrudeGeometry(cof, { depth: .5, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); cofG.rotateX(-Math.PI / 2);
  const cofM = new THREE.MeshPhysicalMaterial({ color: '#2a0f08', roughness: .35, clearcoat: .8 });
  mesh(cofG, cofM, 0, .75, 0, { parent: coffin }).rotation.y = Math.PI / 2;
  const inside = new THREE.ShapeGeometry(cof); inside.rotateX(-Math.PI / 2); mesh(inside, new THREE.MeshStandardMaterial({ color: '#5a0a14', roughness: .9 }), 0, 1.2, 0, { parent: coffin, cast: false }).rotation.y = Math.PI / 2;
  // dentro: una sábana con forma de cuerpo… y unos ojos
  const sheet = sph(.3, new THREE.MeshStandardMaterial({ color: '#d8d0c2', roughness: .95 }), 0, 1.25, 0, { parent: coffin }); sheet.scale.set(2.8, .35, .85);
  const headS = sph(.17, sheet.material, -.75, 1.3, 0, { parent: coffin }); headS.scale.y = .8;
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff1525', fog: false }), eyes = [-1, 1].map(s => dyn(sph(.025, eyeM, -.78, 1.42, s * .06, { parent: coffin })));
  eyes.forEach(e => e.visible = false);
  const lid = dyn(group(C.x, C.z)); lid.position.y = 1.27; const lidM = mesh(cofG, cofM, 0, 0, 0, { parent: lid }); lidM.rotation.y = Math.PI / 2; lidM.scale.y = .2; lid.position.x += .55; lid.rotation.z = -1.25; lid.position.y = .55;
  const cross = box(.06, .02, .6, M.gold, .55, .1, 0, { parent: lid }); box(.06, .02, .3, M.gold, .4, .1, 0, { parent: lid }).rotation.y = Math.PI / 2;
  addCol(C.x - 1.2, C.z - .55, C.x + 1.2, C.z + .55);
  for (const s of [-1, 1]) { cyl(.04, .06, 1.6, iron, C.x + s * .4, .8, C.z + s * .8, 8); candle(C.x + s * .4, 1.62, C.z + s * .8, .2); }
  light(C.x, 2, C.z, '#ff9a50', 6, 6, .3, { always: true });
  let peek = 0; anim(t => { const e = performance.now() - peek; const on = peek && e < 2600; eyes.forEach(o => o.visible = on && e > 500 && !(Math.sin(e / 90) > .95)); if (peek && e > 2600) peek = 0; });
  inter(C.x, C.z, 'Mirar dentro del ataúd', () => { peek = performance.now(); setTimeout(() => SFX.sting(), 450); setTimeout(() => SFX.breath?.(.8, false), 1200); }, 2.2);
  // ---------- candelabro colgante que se mece ----------
  const ch = dyn(group(cx, L.z0 + 7.5)); ch.position.y = H - .3; cyl(.012, .012, 2, iron, 0, -1, 0, 4, { parent: ch, cast: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, .04, 8, 36), iron); ring.rotation.x = Math.PI / 2; ring.position.y = -2; ch.add(ring);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; candle(Math.cos(a) * 1.1, -2, Math.sin(a) * 1.1, .14, ch); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; const c = cyl(.006, .006, 2.1, iron, Math.cos(a) * .55, -1, Math.sin(a) * .55, 4, { parent: ch, cast: false }); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); }
  anim(t => { ch.rotation.z = Math.sin(t * .7) * .05; ch.rotation.x = Math.sin(t * .53) * .04; });
  light(cx, H - 2.6, L.z0 + 7.5, '#ffb46a', 14, 13, .15, { always: true });
  // ---------- libro de invitados (personalizar) en un atril ----------
  const b = L.book; cyl(.06, .18, 1.1, wood, b.x, .55, b.z, 10); const bk = rbox(.6, .07, .45, .02, M.velvetRed, b.x, 1.15, b.z); bk.rotation.x = -.4; const pg = box(.55, .02, .4, new THREE.MeshStandardMaterial({ color: '#e8dcc0', emissive: '#4a3a20' }), b.x, 1.19, b.z - .01, { cast: false }); pg.rotation.x = -.4; candle(b.x + .45, 0, b.z + .3, .0); addCol(b.x - .3, b.z - .3, b.x + .3, b.z + .3);
  light(b.x, 2, b.z + 1, '#ffc890', 4, 4, .15, { always: true });
  // ---------- la esquela (mapa elegido) en un caballete ----------
  const B = L.board; const c = document.createElement('canvas'); c.width = 640; c.height = 480; boardTex = new THREE.CanvasTexture(c); boardTex.colorSpace = THREE.SRGBColorSpace;
  for (const s of [-1, 1]) { const l = cyl(.04, .05, 2.6, wood, B.x + s * .7, 1.25, B.z + .15, 8); l.rotation.x = .1; }
  const bm = mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: boardTex, emissive: '#ffffff', emissiveMap: boardTex, emissiveIntensity: .3, roughness: .85 }), B.x, 1.75, B.z + .06, { cast: false }); bm.userData.dynamic = true;
  box(1.72, 1.32, .04, wood, B.x, 1.75, B.z + .03); addCol(B.x - .9, B.z - .2, B.x + .9, B.z + .3); light(B.x, 2.6, B.z + 1.2, '#ffc890', 5, 5, .1, { always: true });
  drawBoard('La Mansión', 'Esperando al anfitrión…');
  // ---------- órgano de pedal (se puede tocar) ----------
  { const x = L.x1 - 1.3, z = L.z0 + 3.3, g = group(x, z, -Math.PI / 2); rbox(1.6, 1, .7, .03, wood, 0, .5, 0, { parent: g }); rbox(1.6, 1, .25, .03, wood, 0, 1.5, -.25, { parent: g }); for (let i = 0; i < 7; i++) cyl(.05, .05, .7 + Math.sin(i / 6 * Math.PI) * .5, M.gold, -.6 + i * .2, 2.2 + Math.sin(i / 6 * Math.PI) * .25, -.3, 10, { parent: g }); box(1.4, .04, .2, M.ivory, 0, 1.02, .22, { parent: g, cast: false }); addCol(x - .5, z - .9, x + .5, z + .9);
    inter(x - .6, z, 'Tocar el órgano', () => [45, 48, 52, 51, 45].forEach((n, i) => setTimeout(() => SFX.note(n), i * 380))); }
  // ---------- cuerda de la campana ----------
  { const x = L.x0 + 1.4, z = L.z1 - 1.4; const rope = dyn(cyl(.025, .025, H - 1.3, new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 1 }), x, (H + 1.3) / 2, z, 6)); const knob = dyn(sph(.08, rope.material, x, 1.3, z));
    let pull = 0; anim(t => { const e = (performance.now() - pull) / 1000; const y = pull && e < 1.2 ? -Math.sin(e * Math.PI / 1.2) * .5 : 0; rope.position.y = (H + 1.3) / 2 + y; knob.position.y = 1.3 + y; });
    inter(x, z, 'Tirar de la cuerda de la campana', () => { pull = performance.now(); [0, 1600, 3200].forEach(d => setTimeout(() => { SFX.note(31); SFX.note(43); }, d + 300)); }); }
  // ---------- confesionario (algo susurra dentro) ----------
  { const x = L.x1 - .9, z = L.z0 + 11.5; const g = group(x, z, -Math.PI / 2); rbox(2.2, 2.8, 1.1, .04, wood, 0, 1.4, 0, { parent: g }); for (const s of [-1, 1]) { box(.7, 2.1, .04, M.velvetRed, s * .55, 1.1, .57, { parent: g, cast: false }); } box(2.4, .2, 1.3, wood, 0, 2.9, 0, { parent: g }); box(.08, .25, .02, M.gold, 0, 1.6, .57, { parent: g, cast: false }); addCol(x - .6, z - 1.2, x + .6, z + 1.2);
    inter(x - .9, z, 'Escuchar en el confesionario', () => { SFX.whisper({ x, y: 1.5, z }); setTimeout(() => SFX.knock?.({ x, y: 1.5, z }), 1800); }); }
  // ---------- velas por el suelo, telarañas y flores secas ----------
  for (let i = 0; i < 26; i++) { const s = Math.random() < .5 ? -1 : 1, x = cx + s * rnd(1.4, W / 2 - 1.2), z = L.z0 + rnd(1, D - 1); if (Math.abs(z - L.z0 - 11.5) < 1.2 && Math.abs(x - cx) < 2) continue; if (Math.random() < .5) candle(x, 0, z, rnd(.08, .3)); }
  for (const [x, z] of [[L.x0 + 1, L.z0 + 1], [L.x1 - 1, L.z0 + 1], [L.x0 + 1, L.z1 - 2.8]]) { cyl(.18, .14, .4, M.clay, x, .2, z, 10); for (let i = 0; i < 6; i++) { const f = sph(.07, new THREE.MeshStandardMaterial({ color: '#3a1010', roughness: 1 }), x + rnd(-.15, .15), .55 + rnd(0, .3), z + rnd(-.15, .15)); } addCol(x - .2, z - .2, x + .2, z + .2); }
  // ---------- fuera, por la puerta: el cementerio bajo la luna ----------
  const ground = new THREE.MeshStandardMaterial({ map: rep(FLOORS.dirt.map, 20, 14), color: '#3a3a34', roughness: 1 });
  mesh(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), ground, cx, -.02, L.z1 + 30, { cast: false });
  mesh(new THREE.PlaneGeometry(3, 8).rotateX(-Math.PI / 2), floorM, cx, -.01, L.z1 + 4, { cast: false });
  const tomb = new THREE.MeshStandardMaterial({ color: '#5a5650', roughness: 1 });
  for (let i = 0; i < 60; i++) { const x = cx + rnd(-26, 26), z = L.z1 + rnd(3, 30); if (Math.abs(x - cx) < 2.2) continue; if (Math.random() < .25) { const g = group(x, z, rnd(-.3, .3)); box(.12, 1.1, .1, tomb, 0, .55, 0, { parent: g }); box(.6, .12, .1, tomb, 0, .8, 0, { parent: g }); g.rotation.z = rnd(-.2, .2); } else { const t = rbox(.6, rnd(.7, 1.2), .16, .1, tomb, x, .4, z); t.rotation.set(rnd(-.15, .15), rnd(-.3, .3), rnd(-.12, .12)); } }
  const bark = new THREE.MeshStandardMaterial({ color: '#120d0a', roughness: 1 });
  for (const [x, z] of [[cx - 9, L.z1 + 9], [cx + 8, L.z1 + 12], [cx - 15, L.z1 + 20], [cx + 16, L.z1 + 18], [cx - 4, L.z1 + 26]]) { cyl(.2, .35, 6, bark, x, 3, z, 8); for (let i = 0; i < 7; i++) { const br = cyl(.04, .1, 2.4, bark, x, 3.5 + i * .4, z, 6); br.rotation.set(rnd(-1.1, 1.1), rnd(0, 6), rnd(-1.1, 1.1)); } }
  // la mansión a lo lejos con ventanas encendidas y la luna
  const far = new THREE.MeshStandardMaterial({ color: '#0b0a0e', roughness: 1 });
  box(24, 12, 2, far, cx + 6, 6, L.z1 + 46); for (const s of [-1, 1]) { box(5, 18, 5, far, cx + 6 + s * 10, 9, L.z1 + 45); const roof = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 4), far); roof.position.set(cx + 6 + s * 10, 21, L.z1 + 45); roof.rotation.y = Math.PI / 4; R.root.add(roof); }
  const winM = new THREE.MeshBasicMaterial({ color: '#c97a30', fog: false });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if (Math.random() < .4) mesh(new THREE.PlaneGeometry(.9, 1.4), winM, cx - 2.5 + i * 2.4, 3 + j * 3.6, L.z1 + 44.9, { cast: false }).rotation.y = Math.PI;
  // cielo nocturno con niebla y la luna (se ve por la puerta)
  const skyT = tex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05070f'); gr.addColorStop(.6, '#1a2238'); gr.addColorStop(1, '#3a4258'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const m = g.createRadialGradient(w * .55, h * .32, 6, w * .55, h * .32, 90); m.addColorStop(0, '#f4f6ff'); m.addColorStop(.18, '#dfe6ff'); m.addColorStop(.22, 'rgba(160,180,230,.5)'); m.addColorStop(1, 'rgba(60,70,110,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(20,24,40,${.35 + Math.random() * .3})`; g.beginPath(); g.ellipse(Math.random() * w, h * (.2 + Math.random() * .3), 60 + Math.random() * 90, 10 + Math.random() * 14, 0, 0, 7); g.fill(); } });
  const sky = mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshBasicMaterial({ map: skyT, fog: false }), cx, 14, L.z1 + 60, { cast: false }); sky.rotation.y = Math.PI;
  for (let i = 0; i < 7; i++) { const f = mesh(new THREE.PlaneGeometry(14, 2.5), new THREE.MeshBasicMaterial({ map: skyT, color: '#8090b0', transparent: true, opacity: .18, depthWrite: false, fog: false }), cx + rnd(-10, 10), .9, L.z1 + 4 + i * 4, { cast: false }); f.rotation.y = Math.PI; }
  light(cx, 3.5, L.z1 + 2.5, '#8fa0e0', 16, 18, .02, { always: true }); light(cx, 4, L.z1 + 12, '#8fa0e0', 14, 20, .02, { always: true });
  light(cx, 3, L.z1 - 3, '#7f8fd0', 5, 10, .02, { always: true });
}
