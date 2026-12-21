// 3D 화면 담당. 규칙은 모르고, 시키는 대로 보드·말·주사위·건물을 그리기만 한다.
import * as T from './vendor/three.js';

const G = self.Engine;
export const COLORS = ['#e5484d', '#2f74e0', '#27a05a', '#e79a10'];
const FONT = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
const INK = '#1d2b45', CREAM = '#fff8ea';
const UP = new T.Vector3(0, 1, 0);

// ── 재료와 도형은 돌려 쓴다 (태블릿 메모리 절약) ──
const mats = new Map(), geos = new Map(), ids = new Map();
const mat = (c) => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
const geo = (C, ...a) => { if (!ids.has(C)) ids.set(C, ids.size); const k = ids.get(C) + ':' + a.join(); if (!geos.has(k)) geos.set(k, new C(...a)); return geos.get(k); };
function mesh(g, c, x, y, z) { const m = new T.Mesh(g, typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
const box = (w, h, d, c, x = 0, y = 0, z = 0) => mesh(geo(T.BoxGeometry, w, h, d), c, x, y + h / 2, z);
const cyl = (r1, r2, h, c, x = 0, y = 0, z = 0, s = 14) => mesh(geo(T.CylinderGeometry, r1, r2, h, s), c, x, y + h / 2, z);
const cone = (r, h, c, x = 0, y = 0, z = 0, s = 14) => mesh(geo(T.ConeGeometry, r, h, s), c, x, y + h / 2, z);
const ball = (r, c, x = 0, y = 0, z = 0) => mesh(geo(T.SphereGeometry, r, 16, 12), c, x, y, z);
const pyr = (r, h, c, x, y, z) => { const m = cone(r, h, c, x, y, z, 4); m.rotation.y = Math.PI / 4; return m; };
const group = (...a) => { const g = new T.Group(); a.flat().forEach((m) => g.add(m)); return g; };
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ── 도시별 랜드마크 (폭 0.86, 깊이 0.7 안에 들어가게) ──
const LAND = {
  마닐라: () => group(box(0.5, 0.45, 0.4, '#e9d9b8'), box(0.18, 0.8, 0.2, '#d9c59a', -0.3, 0, 0.1), box(0.18, 0.8, 0.2, '#d9c59a', 0.3, 0, 0.1), pyr(0.15, 0.22, '#b4553f', -0.3, 0.8, 0.1), pyr(0.15, 0.22, '#b4553f', 0.3, 0.8, 0.1), pyr(0.3, 0.25, '#b4553f', 0, 0.45, 0.05)),
  하노이: () => group(cyl(0.09, 0.09, 0.4, '#8a6a4a'), box(0.5, 0.26, 0.42, '#b7332e', 0, 0.4), pyr(0.48, 0.24, '#5a4a3a', 0, 0.66, 0), box(0.24, 0.14, 0.2, '#b7332e', 0, 0.82), pyr(0.26, 0.2, '#5a4a3a', 0, 0.96, 0)),
  카이로: () => group(pyr(0.42, 0.75, '#e2bd6a', -0.08, 0, -0.05), pyr(0.22, 0.38, '#d3aa55', 0.3, 0, 0.17)),
  이스탄불: () => group(box(0.52, 0.32, 0.46, '#dfe3e6'), ball(0.24, '#6d8fae', 0, 0.36, 0), cone(0.03, 0.14, '#e8b93c', 0, 0.58, 0), each(4, (i) => { const x = i % 2 ? 0.36 : -0.36, z = i > 1 ? 0.26 : -0.26; return [cyl(0.035, 0.045, 0.8, '#eef0ee', x, 0, z, 8), cone(0.05, 0.18, '#6d8fae', x, 0.8, z, 8)]; }).flat()),
  아테네: () => { const roof = cyl(0.33, 0.33, 0.52, '#efe6d2', 0, 0, 0, 3); roof.rotation.set(Math.PI / 2, 0, 0); roof.rotation.y = Math.PI; roof.scale.set(1.35, 1, 0.42); roof.position.set(0, 0.72, 0); return group(box(0.86, 0.08, 0.62, '#e6dcc4'), each(5, (i) => [cyl(0.045, 0.05, 0.48, '#f6efdf', -0.34 + i * 0.17, 0.08, 0.22, 8), cyl(0.045, 0.05, 0.48, '#f6efdf', -0.34 + i * 0.17, 0.08, -0.22, 8)]).flat(), box(0.82, 0.08, 0.56, '#efe6d2', 0, 0.56), roof); },
  싱가포르: () => group(each(3, (i) => box(0.16, 0.8, 0.28, '#9fc3d6', -0.29 + i * 0.29)), box(0.88, 0.07, 0.3, '#f3efe4', 0, 0.8), box(0.7, 0.03, 0.2, '#4fb07b', 0, 0.87)),
  방콕: () => group(cyl(0.28, 0.36, 0.2, '#f0e6cf'), cyl(0.12, 0.24, 0.3, '#e8b430', 0, 0.2), cone(0.12, 0.62, '#e8b430', 0, 0.5), each(4, (i) => cone(0.07, 0.42, '#d99a22', i % 2 ? 0.32 : -0.32, 0, i > 1 ? 0.24 : -0.24, 8))),
  베이징: () => group(cyl(0.38, 0.4, 0.08, '#f1ead8'), each(3, (i) => [cyl(0.27 - i * 0.07, 0.27 - i * 0.07, 0.2, '#c23b32', 0, 0.08 + i * 0.27, 0), cyl(0.12 - i * 0.04, 0.37 - i * 0.09, 0.1, '#2f5fb0', 0, 0.26 + i * 0.27, 0)]).flat(), ball(0.05, '#e8b430', 0, 0.95, 0)),
  타이베이: () => group(box(0.36, 0.2, 0.36, '#5fa39a'), each(6, (i) => { const m = cyl(0.23, 0.16, 0.15, '#79c2b5', 0, 0.2 + i * 0.15, 0, 4); m.rotation.y = Math.PI / 4; return m; }), cone(0.04, 0.32, '#dfe9e6', 0, 1.1, 0)),
  상하이: () => group(each(3, (i) => { const a = (i * Math.PI * 2) / 3; return cyl(0.03, 0.05, 0.75, '#c9ccd6', Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13, 6); }), ball(0.2, '#d24f7f', 0, 0.34, 0), ball(0.13, '#d24f7f', 0, 0.78, 0), cyl(0.03, 0.05, 0.4, '#c9ccd6', 0, 0.85, 0, 6), ball(0.05, '#d24f7f', 0, 1.15, 0), cone(0.02, 0.2, '#c9ccd6', 0, 1.18, 0)),
  리스본: () => group(box(0.7, 0.24, 0.56, '#e9dcc0'), box(0.36, 0.72, 0.34, '#f3e8cf', -0.08, 0.1, -0.05), box(0.44, 0.08, 0.42, '#e2d2ae', -0.08, 0.76, -0.05), box(0.24, 0.16, 0.22, '#f3e8cf', -0.08, 0.84, -0.05), each(4, (i) => cone(0.05, 0.12, '#c96f4a', (i % 2 ? 0.1 : -0.26), 0.84, (i > 1 ? 0.12 : -0.22), 8))),
  마드리드: () => group(each(4, (i) => box(0.12, 0.5, 0.3, '#dcd3c4', -0.36 + i * 0.24)), box(0.88, 0.14, 0.34, '#ece5d8', 0, 0.5), box(0.34, 0.16, 0.3, '#dcd3c4', 0, 0.64), box(0.26, 0.08, 0.24, '#ece5d8', 0, 0.8)),
  시드니: () => group(box(0.88, 0.12, 0.6, '#c9a58b'), each(5, (i) => { const m = cone([0.22, 0.27, 0.22, 0.15, 0.17][i], [0.5, 0.62, 0.48, 0.34, 0.38][i], '#fbfbf6', [-0.26, -0.04, 0.17, 0.33, -0.36][i], 0.1, i > 3 ? 0.16 : 0, 20); m.scale.z = 0.62; m.rotation.z = -0.42; return m; })),
  베를린: () => group(box(0.84, 0.06, 0.4, '#d8c9a6'), each(6, (i) => box(0.07, 0.48, 0.3, '#e6d8b6', -0.36 + i * 0.144, 0.06)), box(0.84, 0.14, 0.36, '#d8c9a6', 0, 0.54), box(0.4, 0.08, 0.3, '#e6d8b6', 0, 0.68), box(0.24, 0.14, 0.12, '#4f8f7c', 0, 0.76), ball(0.05, '#4f8f7c', 0, 0.95, 0)),
  로마: () => group(each(3, (i) => mesh(geo(T.CylinderGeometry, 0.4 - i * 0.02, 0.41 - i * 0.02, 0.19, 24, 1, true), new T.MeshLambertMaterial({ color: ['#c99b6a', '#d8ae7e', '#e4c094'][i], side: T.DoubleSide }), 0, 0.1 + i * 0.19, 0)), cyl(0.3, 0.3, 0.04, '#b98a5a'), each(8, (i) => { const a = (i * Math.PI) / 4; return box(0.07, 0.1, 0.07, '#6d4a30', Math.cos(a) * 0.38, 0.06, Math.sin(a) * 0.38); })),
  런던: () => { const f = [[0, 0.13, 0], [0.13, 0, Math.PI / 2]].map(([x, z, r]) => { const m = mesh(geo(T.CircleGeometry, 0.09, 18), '#ffffff', x, 0.82, z); m.position.x *= 1.02; m.position.z *= 1.02; m.rotation.y = r; return m; }); return group(box(0.8, 0.26, 0.3, '#c9a56a', 0, 0, -0.08), box(0.25, 0.96, 0.25, '#d9b87c'), f, box(0.3, 0.05, 0.3, '#c9a56a', 0, 0.96), pyr(0.2, 0.34, '#4c5a63', 0, 1.0, 0)); },
  파리: () => { const legs = each(4, (i) => { const x = i % 2 ? 1 : -1, z = i > 1 ? 1 : -1; const m = box(0.09, 0.5, 0.09, '#8a6748', x * 0.21, 0, z * 0.21); m.rotation.set(-z * 0.34, 0, x * 0.34); return m; }); const s = cyl(0.03, 0.13, 0.72, '#9a7653', 0, 0.5, 0, 4); s.rotation.y = Math.PI / 4; return group(legs, box(0.36, 0.05, 0.36, '#6f5138', 0, 0.44), s, box(0.14, 0.04, 0.14, '#6f5138', 0, 0.84), cone(0.02, 0.18, '#6f5138', 0, 1.2, 0)); },
  도쿄: () => { const a = cyl(0.12, 0.34, 0.5, '#e2502f', 0, 0, 0, 4), b = cyl(0.03, 0.12, 0.55, '#e2502f', 0, 0.58, 0, 4); a.rotation.y = b.rotation.y = Math.PI / 4; return group(a, box(0.24, 0.09, 0.24, '#fbf6ec', 0, 0.5), b, box(0.11, 0.06, 0.11, '#fbf6ec', 0, 0.86), cone(0.02, 0.26, '#fbf6ec', 0, 1.12, 0)); },
  뉴욕: () => group(box(0.5, 0.32, 0.44, '#a9b3bf'), box(0.36, 0.42, 0.32, '#b9c3ce', 0, 0.32), box(0.24, 0.26, 0.22, '#c9d2db', 0, 0.74), box(0.12, 0.1, 0.12, '#a9b3bf', 0, 1.0), cone(0.025, 0.32, '#e7ecef', 0, 1.1, 0), box(0.16, 0.5, 0.18, '#8794a3', 0.34, 0, 0.12)),
  서울: () => { const h = ball(0.4, '#6cab5c', 0, 0, 0); h.scale.y = 0.7; return group(h, cyl(0.05, 0.08, 0.55, '#eef0f2', 0, 0.24), cyl(0.15, 0.1, 0.1, '#dfe4e8', 0, 0.76), cyl(0.15, 0.15, 0.06, '#4b7be5', 0, 0.86), cyl(0.09, 0.15, 0.06, '#eef0f2', 0, 0.92), cone(0.03, 0.4, '#e5484d', 0, 0.98, 0)); },
};
const palm = (x, z, s = 1) => { const t = cyl(0.03, 0.045, 0.45, '#a87b4f', 0, 0, 0, 6); const g = group(t, each(5, (i) => { const m = box(0.3, 0.025, 0.09, '#3f9d57', 0.13, 0.42, 0); const h = new T.Group(); m.rotation.z = -0.45; h.add(m); h.rotation.y = i * 1.257; return h; })); g.position.set(x, 0, z); g.scale.setScalar(s); return g; };
const DECO = {
  제주도: () => { const h = cone(0.4, 0.36, '#7dbb63'); const o = each(3, (i) => group(ball(0.09, '#3f8f4b', 0, 0.13, 0), ball(0.03, '#f08a24', 0.06, 0.16, 0.06))); o.forEach((g, i) => g.position.set(-0.32 + i * 0.32, 0, 0.27)); return group(h, o); },
  발리: () => group(palm(-0.24, 0.05), palm(0.26, -0.1, 0.85), box(0.12, 0.34, 0.14, '#a5705a', -0.03, 0, 0.1), box(0.12, 0.24, 0.14, '#a5705a', 0.12, 0, 0.1)),
  하와이: () => group(cone(0.3, 0.42, '#8a5a44', -0.12, 0, -0.08), ball(0.09, '#ef6a3a', -0.12, 0.4, -0.08), palm(0.26, 0.1)),
  산토리니: () => { const f = (x, z, s) => { const g = group(box(0.26, 0.22, 0.26, '#ffffff'), ball(0.12, '#2f74e0', 0, 0.24, 0)); g.position.set(x, 0, z); g.scale.setScalar(s); return g; }; return group(f(-0.2, 0, 1.15), f(0.2, 0.08, 0.9), box(0.3, 0.12, 0.2, '#f1f4f6', 0.1, 0, -0.2)); },
};

// 좌석별 말. 같은 몸통에 모자/귀만 다르게 해서 색을 못 구분해도 알아볼 수 있다
function makePawn(i) {
  const c = COLORS[i], g = group(cyl(0.15, 0.19, 0.08, INK), cyl(0.09, 0.17, 0.26, c, 0, 0.08), ball(0.16, c, 0, 0.46, 0));
  const face = (x) => ball(0.025, '#1b1b22', x, 0, 0.145), f = group(face(-0.055), face(0.055)); f.position.y = 0.48; f.rotation.y = Math.PI / 4; g.add(f);
  const h = new T.Group(); h.rotation.y = Math.PI / 4; h.position.y = 0.46; g.add(h);
  if (i === 0) h.add(ball(0.065, c, -0.12, 0.13, 0), ball(0.065, c, 0.12, 0.13, 0));                                        // 곰 귀
  if (i === 1) { const e = (x) => { const m = ball(0.05, c, x, 0.24, 0); m.scale.y = 2.6; return m; }; h.add(e(-0.07), e(0.07)); }  // 토끼 귀
  if (i === 2) h.add(cone(0.06, 0.15, c, -0.1, 0.09, 0, 4), cone(0.06, 0.15, c, 0.1, 0.09, 0, 4));                          // 고양이 귀
  if (i === 3) h.add(cyl(0.17, 0.17, 0.03, '#fff3cf', 0, 0.1), cyl(0.1, 0.11, 0.13, '#fff3cf', 0, 0.12));                    // 탐험가 모자
  return g;
}

const TW = 1, TD = 1.6, MID = 4.3, TOP = 0.3;
function tilePos(i) {
  const s = i >> 3, k = i % 8, v = 4 - k;
  if (!k) return [[MID, MID], [-MID, MID], [-MID, -MID], [MID, -MID]][s];
  return [[v, MID], [-MID, v], [-v, -MID], [MID, -v]][s];
}
const isSide = (i) => i % 8 !== 0 && (i >> 3) % 2 === 1;
const money = (n) => n.toLocaleString('ko-KR') + '만';

export const clock = { speed: 1 };
export const sleep = (ms) => new Promise((r) => setTimeout(r, document.hidden ? 0 : ms / clock.speed));
const ease = { out: (t) => 1 - (1 - t) ** 3, io: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };

export class World {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = T.SRGBColorSpace;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene();
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.dir = new T.Vector3(1, 1.22, 1).normalize();
    this.view = { x: 0, z: 0, zoom: 1 }; this.goal = { x: 0, z: 0, zoom: 1 };
    this.inset = { t: 0, r: 0, b: 0, l: 0 };
    this.tweens = new Set(); this.pulse = []; this.pawns = []; this.onTile = null; this.fest = null;
    this.scene.add(new T.HemisphereLight('#ffffff', '#b9a98c', 2.1));
    const sun = new T.DirectionalLight('#fff3dc', 2.2); sun.position.set(-3, 12, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 8.5, bottom: -8.5, near: 1, far: 30 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.board(); this.makeDice(); this.input(canvas);
    addEventListener('resize', () => this.resize());
    this.resize();
    const loop = (now) => { requestAnimationFrame(loop); if (!this.paused) this.frame(now); };
    requestAnimationFrame(loop);
  }

  // ── 보드 ──
  board() {
    this.scene.add(box(10.7, 0.34, 10.7, '#27395c', 0, -0.36, 0), box(10.9, 0.1, 10.9, '#e9b949', 0, -0.44, 0));
    // 가운데 바다
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    const gr = x.createRadialGradient(512, 512, 60, 512, 512, 720); gr.addColorStop(0, '#7fd6d8'); gr.addColorStop(1, '#3c9fb8'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 1024);
    x.translate(512, 512); x.rotate(-Math.PI / 4);
    x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 4;
    for (let r = 130; r < 720; r += 95) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    for (let i = 0; i < 16; i++) { x.save(); x.rotate((i * Math.PI) / 8); x.beginPath(); x.moveTo(130, 0); x.lineTo(720, 0); x.stroke(); x.restore(); }
    for (let i = 0; i < 8; i++) { x.save(); x.rotate((i * Math.PI) / 4); const L = i % 2 ? 215 : 330; x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(0, -L); x.lineTo(34, -46); x.lineTo(0, 0); x.fill(); x.fillStyle = 'rgba(29,43,69,.22)'; x.beginPath(); x.moveTo(0, -L); x.lineTo(-34, -46); x.lineTo(0, 0); x.fill(); x.restore(); }
    x.textAlign = 'center'; x.lineJoin = 'round'; x.scale(1, 1.3);
    x.font = `900 112px ${FONT}`; x.lineWidth = 26; x.strokeStyle = INK; x.strokeText('주사위 세계일주', 0, 268); x.fillStyle = '#ffd85e'; x.fillText('주사위 세계일주', 0, 268);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const sea = new T.Mesh(new T.PlaneGeometry(6.96, 6.96), new T.MeshLambertMaterial({ map: tex })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.02; sea.receiveShadow = true; this.scene.add(sea);

    this.tiles = G.BOARD.map((t, i) => {
      const corner = i % 8 === 0, w = corner ? TD : TW, g = new T.Group(), [px, pz] = tilePos(i);
      g.position.set(px, 0, pz); if (isSide(i)) g.rotation.y = Math.PI / 2;
      const cv = document.createElement('canvas'); cv.width = corner ? 320 : 200; cv.height = 320;
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
      const side = new T.MeshLambertMaterial({ color: '#dccfb2' });
      const body = new T.Mesh(geo(T.BoxGeometry, w - 0.04, TOP, TD - 0.04), [side, side, new T.MeshLambertMaterial({ map: tx }), side, side, side]);
      body.position.y = TOP / 2; body.receiveShadow = true; body.castShadow = true; body.userData.tile = i; g.add(body);
      const stuff = new T.Group(); stuff.position.set(0, TOP, -0.38); g.add(stuff);
      if (DECO[t.name]) stuff.add(DECO[t.name]());
      if (corner) stuff.add(this.cornerDeco(i));
      this.scene.add(g);
      return { g, body, cv, tx, side, stuff, key: '', built: '', w };
    });
  }
  cornerDeco(i) {
    if (i === 0) { const f = group(cyl(0.03, 0.03, 0.9, INK, -0.3, 0, 0, 8), box(0.5, 0.28, 0.03, '#e5484d', -0.04, 0.6, 0)); return f; }
    if (i === 8) { const s = ball(0.5, '#f1d596', 0, 0, 0); s.scale.y = 0.35; const p = palm(0.05, 0, 1.5); p.position.y = 0.12; return group(s, p); }
    if (i === 16) { const w = new T.Group(); w.position.y = 0.62; w.add(mesh(new T.TorusGeometry(0.45, 0.03, 8, 28), '#e5484d', 0, 0, 0), each(8, (k) => { const a = (k * Math.PI) / 4, m = box(0.02, 0.9, 0.02, '#fff8ea', 0, -0.45, 0), h = new T.Group(); if (k > 3) h.add(m); h.rotation.z = a; h.add(ball(0.07, COLORS[k % 4], 0, 0.45, 0)); return h; }).reduce((g, m) => (g.add(m), g), new T.Group())); const l = (s) => { const m = box(0.05, 0.7, 0.05, INK, s * 0.17, 0, 0); m.rotation.z = s * 0.28; return m; }; this.wheel = w; const o = group(l(1), l(-1), w); o.rotation.y = Math.PI / 4; return o; }
    const p = group(cyl(0.1, 0.1, 0.8, '#ffffff', 0, -0.4, 0), cone(0.1, 0.2, '#e5484d', 0, 0.4, 0), box(1.0, 0.24, 0.04, '#2f74e0', 0, -0.05, 0), box(0.4, 0.14, 0.04, '#2f74e0', 0, -0.4, 0), box(0.04, 0.16, 0.26, '#e5484d', 0, -0.4, 0.12));
    p.rotation.set(-1.25, 0, 0.75, 'ZXY'); p.position.y = 0.55; this.plane = p; return group(p, cyl(0.03, 0.05, 0.5, '#b8c2cc'));
  }

  // 칸 윗면 그리기: 뒤쪽 절반은 건물 자리, 앞쪽 절반은 글자
  label(i, S) {
    const t = this.tiles[i], B = G.BOARD[i], q = S.props[i], n = q && q.owner >= 0 ? G.toll(S, i) : 0, fest = S.fest && S.fest.tile === i ? S.fest.mult : 0;
    const key = q ? [q.owner, n, fest, q.dark > 0].join() : 'x';
    if (t.key === key) return; t.key = key;
    const x = t.cv.getContext('2d'), W = t.cv.width, H = 320, col = B.g ? G.GROUPS[B.g].color : { tour: '#f6cf63', chance: '#7a5bd0', tax: '#5b6b80' }[B.kind] || '#f3e3bd';
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = CREAM; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
    const txt = (s, y, size, c, max = W - 14) => { x.font = `900 ${size}px ${FONT}`; const m = x.measureText(s).width; if (m > max) x.font = `900 ${Math.floor((size * max) / m)}px ${FONT}`; x.fillStyle = c; x.fillText(s, W / 2, y); };
    if (i % 8 === 0) {
      x.fillStyle = ['#ffd9a0', '#9fdde3', '#ffc3d3', '#bcd4ff'][i / 8]; x.fillRect(0, 0, W, H);
      txt(B.name, 236, 62, INK); txt(['지나가면 +150만', '최대 3턴 쉬기', '통행료 2배', '원하는 곳으로'][i / 8], 288, 30, INK);
    } else {
      x.fillStyle = col; x.fillRect(0, 0, W, 166);
      if (B.kind === 'chance') txt('?', 88, 150, '#ffe27a');
      if (B.kind === 'tax') txt('10%', 88, 72, '#ffffff');
      if (q && q.dark > 0) { x.fillStyle = 'rgba(20,24,40,.72)'; x.fillRect(0, 0, W, 166); }
      const o = q && q.owner >= 0;
      if (o) { x.fillStyle = COLORS[q.owner]; x.fillRect(0, 166, W, 154); }
      txt(B.name, 214, 50, o ? '#fff' : INK);
      if (q) txt(o ? money(n) : money(B.price), 274, 42, o ? '#fff' : '#7b6a4c'); else txt(B.kind === 'chance' ? '카드 뽑기' : '땅값의 10%', 274, 32, '#7b6a4c');
      if (fest) { x.fillStyle = '#e0327a'; x.beginPath(); x.arc(W - 36, 40, 32, 0, 7); x.fill(); x.font = `900 34px ${FONT}`; x.fillStyle = '#fff'; x.fillText('x' + fest, W - 36, 42); }
    }
    x.strokeStyle = 'rgba(29,43,69,.35)'; x.lineWidth = 5; x.strokeRect(0, 0, W, H);
    t.tx.needsUpdate = true;
    t.side.color.set(q && q.owner >= 0 ? COLORS[q.owner] : '#dccfb2');
  }
  buildings(i, S, anim) {
    const t = this.tiles[i], q = S.props[i];
    if (!q || G.BOARD[i].kind !== 'city') return;
    const key = q.owner + ':' + q.b.join(); if (t.built === key) return;
    const old = t.built.split(':'), had = old[0] === String(q.owner) ? (old[1] || '').split(',') : []; t.built = key;
    t.stuff.clear();
    if (q.owner < 0) return;
    const c = COLORS[q.owner], add = (k, m) => { t.stuff.add(m); if (anim && !had.includes(k)) this.tween(450, (e) => m.scale.setScalar(Math.max(0.01, ease.back(e)))); };
    if (q.b.includes('landmark')) { const m = LAND[G.BOARD[i].name](); m.add(box(0.92, 0.05, 0.74, c)); add('landmark', m); return; }
    const win = '#7fa3c4';
    if (q.b.includes('villa')) { const m = group(box(0.22, 0.17, 0.24, CREAM), pyr(0.19, 0.15, c, 0, 0.17, 0), box(0.06, 0.09, 0.01, '#8a5a3a', 0, 0, 0.123)); m.position.set(-0.32, 0, 0.12); add('villa', m); }
    if (q.b.includes('bldg')) { const m = group(box(0.25, 0.46, 0.26, '#e8edf2'), each(3, (k) => box(0.255, 0.05, 0.265, win, 0, 0.09 + k * 0.13, 0)), box(0.28, 0.05, 0.29, c, 0, 0.46)); m.position.set(-0.01, 0, 0.0); add('bldg', m); }
    if (q.b.includes('hotel')) { const m = group(box(0.27, 0.74, 0.3, c), each(5, (k) => box(0.275, 0.045, 0.305, '#fff3cf', 0, 0.1 + k * 0.125, 0)), box(0.31, 0.05, 0.34, INK, 0, 0.74), ball(0.05, '#ffd85e', 0, 0.84, 0)); m.position.set(0.32, 0, -0.1); add('hotel', m); }
  }
  sync(S, anim) {
    for (let i = 0; i < G.N; i++) { this.label(i, S); this.buildings(i, S, anim); }
    S.players.forEach((q, i) => {
      if (!this.pawns[i]) { const g = makePawn(i); this.scene.add(g); this.pawns[i] = g; g.userData.pos = -1; }
      this.pawns[i].visible = q.alive;
      if (!anim) { this.pawns[i].userData.pos = q.pos; }
    });
    if (!anim) this.settle();
  }
  reset() { this.pawns.forEach((p) => this.scene.remove(p)); this.pawns = []; this.tiles.forEach((t) => { t.key = ''; t.built = ''; }); this.tiles.forEach((t, i) => { if (G.BOARD[i].kind === 'city') t.stuff.clear(); }); this.mark([]); this.dice.forEach((d) => (d.visible = false)); }

  // 말이 서는 자리. 같은 칸에 여럿이면 나란히
  spot(tile, slot, n) {
    const o = n < 2 ? [0, 0] : [[-0.24, 0.1], [0.24, 0.1], [-0.24, -0.26], [0.24, -0.26]][slot], v = new T.Vector3(o[0], TOP, 0.34 + o[1]);
    return v.applyAxisAngle(UP, this.tiles[tile].g.rotation.y).add(this.tiles[tile].g.position);
  }
  settle(ms = 0) {
    const by = {}; this.pawns.forEach((p, i) => { if (p.visible) (by[p.userData.pos] = by[p.userData.pos] || []).push(i); });
    return Promise.all(Object.entries(by).flatMap(([t, a]) => a.map((i, k) => {
      const to = this.spot(+t, k, a.length), p = this.pawns[i], from = p.position.clone();
      if (!ms) { p.position.copy(to); return null; }
      return from.distanceTo(to) < 0.01 ? null : this.tween(ms, (e) => p.position.lerpVectors(from, to, ease.io(e)));
    })));
  }
  async move(p, from, steps, onStep) {
    const m = this.pawns[p], d = Math.sign(steps), ms = (Math.abs(steps) > 12 ? 90 : 190);
    for (let k = 1; k <= Math.abs(steps); k++) {
      const t = (from + d * k + G.N * 2) % G.N, a = m.position.clone(), b = this.spot(t, 0, 1);
      m.userData.pos = t;
      this.look(t, 1.45);
      await this.tween(ms, (e) => { m.position.lerpVectors(a, b, e); m.position.y += Math.sin(e * Math.PI) * 0.42; });
      onStep && onStep(t);
    }
    await this.settle(140);
  }
  async fly(p, to) {
    const m = this.pawns[p], a = m.position.clone(), b = this.spot(to, 0, 1); m.userData.pos = to;
    await this.tween(850, (e) => { m.position.lerpVectors(a, b, ease.io(e)); m.position.y += Math.sin(e * Math.PI) * 3; m.rotation.y = e * Math.PI * 4; });
    m.rotation.y = 0; await this.settle(120);
  }

  // ── 주사위 ──
  makeDice() {
    const face = (n) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e8dfcd'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fffdf7'; x.beginPath(); x.roundRect(4, 4, 120, 120, 22); x.fill(); x.fillStyle = n === 1 ? '#e5484d' : INK; const P = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }[n]; P.forEach(([a, b]) => { x.beginPath(); x.arc(32 + a * 32, 32 + b * 32, n === 1 ? 20 : 12, 0, 7); x.fill(); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshLambertMaterial({ map: t }); };
    const m = [3, 4, 1, 6, 2, 5].map(face); // +x -x +y -y +z -z
    this.dice = [0, 1].map(() => { const d = new T.Mesh(geo(T.BoxGeometry, 0.72, 0.72, 0.72), m); d.castShadow = true; d.visible = false; this.scene.add(d); return d; });
  }
  roll(d) {
    const N = { 3: [1, 0, 0], 4: [-1, 0, 0], 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1] };
    this.look(-1);
    return Promise.all(this.dice.map((m, i) => {
      m.visible = true;
      const end = new T.Quaternion().setFromUnitVectors(new T.Vector3(...N[d[i]]), UP).premultiply(new T.Quaternion().setFromAxisAngle(UP, 0.25 + i * 0.9));
      const ax = new T.Vector3(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).normalize(), spin = 13 + Math.random() * 5, q = new T.Quaternion();
      const to = new T.Vector3(i ? 0.75 : -0.35, 0.38, i ? -0.55 : 0.55), fr = new T.Vector3(to.x + 3.2, 0, to.z + 2.6);
      return this.tween(950, (e) => {
        const o = ease.out(e); m.position.lerpVectors(fr, to, o);
        const b = e < 0.45 ? 1 - e / 0.45 : e < 0.78 ? Math.sin(((e - 0.45) / 0.33) * Math.PI) * 0.34 : Math.sin(((e - 0.78) / 0.22) * Math.PI) * 0.1;
        m.position.y = to.y + b * 2.4; m.quaternion.copy(end).premultiply(q.setFromAxisAngle(ax, spin * (1 - o)));
      });
    }));
  }

  // ── 강조 표시와 카메라 ──
  mark(tiles, chosen = []) {
    this.pulse.forEach((m) => { m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); });
    this.pulse = tiles.map((i) => {
      const t = this.tiles[i], on = chosen.includes(i), m = new T.Mesh(new T.PlaneGeometry(t.w + 0.02, TD + 0.02), new T.MeshBasicMaterial({ color: on ? '#ff3d7f' : '#fff27a', transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = TOP + 0.015; m.userData.on = on; t.g.add(m); return m;
    });
  }
  look(tile, zoom = 1) {
    if (tile < 0) { this.goal = { x: 0, z: 0, zoom: 1 }; return; }
    const p = this.tiles[tile].g.position, k = this.follow === false ? 0 : 1;
    this.goal = { x: p.x * 0.8 * k, z: p.z * 0.8 * k, zoom: k ? zoom * (this.w < this.h ? 1.3 : 1) : 1 };
  }
  resize() {
    const c = this.r.domElement; this.w = innerWidth; this.h = innerHeight;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(this.w, this.h, false); c.style.width = '100%'; c.style.height = '100%';
  }
  place() {
    const v = this.view, I = this.inset, w = this.w, h = this.h;
    const u = Math.max(15.4 / Math.max(120, w - I.l - I.r), 11.6 / Math.max(120, h - I.t - I.b)) / v.zoom;
    const dx = ((I.l - I.r) / 2) * u, dy = ((I.b - I.t) / 2) * u; this.unit = u;
    Object.assign(this.cam, { left: (-w * u) / 2 - dx, right: (w * u) / 2 - dx, top: (h * u) / 2 - dy, bottom: (-h * u) / 2 - dy });
    this.cam.position.copy(this.dir).multiplyScalar(40).add(new T.Vector3(v.x, 0.4, v.z)); this.cam.lookAt(v.x, 0.4, v.z); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
  }
  screen(tile) {
    const p = tile < 0 ? new T.Vector3(0, 0.6, 0) : this.tiles[tile].g.position.clone().setY(0.9); p.project(this.cam);
    return [((p.x + 1) / 2) * this.w, ((1 - p.y) / 2) * this.h];
  }
  pawnScreen(i) { const m = this.pawns[i]; if (!m) return this.screen(-1); const p = m.position.clone(); p.y += 0.9; p.project(this.cam); return [((p.x + 1) / 2) * this.w, ((1 - p.y) / 2) * this.h]; }

  tween(ms, f) {
    if (document.hidden || clock.speed > 50) { f(1); return Promise.resolve(); }
    return new Promise((res) => { const o = { t0: performance.now(), ms: ms / clock.speed, f, res }; this.tweens.add(o); });
  }
  frame(now) {
    for (const o of [...this.tweens]) { const e = Math.min(1, Math.max(0, (now - o.t0) / o.ms)); o.f(e); if (e >= 1) { this.tweens.delete(o); o.res(); } }
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000), k = 1 - Math.exp(-dt * 6); this.last = now;
    for (const a of ['x', 'z', 'zoom']) this.view[a] += (this.goal[a] - this.view[a]) * k;
    const s = 0.5 + 0.5 * Math.sin(now / 220); this.pulse.forEach((m) => (m.material.opacity = m.userData.on ? 0.6 : 0.18 + s * 0.38));
    if (this.wheel) this.wheel.rotation.z = now / 2600;
    if (this.plane) this.plane.position.y = 0.55 + Math.sin(now / 700) * 0.05;
    if (this.active >= 0 && this.pawns[this.active]) this.pawns[this.active].scale.setScalar(1.12 + Math.sin(now / 260) * 0.05);
    this.place(); this.r.render(this.scene, this.cam);
    this.after && this.after();
  }
  setActive(i) { this.pawns.forEach((p) => p.scale.setScalar(1)); this.active = i; }

  // ── 손가락 / 마우스: 끌면 이동, 두 손가락·휠이면 확대, 톡 치면 칸 선택 ──
  input(c) {
    const pts = new Map(); let moved = 0, pinch = 0; const ray = new T.Raycaster();
    const clampGoal = () => { const g = this.goal; g.zoom = Math.min(4, Math.max(0.8, g.zoom)); const L = 5; g.x = Math.min(L, Math.max(-L, g.x)); g.z = Math.min(L, Math.max(-L, g.z)); };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
    c.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { this.goal.zoom *= d / pinch; clampGoal(); this.view.zoom = this.goal.zoom; } pinch = d; moved = 99; }
      else if (moved > 8) { const u = this.unit / Math.SQRT2, sy = dy / this.dir.y; this.goal.x -= (dx + sy) * u; this.goal.z -= (-dx + sy) * u; clampGoal(); this.view.x = this.goal.x; this.view.z = this.goal.z; }
    });
    const up = (e) => {
      if (!pts.delete(e.pointerId)) return; pinch = 0;
      if (e.type === 'pointerup' && moved <= 8 && !pts.size && this.onTile) {
        ray.setFromCamera(new T.Vector2((e.clientX / this.w) * 2 - 1, 1 - (e.clientY / this.h) * 2), this.cam);
        const hit = ray.intersectObjects(this.tiles.map((t) => t.g), true)[0]; let o = hit && hit.object; while (o && !this.tiles.some((t) => t.g === o)) o = o.parent;
        this.onTile(o ? this.tiles.findIndex((t) => t.g === o) : -1);
      }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.goal.zoom *= Math.exp(-e.deltaY * 0.0012); clampGoal(); }, { passive: false });
  }
}
