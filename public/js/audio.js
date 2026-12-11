// =====================================================================
// Audio: música de suspenso, ambiente por sala, sustos, efectos y voces 3D
// =====================================================================
export let AC = null;
const bus = {};
let noiseBuf, pinkBuf, reverb;
export const vol = { master: .8, music: .45, sfx: .8, voice: 1 };
const rnd = (a, b) => a + Math.random() * (b - a);

export function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  bus.master = AC.createGain(); bus.master.connect(AC.destination);
  for (const k of ['music', 'sfx', 'voice', 'amb']) { bus[k] = AC.createGain(); bus[k].connect(bus.master); }
  const len = AC.sampleRate * 3.5, ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
  reverb = AC.createConvolver(); reverb.buffer = ir; const rg = AC.createGain(); rg.gain.value = .55; reverb.connect(rg); rg.connect(bus.music);
  bus.verb = AC.createGain(); bus.verb.gain.value = .3; bus.verb.connect(reverb);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // ruido rosa (más suave que el blanco)
  pinkBuf = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); const p = pinkBuf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < p.length; i++) { const w = Math.random() * 2 - 1; b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
  // reverb de la sala (dos convolvers que se cruzan para cambiar sin cortes)
  bus.room = AC.createGain(); bus.room.gain.value = 1;
  bus.roomV = [0, 1].map(() => { const c = AC.createConvolver(), g = AC.createGain(); g.gain.value = 0; bus.room.connect(c); c.connect(g); g.connect(bus.sfx); return { c, g }; });
  applyVolumes(); buildAmbience(); loadSounds();
}

// =====================================================================
// SONIDOS HD (archivos creados desde cero con tools/gensnd.py)
// Si algo no carga, se usa el sonido sintetizado de antes.
// =====================================================================
const SB = {}; let sndMan = null, curVerb = 'room', verbIdx = 0;
async function loadSounds() {
  try {
    sndMan = await (await fetch('snd/manifest.json')).json();
    const names = ['drag_loop', 'lid_open', 'lid_close', 'batt_out', 'batt_in', 'switch', 'pickup', 'screw', 'lamp_die', 'gunshot', 'slam', 'stinger', 'breath_in', 'breath_out', 'locker_open', 'locker_close', 'amb_rain', 'amb_wind', 'amb_hum', 'amb_boiler', 'amb_tent', 'amb_fire', 'ir_room', 'ir_hall', 'ir_tiled', 'ir_tent', 'ir_outside', 'ir_stone'];
    for (const [k, n] of Object.entries(sndMan)) for (let i = 0; i < n; i++) names.push(`${k}_${i}`);
    await Promise.all(names.map(async n => { try { SB[n] = await AC.decodeAudioData(await (await fetch(`snd/${n}.ogg`)).arrayBuffer()); } catch { } }));
    hdAmbience(); setVerb(curVerb, true);
  } catch { }
}
export const soundsLoaded = () => Object.keys(SB).length;
const pick = k => { const n = sndMan?.[k]; return n ? SB[`${k}_${Math.random() * n | 0}`] : null; };
function play(buf, { v = 1, out = bus.sfx, rate = 1, verb = 0, delay = 0, lpf = 0 } = {}) {
  if (!AC || !buf) return false;
  const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
  const g = AC.createGain(); g.gain.value = v; let n = src;
  if (lpf) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpf; src.connect(f); n = f; }
  n.connect(g); g.connect(out);
  if (verb) { const vg = AC.createGain(); vg.gain.value = verb; g.connect(vg); vg.connect(bus.room); }
  src.start(AC.currentTime + delay); return true;
}
// tipo de reverb según el lugar: room · hall · tiled · tent · outside · stone
export function setVerb(kind, force) {
  if (!AC || !bus.roomV || (kind === curVerb && !force)) return; curVerb = kind;
  const buf = SB['ir_' + kind]; if (!buf) return;
  const t = AC.currentTime, a = bus.roomV[verbIdx], b = bus.roomV[verbIdx ^= 1];
  b.c.buffer = buf; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(kind === 'outside' ? .5 : 1, t, .25); a.g.gain.setTargetAtTime(0, t, .25);
}
// superficie de los pasos según el piso
export const SURF = { parquet: 'wood', wood: 'wood', wood2: 'wood', stone: 'stone', marble: 'tile', checker: 'tile', tiles: 'tile', tilesG: 'tile', tilesW: 'tile', linoleum: 'lino', carpet: 'carpet', metal: 'metal', sawdust: 'dirt', dirt: 'dirt', hay: 'hay' };
// capas de ambiente HD (sustituyen a las sintetizadas cuando cargan)
const TRIM = { lluvia: 2.2, viento: 1.6, zumbido: .55, caldera: .9, fuego: 1.2, carpa: 1.6 };
function hdAmbience() {
  const map = { lluvia: 'amb_rain', viento: 'amb_wind', zumbido: 'amb_hum', caldera: 'amb_boiler', fuego: 'amb_fire', carpa: 'amb_tent' };
  L.hd = {};
  for (const [k, n] of Object.entries(map)) { if (!SB[n]) continue; const s = loopSrc(SB[n]), g = AC.createGain(); g.gain.value = 0; s.connect(g); g.connect(bus.amb); L.hd[k] = g; }
}
export function applyVolumes() { if (!AC) return; const t = AC.currentTime; bus.master.gain.setTargetAtTime(vol.master, t, .05); bus.music.gain.setTargetAtTime(vol.music * .9, t, .05); bus.sfx.gain.setTargetAtTime(vol.sfx, t, .05); bus.amb.gain.setTargetAtTime(vol.sfx * .9, t, .05); bus.voice.gain.setTargetAtTime(vol.voice * 1.4, t, .05); }
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

// =====================================================================
// AMBIENTE POR SALA (capas que suben y bajan según dónde estás)
// =====================================================================
const L = {};
function loopSrc(buf) { const s = AC.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, rnd(0, 2)); return s; }
function buildAmbience() {
  // lluvia suave (solo cerca de ventanas o fuera)
  { const s = loopSrc(pinkBuf), hp = AC.createBiquadFilter(), lp = AC.createBiquadFilter(), g = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = 400; lp.type = 'lowpass'; lp.frequency.value = 3500; g.gain.value = 0; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(bus.amb); L.lluvia = g; }
  // viento con ráfagas
  { const s = loopSrc(pinkBuf), bp = AC.createBiquadFilter(), g = AC.createGain(), gust = AC.createGain(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 1.6; g.gain.value = 0; gust.gain.value = .5;
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .09; lg.gain.value = 260; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    const lfo2 = AC.createOscillator(), lg2 = AC.createGain(); lfo2.frequency.value = .13; lg2.gain.value = .45; lfo2.connect(lg2); lg2.connect(gust.gain); lfo2.start();
    s.connect(bp); bp.connect(gust); gust.connect(g); g.connect(bus.amb); L.viento = g; }
  // zumbido eléctrico (fluorescentes)
  { const g = AC.createGain(), bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 120; bp.Q.value = 3; g.gain.value = 0;
    for (const [f, v] of [[60, .5], [120, .35], [180, .15]]) { const o = AC.createOscillator(), og = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; og.gain.value = v; o.connect(og); og.connect(bp); o.start(); }
    bp.connect(g); g.connect(bus.amb); L.zumbido = g; }
  // caldera / generador
  { const s = loopSrc(pinkBuf), lp = AC.createBiquadFilter(), g = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 110; g.gain.value = 0; s.connect(lp); lp.connect(g); const o = AC.createOscillator(); o.frequency.value = 38; const og = AC.createGain(); og.gain.value = .2; o.connect(og); og.connect(g); o.start(); g.connect(bus.amb); L.caldera = g; }
  // fuego (chimeneas)
  { const s = loopSrc(pinkBuf), lp = AC.createBiquadFilter(), g = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 600; g.gain.value = 0; s.connect(lp); lp.connect(g); g.connect(bus.amb); L.fuego = g; }
  L.tags = new Set(); L.lastTick = 0; L.nextDrip = 0; L.nextCreak = AC.currentTime + 8; L.callT = 0;
}
// tags: etiquetas de la sala actual · outside: fuera del edificio · fire: cercanía a un fuego (0..1)
export function setAmbience(tags, { outside = false, fire = 0, rainy = true } = {}) {
  if (!AC || !L.lluvia) return; const t = AC.currentTime, T = new Set(tags);
  const lvl = { lluvia: (T.has('lluvia') ? .03 : 0) + (outside && rainy ? .06 : 0), viento: T.has('viento') || outside ? .05 : .012, zumbido: T.has('zumbido') ? .018 : 0, caldera: T.has('caldera') ? .12 : 0, fuego: fire * .12 };
  lvl.carpa = T.has('carpa') ? .05 : 0;
  for (const k in lvl) {
    if (L.hd?.[k]) { L.hd[k].gain.setTargetAtTime(lvl[k] * TRIM[k], t, .8); if (L[k]) L[k].gain.setTargetAtTime(0, t, .8); }
    else if (L[k]) L[k].gain.setTargetAtTime(lvl[k], t, .8);
  }
  L.tags = T; L.outside = outside;
  // sonidos sueltos
  if (T.has('reloj') && t - L.lastTick > 1) { L.lastTick = t; L.tt = !L.tt; click(L.tt ? 2400 : 1900, .025); }
  if (T.has('goteo') && t > L.nextDrip) { L.nextDrip = t + rnd(1.2, 4); drip(); }
  if (t > L.nextCreak) { L.nextCreak = t + rnd(10, 25); if (!outside) creakAt(L.near ? { x: L.near.x + rnd(-6, 6), y: 2.5, z: L.near.z + rnd(-6, 6) } : null); }
  if (T.has('feria') && t > L.callT) { L.callT = t + 9; calliope(); }
}
function click(f, v) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + .03); o.connect(g); g.connect(bus.amb); o.start(); o.stop(AC.currentTime + .04); }
function drip() { const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = rnd(900, 1500); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + .05); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g); g.connect(bus.amb); g.connect(bus.verb); o.start(t); o.stop(t + .2); }
// melodía de feria lejana y desafinada
function calliope() {
  const t0 = AC.currentTime, mel = [67, 66, 67, 71, 69, 67, 64, 62, 64, 66, 67, 62];
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const g = AC.createGain(); g.gain.value = .018; lp.connect(g); g.connect(bus.amb); g.connect(bus.verb);
  mel.forEach((n, i) => { const t = t0 + i * .38, o = AC.createOscillator(), og = AC.createGain(); o.type = 'square'; o.frequency.value = NOTE(n) * (1 + Math.sin(i) * .012); o.detune.setValueAtTime(rnd(-30, 30), t); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(1, t + .02); og.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(og); og.connect(lp); o.start(t); o.stop(t + .36); });
}

// =====================================================================
// MÚSICA DE SUSPENSO (generada)
// =====================================================================
let mode = 'none', timer = null, nextA = 0, nextB = 0, nextC = 0, step = 0;
const voicesM = [];
export function setMusic(m) {
  if (!AC || m === mode) return; mode = m;
  voicesM.splice(0).forEach(v => { try { v.g.gain.setTargetAtTime(0, AC.currentTime, 1.5); setTimeout(() => v.o.forEach(o => o.stop()), 6000); } catch { } });
  clearInterval(timer); if (m === 'none') return;
  const t = AC.currentTime; nextA = t + .1; nextB = t + 1.5; nextC = t + 6; step = 0;
  timer = setInterval(schedule, 200);
}
// colchón grave disonante
function drone(notes, t, dur, v = .035, cutoff = 500) {
  const g = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = .7;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .45); g.gain.linearRampToValueAtTime(0, t + dur + 2);
  g.connect(lp); lp.connect(bus.music); lp.connect(reverb);
  const os = []; for (const n of notes) for (const det of [-6, 7]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTE(n); o.detune.value = det; const trem = AC.createGain(); trem.gain.value = 1; const lf = AC.createOscillator(); lf.frequency.value = rnd(.15, .4); const lfg = AC.createGain(); lfg.gain.value = .3; lf.connect(lfg); lfg.connect(trem.gain); lf.start(t); lf.stop(t + dur + 2.5); o.connect(trem); trem.connect(g); o.start(t); o.stop(t + dur + 2.5); os.push(o, lf); }
  voicesM.push({ g, o: os }); if (voicesM.length > 6) voicesM.shift();
}
// caja de música desafinada
function box(n, t, v = .04, detune = 0) {
  const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), g2 = AC.createGain();
  o.type = 'sine'; o.frequency.value = NOTE(n); o.detune.value = detune; o2.type = 'sine'; o2.frequency.value = NOTE(n) * 4.02; g2.gain.value = .14;
  o2.connect(g2); g2.connect(g); o.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4);
  g.connect(bus.music); g.connect(reverb); o.start(t); o2.start(t); o.stop(t + 2.5); o2.stop(t + 2.5);
}
// violín agudo que chirría (muy suave)
function screech(t, n = 88, v = .012) { const o = AC.createOscillator(), g = AC.createGain(), bp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(NOTE(n), t); o.frequency.linearRampToValueAtTime(NOTE(n) * 1.03, t + 4); const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = 6; vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency); bp.type = 'bandpass'; bp.frequency.value = NOTE(n); bp.Q.value = 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 4.5); o.connect(bp); bp.connect(g); g.connect(bus.music); g.connect(reverb); o.start(t); vib.start(t); o.stop(t + 4.6); vib.stop(t + 4.6); }
function pulse(t, f = 55, v = .14) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(30, t + .3); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g); g.connect(bus.music); o.start(t); o.stop(t + .4); }
const LULLABY = [69, 72, 76, 75, 72, 69, 68, 71, 74, 72, 69, 64];
function schedule() {
  const now = AC.currentTime;
  if (mode === 'menu') {
    while (nextA < now + .5) { drone([33, 40, 41], nextA, 14, .03, 380); nextA += 14; }
    while (nextB < now + .5) { const n = LULLABY[step % LULLABY.length]; box(n, nextB, .045, Math.sin(step * .7) * 18); if (step % 4 === 3) box(n - 12, nextB, .03); step++; nextB += step % 12 === 0 ? 3 : .75; }
    while (nextC < now + .5) { if (Math.random() < .5) screech(nextC, 84 + (Math.random() * 6 | 0), .008); nextC += rnd(14, 24); }
  } else if (mode === 'game' || mode === 'tension') {
    const tens = mode === 'tension';
    while (nextA < now + .5) { drone(Math.random() < .5 ? [28, 34, 35] : [29, 35, 36], nextA, 16, tens ? .05 : .035, tens ? 700 : 380); nextA += 16; }
    while (nextB < now + .5) { if (Math.random() < .35) { const n = [72, 75, 76, 79, 80][Math.random() * 5 | 0]; box(n, nextB, .022, rnd(-25, 25)); } nextB += rnd(2.5, 6); }
    while (nextC < now + .5) { screech(nextC, 86 + (Math.random() * 4 | 0), tens ? .016 : .009); nextC += rnd(18, 34); }
    if (tens) { if (!schedule.p || schedule.p < now) schedule.p = now + .1; while (schedule.p < now + .5) { pulse(schedule.p, 50, .1); schedule.p += .55; } }
  } else if (mode === 'meeting') {
    while (nextA < now + .5) { drone([33, 39, 40], nextA, 10, .035, 600); nextA += 10; }
    while (nextB < now + .5) { click(step % 2 ? 1800 : 2300, .02); if (step % 4 === 0) pulse(nextB, 60, .12); if (step % 8 === 4) box([76, 77][step / 8 % 2 | 0], nextB, .025); step++; nextB += .5; }
  }
}

// =====================================================================
// EFECTOS
// =====================================================================
function noise(dur, { f = 1000, q = 1, v = .3, type = 'lowpass', delay = 0, out = bus.sfx, verb = false, buf = noiseBuf, sweep = null } = {}) {
  if (!AC) return; const s = AC.createBufferSource(); s.buffer = buf; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = AC.createGain(), t0 = AC.currentTime + delay; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(out); if (verb) g.connect(bus.verb); s.start(t0, rnd(0, 2)); s.stop(t0 + dur + .05); return g;
}
function tone(f, dur, { type = 'sine', v = .2, to = null, delay = 0, out = bus.sfx, verb = false, attack = .005 } = {}) {
  if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + attack); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(out); if (verb) g.connect(bus.verb); o.start(t0); o.stop(t0 + dur + .05);
}
// voz sintética (formantes) para risas, gritos y susurros
function vocal(f0, dur, { vowel = 'a', v = .2, out = bus.sfx, glide = null, delay = 0, breathy = 0 } = {}) {
  if (!AC) return; const F = { a: [800, 1150, 2900], e: [400, 1600, 2700], i: [300, 2200, 3000], o: [450, 800, 2830], u: [325, 700, 2530] }[vowel];
  const t0 = AC.currentTime + delay, src = AC.createOscillator(); src.type = 'sawtooth'; src.frequency.setValueAtTime(f0, t0); if (glide) src.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
  const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = 5.5; vg.gain.value = f0 * .03; vib.connect(vg); vg.connect(src.frequency);
  const g = AC.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .03); g.gain.linearRampToValueAtTime(v * .8, t0 + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  for (const [i, f] of F.entries()) { const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 9; const bg = AC.createGain(); bg.gain.value = [1, .6, .3][i]; src.connect(bp); bp.connect(bg); bg.connect(g); }
  if (breathy) { const n = AC.createBufferSource(); n.buffer = noiseBuf; const nb = AC.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = F[1]; nb.Q.value = 2; const ng = AC.createGain(); ng.gain.value = breathy; n.connect(nb); nb.connect(ng); ng.connect(g); n.start(t0); n.stop(t0 + dur); }
  g.connect(out); g.connect(bus.verb); src.start(t0); vib.start(t0); src.stop(t0 + dur + .05); vib.stop(t0 + dur + .05);
}
function panner(x, y, z, ref = 1.5) { const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.2; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(bus.sfx); setTimeout(() => p.disconnect(), 6000); return p; }
const at = (pos, fn) => { if (!AC) return; const out = pos ? panner(pos.x, pos.y ?? 1.5, pos.z) : bus.sfx; fn(out); };
function creakAt(pos) { at(pos, out => { if (play(pick('creak'), { out, v: .5, rate: rnd(.8, 1.15), verb: .5 })) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), bp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(70, 110), t); for (let i = 1; i < 8; i++) o.frequency.setValueAtTime(rnd(60, 140), t + i * .12); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .1); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(bp); bp.connect(g); g.connect(out); g.connect(bus.verb); o.start(t); o.stop(t + 1.1); }); }

// ---------------- v0.6: gritos, objetos que caen, puertas, pilas y susurros ----------------
// grito que se oye en todo el mapa: cerca suena fuerte; lejos o detrás de paredes, apagado y con eco
export function scream(pos, me, clear) {
  if (!AC) return; const d = pos && me ? Math.hypot(pos.x - me.x, pos.z - me.z) : 0;
  const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.refDistance = 4; p.maxDistance = 400; p.rolloffFactor = .01;
  if (pos) { p.positionX.value = pos.x; p.positionY.value = 1.6; p.positionZ.value = pos.z; } p.connect(bus.sfx); setTimeout(() => p.disconnect(), 6000);
  const far = Math.min(1, d / 55), lpf = !clear ? 900 + (1 - far) * 1600 : d > 18 ? 2600 - far * 1500 : 0;
  play(pick('scream'), { out: p, v: 1.25 * (1 - far * .7), rate: rnd(.94, 1.06), lpf, verb: .35 + far * .8 });
}
// ---------- arrastrar cuerpos: roce continuo que sigue al cuerpo ----------
const DRAG_LPF = { wood: 2600, tile: 4200, stone: 3400, lino: 3000, metal: 3800, carpet: 900, dirt: 1800, hay: 1500 };
export function dragLoop() {
  if (!AC || !SB.drag_loop) return null;
  const s = loopSrc(SB.drag_loop), f = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createPanner();
  f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0;
  p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.3;
  const vg = AC.createGain(); vg.gain.value = .35;
  s.connect(f); f.connect(g); g.connect(p); p.connect(bus.sfx); g.connect(vg); vg.connect(bus.room);
  return {
    set(x, z, speed, surf) { const t = AC.currentTime; p.positionX.setTargetAtTime(x, t, .05); p.positionY.setTargetAtTime(.2, t, .05); p.positionZ.setTargetAtTime(z, t, .05);
      g.gain.setTargetAtTime(Math.min(1.1, speed / 2.3) * 1.15, t, .12); s.playbackRate.setTargetAtTime(.8 + Math.min(.45, speed * .15), t, .2); f.frequency.setTargetAtTime(DRAG_LPF[surf] || 2600, t, .2); },
    stop() { const t = AC.currentTime; g.gain.setTargetAtTime(0, t, .08); setTimeout(() => { try { s.stop(); p.disconnect(); vg.disconnect(); } catch { } }, 600); }
  };
}
export function grabBody(pos) { at(pos, out => play(pick('grab'), { out, v: 1, rate: rnd(.9, 1.08), verb: .3 })); }
export function dropBody(pos) { at(pos, out => play(pick('bdrop'), { out, v: 1.2, rate: rnd(.9, 1.06), verb: .45 })); }
export function strain() { play(pick('strain'), { v: .55, rate: rnd(.92, 1.08), verb: .15 }); }
export function fall(kind, pos) { at(pos, out => play(pick(kind), { out, v: 1.1, rate: rnd(.9, 1.1), verb: .45 })); }
export function door(pos, slam) { at(pos, out => play(slam ? SB.slam : pick('door'), { out, v: slam ? 1.3 : .9, rate: rnd(.88, 1.08), verb: .5 })); }
export const sfx1 = (name, v = .8, rate = 1) => play(SB[name], { v, rate });
// susurro con el nombre del jugador, creado al momento (voz sin tono: solo aire pasando por la boca)
const WCACHE = new Map();
const VOW = { a: [800, 1250, 2600], e: [480, 1850, 2600], i: [320, 2250, 3000], o: [500, 880, 2500], u: [340, 760, 2400] };
function phonemes(txt) {
  let s = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zñ ]/g, '');
  s = s.replace(/qu/g, 'k').replace(/c([ei])/g, 's$1').replace(/g([ei])/g, 'j$1').replace(/ch/g, 'C').replace(/ll/g, 'y').replace(/rr/g, 'r').replace(/h/g, '').replace(/c/g, 'k').replace(/z/g, 's').replace(/v/g, 'b').replace(/x/g, 'ks').replace(/w/g, 'u');
  const out = [];
  for (const ch of s) {
    if (ch === ' ') out.push({ k: 'pause', d: .18 });
    else if (VOW[ch]) out.push({ k: 'v', f: VOW[ch], d: .16, a: .9 });
    else if (ch === 'y') out.push({ k: 'v', f: [300, 2200, 2900], d: .08, a: .6 });
    else if (ch === 's') out.push({ k: 'n', f: 6500, q: 1.2, d: .17, a: .55 });
    else if (ch === 'f') out.push({ k: 'n', f: 4000, q: .6, d: .13, a: .2 });
    else if (ch === 'j') out.push({ k: 'n', f: 2200, q: 1.5, d: .14, a: .45 });
    else if (ch === 'C') out.push({ k: 'stop', f: 3800, d: .05 }, { k: 'n', f: 3800, q: 1.4, d: .1, a: .5 });
    else if ('ptkbdg'.includes(ch)) out.push({ k: 'stop', f: 'pb'.includes(ch) ? 900 : 'td'.includes(ch) ? 4200 : 1900, d: .05 });
    else if ('mnñ'.includes(ch)) out.push({ k: 'v', f: [260, 1150, 2400], d: .09, a: .35 }, ...(ch === 'ñ' ? [{ k: 'v', f: [300, 2200, 2900], d: .05, a: .4 }] : []));
    else if (ch === 'l') out.push({ k: 'v', f: [360, 1300, 2600], d: .08, a: .45 });
    else if (ch === 'r') out.push({ k: 'v', f: [420, 1350, 2400], d: .05, a: .4 });
  }
  // la vocal acentuada (la penúltima) y la última se alargan: suena más lento y más tétrico
  const vs = out.map((p, i) => p.k === 'v' && p.a > .8 ? i : -1).filter(i => i >= 0);
  if (vs.length) { out[vs[Math.max(0, vs.length - 2)]].d *= 2.2; out[vs[vs.length - 1]].d *= 3; }
  return out;
}
export async function whisperBuffer(txt) {
  if (!AC) return null; const key = txt.toLowerCase(); if (WCACHE.has(key)) return WCACHE.get(key);
  const ph = phonemes(txt); if (!ph.length) return null;
  const dur = ph.reduce((a, p) => a + p.d, 0) + .6, sr = AC.sampleRate, oc = new OfflineAudioContext(1, Math.ceil(dur * sr), sr);
  const nb = oc.createBuffer(1, Math.ceil(dur * sr), sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = oc.createBufferSource(); src.buffer = nb;
  const vg = oc.createGain(), ng = oc.createGain(), nf = oc.createBiquadFilter(); vg.gain.value = 0; ng.gain.value = 0; nf.type = 'bandpass';
  // cada formante con dos filtros seguidos: más definido, menos siseo
  const F = [0, 1, 2].map(i => { const f = oc.createBiquadFilter(), f2 = oc.createBiquadFilter(), g = oc.createGain(); f.type = f2.type = 'bandpass'; f.Q.value = f2.Q.value = [5, 8, 9][i]; g.gain.value = [5, 3.5, 2][i]; src.connect(f); f.connect(f2); f2.connect(g); g.connect(vg); return { frequency: { linearRampToValueAtTime: (v, t) => { f.frequency.linearRampToValueAtTime(v, t); f2.frequency.linearRampToValueAtTime(v, t); } } }; });
  src.connect(nf); nf.connect(ng); vg.connect(oc.destination); ng.connect(oc.destination);
  let t = .08; const ramp = (prm, v, at) => prm.linearRampToValueAtTime(v, at);
  for (const p of ph) {
    const a = t + Math.min(.03, p.d / 3);
    if (p.k === 'v') { F.forEach((f, i) => ramp(f.frequency, p.f[i], a)); ramp(vg.gain, p.a * 1.6, a); ramp(ng.gain, 0, a); ramp(vg.gain, p.a * 1.4, t + p.d); }
    else if (p.k === 'n') { nf.frequency.setValueAtTime(p.f, t); nf.Q.setValueAtTime(p.q, t); ramp(vg.gain, 0, a); ramp(ng.gain, p.a, a); ramp(ng.gain, p.a * .8, t + p.d); }
    else if (p.k === 'stop') { ramp(vg.gain, 0, t + .015); ramp(ng.gain, 0, t + .015); nf.frequency.setValueAtTime(p.f, t + p.d - .02); nf.Q.setValueAtTime(1, t + p.d - .02); ng.gain.setValueAtTime(.7, t + p.d - .015); ramp(ng.gain, 0, t + p.d); }
    else { ramp(vg.gain, 0, a); ramp(ng.gain, 0, a); }
    t += p.d;
  }
  ramp(vg.gain, 0, t + .25); ramp(ng.gain, 0, t + .1);
  src.start(0); const buf = await oc.startRendering(); WCACHE.set(key, buf); return buf;
}
export async function whisperName(txt, pos) {
  const buf = await whisperBuffer(txt); if (!buf) return false;
  at(pos, out => { play(buf, { out, v: 1.1, rate: rnd(.86, .96), verb: .9 }); play(buf, { out, v: .4, rate: rnd(.7, .78), verb: 1, delay: .35, lpf: 2500 }); });
  return true;
}

export const SFX = {
  step: (soft, surf = 'wood') => play(pick('step_' + surf), { v: soft ? .14 : .42, rate: rnd(.93, 1.07), lpf: soft ? 1600 : 0, verb: .25 }) || noise(.09, { f: soft ? 260 : 480, v: soft ? .035 : .1 }),
  thunder: () => { if (play(pick('thunder'), { v: .9, delay: rnd(.3, 1.2), rate: rnd(.85, 1.1) })) return; noise(3.5, { f: 140, v: .7, delay: rnd(.3, 1.2), buf: pinkBuf }); noise(1.2, { f: 700, v: .15, delay: rnd(.2, .4), buf: pinkBuf }); },
  swing: () => noise(.18, { f: 2500, q: 2, type: 'bandpass', v: .35 }),
  stab: () => { noise(.12, { f: 300, v: .7 }); tone(90, .25, { type: 'square', v: .2, to: 40 }); noise(.3, { f: 1200, q: 3, type: 'bandpass', v: .25, delay: .05 }); },
  choke: () => { for (let i = 0; i < 6; i++) vocal(rnd(110, 150), .25, { vowel: 'u', v: .12, delay: i * .22, breathy: .4 }); noise(1.4, { f: 400, q: 6, type: 'bandpass', v: .2, buf: pinkBuf }); },
  crack: () => { noise(.05, { f: 3000, type: 'highpass', v: .9 }); noise(.12, { f: 1500, q: 2, type: 'bandpass', v: .6, delay: .03 }); tone(160, .1, { type: 'square', v: .3, to: 60, delay: .02 }); },
  drag: () => { noise(1.8, { f: 300, q: 3, type: 'bandpass', v: .35, sweep: 120, buf: pinkBuf }); vocal(420, 1.4, { vowel: 'a', v: .1, glide: 180, delay: .2 }); },
  kill: () => { tone(55, 1.8, { type: 'sawtooth', v: .3, to: 28 }); tone(880, 1, { type: 'sawtooth', v: .05, to: 830, verb: true }); tone(932, 1, { type: 'sawtooth', v: .05, to: 880, verb: true }); },
  jumpscare: () => { // golpe + chillido
    play(SB.stinger, { v: .9 });
    tone(45, 1.5, { v: .9, to: 25 }); noise(.4, { f: 200, v: .9, buf: pinkBuf });
    for (const f of [1180, 1250, 1320]) tone(f, 1.1, { type: 'sawtooth', v: .12, to: f * .85, attack: .01 });
    noise(1.1, { f: 3000, q: .8, type: 'bandpass', v: .5 }); vocal(520, 1.2, { vowel: 'a', v: .35, glide: 300, breathy: .6 });
  },
  glitch: () => { for (let i = 0; i < 8; i++) tone(rnd(200, 3000), .04, { type: 'square', v: .06, delay: i * .05 }); },
  report: () => { for (let i = 0; i < 4; i++) { tone(220, .28, { type: 'square', v: .09, delay: i * .32 }); tone(233, .28, { type: 'square', v: .06, delay: i * .32 + .14 }); } tone(55, 2.4, { type: 'sawtooth', v: .2, to: 40 }); },
  bell: () => { for (let i = 0; i < 3; i++) { tone(660, 2.2, { v: .2, delay: i * .55, verb: true }); tone(1320, 1.2, { v: .06, delay: i * .55, verb: true }); tone(990, 1.6, { v: .05, delay: i * .55 }); } },
  reveal: () => { tone(55, 4, { type: 'sawtooth', v: .22, to: 52 }); tone(58, 4, { type: 'sawtooth', v: .1, to: 55 }); noise(4, { f: 200, v: .25, buf: pinkBuf }); tone(1760, 2.5, { v: .04, delay: .3, to: 1700, verb: true }); },
  sab: () => { tone(400, 1.2, { type: 'sawtooth', v: .18, to: 40 }); noise(.4, { f: 1800, v: .15, type: 'highpass' }); },
  siren: () => { for (let i = 0; i < 3; i++) { tone(600, .45, { type: 'square', v: .06, to: 900, delay: i * .9 }); tone(900, .45, { type: 'square', v: .06, to: 600, delay: i * .9 + .45 }); } },
  click: () => tone(1200, .05, { type: 'square', v: .04 }),
  hover: () => tone(1800, .03, { v: .025 }),
  ok: () => { tone(523, .2, { type: 'triangle', v: .15 }); tone(784, .35, { type: 'triangle', v: .15, delay: .12 }); },
  bad: () => tone(140, .25, { type: 'square', v: .1 }),
  done: () => { tone(523, .15, { type: 'triangle', v: .14 }); tone(659, .15, { type: 'triangle', v: .14, delay: .1 }); tone(784, .4, { type: 'triangle', v: .14, delay: .2, verb: true }); },
  vent: () => { noise(.5, { f: 500, v: .3, buf: pinkBuf }); tone(90, .4, { type: 'square', v: .08, to: 60 }); },
  vote: () => { tone(300, .08, { type: 'square', v: .08 }); noise(.08, { f: 1500, v: .15 }); },
  type: () => noise(.03, { f: 3000, v: .04, type: 'highpass' }),
  eject: () => { noise(4, { f: 300, v: .3, buf: pinkBuf }); tone(80, 4, { type: 'sawtooth', v: .12, to: 40 }); vocal(600, 2.4, { vowel: 'a', v: .2, glide: 200, delay: 1.6, breathy: .5 }); },
  note: n => { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = NOTE(n); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2); o.connect(g); g.connect(bus.sfx); g.connect(bus.verb); o.start(); o.stop(t + 1.3); },
  win: () => { [57, 60, 64, 69].forEach((n, i) => box(n + 12, AC.currentTime + i * .25, .08)); },
  lose: () => { [64, 63, 62, 58].forEach((n, i) => tone(NOTE(n - 12), .7, { type: 'sawtooth', v: .07, delay: i * .35, verb: true })); },
  revive: () => { [60, 64, 67, 72, 76].forEach((n, i) => tone(NOTE(n), .8, { type: 'sine', v: .12, delay: i * .12, verb: true })); },
  clue: () => { tone(880, .3, { v: .1 }); tone(1320, .5, { v: .08, delay: .15, verb: true }); },
  // ---- sustos (con posición 3D opcional) ----
  whisper: pos => at(pos, out => { for (let i = 0; i < 5; i++) noise(rnd(.15, .4), { f: rnd(2500, 5000), q: 2.5, type: 'bandpass', v: .14, delay: i * rnd(.18, .35), out, buf: pinkBuf }); }),
  slam: pos => at(pos, out => { if (play(SB.slam, { out, v: 1.2, rate: rnd(.9, 1.1), verb: .4 })) return; noise(.5, { f: 180, v: 1, out, buf: pinkBuf }); noise(.15, { f: 2000, v: .5, out }); tone(60, .4, { v: .5, to: 35, out }); }),
  knock: pos => at(pos, out => { for (let i = 0; i < 3; i++) { noise(.08, { f: 300, v: .8, delay: i * .32, out, buf: pinkBuf }); tone(110, .1, { v: .3, delay: i * .32, out, to: 70 }); } }),
  laugh: pos => at(pos, out => { const f = rnd(380, 520); for (let i = 0; i < 5; i++) vocal(f - i * 18, .16, { vowel: i % 2 ? 'e' : 'a', v: .14, delay: i * .19, out, breathy: .3 }); }),
  scream: pos => at(pos, out => vocal(rnd(500, 700), 1.6, { vowel: 'a', v: .2, glide: 280, out, breathy: .5 })),
  steps: pos => at(pos, out => { for (let i = 0; i < 4; i++) noise(.09, { f: 450, v: .22, delay: i * .5, out }); }),
  creak: pos => creakAt(pos),
  buzz: () => { for (let i = 0; i < 6; i++) tone(120, .06, { type: 'sawtooth', v: .05, delay: i * rnd(.05, .15) }); },
  music: pos => at(pos, out => { [76, 74, 72, 71, 72, 69].forEach((n, i) => { const t = AC.currentTime + i * .45; const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = NOTE(n) * (1 - i * .004); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(g); g.connect(out); g.connect(bus.verb); o.start(t); o.stop(t + 1.6); }); }),
  sting: () => { tone(110, 2, { type: 'sawtooth', v: .12, to: 104 }); tone(117, 2, { type: 'sawtooth', v: .12, to: 110 }); noise(1.5, { f: 4000, q: 1, type: 'bandpass', v: .08, buf: pinkBuf }); },
  // latido del corazón: "lub-dub" grave (v = fuerza 0..1)
  heart: v => { if (play(pick('heart'), { v: .3 + v * .9, rate: 1 + v * .08 })) return; const k = .12 + v * .5; tone(62, .16, { v: k, to: 38 }); noise(.07, { f: 140, v: k * .5, buf: pinkBuf }); tone(56, .14, { v: k * .75, to: 34, delay: .2 }); noise(.06, { f: 120, v: k * .35, delay: .2, buf: pinkBuf }); },
  breath: (v, inhale) => play(SB[inhale ? 'breath_in' : 'breath_out'], { v: .12 + v * .3, rate: rnd(.95, 1.05) }) || noise(inhale ? .55 : .7, { f: inhale ? 1300 : 900, q: .8, type: 'bandpass', v: .05 + v * .12, buf: pinkBuf, sweep: inhale ? 1800 : 600 }),
  // disparo del revólver: se oye en todo el mapa (posición aproximada)
  gunshot: pos => { if (SB.gunshot) { at(pos ? { x: pos.x, y: 1.5, z: pos.z } : null, out => play(SB.gunshot, { out, v: 3, verb: .6 })); play(SB.gunshot, { v: .5, lpf: 900, delay: .08 }); return; } at(pos ? { x: pos.x, y: 1.5, z: pos.z } : null, out => { noise(.06, { f: 6000, type: 'highpass', v: 1, out }); noise(.35, { f: 900, v: .9, out, buf: pinkBuf }); tone(70, .5, { v: .6, to: 35, out }); }); noise(2.8, { f: 500, v: .18, verb: true, buf: pinkBuf, delay: .05 }); },
  puff: () => { noise(.35, { f: 900, q: .7, type: 'bandpass', v: .25, sweep: 300 }); },
  locker: (pos, open) => at(pos, out => { if (play(SB[open ? 'locker_open' : 'locker_close'], { out, v: .9, rate: rnd(.92, 1.08), verb: .3 })) return; noise(.2, { f: open ? 2400 : 1600, q: 3, type: 'bandpass', v: .35, out }); noise(.25, { f: 300, v: .5, out, delay: open ? .15 : .05, buf: pinkBuf }); creakAt(pos); }),
  disguise: () => { noise(.8, { f: 2000, q: 1, type: 'bandpass', v: .2, sweep: 400 }); tone(220, .8, { type: 'sine', v: .08, to: 110, verb: true }); },
  // voz del altavoz del hospital (murmullo con eco)
  intercom: () => { noise(.25, { f: 2500, type: 'highpass', v: .12 }); for (let i = 0; i < 9; i++) vocal(rnd(150, 190), rnd(.15, .3), { vowel: 'aeiou'[Math.random() * 5 | 0], v: .07, delay: .3 + i * .27, breathy: .3 }); noise(.25, { f: 2500, type: 'highpass', v: .12, delay: 2.9 }); },
  wheel: pos => at(pos, out => { for (let i = 0; i < 10; i++) noise(.12, { f: rnd(1500, 2600), q: 6, type: 'bandpass', v: .12, delay: i * .38, out }); }),
};
export function stepAt(x, y, z, soft, surf = 'wood') { if (!AC) return; const p = panner(x, y, z); if (play(pick('step_' + surf), { out: p, v: soft ? .2 : .9, rate: rnd(.9, 1.1), verb: .25 })) return; noise(.09, { f: soft ? 260 : 480, v: soft ? .03 : .16, out: p }); }
export function setListener(pos, fwd) { L.near = pos;
  if (!AC) return; const Ls = AC.listener, t = AC.currentTime;
  if (Ls.positionX) { Ls.positionX.setTargetAtTime(pos.x, t, .02); Ls.positionY.setTargetAtTime(pos.y, t, .02); Ls.positionZ.setTargetAtTime(pos.z, t, .02); Ls.forwardX.setTargetAtTime(fwd.x, t, .02); Ls.forwardY.setTargetAtTime(fwd.y, t, .02); Ls.forwardZ.setTargetAtTime(fwd.z, t, .02); Ls.upX.value = 0; Ls.upY.value = 1; Ls.upZ.value = 0; }
  else { Ls.setPosition(pos.x, pos.y, pos.z); Ls.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
}

// ---------------- Voces (WebRTC → WebAudio) ----------------
export const voices = new Map();
export function attachVoice(id, stream) {
  initAudio(); detachVoice(id);
  const el = new Audio(); el.srcObject = stream; el.muted = true; el.play().catch(() => { });
  const src = AC.createMediaStreamSource(stream), an = AC.createAnalyser(); an.fftSize = 512;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000;
  const g = AC.createGain(); g.gain.value = 0;
  const pan = AC.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'linear'; pan.refDistance = 1; pan.maxDistance = 14; pan.rolloffFactor = 1;
  src.connect(an); src.connect(lp); lp.connect(g); g.connect(pan); pan.connect(bus.voice);
  voices.set(id, { el, src, an, lp, g, pan, data: new Uint8Array(an.fftSize), level: 0 });
}
export function detachVoice(id) { const v = voices.get(id); if (!v) return; try { v.src.disconnect(); v.g.disconnect(); v.pan.disconnect(); v.el.srcObject = null; } catch { } voices.delete(id); }
export function setVoice(id, { gain = 1, x = 0, y = 1.5, z = 0, spatial = true, muffled = false } = {}) {
  const v = voices.get(id); if (!v || !AC) return; const t = AC.currentTime;
  v.g.gain.setTargetAtTime(gain, t, .08); v.lp.frequency.setTargetAtTime(muffled ? 900 : 20000, t, .1);
  if (spatial) { v.pan.maxDistance = 14; v.pan.positionX.setTargetAtTime(x, t, .05); v.pan.positionY.setTargetAtTime(y, t, .05); v.pan.positionZ.setTargetAtTime(z, t, .05); }
  else { const Ls = AC.listener; v.pan.maxDistance = 10000; v.pan.positionX.setTargetAtTime(Ls.positionX ? Ls.positionX.value : 0, t, .02); v.pan.positionY.setTargetAtTime((Ls.positionY ? Ls.positionY.value : 0) + .01, t, .02); v.pan.positionZ.setTargetAtTime(Ls.positionZ ? Ls.positionZ.value : 0, t, .02); }
}
export function voiceLevel(id) { const v = voices.get(id); if (!v) return 0; v.an.getByteTimeDomainData(v.data); let s = 0; for (const x of v.data) s += (x - 128) ** 2; v.level = v.level * .7 + Math.sqrt(s / v.data.length) * .3; return v.level; }
export function micLevelOf(analyser, buf) { analyser.getByteTimeDomainData(buf); let s = 0; for (const x of buf) s += (x - 128) ** 2; return Math.sqrt(s / buf.length); }
