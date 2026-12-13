{
const SF = window.SF, FACTORY = window.SF_PRESETS;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

const CAT = { Reese: '#53c7ff', Growl: '#ff4b3a', Formant: '#ffb020', Yoi: '#ff6bb0', Wobble: '#a493ff', Riddim: '#ff7a1a', Sub: '#2fd6b8', Neuro: '#d9e94a', Screech: '#ff4fe0', Pluck: '#7fe0ff', User: '#efece5' };
const DIVS = ['1/1', '1/2', '1/4', '1/4T', '1/8', '1/8T', '1/16', '1/16T', '1/32'];
const WARPA = ['Off', 'Sync', 'Squash', 'FM from B', 'Ring from B'], WARPB = ['Off', 'Sync', 'Squash'];
const FTYPES = ['LP 12', 'LP 24', 'Band', 'High', 'Notch', 'Formant', 'Comb'];
const DTYPES = ['Off', 'Soft', 'Hard', 'Fold', 'Tube', 'Crush', 'Rectify'];
const LSHP = ['Sine', 'Triangle', 'Saw down', 'Saw up', 'Square', 'Random', 'Pluck', 'Steps'];
const MSRC = ['None', 'LFO 1', 'LFO 2', 'Env 2', 'Velocity', 'Note'];
const MDST = ['None', 'Cutoff', 'A position', 'B position', 'A warp', 'B warp', 'Pitch', 'Drive', 'Amp', 'Resonance', 'A detune'];
const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MAC = ['Morph', 'Tone', 'Wobble', 'Dirt'];
const RIFFS = [
  ['Halftime', [[0, 6, 0], [8, 2, 0], [10, 2, 3], [12, 4, -2]]],
  ['Riddim', [[0, 1, 0], [2, 1, 0], [3, 1, 0], [6, 2, 0], [8, 1, 0], [10, 1, 0], [11, 1, 0], [14, 2, 0]]],
  ['Rolling', [[0, 2, 0], [2, 2, 0], [4, 2, 12], [6, 2, 0], [8, 2, 3], [10, 2, 0], [12, 2, 5], [14, 2, 7]]],
  ['Call', [[0, 3, 0], [4, 3, 7], [8, 3, 5], [12, 4, 3]]],
  ['Neuro', [[0, 1, 0], [1, 1, 0], [3, 2, 12], [6, 1, 0], [7, 1, -2], [8, 3, 0], [12, 1, 3], [13, 1, 0], [14, 2, 10]]],
  ['Slides', [[0, 4, 0], [3, 3, 7], [6, 3, 12], [8, 8, 0]]],
  ['Drone', [[0, 16, 0]]]
];

const PD = {};
for (const d of SF.PDEF) PD[d[0]] = { id: d[0], min: d[1], max: d[2], def: d[3], k: d[4] };
const LAB = { Pos: 'Position', Lvl: 'Level', Oct: 'Octave', Semi: 'Semi', Fine: 'Fine', Uni: 'Unison', Det: 'Detune', Wid: 'Width', WAmt: 'Warp' };
const LABEL = { subLvl: 'Sub', noi: 'Noise', fCut: 'Cutoff', fRes: 'Reso', fDrv: 'Drive', fEnv: 'Env 2', fKey: 'Key track',
  vA: 'Attack', vD: 'Decay', vS: 'Sustain', vR: 'Release', eA: 'Attack', eD: 'Decay', eS: 'Sustain', eR: 'Release',
  l2Hz: 'Rate', dAmt: 'Drive', dMix: 'Mix', glide: 'Glide', vol: 'Volume', eqLo: 'Low', eqHi: 'High', ott: 'OTT', dly: 'Delay', rev: 'Reverb' };
for (const k in LAB) { LABEL['a' + k] = LAB[k]; LABEL['b' + k] = LAB[k]; }
const BIP = /^(aFine|bFine|aSemi|bSemi|aOct|bOct|fEnv|m\da|eqLo|eqHi)$/;
const FXK = /^(eqLo|eqHi|ott|dly|rev)$/;

function fromN(d, n) {
  let v = d.k === 'e' ? d.min * Math.pow(d.max / d.min, n) : d.k === 'q' ? d.min + (d.max - d.min) * n * n : d.min + (d.max - d.min) * n;
  return d.k === 'i' || d.k === 'b' ? Math.round(v) : v;
}
function toN(d, v) {
  if (d.k === 'e') return clamp(Math.log(v / d.min) / Math.log(d.max / d.min));
  if (d.k === 'q') return clamp(Math.sqrt((v - d.min) / (d.max - d.min)));
  return clamp((v - d.min) / (d.max - d.min));
}
function fmt(id, v) {
  if (/^(vA|vD|vR|eA|eD|eR|glide)$/.test(id)) return v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(2) + ' s';
  if (/Oct|Semi|Uni/.test(id)) return (v > 0 && !/Uni/.test(id) ? '+' : '') + Math.round(v);
  if (/Fine/.test(id)) return Math.round(v) + ' ct';
  if (id === 'l2Hz') return v.toFixed(v < 1 ? 2 : 1) + ' Hz';
  if (/^eq/.test(id)) return (v > 0 ? '+' : '') + v.toFixed(1) + ' dB';
  if (id === 'fCut') {
    if (P.fType === 5) { const p = v * 4, i = Math.min(3, p | 0), f = p - i; return 'UOAEI'[i] + (f > 0.15 && f < 0.85 ? '→' + 'UOAEI'[i + 1] : ''); }
    const hz = P.fType === 6 ? 40 * Math.pow(100, v) : 20 * Math.pow(2, v * 10);
    return hz < 1000 ? Math.round(hz) + ' Hz' : (hz / 1000).toFixed(1) + ' k';
  }
  if (BIP.test(id)) return (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
  return Math.round(v * 100) + '%';
}

/* ---------- state ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('sf1.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sf1.' + k, JSON.stringify(v)); } catch (e) { } }
};
let USER = store.get('user', []), FAV = new Set(store.get('fav', []));
let ALL = FACTORY.concat(USER);
let P = SF.defaults(), cur = 0, dirty = false, macros = [0.5, 0.5, 0.5, 0.5];
let bpm = 140, key = 5, oct = 2, riffIdx = 0, beatOn = true, riffOn = true, hold = false;
const hist = [];
const saved = store.get('state', null);
if (saved && saved.P) {
  Object.assign(P, saved.P); cur = Math.min(saved.cur | 0, ALL.length - 1); dirty = !!saved.dirty;
  macros = saved.mac || macros; bpm = saved.bpm || 140; key = saved.key ?? 5; oct = saved.oct ?? 2;
  riffIdx = saved.riff | 0; beatOn = saved.beat ?? true; riffOn = saved.riffOn ?? true;
} else Object.assign(P, FACTORY[0].p);
let saveT = 0;
function flush() { clearTimeout(saveT); store.set('state', { P, cur, dirty, mac: macros, bpm, key, oct, riff: riffIdx, beat: beatOn, riffOn }); }
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 400); }
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* ---------- audio ---------- */
let ctx = null, post = () => { }, an = null, fx = {}, noiseBuf = null;
const linkSt = {};
function link(k, on, a, b) { if (linkSt[k] !== on) { linkSt[k] = on; try { on ? a() : b(); } catch (e) { } } }

function buildFx() {
  const c = ctx, G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const bq = (type, f, q = 0.707) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
  fx.in = G(1);
  fx.lo = c.createBiquadFilter(); fx.lo.type = 'lowshelf'; fx.lo.frequency.value = 110;
  fx.hi = c.createBiquadFilter(); fx.hi.type = 'highshelf'; fx.hi.frequency.value = 5000;
  fx.pre = G(1); fx.bus = G(1); fx.dry = G(1); fx.wet = G(0); fx.bands = G(1);
  chain(fx.in, fx.lo, fx.hi, fx.pre, fx.dry, fx.bus);
  const comp = () => { const k = c.createDynamicsCompressor(); k.threshold.value = -32; k.knee.value = 8; k.ratio.value = 10; k.attack.value = 0.003; k.release.value = 0.09; return k; };
  chain(fx.bands, bq('lowpass', 250), bq('lowpass', 250), comp(), G(2.2), fx.wet);
  chain(fx.bands, bq('highpass', 250), bq('highpass', 250), bq('lowpass', 2500), bq('lowpass', 2500), comp(), G(2.8), fx.wet);
  chain(fx.bands, bq('highpass', 2500), bq('highpass', 2500), comp(), G(3.2), fx.wet);
  fx.wet.connect(fx.bus);
  fx.master = G(1);
  an = c.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.7;
  fx.bus.connect(an); fx.bus.connect(fx.master);
  fx.dSend = G(0); fx.dl = c.createDelay(2); fx.fb = G(0.35); const dlp = bq('lowpass', 3200);
  chain(fx.dSend, fx.dl, dlp, fx.fb, fx.dl); dlp.connect(fx.master);
  fx.rSend = G(0); fx.conv = c.createConvolver();
  const len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let s = 0; for (let i = 0; i < len; i++) { s = s * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = s * Math.pow(1 - i / len, 3); } }
  fx.conv.buffer = ir; chain(fx.rSend, fx.conv, fx.master);
  fx.drums = G(0.55); fx.drums.connect(fx.master);
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  chain(fx.master, lim, G(0.95), c.destination);
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}
function applyFx() {
  if (!ctx) return;
  const t = ctx.currentTime, o = clamp(P.ott + (macros[3] - 0.5) * 0.6);
  fx.lo.gain.setTargetAtTime(P.eqLo, t, 0.02); fx.hi.gain.setTargetAtTime(P.eqHi, t, 0.02);
  fx.dry.gain.setTargetAtTime(1 - o * 0.6, t, 0.03); fx.wet.gain.setTargetAtTime(o, t, 0.03);
  link('ott', o > 0.005, () => fx.pre.connect(fx.bands), () => fx.pre.disconnect(fx.bands));
  fx.dSend.gain.setTargetAtTime(P.dly * 0.5, t, 0.03); fx.fb.gain.setTargetAtTime(0.25 + P.dly * 0.35, t, 0.03);
  fx.dl.delayTime.setTargetAtTime(60 / bpm * 0.75, t, 0.05);
  link('dly', P.dly > 0.005, () => fx.bus.connect(fx.dSend), () => fx.bus.disconnect(fx.dSend));
  fx.rSend.gain.setTargetAtTime(P.rev * 0.7, t, 0.03);
  link('rev', P.rev > 0.005, () => fx.bus.connect(fx.rSend), () => fx.bus.disconnect(fx.rSend));
}
async function startAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC({ latencyHint: 'interactive' });
  ctx.resume();
  buildFx();
  let node;
  try {
    await ctx.audioWorklet.addModule('engine.js');
    node = new AudioWorkletNode(ctx, 'subforge', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
    post = m => node.port.postMessage(m);
  } catch (e) {
    const eng = new SF.Engine(ctx.sampleRate);
    node = ctx.createScriptProcessor(1024, 1, 2);
    node.onaudioprocess = ev => { const o = ev.outputBuffer; eng.process(o.getChannelData(0), o.getChannelData(1), o.length, ev.playbackTime); };
    post = m => eng.msg(m);
  }
  node.connect(fx.in);
  sendAll();
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden && !playing) ctx.suspend(); else if (!document.hidden) ctx.resume();
  });
}
function sendAll() {
  post({ t: 'p', p: Object.assign({}, P) }); post({ t: 'bpm', v: bpm });
  macros.forEach((v, i) => post({ t: 'm', i, v }));
  applyFx();
}

/* ---------- drums ---------- */
function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
  g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
  o.connect(g).connect(fx.drums); o.start(t); o.stop(t + 0.45);
  const d = fx.in.gain; d.cancelScheduledValues(t); d.setValueAtTime(0.35, t); d.linearRampToValueAtTime(1, t + 0.18);
}
function noiseHit(t, type, f, q, lvl, dec) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(lvl, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
  s.connect(b).connect(g).connect(fx.drums); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.02);
}
function snare(t) {
  noiseHit(t, 'bandpass', 1900, 0.8, 1.1, 0.24);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 185;
  g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.connect(g).connect(fx.drums); o.start(t); o.stop(t + 0.14);
}

/* ---------- transport ---------- */
let playing = false, step = 0, nextT = 0, timer = 0;
const uiq = [];
function root() { return 12 * (oct + 1) + key; }
function sched() {
  const sd = 60 / bpm / 4;
  while (nextT < ctx.currentTime + 0.12) {
    const t = nextT, s = step;
    if (beatOn) {
      if (s === 0 || s === 10) kick(t);
      if (s === 8) snare(t);
      if (s % 2 === 0) noiseHit(t, 'highpass', 7500, 0.7, s % 4 === 2 ? 0.35 : 0.18, 0.05);
    }
    if (riffOn) for (const r of RIFFS[riffIdx][1]) if (r[0] === s) {
      const n = root() + r[2], off = t + r[1] * sd - 0.012;
      post({ t: 'on', n, v: 0.9, at: t }); post({ t: 'off', n, at: off });
      uiq.push({ t, f: () => keyLight(n, true) }, { t: off, f: () => keyLight(n, false) });
    }
    uiq.push({ t, f: () => stepLight(s) });
    nextT += sd; step = (step + 1) % 16;
  }
}
function setPlaying(on) {
  if (!ctx) return;
  playing = on;
  $('#pbtn').innerHTML = on ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>';
  clearInterval(timer);
  if (on) { ctx.resume(); step = 0; nextT = ctx.currentTime + 0.06; sched(); timer = setInterval(sched, 25); }
  else { post({ t: 'clear' }); post({ t: 'panic' }); uiq.length = 0; stepLight(-1); $$('#kb .on').forEach(k => k.classList.remove('on')); }
}
function stepLight(s) { $$('#steps i').forEach((el, i) => el.classList.toggle('on', i === s)); }
function riffSteps() { const on = new Set(RIFFS[riffIdx][1].map(r => r[0])); $$('#steps i').forEach((el, i) => el.classList.toggle('n', riffOn && on.has(i))); }

/* ---------- notes ---------- */
function noteOn(n, v = 0.85) { post({ t: 'on', n, v }); keyLight(n, true); }
function noteOff(n) { post({ t: 'off', n }); keyLight(n, false); }
function keyLight(n, on) { const k = $('#kb [data-n="' + n + '"]'); if (k) k.classList.toggle('on', on); }

/* ---------- controls ---------- */
function knobH(id, lab) {
  return `<div class="knob" tabindex="0" role="slider" aria-label="${lab}" data-k="${id}"><svg viewBox="0 0 48 48"><circle class="t" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="75 100" transform="rotate(135 24 24)"/><circle class="v" cx="24" cy="24" r="20" pathLength="100" transform="rotate(135 24 24)"/><circle class="c" cx="24" cy="24" r="14"/><line class="d" x1="24" y1="24" x2="24" y2="13"/></svg><b>${lab}</b><i></i></div>`;
}
const K = (...ids) => `<div class="row">${ids.map(id => knobH(id, LABEL[id] || id)).join('')}</div>`;
const S = (id, opts) => `<div class="seg" data-s="${id}">${opts.map((o, i) => `<button data-v="${i}">${o}</button>`).join('')}</div>`;
const T = (id, txt) => `<button class="tog" data-b="${id}">${txt}</button>`;
const card = (title, right, body) => `<div class="card"><div class="ch"><h3>${title}</h3>${right || ''}</div>${body}</div>`;
const lbl = t => `<div class="lbl">${t}</div>`;
function oscCard(x, name, warps) {
  return card(name, T(x + 'On', 'On'), `<canvas class="wt" id="wt${x}"></canvas>${S(x + 'Tab', SF.TABLES)}${K(x + 'Pos', x + 'Lvl', x + 'Uni', x + 'Det', x + 'Wid')}${K(x + 'Oct', x + 'Semi', x + 'Fine', x + 'WAmt')}${lbl('Warp mode')}${S(x + 'Warp', warps)}`);
}
$('#osc').innerHTML = oscCard('a', 'Oscillator A', WARPA) + oscCard('b', 'Oscillator B', WARPB) +
  card('Sub and noise', '', `${K('subLvl', 'noi')}${lbl('Sub octave')}${S('subOct', ['−1 oct', '−2 oct'])}${lbl('Sub shape')}${S('subShp', ['Sine', 'Triangle'])}`);
$('#flt').innerHTML = card('Filter', T('fOn', 'On'), `${S('fType', FTYPES)}${K('fCut', 'fRes', 'fDrv', 'fEnv', 'fKey')}`) +
  card('Amp envelope', '', K('vA', 'vD', 'vS', 'vR')) +
  card('Envelope 2', '', K('eA', 'eD', 'eS', 'eR') + lbl('Env 2 drives the filter through its Env 2 knob, or anything else in the Mod tab.'));
$('#mod').innerHTML = card('LFO 1 · tempo synced', T('l1Rtg', 'Retrig'), `${lbl('Rate')}${S('l1Rate', DIVS)}${lbl('Shape')}${S('l1Shp', LSHP)}`) +
  card('LFO 2 · free', '', `${S('l2Shp', LSHP)}${K('l2Hz')}`) +
  card('Mod matrix', '', [1, 2, 3, 4].map(s => `<div class="mrow"><select data-sel="m${s}s" aria-label="Source ${s}">${MSRC.map((o, i) => `<option value="${i}">${o}</option>`).join('')}</select><select data-sel="m${s}d" aria-label="Destination ${s}">${MDST.map((o, i) => `<option value="${i}">${o}</option>`).join('')}</select>${knobH('m' + s + 'a', 'Amount')}</div>`).join('') + lbl('The Wobble macro scales every LFO 1 route.'));
$('#fx').innerHTML = card('Distortion', '', `${S('dType', DTYPES)}${K('dAmt', 'dMix')}`) +
  card('OTT and EQ', '', K('ott', 'eqLo', 'eqHi')) +
  card('Space', '', K('dly', 'rev')) +
  card('Voice', '', K('glide', 'vol'));
$('#macros').innerHTML = MAC.map((m, i) => knobH('M' + i, m)).join('');
$('#wrate').outerHTML = S('l1Rate', DIVS);
$('#rtg').outerHTML = T('l1Rtg', 'Retrig');
$('#steps').innerHTML = '<i></i>'.repeat(16);

const isMac = id => id.length === 2 && id[0] === 'M';
function getV(id) { return isMac(id) ? macros[+id[1]] : P[id]; }
function getN(id) { return isMac(id) ? macros[+id[1]] : toN(PD[id], P[id]); }
function drawKnob(el) {
  const id = el.dataset.k, n = getN(id), v = $('.v', el), bip = !isMac(id) && BIP.test(id);
  const d = bip ? 75 * (n - 0.5) : 75 * n, st = bip ? (d < 0 ? 37.5 + d : 37.5) : 0, len = Math.abs(d);
  v.setAttribute('stroke-dasharray', `${len} 200`); v.setAttribute('stroke-dashoffset', -st); v.style.opacity = len < 0.5 ? 0 : 1;
  $('.d', el).setAttribute('transform', `rotate(${-135 + 270 * n} 24 24)`);
  $('i', el).textContent = isMac(id) ? Math.round(n * 100) + '%' : fmt(id, P[id]);
  el.setAttribute('aria-valuetext', $('i', el).textContent);
}
function refresh(id) {
  $$(`.knob[data-k="${id}"]`).forEach(drawKnob);
  $$(`.seg[data-s="${id}"] button`).forEach(b => b.classList.toggle('on', +b.dataset.v === P[id] - PD[id].min));
  $$(`[data-b="${id}"]`).forEach(b => b.classList.toggle('on', !!P[id]));
  $$(`[data-sel="${id}"]`).forEach(s => s.value = P[id]);
  if (id === 'fType') refresh('fCut');
  if (id === 'mono') $('#poly').textContent = P.mono ? 'Mono' : 'Poly';
  if (/^a(Tab|Pos)$/.test(id)) drawWT('a');
  if (/^b(Tab|Pos)$/.test(id)) drawWT('b');
}
function refreshAll() {
  for (const id in PD) refresh(id);
  for (let i = 0; i < 4; i++) $$(`.knob[data-k="M${i}"]`).forEach(drawKnob);
  const p = ALL[cur], c = p ? p.c : 'User';
  document.documentElement.style.setProperty('--acc', CAT[c] || CAT.User);
  $('#pname b').textContent = p ? p.n : 'Init';
  $('#pname span').textContent = c + (dirty ? ' · edited' : '');
  $('#bpm b').textContent = bpm; $('#key b').textContent = KEYS[key];
  $('#beat').classList.toggle('on', beatOn);
  $('#riff b').textContent = riffOn ? RIFFS[riffIdx][0] : 'No riff';
  $('#hold').classList.toggle('on', hold);
  riffSteps();
}
function setP(id, v, quiet) {
  const d = PD[id]; v = d.k === 'i' || d.k === 'b' ? Math.round(clamp(v, d.min, d.max)) : clamp(v, d.min, d.max);
  if (P[id] === v) return;
  P[id] = v; post({ t: 'p', p: { [id]: v } });
  if (FXK.test(id)) applyFx();
  refresh(id);
  if (!quiet && !dirty) { dirty = true; $('#pname span').textContent = (ALL[cur] ? ALL[cur].c : 'User') + ' · edited'; }
  save();
}
function setMacro(i, v) {
  macros[i] = clamp(v); post({ t: 'm', i, v: macros[i] });
  $$(`.knob[data-k="M${i}"]`).forEach(drawKnob);
  if (i === 3) applyFx();
  if (i === 0) { drawWT('a'); drawWT('b'); }
  save();
}
function setN(id, n) { if (isMac(id)) setMacro(+id[1], n); else setP(id, fromN(PD[id], clamp(n))); }
function pushH() { hist.push({ P: Object.assign({}, P), cur, dirty, mac: macros.slice() }); if (hist.length > 40) hist.shift(); }

// knob dragging (vertical, plus a little horizontal), double tap resets
let drag = null;
document.addEventListener('pointerdown', e => {
  const k = e.target.closest('.knob'); if (!k) return;
  e.preventDefault();
  const id = k.dataset.k, now = performance.now();
  if (k._t && now - k._t < 320) { k._t = 0; pushH(); setN(id, isMac(id) ? 0.5 : toN(PD[id], ALL[cur] && ALL[cur].p[id] !== undefined ? ALL[cur].p[id] : PD[id].def)); return; }
  k._t = now; pushH();
  drag = { k, id, x: e.clientX, y: e.clientY, n: getN(id), fine: PD[id] && PD[id].k === 'i' ? 90 : 170 };
  try { k.setPointerCapture(e.pointerId); } catch (_) { }
  k.classList.add('drag');
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  setN(drag.id, drag.n + ((drag.y - e.clientY) + (e.clientX - drag.x) * 0.5) / drag.fine);
});
const endDrag = () => { if (drag) { drag.k.classList.remove('drag'); drag = null; } };
document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', e => {
  const k = e.target.closest && e.target.closest('.knob'); if (!k) return;
  const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
  if (!d) return; e.preventDefault();
  const id = k.dataset.k, st = PD[id] && PD[id].k === 'i' ? 1 / (PD[id].max - PD[id].min) : 0.02;
  setN(id, getN(id) + d * st);
});
document.addEventListener('click', e => {
  const sb = e.target.closest('.seg[data-s] button');
  if (sb) { const id = sb.parentNode.dataset.s; pushH(); setP(id, PD[id].min + +sb.dataset.v); return; }
  const tb = e.target.closest('[data-b]');
  if (tb) { const id = tb.dataset.b; pushH(); setP(id, P[id] ? 0 : 1); }
});
document.addEventListener('change', e => { const s = e.target.closest('[data-sel]'); if (s) { pushH(); setP(s.dataset.sel, +s.value); } });

/* ---------- wavetable view ---------- */
let TBL = null;
function sizeCanvas(c) {
  const r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
  if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
  return [c.width, c.height, r];
}
function drawWT(x) {
  const c = $('#wt' + x);
  if (!c || !$('#osc').classList.contains('on')) return;
  if (!TBL) TBL = SF.buildTables();
  const [w, h, r] = sizeCanvas(c); if (!w) return;
  const g = c.getContext('2d'), T = TBL[P[x + 'Tab']], acc = getComputedStyle(document.documentElement).getPropertyValue('--acc');
  const pos = clamp(P[x + 'Pos'] + macros[0] - 0.5) * (SF.FR - 1), on = P[x + 'On'];
  g.clearRect(0, 0, w, h);
  const ww = w * 0.7, amp = h * 0.2, by = h * 0.66, dx = w * 0.26 / 15, dy = h * 0.38 / 15;
  const line = (frame, f0, f1, ff) => {
    g.beginPath();
    for (let i = 0; i <= 220; i++) {
      const j = Math.floor(i / 220 * (SF.N - 1));
      const a = T[(f0 * SF.LV) * SF.ST + j], b = T[(f1 * SF.LV) * SF.ST + j], v = a + (b - a) * ff;
      const px = w * 0.04 + frame * dx + i / 220 * ww, py = by - frame * dy - v * amp;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
  };
  g.lineWidth = 1 * r; g.strokeStyle = 'rgba(239,236,229,.16)';
  for (let f = SF.FR - 1; f >= 0; f--) line(f, f, f, 0);
  const f0 = Math.min(SF.FR - 2, Math.floor(pos));
  g.lineWidth = 2.5 * r; g.strokeStyle = on ? acc : '#555';
  line(pos, f0, f0 + 1, pos - f0);
}

/* ---------- XY pad and scope ---------- */
const xy = $('#xy'), xyc = $('#xy canvas'), scope = $('#scope');
let xyId = null, xyNote = null;
const trail = [];
function xyMove(e) {
  const r = xy.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height);
  setMacro(0, x); setMacro(1, 1 - y);
  trail.push({ x, y, t: performance.now() }); if (trail.length > 40) trail.shift();
}
xy.addEventListener('pointerdown', e => {
  if (!ctx) return;
  e.preventDefault(); xyId = e.pointerId;
  try { xy.setPointerCapture(e.pointerId); } catch (_) { }
  $('#xy .hint').style.opacity = 0;
  xyMove(e);
  if (!(playing && riffOn)) { xyNote = root(); noteOn(xyNote, 0.9); }
});
xy.addEventListener('pointermove', e => { if (e.pointerId === xyId) xyMove(e); });
const xyEnd = e => { if (e.pointerId !== xyId) return; xyId = null; if (xyNote !== null) { noteOff(xyNote); xyNote = null; } };
xy.addEventListener('pointerup', xyEnd); xy.addEventListener('pointercancel', xyEnd);

let tbuf = null, fbuf = null, frame = 0, rms = 0;
function draw() {
  requestAnimationFrame(draw);
  if (++frame % 2 || document.hidden || !ctx) return;
  const now = ctx.currentTime;
  while (uiq.length && uiq[0].t <= now) uiq.shift().f();
  if (uiq.length > 1) uiq.sort((a, b) => a.t - b.t);
  if (!$('section#play').classList.contains('on')) return;
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc');
  if (!tbuf) { tbuf = new Float32Array(an.fftSize); fbuf = new Uint8Array(an.frequencyBinCount); }
  an.getFloatTimeDomainData(tbuf); an.getByteFrequencyData(fbuf);
  let s = 0; for (let i = 0; i < tbuf.length; i += 4) s += tbuf[i] * tbuf[i];
  rms = rms * 0.6 + Math.sqrt(s / (tbuf.length / 4)) * 0.4;
  // scope
  let [w, h, r] = sizeCanvas(scope), g = scope.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.fillStyle = acc; g.globalAlpha = 0.22;
  const bars = 56, ny = ctx.sampleRate / 2;
  for (let b = 0; b < bars; b++) {
    const f = 30 * Math.pow(400, b / bars), i = Math.min(fbuf.length - 1, Math.round(f / ny * fbuf.length)), v = fbuf[i] / 255;
    g.fillRect(b / bars * w, h - v * h, w / bars - r, v * h);
  }
  g.globalAlpha = 1;
  let tr = 0; for (let i = 1; i < 1000; i++) if (tbuf[i - 1] < 0 && tbuf[i] >= 0) { tr = i; break; }
  const span = 1024, sc = h * 0.42 / Math.max(0.35, Math.min(1, rms * 3));
  g.beginPath();
  for (let i = 0; i < span; i += 2) { const px = i / span * w, py = h / 2 - tbuf[tr + i] * sc; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.strokeStyle = acc; g.globalAlpha = 0.25; g.lineWidth = 6 * r; g.stroke();
  g.globalAlpha = 1; g.lineWidth = 2 * r; g.stroke();
  // xy
  [w, h, r] = sizeCanvas(xyc); g = xyc.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.strokeStyle = 'rgba(239,236,229,.07)'; g.lineWidth = r;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  const t = performance.now();
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i], life = 1 - (t - b.t) / 700; if (life <= 0) continue;
    g.strokeStyle = acc; g.globalAlpha = life * 0.7; g.lineWidth = (3 + life * 10) * r; g.lineCap = 'round';
    g.beginPath(); g.moveTo(a.x * w, a.y * h); g.lineTo(b.x * w, b.y * h); g.stroke();
  }
  g.globalAlpha = 1;
  const cx = macros[0] * w, cy = (1 - macros[1]) * h, rad = (12 + Math.min(1, rms * 2.5) * 26) * r;
  g.fillStyle = acc; g.globalAlpha = 0.18; g.beginPath(); g.arc(cx, cy, rad * 1.9, 0, 7); g.fill();
  g.globalAlpha = 1; g.beginPath(); g.arc(cx, cy, rad * 0.55, 0, 7); g.fill();
  g.strokeStyle = acc; g.lineWidth = 2 * r; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.stroke();
}

/* ---------- keyboard ---------- */
const kb = $('#kb'), held = new Map(), latched = new Set();
function buildKb() {
  const base = 12 * (oct + 1), W = [0, 2, 4, 5, 7, 9, 11], B = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 }, ww = 100 / 14;
  let h = '';
  for (let o = 0; o < 2; o++) for (const s of W) h += `<div class="w" data-n="${base + o * 12 + s}">${s === 0 ? 'C' + (oct + o) : ''}</div>`;
  for (let o = 0; o < 2; o++) for (const s in B) h += `<div class="bk" data-n="${base + o * 12 + +s}" style="left:${(o * 7 + B[s] + 1) * ww - ww * 0.31}%;width:${ww * 0.62}%"></div>`;
  kb.innerHTML = h; $('#oct').textContent = 'C' + oct;
}
function noteAt(e) { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.dataset && el.dataset.n !== undefined && kb.contains(el) ? +el.dataset.n : null; }
function velAt(e) { const r = kb.getBoundingClientRect(); return 0.55 + 0.45 * clamp((e.clientY - r.top) / r.height); }
function press(n, v) {
  if (hold) {
    if (latched.has(n)) { latched.delete(n); noteOff(n); return; }
    if (P.mono) { for (const l of latched) noteOff(l); latched.clear(); }
    latched.add(n);
  }
  noteOn(n, v);
}
function release(n) { if (!hold) noteOff(n); }
kb.addEventListener('pointerdown', e => {
  if (!ctx) return;
  e.preventDefault();
  try { kb.setPointerCapture(e.pointerId); } catch (_) { }
  const n = noteAt(e); if (n === null) return;
  held.set(e.pointerId, n); press(n, velAt(e));
});
kb.addEventListener('pointermove', e => {
  if (!held.has(e.pointerId)) return;
  const n = noteAt(e), o = held.get(e.pointerId);
  if (n !== null && n !== o) { held.set(e.pointerId, n); press(n, velAt(e)); release(o); }
});
const kbEnd = e => { const n = held.get(e.pointerId); held.delete(e.pointerId); if (n !== undefined) release(n); };
kb.addEventListener('pointerup', kbEnd); kb.addEventListener('pointercancel', kbEnd);
function allOff() { for (const l of latched) noteOff(l); latched.clear(); for (const n of held.values()) noteOff(n); held.clear(); }
$('#odn').onclick = () => { if (oct > 0) { allOff(); oct--; buildKb(); save(); } };
$('#oup').onclick = () => { if (oct < 4) { allOff(); oct++; buildKb(); save(); } };
$('#hold').onclick = () => { hold = !hold; if (!hold) { for (const l of latched) noteOff(l); latched.clear(); } refreshAll(); };
$('#poly').onclick = () => { allOff(); setP('mono', P.mono ? 0 : 1); };

/* ---------- transport controls ---------- */
$('#pbtn').onclick = () => setPlaying(!playing);
$('#beat').onclick = () => { beatOn = !beatOn; refreshAll(); save(); };
$('#riff').onclick = () => {
  if (!riffOn) { riffOn = true; riffIdx = 0; } else if (riffIdx === RIFFS.length - 1) { riffOn = false; post({ t: 'clear' }); post({ t: 'panic' }); } else riffIdx++;
  refreshAll(); save();
};
$('#key').onclick = () => { key = (key + 1) % 12; refreshAll(); save(); };
(() => {
  const el = $('#bpm'); let st = null;
  el.addEventListener('pointerdown', e => { st = { y: e.clientY, b: bpm }; try { el.setPointerCapture(e.pointerId); } catch (_) { } });
  el.addEventListener('pointermove', e => {
    if (!st) return;
    const nb = Math.round(clamp(st.b + (st.y - e.clientY) / 4, 70, 200));
    if (nb !== bpm) { bpm = nb; post({ t: 'bpm', v: bpm }); applyFx(); $('#bpm b').textContent = bpm; save(); }
  });
  const end = () => { st = null; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();

/* ---------- tabs ---------- */
$('#tabs').onclick = e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  $$('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('main section').forEach(s => s.classList.toggle('on', s.id === b.dataset.t));
  $('main').scrollTop = 0;
  if (b.dataset.t === 'osc') { drawWT('a'); drawWT('b'); }
};

/* ---------- presets ---------- */
let fcat = 'All', fq = '';
function filtered() {
  const q = fq.trim().toLowerCase();
  return ALL.map((p, i) => i).filter(i => {
    const p = ALL[i];
    if (fcat === 'Favourites' && !FAV.has(p.n)) return false;
    if (fcat !== 'All' && fcat !== 'Favourites' && p.c !== fcat) return false;
    return !q || p.n.toLowerCase().includes(q) || p.c.toLowerCase().includes(q);
  });
}
const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
const XIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function renderList() {
  const cats = ['All', 'Favourites', ...Object.keys(CAT).filter(c => c !== 'User'), ...(USER.length ? ['User'] : [])];
  $('#pcats').innerHTML = cats.map(c => `<button data-c="${c}" class="${c === fcat ? 'on' : ''}">${c}</button>`).join('');
  const L = filtered();
  $('#plist').innerHTML = L.length ? L.map(i => {
    const p = ALL[i], u = i >= FACTORY.length;
    return `<div class="pi ${i === cur ? 'on' : ''}" data-i="${i}" role="button" tabindex="0"><span class="dot" style="background:${CAT[p.c] || CAT.User}"></span><span class="nm">${esc(p.n)}</span><span class="ct">${esc(p.c)}</span>${u ? `<button class="st" data-del="${i - FACTORY.length}" aria-label="Delete">${XIC}</button>` : `<button class="st ${FAV.has(p.n) ? 'on' : ''}" data-fav="${esc(p.n)}" aria-label="Favourite">${STAR}</button>`}</div>`;
  }).join('') : '<p class="lbl" style="text-align:center;margin-top:30px">Nothing here yet. Star presets to collect them.</p>';
}
function loadPreset(i, audition) {
  pushH();
  cur = i; dirty = false;
  P = Object.assign(SF.defaults(), ALL[i].p);
  macros = [0.5, 0.5, 0.5, 0.5];
  sendAll(); refreshAll(); save();
  if (audition && ctx && !playing && !held.size && xyNote === null) {
    const n = root(), t = ctx.currentTime + 0.02;
    post({ t: 'on', n, v: 0.9, at: t }); post({ t: 'off', n, at: t + 0.9 });
  }
}
function step1(d) {
  const L = filtered(), list = L.length ? L : ALL.map((_, i) => i);
  let k = list.indexOf(cur);
  k = k < 0 ? 0 : (k + d + list.length) % list.length;
  loadPreset(list[k], true);
}
$('#prev').onclick = () => step1(-1); $('#next').onclick = () => step1(1);
$('#pname').onclick = () => { renderList(); $('#pov').classList.add('on'); const a = $('#plist .pi.on'); if (a) a.scrollIntoView({ block: 'center' }); };
$('#pclose').onclick = () => $('#pov').classList.remove('on');
$('#pov').onclick = e => { if (e.target.id === 'pov') $('#pov').classList.remove('on'); };
$('#psearch').oninput = e => { fq = e.target.value; renderList(); };
$('#pcats').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { fcat = b.dataset.c; renderList(); } };
$('#plist').onclick = e => {
  const f = e.target.closest('[data-fav]');
  if (f) { const n = f.dataset.fav; FAV.has(n) ? FAV.delete(n) : FAV.add(n); store.set('fav', [...FAV]); renderList(); return; }
  const d = e.target.closest('[data-del]');
  if (d) {
    const ui = +d.dataset.del, gi = FACTORY.length + ui;
    USER.splice(ui, 1); store.set('user', USER); ALL = FACTORY.concat(USER);
    if (cur === gi) { cur = 0; dirty = true; } else if (cur > gi) cur--;
    refreshAll(); renderList(); save(); return;
  }
  const it = e.target.closest('[data-i]');
  if (it) { loadPreset(+it.dataset.i, true); renderList(); }
};
$('#psave').onsubmit = e => {
  e.preventDefault();
  const name = $('#pnew').value.trim().slice(0, 32) || 'My bass ' + (USER.length + 1);
  USER.push({ n: name, c: 'User', p: Object.assign({}, P) }); store.set('user', USER);
  ALL = FACTORY.concat(USER); cur = ALL.length - 1; dirty = false;
  $('#pnew').value = ''; fcat = 'User'; refreshAll(); renderList(); save(); toast('Saved ' + name);
};

/* ---------- mutate and undo ---------- */
function mutate() {
  pushH();
  const r = Math.random;
  for (const k of ['aPos', 'bPos', 'aDet', 'aWAmt', 'bWAmt', 'fCut', 'fRes', 'fDrv', 'dAmt', 'ott', 'subLvl', 'aWid', 'l2Hz', 'eD', 'eS', 'fEnv', 'm1a', 'm2a', 'm3a', 'm4a', 'bLvl'])
    if (r() < 0.55) P[k] = fromN(PD[k], clamp(toN(PD[k], P[k]) + (r() - 0.5) * 0.35));
  if (r() < 0.3) P.aTab = Math.floor(r() * 9);
  if (r() < 0.2) P.bTab = Math.floor(r() * 9);
  if (r() < 0.25) P.l1Rate = 2 + Math.floor(r() * 6);
  if (r() < 0.2) P.dType = 1 + Math.floor(r() * 6);
  if (r() < 0.15) P.fType = Math.floor(r() * 7);
  if (r() < 0.15) P.aWarp = Math.floor(r() * (P.bOn ? 5 : 3));
  if (r() < 0.2) P.l1Shp = Math.floor(r() * 8);
  P.aOn = 1; P.aLvl = Math.max(P.aLvl, 0.5); P.fCut = Math.max(P.fCut, 0.08);
  dirty = true; sendAll(); refreshAll(); save(); toast('Mutated. Undo to go back.');
}
$('#mut').onclick = mutate;
$('#undo').onclick = () => {
  const h = hist.pop(); if (!h) { toast('Nothing to undo'); return; }
  P = h.P; cur = Math.min(h.cur, ALL.length - 1); dirty = h.dirty; macros = h.mac;
  sendAll(); refreshAll(); save();
};
let toastT = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1400); }

/* ---------- automation hook (used to film the promo; harmless otherwise) ---------- */
window.SFAPP = { setP, setMacro, loadPreset, noteOn, noteOff,
  xy(x, y) { setMacro(0, x); setMacro(1, y); trail.push({ x, y: 1 - y, t: performance.now() }); if (trail.length > 40) trail.shift(); $('#xy .hint').style.opacity = 0; }, names: () => ALL.map(p => p.n), get P() { return P; } };

/* ---------- start ---------- */
buildKb(); refreshAll();
$('#go').onclick = async () => {
  $('#start').style.display = 'none';
  try { await startAudio(); requestAnimationFrame(draw); }
  catch (e) { toast('Audio could not start: ' + e.message); }
};
window.addEventListener('resize', () => { drawWT('a'); drawWT('b'); });
}
