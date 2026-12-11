// =====================================================================
// Conexión: online (WebSocket, con reconexión) o práctica (partida local con bots)
// =====================================================================
import { GameRoom, COLORS, sanitizeCos } from './logic.js';
import { MAP_LIST } from './map.js';

export class OnlineConn {
  constructor(url, onMsg, onClose) {
    this.url = url; this.onMsg = onMsg; this.onClose = onClose; this.closed = false;
    this.ready = this.open();
  }
  open() {
    this.ws = new WebSocket(this.url);
    const p = new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = e => { try { this.onMsg(JSON.parse(e.data)); } catch (er) { console.error(er); } };
    this.ws.onclose = () => { if (!this.closed) this.onClose?.(); };
    // latido para que el servidor / proxy no corte la conexión
    clearInterval(this.ping); this.ping = setInterval(() => this.send({ t: 'ping' }), 20000);
    return p;
  }
  reopen() { try { this.ws.onclose = null; this.ws.close(); } catch { } return this.open(); }
  send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { this.closed = true; clearInterval(this.ping); this.ws.onclose = null; try { this.ws.close(); } catch { } }
  get local() { return false; }
}

const BOT_NAMES = ['Valeria', 'Marcos', 'Kira', 'Dante', 'Luna', 'Bruno', 'Sofía', 'Iker', 'Mía', 'Gael', 'Abril', 'Thiago', 'Noa', 'Elías'];
// Solitario: dificultad de los bots
export const DIFF = { facil: { bots: 7, imp: 1, killCd: 30 }, normal: { bots: 9, imp: 2, killCd: 22 }, dificil: { bots: 9, imp: 2, killCd: 16 } };
const HATS = ['', 'copa', 'bruja', '', 'calabaza', '', 'cuernos', ''], PETS = ['', '', 'gato', '', 'cuervo', '', '', 'calavera'];
export class LocalConn {
  constructor(onMsg, me, makeBot) {
    this.onMsg = onMsg; this.room = new GameRoom('SOLITARIO'); this.bots = []; const D = DIFF[me.diff] || DIFF.normal;
    const player = { id: 1, name: me.name, color: me.color, mask: me.mask, cos: sanitizeCos(me.cos), level: me.level, wantRole: me.role === 'random' ? null : me.role, send: m => queueMicrotask(() => onMsg(m)) };
    this.ready = Promise.resolve();
    queueMicrotask(() => {
      onMsg({ t: 'welcome', id: 1 });
      // mapa al azar (salvo el tutorial)
      this.room.settings.map = me.map || MAP_LIST[Math.random() * MAP_LIST.length | 0].id; this.room.settings.maxPlayers = 20;
      this.room.add(player);
      const names = [...BOT_NAMES].sort(() => Math.random() - .5);
      for (let i = 0; i < D.bots; i++) {
        const b = makeBot({ id: 100 + i, name: names[i], color: COLORS.find(c => ![...this.room.players.values()].some(p => p.color === c)), mask: i % 6, bot: true, cos: { hat: HATS[i % 8], pet: PETS[i % 8], fx: 'sangre', kill: '' }, level: 1 + (Math.random() * 12 | 0), diff: me.diff || 'normal' });
        b.handle = m => this.room.handle(b.id, m);
        this.room.add(b); this.bots.push(b);
      }
      Object.assign(this.room.settings, { discussion: 10, voting: 35, killCd: D.killCd, impostors: D.imp });
    });
    this.timer = setInterval(() => this.room.tick(), 50);
  }
  send(m) { if (m.t === 'start' && this.room.state === 'lobby') return this.room.start(); this.room.handle(1, m); }
  close() { clearInterval(this.timer); this.room.clearTimers(); this.room.players.forEach(p => clearTimeout(p.offTimer)); this.room.players.clear(); }
  get local() { return true; }
}
