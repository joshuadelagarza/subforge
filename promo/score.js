/* SUBFORGE promo score: one source of truth for the soundtrack and the picture.
   140 BPM half-time in F minor. Times are in seconds. */
(function (G) {
const BPM = 140, S16 = 60 / BPM / 4, BAR = S16 * 16, ROOT = 41; // F2: oscillators at 87 Hz, sub an octave below at 44 Hz
const T = (bar, step = 0) => bar * BAR + step * S16;
const PR = {}; for (const p of G.SF_PRESETS) PR[p.n] = p;
const DEF = G.SF.defaults();

const P = {
  HT: [[0, 6, 0], [8, 2, 0], [10, 2, 3], [12, 4, -2]],
  RID: [[0, 1, 0], [2, 1, 0], [3, 1, 0], [6, 2, 0], [8, 1, 0], [10, 1, 0], [11, 1, 0], [14, 2, 0]],
  NEU: [[0, 1, 0], [1, 1, 0], [3, 2, 12], [6, 1, 0], [7, 1, -2], [8, 3, 0], [12, 1, 3], [13, 1, 0], [14, 2, 10]],
  YOI: [[0, 4, 0], [6, 2, 12], [8, 4, 0], [12, 2, 3], [14, 2, 5]],
  WOB: [[0, 8, 0], [8, 4, 3], [12, 4, -2]],
  SLIDE: [[0, 4, 0], [3, 3, 7], [6, 3, 12], [8, 8, 0]],
  H1: [[0, 7, 0]], H2: [[0, 1, 0], [2, 1, 0], [3, 1, 0], [6, 2, 0]], H3: [[0, 3, 12], [4, 4, 0]], H4: [[0, 2, 0], [2, 2, 3], [4, 4, -2]]
};

const ev = [], presets = [], hits = [], fx = [];
let curPreset = null;
function preset(name, t, over) {
  const p = Object.assign({}, DEF, PR[name].p, over || {});
  ev.push({ t: 'p', p, at: Math.max(0.0005, t - 0.004) });
  fx.push({ at: t, ott: p.ott, rev: p.rev, dly: p.dly, eqLo: p.eqLo, eqHi: p.eqHi });
  presets.push({ t, name, cat: PR[name].c });
  curPreset = name;
}
function notes(bar, pat, from = 0, to = 16, off = 0, oct = 0) {
  for (const [s, len, semi] of pat) {
    if (s < from || s >= to) continue;
    const n = ROOT + semi + oct * 12, a = T(bar, s - from + off), b = a + len * S16 - 0.014;
    ev.push({ t: 'on', n, v: 0.9, at: a }, { t: 'off', n, at: b });
  }
}
function chord(t0, t1, ns) { for (const n of ns) ev.push({ t: 'on', n, v: 0.8, at: t0 }, { t: 'off', n, at: t1 }); }
function macro(i, t0, t1, f, step = 0.03) { for (let t = t0; t <= t1; t += step) ev.push({ t: 'm', i, v: f((t - t0) / (t1 - t0)), at: t }); }
function resetMacros(t) { for (let i = 0; i < 4; i++) ev.push({ t: 'm', i, v: 0.5, at: t }); }
function lfoRate(t, r) { ev.push({ t: 'p', p: { l1Rate: r }, at: t }); }
function drumBar(bar, o = {}) {
  const k = o.kicks || [0, 10], sn = o.snares || [8];
  for (const s of k) hits.push({ k: 'kick', at: T(bar, s) });
  for (const s of sn) hits.push({ k: 'snare', at: T(bar, s) });
  if (o.hats !== false) for (let s = 0; s < 16; s += o.hat16 ? 1 : 2) hits.push({ k: 'hat', at: T(bar, s), v: s % 4 === 2 ? 1 : 0.55 });
}

/* ---- intro: bars 0-1 ---- */
preset('Midnight Reese', 0.001, { vol: 0.5 });
macro(1, 0.0, T(2) - 0.05, x => 0.12 + 0.6 * x * x);
macro(0, 0.0, T(2) - 0.05, x => 0.3 + 0.35 * x);
ev.push({ t: 'on', n: ROOT, v: 0.9, at: 0.05 }, { t: 'off', n: ROOT, at: T(2) - 0.03 });
hits.push({ k: 'riser', at: 0.0, dur: T(2) }, { k: 'swell', at: T(1), dur: BAR });

/* ---- drop 1: bars 2-13 ---- */
hits.push({ k: 'impact', at: T(2) }, { k: 'crash', at: T(2) });
resetMacros(T(2) - 0.01);
preset('Growl Machine', T(2)); notes(2, P.HT); notes(3, P.NEU);
preset('Yoi Classic', T(4)); notes(4, P.YOI); notes(5, P.YOI);
preset('Classic Wobble', T(6)); notes(6, P.WOB); notes(7, P.WOB);
lfoRate(T(6, 8), 6); lfoRate(T(7), 5); lfoRate(T(7, 8), 7);
preset('Classic Reese', T(8)); notes(8, P.H1, 0, 8);
preset('Chainsaw', T(8, 8)); notes(8, P.H2, 0, 8, 8);
preset('Yoi Bounce', T(9)); notes(9, P.H3, 0, 8);
preset('Riddim Square', T(9, 8)); notes(9, P.H2, 0, 8, 8);
hits.push({ k: 'crash', at: T(10) });
preset('Talking Bass', T(10)); notes(10, P.SLIDE); notes(11, P.SLIDE);
macro(0, T(10), T(12) - 0.02, x => 0.5 + 0.45 * Math.sin(x * Math.PI * 4));
macro(1, T(10), T(12) - 0.02, x => 0.45 + 0.4 * Math.sin(x * Math.PI * 2 + 1));
resetMacros(T(12));
preset('Gremlin', T(12)); notes(12, P.RID);
preset('Beast Mode', T(13)); notes(13, P.NEU, 0, 8);
for (let b = 2; b <= 12; b++) drumBar(b, b === 5 || b === 9 ? { kicks: [0, 10, 14] } : {});
drumBar(13, { kicks: [0], snares: [], hats: false });
for (let s = 8; s < 16; s++) hits.push({ k: 'snare', at: T(13, s), v: 0.35 + s * 0.04 });
hits.push({ k: 'down', at: T(13, 8), dur: BAR });

/* ---- breakdown: bars 14-25 ---- */
const PAD = { mono: 0, glide: 0, rev: 0.45, dly: 0.15, vol: 0.27, fCut: 0.62, subLvl: 0.12, vR: 0.9, vA: 0.25, ott: 0.25 };
preset('Wide Reese', T(14), PAD);
const prog = [[53, 56, 60], [49, 53, 56], [46, 49, 53], [48, 52, 55], [53, 56, 60], [48, 52, 55]];
prog.forEach((c, i) => chord(T(14 + i * 2) + 0.01, T(16 + i * 2) - 0.03, c));
macro(1, T(14), T(26) - 0.05, x => 0.35 + 0.5 * x * x, 0.05);
for (let b = 14; b < 22; b++) for (let s = 0; s < 16; s += 2) hits.push({ k: 'hat', at: T(b, s), v: s % 4 === 2 ? 0.55 : 0.3 });
for (let b = 18; b < 22; b++) hits.push({ k: 'snare', at: T(b, 8), v: 0.5 });
for (let b = 22; b < 24; b++) { for (const s of [0, 4, 8, 12]) hits.push({ k: 'kick', at: T(b, s), v: 0.8 }); for (let s = 0; s < 16; s += 2) hits.push({ k: 'hat', at: T(b, s), v: 0.6 }); }
for (let s = 0; s < 16; s += 2) hits.push({ k: 'snare', at: T(24, s), v: 0.3 + s * 0.02 });
for (let s = 0; s < 16; s++) hits.push({ k: 'snare', at: T(25, s), v: 0.6 + s * 0.025 });
hits.push({ k: 'riser', at: T(22), dur: BAR * 4 });

/* ---- drop 2: bars 26-33 ---- */
hits.push({ k: 'impact', at: T(26) }, { k: 'crash', at: T(26) }, { k: 'crash', at: T(30) });
resetMacros(T(26) - 0.01);
const D2 = [['Tearout Monster', P.NEU], ['Neuro Funk', P.RID], ['Deathstep', P.HT], ['Robo Tearout', P.NEU],
  ['Yoi Screamer', P.YOI], ['Cyber Snarl', P.RID], ['Riddim Engine', P.NEU]];
D2.forEach(([n, pat], i) => { preset(n, T(26 + i), { mono: 1 }); notes(26 + i, pat); macro(0, T(26 + i), T(27 + i) - 0.02, x => 0.5 + 0.35 * Math.sin(x * Math.PI * 2)); });
preset('Beast Mode', T(33), { mono: 1 }); notes(33, P.NEU, 0, 12);
for (let b = 26; b <= 32; b++) drumBar(b, b % 2 ? { kicks: [0, 10, 14], hat16: b === 31 } : {});
drumBar(33, { snares: [8], kicks: [0], hats: true });

/* ---- final hit: bar 34 ---- */
resetMacros(T(34) - 0.01);
preset('808 Boom', T(34), { vD: 2.5, rev: 0.3, subLvl: 0.3 });
ev.push({ t: 'on', n: ROOT - 12, v: 1, at: T(34) }, { t: 'off', n: ROOT - 12, at: T(34) + 2.2 });
hits.push({ k: 'impact', at: T(34), big: 1 }, { k: 'crash', at: T(34) });

const DUR = 62;
G.SCORE = { BPM, S16, BAR, ROOT, T, DUR, events: ev.sort((a, b) => a.at - b.at), hits: hits.sort((a, b) => a.at - b.at), fx, presets };
})(typeof globalThis !== 'undefined' ? globalThis : this);
