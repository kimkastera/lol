import * as T3 from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { S, CHARS, CHARGE_MAX } from './sim.js';
export const SLOT = ['#ffc81f', '#3d8bff', '#ff5a3c', '#2fc48d', '#ff8fc0', '#b7e34b', '#f2f2f2', '#ff9a2e'];
const D = Math.PI / 180, C = c => new T3.Color(c), V = (x, y, z) => new T3.Vector3(x, y, z);
const sph = (r, a = 20, b = 14) => new T3.SphereGeometry(r, a, b), rb = (x, y, z, r = .06) => new RoundedBoxGeometry(x, y, z, 2, r), cyl = (a, b, h, n = 14) => new T3.CylinderGeometry(a, b, h, n), cone = (r, h, n = 12) => new T3.ConeGeometry(r, h, n), tor = (r, t, a = Math.PI * 2, n = 24) => new T3.TorusGeometry(r, t, 8, n, a), cap = (r, h) => new T3.CapsuleGeometry(r, h, 6, 14);
export function part(list) {
  const gs = list.map(([g, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], glow = 0]) => {
    g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new T3.Matrix4().compose(V(...p), new T3.Quaternion().setFromEuler(new T3.Euler(r[0] * D, r[1] * D, r[2] * D)), V(...s)));
    const n = g.attributes.position.count, c = C(col), a = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; e[i] = glow; }
    g.setAttribute('color', new T3.BufferAttribute(a, 3)); g.setAttribute('aGlow', new T3.BufferAttribute(e, 1)); return g;
  });
  return mergeGeometries(gs);
}
let grad;
export function toon(opt = {}) {
  if (!grad) { grad = new T3.DataTexture(new Uint8Array([105, 105, 175, 235, 255, 255]), 6, 1, T3.RedFormat); grad.minFilter = grad.magFilter = T3.LinearFilter; grad.needsUpdate = true; }
  const m = new T3.MeshToonMaterial({ vertexColors: true, gradientMap: grad, ...opt }); m.userData.u = { uFlash: { value: 0 }, uTint: { value: C('#ffffff') }, uRim: { value: .5 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;uniform float uFlash,uRim;uniform vec3 uTint;')
      .replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.);outgoingLight+=rm*uRim*(.35+.65*saturate(normalize(vNormal).y))*mix(vec3(1.),diffuseColor.rgb,.4);outgoingLight+=diffuseColor.rgb*vGlow;outgoingLight=mix(outgoingLight,uTint*1.6,uFlash);\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'toonG'; return m;
}
const outlineMat = new T3.MeshBasicMaterial({ color: '#14151c', side: T3.BackSide });
outlineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.022;'); };

// ───── 모델
const INK = '#23252f', BONE = '#f1e7d3', SKIN = '#f3c39b', STEEL = '#aab4c4', DARK = '#3a3f4d';
function models(c, slot) {
  const A = SLOT[slot];
  if (c === 0) return { // 하현: 까마귀 두건의 낫잡이
    torso: [[cap(.25, .2), '#343849', [0, .56, 0], , [1, 1, .86]], [cone(.42, .5, 16), '#343849', [0, .44, 0]], [tor(.395, .03), '#c43d3d', [0, .21, 0], [90, 0, 0]], [rb(.3, .09, .1), A, [0, .5, .25]], [sph(.06), '#ffd98a', [0, .5, .31], , [1, 1, .5], .5]],
    head: [[sph(.4), '#343849', [0, 0, -.03], , [1.02, 1, 1.02]], [cone(.27, .5), '#343849', [0, .3, -.24], [-62, 0, 0]], [sph(.33), '#171923', [0, -.02, .13], , [1, .92, .92]], [tor(.31, .055), '#c43d3d', [0, -.01, .2], , [1, .95, 1]], [sph(.062), '#ffe9a8', [-.13, .01, .41], , [1, 1.35, .5], 1.6], [sph(.062), '#ffe9a8', [.13, .01, .41], , [1, 1.35, .5], 1.6], [cone(.09, .25), '#ffb84d', [0, -.12, .47], [78, 0, 0]]],
    hand: [[sph(.13), BONE], [cyl(.1, .13, .13), '#c43d3d', [0, -.1, 0]]], foot: [[rb(.2, .17, .32, .07), INK], [rb(.21, .06, .33, .03), '#c43d3d', [0, .07, 0]]],
    weapon: scythe('#d9dfea', '#6b4a35')
  };
  if (c === 1) return { // 대장: 용접 마스크 쓴 대장장이
    torso: [[cap(.36, .14), '#c96a34', [0, .54, 0], , [1.08, 1, .95]], [rb(.56, .5, .16, .07), '#6d4630', [0, .47, .3]], [rb(.22, .16, .08), A, [0, .57, .38]], [sph(.19), STEEL, [-.42, .74, 0]], [sph(.19), STEEL, [.42, .74, 0]], [tor(.38, .05), '#3f2c22', [0, .34, 0], [90, 0, 0], [1.05, 1, 1]]],
    head: [[sph(.37), SKIN, [0, -.02, 0]], [rb(.62, .5, .3, .12), DARK, [0, .06, .22]], [rb(.44, .11, .06, .03), '#ffb02e', [0, .1, .37], , , 1.5], [sph(.39), '#59606f', [0, .1, -.06], , [1.04, .92, 1]], [sph(.3), '#e8e0d2', [0, -.27, .16], , [1.05, .8, .75]], [cone(.13, .26), '#e8e0d2', [0, -.47, .2], [180, 0, 0]], [cyl(.07, .07, .1), A, [-.37, .1, .1], [0, 0, 90]], [cyl(.07, .07, .1), A, [.37, .1, .1], [0, 0, 90]]],
    hand: [[sph(.17), '#6d4630'], [cyl(.13, .17, .14), '#3f2c22', [0, -.12, 0]]], foot: [[rb(.27, .2, .38, .08), '#3f2c22'], [rb(.22, .1, .12, .04), STEEL, [0, .03, .16]]],
    weapon: hammer()
  };
  if (c === 2) return { // 쌍비: 여우탈 검객
    torso: [[cap(.22, .22), '#157a72', [0, .54, 0], , [1, 1, .85]], [cone(.34, .32, 16), '#157a72', [0, .36, 0]], [rb(.4, .12, .36, .05), BONE, [0, .42, 0]], [rb(.12, .1, .06, .02), A, [0, .42, .2]], [rb(.07, .4, .05, .02), BONE, [-.07, .64, .18], [0, 0, -28]], [rb(.07, .4, .05, .02), BONE, [.07, .64, .18], [0, 0, 28]]],
    head: [[sph(.37), '#f7f3ea', [0, 0, .02]], [cone(.15, .36, 4), '#f7f3ea', [-.22, .37, 0], [0, 45, 16]], [cone(.15, .36, 4), '#f7f3ea', [.22, .37, 0], [0, 45, -16]], [cone(.08, .2, 4), '#e2503f', [-.225, .37, .06], [0, 45, 16]], [cone(.08, .2, 4), '#e2503f', [.225, .37, .06], [0, 45, -16]], [cone(.14, .28), '#f7f3ea', [0, -.09, .39], [90, 0, 0]], [sph(.045), INK, [0, -.07, .53]], [rb(.15, .04, .04, .015), INK, [-.15, .06, .345], [0, -20, -20]], [rb(.15, .04, .04, .015), INK, [.15, .06, .345], [0, 20, 20]], [rb(.05, .13, .03, .012), '#e2503f', [0, .2, .33], [-25, 0, 0]], [rb(.12, .03, .03, .012), '#e2503f', [-.25, -.1, .28], [0, -40, 12]], [rb(.12, .03, .03, .012), '#e2503f', [.25, -.1, .28], [0, 40, -12]], [sph(.36), '#1d2a35', [0, .02, -.1], , [1, .98, .92]], [cap(.08, .3), '#1d2a35', [0, .1, -.5], [60, 0, 0]], [tor(.08, .035), A, [0, .12, -.42], [30, 0, 0]]],
    hand: [[sph(.115), BONE], [cyl(.09, .11, .13), '#157a72', [0, -.1, 0]]], foot: [[rb(.18, .15, .31, .06), '#1d2a35'], [rb(.19, .05, .12, .02), BONE, [0, .05, .02]]],
    weapon: blade(A)
  };
  return { // 철권: 공사장 권투 로봇
    torso: [[rb(.66, .5, .48, .14), '#f2a51d', [0, .6, 0]], [rb(.44, .22, .42, .08), DARK, [0, .32, 0]], [cyl(.13, .13, .08, 20), INK, [0, .62, .24], [90, 0, 0]], [cyl(.09, .09, .1, 20), '#7ff0ff', [0, .62, .245], [90, 0, 0], , 1.4], [rb(.68, .07, .5, .03), INK, [0, .43, 0]], [cyl(.06, .06, .3), DARK, [-.2, .78, -.27], [-12, 0, 0]], [cyl(.06, .06, .3), DARK, [.2, .78, -.27], [-12, 0, 0]], [rb(.16, .1, .04, .02), A, [.2, .75, .24]]],
    head: [[rb(.62, .5, .54, .16), '#e9edf2', [0, 0, 0]], [rb(.5, .25, .08, .06), INK, [0, .01, .26]], [rb(.11, .13, .04, .03), '#7ff0ff', [-.12, .01, .3], , , 1.7], [rb(.11, .13, .04, .03), '#7ff0ff', [.12, .01, .3], , , 1.7], [sph(.37), '#f2a51d', [0, .1, 0], , [1, .68, .94]], [cyl(.4, .4, .05, 24), '#f2a51d', [0, .13, .06]], [rb(.1, .08, .72, .03), '#e9edf2', [0, .345, 0]], [cyl(.08, .08, .12), A, [-.34, 0, 0], [0, 0, 90]], [cyl(.08, .08, .12), A, [.34, 0, 0], [0, 0, 90]]],
    hand: [[rb(.42, .4, .42, .13), '#d8402f', [0, .08, 0]], [rb(.44, .1, .2, .04), '#f7d9d0', [0, .22, .12]], [cyl(.15, .2, .2), DARK, [0, -.2, 0]], [tor(.17, .035), '#7ff0ff', [0, -.14, 0], [90, 0, 0], , 1.2]], foot: [[rb(.24, .2, .36, .06), DARK], [rb(.25, .07, .37, .03), '#f2a51d', [0, .08, 0]]],
    weapon: null
  };
}
function crescent(R, w, a0, a1, th) { const s = new T3.Shape(), n = 18; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } for (let i = n; i >= 0; i--) { const t = i / n, a = a0 + (a1 - a0) * t, r = R - w * (1 - t) ** .7; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new T3.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }); g.translate(0, 0, -th / 2); return g; }
// 무기: +Y가 자루 방향, +Z가 휘두르는 방향
function scythe(m, w) { const g = crescent(1.05, .3, 95 * D, -2 * D, .035); g.rotateY(-90 * D); return [[cyl(.04, .045, 1.95, 10), w, [0, .42, 0]], [cyl(.06, .06, .16, 10), INK, [0, 1.3, 0]], [cyl(.055, .055, .1, 10), '#c43d3d', [0, -.05, 0]], [cyl(.055, .055, .1, 10), '#c43d3d', [0, .5, 0]], [g, m, [0, .33, 0], , , .1], [cone(.06, .2, 8), m, [0, -.65, 0], [180, 0, 0]], [cone(.08, .28, 6), m, [0, 1.36, -.16], [-90, 0, 0]]]; }
function hammer() { return [[cyl(.05, .055, 1.6, 10), '#7a4c30', [0, .4, 0]], [rb(.52, .5, .98, .09), '#7d8798', [0, 1.2, 0]], [rb(.58, .56, .16, .05), '#59606f', [0, 1.2, .44]], [rb(.58, .56, .16, .05), '#59606f', [0, 1.2, -.44]], [rb(.54, .12, .5, .03), '#ffa12e', [0, 1.2, 0], , , .7], [sph(.09), '#59606f', [0, -.42, 0]]]; }
function blade(A) { const s = new T3.Shape(); s.moveTo(-.055, 0); s.lineTo(.055, 0); s.quadraticCurveTo(.1, .55, -.02, 1.12); s.quadraticCurveTo(-.05, .5, -.055, 0); const g = new T3.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 1 }); g.translate(0, .1, -.011); g.rotateY(-90 * D); return [[g, '#e6f4f2', , , , .15], [cyl(.032, .036, .28, 8), INK, [0, -.04, 0]], [rb(.09, .05, .22, .02), '#e5b84a', [0, .1, 0]], [sph(.045), A, [0, -.2, 0]]]; }

// ───── 자세 [좌우각, 상하각, 반경, 비틀기]
const K = (w, e, o = {}) => ({ w, e, ...o });
const POSE = [
  { idle: [[62, 58, .42, 0]], two: .5, l: [K([125, 14, .5, 0], [-135, -8, .62, 0]), K([-125, 10, .5, 180], [130, -6, .62, 180]), K([130, 20, .5, 0], [-130, -4, .7, 0], { spin: 1 })], h: K([150, 24, .5, 0], [-150, -4, .75, 0], { spin: 1 }), ch: [150, 26, .5, 0], s: K([130, 30, .5, 0], [-60, 5, .8, 0]), u: K([20, 88, .5, 0], [20, 88, .8, 0]) },
  { idle: [[70, 72, .42, 0]], two: .5, l: [K([120, 30, .5, 0], [-115, -14, .62, 0]), K([-120, 26, .5, 180], [115, -14, .62, 180]), K([12, 150, .5, 90], [0, -22, .6, 90], { over: 1 })], h: K([150, 20, .5, 0], [-140, -8, .7, 0], { spin: 1 }), ch: [140, 34, .5, 0], s: K([10, 145, .5, 90], [0, -26, .6, 90], { over: 1 }), u: K([0, 110, .6, 90], [0, -26, .6, 90], { over: 1 }) },
  { idle: [[52, -30, .5, 0], [-52, -30, .5, 0]], l: [K([115, 25, .35, 0], [-80, -12, .62, 0]), K([-115, 25, .35, 180], [80, -12, .62, 180], { left: 1 }), K([125, 30, .35, 0], [-95, -4, .7, 0], { both: 1, spin: 1 })], h: K([70, 5, .15, 0], [8, 2, .85, 0], { both: 1 }), ch: [100, -8, .4, 0], s: K([110, 0, .4, 0], [-70, 0, .7, 0], { both: 1 }), u: K([120, 20, .4, 0], [-120, 0, .7, 0], { both: 1 }) },
  { idle: [[34, 18, .52, 0], [-30, 22, .55, 0]], l: [K([75, 0, .3, 0], [-2, 8, 1.12, 0]), K([-75, 0, .3, 0], [2, 8, 1.12, 0], { left: 1 }), K([30, -75, .5, 0], [2, 62, 1.0, 0], { big: 1.3 })], h: K([110, 0, .5, 0], [0, 4, 1.35, 0], { big: 1.75 }), ch: [115, 6, .55, 0], s: K([50, 0, .5, 0], [14, 6, 1.05, 0], { both: 1 }), u: K([110, 0, .55, 0], [0, 6, 1.4, 0], { big: 2.1 }) }];
const mix = (a, b, t) => a + (b - a) * t, mixP = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), eo = t => 1 - (1 - t) ** 3, cl = t => t < 0 ? 0 : t > 1 ? 1 : t;
const _y = V(), _z = V(), _x = V(), _m = new T3.Matrix4(), _q = new T3.Quaternion(), _p = V(), CY = .72;

export class Hero {
  constructor(c, slot, { outline = true } = {}) {
    this.c = c; this.slot = slot; this.root = new T3.Group(); this.body = new T3.Group(); this.root.add(this.body); this.mat = toon(); this.u = this.mat.userData.u; const M = models(c, slot); this.geos = [];
    const mk = (l, parent) => { const g = part(l), m = new T3.Mesh(g, this.mat); m.castShadow = true; this.geos.push(g); if (outline) { const o = new T3.Mesh(g, outlineMat); m.add(o); } parent.add(m); return m; };
    this.torso = mk(M.torso, this.body); this.head = mk(M.head, this.body); this.hR = mk(M.hand, this.body); this.hL = mk(M.hand, this.body); this.fR = mk(M.foot, this.body); this.fL = mk(M.foot, this.body);
    if (M.weapon) { this.wR = mk(M.weapon, this.hR); if (c === 2) this.wL = mk(M.weapon, this.hL); }
    this.head.position.y = [1.2, 1.28, 1.16, 1.2][c];
    // 목도리
    this.sN = 8; this.sP = Array.from({ length: this.sN }, () => V()); const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(new Float32Array(this.sN * 6), 3)); const ix = []; for (let i = 0; i < this.sN - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } sg.setIndex(ix); this.scarf = new T3.Mesh(sg, new T3.MeshLambertMaterial({ color: SLOT[slot], emissive: SLOT[slot], emissiveIntensity: .25, side: T3.DoubleSide })); this.scarf.frustumCulled = false; this.sInit = false;
    this.neck = new T3.Mesh(tor(.24, .085), new T3.MeshLambertMaterial({ color: SLOT[slot], emissive: SLOT[slot], emissiveIntensity: .2 })); this.neck.rotation.x = Math.PI / 2; this.neck.position.set(0, .87, 0); this.body.add(this.neck);
    this.ph = 0; this.sq = 0; this.sqv = 0; this.t = Math.random() * 9; this.run = 0; this.tum = 0; this.lastGr = 1; this.fl = 0; this.tip = V(); this.base = V(); this.tip2 = V(); this.base2 = V(); this.cur = [...POSE[c].idle[0]]; this.curL = [...(POSE[c].idle[1] || POSE[c].idle[0])]; this.big = 1;
  }
  place(h, p, tw) { // 손·무기 배치
    const a = p[0] * D, b = p[1] * D; _y.set(-Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); _z.set(Math.cos(a), 0, Math.sin(a)); if (Math.cos(b) < 0) _z.negate();
    _z.applyAxisAngle(_y, p[3] * D); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); h.quaternion.setFromRotationMatrix(_m); h.position.copy(_y).multiplyScalar(p[2]); h.position.y += CY;
  }
  update(f, dt, cheer) { // f:{x,y,z,vx,vy,vz,yaw,st,stT,gr,combo,charge,lag,flash,ult,pow,inv}
    const c = this.c, P = POSE[c], C0 = CHARS[c]; const st = f.st; this.t += dt; const t = this.t, sp = Math.hypot(f.vx, f.vz);
    let R, L, spin = 0, tw = 0, lean = 0, big = 1, crouch = 0, over = 0, snap = false; const idR = P.idle[0], idL = P.idle[1];
    const swing = (k, len, a0, a1, from) => {
      snap = true; const T = f.stT; let q, w = 0; const wEnd = Math.max(.5, a0 - .6);
      if (T < wEnd) { q = mixP(from, k.w, eo(cl(T / wEnd))); w = -.35 * cl(T / wEnd); } else if (T < a1 + 1) { const u = eo(cl((T - wEnd) / (a1 + .5 - wEnd))); q = mixP(k.w, k.e, u); w = -.35 + .85 * u; if (k.spin) spin = u * 360; if (k.big) big = mix(1, k.big, u); over = k.over ? u : 0; } else { const u = cl((T - a1 - 1) / (len - a1 - 1)), e = u * u * (3 - 2 * u); q = mixP(k.e, from, e); w = .5 * (1 - e); if (k.spin) spin = 360; if (k.big) big = mix(k.big, 1, e); over = k.over ? 1 - e : 0; }
      tw = (k.left ? -1 : 1) * (k.e[0] - k.w[0] < 0 ? 1 : -1) * w * (k.over ? 0 : 1); if (k.left && c !== 0) tw = -w; lean = .1 + .22 * cl(w + .3); return q;
    };
    const mir = q => [-q[0], q[1], q[2], q[3] + 180];
    if (st === S.LIGHT || st === S.HEAVY) {
      const k = st === S.HEAVY ? P.h : P.l[f.combo], m = st === S.HEAVY ? C0.heavy : C0.light[f.combo]; const from = st === S.HEAVY ? P.ch : (k.left ? idL : idR);
      const q = swing(k, m.len, m.a0, m.a1, from); if (idL) { if (k.both) { R = q; L = mir(q); } else if (k.left) { L = q; R = idR; } else { R = q; L = idL; } } else R = q; if (st === S.HEAVY) big = 1 + (big - 1) * (.6 + .4 * f.charge / CHARGE_MAX);
    } else if (st === S.CHARGE) { const u = f.charge / CHARGE_MAX, j = Math.sin(t * 60) * 1.6 * u; R = [P.ch[0] + j, P.ch[1] + j, P.ch[2], P.ch[3]]; L = idL ? (c === 2 ? mir(R) : idL) : null; crouch = .08 + .1 * u; tw = -.5; lean = .12; big = 1 + (c === 3 ? .5 * u : 0); }
    else if (st === S.SKILL) {
      if (c === 1) { snap = true; if (f.stT < 39) { R = P.s.w; lean = -.15; } else { R = mixP(P.s.e, idR, cl((f.stT - 47) / 7)); over = 1; lean = .35; crouch = .12; } }
      else { const q = swing(P.s, [14, 0, 14, 18][c], [4, 0, 2, 2][c], [7, 0, 9, 9][c], idR); if (c === 0) { R = q; } else { R = q; L = mir(q); if (c === 3) L[3] -= 180; lean = .5; } }
    } else if (st === S.ULT) {
      if (c === 0) { R = P.u.e; lean = -.1; spin = eo(cl(f.stT / 14)) * 720; } else if (c === 1) { snap = true; big = 1.25; R = f.stT < 22 ? P.u.w : P.u.e; over = f.stT < 22 ? 0 : 1; lean = f.stT < 22 ? -.2 : .3; } else if (c === 2) { snap = true; const u = (f.stT % 6) / 6; R = mixP(P.u.w, P.u.e, eo(u)); L = mir(R); lean = .3; } else { const q = swing(P.u, 26, 13, 15, idR); R = q; L = idL; }
    } else if (st === S.THROW) { snap = true; const u = cl((f.stT - 8) / 4); R = mixP([10, 25, .9, 0], [-5, 45, 1.2, 0], u); L = mixP([-10, 25, .9, 0], [5, 45, 1.2, 0], u); lean = mix(-.15, .4, u); }
    else if (st === S.STUN || st === S.HELD) { R = [95 + Math.sin(t * 22) * 14, 30, .55, 0]; L = [-95 + Math.cos(t * 22) * 14, 30, .55, 0]; if (P.two) R = [idR[0] + 30, 30, .55, 0]; }
    else if (st === S.DASH) { R = c === 3 ? [130, -20, .6, 0] : [140, -14, .5, 0]; L = [-130, -20, .6, 0]; lean = .62; }
    else if (cheer) { const u = Math.sin(t * 7); R = [40, 80 + u * 8, .75, 0]; L = [-40, 74 - u * 8, .7, 0]; }
    else { const b = Math.sin(t * 2.6) * 3; R = [idR[0], idR[1] + b, idR[2], idR[3]]; L = idL ? [idL[0], idL[1] - b, idL[2], idL[3]] : null; if (f.gr && sp > 1) { const s = Math.sin(this.ph) * 22; if (idL) { R[0] += s; L[0] += s; } else R[0] += s * .4; } if (!f.gr) { if (idL) { R[1] += 34; L[1] += 34; } lean = -.05; } }
    // 부드럽게 잇기
    const k = snap ? 1 : 1 - Math.exp(-dt * 22); this.cur = mixP(this.cur, R, k); if (L) this.curL = mixP(this.curL, L, k); this.big += (big - this.big) * (snap ? 1 : k);
    this.place(this.hR, this.cur, tw); if (P.two) { this.hL.position.copy(this.hR.position).addScaledVector(_y, .42); this.hL.quaternion.copy(this.hR.quaternion); } else this.place(this.hL, this.curL, tw);
    if (c === 3) { this.hR.scale.setScalar(this.big); }
    if (this.wR) { const ws = (f.ult ? 1.35 : 1) * (st === S.CHARGE || st === S.HEAVY ? 1 + .22 * f.charge / CHARGE_MAX : 1) * (c === 1 ? this.big : 1); this.wR.scale.setScalar(ws); if (this.wL) this.wL.scale.setScalar(ws); this.wR.visible = !f.noWeapon; }
    // 다리
    const target = f.gr && (st === S.FREE || st === S.CHARGE) ? Math.min(1, sp / 6) : 0; this.run += (target - this.run) * (1 - Math.exp(-dt * 14)); this.ph += sp * dt * 2.15; const r = this.run, ph = this.ph, fx = c === 1 ? .22 : c === 3 ? .19 : .15;
    for (const [m, s] of [[this.fR, 1], [this.fL, -1]]) { const a = ph + (s > 0 ? 0 : Math.PI); let y = .1 + Math.max(0, Math.cos(a)) * .26 * r, z = Math.sin(a) * .36 * r, rx = -Math.cos(a) * .5 * r; if (!f.gr) { y = s > 0 ? .2 : .06; z = s > 0 ? .13 : -.14; rx = s > 0 ? .1 : .7; } if (st === S.LIGHT || st === S.HEAVY || st === S.CHARGE) { z += s > 0 ? -.2 : .2; } m.position.set(-s * fx, y, z); m.rotation.x = rx; }
    // 몸
    const land = f.gr && !this.lastGr; if (land) this.sqv = -5.5; if (!f.gr && this.lastGr && f.vy > 3) this.sqv = 4.5; this.lastGr = f.gr; const h = Math.min(dt, .033); this.sqv += (-this.sq * 260 - this.sqv * 17) * h; this.sq += this.sqv * h; const sq = Math.max(-.32, Math.min(.3, this.sq)) - crouch;
    this.body.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5); const breathe = Math.sin(t * 2.6) * .012; this.torso.position.y = breathe + Math.abs(Math.sin(ph)) * .05 * r; this.head.position.y = [1.2, 1.28, 1.16, 1.2][c] + breathe * 1.6 + Math.abs(Math.sin(ph + .4)) * .06 * r; this.torso.rotation.y = tw; this.torso.rotation.x = 0; this.head.rotation.y = tw * .3; this.head.rotation.x = -lean * .5; this.neck.position.y = this.torso.position.y + (c === 1 ? .93 : .87);
    let tx = lean + r * .12, ty = 0; const vv = Math.hypot(sp, f.vy);
    if (st === S.STUN && !f.lag) this.tum += dt * Math.min(20, 3 + vv * .8); else if (st !== S.STUN) this.tum = 0; if (st === S.STUN) { this.body.rotation.set(-this.tum, 0, 0); this.body.position.y = .7 - .7 * Math.cos(this.tum); this.body.position.z = -.7 * -Math.sin(this.tum); if (f.lag) this.body.position.x = Math.sin(t * 90) * .09; else this.body.position.x = 0; }
    else { this.body.position.set(0, 0, 0); this.body.rotation.set(tx + over * .2, spin * D, 0); }
    this.root.position.set(f.x, f.y, f.z); this.root.rotation.y = f.yaw;
    // 피격 섬광 / 상태 색
    this.fl = Math.max(0, this.fl - dt * 7); let fv = this.fl * .8, tint = '#ffffff'; if (st === S.CHARGE && f.charge >= CHARGE_MAX) { fv = Math.max(fv, .25 + .25 * Math.sin(t * 40)); tint = '#ffd35a'; } else if (f.pow) { fv = Math.max(fv, .12 + .1 * Math.sin(t * 12)); tint = '#ff7a3c'; } else if (f.ult) { fv = Math.max(fv, .1 + .08 * Math.sin(t * 14)); tint = '#ff3b3b'; }
    this.u.uFlash.value = fv; this.u.uTint.value.set(tint); this.root.visible = !(f.inv && st !== S.DASH && st !== S.ULT && Math.sin(t * 34) > .45);
    this.root.updateMatrixWorld(true); this.stepScarf(dt, f);
    const w = this.wR || this.hR; if (c === 0) { this.tip.set(0, 1.3, .95); this.base.set(0, 1.3, .2); } else if (c === 1) { this.tip.set(0, 1.45, 0); this.base.set(0, .85, 0); } else if (c === 2) { this.tip.set(0, 1.2, 0); this.base.set(0, .3, 0); } else { this.tip.set(0, .25, 0); this.base.set(0, -.25, 0); }
    if (this.wL || c === 3) { this.tip2.copy(this.tip); this.base2.copy(this.base); const l = this.wL || this.hL; l.localToWorld(this.tip2); l.localToWorld(this.base2); } w.localToWorld(this.tip); w.localToWorld(this.base);
  }
  stepScarf(dt, f) {
    const P = this.sP; _p.set(0, .86, -.2); this.body.localToWorld(_p); if (!this.sInit || P[0].distanceToSquared(_p) > 9) { P.forEach((q, i) => q.copy(_p).setY(_p.y - i * .02)); this.sInit = true; }
    P[0].copy(_p); const seg = .16, s = Math.sin(f.yaw), c = Math.cos(f.yaw); for (let i = 1; i < this.sN; i++) { const q = P[i]; q.y -= dt * 2.2; q.x += (-s * 1.7 + Math.sin(this.t * 5 + i) * .5) * dt; q.z += (-c * 1.7 + Math.cos(this.t * 4 + i) * .5) * dt; q.y += Math.sin(this.t * 7 - i * .9) * dt * .7; _x.subVectors(q, P[i - 1]); const l = _x.length() || 1; q.copy(P[i - 1]).addScaledVector(_x, seg / l); if (q.y < f.y + .1 && f.gr) q.y = f.y + .1; }
    const a = this.scarf.geometry.attributes.position; for (let i = 0; i < this.sN; i++) { const w = .1 + i * .012, q = P[i]; const px = c * w * .45, pz = -s * w * .45; a.setXYZ(i * 2, q.x - px, q.y + w * .8, q.z - pz); a.setXYZ(i * 2 + 1, q.x + px, q.y - w * .8, q.z + pz); } a.needsUpdate = true; this.scarf.geometry.computeVertexNormals(); this.scarf.visible = this.root.visible;
  }
  dispose() { this.geos.forEach(g => g.dispose()); this.mat.dispose(); this.scarf.geometry.dispose(); this.scarf.material.dispose(); this.neck.geometry.dispose(); this.neck.material.dispose(); this.root.removeFromParent(); this.scarf.removeFromParent(); }
}
export function projMesh(k, c) {
  if (k === 0) return new T3.Mesh(part([...scythe('#ffe2d8', '#6b4a35').map(a => { a[5] = (a[5] || 0) + .25; return a; })]).translate(0, -.6, 0), toon());
  if (k === 1) return new T3.Mesh(part([[rb(2.5, 2.4, 2.5, .6), '#e2432f', , , , .35], [rb(2.6, .5, 1.1, .2), '#f7d9d0', [0, .7, .75], , , .3], [cyl(.8, 1.1, 1.2), DARK, [0, 0, -1.6], [90, 0, 0]], [cone(.8, 1.8), '#ffd35a', [0, 0, -2.9], [-90, 0, 0], , 2]]), toon());
  const g = crescent(1.9, .55, 150 * D, 30 * D, .06); g.rotateX(-90 * D); g.rotateY(180 * D); g.translate(0, 0, -1); const g2 = part([[g, '#ff5a4a', , , , 1.6]]); g2.rotateY(Math.PI); return new T3.Mesh(g2, toon());
}
