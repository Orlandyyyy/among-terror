// Among Launcher — interfaz
const $ = id => document.getElementById(id);
const D = { // textos del launcher en 4 idiomas (español es el principal)
  en: { Inicio: 'Home', Biblioteca: 'Library', Noticias: 'News', Ajustes: 'Settings', Descargando: 'Downloading', Conectado: 'Online', 'Sin conexión': 'Offline', hero: 'Online first-person horror game. Do your tasks, find the killer… or be the one who turns off the lights.', 'Ver en la biblioteca': 'View in library', Versión: 'Version', Tamaño: 'Size', Jugadores: 'Players', Idiomas: 'Languages', Cancelar: 'Cancel', 'NOTICIAS Y NOVEDADES': 'NEWS & UPDATES', 'Ver todo →': 'See all →', 'Versión instalada': 'Installed version', 'Última versión': 'Latest version', Carpeta: 'Folder', 'Abrir carpeta': 'Open folder', Desinstalar: 'Uninstall', Galería: 'Gallery', 'Carpeta de instalación': 'Install folder', Cambiar: 'Change', 'Idioma del launcher': 'Launcher language', 'El juego tiene su propio idioma en sus ajustes.': 'The game has its own language in its settings.', 'Cerrar el launcher al jugar': 'Close the launcher when playing', 'Si está apagado, el launcher se minimiza.': 'If off, the launcher minimizes.', 'Abrir al encender la PC': 'Open when the PC starts', 'El launcher arranca solo con Windows.': 'The launcher starts with Windows.', 'Página oficial': 'Official website', Abrir: 'Open', 'Desarrollado por': 'Developed by', INSTALAR: 'INSTALL', JUGAR: 'PLAY', ACTUALIZAR: 'UPDATE', 'DESCARGANDO…': 'DOWNLOADING…', 'COMPROBANDO…': 'CHECKING…', 'INSTALANDO…': 'INSTALLING…', 'NO INSTALADO': 'NOT INSTALLED', 'LISTO PARA JUGAR': 'READY TO PLAY', 'HAY UNA ACTUALIZACIÓN': 'UPDATE AVAILABLE', 'No instalado': 'Not installed', 'Comprobando el archivo…': 'Checking the file…', 'Instalando…': 'Installing…', 'restante': 'left', 'de': 'of', '¡Among Terror está listo! Dale a JUGAR.': 'Among Terror is ready! Press PLAY.', 'Hay una versión nueva del launcher.': 'There is a new launcher version.', 'Descárgala aquí': 'Download it here', 'ACTUALIZACIÓN': 'UPDATE', 'Abriendo Among Terror…': 'Opening Among Terror…' },
  pt: { Inicio: 'Início', Biblioteca: 'Biblioteca', Noticias: 'Notícias', Ajustes: 'Ajustes', Descargando: 'Baixando', Conectado: 'Conectado', 'Sin conexión': 'Sem conexão', hero: 'Jogo de terror online em primeira pessoa. Faça suas missões, descubra o assassino… ou seja você quem apaga as luzes.', 'Ver en la biblioteca': 'Ver na biblioteca', Versión: 'Versão', Tamaño: 'Tamanho', Jugadores: 'Jogadores', Idiomas: 'Idiomas', Cancelar: 'Cancelar', 'NOTICIAS Y NOVEDADES': 'NOTÍCIAS E NOVIDADES', 'Ver todo →': 'Ver tudo →', 'Versión instalada': 'Versão instalada', 'Última versión': 'Última versão', Carpeta: 'Pasta', 'Abrir carpeta': 'Abrir pasta', Desinstalar: 'Desinstalar', Galería: 'Galeria', 'Carpeta de instalación': 'Pasta de instalação', Cambiar: 'Mudar', 'Idioma del launcher': 'Idioma do launcher', 'El juego tiene su propio idioma en sus ajustes.': 'O jogo tem seu próprio idioma nos ajustes.', 'Cerrar el launcher al jugar': 'Fechar o launcher ao jogar', 'Si está apagado, el launcher se minimiza.': 'Se desligado, o launcher é minimizado.', 'Abrir al encender la PC': 'Abrir ao ligar o PC', 'El launcher arranca solo con Windows.': 'O launcher inicia com o Windows.', 'Página oficial': 'Site oficial', Abrir: 'Abrir', 'Desarrollado por': 'Desenvolvido por', INSTALAR: 'INSTALAR', JUGAR: 'JOGAR', ACTUALIZAR: 'ATUALIZAR', 'DESCARGANDO…': 'BAIXANDO…', 'COMPROBANDO…': 'VERIFICANDO…', 'INSTALANDO…': 'INSTALANDO…', 'NO INSTALADO': 'NÃO INSTALADO', 'LISTO PARA JUGAR': 'PRONTO PARA JOGAR', 'HAY UNA ACTUALIZACIÓN': 'HÁ UMA ATUALIZAÇÃO', 'No instalado': 'Não instalado', 'Comprobando el archivo…': 'Verificando o arquivo…', 'Instalando…': 'Instalando…', 'restante': 'restante', 'de': 'de', '¡Among Terror está listo! Dale a JUGAR.': 'Among Terror está pronto! Aperte JOGAR.', 'Hay una versión nueva del launcher.': 'Há uma nova versão do launcher.', 'Descárgala aquí': 'Baixe aqui', 'ACTUALIZACIÓN': 'ATUALIZAÇÃO', 'Abriendo Among Terror…': 'Abrindo Among Terror…' },
  de: { Inicio: 'Start', Biblioteca: 'Bibliothek', Noticias: 'News', Ajustes: 'Einstellungen', Descargando: 'Lädt', Conectado: 'Online', 'Sin conexión': 'Offline', hero: 'Online-Horrorspiel in der Ego-Perspektive. Erledige Aufgaben, finde den Mörder… oder mach selbst das Licht aus.', 'Ver en la biblioteca': 'In der Bibliothek', Versión: 'Version', Tamaño: 'Größe', Jugadores: 'Spieler', Idiomas: 'Sprachen', Cancelar: 'Abbrechen', 'NOTICIAS Y NOVEDADES': 'NEWS & UPDATES', 'Ver todo →': 'Alle →', 'Versión instalada': 'Installierte Version', 'Última versión': 'Neueste Version', Carpeta: 'Ordner', 'Abrir carpeta': 'Ordner öffnen', Desinstalar: 'Deinstallieren', Galería: 'Galerie', 'Carpeta de instalación': 'Installationsordner', Cambiar: 'Ändern', 'Idioma del launcher': 'Launcher-Sprache', 'El juego tiene su propio idioma en sus ajustes.': 'Das Spiel hat eine eigene Sprache in seinen Einstellungen.', 'Cerrar el launcher al jugar': 'Launcher beim Spielen schließen', 'Si está apagado, el launcher se minimiza.': 'Wenn aus, wird der Launcher minimiert.', 'Abrir al encender la PC': 'Beim PC-Start öffnen', 'El launcher arranca solo con Windows.': 'Der Launcher startet mit Windows.', 'Página oficial': 'Offizielle Seite', Abrir: 'Öffnen', 'Desarrollado por': 'Entwickelt von', INSTALAR: 'INSTALLIEREN', JUGAR: 'SPIELEN', ACTUALIZAR: 'AKTUALISIEREN', 'DESCARGANDO…': 'LÄDT…', 'COMPROBANDO…': 'PRÜFE…', 'INSTALANDO…': 'INSTALLIERE…', 'NO INSTALADO': 'NICHT INSTALLIERT', 'LISTO PARA JUGAR': 'BEREIT ZUM SPIELEN', 'HAY UNA ACTUALIZACIÓN': 'UPDATE VERFÜGBAR', 'No instalado': 'Nicht installiert', 'Comprobando el archivo…': 'Datei wird geprüft…', 'Instalando…': 'Installiere…', 'restante': 'übrig', 'de': 'von', '¡Among Terror está listo! Dale a JUGAR.': 'Among Terror ist bereit! Drücke SPIELEN.', 'Hay una versión nueva del launcher.': 'Es gibt eine neue Launcher-Version.', 'Descárgala aquí': 'Hier herunterladen', 'ACTUALIZACIÓN': 'UPDATE', 'Abriendo Among Terror…': 'Among Terror wird geöffnet…' },
};
let L = 'es';
const t = s => (D[L] && D[L][s]) || s;
const ORIG = new Map(); document.querySelectorAll('[data-t]').forEach(el => ORIG.set(el, el.textContent));
function applyLang() { document.documentElement.lang = L; document.querySelectorAll('[data-t]').forEach(el => el.textContent = L === 'es' ? (ORIG.get(el) ?? t(el.dataset.t)) : t(el.dataset.t)); if (ST) render(ST); }
const mb = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : (n / 1e6).toFixed(0) + ' MB';
const tm = s => !isFinite(s) || s <= 0 ? '' : s < 60 ? Math.ceil(s) + ' s' : Math.floor(s / 60) + ' min ' + Math.ceil(s % 60) + ' s';
function toast(msg, ms = 3500) { const e = $('toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = s => /^https:\/\//.test(s) ? s : 'img/' + String(s).replace(/[^\w.-]/g, '');

// ---- navegación ----
function show(v) { document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.v === v)); document.querySelectorAll('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v)); }
document.querySelectorAll('nav a').forEach(a => a.onclick = () => show(a.dataset.v));
$('toLib').onclick = () => show('lib'); $('allNews').onclick = () => show('news');
document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => AL.win(b.dataset.w));

// ---- estado ----
let ST = null, PR = null;
function mainAction() {
  if (!ST) return; if (ST.busy) return;
  if (!ST.installed || ST.update) { AL.install(); PR = { phase: 'download', got: 0, total: ST.info.game.size || 1 }; render(ST); return; }
  AL.play().then(r => { if (r?.ok) toast(t('Abriendo Among Terror…')); else toast(r?.msg || 'Error'); });
}
$('mainBtn').onclick = $('libBtn').onclick = mainAction;
$('dlCancel').onclick = () => AL.cancel();
function btnText() {
  if (ST.busy || PR) { const ph = PR?.phase || ST.busy; return ph === 'verify' ? t('COMPROBANDO…') : ph === 'extract' ? t('INSTALANDO…') : t('DESCARGANDO…') + (PR?.total ? ' ' + Math.floor(PR.got / PR.total * 100) + '%' : ''); }
  if (!ST.installed) return '⬇ ' + t('INSTALAR');
  if (ST.update) return '⟳ ' + t('ACTUALIZAR');
  return '▶ ' + t('JUGAR');
}
function render(s) {
  ST = s; const g = s.info.game, busy = !!(s.busy || PR);
  for (const b of [$('mainBtn'), $('libBtn')]) { b.textContent = btnText(); b.disabled = busy; b.classList.toggle('upd', !!s.update && !busy); }
  $('mVer').textContent = g.version; $('mSize').textContent = g.size ? mb(g.size) : '—';
  $('hTag').textContent = s.launcherUpdate ? t('Hay una versión nueva del launcher.') : `${t('ACTUALIZACIÓN')} v${g.version}${g.tagline ? ' · ' + g.tagline : ''}`;
  $('hTag').style.cursor = s.launcherUpdate ? 'pointer' : ''; $('hTag').onclick = s.launcherUpdate ? () => AL.open(s.info.launcher.url) : null;
  $('gState').textContent = !s.installed ? t('NO INSTALADO') : s.update ? t('HAY UNA ACTUALIZACIÓN') : t('LISTO PARA JUGAR');
  $('gState').className = 'st' + (s.installed ? (s.update ? ' up' : ' ok') : '');
  $('gIns').textContent = s.installed ? 'v' + s.installed.version : t('No instalado'); $('gLast').textContent = 'v' + g.version;
  $('gDir').textContent = s.settings.installDir; $('gDir').title = s.settings.installDir; $('sDir').textContent = s.settings.installDir;
  $('uninst').disabled = !s.installed || busy; $('openDir').disabled = !s.installed;
  $('sClose').classList.toggle('on', !!s.settings.closeOnPlay); $('sAuto').classList.toggle('on', !!s.settings.autostart);
  $('sVer').textContent = 'v' + s.launcherVersion; $('lv').textContent = 'v' + s.launcherVersion;
  const news = s.info.news || [];
  $('homeNews').innerHTML = news.slice(0, 3).map(n => `<div class="card" style="background-image:url('${esc(img(n.img))}')"><div><small>${esc(n.tag)}</small><b>${esc(n.title)}</b><p>${esc(n.short || '')}</p></div></div>`).join('');
  $('newsList').innerHTML = news.map(n => `<div class="ni"><div class="im" style="background-image:url('${esc(img(n.img))}')"></div><div class="tx"><small>${esc(n.tag)}</small><b>${esc(n.title)}</b><p>${esc(n.text || n.short || '')}</p><div class="d">${esc(n.date || '')}</div></div></div>`).join('');
  drawProgress();
}
function drawProgress() {
  const on = !!(ST?.busy || PR); $('dlBox').classList.toggle('hide', !on); $('dl2').classList.toggle('hide', !on); $('dlMini').classList.toggle('hide', !on);
  if (!on) return; const p = PR || { phase: ST.busy };
  const pct = p.phase === 'verify' ? 100 : p.total ? Math.floor(p.got / p.total * 100) : 0;
  const a = p.phase === 'download' ? `${mb(p.got || 0)} ${t('de')} ${mb(p.total || 0)}` : p.phase === 'verify' ? t('Comprobando el archivo…') : t('Instalando…');
  const b = p.phase === 'download' && p.speed ? `${(p.speed / 1e6).toFixed(1)} MB/s · ${tm(p.eta)} ${t('restante')}` : p.phase === 'extract' ? pct + '%' : '';
  $('dlT').textContent = p.phase === 'download' ? t('Descargando') : p.phase === 'verify' ? t('COMPROBANDO…') : t('INSTALANDO…');
  $('dlP').textContent = pct + '%'; $('dlBar').style.width = $('dl2Bar').style.width = pct + '%'; $('dlA').textContent = $('dl2A').textContent = a; $('dlB').textContent = $('dl2B').textContent = b;
  $('dlMini').querySelector('i').style.width = pct + '%'; $('dlMini').querySelector('b').textContent = pct + '%';
  $('dlCancel').classList.toggle('hide', p.phase !== 'download');
  for (const btn of [$('mainBtn'), $('libBtn')]) btn.textContent = btnText();
}
AL.on('state', render);
AL.on('progress', p => { PR = p; drawProgress(); });
AL.on('done', r => { PR = null; if (r.ok) toast(t('¡Among Terror está listo! Dale a JUGAR.'), 5000); else if (!r.cancel) toast(r.msg, 7000); });
AL.on('max', () => { });

// ---- ajustes ----
$('sPick').onclick = () => AL.pickDir().then(() => AL.state().then(render));
$('openDir').onclick = () => AL.openDir();
$('uninst').onclick = () => AL.uninstall().then(() => AL.state().then(render));
$('sClose').onclick = () => AL.set('closeOnPlay', !ST.settings.closeOnPlay).then(() => AL.state().then(render));
$('sAuto').onclick = () => AL.set('autostart', !ST.settings.autostart).then(() => AL.state().then(render));
$('sWeb').onclick = () => AL.open(ST?.info.site || 'https://among-terror.onrender.com');
$('sLang').onchange = e => { L = e.target.value; AL.set('lang', L); applyLang(); };
const net = on => { $('online').classList.toggle('off', !on); const sp = $('online').querySelector('span'); sp.dataset.t = on ? 'Conectado' : 'Sin conexión'; ORIG.delete(sp); sp.textContent = t(sp.dataset.t); };
addEventListener('online', () => { net(true); AL.refresh().then(render); });
addEventListener('offline', () => net(false));

AL.state().then(s => { L = s.settings.lang || (navigator.language || 'es').slice(0, 2); if (!['es', 'en', 'pt', 'de'].includes(L)) L = 'es'; $('sLang').value = L; render(s); applyLang(); net(navigator.onLine); });
