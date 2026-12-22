// 날려버려! 온라인 — 서버와 화면이 함께 쓰는 게임 규칙
export const TICK = 30, DT = 1 / TICK;
export const B = { JUMP: 1, LIGHT: 2, HEAVY: 4, DASH: 8, SKILL: 16, ULT: 32 };
export const S = { FREE: 0, LIGHT: 1, CHARGE: 2, HEAVY: 3, SKILL: 4, ULT: 5, STUN: 6, DASH: 7, HELD: 8, DEAD: 9, OUT: 10, THROW: 11 };
export const T = { SLAM: 1, BOOM: 2, ULTSLAM: 3, FIST: 4 };
const rad = d => d * Math.PI / 180;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const MATCH_T = 180 * TICK, COUNT_T = 3 * TICK, CHARGE_MAX = 26, STOCKS = 3;

// len:전체길이 a0~a1:판정구간 next:다음타 가능 시점 st:최소경직
export const CHARS = [
  { key: 'scythe', name: '하현', weapon: '낫', speed: 7.5, w: 1.04, jump: 10.6, skillCd: 6.5 * TICK,
    light: [
      { len: 14, a0: 4, a1: 7, next: 9, reach: 2.9, arc: rad(150), dmg: 5.4, kb: 3.4, gr: 1.5, up: .2, st: 12, lunge: 6 },
      { len: 14, a0: 4, a1: 7, next: 9, reach: 2.9, arc: rad(150), dmg: 5.4, kb: 3.4, gr: 1.5, up: .2, st: 13, lunge: 6 },
      { len: 21, a0: 6, a1: 10, next: 21, reach: 3.2, arc: rad(220), dmg: 9, kb: 8, gr: 10.5, up: .55, st: 14, lunge: 7 }],
    heavy: { len: 20, a0: 4, a1: 8, reach: 3.3, arc: rad(240), dmg: 11, kb: 8.5, gr: 12.5, up: .5, st: 14, lunge: 8 } },
  { key: 'hammer', name: '대장', weapon: '망치', speed: 7.0, w: 1.3, jump: 10.2, skillCd: 7 * TICK,
    light: [
      { len: 17, a0: 5, a1: 8, next: 11, reach: 2.95, arc: rad(150), dmg: 8, kb: 4.4, gr: 2.5, up: .25, st: 17, lunge: 6 },
      { len: 17, a0: 5, a1: 8, next: 11, reach: 2.95, arc: rad(150), dmg: 8, kb: 4.4, gr: 2.5, up: .25, st: 19, lunge: 6 },
      { len: 25, a0: 8, a1: 11, next: 25, reach: 3.2, arc: rad(150), dmg: 14, kb: 9.5, gr: 13, up: .7, st: 16, lunge: 7 }],
    heavy: { len: 24, a0: 5, a1: 9, reach: 3.4, arc: rad(200), dmg: 15, kb: 10, gr: 14.5, up: .5, st: 16, lunge: 8 } },
  { key: 'blades', name: '쌍비', weapon: '쌍검', speed: 8.4, w: .78, jump: 11.2, skillCd: 4.5 * TICK,
    light: [
      { len: 10, a0: 3, a1: 5, next: 6, reach: 2.3, arc: rad(130), dmg: 3.3, kb: 2.8, gr: 1, up: .15, st: 10, lunge: 7 },
      { len: 10, a0: 3, a1: 5, next: 6, reach: 2.3, arc: rad(130), dmg: 3.3, kb: 2.8, gr: 1, up: .15, st: 12, lunge: 7 },
      { len: 17, a0: 4, a1: 8, next: 17, reach: 2.7, arc: rad(200), dmg: 6.5, kb: 7, gr: 8.5, up: .6, st: 13, lunge: 9 }],
    heavy: { len: 17, a0: 3, a1: 7, reach: 3.0, arc: rad(150), dmg: 8.5, kb: 7.5, gr: 10, up: .45, st: 13, lunge: 13 } },
  { key: 'gauntlet', name: '철권', weapon: '건틀릿', speed: 7.9, w: 1.24, jump: 10.6, skillCd: 5 * TICK,
    light: [
      { len: 12, a0: 3, a1: 6, next: 8, reach: 2.55, arc: rad(130), dmg: 7, kb: 3.2, gr: 1.5, up: .15, st: 12, lunge: 8 },
      { len: 12, a0: 3, a1: 6, next: 8, reach: 2.55, arc: rad(130), dmg: 7, kb: 3.2, gr: 1.5, up: .15, st: 13, lunge: 8 },
      { len: 20, a0: 5, a1: 9, next: 20, reach: 2.8, arc: rad(150), dmg: 13, kb: 9, gr: 13, up: .65, st: 15, lunge: 8 }],
    heavy: { len: 21, a0: 4, a1: 8, reach: 3.1, arc: rad(130), dmg: 15, kb: 9.5, gr: 14, up: .4, st: 15, lunge: 15 } },
];
export const MAPS = [{ key: 'sky', name: '무너지는 하늘섬' }, { key: 'lava', name: '끓는 화산' }, { key: 'neon', name: '심야 옥상선' }];
export const HEX_S = 2.05;

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ───────── 맵: 모든 기믹은 시간(tick)의 함수라 동기화가 필요 없다
export class World {
  constructor(map, seed) {
    this.map = map; this.seed = seed; this.floors = []; this.killY = -12;
    const r = rng(seed), F = this.floors;
    const circ = (x, z, rr, y, thick = 0) => F.push({ k: 0, x, z, r: rr, y, thick, fall: 1e9 });
    const box = (x, z, hx, hz, y, thick = 0) => F.push({ k: 1, x, z, hx, hz, y, thick, fall: 1e9 });
    if (map === 0) {
      const rings = [[], [], [], [], []];
      for (let q = -4; q <= 4; q++) for (let s = Math.max(-4, -q - 4); s <= Math.min(4, -q + 4); s++) {
        const ring = Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s));
        const f = { k: 2, x: HEX_S * Math.sqrt(3) * (q + s / 2), z: HEX_S * 1.5 * s, y: 0, thick: 2.2, fall: 1e9, ring };
        rings[ring].push(f); F.push(f);
      }
      const spans = [null, null, [122, 168], [70, 118], [16, 66]];
      for (let i = 2; i <= 4; i++) {
        const a = rings[i].slice(); for (let j = a.length - 1; j > 0; j--) { const k = r() * (j + 1) | 0;[a[j], a[k]] = [a[k], a[j]]; }
        a.forEach((f, j) => { const [s, e] = spans[i]; f.fall = Math.round((s + (e - s) * j / (a.length - 1)) * TICK) + COUNT_T; });
      }
      circ(0, -5.6, 2.1, 2.7); circ(-6, 4, 1.9, 2.7); circ(6, 4, 1.9, 2.7);
    } else if (map === 1) {
      this.killY = -2.3;
      circ(0, 0, 13.6, 0, 8); circ(0, 0, 4.4, 1.9, 1.9);
      for (let i = 0; i < 4; i++) { const a = rad(45 + i * 90); circ(Math.cos(a) * 9.2, Math.sin(a) * 9.2, 2.1, 1.3, 1.3); }
      circ(-9.3, 0, 1.7, 3.6); circ(9.3, 0, 1.7, 3.6);
    } else {
      box(0, -6.8, 13.5, 4.4, 0, 10); box(0, 6.8, 13.5, 4.4, 0, 10); box(0, 0, 13.5, 2.4, -.22, 1.2);
      box(-7.5, -7.4, 1.7, 1.3, 1.5, 1.5); box(8, 7.6, 1.7, 1.3, 1.5, 1.5);
      box(6.8, -7, 2.8, 1.7, 2.7); box(-6.8, 7, 2.8, 1.7, 2.7);
      this.trains = []; let t = 14 * TICK + COUNT_T, d = r() < .5 ? 1 : -1;
      while (t < 240 * TICK) { this.trains.push({ t, d }); t += (t > 95 * TICK ? 9 : 14) * TICK + (r() * 40 | 0); d = r() < .5 ? 1 : -1; }
    }
  }
  inside(f, x, z, m) {
    const dx = x - f.x, dz = z - f.z;
    if (f.k === 0) { const R = f.r + m; return dx * dx + dz * dz < R * R; }
    if (f.k === 1) return Math.abs(dx) < f.hx + m && Math.abs(dz) < f.hz + m;
    const a = HEX_S * .8660254 + m, c = dx * .5, s = dz * .8660254;
    return Math.abs(dx) < a && Math.abs(c + s) < a && Math.abs(c - s) < a;
  }
  ground(x, z, y, tick) {
    let g = -1e3;
    for (const f of this.floors) if (f.y <= y && f.y > g && tick < f.fall && this.inside(f, x, z, .22)) g = f.y;
    return g;
  }
  push(p, tick, step) {
    for (const f of this.floors) {
      if (!f.thick || tick >= f.fall || p.y >= f.y - step || p.y + 1.6 < f.y - f.thick) continue;
      const m = .42; if (!this.inside(f, p.x, p.z, m)) continue;
      const dx = p.x - f.x, dz = p.z - f.z;
      if (f.k === 1) {
        const ox = f.hx + m - Math.abs(dx), oz = f.hz + m - Math.abs(dz);
        if (ox < oz) { const s = dx < 0 ? -1 : 1; p.x += s * ox; if (p.vx * s < 0) p.vx = 0; } else { const s = dz < 0 ? -1 : 1; p.z += s * oz; if (p.vz * s < 0) p.vz = 0; }
      } else {
        const R = (f.k === 0 ? f.r : HEX_S * .9) + m, d = Math.hypot(dx, dz) || .001; if (d >= R) continue;
        const nx = dx / d, nz = dz / d; p.x = f.x + nx * R; p.z = f.z + nz * R;
        const vn = p.vx * nx + p.vz * nz; if (vn < 0) { p.vx -= nx * vn; p.vz -= nz * vn; }
      }
    }
  }
  lava(tick) {
    if (this.map !== 1) return -99;
    const t = (tick - COUNT_T) / TICK, base = -2.6; if (t < 18) return base;
    const c = (t - 18) % 25, top = t > 105 ? 1.55 : .5;
    if (c < 3) return base + (c / 3) * 2.3; if (c < 4) return -.3 + (c - 3) * (top + .3); if (c < 9.5) return top; if (c < 11.5) return top + (base - top) * (c - 9.5) / 2; return base;
  }
  lavaWarn(tick) { if (this.map !== 1) return 0; const t = (tick - COUNT_T) / TICK; if (t < 18) return 0; const c = (t - 18) % 25; return c < 4 ? 1 : c < 10 ? 2 : 0; }
  train(tick) { // {x:머리, d, warn}
    if (this.map !== 2) return null;
    for (const q of this.trains) { const e = tick - q.t; if (e < -60) return null; if (e < 0) return { warn: 1, d: q.d, x: -q.d * 95, e }; const x = -95 + e * DT * 46; if (x < 130) return { warn: 0, d: q.d, x: x * q.d, e }; }
    return null;
  }
  trainHit(x, y, z, tick) { const t = this.train(tick); if (!t || t.warn || Math.abs(z) > 2.05 || y > 3.3) return 0; const rel = (t.x - x) * t.d; return rel > -1.2 && rel < 34 ? t.d : 0; }
  spawn(i, n) {
    if (this.map === 2) { const row = i % 2 ? 1 : -1, k = i >> 1; return [-9 + k * 6 + (row > 0 ? 0 : .01), row * 4.4]; }
    const a = i / n * Math.PI * 2 + .4, R = this.map === 1 ? 7.4 : 8; return [Math.sin(a) * R, Math.cos(a) * R];
  }
}

// ───────── 캐릭터 상태
export const SELF = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'st', 'stT', 'combo', 'comboT', 'charge', 'cdD', 'cdS', 'jl', 'ad', 'gr', 'inv', 'lag', 'stun', 'ultT', 'powT', 'buf', 'bufT', 'pb', 'gauge', 'dx', 'dz'];
export function newFighter(id, c) {
  return { id, c, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, st: 0, stT: 0, combo: 0, comboT: 0, charge: 0, cdD: 0, cdS: 0, jl: 2, ad: 1, gr: 1, inv: 0, lag: 0, stun: 0, ultT: 0, powT: 0, buf: 0, bufT: 0, pb: 0, gauge: 0, dx: 0, dz: 1,
    pct: 0, stocks: STOCKS, mask: 0, by: -1, byT: 0, burn: 0, held: -1, trig: 0, ko: 0, falls: 0, dealt: 0, outAt: 0, hist: [] };
}
export function curMove(p) { const C = CHARS[p.c]; return p.st === S.LIGHT ? C.light[p.combo] : p.st === S.HEAVY ? C.heavy : null; }
const setSt = (p, st) => { p.st = st; p.stT = 0; p.mask = 0; };

export function stepFighter(p, inp, W, tick) {
  p.trig = 0;
  const press = inp.b & ~p.pb; p.pb = inp.b;
  if (p.st === S.DEAD || p.st === S.OUT) return;
  const act = press & (B.JUMP | B.LIGHT | B.DASH | B.SKILL | B.ULT);
  if (act) { p.buf = act; p.bufT = 6; } else if (p.bufT > 0 && --p.bufT === 0) p.buf = 0;
  if (p.lag > 0) { p.lag--; return; }
  if (p.cdD > 0) p.cdD--; if (p.cdS > 0) p.cdS--; if (p.inv > 0) p.inv--; if (p.ultT > 0) p.ultT--; if (p.powT > 0) p.powT--;
  if (p.comboT > 0 && p.st !== S.LIGHT) p.comboT--;
  if (p.st === S.HELD) { p.stT++; return; }
  const C = CHARS[p.c]; p.stT++;
  let mx = inp.mx, mz = inp.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const aim = inp.aim; let ctl = 1, grav = 27;
  const take = b => { if (p.buf & b) { p.buf &= ~b; return true; } return false; };
  const begin = (st, lunge) => { setSt(p, st); p.yaw = aim; if (lunge) { p.vx = Math.sin(aim) * lunge; p.vz = Math.cos(aim) * lunge; } };

  if (p.st === S.LIGHT) {
    const m = C.light[p.combo]; ctl = .18;
    if (p.stT >= m.next && p.combo < 2 && take(B.LIGHT)) { p.combo++; begin(S.LIGHT, C.light[p.combo].lunge); }
    else if (p.stT >= m.len) { p.comboT = p.combo < 2 ? 8 : 0; setSt(p, S.FREE); }
  } else if (p.st === S.CHARGE) {
    ctl = .4; p.yaw += angDiff(aim, p.yaw) * .5; p.charge = Math.min(CHARGE_MAX, p.charge + 1);
    if (!(inp.b & B.HEAVY) && p.stT >= 3 || p.stT > 60) begin(S.HEAVY, C.heavy.lunge * (.7 + .5 * p.charge / CHARGE_MAX));
  } else if (p.st === S.HEAVY) {
    ctl = .08; if (p.stT >= C.heavy.len) { p.charge = 0; setSt(p, S.FREE); }
  } else if (p.st === S.DASH) {
    ctl = 0; grav = 0; p.vx = p.dx * 19; p.vz = p.dz * 19; p.vy = 0;
    if (p.stT >= 6) { p.vx = p.dx * 9; p.vz = p.dz * 9; setSt(p, S.FREE); }
  } else if (p.st === S.STUN) {
    ctl = -1; grav = 23; if (p.stT >= p.stun) setSt(p, S.FREE);
  } else if (p.st === S.SKILL) {
    ctl = 0;
    if (p.c === 0) { ctl = .3; if (p.stT === 5) p.trig = T.BOOM; if (p.stT >= 14) setSt(p, S.FREE); }
    else if (p.c === 1) {
      if (p.stT < 40) { p.vx = Math.sin(p.yaw) * 9; p.vz = Math.cos(p.yaw) * 9; grav = p.stT < 9 ? 24 : 60; if (p.stT >= 9 && !p.gr && W.ground(p.x, p.z, p.y + .3, tick) < -50) { p.vx *= .5; p.vz *= .5; p.vy = Math.max(p.vy, 0); setSt(p, S.FREE); p.jl = Math.max(p.jl, 1); } }
      if (p.stT < 40 && p.stT > 6 && p.gr) { p.trig = T.SLAM; p.stT = 40; p.vx = p.vz = 0; }
      else if (p.stT === 39) setSt(p, S.FREE); else if (p.stT >= 54) setSt(p, S.FREE);
    } else if (p.c === 2) {
      grav = 0; p.vy = 0; if (p.stT < 9) { p.vx = Math.sin(p.yaw) * 25; p.vz = Math.cos(p.yaw) * 25; } else { p.vx *= .5; p.vz *= .5; grav = 20; }
      if (p.stT >= 14) setSt(p, S.FREE);
    } else {
      if (p.stT < 8) { p.vx = Math.sin(p.yaw) * 14; p.vz = Math.cos(p.yaw) * 14; } else { p.vx *= .7; p.vz *= .7; }
      if (p.stT >= 18) setSt(p, S.FREE);
    }
  } else if (p.st === S.ULT) {
    ctl = 0; p.inv = Math.max(p.inv, 2);
    if (p.c === 0) { p.vx *= .8; p.vz *= .8; if (p.stT >= 16) { p.ultT = 10 * TICK; setSt(p, S.FREE); } }
    else if (p.c === 1) { grav = p.stT < 22 ? 0 : 27; p.vy = p.stT < 14 ? 5 : p.stT < 22 ? 0 : p.stT < 26 ? -45 : p.vy; p.vx = p.vz = 0; if (p.stT === 26) p.trig = T.ULTSLAM; if (p.stT >= 42) setSt(p, S.FREE); }
    else if (p.c === 2) { grav = 0; p.vx = p.vy = p.vz = 0; if (p.stT >= 60) setSt(p, S.FREE); }
    else { p.vx *= .8; p.vz *= .8; if (p.stT === 13) { p.trig = T.FIST; p.vx = -Math.sin(p.yaw) * 5; p.vz = -Math.cos(p.yaw) * 5; } if (p.stT >= 26) setSt(p, S.FREE); }
  } else if (p.st === S.THROW) { ctl = 0; p.vx *= .6; p.vz *= .6; if (p.stT >= 20) setSt(p, S.FREE); }

  if (p.st === S.FREE || (p.st === S.CHARGE)) {
    if (ml > .15 && p.st === S.FREE) p.yaw += clamp(angDiff(Math.atan2(mx, mz), p.yaw), -.62, .62);
    if (take(B.DASH)) { if (p.cdD === 0 && (p.gr || p.ad)) { if (!p.gr) p.ad = 0; if (ml > .15) { p.dx = mx / Math.min(1, ml); p.dz = mz / Math.min(1, ml); const l = Math.hypot(p.dx, p.dz); p.dx /= l; p.dz /= l; } else { p.dx = Math.sin(p.yaw); p.dz = Math.cos(p.yaw); } p.yaw = Math.atan2(p.dx, p.dz); setSt(p, S.DASH); p.charge = 0; p.cdD = 26; p.inv = Math.max(p.inv, 6); p.vx = p.dx * 19; p.vz = p.dz * 19; p.vy = 0; grav = 0; ctl = 0; } }
    else if (take(B.JUMP)) { if (p.jl > 0) { p.jl--; p.vy = C.jump * (p.gr ? 1 : .95); p.gr = 0; } }
  }
  if (p.st === S.FREE) {
    if (p.gauge >= 100 && take(B.ULT)) { p.gauge = 0; begin(S.ULT, 0); }
    else if (p.cdS === 0 && take(B.SKILL)) { p.cdS = C.skillCd; begin(S.SKILL, 0); if (p.c === 1) { p.vy = 10.5; p.gr = 0; } }
    else if (take(B.LIGHT)) { p.combo = p.comboT > 0 && p.combo < 2 ? p.combo + 1 : 0; begin(S.LIGHT, C.light[p.combo].lunge); }
    else if (inp.b & B.HEAVY) { p.charge = 0; begin(S.CHARGE, 0); }
  }
  // 이동
  if (ctl >= 0 && !(p.st === S.DASH || p.st === S.SKILL && p.c !== 0)) {
    const sp = C.speed * (p.ultT > 0 ? 1.18 : 1) * ctl, wx = mx * sp, wz = mz * sp;
    const over = Math.hypot(p.vx, p.vz) > C.speed * 1.25;
    const k = p.gr ? (over ? 7 : 15) : (over ? 1.8 : 6.5), a = Math.min(1, k * DT * (ctl < .5 ? .6 : 1));
    p.vx += (wx - p.vx) * a; p.vz += (wz - p.vz) * a;
  } else if (ctl < 0) { const d = Math.exp(-(p.gr ? 3.4 : 1.35) * DT); p.vx = p.vx * d + mx * 3.2 * DT; p.vz = p.vz * d + mz * 3.2 * DT; }
  p.vy = Math.max(-32, p.vy - grav * DT);
  const wasG = p.gr; p.gr = 0;
  for (let i = 0; i < 2; i++) {
    const h = DT / 2, py = p.y; p.x += p.vx * h; p.z += p.vz * h; p.y += p.vy * h;
    if (p.vy <= 0) { const g = W.ground(p.x, p.z, py + .3, tick); if (p.y <= g + .01) { p.y = g; p.vy = 0; p.gr = 1; } }
    W.push(p, tick, wasG || p.gr ? .4 : 1.05);
    if (!p.gr && p.vy < 3 && p.st !== S.STUN) { const g = W.ground(p.x, p.z, p.y + 1.05, tick); if (g > p.y) { p.y = g; p.vy = 0; p.gr = 1; } } // 턱 짚고 올라서기
  }
  if (p.gr) { p.jl = 2; p.ad = 1; }
}

// ───────── 경기
export class Game {
  constructor(map, seed, roster) {
    this.map = map; this.W = new World(map, seed); this.tick = 0; this.r = rng(seed ^ 0x5bd1e995); this.ev = []; this.projs = []; this.items = []; this.pid = 1; this.nextItem = COUNT_T + 9 * TICK; this.over = false; this.outN = 0;
    this.F = roster.map((q, i) => { const p = newFighter(i, q.c);[p.x, p.z] = this.W.spawn(i, roster.length); p.y = this.W.ground(p.x, p.z, 9, 0); p.yaw = Math.atan2(-p.x, -p.z); p.ai = { lv: 1 }; return p; });
  }
  emit(...e) { this.ev.push(e); }
  alive(p) { return p.st !== S.DEAD && p.st !== S.OUT; }
  hit(a, t, h, dx, dz, opt = {}) {
    if (!this.alive(t) || t.inv > 0 || (a && t === a)) return false;
    let mul = 1; if (a) { if (a.powT > 0) mul *= 1.3; if (a.ultT > 0) mul *= 1.25; }
    const dmg = h.dmg * mul; t.pct = Math.min(999, t.pct + dmg);
    if (a) { a.dealt += dmg; a.gauge = Math.min(100, a.gauge + dmg * 1.25); t.by = a.id; t.byT = 6 * TICK; } t.gauge = Math.min(100, t.gauge + dmg * .7);
    const late = this.tick > COUNT_T + 150 * TICK ? 1.25 : 1;
    const v = Math.min(46, (h.kb + t.pct * .01 * h.gr * 1.75) * late * (a && a.powT > 0 ? 1.12 : 1) / CHARS[t.c].w);
    const lag = clamp(Math.round(v / 6), 1, 6); if (a && !opt.noLag) a.lag = lag; t.lag = lag;
    const armor = t.c === 1 && (t.st === S.CHARGE || t.st === S.HEAVY) && v < 11;
    if (!armor) {
      this.release(t);
      const l = Math.hypot(dx, dz) || 1; const up = h.up; const hz = v / Math.sqrt(1 + up * up * .5);
      t.vx = dx / l * hz; t.vz = dz / l * hz; t.vy = Math.min(17, Math.max(2.2, v * up * .8)); t.gr = 0; t.y += .02;
      t.yaw = Math.atan2(-dx, -dz); t.stun = Math.round(clamp(4 + v * .75, h.st, 32)); setSt(t, S.STUN); t.charge = 0; t.jl = Math.max(t.jl, 1); t.ad = 1; t.buf = 0;
    }
    this.emit('h', a ? a.id : -1, t.id, +t.x.toFixed(2), +(t.y + .9).toFixed(2), +t.z.toFixed(2), +v.toFixed(1), Math.round(dmg), opt.k || 0);
    return true;
  }
  release(p) { // 잡기 해제
    if (p.held >= 0) { const o = this.F[p.held]; if (o && o.st === S.HELD) setSt(o, S.FREE); p.held = -1; }
    if (p.st === S.HELD) for (const o of this.F) if (o.held === p.id) { o.held = -1; if (o.st === S.THROW) setSt(o, S.FREE); }
  }
  inArc(p, t, reach, arc, back) {
    const test = (x, y, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > reach + .42 || Math.abs(y - p.y) > 1.9) return false; return d < .7 || Math.abs(angDiff(Math.atan2(dx, dz), p.yaw)) < arc / 2 + .25; };
    if (test(t.x, t.y, t.z)) return true;
    const h = back > 0 && t.hist[Math.min(back, t.hist.length) - 1]; return !!h && test(h[0], h[1], h[2]); // 지연 보정
  }
  radial(p, R, h, k) { for (const t of this.F) if (t !== p) { const dx = t.x - p.x, dz = t.z - p.z; if (Math.hypot(dx, dz) < R + .4 && Math.abs(t.y - p.y) < 2.6) this.hit(p, t, h, dx, dz, { noLag: 1, k }); } }
  step(inputs) {
    const W = this.W, F = this.F, tk = ++this.tick, go = tk > COUNT_T; this.ev = [];
    for (const p of F) {
      const inp = inputs[p.id]; let I = inp; if (!go) I = { ...inp, mx: 0, mz: 0, b: 0 };
      stepFighter(p, I, W, tk); p.back = clamp(inp.back | 0, 0, 12);
      if (p.byT > 0 && --p.byT === 0) p.by = -1; if (p.burn > 0) p.burn--;
    }
    for (const p of F) { // 공격 판정
      if (!this.alive(p)) {
        if (p.st === S.DEAD && ++p.stT > 55) this.respawn(p);
        continue;
      }
      const back = p.back; const big = p.ultT > 0 ? 1.4 : 1, m = curMove(p);
      if (m && p.lag === 0 && p.stT >= m.a0 && p.stT <= m.a1) {
        let h = m, reach = m.reach * big; if (p.st === S.HEAVY) { const c = p.charge / CHARGE_MAX; reach *= 1 + .22 * c; h = { ...m, dmg: m.dmg * (1 + .75 * c), kb: m.kb * (1 + .4 * c), gr: m.gr * (1 + .45 * c) }; }
        let got = 0;
        for (const t of F) if (t !== p && !(p.mask >> t.id & 1) && this.alive(t) && t.inv <= 0 && this.inArc(p, t, reach, m.arc, back)) { p.mask |= 1 << t.id; const dx = t.x - p.x, dz = t.z - p.z, l = Math.hypot(dx, dz) || 1; if (this.hit(p, t, h, dx / l * .5 + Math.sin(p.yaw) * .8, dz / l * .5 + Math.cos(p.yaw) * .8, { k: p.st === S.HEAVY || p.combo === 2 ? 1 : 0 })) got++; }
      }
      if (p.st === S.SKILL && p.lag === 0) {
        if (p.c === 2 && p.stT < 11) for (const t of F) if (t !== p && !(p.mask >> t.id & 1) && this.inArc(p, t, 1.7, 6.3, back)) { if (this.hit(p, t, { dmg: 9, kb: 6, gr: 7, up: .7, st: 14 }, Math.sin(p.yaw), Math.cos(p.yaw), { noLag: 1, k: 1 })) p.mask |= 1 << t.id; }
        if (p.c === 3 && p.stT > 1 && p.stT < 11) for (const t of F) if (t !== p && this.alive(t) && t.inv <= 0 && t.st !== S.HELD && this.inArc(p, t, 1.9, 1.9, back)) { this.release(t); setSt(t, S.HELD); t.charge = 0; setSt(p, S.THROW); p.held = t.id; p.lag = 2; this.emit('g', p.id, t.id); break; }
      }
      if (p.st === S.THROW && p.held >= 0) {
        const t = F[p.held], s = Math.sin(p.yaw), c = Math.cos(p.yaw);
        if (!t || t.st !== S.HELD) p.held = -1;
        else if (p.stT >= 10) { const aim = inputs[p.id].aim; p.yaw = aim; p.held = -1; setSt(t, S.FREE); t.inv = 0; this.hit(p, t, { dmg: 16, kb: 11, gr: 14, up: .55, st: 16 }, Math.sin(aim), Math.cos(aim), { k: 1 }); }
        else { t.x = p.x + s * 1.1; t.z = p.z + c * 1.1; t.y = p.y + .5 + p.stT * .06; t.vx = t.vy = t.vz = 0; t.yaw = p.yaw + Math.PI; }
      } else if (p.held >= 0 && p.st !== S.THROW) this.release(p);
      if (p.st === S.HELD && p.stT > 25) setSt(p, S.FREE);
      if (p.trig === T.SLAM) { this.emit('s', p.id, p.x, p.y, p.z, 3.8); this.radial(p, 3.8, { dmg: 14, kb: 8, gr: 11, up: .9, st: 16 }, 1); }
      if (p.trig === T.ULTSLAM) { this.emit('s', p.id, p.x, p.y, p.z, 8); this.radial(p, 8, { dmg: 26, kb: 13, gr: 14, up: .75, st: 20 }, 2); }
      if (p.trig === T.BOOM) this.projs.push({ id: this.pid++ & 255, k: 0, o: p.id, x: p.x, y: p.y + .9, z: p.z, vx: Math.sin(p.yaw) * 21, vz: Math.cos(p.yaw) * 21, t: 0, mask: 0, yaw: p.yaw });
      if (p.trig === T.FIST) this.projs.push({ id: this.pid++ & 255, k: 1, o: p.id, x: p.x + Math.sin(p.yaw) * 1.6, y: p.y + 1, z: p.z + Math.cos(p.yaw) * 1.6, vx: Math.sin(p.yaw) * 23, vz: Math.cos(p.yaw) * 23, t: 0, mask: 0, yaw: p.yaw });
      if (p.st === S.ULT && p.c === 2 && p.stT % 6 === 0 && p.stT >= 6) {
        let best = null, bd = 9; for (const t of F) if (t !== p && this.alive(t) && t.inv <= 0) { const d = Math.hypot(t.x - p.x, t.z - p.z, t.y - p.y); if (d < bd) { bd = d; best = t; } }
        const last = p.stT >= 54;
        if (best) { const a = this.r() * 6.28; p.x = best.x + Math.sin(a) * 1.3; p.z = best.z + Math.cos(a) * 1.3; p.y = best.y; p.yaw = Math.atan2(best.x - p.x, best.z - p.z); this.hit(p, best, last ? { dmg: 9, kb: 10, gr: 13, up: .6, st: 16 } : { dmg: 3, kb: 1.2, gr: 0, up: .1, st: 11 }, best.x - p.x, best.z - p.z, { noLag: 1, k: last ? 2 : 0 }); }
        if (last) { const g = W.ground(p.x, p.z, p.y + 1, tk); if (g < -50) { p.x *= .6; p.z *= .6; p.jl = 2; } setSt(p, S.FREE); }
      }
      if (p.ultT > 0 && p.st === S.LIGHT && p.combo === 2 && p.stT === 7) this.projs.push({ id: this.pid++ & 255, k: 2, o: p.id, x: p.x, y: p.y + .9, z: p.z, vx: Math.sin(p.yaw) * 18, vz: Math.cos(p.yaw) * 18, t: 0, mask: 0, yaw: p.yaw });
    }
    // 투사체
    this.projs = this.projs.filter(q => {
      q.t++; const o = F[q.o]; q.x += q.vx * DT; q.z += q.vz * DT;
      if (q.k === 0) {
        if (q.t < 14) { q.vx *= .95; q.vz *= .95; } else {
          if (q.t === 14) q.mask = 0; if (!this.alive(o)) return false; const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz) || 1; if (d < 1.2 || q.t > 75) return false;
          const sp = Math.min(27, 6 + (q.t - 14) * 1.5); q.vx = dx / d * sp; q.vz = dz / d * sp; q.y += (o.y + .9 - q.y) * .2;
        }
      }
      const R = [1.5, 2.1, 1.8][q.k];
      for (const t of F) if (t.id !== q.o && !(q.mask >> t.id & 1) && Math.hypot(t.x - q.x, t.z - q.z) < R + .3 && Math.abs(t.y + .9 - q.y) < R + .6) {
        const h = q.k === 0 ? (q.t < 14 ? { dmg: 8, kb: 6, gr: 6, up: .4, st: 12 } : { dmg: 6, kb: 8, gr: 1, up: .45, st: 13 }) : q.k === 1 ? { dmg: 24, kb: 14, gr: 14.5, up: .45, st: 20 } : { dmg: 10, kb: 7, gr: 8, up: .4, st: 13 };
        if (this.hit(o, t, h, q.vx, q.vz, { noLag: 1, k: q.k === 1 ? 2 : 1 })) q.mask |= 1 << t.id;
      }
      return q.t < [90, 42, 20][q.k];
    });
    // 맵 기믹 · 낙사
    const lv = W.lava(tk);
    for (const p of F) if (this.alive(p)) {
      if (p.y < lv && p.y > W.killY && p.burn === 0 && p.inv <= 0) { p.burn = 16; this.release(p); this.hit(null, p, { dmg: 9, kb: 3, gr: 1, up: .5, st: 9 }, -p.x, -p.z, { k: 3 }); p.vy = 13.5; p.lag = 1; }
      const td = p.burn === 0 && p.inv <= 0 ? W.trainHit(p.x, p.y, p.z, tk) : 0;
      if (td) { p.burn = 30; this.release(p); this.hit(null, p, { dmg: 16, kb: 17, gr: 9, up: .6, st: 20 }, td * 1.0, (p.z < 0 ? -1 : 1) * .8, { k: 2 }); }
      if (p.y < W.killY || Math.abs(p.x) > 36 || Math.abs(p.z) > 34 || p.y > 32) this.kill(p);
      p.hist.unshift([p.x, p.y, p.z]); if (p.hist.length > 12) p.hist.pop();
    }
    // 아이템
    if (go && !this.over && tk >= this.nextItem) {
      this.nextItem = tk + (8 + this.r() * 5) * TICK;
      if (this.items.length < 3) for (let i = 0; i < 8; i++) { const a = this.r() * 6.28, d = this.r() * 10, x = Math.sin(a) * d, z = Math.cos(a) * d, g = W.ground(x, z, 9, tk + 90); if (g > -5 && !(this.map === 2 && Math.abs(z) < 2.6)) { this.items.push({ id: this.pid++ & 255, k: [0, 1, 2][this.r() * 3 | 0], x, y: g, z, t: 0 }); break; } }
    }
    this.items = this.items.filter(q => {
      if (++q.t > 14 * TICK || W.ground(q.x, q.z, q.y + .2, tk) < q.y - .5 || q.y < lv - .3) return false;
      for (const p of F) if (this.alive(p) && Math.hypot(p.x - q.x, p.z - q.z) < 1.15 && Math.abs(p.y - q.y) < 1.6) { if (q.k === 0) p.pct = Math.max(0, p.pct - 35); else if (q.k === 1) p.gauge = Math.min(100, p.gauge + 45); else p.powT = 8 * TICK; this.emit('i', p.id, q.k); return false; }
      return true;
    });
    if (go && !this.over) {
      const left = F.filter(p => p.st !== S.OUT);
      if (left.length <= 1 || tk >= COUNT_T + MATCH_T) { this.over = true; this.emit('end', left.length <= 1 ? 0 : 1); }
    }
  }
  kill(p) {
    this.release(p); this.emit('k', p.id, p.by, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1));
    if (this.over) { p.st = S.OUT; return; }
    p.falls++; p.stocks--; if (p.by >= 0) { this.F[p.by].ko++; this.F[p.by].gauge = Math.min(100, this.F[p.by].gauge + 15); }
    p.vx = p.vy = p.vz = 0; p.charge = p.ultT = p.powT = p.lag = 0; p.by = -1; setSt(p, p.stocks > 0 ? S.DEAD : S.OUT); if (p.stocks <= 0) { p.outAt = ++this.outN; this.emit('o', p.id); }
  }
  respawn(p) {
    const W = this.W; let x = 0, z = this.map === 2 ? 5 : 0; const a = this.r() * 6.28, d = this.map === 2 ? 0 : 2.4; x += Math.sin(a) * d; z += Math.cos(a) * d; if (this.map === 2) { x = this.r() * 12 - 6; z = this.r() < .5 ? -5 : 5; }
    p.x = x; p.z = z; p.y = W.ground(x, z, 9, this.tick) + 6; p.vx = p.vy = p.vz = 0; p.pct = 0; p.inv = 75; p.jl = 2; p.ad = 1; p.gr = 0; p.cdD = p.cdS = 0; p.hist = []; setSt(p, S.FREE); p.yaw = 0; this.emit('r', p.id);
  }
  ranking() { return [...this.F].sort((a, b) => b.stocks - a.stocks || b.outAt - a.outAt || a.pct - b.pct).map(p => ({ id: p.id, ko: p.ko, falls: p.falls, dealt: Math.round(p.dealt), stocks: p.stocks })); }
}

// ───────── 봇
const q8 = v => Math.round(v * 100) / 100;
export const qAim = a => { a = a / (Math.PI * 2); a -= Math.floor(a); return (Math.round(a * 256) & 255) / 256 * Math.PI * 2; };
export function botInput(G, p) {
  const A = p.ai, W = G.W, tk = G.tick, lv = A.lv, R = Math.random, out = { mx: 0, mz: 0, b: 0, aim: p.yaw, back: 0 };
  if (!G.alive(p)) return out;
  let t = A.t != null ? G.F[A.t] : null;
  if (!t || !G.alive(t) || t === p || tk > (A.re || 0)) { let bs = 1e9; t = null; for (const o of G.F) if (o !== p && G.alive(o)) { const s = Math.hypot(o.x - p.x, o.z - p.z) + R() * 7 + (o.inv > 0 ? 6 : 0) - o.pct * .02; if (s < bs) { bs = s; t = o; } } A.t = t ? t.id : null; A.re = tk + 30 + R() * 60; A.side = R() < .5 ? -1 : 1; }
  const here = W.ground(p.x, p.z, p.y + 1, tk + 8); let gx = 0, gz = 0;
  const tap = b => { if (!(p.pb & b)) out.b |= b; };
  if (here < -50) { // 복귀
    let bx = 0, bz = 0, bd = 1e9; for (const f of W.floors) if (tk + 60 < f.fall && f.y < p.y + 4 && f.y < 1) { const cx = f.k === 1 ? clamp(p.x, f.x - f.hx + 1, f.x + f.hx - 1) : f.k === 0 ? 0 : f.x, cz = f.k === 1 ? clamp(p.z, f.z - f.hz + 1, f.z + f.hz - 1) : f.k === 0 ? 0 : f.z, d = Math.hypot(cx - p.x, cz - p.z); if (d < bd) { bd = d; bx = cx; bz = cz; } }
    const l = Math.hypot(bx - p.x, bz - p.z) || 1; out.mx = (bx - p.x) / l; out.mz = (bz - p.z) / l; out.aim = qAim(Math.atan2(out.mx, out.mz));
    if (p.vy < -1 && (p.y < 1 || p.vy < -9) && p.jl > 0 && R() < .5 + lv * .2) tap(B.JUMP); else if (p.jl === 0 && p.vy < 0 && p.cdD === 0 && p.ad && R() < .3 + lv * .3) tap(B.DASH); else if (p.jl === 0 && !p.ad && p.c === 2 && p.cdS === 0) tap(B.SKILL);
    out.mx = q8(out.mx); out.mz = q8(out.mz); return out;
  }
  let flee = false; const cx = p.x, cz = p.z;
  if (W.map === 0) { for (const f of W.floors) if (f.fall < 1e9 && f.fall - tk < 60 + lv * 20 && f.fall > tk && W.inside(f, cx, cz, .6)) { flee = true; gx = -cx; gz = -cz; } }
  if (W.map === 1 && W.lavaWarn(tk) && p.y < 1.2) { flee = true; let bd = 1e9; const late = tk > COUNT_T + 105 * TICK; for (const f of W.floors) if (f.thick && f.y > (late ? 1.6 : 1)) { const d = Math.hypot(f.x - cx, f.z - cz) - f.r; if (d < bd) { bd = d; gx = f.x - cx; gz = f.z - cz; } } if (bd < 1.7) tap(B.JUMP); }
  if (W.map === 2) { const tr = W.train(tk); if (tr && Math.abs(cz) < 3.4) { flee = true; gz = (cz < 0 ? -1 : 1) * 5; } }
  let d = 99, ang = p.yaw;
  if (t) { const dx = t.x + t.vx * .1 - cx, dz = t.z + t.vz * .1 - cz; d = Math.hypot(dx, dz); ang = Math.atan2(dx, dz); out.aim = qAim(ang + (R() - .5) * (.5 - lv * .2)); if (!flee) { const it = G.items.find(q => Math.hypot(q.x - cx, q.z - cz) < 5 && d > 3.5); if (it) { gx = it.x - cx; gz = it.z - cz; } else if (d > 1.7) { gx = dx; gz = dz; } else { gx = -dz * A.side * .6; gz = dx * A.side * .6; } } }
  const C = CHARS[p.c], reach = C.light[0].reach + .5, same = t && Math.abs(t.y - p.y) < 1.7, think = R() < [.1, .24, .5][lv];
  if (A.hold > 0) { A.hold--; out.b |= B.HEAVY; }
  else if (p.st === S.LIGHT) { if (R() < [.25, .5, .9][lv]) tap(B.LIGHT); }
  else if (t && think && !flee && t.inv <= 0) {
    if (p.gauge >= 100 && d < 7 && same) tap(B.ULT);
    else if (d < reach && same) { const r = R(); if (r < .62) tap(B.LIGHT); else if (r < .8 + lv * .05 || t.pct > 70 && r < .92) { A.hold = 3 + R() * 22 | 0; out.b |= B.HEAVY; } else if (p.cdS === 0) tap(B.SKILL); }
    else if (d < [9, 5.5, 6.5, 4][p.c] && p.cdS === 0 && same && R() < .35 && W.ground(cx + Math.sin(ang) * 6, cz + Math.cos(ang) * 6, p.y + 1, tk + 30) > -50) tap(B.SKILL);
    else if (d > 6 && p.cdD === 0 && R() < .12) tap(B.DASH);
    else if (t.y > p.y + 1.2 && d < 4 && R() < .4) tap(B.JUMP);
  }
  if (t && d < 3.3 && (t.st === S.LIGHT || t.st === S.HEAVY) && t.stT < 4 && p.cdD === 0 && R() < [.03, .1, .24][lv]) { gx = Math.cos(ang) * A.side; gz = -Math.sin(ang) * A.side; out.b = p.pb & B.DASH ? 0 : B.DASH; }
  const l = Math.hypot(gx, gz);
  if (l > .1) {
    gx /= l; gz /= l;
    if (W.ground(cx + gx * 1.6, cz + gz * 1.6, p.y + 1, tk + 20) < -50 && p.gr) { const c = Math.hypot(cx, cz) || 1; gx = -cx / c; gz = -cz / c; out.b &= ~B.DASH; }
    else if (p.gr && W.floors.some(f => f.thick && f.y > p.y + .4 && f.y < p.y + 3 && W.inside(f, cx + gx, cz + gz, .4))) tap(B.JUMP);
    out.mx = q8(gx); out.mz = q8(gz);
  }
  return out;
}
