// 화면 조작, 연출 순서, 온라인 접속
import { World, COLORS, clock, sleep } from './world.js';

const G = self.Engine, $ = (id) => document.getElementById(id);
const WHY = { bankrupt: '모두 파산시켰어', time: '라운드가 끝났고 재산이 제일 많아', tour: '관광지 독점! 관광지 4곳을 다 모았어', line: '라인 독점! 한 줄을 전부 가졌어', triple: '트리플 독점! 색깔 세트 3개를 완성했어' };
const THREAT = { tour: '관광지 독점', line: '라인 독점', triple: '트리플 독점' };
const EMO = ['👍', '😂', '😱', '😡', '😭', '👏'], EMO_NAME = ['좋아', '웃김', '헉', '화남', '슬픔', '박수'];
const won = (n) => { n = Math.round(n); if (n < 10000) return n.toLocaleString('ko-KR') + '만'; const r = n % 10000; return Math.floor(n / 10000) + '억' + (r ? ' ' + r.toLocaleString('ko-KR') + '만' : ''); };
// 받침에 맞춰 조사를 붙인다
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const tileName = (t) => G.BOARD[t].name;

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'c') e.style.setProperty('--c', v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  kids.flat(9).forEach((x) => x !== null && x !== undefined && x !== false && e.append(x));
  return e;
}
const btn = (label, cls, fn, dis) => h('button', { class: 'btn ' + cls, onclick: fn, disabled: dis }, label);
const store = { get(k) { try { return JSON.parse(localStorage.getItem('dw-' + k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('dw-' + k) : localStorage.setItem('dw-' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 환경 */ } } };
let toastT; const toast = (s) => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); };

// ───────────────────────── 소리 ─────────────────────────
let AC = null, muted = !!store.get('mute');
function tone(f, d = 0.12, type = 'triangle', v = 0.12, at = 0, to = f) {
  if (muted || !AC || AC.state !== 'running') return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
const seq = (fs, gap = 0.09, ...r) => fs.forEach((f, i) => tone(f, 0.18, r[0] || 'triangle', r[1] || 0.12, i * gap));
const SFX = { dice: () => [0, 0.42, 0.6, 0.78, 0.88].forEach((t) => tone(240 + Math.random() * 160, 0.05, 'square', 0.07, t)), step: () => tone(520, 0.05, 'sine', 0.09), build: () => seq([392, 523, 659]), land: () => seq([523, 659, 784, 1047], 0.1), pay: () => tone(330, 0.3, 'sawtooth', 0.06, 0, 160), gain: () => seq([880, 1175], 0.07, 'sine'), card: () => seq([600, 750, 900], 0.05, 'sine'), bad: () => tone(200, 0.5, 'sawtooth', 0.09, 0, 70), warn: () => seq([740, 740, 740], 0.14, 'square', 0.05), win: () => seq([523, 659, 784, 1047, 784, 1047], 0.13), turn: () => tone(700, 0.09, 'sine', 0.08), take: () => seq([660, 440, 880], 0.1, 'square', 0.06) };
addEventListener('pointerdown', () => { try { AC = AC || new (self.AudioContext || self.webkitAudioContext)(); AC.resume(); } catch { /* 소리 없이 진행 */ } net?.here?.(); }, true);

// ───────────────────────── 게임 상태 ─────────────────────────
let world, V = null;             // V: 지금 화면에 보이는 상태
let net = null;                  // 로컬 또는 온라인 연결
let queue = [], playing = false, run = 0;
let sel = null, deadline = 0, askKey = '';

const nameOf = (p) => V.players[p].name;
const log = (s) => { $('log').append(h('li', {}, s)); while ($('log').children.length > 5) $('log').firstChild.remove(); };
let bannerT; function banner(s, sub, hot, ms = 1500) { const b = $('banner'); b.replaceChildren(s, sub ? h('small', {}, sub) : ''); b.className = 'on' + (hot ? ' hot' : ''); clearTimeout(bannerT); bannerT = setTimeout(() => (b.className = hot ? 'hot' : ''), ms / clock.speed); log(s); }
function float(at, s, color, big) { const e = h('div', { class: 'float' + (big ? ' big' : '') }, s); e.style.left = at[0] + 'px'; e.style.top = at[1] + 'px'; e.style.color = color || ''; $('floats').append(e); setTimeout(() => e.remove(), 1300); }

function drawPlayers() {
  const on = V.over ? V.over.p : V.turn;
  $('players').replaceChildren(...V.players.map((q, i) => h('div', { class: 'pl' + (i === on ? ' on' : '') + (q.alive ? '' : ' dead'), c: COLORS[i] },
    h('div', { class: 'nm' }, h('b', {}, q.name), h('span', {}, q.alive ? '땅 ' + G.own(V, i).length : '파산')),
    h('div', { class: 'cash num' }, won(q.cash), h('small', {}, '총 ' + won(G.assets(V, i)))),
    (q.cards.length || q.jail || net.offline?.(i)) ? h('div', { class: 'tags' }, q.jail ? h('span', { class: 'tag' }, '무인도 ' + q.jail) : null, q.cards.map((k) => h('span', { class: 'tag k' }, { angel: '면제권', half: '반값권', escape: '탈출권' }[k])), net.offline?.(i) ? h('span', { class: 'tag w' }, '접속 끊김') : null) : null)));
  $('round').textContent = `${V.round} / ${V.opts.maxRounds} 라운드`;
}
function setInsets() {
  const p = innerHeight > innerWidth, low = innerHeight <= 480;
  world.inset = p ? { t: 175, b: 215, l: 4, r: 4 } : low ? { t: 14, b: 4, l: 90, r: 190 } : { t: 34, b: 14, l: 40, r: innerWidth > 1500 ? 60 : 190 };
}

function push(u) { queue.push(u); if (!playing) pump(); }
async function pump() {
  playing = true; const my = run;
  while (queue.length && my === run) {
    const u = queue.shift();
    deadline = u.left ? performance.now() + u.left : 0;
    closeDock();
    if (u.fresh || !V) {
      V = structuredClone(u.S); world.reset(); world.sync(V); $('log').replaceChildren(); world.look(-1); $('modal').hidden = true; modalKind = '';
    } else {
      const skip = queue.length > 2 || document.hidden;  // 너무 밀리면 연출은 건너뛴다
      if (!skip) for (const e of u.events) { await show(e); if (my !== run) return; }
      V = structuredClone(u.S); world.sync(V, true);
      V.players.forEach((q, i) => { if (world.pawns[i].userData.pos !== q.pos) { world.pawns[i].userData.pos = q.pos; world.settle(); } });
    }
    drawPlayers(); world.setActive(V.over ? -1 : V.turn);
  }
  playing = false;
  if (my === run) { ask(); net.idle?.(); }
}

// 이벤트 하나를 보여준다. 걸리는 시간은 engine.js 의 TIME 과 맞춘다.
async function show(e) {
  const p = e.p, me = p >= 0 ? COLORS[p] : '', T = G.TIME[e.t] || 300;
  const patch = () => { e.cash.forEach((c, i) => (V.players[i].cash = c)); if (e.props) for (const t in e.props) V.props[t] = structuredClone(e.props[t]); if (V.fest && (V.props[V.fest.tile].owner < 0)) V.fest = null; world.sync(V, true); drawPlayers(); };
  const above = () => (p >= 0 ? world.pawnScreen(p) : world.screen(-1));
  switch (e.t) {
    case 'turn': V.turn = p; V.round = e.round; V.players[p].alive && world.setActive(p); drawPlayers(); world.look(-1); SFX.turn(); banner(`${nameOf(p)} 차례`, '', false, 700); break;
    case 'roll': SFX.dice(); await world.roll(e.d); if (e.dbl) { banner('더블!', `${e.d[0]} + ${e.d[1]}`, true); } float(world.screen(-1), String(e.d[0] + e.d[1]), '#1d2b45', true); await sleep(420); return;
    case 'move': V.players[p].pos = (e.from + e.steps + G.N) % G.N; await world.move(p, e.from, e.steps, () => SFX.step()); await sleep(100); return;
    case 'salary': SFX.gain(); patch(); float(above(), '+' + won(e.n), '#1f9150'); log(`${josa(nameOf(p), '이', '가')} 월급 ${won(e.n)}을 받았어`); break;
    case 'fly': world.look(-1); V.players[p].pos = e.to; await world.fly(p, e.to); return;
    case 'jail': SFX.bad(); V.players[p].jail = 3; drawPlayers(); banner('무인도에 갇혔어', '더블이 나오면 나올 수 있어'); break;
    case 'free_jail': patch(); V.players[p].jail = 0; if (e.how === 'card') V.players[p].cards = V.players[p].cards.filter((k) => k !== 'escape'); drawPlayers(); SFX.gain(); banner('무인도 탈출!', { pay: won(G.JAIL_FEE) + '을 냈어', card: '탈출권을 썼어', double: '더블이 나왔어' }[e.how]); break;
    case 'stuck': V.players[p].jail = e.left; drawPlayers(); banner('탈출 실패', e.left ? `${e.left}번 더 쉬어야 해` : '다음 차례엔 나갈 수 있어'); break;
    case 'speeding': SFX.bad(); banner('더블 3번 연속!', '무인도로 끌려가', true); break;
    case 'ticket': banner('세계여행!', '다음 차례에 원하는 칸으로 날아가'); SFX.gain(); break;
    case 'card': { SFX.card(); const c = G.CARDS[e.k]; log(`${nameOf(p)}: ${c.name}`); openModal(h('div', { class: 'card draw' }, h('p', {}, nameOf(p) + '의 찬스카드'), h('h2', {}, c.name), h('p', {}, c.desc)), 'draw'); await sleep(T - 120); if (modalKind === 'draw') closeModal(); await sleep(120); return; }
    case 'keep': V.players[p].cards.push(e.k); drawPlayers(); break;
    case 'use': V.players[p].cards = V.players[p].cards.filter((k) => k !== e.k); drawPlayers(); SFX.gain(); banner(G.CARDS[e.k].name + ' 사용!'); break;
    case 'pay': {
      patch(); SFX.pay(); float(above(), '-' + won(e.n), '#d1282e');
      if (e.to >= 0) setTimeout(() => V && float(world.pawnScreen(e.to), '+' + won(e.n), '#1f9150'), 220);
      const N = nameOf(p); if (e.why === 'toll') banner(`통행료 ${won(e.n)}`, `${N} → ${nameOf(e.to)}`, e.n >= 500); else if (e.why === 'tax') banner(`세금 ${won(e.n)}`, N); else if (e.why === 'fee') banner(`${won(e.n)}을 냈어`, N); break;
    }
    case 'gain': patch(); SFX.gain(); float(above(), '+' + won(e.n), '#1f9150'); if (e.why) banner(e.why); break;
    case 'build': {
      world.look(e.tile, 1.5); patch(); const lm = e.items.includes('landmark'); lm ? SFX.land() : SFX.build();
      const names = e.items.filter((k) => k !== 'land').map((k) => G.ITEM_NAME[k]);
      if (lm) banner(`${tileName(e.tile)} 랜드마크 완성!`, '이제 아무도 인수할 수 없어', true); else if (e.items.includes('land')) banner(`${josa(tileName(e.tile), '을', '를')} 샀어`, names.length ? names.join(', ') + '도 지었어' : ''); else banner(`${tileName(e.tile)}에 ${josa(names.join(', '), '을', '를')} 지었어`); float(world.screen(e.tile), '-' + won(e.n), '#d1282e'); break;
    }
    case 'take': world.look(e.tile, 1.5); patch(); SFX.take(); banner(`${tileName(e.tile)} 인수!`, `${nameOf(p)}, ${nameOf(e.from)}에게 ${won(e.n)}`, true); break;
    case 'sell': patch(); world.look(-1); banner(`땅 ${e.tiles.length}개를 팔았어`, `${e.tiles.map(tileName).join(', ')} (+${won(e.n)})`); break;
    case 'broke': SFX.bad(); V.players[p].alive = false; V.players[p].cards = []; V.players[p].jail = 0; patch(); world.look(-1); banner(`${nameOf(p)} 파산!`, '가진 땅은 전부 주인 없는 땅이 돼', true); break;
    case 'fest': V.fest = { tile: e.tile, mult: e.mult }; world.look(e.tile, 1.5); patch(); SFX.land(); banner(`${tileName(e.tile)}에서 축제!`, `통행료 ${e.mult}배`); break;
    case 'quake': world.look(e.tile, 1.5); SFX.bad(); patch(); banner(`${tileName(e.tile)}에 지진!`, `${josa(G.ITEM_NAME[e.k], '이', '가')} 무너졌어`, true); break;
    case 'dark': world.look(e.tile, 1.5); SFX.bad(); patch(); banner(`${tileName(e.tile)} 정전`, '당분간 통행료가 0이야'); break;
    case 'light': patch(); break;
    case 'free': banner('통행료 없음', '정전이라 공짜로 묵었어'); break;
    case 'poor': banner('돈이 모자라', `${tileName(e.tile)}에 투자할 수 없어`); break;
    case 'nothing': banner('고를 상대 땅이 없어'); break;
    case 'warn': world.look(e.tile, 1.3); SFX.warn(); world.mark([e.tile], [e.tile]); banner(`${THREAT[e.kind]} 임박!`, `${josa(nameOf(p), '이', '가')} ${josa(tileName(e.tile), '을', '를')} 가지면 바로 이겨`, true, 1700); await sleep(T); world.mark([]); return;
    case 'over': world.look(-1); SFX.win(); world.mark(e.tiles, e.tiles); banner(`${nameOf(p)} 승리!`, WHY[e.kind], true, 2500); break;
  }
  await sleep(T);
}

// ───────────────────────── 행동판 ─────────────────────────
function closeDock() { $('dock').hidden = true; sel = null; askKey = ''; world.mark([]); stopGauge(); info = false; }
let info = false;
function dock(...kids) {
  const d = $('dock'); d.className = ''; d.hidden = false; info = false;
  const p = V.pending.p; d.style.setProperty('--c', COLORS[p]);
  d.replaceChildren(h('div', { class: 'who' }, `${nameOf(p)} · 현금 ${won(V.players[p].cash)}`), ...kids.flat().filter(Boolean));
  if (net.online) d.prepend(h('div', { class: 'timer' }, h('i', { id: 'timer' })));
}
function wait(s) { const d = $('dock'); d.className = 'wait'; d.hidden = false; d.replaceChildren(s); }
const go = (a) => { if (askKey === 'sent') return; askKey = 'sent'; $('dock').querySelectorAll('button').forEach((b) => (b.disabled = true)); net.act(V.pending.p, a); };

// 만약 이렇게 지으면 통행료가 얼마가 될까
function tollIf(p, t, items) { const S = structuredClone(V), q = S.props[t]; q.owner = p; items.forEach((k) => { if (k !== 'land' && !q.b.includes(k)) q.b.push(k); }); return G.toll(S, t); }

function ask() {
  if (!V) return;
  if (V.over) return result();
  const P = V.pending, p = P.p, q = V.players[p];
  world.mark([]);
  if (!net.mine(p)) { world.look(-1); return wait(V.players[p].bot ? `${josa(nameOf(p), '이', '가')} 생각하는 중` : `${nameOf(p)} 차례를 기다리는 중`); }
  if (AC && net.online) SFX.turn();
  const threats = V.opts.monopoly ? G.threats(V, p) : [];

  if (P.type === 'roll') {
    world.look(-1);
    const jail = q.jail > 0;
    return dock(h('h2', {}, jail ? '무인도에서 나가 보자' : P.again ? '더블! 한 번 더' : '주사위를 굴려'),
      jail ? h('p', {}, '더블이 나오면 바로 나가. 아니면 한 차례 쉬어.') : null, gauge(),
      jail ? h('div', { class: 'row' }, btn(`${won(G.JAIL_FEE)} 내고 나가기`, '', () => go({ type: 'jailPay' }), q.cash < G.JAIL_FEE), q.cards.includes('escape') ? btn('탈출권 쓰기', 'gold', () => go({ type: 'jailCard' })) : null) : null);
  }
  if (P.type === 'build') {
    world.look(P.tile, 1.35);
    const B = G.BOARD[P.tile], fresh = V.props[P.tile].owner < 0, on = new Set(); let left = q.cash;
    P.options.forEach((o) => { if (!o.locked && o.cost <= left) { on.add(o.k); left -= o.cost; } });
    const draw = () => {
      const cost = P.options.reduce((s, o) => s + (on.has(o.k) ? o.cost : 0), 0), items = [...on];
      dock(h('h2', {}, P.options[0].k === 'landmark' ? `${B.name}에 랜드마크를 세울까?` : fresh ? `${josa(B.name, '을', '를')} 살까?` : `${B.name}에 더 지을까?`),
        fresh && threats.some((x) => x.tile === P.tile) ? h('p', {}, h('b', {}, '이 땅을 사면 바로 이겨!')) : B.kind === 'tour' ? h('p', {}, '관광지는 많이 모을수록 통행료가 두 배씩 뛰고, 4곳을 다 모으면 이겨.') : null,
        h('div', { class: 'items' }, P.options.map((o) => h('button', { class: 'item', 'aria-pressed': String(on.has(o.k)), disabled: o.locked || (!on.has(o.k) && o.cost > q.cash - cost), onclick: () => { if (o.k === 'land') return; on.has(o.k) ? on.delete(o.k) : on.add(o.k); draw(); } }, h('i', {}, '✓'), h('span', {}, G.ITEM_NAME[o.k], o.locked ? h('small', {}, '한 바퀴 돈 뒤부터') : o.k === 'landmark' ? h('small', {}, '인수당하지 않음') : null), h('b', { class: 'num' }, won(o.cost))))),
        h('div', { class: 'kv' }, '통행료', h('b', { class: 'num' }, items.length ? won(tollIf(p, P.tile, items)) : '-')), h('div', { class: 'kv' }, '남는 돈', h('b', { class: 'num' }, won(q.cash - cost))),
        h('div', { class: 'row' }, btn('넘기기', '', () => go({ type: 'pass' })), btn(items.length ? `${won(cost)} 내기` : '골라 줘', 'go', () => go({ type: 'build', items }), !items.length)));
    };
    return draw();
  }
  if (P.type === 'take') {
    world.look(P.tile, 1.35); const win = threats.some((x) => x.tile === P.tile), o = V.props[P.tile].owner;
    return dock(h('h2', {}, `${josa(tileName(P.tile), '을', '를')} 인수할까?`), h('p', {}, win ? h('b', {}, '인수하면 바로 이겨!') : `${nameOf(o)}의 땅과 건물을 통째로 가져와.`),
      h('div', { class: 'kv' }, '내 통행료가 되면', h('b', {}, won(tollIf(p, P.tile, [])))), h('div', { class: 'kv' }, '남는 돈', h('b', {}, won(q.cash - P.cost))),
      h('div', { class: 'row' }, btn('넘기기', '', () => go({ type: 'pass' })), btn(`${won(P.cost)}에 인수`, 'go', () => go({ type: 'take' }))));
  }
  if (P.type === 'toll') {
    world.look(P.tile, 1.35); const o = V.props[P.tile].owner;
    return dock(h('h2', {}, `통행료 ${won(P.amount)}`), h('p', {}, `${nameOf(o)}의 ${tileName(P.tile)}에 도착했어. 카드를 쓸 수 있어.`),
      P.cards.includes('angel') ? btn('면제권 쓰고 안 내기', 'gold', () => go({ type: 'toll', use: 'angel' })) : null, P.cards.includes('half') ? btn(`반값권 쓰고 ${won(P.amount / 2)} 내기`, 'gold', () => go({ type: 'toll', use: 'half' })) : null, btn(`그냥 ${won(P.amount)} 내기`, '', () => go({ type: 'toll' })));
  }
  if (P.type === 'debt') {
    world.look(-1); const mine = G.own(V, p), on = new Set(), need = P.amount - q.cash;
    sel = { tiles: mine, tap: (t) => { on.has(t) ? on.delete(t) : on.add(t); draw(); } };
    const draw = () => {
      const got = [...on].reduce((s, t) => s + G.sellPrice(V, t), 0); world.mark(mine, [...on]);
      dock(h('h2', {}, `${won(need)}이 모자라`), h('p', {}, `${won(P.amount)}을 내야 해. 팔 땅을 골라 줘. 산 값의 절반을 돌려받아.`),
        h('div', { class: 'chips' }, mine.map((t) => h('button', { class: 'chip', 'aria-pressed': String(on.has(t)), onclick: () => sel.tap(t) }, `${tileName(t)} ${won(G.sellPrice(V, t))}`))),
        h('div', { class: 'kv' }, '파는 돈', h('b', {}, `${won(got)} / ${won(need)}`)),
        h('div', { class: 'row' }, btn('포기', '', () => openModal(h('div', { class: 'card' }, h('h2', {}, '정말 포기할까?'), h('p', {}, '파산하고 이번 판에서 빠지게 돼.'), h('div', { class: 'row' }, btn('돌아가기', '', closeModal), btn('파산하기', 'go', () => { closeModal(); go({ type: 'giveup' }); }))))), btn('팔고 내기', 'go', () => go({ type: 'sell', tiles: [...on] }), got < need)));
    };
    return draw();
  }
  // 칸 하나 고르기: 세계여행, 축제, 출발 도착, 지진·정전
  world.look(-1);
  const conf = {
    travel: ['어디로 날아갈까?', `경비 ${won(G.TRAVEL_FEE)}. 출발을 지나가면 월급도 받아.`, '날아가기', '그냥 굴리기', G.BOARD.map((_, i) => i).filter((i) => i !== q.pos)],
    fest: ['어디서 축제를 열까?', '통행료가 2배가 돼. 같은 곳에서 또 열면 배수가 더 올라가.', '축제 열기', '안 열기', P.tiles],
    pick: ['출발에 딱 도착!', '내 도시 하나를 골라 바로 건물을 지을 수 있어.', '여기에 짓기', '넘기기', P.tiles],
    target: [G.CARDS[P.card]?.name + ' 카드', G.CARDS[P.card]?.desc, '여기로 정하기', null, P.tiles],
  }[P.type];
  let cur = -1; const tiles = conf[4], broke = P.type === 'travel' && q.cash < G.TRAVEL_FEE;
  sel = { tiles, tap: (t) => { cur = t; draw(); } };
  const note = (t) => { const x = V.props[t]; if (!x) return tileName(t); const n = G.toll(V, t); return x.owner < 0 ? `${tileName(t)} · 빈 땅 ${won(G.BOARD[t].price)}` : `${tileName(t)} · ${x.owner === p ? '내 땅' : nameOf(x.owner)} · 통행료 ${won(n)}`; };
  const draw = () => {
    world.mark(tiles, cur < 0 ? [] : [cur]);
    dock(h('h2', {}, conf[0]), h('p', {}, cur < 0 ? conf[1] : note(cur)), P.type === 'travel' ? h('p', {}, '보드에서 가고 싶은 칸을 눌러.') : h('div', { class: 'chips' }, tiles.map((t) => h('button', { class: 'chip', 'aria-pressed': String(t === cur), onclick: () => sel.tap(t) }, tileName(t)))),
      h('div', { class: 'row' }, conf[3] ? btn(conf[3], '', () => go({ type: P.type === 'travel' ? 'skip' : 'pass' })) : null, btn(conf[2], 'go', () => go({ type: P.type === 'travel' ? 'go' : 'pick', tile: cur }), cur < 0 || broke)));
  };
  draw();
}

// 주사위 게이지: 누르고 있으면 움직이고, 떼면 그 힘으로 굴린다
let gaugeRun = 0;
function stopGauge() { gaugeRun = 0; }
function gauge() {
  const i = h('i'), b = h('button', { id: 'dice' }, h('b', {}, '꾹 눌렀다 떼기'), h('div', { class: 'z' }, h('span', {}, '약 2~5'), h('span', {}, '중 5~9'), h('span', {}, '강 9~12')), i);
  let v = 0, t0 = 0;
  const start = (e) => {
    if (gaugeRun || b.disabled) return; e.preventDefault(); if (e.pointerId !== undefined) b.setPointerCapture(e.pointerId);
    const id = (gaugeRun = Math.random()); t0 = performance.now(); b.classList.add('press');
    const f = () => { if (gaugeRun !== id || !b.isConnected) return; const k = ((performance.now() - t0) / 900) % 2; v = k > 1 ? 2 - k : k; i.style.left = v * 100 + '%'; requestAnimationFrame(f); }; f();
  };
  const end = (cancel) => { if (!gaugeRun) return; gaugeRun = 0; b.classList.remove('press'); if (!cancel) go({ type: 'roll', zone: Math.min(2, Math.floor(v * 3)) }); };
  b.addEventListener('pointerdown', start); b.addEventListener('pointerup', () => end()); b.addEventListener('pointercancel', () => end(true));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); }); b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(); } }); b.addEventListener('blur', () => end(true));
  return b;
}

// 칸 정보 보기
function tileInfo(t) {
  if (!V || playing) return;
  if (sel && t >= 0) { if (sel.tiles.includes(t)) sel.tap(t); return; }
  if (sel || askKey === 'sent') return;
  if (t < 0) { if (info) ask(); return; }
  const B = G.BOARD[t], x = V.props[t], d = $('dock'); stopGauge();
  const line = (a, b) => h('div', { class: 'kv' }, a, h('b', {}, b));
  const text = { start: `지나갈 때마다 ${won(G.SALARY)}을 받아. 딱 도착하면 내 도시 하나에 건물을 지을 수 있어.`, island: `더블이 나오거나 ${won(G.JAIL_FEE)}을 내야 나가. 최대 3번 쉬어.`, fest: '내 땅 하나의 통행료를 2배로 만들어. 같은 곳에 또 열면 최대 5배.', travel: `다음 차례에 ${won(G.TRAVEL_FEE)}으로 원하는 칸에 가.`, tax: '내 땅과 건물 값의 10%를 내.', chance: '카드를 한 장 뽑아.' }[B.kind];
  d.className = ''; d.hidden = false; d.style.setProperty('--c', x && x.owner >= 0 ? COLORS[x.owner] : '#6f6550');
  d.replaceChildren(h('div', { class: 'who' }, x ? (x.owner >= 0 ? nameOf(x.owner) + '의 땅' : '주인 없는 땅') : '특수 칸'), h('h2', {}, B.name + (B.g ? ` (${G.GROUPS[B.g].name})` : '')), ...(x ? [line('땅값', won(B.price)), x.owner >= 0 ? line('지금 통행료', won(G.toll(V, t))) : line('땅만 샀을 때 통행료', won(tollIf(0, t, []))), B.g ? line('건물', x.b.map((k) => G.ITEM_NAME[k]).join(', ') || '없음') : line('종류', '관광지'), x.owner >= 0 && B.g ? line('인수 비용', G.isLandmark(V, t) ? '인수 불가' : V.opts.takeover ? won(G.takeCost(V, t)) : '인수 끔') : null].filter(Boolean) : [h('p', {}, text)]), btn('닫기', '', () => ask()));
  info = true;
}

// ───────────────────────── 창 ─────────────────────────
let modalKind = '';
function openModal(node, kind = 'x') { modalKind = kind; $('modal').replaceChildren(node); $('modal').hidden = false; }
function closeModal() { modalKind = ''; $('modal').hidden = true; }
function rules() {
  openModal(h('div', { class: 'card' }, h('h2', {}, '하는 법'),
    h('h3', {}, '이기는 법'), h('ul', {}, h('li', {}, '나 말고 모두 파산'), h('li', {}, '트리플 독점: 같은 색 도시 세트 3개 완성'), h('li', {}, '라인 독점: 보드 한 변의 땅 전부'), h('li', {}, '관광지 독점: 관광지 4곳 전부'), h('li', {}, '라운드가 다 끝나면 재산이 제일 많은 사람')),
    h('h3', {}, '땅과 건물'), h('ul', {}, h('li', {}, '빈 땅에 서면 땅을 사고 건물도 같이 지을 수 있어. 호텔은 한 바퀴 돈 뒤부터.'), h('li', {}, '별장, 빌딩, 호텔이 다 있는 내 도시에 다시 서면 랜드마크를 세울 수 있어.'), h('li', {}, '같은 색 도시를 다 가지면 통행료가 2배야.'), h('li', {}, '남의 도시에 서면 통행료를 낸 뒤 1.5배 값에 인수할 수 있어. 랜드마크와 관광지는 인수가 안 돼.')),
    h('h3', {}, '주사위'), h('ul', {}, h('li', {}, '힘을 맞추면 그 범위가 나올 확률이 올라가. 꼭 나오는 건 아니야.'), h('li', {}, '더블이면 한 번 더. 3번 연속이면 무인도.')), btn('닫기', 'go', closeModal)));
}
function menu() {
  openModal(h('div', { class: 'card' }, h('h2', {}, '메뉴'), btn('계속하기', 'go', closeModal), btn('하는 법', '', rules), btn('카메라 따라가기: ' + (world.follow === false ? '끔' : '켬'), '', () => { world.follow = world.follow === false; store.set('nofollow', world.follow === false); menu(); }),
    btn(net.online ? '방에서 나가기' : '처음으로 (자동 저장됨)', '', () => { closeModal(); quit(); })));
}
function result() {
  const O = V.over; $('dock').hidden = true;
  openModal(h('div', { class: 'card' }, h('h1', {}, `${nameOf(O.p)} 승리!`), h('p', {}, WHY[O.kind]), O.rank.map((i, k) => h('div', { class: 'rank', c: COLORS[i] }, `${k + 1}등`, h('b', {}, nameOf(i)), h('span', { class: 'num' }, V.players[i].alive ? won(G.assets(V, i)) : '파산'))),
    net.online ? (net.isHost() ? btn('대기실로 돌아가기', 'go', () => net.send({ t: 'again' })) : h('p', {}, '방장이 대기실로 돌아가면 다시 할 수 있어.')) : btn('같은 멤버로 한 판 더', 'go', () => { closeModal(); startLocal(net.setup.players, net.setup.opts); }),
    h('div', { class: 'row' }, btn('보드 보기', '', () => { closeModal(); $('dock').hidden = false; const d = $('dock'); d.className = ''; d.replaceChildren(btn('결과 보기', 'go', result)); }), btn('처음으로', '', () => { closeModal(); quit(); }))), 'result');
}

// ───────────────────────── 한 기기 / 봇전 ─────────────────────────
class Local {
  constructor(players, opts, saved) { this.setup = { players, opts }; this.S = saved || G.createGame(players, opts); }
  begin() { push({ S: structuredClone(this.S), events: [], fresh: true }); }
  mine(p) { return !this.S.players[p].bot; }
  act(p, a) {
    const r = G.act(this.S, p, a);
    if (r.error) { toast(r.error); askKey = ''; return ask(); }
    store.set('save', this.S.over ? null : { setup: this.setup, S: this.S });
    push({ S: structuredClone(this.S), events: r.events });
  }
  idle() { clearTimeout(this.t); if (this.S.over || this.mine(this.S.pending.p)) return; this.t = setTimeout(() => { if (net === this) this.act(this.S.pending.p, G.botAct(this.S, this.S.pending.p)); }, 420 / clock.speed); }
  close() { clearTimeout(this.t); }
}
function enterGame() { $('screen').replaceChildren(); $('hud').hidden = false; $('emotes').hidden = !net.online; world.onTile = tileInfo; }
function stopGame() { run++; queue = []; playing = false; V = null; clock.speed = speed; }
function startLocal(players, opts, saved) { stopGame(); net?.close(); net = new Local(players, opts, saved); enterGame(); net.begin(); }
function quit() { stopGame(); if (net) { net.close(true); net = null; } $('hud').hidden = true; $('dock').hidden = true; world.mark([]); world.look(-1); world.setActive(-1); world.onTile = null; home(); }

// ───────────────────────── 온라인 ─────────────────────────
let canOnline = false;
class Online {
  constructor() { this.online = true; this.seat = -1; this.room = null; this.tries = 0; this.dead = false; this.out = []; this.connect(); this.ka = setInterval(() => this.send({ t: 'ping' }), 45000); }
  connect() {
    const u = new URL('ws', location.href.split('?')[0]); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = (this.ws = new WebSocket(u));
    ws.onopen = () => { const s = store.get('seat'); if (this.code && s && s.code === this.code) ws.send(JSON.stringify({ t: 'join', code: s.code, token: s.token, only: true })); if (this.tries) toast('다시 연결됐어'); this.tries = 0; this.out.splice(0).forEach((m) => ws.send(m)); };
    ws.onmessage = (e) => this.on(JSON.parse(e.data));
    ws.onclose = () => { if (this.dead || this.ws !== ws) return; if (++this.tries > 8) { toast('서버랑 연결이 끊겼어'); this.dead = true; return quit(); } toast('연결이 끊겨서 다시 잇는 중'); setTimeout(() => !this.dead && this.connect(), Math.min(6000, 700 * this.tries)); };
  }
  send(m) { const s = JSON.stringify(m); if (this.ws.readyState === 1) this.ws.send(s); else if (m.t === 'create' || m.t === 'join') this.out.push(s); }
  on(m) {
    if (this.dead) return;
    if (m.t === 'joined') { this.code = m.code; this.seat = m.seat; store.set('seat', { code: m.code, token: m.token }); }
    if (m.t === 'seat') this.seat = m.seat;
    if (m.t === 'lobby') { this.room = m; if (!m.playing) { if (V) { stopGame(); closeModal(); $('hud').hidden = true; world.reset(); world.setActive(-1); } lobby(); } else if (V) { drawPlayers(); if (V.over && modalKind === 'result') result(); } }
    if (m.t === 'update') { if (m.fresh) { stopGame(); enterGame(); } push(m); }
    if (m.t === 'nope') { toast(m.msg); push({ S: m.S, events: [], left: m.left }); }
    if (m.t === 'emote' && V) { float(world.pawnScreen(m.seat), EMO[m.e], '', true); }
    if (m.t === 'error') { toast(m.msg); if (m.gone) store.set('seat', null); if (!this.room) { this.close(); net = null; home(); } }
    if (m.t === 'kicked') { toast(m.msg); store.set('seat', null); quit(); }
  }
  mine(p) { return p === this.seat; }
  isHost() { return this.room && this.room.host === this.seat; }
  offline(i) { const s = this.room?.seats[i]; return !!s && !s.on; }
  here() { if (Date.now() - (this.hereAt || 0) > 3000 && V) { this.hereAt = Date.now(); this.send({ t: 'here' }); } }
  act(p, a) { if (this.ws.readyState !== 1) { toast('연결을 기다리는 중이야'); askKey = ''; return ask(); } this.send({ t: 'act', a }); }
  close(forGood) { this.dead = true; clearInterval(this.ka); if (forGood) { this.send({ t: 'leave' }); store.set('seat', null); } setTimeout(() => this.ws.close(), 100); }
}

// ───────────────────────── 화면들 ─────────────────────────
const saveName = (v) => store.set('name', v);
const myName = () => store.get('name') || '';
const seg = (v, list, fn, dis) => h('div', { class: 'seg' }, list.map(([k, s]) => h('button', { 'aria-pressed': String(k === v), disabled: dis, onclick: () => fn(k) }, s)));
function optRows(o, set, dis) {
  const R = (name, key, list) => h('div', { class: 'opt' }, name, seg(o[key], list, (v) => set({ ...o, [key]: v }), dis));
  return [R('시작 돈', 'startCash', [[1000, '1천만'], [2000, '2천만'], [3000, '3천만']]), R('라운드', 'maxRounds', [[15, '15'], [30, '30'], [60, '60']]), R('인수', 'takeover', [[true, '켬'], [false, '끔']]), R('독점 승리', 'monopoly', [[true, '켬'], [false, '끔']]), R('봇 실력', 'botLevel', [['easy', '쉬움'], ['normal', '보통']])];
}
function home() {
  const s = store.get('save'), seat = canOnline && store.get('seat');
  $('screen').replaceChildren(h('div', { class: 'card' }, h('h1', {}, '주사위 세계일주'), h('p', {}, '도시를 사고, 랜드마크를 세우고, 독점으로 끝내는 2~4인 보드게임'),
    seat ? btn(`하던 방으로 돌아가기 (${seat.code})`, 'gold', () => { net = new Online(); net.code = seat.code; }) : null,
    s ? btn('하던 판 이어하기', 'gold', () => startLocal(s.setup.players, s.setup.opts, s.S)) : null,
    btn('한 기기로 하기 (봇 가능)', 'go', setup), btn('온라인으로 하기', '', () => (canOnline ? online() : toast('온라인은 서버에 올린 주소로 열어야 돼'))), btn('하는 법', '', rules)));
}
let cfg = store.get('cfg') || { seats: [{ kind: 'me', name: '' }, { kind: 'bot', name: '봇 하루' }, { kind: 'bot', name: '봇 모카' }, { kind: 'none', name: '' }], opts: { ...G.DEFAULTS } };
function setup() {
  const n = cfg.seats.filter((x) => x.kind !== 'none').length;
  $('screen').replaceChildren(h('div', { class: 'card' }, h('h2', {}, '누가 할까?'),
    cfg.seats.map((x, i) => h('div', { class: 'seat', c: COLORS[i] }, x.kind === 'me' ? h('input', { class: 'inp', maxlength: 8, placeholder: `플레이어 ${i + 1}`, 'aria-label': `${i + 1}번 이름`, value: x.name, oninput: (e) => { x.name = e.target.value; } }) : h('b', {}, x.kind === 'bot' ? ['봇 하루', '봇 모카', '봇 두부', '봇 콩이'][i] : '비어 있음'), seg(x.kind, [['me', '사람'], ['bot', '봇'], ['none', '없음']], (k) => { x.kind = k; if (k !== 'me') x.name = ''; setup(); }))),
    optRows(cfg.opts, (o) => { cfg.opts = o; setup(); }),
    h('div', { class: 'row' }, btn('뒤로', '', home), btn(n < 2 ? '2명부터 돼' : '시작', 'go', () => { store.set('cfg', cfg); startLocal(cfg.seats.map((x, i) => ({ ...x, i })).filter((x) => x.kind !== 'none').map((x) => ({ name: x.kind === 'bot' ? ['봇 하루', '봇 모카', '봇 두부', '봇 콩이'][x.i] : x.name.trim() || `플레이어 ${x.i + 1}`, bot: x.kind === 'bot' })), cfg.opts); }, n < 2))));
}
function online(code = '') {
  const name = h('input', { class: 'inp', maxlength: 8, placeholder: '이름 (8자까지)', value: myName(), oninput: (e) => saveName(e.target.value) });
  const c = h('input', { class: 'inp', maxlength: 4, placeholder: '예: K7QP', value: code, autocapitalize: 'characters', autocomplete: 'off', oninput: (e) => (e.target.value = e.target.value.toUpperCase()) });
  const join = () => { if (c.value.trim().length !== 4) return toast('방 코드 4글자를 적어 줘'); net = new Online(); net.send({ t: 'join', code: c.value.trim(), name: name.value }); };
  $('screen').replaceChildren(h('div', { class: 'card' }, h('h2', {}, '온라인으로 하기'), h('label', { class: 'field' }, '내 이름', name),
    code ? null : btn('새 방 만들기', 'go', () => { net = new Online(); net.send({ t: 'create', name: name.value, opts: cfg.opts }); }),
    h('label', { class: 'field' }, '방 코드', c), btn('이 방에 들어가기', code ? 'go' : '', join), btn('뒤로', '', home)));
}
function lobby() {
  const R = net.room, me = net.isHost(), link = location.origin + location.pathname + '?room=' + R.code;
  $('screen').replaceChildren(h('div', { class: 'card' }, h('h2', {}, '대기실'), h('div', { class: 'code' }, R.code),
    btn('초대 링크 복사', '', async () => { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: '주사위 세계일주', url: link }); else { await navigator.clipboard.writeText(link); toast('복사했어. 친구한테 보내 줘'); } } catch (e) { if (e.name !== 'AbortError') toast('복사가 안 돼. 코드 ' + R.code + '를 알려 줘'); } }),
    [0, 1, 2, 3].map((i) => { const x = R.seats[i]; return h('div', { class: 'seat', c: x ? COLORS[i] : '#d8ccb0' }, h('b', {}, x ? x.name + (i === net.seat ? ' (나)' : '') : '비어 있음'), x && i === R.host ? h('span', { class: 'tag' }, '방장') : null, x && !x.on ? h('span', { class: 'tag w' }, '끊김') : null, me && x && i !== R.host ? h('button', { class: 'small', onclick: () => net.send({ t: 'kick', seat: i }) }, x.bot ? '빼기' : '내보내기') : null, me && !x && i === R.seats.length ? h('button', { class: 'small', onclick: () => net.send({ t: 'bot' }) }, '봇 넣기') : null); }),
    optRows(R.opts, (o) => { cfg.opts = o; store.set('cfg', cfg); net.send({ t: 'opts', opts: o }); }, !me),
    h('div', { class: 'row' }, btn('나가기', '', quit), me ? btn(R.seats.length < 2 ? '한 명 더 필요해' : '시작', 'go', () => net.send({ t: 'start' }), R.seats.length < 2) : h('p', {}, '방장이 시작하면 바로 들어가'))));
}

// ───────────────────────── 시작 ─────────────────────────
let speed = 1;
const speedLabel = () => ($('b-speed').textContent = speed + '배속');
function boot() {
  try { world = new World($('gl')); } catch (e) { console.error(e); $('screen').replaceChildren(h('div', { class: 'card' }, h('h2', {}, '3D 화면을 켤 수 없어'), h('p', {}, '이 브라우저가 WebGL을 막고 있어. 크롬이나 삼성 인터넷 최신 버전으로 열어 줘.'))); return; }
  self.__world = world; world.follow = store.get('nofollow') ? false : true;
  setInsets(); addEventListener('resize', setInsets);
  $('b-view').onclick = () => world.look(-1);
  $('b-menu').onclick = menu;
  $('b-speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; clock.speed = speed; speedLabel(); };
  $('b-sound').onclick = () => { muted = !muted; store.set('mute', muted); $('b-sound').textContent = muted ? '소리 끔' : '소리 켬'; }; $('b-sound').textContent = muted ? '소리 끔' : '소리 켬';
  $('emotes').append(...EMO.map((e, i) => h('button', { 'aria-label': EMO_NAME[i], onclick: () => net?.send?.({ t: 'emote', e: i }) }, e)));
  world.after = () => { const t = $('timer'); if (t) t.style.transform = `scaleX(${Math.max(0, Math.min(1, (deadline - performance.now()) / 30000))})`; };
  world.sync(G.createGame([{ name: '' }, { name: '' }, { name: '' }, { name: '' }]));
  home();
  if (location.protocol.startsWith('http') && !self.STANDALONE) fetch('health').then((r) => r.json()).then((r) => {
    canOnline = !!r.ok; const code = (new URLSearchParams(location.search).get('room') || '').toUpperCase(); if (code) history.replaceState(null, '', location.pathname);
    if (net) return; const s = store.get('seat');
    if (canOnline && code && !(s && s.code === code)) online(code); else home();
  }).catch(() => {});
}
boot();
