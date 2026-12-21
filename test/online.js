// 진짜 서버를 켜고 접속해서 방 기능을 확인한다.  node test/online.js
const { spawn } = require('child_process');
const assert = require('assert');
const path = require('path');
const WebSocket = require('ws');
const G = require('../public/engine.js');
const PORT = 3999, srv = spawn('node', [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT, TURN_MS: 700 }, stdio: 'inherit' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, got: [], send: (m) => ws.send(JSON.stringify(m)) };
  ws.on('message', (d) => { const m = JSON.parse(d); c.got.push(m); if (m.t === 'joined') Object.assign(c, { code: m.code, token: m.token, seat: m.seat }); if (m.t === 'seat') c.seat = m.seat; if (m.t === 'lobby') c.room = m; if (m.t === 'update') c.S = m.S; c.hook && c.hook(m); });
  c.last = (t) => c.got.filter((m) => m.t === t).pop();
  return new Promise((r) => ws.on('open', () => r(c)));
}
(async () => {
  await wait(700);
  const traversal = await fetch(`http://localhost:${PORT}/..%2fserver.js`); assert.strictEqual(traversal.status, 404);
  assert((await fetch(`http://localhost:${PORT}/`)).ok);
  const a = await client(), b = await client(), x = await client();
  a.send({ t: 'create', name: '  호수<b>아주긴이름이야  ', opts: { startCash: 1e9, maxRounds: 15 } }); await wait(80);
  assert.strictEqual(a.room.opts.startCash, 2000); assert(a.room.seats[0].name.length <= 8);
  x.send({ t: 'join', code: 'ZZZZ' }); x.send({ t: 'constructor' }); x.ws.send('쓰레기'); await wait(80); assert(x.last('error').gone);
  x.send({ t: 'join', code: a.code, name: '셋' }); await wait(50); b.send({ t: 'join', code: a.code.toLowerCase(), name: '둘' }); await wait(80);
  b.send({ t: 'start' }); b.send({ t: 'kick', seat: 0 }); await wait(60); assert(!a.room.playing && a.room.seats.length === 3, '방장 아닌 사람이 조작함');
  a.send({ t: 'kick', seat: 1 }); await wait(80); assert(x.last('kicked')); assert.strictEqual(b.seat, 1);
  assert(!JSON.stringify(a.got).includes(b.token), '남의 토큰이 새어 나감');
  a.send({ t: 'start' }); await wait(80); assert(a.S && b.S);
  // 차례 아닌 사람, 이상한 행동
  const off = a.S.pending.p === a.seat ? b : a; off.send({ t: 'act', a: { type: 'roll' } }); await wait(60); assert(off.last('nope'));
  // 재접속
  b.ws.terminate(); await wait(120); assert.strictEqual(a.room.seats[1].on, false);
  const b2 = await client(); b2.send({ t: 'join', code: a.code, token: b.token }); await wait(100); assert.strictEqual(b2.seat, 1); assert(b2.S); assert.strictEqual(a.room.seats[1].on, true);
  // 끝까지
  const play = (c) => { c.hook = (m) => { if (m.t === 'update' && !m.S.over && m.S.pending.p === c.seat) setTimeout(() => c.send({ t: 'act', a: G.botAct(m.S, c.seat) }), 110); }; if (c.S.pending.p === c.seat) c.send({ t: 'act', a: G.botAct(c.S, c.seat) }); };
  play(a); play(b2);
  for (let i = 0; i < 900 && !a.S.over; i++) await wait(100);
  assert(a.S.over, '게임이 안 끝남'); console.log('온라인 한 판 끝:', a.S.over.kind, a.S.round + '라운드');
  a.send({ t: 'again' }); await wait(100); assert(!a.room.playing);
  // 시간 초과하면 대신 둬 준다
  a.hook = b2.hook = null; a.send({ t: 'start' }); await wait(100); const n = a.got.length; await wait(2700); assert(a.got.slice(n).some((m) => m.t === 'update'), '시간 초과 처리 안 됨');
  a.send({ t: 'leave' }); await wait(100); assert.strictEqual(b2.room.host, 1, '방장이 안 넘어감');
  console.log('온라인 검사 통과');
})().then(() => { srv.kill(); process.exit(0); }, (e) => { console.error(e); srv.kill(); process.exit(1); });
