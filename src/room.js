// 방: 서버에서도, 화면 안(혼자 연습)에서도 똑같이 돈다
import { Game, botInput, TICK, S, SELF, CHARS, MAPS, B } from './sim.js';
const BOT_NAMES = ['급식왕', '벽돌', '번개', '두부', '짜장', '참새', '곰돌', '오뚝이', '탱크', '호빵', '딱지', '꽈배기'];
export class Room {
  constructor(code, { pub = false, local = false } = {}) { this.code = code; this.pub = pub; this.local = local; this.players = []; this.host = 0; this.cfg = { map: -1, fill: pub ? 6 : 4, lv: 1 }; this.phase = 'lobby'; this.G = null; this.next = 1; this.auto = 0; this.endT = 0; this.sub = 0; this.lastMap = -1; }
  humans() { return this.players.filter(p => p.send).length; }
  add(name, c, token, send) {
    if (this.players.length >= 8) return null;
    const p = { pid: this.next++, name, c, token, send, fid: -1, q: [], last: { mx: 0, mz: 0, b: 0, aim: 0, back: 0 }, ack: 0, gone: 0 }; this.players.push(p);
    if (!this.host) this.host = p.pid;
    if (this.phase === 'play' && !this.G.over) { const i = this.roster.findIndex((r, i) => r.bot && this.G.F[i].stocks > 0); if (i >= 0) { this.roster[i] = { name, c, bot: 0, pid: p.pid }; p.fid = i; this.swap(i, c); } }
    if (this.pub && this.phase === 'lobby' && !this.auto) this.auto = 8 * TICK;
    this.sync(); if (this.phase === 'play') { this.startMsg(p); this.cast({ t: 'roster', roster: this.roster }); } return p;
  }
  swap(i, c) { const f = this.G.F[i]; if (f.c !== c) { this.G.release(f); f.c = c; f.st = S.FREE; f.stT = 0; f.charge = 0; f.ultT = 0; } }
  rejoin(token, send) { const p = this.players.find(q => q.token === token); if (!p) return null; p.send = send; p.gone = 0; p.q = []; this.sync(); if (this.phase === 'play') this.startMsg(p); return p; }
  drop(p, now) { p.send = null; p.gone = 1; p.q = []; if (now) this.remove(p); else this.sync(); }
  remove(p) { this.players = this.players.filter(q => q !== p); if (p.fid >= 0 && this.G && this.roster[p.fid]) { this.roster[p.fid] = { ...this.roster[p.fid], bot: 1, pid: 0 }; this.cast({ t: 'roster', roster: this.roster }); } if (this.host === p.pid) { const h = this.players.find(q => q.send) || this.players[0]; this.host = h ? h.pid : 0; } this.sync(); }
  tell(p, m) { if (p.send) p.send(JSON.stringify(m)); }
  cast(m) { const s = JSON.stringify(m); for (const p of this.players) if (p.send) p.send(s); }
  sync() { for (const p of this.players) this.tell(p, { t: 'room', code: this.code, pub: this.pub, host: this.host, you: p.pid, cfg: this.cfg, phase: this.phase, auto: Math.ceil(this.auto / TICK), players: this.players.map(q => ({ pid: q.pid, name: q.name, c: q.c, on: !!q.send })) }); }
  msg(p, m) {
    if (m.t === 'char' && CHARS[m.c]) { p.c = m.c; this.sync(); }
    else if (m.t === 'cfg' && (p.pid === this.host)) { const c = this.cfg; if (Number.isInteger(m.map) && m.map >= -1 && m.map < MAPS.length) c.map = m.map; if (Number.isInteger(m.fill)) c.fill = Math.max(2, Math.min(8, m.fill)); if (Number.isInteger(m.lv)) c.lv = Math.max(0, Math.min(2, m.lv)); this.sync(); }
    else if (m.t === 'start' && this.phase === 'lobby' && (p.pid === this.host || this.pub)) this.start();
    else if (m.t === 'emo' && this.phase === 'play' && p.fid >= 0) { const now = this.G.tick; if (now - (p.emo || -99) > 30) { p.emo = now; this.cast({ t: 'emo', id: p.fid, i: (m.i | 0) & 3 }); } }
  }
  start() {
    for (const p of [...this.players]) if (!p.send) this.players = this.players.filter(q => q !== p);
    if (!this.players.length) return;
    let map = this.cfg.map; if (map < 0) do map = Math.random() * MAPS.length | 0; while (map === this.lastMap); this.lastMap = map;
    this.mapId = map; this.seed = Math.random() * 2 ** 31 | 0; this.roster = [];
    for (const p of this.players) { p.fid = this.roster.length; p.q = []; p.last = { mx: 0, mz: 0, b: 0, aim: 0, back: 0 }; this.roster.push({ name: p.name, c: p.c, bot: 0, pid: p.pid }); }
    const order = [0, 1, 2, 3].sort(() => Math.random() - .5), names = [...BOT_NAMES].sort(() => Math.random() - .5); while (this.roster.length < this.cfg.fill) this.roster.push({ name: names[this.roster.length], c: order[this.roster.length % 4], bot: 1, pid: 0 });
    if (this.roster.length < 2) this.roster.push({ name: names[1], c: 1, bot: 1, pid: 0 });
    this.G = new Game(map, this.seed, this.roster); this.G.F.forEach(f => { f.ai.lv = this.cfg.lv; }); this.phase = 'play'; this.auto = 0; this.endT = 0;
    this.sync(); for (const p of this.players) this.startMsg(p);
  }
  startMsg(p) { this.tell(p, { t: 'start', map: this.mapId, seed: this.seed, roster: this.roster, me: p.fid, tick: this.G.tick }); }
  input(p, seq, mx, mz, b, aim, back) { if (p.q.length < 12) p.q.push({ seq, mx, mz, b, aim, back }); }
  tick() {
    for (const p of [...this.players]) if (!p.send && ++p.gone > 20 * TICK) this.remove(p);
    if (this.phase === 'lobby') { if (this.auto > 0 && this.humans()) { if (--this.auto === 0) this.start(); else if (this.auto % TICK === 0) this.sync(); } return; }
    const G = this.G; if (!G) return;
    if (G.over) { this.endT++; if (this.endT > 100) { this.finish(); return; } if (this.endT < 45 && this.endT % 3) return; }
    const inp = [];
    G.F.forEach((f, i) => { const r = this.roster[i], p = r.bot ? null : this.players.find(q => q.pid === r.pid);
      if (p && p.send) { let I = p.last; p.mq = Math.min(p.mq ?? 9, p.q.length); if (G.tick % 30 === 0) { p.trim = p.mq > 1; p.mq = 9; } if (p.q.length) { let n = p.q.shift(); let b = n.b; while (p.q.length > 4 || p.trim && p.q.length) { p.trim = false; n = p.q.shift(); b |= n.b; } p.ack = n.seq; I = { ...n, b }; p.last = { ...n }; } inp[i] = I; } else inp[i] = botInput(G, f); });
    G.step(inp);
    if (G.ev.length) this.cast({ t: 'ev', k: G.tick, e: G.ev });
    const base = this.snap(); for (const p of this.players) if (p.send) p.send(this.withSelf(base, p));
  }
  snap() {
    const G = this.G, n = G.F.length, buf = new ArrayBuffer(8 + n * 19 + 1 + G.projs.length * 10 + 1 + G.items.length * 8), v = new DataView(buf); let o = 0;
    const i16 = x => { v.setInt16(o, Math.max(-32767, Math.min(32767, Math.round(x * 200)))); o += 2; }, u8 = x => { v.setUint8(o++, x & 255); }, ya = a => { a /= Math.PI * 2; a -= Math.floor(a); u8(Math.round(a * 256)); }, i8 = x => { v.setInt8(o++, Math.max(-127, Math.min(127, Math.round(x * 3)))); };
    u8(2); v.setUint32(o, G.tick); o += 4; u8(G.over ? 1 : 0); v.setUint8(o++, n); u8(0);
    for (const p of G.F) { u8(p.st); u8(Math.min(255, p.stT)); u8((p.gr ? 1 : 0) | (p.inv > 0 ? 2 : 0) | (p.ultT > 0 ? 4 : 0) | (p.powT > 0 ? 8 : 0) | (p.lag > 0 ? 16 : 0) | p.combo << 5); i16(p.x); i16(p.y); i16(p.z); i8(p.vx); i8(p.vy); i8(p.vz); ya(p.yaw); v.setUint16(o, Math.round(p.pct)); o += 2; u8(Math.max(0, p.stocks)); u8(p.charge); u8(p.gauge); u8(p.c); }
    u8(G.projs.length); for (const q of G.projs) { u8(q.id); u8(q.k); u8(q.o); i16(q.x); i16(q.y); i16(q.z); ya(q.yaw); }
    u8(G.items.length); for (const q of G.items) { u8(q.id); u8(q.k); i16(q.x); i16(q.y); i16(q.z); }
    return buf;
  }
  withSelf(base, p) {
    if (p.fid < 0) return base; const f = this.G.F[p.fid], b = new ArrayBuffer(base.byteLength + 3 + SELF.length * 4), u = new Uint8Array(b); u.set(new Uint8Array(base)); const v = new DataView(b); let o = base.byteLength; v.setUint8(o++, 1); v.setUint16(o, p.ack); o += 2; for (const k of SELF) { v.setFloat32(o, f[k]); o += 4; } return b;
  }
  finish() { this.phase = 'lobby'; const rank = this.G.ranking(); this.cast({ t: 'end', rank, roster: this.roster }); this.G = null; for (const p of this.players) p.fid = -1; if (this.pub) this.auto = 15 * TICK; this.sync(); }
}
export function parseInput(v) { return [v.getUint16(1), v.getInt8(3) / 100, v.getInt8(4) / 100, v.getUint8(5), v.getUint8(6) / 256 * Math.PI * 2, v.getUint8(7)]; }
