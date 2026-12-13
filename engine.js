/* SUBFORGE synth engine.
   One file, two homes: inside an AudioWorklet (real-time audio thread) it registers
   the 'subforge' processor; on the main thread it exposes SF.Engine as a fallback
   plus the parameter table and wavetable builder the UI shares. */
(function (G) {
'use strict';
const N = 1024, LV = 8, FR = 16, ST = N + 1, BLK = 32, TAU = Math.PI * 2;
const TABLES = ['Analog', 'Pulse', 'Vowel', 'Sync', 'FM', 'Fold', 'Comb', 'Digital', 'Metal'];
const SPEC = { 2: 1, 6: 1 };
// formant centres for U O A E I
const VOW = [[300, 870, 2240], [570, 840, 2410], [730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010]];
const DIVB = [4, 2, 1, 2 / 3, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];

// id, min, max, default, kind (l linear, e exponential, q quadratic, i integer, b toggle)
const PDEF = [
  ['aOn', 0, 1, 1, 'b'], ['aTab', 0, 8, 0, 'i'], ['aPos', 0, 1, 0.667, 'l'], ['aOct', -3, 3, 0, 'i'], ['aSemi', -12, 12, 0, 'i'], ['aFine', -100, 100, 0, 'l'],
  ['aLvl', 0, 1, 0.8, 'l'], ['aUni', 1, 7, 1, 'i'], ['aDet', 0, 1, 0.2, 'l'], ['aWid', 0, 1, 0.5, 'l'], ['aWarp', 0, 4, 0, 'i'], ['aWAmt', 0, 1, 0, 'l'],
  ['bOn', 0, 1, 0, 'b'], ['bTab', 0, 8, 0, 'i'], ['bPos', 0, 1, 1, 'l'], ['bOct', -3, 3, 0, 'i'], ['bSemi', -12, 12, 0, 'i'], ['bFine', -100, 100, 0, 'l'],
  ['bLvl', 0, 1, 0.5, 'l'], ['bUni', 1, 7, 1, 'i'], ['bDet', 0, 1, 0.2, 'l'], ['bWid', 0, 1, 0.5, 'l'], ['bWarp', 0, 2, 0, 'i'], ['bWAmt', 0, 1, 0, 'l'],
  ['subLvl', 0, 1, 0.5, 'l'], ['subOct', 1, 2, 1, 'i'], ['subShp', 0, 1, 0, 'i'], ['noi', 0, 1, 0, 'l'],
  ['fOn', 0, 1, 1, 'b'], ['fType', 0, 6, 1, 'i'], ['fCut', 0, 1, 0.6, 'l'], ['fRes', 0, 1, 0.15, 'l'], ['fDrv', 0, 1, 0, 'l'], ['fEnv', -1, 1, 0, 'l'], ['fKey', 0, 1, 0.3, 'l'],
  ['vA', 0.001, 4, 0.003, 'e'], ['vD', 0.01, 4, 0.3, 'e'], ['vS', 0, 1, 1, 'l'], ['vR', 0.005, 4, 0.2, 'e'],
  ['eA', 0.001, 4, 0.001, 'e'], ['eD', 0.01, 4, 0.3, 'e'], ['eS', 0, 1, 0, 'l'], ['eR', 0.005, 4, 0.3, 'e'],
  ['l1Rate', 0, 8, 4, 'i'], ['l1Shp', 0, 7, 0, 'i'], ['l1Rtg', 0, 1, 1, 'b'], ['l2Hz', 0.05, 20, 1, 'e'], ['l2Shp', 0, 7, 0, 'i'],
  ['m1s', 0, 5, 0, 'i'], ['m1d', 0, 10, 0, 'i'], ['m1a', -1, 1, 0, 'l'], ['m2s', 0, 5, 0, 'i'], ['m2d', 0, 10, 0, 'i'], ['m2a', -1, 1, 0, 'l'],
  ['m3s', 0, 5, 0, 'i'], ['m3d', 0, 10, 0, 'i'], ['m3a', -1, 1, 0, 'l'], ['m4s', 0, 5, 0, 'i'], ['m4d', 0, 10, 0, 'i'], ['m4a', -1, 1, 0, 'l'],
  ['dType', 0, 6, 1, 'i'], ['dAmt', 0, 1, 0.2, 'l'], ['dMix', 0, 1, 1, 'l'],
  ['glide', 0, 1, 0.05, 'q'], ['mono', 0, 1, 1, 'b'], ['vol', 0, 1, 0.75, 'l'],
  ['eqLo', -12, 12, 0, 'l'], ['eqHi', -12, 12, 0, 'l'], ['ott', 0, 1, 0.3, 'l'], ['dly', 0, 1, 0, 'l'], ['rev', 0, 1, 0, 'l']
];
function defaults() { const o = {}; for (const d of PDEF) o[d[0]] = d[3]; return o; }

/* ---------- wavetables: built once, band-limited per octave (mipmaps) ---------- */
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, ang = (inv ? TAU : -TAU) / len;
    for (let k = 0; k < h; k++) {
      const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
      for (let i = k; i < n; i += len) {
        const b = i + h, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[i] - xr; im[b] = im[i] - xi; re[i] += xr; im[i] += xi;
      }
    }
  }
}
function td(tab, t, x) {
  const s = Math.sin(TAU * x);
  switch (tab) {
    case 0: {
      const tri = x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4;
      const saw = x < 0.5 ? 2 * x : 2 * x - 2, sq = x < 0.5 ? 1 : -1;
      const m = Math.min(t * 3, 2.9999), seg = m | 0, f = m - seg;
      return seg === 0 ? s + (tri - s) * f : seg === 1 ? tri + (saw - tri) * f : saw + (sq - saw) * f;
    }
    case 1: return x < 0.5 - 0.47 * t ? 1 : -1;
    case 3: { const r = 1 + t * 7, y = x * r; return 2 * (y - Math.floor(y)) - 1; }
    case 4: return Math.sin(TAU * x + t * 6 * s);
    case 5: return Math.sin((1 + t * 7) * Math.PI * 0.5 * s);
    case 7: {
      const S = Math.round(64 - t * 56), xq = Math.floor(x * S) / S, q = Math.max(1, Math.round(16 - t * 15));
      return Math.round(Math.sin(TAU * xq) * q) / q;
    }
    case 8: {
      const I = t * 5;
      return 0.6 * Math.sin(TAU * x + I * Math.sin(TAU * 3 * x)) + 0.4 * Math.sin(TAU * 2 * x + I * 0.7 * Math.sin(TAU * 5 * x));
    }
  }
  return s;
}
function spec(tab, t, k) {
  if (tab === 2) {
    const vp = t * 4, i = Math.min(3, vp | 0), fr = vp - i, f = k * 100;
    const bw = [90, 120, 180], g = [1, 0.7, 0.35];
    let e = 0;
    for (let j = 0; j < 3; j++) { const F = VOW[i][j] + (VOW[i + 1][j] - VOW[i][j]) * fr, d = (f - F) / bw[j]; e += g[j] / (1 + d * d); }
    return (0.03 + e) / Math.sqrt(k);
  }
  return (0.15 + 0.85 * Math.abs(Math.cos(Math.PI * k * (0.02 + t * 0.25)))) / Math.pow(k, 0.75);
}
function buildTables() {
  const out = [], re = new Float64Array(N), im = new Float64Array(N), r2 = new Float64Array(N), i2 = new Float64Array(N);
  for (let tb = 0; tb < TABLES.length; tb++) {
    const T = new Float32Array(FR * LV * ST);
    for (let f = 0; f < FR; f++) {
      const t = f / (FR - 1);
      if (SPEC[tb]) {
        re.fill(0); im.fill(0);
        for (let k = 1; k < N / 2; k++) { const a = spec(tb, t, k) * N / 2; im[k] = -a; im[N - k] = a; }
      } else {
        for (let i = 0; i < N; i++) { re[i] = td(tb, t, i / N); im[i] = 0; }
        fft(re, im, false);
      }
      re[0] = im[0] = re[N / 2] = im[N / 2] = 0;
      let scale = 1;
      for (let l = 0; l < LV; l++) {
        const H = Math.min(N / 2 - 1, 512 >> l);
        for (let k = 0; k < N; k++) { const keep = k <= H || k >= N - H; r2[k] = keep ? re[k] : 0; i2[k] = keep ? im[k] : 0; }
        fft(r2, i2, true);
        if (l === 0) { let pk = 0; for (let i = 0; i < N; i++) { const v = Math.abs(r2[i]); if (v > pk) pk = v; } scale = pk > 0 ? 0.95 / pk : 0; }
        const o = (f * LV + l) * ST;
        for (let i = 0; i < N; i++) T[o + i] = r2[i] * scale;
        T[o + N] = T[o];
      }
    }
    out.push(T);
  }
  return out;
}

/* ---------- helpers ---------- */
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
function th(x) { return x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x); }
function lfo(s, ph, sh) {
  switch (s) {
    case 0: return 0.5 - 0.5 * Math.cos(TAU * ph);
    case 1: return ph < 0.5 ? 2 * ph : 2 - 2 * ph;
    case 2: return 1 - ph;
    case 3: return ph;
    case 4: return ph < 0.5 ? 1 : 0;
    case 5: return sh;
    case 6: return Math.exp(-ph * 6);
  }
  return Math.floor(ph * 4) / 3;
}
function mip(f, nyq) { let l = 0; const lim = nyq / f; while (l < LV - 1 && (512 >> l) > lim) l++; return l; }
function envAdv(v, i, A, D, S, R, dt) {
  let s = v.st[i], l = v.lv[i];
  if (s === 1) { l += dt / A; if (l >= 1) { l = 1; s = 2; } }
  else if (s === 2) { l = S + (l - S) * Math.exp(-dt * 4 / D); if (Math.abs(l - S) < 1e-4) { l = S; s = 3; } }
  else if (s === 3) l = S;
  else if (s === 4) { l *= Math.exp(-dt * 5 / R); if (l < 1e-4) { l = 0; s = 0; } }
  v.st[i] = s; v.lv[i] = l;
  return l;
}
function uni(inc, gl, gr, U, base, det, wid, lvl) {
  const nrm = lvl / Math.sqrt(U);
  for (let u = 0; u < U; u++) {
    const s = U > 1 ? -1 + 2 * u / (U - 1) : 0, pan = s * wid;
    inc[u] = base * Math.pow(2, s * det * 45 / 1200);
    gl[u] = nrm * Math.sqrt(0.5 * (1 - pan)); gr[u] = nrm * Math.sqrt(0.5 * (1 + pan));
  }
}
let BP = 0;
function svf(z, o, x, a1, a2, a3) {
  const ic1 = z[o], ic2 = z[o + 1], v3 = x - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
  z[o] = 2 * v1 - ic1; z[o + 1] = 2 * v2 - ic2; BP = v1;
  return v2;
}

class Voice {
  constructor() {
    this.note = -1; this.cur = 48; this.tgt = 48; this.vel = 0.8; this.gate = false;
    this.st = [0, 0]; this.lv = [0, 0]; this.g = 0; this.age = 0; this.ps = 0;
    const f = () => new Float64Array(7);
    this.pa = f(); this.pb = f(); this.iA = f(); this.lA = f(); this.rA = f(); this.iB = f(); this.lB = f(); this.rB = f();
    for (let i = 0; i < 7; i++) { this.pa[i] = Math.random(); this.pb[i] = Math.random(); }
    this.z = new Float64Array(12);
    this.cL = new Float32Array(4096); this.cR = new Float32Array(4096); this.cw = 0; this.cdL = 0; this.cdR = 0;
    this.fpA = -1; this.fpB = -1;
  }
  reset() { this.z.fill(0); this.cL.fill(0); this.cR.fill(0); this.cdL = this.cdR = 0; }
}

class Engine {
  constructor(sr) {
    this.sr = sr; this.T = buildTables(); this.p = defaults(); this.bpm = 140;
    this.mc = [0.5, 0.5, 0.5, 0.5]; this.mt = [0.5, 0.5, 0.5, 0.5];
    this.v = []; for (let i = 0; i < 6; i++) this.v.push(new Voice());
    this.stack = []; this.ev = []; this.age = 0; this.mods = [];
    this.l1 = 0; this.l1s = 0; this.l2 = 0; this.l2s = 0;
    this.mL = new Float32Array(BLK); this.mR = new Float32Array(BLK); this.mS = new Float32Array(BLK);
    this.md = new Float64Array(11); this.F = new Float64Array(12);
    this.dc = [0, 0, 0, 0]; this.hc = 0; this.hL = 0; this.hR = 0;
    this.buildMods();
  }
  buildMods() {
    const p = this.p; this.mods = [];
    for (let s = 1; s <= 4; s++) {
      const a = p['m' + s + 's'] | 0, b = p['m' + s + 'd'] | 0;
      if (a && b) this.mods.push([a, b, p['m' + s + 'a']]);
    }
  }
  // Any message with a future `at` time (seconds, audio clock) is queued and applied
  // sample-accurately to within one 32-sample block. 'batch' queues a whole list at once.
  msg(d) {
    if (d.t === 'batch') { for (const e of d.list) this.ev.push(e); this.ev.sort((a, b) => a.at - b.at); return; }
    if (d.at && d.t !== 'clear' && d.t !== 'panic') { this.ev.push(d); this.ev.sort((a, b) => a.at - b.at); return; }
    switch (d.t) {
      case 'p': Object.assign(this.p, d.p); this.buildMods(); if (!this.p.mono) this.stack.length = 0; break;
      case 'm': this.mt[d.i] = d.v; break;
      case 'bpm': this.bpm = d.v; break;
      case 'on': this.on(d.n, d.v); break;
      case 'off': this.off(d.n); break;
      case 'clear': this.ev.length = 0; break;
      case 'panic': this.ev.length = 0; this.stack.length = 0; for (const v of this.v) { v.gate = false; if (v.st[0]) v.st[0] = 4; if (v.st[1]) v.st[1] = 4; } break;
    }
  }
  exec(d) { const o = Object.assign({}, d); o.at = 0; this.msg(o); }
  trig(v) { v.st[0] = 1; v.st[1] = 1; v.lv[1] = 0; if (this.p.l1Rtg) { this.l1 = 0; this.l1s = Math.random(); } }
  on(n, vel) {
    const p = this.p;
    if (p.mono) {
      this.stack = this.stack.filter(x => x !== n); this.stack.push(n);
      const v = this.v[0], legato = v.gate && v.st[0] > 0;
      v.tgt = n; v.vel = vel; v.note = n; v.gate = true;
      if (!legato) { v.cur = n; this.trig(v); }
      for (let i = 1; i < this.v.length; i++) { const o = this.v[i]; o.gate = false; if (o.st[0]) o.st[0] = 4; }
    } else {
      const vs = this.v;
      let v = vs.find(x => x.note === n && x.st[0] > 0) || vs.find(x => x.st[0] === 0);
      if (!v) v = vs.reduce((a, b) => a.age < b.age ? a : b);
      v.note = n; v.cur = v.tgt = n; v.vel = vel; v.gate = true; v.age = ++this.age;
      this.trig(v);
    }
  }
  off(n) {
    if (this.p.mono) {
      this.stack = this.stack.filter(x => x !== n);
      const v = this.v[0];
      if (v.note !== n) return;
      if (this.stack.length) { v.tgt = v.note = this.stack[this.stack.length - 1]; return; }
      v.gate = false; if (v.st[0]) v.st[0] = 4; if (v.st[1]) v.st[1] = 4;
    } else {
      for (const v of this.v) if (v.note === n && v.gate) { v.gate = false; if (v.st[0]) v.st[0] = 4; if (v.st[1]) v.st[1] = 4; }
    }
  }
  process(L, R, len, now) {
    let off = 0;
    while (off < len) {
      const n = Math.min(BLK, len - off), tb = now + off / this.sr, ev = this.ev;
      while (ev.length && ev[0].at <= tb) this.exec(ev.shift());
      this.block(L, R, off, n);
      off += n;
    }
  }
  block(L, R, off, n) {
    const p = this.p, dt = n / this.sr, mc = this.mc, mt = this.mt;
    for (let i = 0; i < 4; i++) mc[i] += (mt[i] - mc[i]) * 0.25;
    this.l1 += this.bpm / 60 / DIVB[p.l1Rate | 0] * dt;
    if (this.l1 >= 1) { this.l1 -= Math.floor(this.l1); this.l1s = Math.random(); }
    this.l2 += p.l2Hz * dt;
    if (this.l2 >= 1) { this.l2 -= Math.floor(this.l2); this.l2s = Math.random(); }
    const L1 = lfo(p.l1Shp | 0, this.l1, this.l1s), L2 = lfo(p.l2Shp | 0, this.l2, this.l2s);
    const mL = this.mL, mR = this.mR, mS = this.mS;
    mL.fill(0, 0, n); mR.fill(0, 0, n); mS.fill(0, 0, n);
    for (const v of this.v) if (v.st[0] !== 0 || v.g > 1e-5) this.voice(v, n, dt, L1, L2);

    const dirt = mc[3] - 0.5;
    let dty = p.dType | 0, da = p.dAmt + dirt * 0.8;
    if (dty === 0 && dirt > 0.02) { dty = 1; da = dirt * 1.6; }
    da = cl(da);
    const G = 1 + da * da * 40, wet = p.dMix, dry = 1 - wet, vol = p.vol * p.vol * 1.4;
    const hs = 1 + Math.floor(da * 14), q = Math.pow(2, 10 - da * 8), dc = this.dc;
    for (let i = 0; i < n; i++) {
      let x = mL[i], y = mR[i];
      if (dty) {
        let a = x * G, b = y * G;
        switch (dty) {
          case 1: a = th(a); b = th(b); break;
          case 2: a = a > 1 ? 1 : a < -1 ? -1 : a; b = b > 1 ? 1 : b < -1 ? -1 : b; break;
          case 3: a = Math.sin(a); b = Math.sin(b); break;
          case 4: a = a > 0 ? th(a) : th(a * 1.6) * 0.6; b = b > 0 ? th(b) : th(b * 1.6) * 0.6; break;
          case 5:
            if (++this.hc >= hs) { this.hc = 0; this.hL = Math.round(th(x * (1 + da * 3)) * q) / q; this.hR = Math.round(th(y * (1 + da * 3)) * q) / q; }
            a = this.hL; b = this.hR; break;
          case 6: a = Math.abs(th(a)) * 1.4; b = Math.abs(th(b)) * 1.4; break;
        }
        x = x * dry + a * wet * 0.75; y = y * dry + b * wet * 0.75;
      }
      x = (x + mS[i]) * vol; y = (y + mS[i]) * vol;
      const ox = x - dc[0] + 0.996 * dc[1]; dc[0] = x; dc[1] = ox;
      const oy = y - dc[2] + 0.996 * dc[3]; dc[2] = y; dc[3] = oy;
      L[off + i] = ox > 4 ? 4 : ox < -4 ? -4 : ox;
      R[off + i] = oy > 4 ? 4 : oy < -4 ? -4 : oy;
    }
    if (!(dc[1] === dc[1]) || !(dc[3] === dc[3])) { this.dc = [0, 0, 0, 0]; for (const v of this.v) v.reset(); }
  }
  voice(v, n, dt, L1, L2) {
    const p = this.p, sr = this.sr, T = this.T, mc = this.mc, md = this.md, nyq = sr * 0.5;
    md.fill(0);
    const e1 = envAdv(v, 0, p.vA, p.vD, p.vS, p.vR, dt), e2 = envAdv(v, 1, p.eA, p.eD, p.eS, p.eR, dt);
    v.cur = p.glide > 0.0005 ? v.cur + (v.tgt - v.cur) * (1 - Math.exp(-dt / (p.glide * 0.4))) : v.tgt;
    const wob = mc[2] * 2;
    let ampM = 1;
    for (const m of this.mods) {
      const src = m[0], dst = m[1];
      let a = m[2];
      const sv = src === 1 ? L1 : src === 2 ? L2 : src === 3 ? e2 : src === 4 ? v.vel : (v.cur - 60) / 24;
      if (src === 1) a *= wob;
      if (dst === 8) ampM *= a >= 0 ? 1 - a + a * sv : 1 + a * sv; else md[dst] += sv * a;
    }
    const morph = mc[0] - 0.5, tone = mc[1] - 0.5, pitch = v.cur + md[6] * 24;
    const tg = e1 * (0.35 + 0.65 * v.vel) * (ampM > 0 ? ampM : 0);
    let g = v.g;
    const dg = (tg - g) / n;
    v.g = tg;

    // oscillator B (computed first so A can FM / ring from it)
    const bOn = p.bOn > 0.5;
    let TB = null, lvB = 0, UB = 0, fB0 = 0, dfB = 0, wB = 0, rB = 1, dB = 0.5;
    if (bOn) {
      TB = T[p.bTab | 0];
      const f = 440 * Math.pow(2, (pitch + p.bOct * 12 + p.bSemi + p.bFine / 100 - 69) / 12);
      wB = p.bWarp | 0;
      const wa = cl(p.bWAmt + md[5] + (wB ? morph * 0.4 : 0));
      rB = 1 + wa * 7; dB = 0.5 - wa * 0.48;
      lvB = mip(f * (wB === 1 ? rB : 1), nyq);
      const pos = cl(p.bPos + md[3] + morph) * (FR - 1);
      if (v.fpB < 0) v.fpB = pos;
      fB0 = v.fpB; dfB = (pos - fB0) / n; v.fpB = pos;
      UB = p.bUni | 0;
      uni(v.iB, v.lB, v.rB, UB, f / sr, p.bDet, p.bWid, p.bLvl);
    }
    const aOn = p.aOn > 0.5;
    let TA = null, lvA = 0, UA = 0, fA0 = 0, dfA = 0, wA = 0, rA = 1, dA = 0.5, wa = 0;
    if (aOn) {
      TA = T[p.aTab | 0];
      const f = 440 * Math.pow(2, (pitch + p.aOct * 12 + p.aSemi + p.aFine / 100 - 69) / 12);
      wA = p.aWarp | 0;
      if ((wA === 3 || wA === 4) && !bOn) wA = 0;
      wa = cl(p.aWAmt + md[4] + (wA ? morph * 0.4 : 0));
      rA = 1 + wa * 7; dA = 0.5 - wa * 0.48;
      lvA = mip(f * (wA === 1 ? rA : wA === 3 ? 1 + wa * 4 : 1), nyq);
      const pos = cl(p.aPos + md[2] + morph) * (FR - 1);
      if (v.fpA < 0) v.fpA = pos;
      fA0 = v.fpA; dfA = (pos - fA0) / n; v.fpA = pos;
      UA = p.aUni | 0;
      uni(v.iA, v.lA, v.rA, UA, f / sr, cl(p.aDet + md[10]), p.aWid, p.aLvl);
    }
    const fmA = wa * 1.2;
    const subL = p.subLvl * 0.7, subTri = p.subShp > 0.5;
    const incS = 440 * Math.pow(2, (pitch - 12 * p.subOct - 69) / 12) / sr;
    const noi = p.noi * 0.5;

    // filter coefficients (control rate)
    const fOn = p.fOn > 0.5, ft = p.fType | 0, F = this.F;
    const c = cl(p.fCut + md[1] + tone * 0.8 + p.fEnv * e2 + p.fKey * (v.cur - 60) / 120);
    const res = cl(p.fRes + md[9]);
    const drv = p.fDrv > 0.001 ? 1 + p.fDrv * 6 : 0;
    let a1 = 0, a2 = 0, a3 = 0, k = 2, b1 = 0, b2 = 0, b3 = 0, D = 100, fb = 0;
    if (fOn) {
      if (ft <= 4) {
        let fc = 20 * Math.pow(2, c * 10); if (fc > nyq * 0.9) fc = nyq * 0.9;
        const gg = Math.tan(Math.PI * fc / sr);
        k = 2 - 1.96 * res; a1 = 1 / (1 + gg * (gg + k)); a2 = gg * a1; a3 = gg * a2;
        b1 = 1 / (1 + gg * (gg + 1.414)); b2 = gg * b1; b3 = gg * b2;
      } else if (ft === 5) {
        const vp = c * 4, i0 = Math.min(3, vp | 0), fr = vp - i0, kk = 1 / (2 + res * 14);
        for (let j = 0; j < 3; j++) {
          const Fq = VOW[i0][j] + (VOW[i0 + 1][j] - VOW[i0][j]) * fr, gg = Math.tan(Math.PI * Math.min(Fq, nyq * 0.9) / sr);
          const x1 = 1 / (1 + gg * (gg + kk));
          F[j * 4] = x1; F[j * 4 + 1] = gg * x1; F[j * 4 + 2] = gg * gg * x1; F[j * 4 + 3] = kk;
        }
      } else {
        D = sr / (40 * Math.pow(100, c)); if (D > 4000) D = 4000; if (D < 2) D = 2;
        fb = res * 0.97;
      }
    }

    const z = v.z, pa = v.pa, pb = v.pb, iA = v.iA, lA = v.lA, rgA = v.rA, iB = v.iB, lB = v.lB, rgB = v.rB;
    const mL = this.mL, mR = this.mR, mS = this.mS, cL = v.cL, cR = v.cR;
    let ps = v.ps, cw = v.cw, cdL = v.cdL, cdR = v.cdR;
    const invUB = UB ? 1 / UB : 0;
    for (let i = 0; i < n; i++) {
      let bL = 0, bR = 0, bm = 0;
      if (bOn) {
        const fp = fB0 + dfB * i;
        let f0 = fp | 0; if (f0 > FR - 2) f0 = FR - 2;
        const ff = fp - f0, o0 = (f0 * LV + lvB) * ST, o1 = o0 + LV * ST;
        for (let u = 0; u < UB; u++) {
          let ph = pb[u] + iB[u]; if (ph >= 1) ph -= 1; pb[u] = ph;
          let x = ph;
          if (wB === 1) { x *= rB; x -= x | 0; } else if (wB === 2) x = x < dB ? 0.5 * x / dB : 0.5 + 0.5 * (x - dB) / (1 - dB);
          const id = x * N, j = id | 0, fr = id - j;
          const q0 = TB[o0 + j], qa = q0 + (TB[o0 + j + 1] - q0) * fr, q1 = TB[o1 + j], qb = q1 + (TB[o1 + j + 1] - q1) * fr;
          const s = qa + (qb - qa) * ff;
          bL += s * lB[u]; bR += s * rgB[u]; bm += s;
        }
        bm *= invUB;
      }
      let xL = bL, xR = bR;
      if (aOn) {
        const fp = fA0 + dfA * i;
        let f0 = fp | 0; if (f0 > FR - 2) f0 = FR - 2;
        const ff = fp - f0, o0 = (f0 * LV + lvA) * ST, o1 = o0 + LV * ST;
        for (let u = 0; u < UA; u++) {
          let ph = pa[u] + iA[u]; if (ph >= 1) ph -= 1; pa[u] = ph;
          let x = ph;
          if (wA === 1) { x *= rA; x -= x | 0; }
          else if (wA === 2) x = x < dA ? 0.5 * x / dA : 0.5 + 0.5 * (x - dA) / (1 - dA);
          else if (wA === 3) { x += fmA * bm; x -= Math.floor(x); }
          const id = x * N;
          let j = id | 0; if (j >= N) j = N - 1;
          const fr = id - j;
          const q0 = TA[o0 + j], qa = q0 + (TA[o0 + j + 1] - q0) * fr, q1 = TA[o1 + j], qb = q1 + (TA[o1 + j + 1] - q1) * fr;
          let s = qa + (qb - qa) * ff;
          if (wA === 4) s *= 1 - wa + wa * bm;
          xL += s * lA[u]; xR += s * rgA[u];
        }
      }
      if (noi > 0) { xL += (Math.random() * 2 - 1) * noi; xR += (Math.random() * 2 - 1) * noi; }
      if (fOn) {
        if (drv) { xL = th(xL * drv); xR = th(xR * drv); }
        switch (ft) {
          case 0: xL = svf(z, 0, xL, a1, a2, a3); xR = svf(z, 6, xR, a1, a2, a3); break;
          case 1: xL = svf(z, 2, svf(z, 0, xL, b1, b2, b3), a1, a2, a3); xR = svf(z, 8, svf(z, 6, xR, b1, b2, b3), a1, a2, a3); break;
          case 2: svf(z, 0, xL, a1, a2, a3); xL = BP * k; svf(z, 6, xR, a1, a2, a3); xR = BP * k; break;
          case 3: { let l = svf(z, 0, xL, a1, a2, a3); xL = xL - k * BP - l; l = svf(z, 6, xR, a1, a2, a3); xR = xR - k * BP - l; break; }
          case 4: svf(z, 0, xL, a1, a2, a3); xL -= k * BP; svf(z, 6, xR, a1, a2, a3); xR -= k * BP; break;
          case 5: {
            let yl = 0, yr = 0;
            svf(z, 0, xL, F[0], F[1], F[2]); yl += BP * F[3]; svf(z, 6, xR, F[0], F[1], F[2]); yr += BP * F[3];
            svf(z, 2, xL, F[4], F[5], F[6]); yl += BP * F[7] * 0.7; svf(z, 8, xR, F[4], F[5], F[6]); yr += BP * F[7] * 0.7;
            svf(z, 4, xL, F[8], F[9], F[10]); yl += BP * F[11] * 0.35; svf(z, 10, xR, F[8], F[9], F[10]); yr += BP * F[11] * 0.35;
            xL = yl * 2.2; xR = yr * 2.2; break;
          }
          case 6: {
            let rp = cw - D; if (rp < 0) rp += 4096;
            const r0 = rp | 0, fr = rp - r0, r1 = (r0 + 1) & 4095;
            cdL += 0.6 * (cL[r0] + (cL[r1] - cL[r0]) * fr - cdL);
            cdR += 0.6 * (cR[r0] + (cR[r1] - cR[r0]) * fr - cdR);
            const yl = th(xL + fb * cdL), yr = th(xR + fb * cdR);
            cL[cw] = yl; cR[cw] = yr; cw = (cw + 1) & 4095;
            xL = yl * (1 - fb * 0.6); xR = yr * (1 - fb * 0.6); break;
          }
        }
      }
      mL[i] += xL * g * 0.6; mR[i] += xR * g * 0.6;
      if (subL > 0) {
        ps += incS; if (ps >= 1) ps -= 1;
        mS[i] += (subTri ? (ps < 0.5 ? 4 * ps - 1 : 3 - 4 * ps) : Math.sin(TAU * ps)) * subL * g;
      }
      g += dg;
    }
    v.ps = ps; v.cw = cw; v.cdL = cdL; v.cdR = cdR;
    if (v.st[0] === 0 && v.g < 1e-5) { v.g = 0; v.fpA = v.fpB = -1; }
    if (!(z[0] === z[0]) || !(z[1] === z[1]) || !(cdL === cdL)) v.reset();
  }
}

const SF = { PDEF, TABLES, DIVB, N, LV, FR, ST, defaults, buildTables, Engine };
if (typeof registerProcessor === 'function') {
  class P extends AudioWorkletProcessor {
    constructor(opts) {
      super();
      this.e = new Engine(sampleRate);
      const po = opts && opts.processorOptions;
      if (po && po.params) this.e.msg({ t: 'p', p: po.params });
      if (po && po.events) this.e.msg({ t: 'batch', list: po.events });
      this.port.onmessage = e => this.e.msg(e.data);
      this.port.postMessage({ t: 'ready' });
    }
    process(i, o) {
      const out = o[0];
      this.e.process(out[0], out[1] || out[0], out[0].length, currentTime);
      return true;
    }
  }
  registerProcessor('subforge', P);
} else {
  G.SF = SF;
  if (typeof module !== 'undefined') module.exports = SF;
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
