// 봇끼리 판을 많이 돌려서 규칙이 깨지지 않는지, 밸런스가 어떤지 본다.  node test/sim.js 2000
const G = require('../public/engine.js');
const assert = require('assert');

function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function check(S) {
  S.players.forEach((q, i) => {
    assert(Number.isInteger(q.cash) && q.cash >= 0, '현금이 이상함 ' + q.cash);
    if (!q.alive) assert.strictEqual(G.own(S, i).length, 0, '파산했는데 땅이 남음');
  });
  S.props.forEach((x, t) => {
    if (!x) return;
    assert(new Set(x.b).size === x.b.length, '건물 중복');
    if (x.owner < 0) assert(!x.b.length, '주인 없는 건물');
    if (x.b.includes('landmark')) assert(x.b.length === 4, '랜드마크 조건');
    assert(Number.isInteger(G.toll(S, t)));
  });
  if (S.pending) assert(S.players[S.pending.p].alive && S.pending.p === S.turn, '차례가 이상함');
  if (S.fest) assert(S.props[S.fest.tile].owner >= 0, '빈 땅에서 축제');
}
// 아무렇게나 보내는 요청. 절대 터지면 안 되고, 거절되면 상태가 그대로여야 한다.
const JUNK = [null, 1, 'x', {}, { type: 'roll', zone: 99 }, { type: 'go', tile: -1 }, { type: 'go', tile: 1.5 }, { type: 'pick', tile: 'a' }, { type: 'build', items: ['landmark'] }, { type: 'build', items: ['villa'] }, { type: 'build', items: {} }, { type: 'sell', tiles: [0, 1, 99] }, { type: 'toll', use: 'escape' }, { type: 'jailPay' }, { type: 'jailCard' }];

function run(seed, n, opts, junk) {
  const r = rng(seed), S = G.createGame(Array.from({ length: n }, (_, i) => ({ name: 'P' + i, bot: true })), opts);
  let acts = 0, ms = 0, takes = 0, lm = 0;
  while (!S.over) {
    assert(++acts < 5000, '끝나지 않음');
    const p = S.pending.p;
    if (junk) {
      const before = JSON.stringify(S), wrong = G.act(S, (p + 1) % n, { type: 'roll' }, r);
      assert(wrong.error && JSON.stringify(S) === before);
      const j = JUNK[Math.floor(r() * JUNK.length)], x = G.act(S, p, j, r);
      if (x.error) assert.strictEqual(JSON.stringify(S), before, '거절했는데 상태가 바뀜 ' + JSON.stringify(j));
      check(S);
      if (S.over || S.pending.p !== p || !x.error) continue;
    }
    const a = G.botAct(S, p, r), x = G.act(S, p, a, r);
    assert(!x.error, '봇이 잘못된 행동: ' + x.error + JSON.stringify([a, S.pending]));
    ms += G.duration(x.events) + 700;
    x.events.forEach((e) => { if (e.t === 'take') takes++; if (e.t === 'build' && e.items.includes('landmark')) lm++; });
    check(S);
  }
  return { S, ms, takes, lm };
}

const count = Number(process.argv[2] || 2000);
for (const [label, n, opts] of [['2인', 2, {}], ['3인', 3, {}], ['4인', 4, {}], ['4인 쉬운 봇', 4, { botLevel: 'easy' }], ['4인 인수·독점 끔', 4, { takeover: false, monopoly: false }]]) {
  const kind = {}, seat = Array(n).fill(0); let round = 0, ms = 0, takes = 0, lm = 0;
  for (let i = 0; i < count; i++) { const g = run(i * 7919 + n, n, opts); kind[g.S.over.kind] = (kind[g.S.over.kind] || 0) + 1; seat[g.S.over.p]++; round += g.S.round; ms += g.ms; takes += g.takes; lm += g.lm; }
  const pc = (x) => Math.round((x / count) * 100) + '%';
  console.log(label.padEnd(12), '평균', (round / count).toFixed(1) + '라운드', (ms / count / 60000).toFixed(1) + '분(봇만)', '| 끝난 이유', Object.entries(kind).map(([k, v]) => k + ' ' + pc(v)).join(', '), '| 자리별 승률', seat.map(pc).join(' '), '| 인수', (takes / count).toFixed(1), '랜드마크', (lm / count).toFixed(1));
}
for (let i = 0; i < Math.min(count, 1000); i++) run(i + 1, 2 + (i % 3), {}, true);
console.log('이상한 요청 섞어 돌리기 통과');
