/*
 * 주사위 세계일주 서버
 * - public/ 폴더를 웹으로 보여주고, /ws 로 온라인 방을 돌린다.
 * - 주사위와 규칙은 전부 여기서 계산한다. 화면은 "이렇게 하고 싶어"만 보낼 수 있어서 조작이 안 된다.
 * - 방은 메모리에만 있다. 서버가 꺼지면 방도 사라진다.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const G = require('./public/engine.js');

const PORT = process.env.PORT || 3000;
const TURN_MS = Number(process.env.TURN_MS || 30000);   // 한 번 고르는 제한 시간
const EMPTY_MS = 3 * 60000;                             // 사람이 다 나가면 이만큼 뒤에 방 삭제
const MAX_ROOMS = 300;
const rng = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;

// ───────────────────────── 정적 파일 ─────────────────────────
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const files = new Map();
(function scan(dir, base) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name), url = base + '/' + f.name;
    if (f.isDirectory()) scan(full, url);
    else {
      const body = fs.readFileSync(full);
      files.set(url, { body, gz: zlib.gzipSync(body), type: TYPES[path.extname(f.name)] || 'application/octet-stream', tag: '"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' });
    }
  }
})(path.join(__dirname, 'public'), '');

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}'); }
  const f = files.get(url === '/' ? '/index.html' : url);
  if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('없는 주소야'); }
  const h = { 'content-type': f.type, 'cache-control': 'no-cache', etag: f.tag, vary: 'accept-encoding' };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, h); return res.end(); }
  const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (gz) h['content-encoding'] = 'gzip';
  const body = gz ? f.gz : f.body;
  h['content-length'] = body.length;
  res.writeHead(200, h);
  res.end(req.method === 'HEAD' ? undefined : body);
});

// ───────────────────────── 방 ─────────────────────────
const rooms = new Map();
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 헷갈리는 글자(I, L, O, 0, 1)는 뺐다
function newCode() { let c; do { c = Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''); } while (rooms.has(c)); return c; }
const cleanName = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 8) : '') || '손님';
function cleanOpts(o) {
  o = o && typeof o === 'object' ? o : {};
  return {
    startCash: [1000, 2000, 3000].includes(o.startCash) ? o.startCash : 2000,
    maxRounds: [15, 30, 60].includes(o.maxRounds) ? o.maxRounds : 30,
    takeover: o.takeover !== false, monopoly: o.monopoly !== false,
    botLevel: o.botLevel === 'easy' ? 'easy' : 'normal',
  };
}
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const cast = (room, m) => { const s = JSON.stringify(m); room.seats.forEach((x) => { if (x.ws && x.ws.readyState === 1) x.ws.send(s); }); };
const seatInfo = (room) => room.seats.map((x) => ({ name: x.name, bot: x.bot, on: x.bot || !!x.ws }));
const lobby = (room) => cast(room, { t: 'lobby', code: room.code, seats: seatInfo(room), host: room.host, opts: room.opts, playing: !!room.S });

function createRoom() {
  if (rooms.size >= MAX_ROOMS) return null;
  const room = { code: newCode(), seats: [], host: 0, opts: cleanOpts(), S: null, timer: null, empty: null, readyAt: 0 };
  rooms.set(room.code, room);
  return room;
}
function destroy(room) { clearTimeout(room.timer); clearTimeout(room.empty); rooms.delete(room.code); }
function checkEmpty(room) {
  clearTimeout(room.empty); room.empty = null;
  if (!room.seats.some((x) => x.ws)) room.empty = setTimeout(() => destroy(room), EMPTY_MS);
}
function sit(room, ws, name) {
  const seat = { name, bot: false, ws, token: crypto.randomBytes(16).toString('hex'), idle: 0 };
  room.seats.push(seat);
  ws.room = room; ws.seat = seat;
  send(ws, { t: 'joined', code: room.code, token: seat.token, seat: room.seats.length - 1 });
  checkEmpty(room);
  lobby(room);
}

function start(room) {
  room.S = G.createGame(room.seats.map((x) => ({ name: x.name, bot: x.bot })), room.opts);
  room.readyAt = Date.now() + 1500;
  room.seats.forEach((x) => (x.idle = 0));
  lobby(room);
  cast(room, { t: 'update', S: room.S, events: [], left: limit(room), fresh: true });
  arm(room);
}
const limit = (room) => (room.S.over ? 0 : Math.max(0, room.readyAt - Date.now()) + TURN_MS);

// 다음 행동을 기다린다. 봇이거나 접속이 끊겼으면 대신 둔다.
function arm(room) {
  clearTimeout(room.timer);
  const S = room.S;
  if (!S || S.over) return;
  const seat = room.seats[S.pending.p], anim = Math.max(0, room.readyAt - Date.now());
  const auto = seat.bot || !seat.ws || seat.idle >= 2;
  room.timer = setTimeout(() => {
    if (!room.seats.some((x) => x.ws)) return;      // 아무도 없으면 멈춰 둔다
    if (!auto) seat.idle++;
    apply(room, S.pending.p, G.botAct(S, S.pending.p, rng));
  }, auto ? anim + 800 : anim + TURN_MS);
}
function apply(room, p, a) {
  const r = G.act(room.S, p, a, rng);
  if (r.error) return r.error;
  room.readyAt = Math.max(Date.now(), room.readyAt) + G.duration(r.events);
  cast(room, { t: 'update', S: room.S, events: r.events, left: limit(room) });
  arm(room);
  return null;
}

function leave(ws, forGood) {
  const room = ws.room, seat = ws.seat;
  if (!room) return;
  ws.room = ws.seat = null;
  if (seat.ws !== ws) return;                       // 이미 다른 창으로 다시 들어온 자리
  seat.ws = null;
  if (!room.S && forGood) {
    const i = room.seats.indexOf(seat), h = room.seats[room.host];
    room.seats.splice(i, 1);
    room.host = Math.max(0, room.seats.indexOf(h));
  }
  if (!room.seats[room.host] || !room.seats[room.host].ws) {
    const i = room.seats.findIndex((x) => x.ws);
    if (i >= 0) room.host = i;
  }
  if (forGood && !room.seats.some((x) => x.ws)) return destroy(room);
  // 대기실에서 자리 번호가 바뀌었을 수 있으니 알려 준다
  room.seats.forEach((x, i) => send(x.ws, { t: 'seat', seat: i }));
  lobby(room);
  checkEmpty(room);
  if (room.S) arm(room);
}

// ───────────────────────── 메시지 처리 ─────────────────────────
const on = {
  create(ws, m) {
    if (ws.room) leave(ws, true);
    const room = createRoom();
    if (!room) return send(ws, { t: 'error', msg: '지금 방이 너무 많아. 조금 뒤에 다시 해 줘' });
    room.opts = cleanOpts(m.opts);
    sit(room, ws, cleanName(m.name));
  },
  join(ws, m) {
    const room = rooms.get(String(m.code || '').toUpperCase().trim());
    if (!room) return send(ws, { t: 'error', msg: '그런 방이 없어. 코드를 다시 확인해 줘', gone: true });
    const back = typeof m.token === 'string' && room.seats.find((x) => !x.bot && x.token === m.token);
    if (back) {
      if (ws.room && ws.seat !== back) leave(ws, true);
      const old = back.ws;
      back.ws = ws; back.idle = 0; ws.room = room; ws.seat = back;
      if (old && old !== ws) { old.room = old.seat = null; send(old, { t: 'kicked', msg: '다른 창에서 접속했어' }); old.close(); }
      checkEmpty(room);
      send(ws, { t: 'joined', code: room.code, token: back.token, seat: room.seats.indexOf(back) });
      lobby(room);
      if (room.S) { send(ws, { t: 'update', S: room.S, events: [], left: limit(room), fresh: true }); arm(room); }
      return;
    }
    if (m.only) return send(ws, { t: 'error', msg: '방에서 나온 지 오래됐어', gone: true });
    if (room.S && !room.S.over) return send(ws, { t: 'error', msg: '이미 게임이 시작된 방이야' });
    if (room.S) return send(ws, { t: 'error', msg: '이전 판이 끝난 방이야. 방장이 대기실로 돌아가면 들어올 수 있어' });
    if (room.seats.length >= 4) return send(ws, { t: 'error', msg: '방이 꽉 찼어 (최대 4명)' });
    if (ws.room) leave(ws, true);
    sit(room, ws, cleanName(m.name));
  },
  leave(ws) { leave(ws, true); },
  act(ws, m) {
    const room = ws.room;
    if (!room || !room.S) return;
    ws.seat.idle = 0;
    const err = apply(room, room.seats.indexOf(ws.seat), m.a);
    if (err) send(ws, { t: 'nope', msg: err, S: room.S, left: limit(room) });
  },
  here(ws) { // 자리를 비웠다가 화면을 만지면 봇 대신 다시 내가 둔다
    if (!ws.room || !ws.room.S || !ws.seat.idle) return;
    const was = ws.seat.idle; ws.seat.idle = 0;
    if (was >= 2) arm(ws.room);
  },
  emote(ws, m) {
    const now = Date.now();
    if (!ws.room || !Number.isInteger(m.e) || m.e < 0 || m.e > 5 || now - (ws.lastEmote || 0) < 700) return;
    ws.lastEmote = now;
    cast(ws.room, { t: 'emote', seat: ws.room.seats.indexOf(ws.seat), e: m.e });
  },
};
// 방장만, 대기실에서만
const host = {
  bot(room) { if (room.seats.length < 4) { const used = room.seats.map((x) => x.name); room.seats.push({ name: ['봇 하루', '봇 모카', '봇 두부', '봇 콩이'].find((n) => !used.includes(n)), bot: true, ws: null, idle: 0 }); } },
  kick(room, m) {
    const x = room.seats[m.seat];
    if (!x || m.seat === room.host) return;
    const h = room.seats[room.host];
    room.seats.splice(m.seat, 1);
    room.host = room.seats.indexOf(h);
    if (x.ws) { x.ws.room = x.ws.seat = null; send(x.ws, { t: 'kicked', msg: '방장이 내보냈어' }); }
    room.seats.forEach((y, i) => send(y.ws, { t: 'seat', seat: i }));
  },
  opts(room, m) { room.opts = cleanOpts(m.opts); },
};

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('connection', (ws) => {
  ws.live = true; ws.room = ws.seat = null; ws.tokens = 30;
  ws.on('pong', () => (ws.live = true));
  ws.on('error', () => {});
  ws.on('close', () => leave(ws, false));
  ws.on('message', (raw) => {
    if (--ws.tokens < 0) return ws.close(1008, 'too fast');   // 초당 10개까지 회복
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'ping') return send(ws, { t: 'pong' });
    if (Object.hasOwn(on, m.t)) return on[m.t](ws, m);
    const room = ws.room;
    if (!room || room.seats[room.host] !== ws.seat) return;
    if (m.t === 'start') { if (!room.S && room.seats.length >= 2) start(room); return; }
    if (m.t === 'again') { // 끝난 판에서 대기실로. 나간 사람 자리는 비운다
      if (!room.S || !room.S.over) return;
      const h = room.seats[room.host];
      room.S = null; room.seats = room.seats.filter((x) => x.bot || x.ws); room.host = room.seats.indexOf(h);
      room.seats.forEach((x, i) => send(x.ws, { t: 'seat', seat: i }));
      return lobby(room);
    }
    if (!room.S && Object.hasOwn(host, m.t)) { host[m.t](room, m); lobby(room); }
  });
});
setInterval(() => wss.clients.forEach((ws) => { ws.tokens = Math.min(30, ws.tokens + 10); }), 1000).unref();
setInterval(() => wss.clients.forEach((ws) => { if (!ws.live) return ws.terminate(); ws.live = false; ws.ping(); }), 25000).unref();

server.listen(PORT, () => console.log(`주사위 세계일주 서버 켜짐: http://localhost:${PORT}`));
