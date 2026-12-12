// Centro de soporte de Among Terror: chat con la IA, reportes y panel del dueño.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = async (url, o = {}) => { const r = await fetch(url, { credentials: 'same-origin', ...o, headers: { 'Content-Type': 'application/json', ...(o.headers || {}) } }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Algo salió mal'); return d; };
const TIPO = { error: '🐞', jugador: '🚩', otro: '💬' }, NTIPO = { error: 'Error del juego', jugador: 'Jugador', otro: 'Otro' };
const PILL = { abierto: ['p-ab', 'ABIERTO'], proceso: ['p-pr', 'EN PROCESO'], resuelto: ['p-re', 'RESUELTO'] };
const hace = (iso) => { const s = (Date.now() - new Date(iso)) / 1000; return s < 60 ? 'ahora' : s < 3600 ? `hace ${s / 60 | 0} min` : s < 86400 ? `hace ${s / 3600 | 0} h` : s < 172800 ? 'ayer' : new Date(iso).toLocaleDateString('es'); };
const fecha = (iso) => new Date(iso).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });
const ICO = { discord: '<svg viewBox="0 0 24 24"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.5 0L8.6 3a19.7 19.7 0 0 0-4.9 1.4C.6 9 0 13.6.3 18.1A19.9 19.9 0 0 0 6.3 21l1.3-2a12.9 12.9 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12 0l.5.4-2 1 1.3 2a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.6zM8.5 15.4c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4z"/></svg>', google: '<svg viewBox="0 0 24 24"><path d="M21.8 10.2H12v3.9h5.6c-.5 2.6-2.7 4-5.6 4a6.1 6.1 0 1 1 3.9-10.8l2.9-2.8A10.2 10.2 0 1 0 12 22.2c5.9 0 9.8-4.1 9.8-10 0-.7 0-1.3-.1-2z"/></svg>' };

let YO = { usuario: null, dueno: false, ia: true, logins: { discord: true, google: true } };
const botonesEntrar = (volver) => `${YO.logins.discord ? `<a class="dc" href="/auth/discord?volver=${encodeURIComponent(volver)}">${ICO.discord}<span>Entrar con Discord</span></a>` : ''}${YO.logins.google ? `<a href="/auth/google?volver=${encodeURIComponent(volver)}">${ICO.google}<span>Google</span></a>` : ''}` || '<span style="color:#8e7d78;font-size:13px">El inicio de sesión todavía no está activo.</span>';

async function cargarYo() {
  try { YO = await api('/api/yo'); } catch { }
  const u = YO.usuario;
  $('#sesion').innerHTML = u ? `<span class="duen">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : ''}<span>${esc(u.nombre)}</span>${YO.dueno ? '<b>DUEÑO</b>' : ''}<a href="/auth/salir" title="Cerrar sesión">Salir</a></span>` : `<div class="entrar">${botonesEntrar('/soporte#reporte')}</div>`;
  $('#entrar2').innerHTML = botonesEntrar('/soporte#reporte');
  $('#repLogin').classList.toggle('hid', !!u); $('#repZona').classList.toggle('hid', !u);
  if (!YO.ia) { $('#iaEst').textContent = 'NO DISPONIBLE'; $('#iaEst').style.color = '#ffb347'; $('#iaSub').textContent = '● El asistente no está disponible ahora mismo'; $('#iaSub').style.color = '#ffb347'; }
  if (u) cargarMis();
  if (YO.dueno) { $('#panel').classList.remove('hid'); cargarPanel(); }
}

// ---------------- estado del servidor ----------------
fetch('/stats.json').then((r) => r.json()).then((s) => { $('#eSrvT').textContent = s.players > 0 ? `${s.players} jugando ahora` : 'Servidores en línea'; }).catch(() => { $('#eSrv').style.background = '#ffb347'; $('#eSrvT').textContent = 'Servidores: revisando…'; });

// ---------------- opciones de arriba ----------------
document.querySelectorAll('.o').forEach((o) => o.onclick = () => {
  document.querySelectorAll('.o').forEach((x) => x.classList.toggle('on', x === o));
  const ir = o.dataset.ir;
  if (ir === 'chat') { $('#chat').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#iChat').focus({ preventScroll: true }); }
  else if (ir === 'faq') $('#faq').scrollIntoView({ behavior: 'smooth' });
  else { elegirTipo(ir); $('#reporte').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});

// ---------------- chat con la IA ----------------
const historial = [];
const formato = (t) => { // negritas, listas y enlaces sencillos
  const lin = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:#ff8a95">$1</a>').split('\n');
  let html = '', lista = null;
  for (const l of lin) { const m = l.match(/^\s*(\d+[.)]|[-•*])\s+(.*)/); if (m) { const tipo = /\d/.test(m[1]) ? 'ol' : 'ul'; if (lista !== tipo) { if (lista) html += `</${lista}>`; html += `<${tipo}>`; lista = tipo; } html += `<li>${m[2]}</li>`; } else { if (lista) { html += `</${lista}>`; lista = null; } if (l.trim()) html += `<p>${l}</p>`; } }
  return html + (lista ? `</${lista}>` : '');
};
function burbuja(cls, html) { const d = document.createElement('div'); d.className = `m ${cls}`; d.innerHTML = html; $('#msgs').append(d); $('#msgs').scrollTop = 1e9; return d; }
async function preguntar(texto) {
  texto = texto.trim(); if (!texto) return;
  burbuja('yo', esc(texto)); historial.push({ r: 'yo', t: texto }); $('#iChat').value = ''; $('#sug').classList.add('hid');
  const p = burbuja('ia pens', 'Escribiendo <i></i><i></i><i></i>'); $('#fChat button').disabled = true;
  try {
    const d = await api('/api/chat', { method: 'POST', body: JSON.stringify({ mensajes: historial }) });
    p.className = 'm ia'; p.innerHTML = formato(d.texto); historial.push({ r: 'ia', t: d.texto });
    if (d.reporte) { const a = document.createElement('div'); a.className = 'acc'; a.innerHTML = `<a href="#reporte">${TIPO[d.reporte]} Crear reporte</a><a class="b">Seguir hablando</a>`; p.append(a);
      a.firstChild.onclick = (e) => { e.preventDefault(); elegirTipo(d.reporte); const t = $('#fRep [name=texto]'); if (!t.value) t.value = historial.filter((m) => m.r === 'yo').map((m) => m.t).join('\n').slice(0, 1500); $('#reporte').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      a.lastChild.onclick = () => $('#iChat').focus(); }
  } catch (err) { p.className = 'm ia'; p.textContent = err.message; }
  $('#fChat button').disabled = false; $('#msgs').scrollTop = 1e9;
}
$('#fChat').onsubmit = (e) => { e.preventDefault(); preguntar($('#iChat').value); };
document.querySelectorAll('#sug span').forEach((s) => s.onclick = () => preguntar(s.textContent));

// ---------------- reportes del jugador ----------------
function elegirTipo(t) { const r = $(`#fRep input[value=${t}]`); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }
$('#fRep').addEventListener('change', (e) => { if (e.target.name !== 'tipo') return; document.querySelectorAll('.tipos label').forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); $('#lRep').classList.toggle('hid', e.target.value !== 'jugador'); });
let captura = '';
$('#fCap').onchange = async () => {
  const f = $('#fCap').files[0]; if (!f) return;
  const img = await createImageBitmap(f).catch(() => null); if (!img) return;
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k | 0; c.height = img.height * k | 0; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  captura = c.toDataURL('image/jpeg', .8); $('#adj').innerHTML = `<img src="${captura}" alt=""> Captura lista · <u>quitar</u>`; $('#adj').onclick = (e) => { e.preventDefault(); captura = ''; location.reload(); };
};
$('#fRep').onsubmit = async (e) => {
  e.preventDefault(); const f = new FormData(e.target), av = $('#repAviso'); $('#bEnv').disabled = true;
  try {
    await api('/api/reportes', { method: 'POST', body: JSON.stringify({ ...Object.fromEntries(f), captura }) });
    av.className = 'aviso'; av.textContent = '✓ Reporte enviado. Lo vamos a revisar y aquí abajo verás nuestra respuesta.';
    e.target.texto.value = ''; captura = ''; cargarMis();
  } catch (err) { av.className = 'aviso mal'; av.textContent = err.message; }
  $('#bEnv').disabled = false;
};
async function cargarMis() {
  try {
    const { reportes } = await api('/api/reportes');
    $('#mis').innerHTML = reportes.length ? reportes.map((r) => `<div class="mi"><span>${TIPO[r.tipo]} ${esc(r.titulo)}</span><span class="pill ${PILL[r.estado][0]}">${PILL[r.estado][1]}${r.respuesta ? ' · TE RESPONDIERON' : ''}</span>${r.respuesta ? `<div class="rsp"><b>Respuesta del equipo:</b> ${esc(r.respuesta)}</div>` : ''}</div>`).join('') : '<div class="mi" style="cursor:default;color:#8e7d78">Todavía no has enviado reportes.</div>';
  } catch { }
}

// ---------------- panel del dueño ----------------
let TODOS = [], filtro = '', abierto = null;
async function cargarPanel() {
  try { TODOS = (await api('/api/admin/reportes')).reportes; } catch { return; }
  const n = (e) => TODOS.filter((r) => r.estado === e).length, hoy = new Date().toDateString();
  $('#cAb').textContent = n('abierto'); $('#cPr').textContent = n('proceso'); $('#cRe').textContent = n('resuelto'); $('#cHoy').textContent = TODOS.filter((r) => new Date(r.creado).toDateString() === hoy).length;
  pintarLista();
}
function pintarLista() {
  const l = TODOS.filter((r) => !filtro || r.estado === filtro);
  $('#lista').innerHTML = l.length ? l.map((r) => `<div class="it ${r.id === abierto ? 'on' : ''}" data-id="${r.id}"><span class="ti">${TIPO[r.tipo]}</span><div><b>${esc(r.titulo)}</b><small>${esc(r.nombreJuego || r.usuarioNombre)} · ${hace(r.creado)} · ${NTIPO[r.tipo]}</small></div><span class="pill ${PILL[r.estado][0]}">${r.estado === 'abierto' && Date.now() - new Date(r.creado) < 864e5 ? 'NUEVO' : PILL[r.estado][1]}</span></div>`).join('') : '<div class="vacio">No hay reportes aquí.</div>';
  document.querySelectorAll('#lista .it').forEach((i) => i.onclick = () => verReporte(i.dataset.id));
}
document.querySelectorAll('#filt span').forEach((s) => s.onclick = () => { filtro = s.dataset.f; document.querySelectorAll('#filt span').forEach((x) => x.classList.toggle('on', x === s)); pintarLista(); });
async function verReporte(id) {
  abierto = id; pintarLista(); $('#det').innerHTML = '<div class="vacio">Cargando…</div>';
  let r; try { r = (await api(`/api/admin/reportes/${id}`)).reporte; } catch (err) { $('#det').innerHTML = `<div class="vacio">${esc(err.message)}</div>`; return; }
  $('#det').innerHTML = `<span class="pill ${PILL[r.estado][0]}">${PILL[r.estado][1]}</span><h3>${esc(r.titulo)}</h3>
    <div class="meta"><span>👤 ${esc(r.nombreJuego || '—')} (${esc(r.usuarioNombre)} · ${r.via === 'discord' ? 'Discord' : 'Google'})</span><span>🕒 ${fecha(r.creado)}</span><span>${TIPO[r.tipo]} ${NTIPO[r.tipo]}</span>${r.mapa ? `<span>🗺️ ${esc(r.mapa)}</span>` : ''}${r.jugadorReportado ? `<span>🚩 Reporta a: <b>${esc(r.jugadorReportado)}</b></span>` : ''}</div>
    <div class="txt">${esc(r.texto).replace(/\n/g, '<br>')}</div>${r.captura ? `<div class="cap"><img src="${r.captura}" alt="Captura"></div>` : ''}
    <div class="resp"><textarea id="rTxt" placeholder="Escribe tu respuesta a ${esc(r.nombreJuego || r.usuarioNombre)}…">${esc(r.respuesta || '')}</textarea>
    <div class="bt"><button data-e="proceso">Marcar en proceso</button><button data-e="resuelto">Marcar resuelto</button><button class="r" id="rEnv">RESPONDER</button></div></div>`;
  const guardar = async (b) => { try { await api(`/api/admin/reportes/${id}`, { method: 'POST', body: JSON.stringify(b) }); await cargarPanel(); verReporte(id); } catch (err) { alertar(err.message); } };
  $('#det').querySelectorAll('[data-e]').forEach((b) => b.onclick = () => guardar({ estado: b.dataset.e }));
  $('#rEnv').onclick = () => { const t = $('#rTxt').value.trim(); if (t) guardar({ respuesta: t, estado: 'resuelto' }); };
  const img = $('#det .cap img'); if (img) img.onclick = () => { $('#lb img').src = img.src; $('#lb').classList.add('on'); };
}
const alertar = (t) => { const a = document.createElement('div'); a.className = 'aviso mal'; a.textContent = t; $('#det').prepend(a); setTimeout(() => a.remove(), 4000); };
$('#lb').onclick = () => $('#lb').classList.remove('on');

cargarYo();
if (location.hash === '#reportes') setTimeout(() => $('#reportes')?.scrollIntoView(), 600);
