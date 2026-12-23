import http from 'node:http'; import fs from 'node:fs'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
import { WebSocketServer } from 'ws'; import { Room, parseInput } from './src/room.js'; import { TICK, CHARS } from './src/sim.js';
const html = fs.readFileSync(new URL('./public/index.html', import.meta.url)), gz = zlib.gzipSync(html, { level: 9 }), etag = '"' + crypto.createHash('sha1').update(html).digest('hex').slice(0, 16) + '"';
const rooms = new Map(), MAX_ROOMS = 5;
const srv = http.createServer((q, s) => {
  const path = q.url.split('?')[0];
  if (path === '/health') { s.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); return s.end('ok'); }
  if (path !== '/' && path !== '/index.html') { s.writeHead(404); return s.end(); }
  if (q.headers['if-none-match'] === etag) { s.writeHead(304); return s.end(); }
  const g = /gzip/.test(q.headers['accept-encoding'] || ''), h = { 'content-type': 'text/html; charset=utf-8', etag, 'cache-control': 'no-cache', vary: 'accept-encoding' }; if (g) h['content-encoding'] = 'gzip';
  s.writeHead(200, h); s.end(g ? gz : html);
});
const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 1024, perMessageDeflate: false });
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 8) || '이름없음';
const newCode = () => { let c; do c = String(1000 + crypto.randomInt(9000)); while (rooms.has(c)); return c; };
wss.on('connection', ws => {
  ws.binaryType = 'nodebuffer'; ws.alive = true; let room = null, me = null, budget = 90; ws._socket.setNoDelay(true);
  const send = d => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(d); };
  const err = m => send(JSON.stringify({ t: 'err', m }));
  const leave = now => { if (me) { room.drop(me, now); me = null; room = null; } };
  const enter = (r, m) => { const p = r.add(clean(m.name), CHARS[m.c] ? m.c : 0, String(m.token || '').slice(0, 40), send); if (!p) return err('방이 꽉 찼어'); room = r; me = p; };
  ws.refill = () => { budget = Math.min(120, budget + 60); };
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => { });
  ws.on('message', (d, bin) => {
    if (--budget < 0) return; ws.alive = true;
    try {
      if (bin) { if (me && d.length === 8) room.input(me, ...parseInput(new DataView(d.buffer, d.byteOffset, d.length))); return; }
      const m = JSON.parse(d);
      if (m.t === 'ping') return send(JSON.stringify({ t: 'pong', n: m.n }));
      if (m.t === 'back') { if (me) return; const r = rooms.get(String(m.code)), p = r && m.token && r.rejoin(String(m.token), send); if (p) { room = r; me = p; } else send('{"t":"gone"}'); return; }
      if (m.t === 'leave') return leave(true);
      if (m.t === 'create' || m.t === 'join' || m.t === 'quick') {
        leave(true);
        if (m.t === 'join') { const r = rooms.get(String(m.code)); return r ? enter(r, m) : err('그 코드의 방이 없어'); }
        if (m.t === 'quick') for (const r of rooms.values()) if (r.pub && r.players.length < 8 && r.humans()) return enter(r, m);
        if (rooms.size >= MAX_ROOMS) return err('지금 방이 너무 많아. 잠깐 뒤에 다시 해줘');
        const r = new Room(newCode(), { pub: m.t === 'quick' }); rooms.set(r.code, r); return enter(r, m);
      }
      if (me) room.msg(me, m);
    } catch { }
  });
  ws.on('close', () => leave(false));
});
let last = performance.now(), acc = 0;
setInterval(() => { const n = performance.now(); acc = Math.min(acc + n - last, 200); last = n; while (acc >= 1000 / TICK) { acc -= 1000 / TICK; for (const [c, r] of rooms) { try { r.tick(); } catch (e) { console.error('room', c, e); rooms.delete(c); r.cast({ t: 'err', m: '방에 문제가 생겨서 닫혔어' }); continue; } if (!r.players.length) rooms.delete(c); } } }, 8);
setInterval(() => { for (const w of wss.clients) w.refill?.(); }, 1000);
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 25000);
srv.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('날려버려! 온라인 서버 시작'));
process.on('SIGTERM', () => { for (const w of wss.clients) w.close(1012); srv.close(); setTimeout(() => process.exit(0), 500); });
