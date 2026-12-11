// =====================================================================
// Sala de espera: patio del portón, de noche, con niebla
// =====================================================================
import { THREE, M, rnd, rep, R, mesh, box, rbox, cyl, sph, group, candle, light, addCol, bulb } from './wcore.js';
import { FLOORS, tex, softDot } from './gfx.js';
import { hd } from './hd.js';
import { LOBBY } from './map.js';

export let boardTex = null;
export function drawBoard(title, sub, lines = []) {
  if (!boardTex) return; const c = boardTex.image, g = c.getContext('2d');
  g.fillStyle = '#1a120c'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#c9a04a'; g.lineWidth = 10; g.strokeRect(12, 12, c.width - 24, c.height - 24);
  g.textAlign = 'center'; g.fillStyle = '#c9a04a'; g.font = '700 30px Cinzel, Georgia'; g.fillText('PRÓXIMO DESTINO', c.width / 2, 70);
  g.fillStyle = '#f3e6d0'; g.font = '900 54px Cinzel, Georgia'; g.fillText(title.toUpperCase(), c.width / 2, 150);
  g.fillStyle = '#b8a890'; g.font = 'italic 26px Georgia'; wrap(g, sub, c.width / 2, 205, c.width - 80, 32);
  g.font = '600 26px Inter, Arial'; g.fillStyle = '#e8d8c0'; lines.forEach((l, i) => g.fillText(l, c.width / 2, 300 + i * 38));
  boardTex.needsUpdate = true;
}
function wrap(g, text, x, y, maxW, lh) { const words = text.split(' '); let line = ''; for (const w of words) { const t = line + w + ' '; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = w + ' '; y += lh; } else line = t; } g.fillText(line, x, y); }

export function buildLobby() {
  const L = LOBBY, cx = (L.x0 + L.x1) / 2;
  // suelo: grava, camino de piedra
  mesh(new THREE.PlaneGeometry(60, 50).rotateX(-Math.PI / 2), hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.dirt.map, 12, 10), roughness: 1 }), 'dirt', 12, 10, { owner: 'lobby' }), cx, 0, 10, { cast: false });
  mesh(new THREE.PlaneGeometry(3.6, 18).rotateX(-Math.PI / 2), hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 1.5, 7), roughness: .9 }), 'stone', 1.5, 7, { owner: 'lobby' }), cx, .01, 9, { cast: false });
  mesh(new THREE.RingGeometry(2.1, 3.6, 40).rotateX(-Math.PI / 2), hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 4, 1), roughness: .9 }), 'stone', 4, 1, { owner: 'lobby' }), L.fountain.x, .012, L.fountain.z, { cast: false });
  // muro norte con el gran portón y el arco
  const stone = hd(new THREE.MeshStandardMaterial({ map: rep(FLOORS.stone.map, 6, 2), color: '#77706a', roughness: .95 }), 'stone', 6, 2, { owner: 'lobby' });
  box(8.4, 4.2, .8, stone, L.x0 + 4.2, 2.1, L.z0 - .4); box(8.4, 4.2, .8, stone, L.x1 - 4.2, 2.1, L.z0 - .4);
  for (const s of [-1, 1]) { rbox(1.1, 5.6, 1.1, .05, stone, cx + s * 1.9, 2.8, L.z0 - .4); const urn = sph(.38, stone, cx + s * 1.9, 5.9, L.z0 - .4); urn.scale.y = 1.2; light(cx + s * 1.9, 4.9, L.z0 + .4, '#ff9a40', 10, 9, .25, { always: true }); candle(cx + s * 1.9, 5.5, L.z0 + .1, 0); }
  addCol(L.x0, L.z0 - 1, L.x1, L.z0);
  // portón de hierro
  const iron = M.iron, bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, 4.4, 6), iron, 40); const mm = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < 18; i++) { const x = cx - 1.35 + i * .16; mm.makeTranslation(x, 2.2 + Math.sin(i / 17 * Math.PI) * .25, L.z0 - .4); bars.setMatrixAt(n++, mm); }
  bars.count = n; R.root.add(bars);
  box(2.9, .08, .08, iron, cx, .5, L.z0 - .4); box(2.9, .08, .08, iron, cx, 3.6, L.z0 - .4);
  // letrero del arco
  const sign = tex(1024, 192, g => { g.clearRect(0, 0, 1024, 192); g.textAlign = 'center'; g.font = '900 120px Cinzel, Georgia'; g.lineWidth = 10; g.strokeStyle = '#000'; g.strokeText('AMONG TERROR', 512, 140); const gr = g.createLinearGradient(0, 30, 0, 160); gr.addColorStop(0, '#e8c070'); gr.addColorStop(1, '#7a4a18'); g.fillStyle = gr; g.fillText('AMONG TERROR', 512, 140); });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(2.4, .07, 8, 40, Math.PI), iron); arc.position.set(cx, 5.1, L.z0 - .4); R.root.add(arc);
  mesh(new THREE.PlaneGeometry(4.6, .86), new THREE.MeshBasicMaterial({ map: sign, transparent: true, fog: false }), cx, 6.25, L.z0 - .35, { cast: false });
  // la mansión al fondo (silueta con ventanas)
  const far = new THREE.MeshStandardMaterial({ color: '#0d0b10', roughness: 1 });
  box(26, 14, 2, far, cx, 7, L.z0 - 18); for (const s of [-1, 1]) { box(5, 20, 5, far, cx + s * 11, 10, L.z0 - 17); const roof = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 4), far); roof.position.set(cx + s * 11, 23, L.z0 - 17); roof.rotation.y = Math.PI / 4; R.root.add(roof); }
  const roofC = new THREE.Mesh(new THREE.ConeGeometry(14, 7, 4), far); roofC.position.set(cx, 17.5, L.z0 - 18); roofC.rotation.y = Math.PI / 4; roofC.scale.z = .3; R.root.add(roofC);
  const winM = new THREE.MeshBasicMaterial({ color: '#c97a30', fog: false });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) if (Math.random() < .45) mesh(new THREE.PlaneGeometry(.9, 1.4), winM, cx - 9.6 + i * 2.4, 3 + j * 3.8, L.z0 - 16.9, { cast: false });
  // reja lateral y sur
  const fence = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0); const b = new THREE.InstancedMesh(new THREE.CylinderGeometry(.025, .025, 2.2, 6), iron, Math.ceil(len / .2) + 1); let k = 0; for (let s = 0; s <= len; s += .2) { mm.makeTranslation(x0 + (x1 - x0) * s / len, 1.1, z0 + (z1 - z0) * s / len); b.setMatrixAt(k++, mm); } b.count = k; R.root.add(b); box(Math.abs(x1 - x0) + .05, .06, Math.abs(z1 - z0) + .05, iron, (x0 + x1) / 2, 2.05, (z0 + z1) / 2, { cast: false }); addCol(Math.min(x0, x1) - .1, Math.min(z0, z1) - .1, Math.max(x0, x1) + .1, Math.max(z0, z1) + .1); };
  fence(L.x0, L.z0, L.x0, L.z1); fence(L.x1, L.z0, L.x1, L.z1); fence(L.x0, L.z1, L.x1, L.z1);
  // fuente con ángel
  const f = L.fountain; cyl(f.r, f.r + .1, .55, stone, f.x, .27, f.z, 32); cyl(f.r - .15, f.r - .15, .05, new THREE.MeshPhysicalMaterial({ color: '#081418', roughness: 0, clearcoat: 1 }), f.x, .5, f.z, 32);
  cyl(.2, .26, 1.6, stone, f.x, 1, f.z, 12); cyl(.65, .3, .18, stone, f.x, 1.8, f.z, 20);
  const ang = group(f.x, f.z); const body = mesh(new THREE.ConeGeometry(.28, 1, 12), M.marble, 0, 2.4, 0, { parent: ang }); sph(.15, M.marble, 0, 3, 0, { parent: ang }); for (const s of [-1, 1]) { const w = box(.05, .7, .45, M.marble, s * .22, 2.7, -.15, { parent: ang }); w.rotation.z = s * .5; }
  addCol(f.x - f.r, f.z - f.r, f.x + f.r, f.z + f.r);
  // farolas
  for (const [x, z] of [[L.x0 + 1.5, 3], [L.x1 - 1.5, 3], [L.x0 + 1.5, 15], [L.x1 - 1.5, 15]]) { cyl(.06, .1, 3, iron, x, 1.5, z, 8); const l = cyl(.2, .14, .4, new THREE.MeshStandardMaterial({ color: '#ffd08a', emissive: '#ffa040', emissiveIntensity: 2.5 }), x, 3.1, z, 8); l.castShadow = false; light(x, 3, z, '#ffb060', 13, 11, .15, { always: true }); addCol(x - .15, z - .15, x + .15, z + .15); }
  // libro de invitados (personalizar) y tablón (mapa elegido)
  const b = L.book; cyl(.08, .14, 1.05, M.darkWood, b.x, .52, b.z, 10); const bk = rbox(.55, .06, .4, .02, M.velvetRed, b.x, 1.1, b.z); bk.rotation.x = -.35; const pg = box(.5, .02, .36, new THREE.MeshStandardMaterial({ color: '#e8dcc0', emissive: '#3a3020' }), b.x, 1.14, b.z - .01, { cast: false }); pg.rotation.x = -.35; candle(b.x + .35, .02, b.z + .3, .0); addCol(b.x - .3, b.z - .3, b.x + .3, b.z + .3);
  const B = L.board; const c = document.createElement('canvas'); c.width = 640; c.height = 480; boardTex = new THREE.CanvasTexture(c); boardTex.colorSpace = THREE.SRGBColorSpace;
  for (const s of [-1, 1]) cyl(.06, .06, 2.6, M.darkWood, B.x + s * 1, 1.3, B.z, 8);
  const bm = mesh(new THREE.PlaneGeometry(1.9, 1.42), new THREE.MeshStandardMaterial({ map: boardTex, emissive: '#ffffff', emissiveMap: boardTex, emissiveIntensity: .35, roughness: .8 }), B.x, 1.75, B.z + .03, { cast: false }); bm.userData.dynamic = true;
  box(2.05, 1.56, .06, M.darkWood, B.x, 1.75, B.z); addCol(B.x - 1.1, B.z - .2, B.x + 1.1, B.z + .2); light(B.x, 2.6, B.z + 1.2, '#ffc890', 5, 5, .1, { always: true });
  drawBoard('La Mansión', 'Esperando al anfitrión…');
  // árboles muertos, lápidas y cuervos
  const bark = new THREE.MeshStandardMaterial({ color: '#15100c', roughness: 1 });
  for (const [x, z] of [[L.x0 - 4, 4], [L.x1 + 4, 7], [L.x0 - 5, 14], [L.x1 + 5, 16], [L.x0 - 9, 9], [L.x1 + 9, 3], [cx - 6, L.z1 + 6], [cx + 7, L.z1 + 5]]) { cyl(.2, .35, 6, bark, x, 3, z, 8); for (let i = 0; i < 7; i++) { const br = cyl(.05, .12, 2.4, bark, x, 3.5 + i * .4, z, 6); br.rotation.set(rnd(-1.1, 1.1), rnd(0, 6), rnd(-1.1, 1.1)); } }
  for (let i = 0; i < 10; i++) { const x = i < 5 ? L.x0 - rnd(1.5, 6) : L.x1 + rnd(1.5, 6), z = rnd(2, 17); const t = rbox(.6, rnd(.8, 1.2), .18, .08, stone, x, .45, z); t.rotation.set(rnd(-.15, .15), rnd(-.4, .4), rnd(-.15, .15)); }
  light(cx, 4.5, 9, '#7f8fd0', 6, 16, .02, { always: true });
}
