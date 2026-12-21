/*
 * 룰 엔진 (화면도 네트워크도 모르는 순수 규칙 코드)
 * - 서버(Node)와 브라우저가 이 파일 하나를 같이 쓴다.
 * - 모든 금액 단위는 "만원".
 * - 사용법: S = createGame(...),  act(S, 좌석, 행동, 난수) -> { events } 또는 { error }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ───────────────────────── 판 데이터 ─────────────────────────
  const GROUPS = {
    A: { name: '주황', color: '#ef8a3c' },
    B: { name: '초록', color: '#58b368' },
    C: { name: '하늘', color: '#3fb6d3' },
    D: { name: '파랑', color: '#4b7be5' },
    E: { name: '분홍', color: '#ee7fae' },
    F: { name: '보라', color: '#9367d6' },
    G: { name: '갈색', color: '#a9714b' },
    H: { name: '빨강', color: '#e0484f' },
  };
  const city = (name, g, price) => ({ kind: 'city', name, g, price });
  const tour = (name) => ({ kind: 'tour', name, price: 100 });
  const chance = { kind: 'chance', name: '찬스카드' };
  const BOARD = [
    { kind: 'start', name: '출발' },
    city('마닐라', 'A', 50), city('하노이', 'A', 60), tour('제주도'), chance,
    city('카이로', 'B', 80), city('이스탄불', 'B', 90), city('아테네', 'B', 100),
    { kind: 'island', name: '무인도' },
    city('싱가포르', 'C', 120), tour('발리'), city('방콕', 'C', 130), chance,
    city('베이징', 'D', 140), city('타이베이', 'D', 150), city('상하이', 'D', 160),
    { kind: 'fest', name: '축제' },
    city('리스본', 'E', 180), city('마드리드', 'E', 190), tour('하와이'),
    city('시드니', 'E', 200), chance, city('베를린', 'F', 220), city('로마', 'F', 230),
    { kind: 'travel', name: '세계여행' },
    city('런던', 'G', 250), city('파리', 'G', 260), tour('산토리니'),
    city('도쿄', 'H', 280), city('뉴욕', 'H', 300), { kind: 'tax', name: '국세청' },
    city('서울', 'H', 320),
  ];
  const N = BOARD.length;
  const START = 0, ISLAND = 8, FEST = 16, TRAVEL = 24;
  const COST = { land: 1, villa: 0.5, bldg: 1, hotel: 1.5, landmark: 2 };
  const TOLL = { land: 0.35, villa: 0.6, bldg: 1.4, hotel: 2.6, landmark: 4.5 };
  const ITEM_NAME = { land: '땅', villa: '별장', bldg: '빌딩', hotel: '호텔', landmark: '랜드마크' };
  const SALARY = 150, JAIL_FEE = 100, TRAVEL_FEE = 50, SELL_RATE = 0.5, TAKE_RATE = 1.5, TAX_RATE = 0.1;
  const DEFAULTS = { startCash: 2000, takeover: true, monopoly: true, maxRounds: 30, botLevel: 'normal' };

  const TOURS = [], LINES = [[], [], [], []], GROUP_TILES = {};
  BOARD.forEach((t, i) => {
    if (t.kind === 'tour') TOURS.push(i);
    if (t.kind === 'city') (GROUP_TILES[t.g] = GROUP_TILES[t.g] || []).push(i);
    if (t.kind === 'tour' || t.kind === 'city') LINES[Math.floor(i / 8)].push(i);
  });

  const CARDS = {
    angel:    { w: 2, name: '통행료 면제권', desc: '통행료를 한 번 안 내도 돼. 가지고 있다가 쓸 수 있어.', keep: true },
    half:     { w: 3, name: '통행료 반값권', desc: '통행료를 한 번 반만 내. 가지고 있다가 쓸 수 있어.', keep: true },
    escape:   { w: 2, name: '무인도 탈출권', desc: '무인도에서 바로 나올 수 있어. 가지고 있다가 쓸 수 있어.', keep: true },
    lotto:    { w: 2, name: '복권 당첨', desc: '은행에서 200만을 받아.' },
    bday:     { w: 2, name: '생일 파티', desc: '다른 사람들이 50만씩 축하금을 줘.' },
    fee:      { w: 2, name: '여권 재발급', desc: '은행에 80만을 내.' },
    repair:   { w: 1, name: '건물 정기 점검', desc: '내 건물 하나마다 15만씩 내.' },
    goStart:  { w: 2, name: '집으로', desc: '출발 칸으로 바로 가.' },
    goTravel: { w: 2, name: '비행기 티켓', desc: '세계여행 칸으로 가.' },
    goFest:   { w: 2, name: '축제 초대장', desc: '축제 칸으로 가.' },
    goIsland: { w: 2, name: '배가 떠내려간다', desc: '무인도로 끌려가.' },
    back3:    { w: 1, name: '길을 잘못 들었다', desc: '뒤로 3칸 가.' },
    quake:    { w: 2, name: '지진', desc: '상대 도시 하나를 골라 가장 비싼 건물을 무너뜨려.' },
    blackout: { w: 2, name: '정전', desc: '상대 땅 하나를 골라 두 바퀴 차례 동안 통행료를 0으로 만들어.' },
  };

  // ───────────────────────── 계산 도우미 ─────────────────────────
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const won = (x) => Math.round(x);
  const own = (S, p) => { const r = []; for (let i = 0; i < N; i++) if (S.props[i] && S.props[i].owner === p) r.push(i); return r; };
  const alive = (S) => S.players.map((_, i) => i).filter((i) => S.players[i].alive);
  const ownable = (t) => BOARD[t].kind === 'city' || BOARD[t].kind === 'tour';
  const itemCost = (t, k) => won(BOARD[t].price * COST[k]);

  function value(S, t) {
    const q = S.props[t];
    if (!q || q.owner < 0) return 0;
    return won(BOARD[t].price * (1 + sum(q.b, (k) => COST[k])));
  }
  function hasGroup(S, p, g) { return GROUP_TILES[g].every((t) => S.props[t].owner === p); }
  function toll(S, t) {
    const q = S.props[t], T = BOARD[t];
    if (!q || q.owner < 0) return 0;
    let x;
    if (T.kind === 'tour') x = 50 * Math.pow(2, sum(TOURS, (i) => (S.props[i].owner === q.owner ? 1 : 0)) - 1);
    else {
      x = T.price * (TOLL.land + sum(q.b, (k) => TOLL[k]));
      if (hasGroup(S, q.owner, T.g)) x *= 2;
    }
    if (S.fest && S.fest.tile === t) x *= S.fest.mult;
    if (q.dark > 0) x = 0;
    return won(x);
  }
  const assets = (S, p) => S.players[p].cash + sum(own(S, p), (t) => value(S, t));
  const sellPrice = (S, t) => won(value(S, t) * SELL_RATE);
  const takeCost = (S, t) => won(value(S, t) * TAKE_RATE);
  const isLandmark = (S, t) => S.props[t].b.includes('landmark');

  function buildOptions(S, p, t) {
    const q = S.props[t], T = BOARD[t], o = [];
    if (!q) return o;
    if (q.owner < 0) o.push({ k: 'land', cost: itemCost(t, 'land') });
    else if (q.owner !== p) return o;
    if (T.kind !== 'city' || q.b.includes('landmark')) return o;
    const base = ['villa', 'bldg', 'hotel'];
    if (base.every((k) => q.b.includes(k))) return [{ k: 'landmark', cost: itemCost(t, 'landmark') }];
    for (const k of base) {
      if (q.b.includes(k)) continue;
      o.push({ k, cost: itemCost(t, k), locked: k === 'hotel' && S.players[p].laps < 1 });
    }
    return o;
  }

  // 독점 승리까지 한 칸 남은 땅들
  function threats(S, p) {
    const out = [];
    const miss = (tiles) => tiles.filter((t) => S.props[t].owner !== p);
    const open = (t) => S.props[t].owner < 0 || (S.opts.takeover && BOARD[t].kind === 'city' && !isLandmark(S, t));
    LINES.forEach((l) => { const m = miss(l); if (m.length === 1 && open(m[0])) out.push({ kind: 'line', tile: m[0] }); });
    const mt = miss(TOURS);
    if (mt.length === 1 && open(mt[0])) out.push({ kind: 'tour', tile: mt[0] });
    const gs = Object.values(GROUP_TILES).map(miss);
    if (gs.filter((m) => !m.length).length >= 2) gs.forEach((m) => { if (m.length === 1 && open(m[0])) out.push({ kind: 'triple', tile: m[0] }); });
    return out;
  }
  function monopoly(S, p) {
    const all = (tiles) => tiles.every((t) => S.props[t].owner === p);
    if (all(TOURS)) return { kind: 'tour', tiles: TOURS.slice() };
    for (const l of LINES) if (all(l)) return { kind: 'line', tiles: l.slice() };
    const g = Object.keys(GROUP_TILES).filter((k) => hasGroup(S, p, k));
    if (g.length >= 3) return { kind: 'triple', tiles: [].concat(...g.map((k) => GROUP_TILES[k])) };
    return null;
  }

  // ───────────────────────── 게임 생성 ─────────────────────────
  function createGame(players, opts) {
    const S = {
      players: players.map((q) => ({ name: q.name, bot: !!q.bot, cash: 0, pos: 0, alive: true, laps: 0, jail: 0, travel: false, cards: [] })),
      props: BOARD.map((t) => (t.kind === 'city' || t.kind === 'tour' ? { owner: -1, b: [], dark: 0 } : null)),
      opts: Object.assign({}, DEFAULTS, opts || {}),
      turn: 0, round: 1, doubles: 0, again: false, fest: null, pending: null, over: null, warned: [],
    };
    // 먼저 출발하면 땅을 먼저 사니까, 뒷자리일수록 시작 돈을 조금 더 준다
    S.players.forEach((q, i) => (q.cash = S.opts.startCash + i * won(240 / S.players.length)));
    S.pending = { type: 'roll', p: 0 };
    return S;
  }

  // ───────────────────────── 진행 ─────────────────────────
  // 한 번의 act 동안만 살아 있는 이벤트 목록
  let E = null, R = Math.random;
  function ev(S, t, o, tiles) {
    const e = Object.assign({ t }, o, { cash: S.players.map((q) => q.cash) });
    if (tiles) { e.props = {}; tiles.forEach((i) => (e.props[i] = JSON.parse(JSON.stringify(S.props[i])))); }
    E.push(e);
  }
  const die = () => 1 + Math.floor(R() * 6);
  // 힘 조절: 0=약(2~5) 1=중(5~9) 2=강(9~12). 벗어나면 딱 한 번만 다시 굴려 준다.
  const ZONES = [[2, 5], [5, 9], [9, 12]];
  function rollDice(zone) {
    let d = [die(), die()];
    const z = ZONES[zone];
    if (z && (d[0] + d[1] < z[0] || d[0] + d[1] > z[1])) d = [die(), die()];
    return d;
  }

  function finish(S, p, kind, tiles) {
    S.over = { p, kind, tiles: tiles || [], rank: S.players.map((_, i) => i).sort((a, b) => (b === p) - (a === p) || S.players[b].alive - S.players[a].alive || assets(S, b) - assets(S, a)) };
    S.pending = null;
    ev(S, 'over', { p, kind, tiles: S.over.tiles });
  }
  function nextTurn(S) {
    if (S.over) return;
    const a = alive(S);
    if (a.length === 1) return finish(S, a[0], 'bankrupt');
    let i = S.turn, wrapped = false;
    do { i++; if (i >= S.players.length) { i = 0; wrapped = true; } } while (!S.players[i].alive);
    if (wrapped) {
      if (S.round >= S.opts.maxRounds) return finish(S, a.sort((x, y) => assets(S, y) - assets(S, x))[0], 'time');
      S.round++;
    }
    S.turn = i; S.doubles = 0; S.again = false;
    own(S, i).forEach((t) => { if (S.props[t].dark > 0) { S.props[t].dark--; if (!S.props[t].dark) ev(S, 'light', { tile: t }, [t]); } });
    ev(S, 'turn', { p: i, round: S.round });
    S.pending = { type: S.players[i].travel ? 'travel' : 'roll', p: i };
  }
  function done(S) {
    if (S.over) return;
    const p = S.turn;
    if (!S.players[p].alive) return nextTurn(S);
    if (S.again) { S.again = false; S.pending = { type: 'roll', p, again: true }; return; }
    nextTurn(S);
  }

  function salary(S, p) {
    const q = S.players[p];
    q.laps++; q.cash += SALARY;
    ev(S, 'salary', { p, n: SALARY });
  }
  function moveBy(S, p, steps) {
    const q = S.players[p], from = q.pos;
    q.pos = (from + steps + N) % N;
    ev(S, 'move', { p, from, steps });
    if (steps > 0 && from + steps >= N) salary(S, p);
    land(S, p);
  }
  function toIsland(S, p) {
    const q = S.players[p];
    q.pos = ISLAND; q.jail = 3; S.again = false;
    ev(S, 'fly', { p, to: ISLAND });
    ev(S, 'jail', { p });
    done(S);
  }

  function land(S, p) {
    const q = S.players[p], t = q.pos, T = BOARD[t];
    const mine = own(S, p);
    if (T.kind === 'start') {
      const c = mine.filter((i) => buildOptions(S, p, i).some((o) => !o.locked && o.cost <= q.cash));
      if (c.length) { S.pending = { type: 'pick', p, tiles: c }; return; }
      return done(S);
    }
    if (T.kind === 'island') { q.jail = 3; S.again = false; ev(S, 'jail', { p }); return done(S); }
    if (T.kind === 'travel') { q.travel = true; S.again = false; ev(S, 'ticket', { p }); return done(S); }
    if (T.kind === 'fest') {
      if (!mine.length) return done(S);
      S.pending = { type: 'fest', p, tiles: mine }; return;
    }
    if (T.kind === 'tax') {
      const n = won(sum(mine, (i) => value(S, i)) * TAX_RATE);
      if (!n) return done(S);
      return pay(S, p, n, -1, 'tax', null);
    }
    if (T.kind === 'chance') return draw(S, p);
    const o = S.props[t].owner;
    if (o < 0 || o === p) return offerBuild(S, p, t);
    // 남의 땅
    const n = toll(S, t);
    if (!n) { ev(S, 'free', { p, tile: t }); return offerTake(S, p, t); }
    const cards = q.cards.filter((k) => k === 'angel' || k === 'half');
    if (cards.length) { S.pending = { type: 'toll', p, tile: t, amount: n, cards }; return; }
    pay(S, p, n, o, 'toll', t);
  }

  function offerBuild(S, p, t) {
    const o = buildOptions(S, p, t).filter((x) => !x.locked), cash = S.players[p].cash;
    if (!o.length) return done(S);
    if (S.props[t].owner < 0 ? o[0].cost > cash : !o.some((x) => x.cost <= cash)) { ev(S, 'poor', { p, tile: t }); return done(S); }
    S.pending = { type: 'build', p, tile: t, options: buildOptions(S, p, t) };
  }
  function offerTake(S, p, t) {
    const o = S.props[t].owner;
    if (S.opts.takeover && o >= 0 && o !== p && BOARD[t].kind === 'city' && !isLandmark(S, t) && takeCost(S, t) <= S.players[p].cash) {
      S.pending = { type: 'take', p, tile: t, cost: takeCost(S, t) }; return;
    }
    done(S);
  }

  // 돈 내기. 모자라면 매각 단계로, 다 팔아도 안 되면 파산.
  function pay(S, p, n, to, why, tile) {
    const q = S.players[p];
    if (q.cash >= n) {
      q.cash -= n; if (to >= 0) S.players[to].cash += n;
      ev(S, 'pay', { p, to, n, why, tile });
      if (why === 'toll') return offerTake(S, p, tile);
      return done(S);
    }
    if (q.cash + sum(own(S, p), (t) => sellPrice(S, t)) < n) return bankrupt(S, p, to, n);
    S.pending = { type: 'debt', p, amount: n, to, why, tile };
  }
  function bankrupt(S, p, to, n) {
    const q = S.players[p], mine = own(S, p);
    // 땅은 은행에 팔고 남은 돈을 전부 채권자에게 준다
    const rest = q.cash + sum(mine, (t) => sellPrice(S, t));
    if (to >= 0) S.players[to].cash += Math.min(rest, n);
    q.cash = 0; q.alive = false; q.jail = 0; q.travel = false; q.cards = [];
    clear(S, mine);
    ev(S, 'broke', { p, to }, mine);
    S.again = false;
    done(S);
  }
  function clear(S, tiles) {
    tiles.forEach((t) => { S.props[t] = { owner: -1, b: [], dark: 0 }; if (S.fest && S.fest.tile === t) S.fest = null; });
  }

  // 땅 주인이 바뀐 뒤 호출. 이겼으면 true
  function claimed(S, p) {
    if (!S.opts.monopoly) return false;
    const m = monopoly(S, p);
    if (m) { finish(S, p, m.kind, m.tiles); return true; }
    const now = threats(S, p).map((x) => ({ key: p + x.kind + x.tile, x }));
    now.forEach(({ key, x }) => { if (!S.warned.includes(key)) { S.warned.push(key); ev(S, 'warn', { p, kind: x.kind, tile: x.tile }); } });
    return false;
  }

  function draw(S, p) {
    const q = S.players[p], keys = Object.keys(CARDS);
    let r = R() * sum(keys, (k) => CARDS[k].w), k = keys[0];
    for (const c of keys) { r -= CARDS[c].w; if (r < 0) { k = c; break; } }
    ev(S, 'card', { p, k });
    if (CARDS[k].keep) {
      if (q.cards.includes(k)) { q.cash += 50; ev(S, 'gain', { p, n: 50, why: '같은 카드가 있어서 50만으로 바꿨어' }); }
      else { q.cards.push(k); ev(S, 'keep', { p, k }); }
      return done(S);
    }
    switch (k) {
      case 'lotto': q.cash += 200; ev(S, 'gain', { p, n: 200 }); return done(S);
      case 'bday':
        alive(S).forEach((i) => {
          if (i === p) return;
          const n = Math.min(50, S.players[i].cash);
          S.players[i].cash -= n; q.cash += n; if (n) ev(S, 'pay', { p: i, to: p, n, why: 'gift' });
        });
        return done(S);
      case 'fee': return pay(S, p, 80, -1, 'fee', null);
      case 'repair': {
        const n = 15 * sum(own(S, p), (t) => S.props[t].b.length);
        return n ? pay(S, p, n, -1, 'fee', null) : done(S);
      }
      case 'goStart': return moveBy(S, p, (N - q.pos) % N || N);
      case 'goTravel': return moveBy(S, p, (TRAVEL - q.pos + N) % N);
      case 'goFest': return moveBy(S, p, (FEST - q.pos + N) % N);
      case 'goIsland': return toIsland(S, p);
      case 'back3': return moveBy(S, p, -3);
      case 'quake': case 'blackout': {
        const tiles = [];
        for (let i = 0; i < N; i++) {
          const x = S.props[i];
          if (!x || x.owner < 0 || x.owner === p) continue;
          if (k === 'quake' && (!x.b.length || x.b.includes('landmark'))) continue;
          tiles.push(i);
        }
        if (!tiles.length) { ev(S, 'nothing', { p }); return done(S); }
        S.pending = { type: 'target', p, card: k, tiles };
      }
    }
  }

  // ───────────────────────── 행동 처리 ─────────────────────────
  function act(S, seat, a, rng) {
    const P = S.pending;
    if (S.over || !P) return { error: '이미 끝난 게임이야' };
    if (P.p !== seat) return { error: '네 차례가 아니야' };
    if (!a || typeof a !== 'object') return { error: '잘못된 요청이야' };
    E = []; R = rng || Math.random;
    const err = step(S, seat, a, P);
    const events = E; E = null;
    return err ? { error: err } : { events };
  }

  function step(S, p, a, P) {
    const q = S.players[p];
    const pickOk = () => Number.isInteger(a.tile) && P.tiles.includes(a.tile);
    switch (P.type) {
      case 'roll': {
        if (q.jail > 0 && a.type === 'jailPay') {
          if (q.cash < JAIL_FEE) return '돈이 모자라';
          q.cash -= JAIL_FEE; q.jail = 0; ev(S, 'free_jail', { p, how: 'pay' }); return;
        }
        if (q.jail > 0 && a.type === 'jailCard') {
          if (!q.cards.includes('escape')) return '탈출권이 없어';
          q.cards.splice(q.cards.indexOf('escape'), 1); q.jail = 0; ev(S, 'free_jail', { p, how: 'card' }); return;
        }
        if (a.type !== 'roll') return '주사위를 굴릴 차례야';
        const d = rollDice(a.zone), dbl = d[0] === d[1];
        ev(S, 'roll', { p, d, dbl });
        if (q.jail > 0) {
          if (dbl) { q.jail = 0; ev(S, 'free_jail', { p, how: 'double' }); moveBy(S, p, d[0] + d[1]); }
          else { q.jail--; ev(S, 'stuck', { p, left: q.jail }); done(S); }
          return;
        }
        if (dbl && ++S.doubles >= 3) { ev(S, 'speeding', { p }); toIsland(S, p); return; }
        S.again = dbl;
        moveBy(S, p, d[0] + d[1]);
        return;
      }
      case 'travel': {
        if (a.type === 'skip') { q.travel = false; S.pending = { type: 'roll', p }; return; }
        if (a.type !== 'go' || !Number.isInteger(a.tile) || a.tile < 0 || a.tile >= N || a.tile === q.pos) return '갈 칸을 골라 줘';
        if (q.cash < TRAVEL_FEE) return '여행 경비가 모자라';
        q.travel = false; q.cash -= TRAVEL_FEE;
        ev(S, 'pay', { p, to: -1, n: TRAVEL_FEE, why: 'travel' });
        moveBy(S, p, (a.tile - q.pos + N) % N);
        return;
      }
      case 'build': {
        if (a.type === 'pass') { done(S); return; }
        if (a.type !== 'build' || !Array.isArray(a.items) || !a.items.length || a.items.length > 5) return '지을 걸 골라 줘';
        const items = Array.from(new Set(a.items));
        const o = P.options.filter((x) => !x.locked && items.includes(x.k));
        if (o.length !== items.length) return '지을 수 없는 건물이야';
        const fresh = S.props[P.tile].owner < 0;
        if (fresh && !items.includes('land')) return '땅부터 사야 해';
        const n = sum(o, (x) => x.cost);
        if (n > q.cash) return '돈이 모자라';
        q.cash -= n;
        S.props[P.tile].owner = p;
        o.forEach((x) => { if (x.k !== 'land') S.props[P.tile].b.push(x.k); });
        ev(S, 'build', { p, tile: P.tile, items: o.map((x) => x.k), n }, [P.tile]);
        if (fresh && claimed(S, p)) return;
        done(S);
        return;
      }
      case 'toll': {
        if (a.type !== 'toll') return '통행료를 내야 해';
        const o = S.props[P.tile].owner;
        let n = P.amount;
        if (a.use) {
          if (!P.cards.includes(a.use)) return '없는 카드야';
          q.cards.splice(q.cards.indexOf(a.use), 1);
          n = a.use === 'angel' ? 0 : won(n / 2);
          ev(S, 'use', { p, k: a.use });
        }
        if (n) pay(S, p, n, o, 'toll', P.tile); else offerTake(S, p, P.tile);
        return;
      }
      case 'debt': {
        if (a.type === 'giveup') { bankrupt(S, p, P.to, P.amount); return; }
        if (a.type !== 'sell' || !Array.isArray(a.tiles) || a.tiles.length > N) return '팔 땅을 골라 줘';
        const tiles = Array.from(new Set(a.tiles));
        if (!tiles.length || !tiles.every((t) => Number.isInteger(t) && S.props[t] && S.props[t].owner === p)) return '네 땅만 팔 수 있어';
        const n = sum(tiles, (t) => sellPrice(S, t));
        if (q.cash + n < P.amount) return '아직 돈이 모자라';
        q.cash += n; clear(S, tiles);
        ev(S, 'sell', { p, tiles, n }, tiles);
        pay(S, p, P.amount, P.to, P.why, P.tile);
        return;
      }
      case 'take': {
        if (a.type === 'pass') { done(S); return; }
        if (a.type !== 'take') return '인수할지 골라 줘';
        const t = P.tile, from = S.props[t].owner;
        q.cash -= P.cost; S.players[from].cash += P.cost;
        S.props[t].owner = p;
        if (S.fest && S.fest.tile === t) S.fest = null;
        ev(S, 'take', { p, from, tile: t, n: P.cost }, [t]);
        if (claimed(S, p)) return;
        offerBuild(S, p, t);
        return;
      }
      case 'pick': {
        if (a.type === 'pass') { done(S); return; }
        if (a.type !== 'pick' || !pickOk()) return '건물을 지을 도시를 골라 줘';
        offerBuild(S, p, a.tile);
        return;
      }
      case 'fest': {
        if (a.type === 'pass') { done(S); return; }
        if (a.type !== 'pick' || !pickOk()) return '축제를 열 땅을 골라 줘';
        const mult = S.fest && S.fest.tile === a.tile ? Math.min(5, S.fest.mult + 1) : 2;
        S.fest = { tile: a.tile, mult };
        ev(S, 'fest', { p, tile: a.tile, mult });
        done(S);
        return;
      }
      case 'target': {
        if (a.type !== 'pick' || !pickOk()) return '대상을 골라 줘';
        const x = S.props[a.tile];
        if (P.card === 'quake') {
          const k = ['hotel', 'bldg', 'villa'].find((i) => x.b.includes(i));
          x.b = x.b.filter((i) => i !== k);
          ev(S, 'quake', { p, tile: a.tile, k }, [a.tile]);
        } else { x.dark = 2; ev(S, 'dark', { p, tile: a.tile }, [a.tile]); }
        done(S);
        return;
      }
    }
    return '알 수 없는 상태야';
  }

  // ───────────────────────── 봇 ─────────────────────────
  // 어떤 칸에 서는 게 얼마나 이득인지 대충 점수로 매긴다
  function landScore(S, p, t) {
    const T = BOARD[t], q = S.players[p];
    if (T.kind === 'island') return -120;
    if (T.kind === 'travel') return 90;
    if (T.kind === 'chance') return 20;
    if (T.kind === 'tax') return -0.1 * sum(own(S, p), (i) => value(S, i));
    if (T.kind === 'start') return 60;
    if (T.kind === 'fest') return own(S, p).length ? 100 : 0;
    const o = S.props[t].owner;
    if (S.opts.monopoly && o !== p && threats(S, p).some((x) => x.tile === t)) {
      const need = o < 0 ? T.price : takeCost(S, t) + toll(S, t);
      if (q.cash >= need) return 1e5;
    }
    if (o < 0) return q.cash >= T.price ? 60 + T.price * 0.6 + (T.kind === 'city' && GROUP_TILES[T.g].some((i) => S.props[i].owner === p) ? 60 : 0) : 0;
    if (o === p) { const b = buildOptions(S, p, t).filter((x) => !x.locked && x.cost <= q.cash); return b.length ? sum(b, (x) => x.cost) * 0.7 : 0; }
    const n = toll(S, t);
    return n >= assets(S, p) ? -1e4 : -n;
  }
  function danger(S, p) { // 앞으로 맞을 수 있는 통행료의 기댓값 비슷한 것
    let mx = 0, s = 0, c = 0;
    for (let t = 0; t < N; t++) { const x = S.props[t]; if (x && x.owner >= 0 && x.owner !== p) { const n = toll(S, t); mx = Math.max(mx, n); s += n; c++; } }
    return c ? Math.min(mx, (s / N) * 5) : 0;
  }
  function botAct(S, p, rng) {
    const rand = rng || Math.random, P = S.pending, q = S.players[p], easy = S.opts.botLevel === 'easy';
    const keep = easy ? 50 : 60 + danger(S, p);
    const best = (tiles, f) => tiles.reduce((b, t) => (f(t) > f(b) ? t : b), tiles[0]);
    switch (P.type) {
      case 'roll': {
        if (q.jail > 0) {
          const free = sum(Object.keys(S.props), (t) => (S.props[t] && S.props[t].owner < 0 ? 1 : 0));
          if (free > 5 || easy) {
            if (q.cards.includes('escape')) return { type: 'jailCard' };
            if (q.cash > 700) return { type: 'jailPay' };
          }
        }
        if (easy) return { type: 'roll', zone: Math.floor(rand() * 3) };
        let bz = 1, bs = -Infinity;
        ZONES.forEach((z, i) => {
          let s = 0, w = 0;
          for (let n = z[0]; n <= z[1]; n++) { const k = 6 - Math.abs(7 - n); s += k * landScore(S, p, (q.pos + n) % N); w += k; }
          if (s / w > bs) { bs = s / w; bz = i; }
        });
        return { type: 'roll', zone: bz };
      }
      case 'travel': {
        if (q.cash < TRAVEL_FEE) return { type: 'skip' };
        const c = BOARD.map((_, i) => i).filter((i) => i !== q.pos);
        const score = (t) => (easy ? rand() * 100 : 0) + landScore(S, p, t) + (t < q.pos ? SALARY * 0.6 : 0) - (t === TRAVEL ? 200 : 0);
        const m = c.map((t) => [score(t), t]).sort((x, y) => y[0] - x[0])[0];
        return m[0] > 0 ? { type: 'go', tile: m[1] } : { type: 'skip' };
      }
      case 'build': {
        const o = P.options.filter((x) => !x.locked), items = [];
        let left = q.cash;
        const l = o.find((x) => x.k === 'land');
        if (l) {
          const winning = S.opts.monopoly && threats(S, p).some((x) => x.tile === P.tile);
          if (!winning && left - l.cost < keep * 0.35) return { type: 'pass' };
          items.push('land'); left -= l.cost;
        }
        ['landmark', 'hotel', 'bldg', 'villa'].forEach((k) => {
          const x = o.find((y) => y.k === k);
          if (x && left - x.cost >= keep * (k === 'landmark' ? 0.5 : 1) && !(easy && rand() < 0.35)) { items.push(k); left -= x.cost; }
        });
        return items.length ? { type: 'build', items } : { type: 'pass' };
      }
      case 'toll': {
        if (P.cards.includes('angel') && (P.amount > 150 || P.amount > q.cash * 0.25)) return { type: 'toll', use: 'angel' };
        if (P.cards.includes('half') && (P.amount > 80 || P.amount > q.cash * 0.15)) return { type: 'toll', use: 'half' };
        return { type: 'toll' };
      }
      case 'debt': {
        const need = P.amount - q.cash, mine = own(S, p).sort((x, y) => sellPrice(S, x) - sellPrice(S, y));
        const one = mine.find((t) => sellPrice(S, t) >= need);
        if (one !== undefined) return { type: 'sell', tiles: [one] };
        const tiles = []; let got = 0;
        for (const t of mine.reverse()) { if (got >= need) break; tiles.push(t); got += sellPrice(S, t); }
        return { type: 'sell', tiles };
      }
      case 'take': {
        const t = P.tile, o = S.props[t].owner, left = q.cash - P.cost, g = GROUP_TILES[BOARD[t].g];
        if (S.opts.monopoly && threats(S, p).some((x) => x.tile === t)) return { type: 'take' };
        if (easy) return rand() < 0.2 && left > 300 ? { type: 'take' } : { type: 'pass' };
        const completes = g.every((i) => i === t || S.props[i].owner === p);
        const blocks = S.opts.monopoly && threats(S, o).length > 0 && LINES[Math.floor(t / 8)].filter((i) => S.props[i].owner === o).length >= LINES[Math.floor(t / 8)].length - 1;
        if (blocks && left >= 0) return { type: 'take' };
        if (completes && left >= keep * 0.6) return { type: 'take' };
        if (left >= keep + 150 && rand() < 0.7) return { type: 'take' };
        return { type: 'pass' };
      }
      case 'pick': return { type: 'pick', tile: best(P.tiles, (t) => Math.max(0, ...buildOptions(S, p, t).filter((x) => !x.locked && x.cost <= q.cash - keep).map((x) => x.cost))) };
      case 'fest': return { type: 'pick', tile: best(P.tiles, (t) => toll(S, t)) };
      case 'target': {
        if (easy) return { type: 'pick', tile: P.tiles[Math.floor(rand() * P.tiles.length)] };
        return { type: 'pick', tile: best(P.tiles, (t) => toll(S, t)) };
      }
    }
    return { type: 'pass' };
  }

  // 화면에서 이벤트 하나를 보여주는 데 걸리는 시간(ms). 서버의 제한 시간 계산에도 쓴다.
  const TIME = { roll: 1500, turn: 650, salary: 500, fly: 1000, jail: 900, free_jail: 700, stuck: 900, speeding: 900, ticket: 900, card: 2000, keep: 500, use: 700, pay: 950, gain: 800, build: 950, take: 1200, sell: 800, broke: 1500, fest: 1200, quake: 1200, dark: 1000, light: 200, warn: 1500, over: 1500, free: 700, poor: 700, nothing: 700 };
  function duration(events) { return sum(events, (e) => (e.t === 'move' ? 250 + Math.abs(e.steps) * (Math.abs(e.steps) > 12 ? 90 : 190) : TIME[e.t] || 300)); }

  return { BOARD, GROUPS, GROUP_TILES, LINES, TOURS, CARDS, ITEM_NAME, ZONES, DEFAULTS, SALARY, JAIL_FEE, TRAVEL_FEE, N, ISLAND, FEST, TRAVEL, TIME,
    createGame, act, botAct, toll, value, assets, sellPrice, takeCost, buildOptions, threats, own, ownable, isLandmark, duration };
});
