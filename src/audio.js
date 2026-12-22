// 소리는 전부 즉석 합성
let ac, master, sfx, mus, noise, started = false, vol = { s: .8, m: .45 };
export function initAudio() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.connect(ac.destination); master = ac.createGain(); master.connect(cp); sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(master); mus.connect(master); setVol(vol.s, vol.m); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
export function setVol(s, m) { vol = { s, m }; if (ac) { sfx.gain.value = s; mus.gain.value = m * .55; } }
export function hush(h) { if (master) master.gain.setTargetAtTime(h ? 0 : 1, ac.currentTime, .05); }
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function osc(type, f0, f1, dur, v, { t = 0, a = .003, out = sfx } = {}) { const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, T); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dur); env(g, T, a, v, dur); o.connect(g).connect(out); o.start(T); o.stop(T + a + dur + .05); }
function nz(type, f0, f1, q, dur, v, { t = 0, a = .003, out = sfx } = {}) { const T = ac.currentTime + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + dur); env(g, T, a, v, dur); s.connect(f).connect(g).connect(out); s.start(T, Math.random() * .5); s.stop(T + a + dur + .05); }
let lastT = {};
export function play(n, v = 1, p = 1) {
  if (!ac || v < .03) return; const now = ac.currentTime; if (now - (lastT[n] || 0) < .03) return; lastT[n] = now;
  switch (n) {
    case 'swing': nz('bandpass', 700 * p, 2200 * p, 1.1, .13, .3 * v, { a: .03 }); break;
    case 'hswing': nz('bandpass', 300 * p, 1200 * p, .9, .24, .55 * v, { a: .04 }); osc('sine', 130, 60, .2, .2 * v); break;
    case 'hit': osc('sine', 210 * p, 60, .13, .7 * v); nz('lowpass', 3800, 500, .7, .09, .5 * v); osc('square', 420 * p, 120, .05, .1 * v); break;
    case 'heavy': osc('sine', 170, 38, .34, 1 * v); nz('lowpass', 5200, 260, .6, .25, .8 * v); osc('triangle', 520, 90, .1, .25 * v); nz('highpass', 3000, 6000, .5, .06, .25 * v); break;
    case 'boom': osc('sine', 120, 26, .8, 1 * v); nz('lowpass', 2400, 90, .5, .75, .95 * v); nz('bandpass', 900, 200, .8, .3, .4 * v, { t: .03 }); break;
    case 'ko': osc('sawtooth', 900, 70, .5, .22 * v); osc('sine', 150, 28, .9, 1 * v, { t: .04 }); nz('lowpass', 6000, 120, .4, .9, .85 * v, { t: .02 }); break;
    case 'jump': osc('sine', 260 * p, 560 * p, .12, .22 * v); break;
    case 'land': nz('lowpass', 700, 180, .5, .08, .28 * v); break;
    case 'dash': nz('bandpass', 1400, 400, .8, .18, .42 * v, { a: .01 }); break;
    case 'charge': osc('triangle', 220, 660, .75, .1 * v, { a: .2 }); break;
    case 'full': osc('square', 880, 880, .07, .1 * v); osc('square', 1320, 1320, .1, .1 * v, { t: .05 }); break;
    case 'ult': osc('sawtooth', 90, 700, .5, .22 * v, { a: .08 }); nz('bandpass', 300, 4200, 1.2, .55, .45 * v, { a: .12 }); osc('sine', 60, 45, .8, .7 * v, { t: .1 }); break;
    case 'item': [660, 880, 1320].forEach((f, i) => osc('triangle', f, f, .13, .2 * v, { t: i * .06 })); break;
    case 'grab': nz('lowpass', 1500, 300, 1, .1, .5 * v); osc('square', 180, 90, .1, .18 * v); break;
    case 'burn': nz('bandpass', 2400, 700, .7, .4, .5 * v); osc('sawtooth', 160, 90, .2, .15 * v); break;
    case 'ui': osc('triangle', 620, 760, .06, .16 * v); break;
    case 'count': osc('triangle', 520, 520, .16, .34 * v); break;
    case 'go': osc('triangle', 780, 1040, .4, .4 * v); osc('sawtooth', 390, 520, .35, .12 * v); break;
    case 'warn': osc('square', 700, 700, .1, .1 * v); osc('square', 560, 560, .12, .1 * v, { t: .14 }); break;
    case 'train': nz('lowpass', 900, 300, .4, 1.7, .9 * v, { a: .25 }); osc('sawtooth', 330, 300, .7, .14 * v); osc('sawtooth', 415, 380, .7, .12 * v); break;
    case 'crumble': nz('lowpass', 500, 90, .5, .6, .5 * v); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => { osc('triangle', f, f, .32, .28 * v, { t: i * .12 }); osc('sawtooth', f / 2, f / 2, .3, .07 * v, { t: i * .12 }); }); break;
    case 'lose': [440, 392, 330].forEach((f, i) => osc('triangle', f, f, .35, .22 * v, { t: i * .16 })); break;
  }
}
// 배경음악: 맵마다 다른 4마디 진행
const SONG = [ { bpm: 132, root: [57, 53, 60, 55], sc: [0, 4, 7, 12, 7, 4, 9, 7], minor: [1, 0, 0, 0] }, { bpm: 142, root: [50, 50, 46, 48], sc: [0, 3, 7, 10, 12, 10, 7, 3], minor: [1, 1, 0, 0] }, { bpm: 126, root: [52, 48, 55, 50], sc: [0, 7, 12, 7, 3, 7, 14, 12], minor: [1, 0, 0, 0] }, { bpm: 96, root: [60, 57, 53, 55], sc: [0, 7, 4, 12, 9, 7, 4, 7], minor: [0, 1, 0, 0] } ];
let song = 3, step = 0, nextT = 0, timer = 0, hot = 0; const mf = n => 440 * 2 ** ((n - 69) / 12);
export function music(i, h = 0) { hot = h; if (i !== song) { song = i; step = 0; if (ac) nextT = ac.currentTime + .1; } if (!timer && ac) { nextT = ac.currentTime + .1; timer = setInterval(sched, 60); } }
function sched() {
  if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05; const s = SONG[song], d = 60 / (s.bpm + hot * 10) / 4;
  while (nextT < ac.currentTime + .2) {
    const t = nextT - ac.currentTime, b = step % 16, bar = (step >> 4) % 4, r = s.root[bar], o = { out: mus, t }; const calm = song === 3;
    if (!calm) { if (b % 4 === 0) osc('sine', 150, 42, .16, .85, o); if (b % 8 === 4) nz('bandpass', 1900, 1300, .7, .13, .5, o); if (b % 2 === 0) nz('highpass', 8000, 8000, .6, .03, b % 4 === 2 ? .2 : .09, o); if (hot && b % 2) nz('highpass', 9000, 9000, .6, .02, .09, o); }
    const bs = calm ? b % 8 === 0 : [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0][b]; if (bs) osc(calm ? 'triangle' : 'sawtooth', mf(r - 24), mf(r - 24), calm ? .5 : d * 1.6, calm ? .4 : .24, o);
    const third = s.minor[bar] ? 3 : 4; let n = s.sc[(b >> 1) % 8]; if (n === 4 || n === 3) n = third; if (b % 2 === 0 && (!calm || b % 4 === 0)) osc(calm ? 'sine' : 'square', mf(r + n + (step & 64 ? 12 : 0)), mf(r + n + (step & 64 ? 12 : 0)), calm ? .5 : d * 1.3, calm ? .2 : .055, o);
    if (b === 0) for (const q of [0, third, 7]) osc('triangle', mf(r + q), mf(r + q), d * 14, .07, { ...o, a: .08 });
    step++; nextT += d;
  }
}
