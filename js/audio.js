import { G, WEAPONS, clamp, rr, pick } from './core.js';
import { MORE } from './guns/index.js';
import OLD from './guns/old.js';

// Every sound is made on the fly: a crack, a body and a tail, mixed per voice, placed in the world,
// then run through one limiter and a soft ceiling so nothing can ever get painfully loud.
const MAX_VOICES = 28, MAX_SOURCES = 130, CEILING = .82, GUNS = .55, SIDE = .5;
const PEN = [0, 2, 4, 7, 9];
const semi = n => 2 ** (n / 12);

let X = null;          // the live engine: context, buses, buffers
let cur = null;        // voice being built right now
let unlocked = false, now = 0;

// ---------- engine
function build(ctx) {
  const e = { ctx, voices: [], sources: 0, motors: new Map() };
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  // soft ceiling: straight up to .5, then bends and never passes CEILING
  const clip = ctx.createWaveShaper(), curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) {
    const x = (i / 1024 - 1) * 2, a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < .5 ? a : .5 + (CEILING - .5) * Math.tanh((a - .5) / (CEILING - .5)));
  }
  clip.curve = curve;
  clip.connect(ctx.destination);
  const pre = gain(.5, clip);                       // the curve covers -2..2
  e.master = gain(0, pre);
  const tame = ctx.createBiquadFilter();            // take the edge off the very top
  tame.type = 'highshelf'; tame.frequency.value = 6500; tame.gain.value = -5;
  tame.connect(e.master);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 10; comp.knee.value = 10;
  comp.attack.value = .006; comp.release.value = .12;   // slow enough for the first crack of a shot
  comp.connect(tame);
  const dc = ctx.createBiquadFilter();
  dc.type = 'highpass'; dc.frequency.value = 24;
  dc.connect(comp);
  e.sfx = gain(.8, dc);
  e.ui = gain(.6, dc);
  // guns: mine straight on, everybody else's squeezed into one layer behind it. hush turns both down when something matters more
  e.hush = gain(GUNS, dc);
  e.own = gain(1, e.hush);
  e.side = gain(SIDE, e.hush);
  const crowd = ctx.createDynamicsCompressor();
  crowd.threshold.value = -30; crowd.ratio.value = 9; crowd.knee.value = 8; crowd.attack.value = .005; crowd.release.value = .2;
  crowd.connect(e.side);
  e.rest = gain(.6, crowd);                         // the squeezer makes up for it by itself
  // far away the houses swallow the highs and the boom stays
  const swell = ctx.createBiquadFilter();
  swell.type = 'lowshelf'; swell.frequency.value = 150; swell.gain.value = 6;
  swell.connect(e.rest); e.far = swell;
  const soft = new Float32Array(257);
  for (let i = 0; i < 257; i++) soft[i] = Math.tanh((i / 128 - 1) * 2.6) / Math.tanh(2.6);
  e.soft = soft;
  e.duck = gain(1, dc);
  e.music = gain(0, e.duck);

  const rate = ctx.sampleRate;
  e.noise = ctx.createBuffer(1, rate * 2, rate);
  const d = e.noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, rate * 1.1 | 0, rate);
  for (let c = 0; c < 2; c++) {
    const w = ir.getChannelData(c);
    let s = 0;
    for (let i = 0; i < w.length; i++) { s += ((Math.random() * 2 - 1) - s) * .5; w[i] = s * (1 - i / w.length) ** 3.2; }
  }
  const room = ctx.createConvolver();
  room.buffer = ir;
  room.connect(e.sfx);
  e.rev = gain(.45, room);
  // the slap of a shot between houses: left, right, left again
  const late = (t, pan) => {
    const d = ctx.createDelay(.5), p = ctx.createStereoPanner(), f = ctx.createBiquadFilter();
    d.delayTime.value = t; p.pan.value = pan; f.type = 'lowpass'; f.frequency.value = 1700; f.Q.value = .1;
    d.connect(f); f.connect(p); p.connect(e.hush);
    return { d, f };
  };
  const l = late(.088, -.6), q = late(.131, .6);
  l.f.connect(gain(.6, q.d)); q.f.connect(gain(.45, l.d));
  e.slap = gain(.5, l.d);
  return e;
}

// ---------- voices
function release(v, fade) {
  const i = X.voices.indexOf(v);
  if (i < 0) return;
  X.voices.splice(i, 1);
  X.sources -= v.cost;
  const t = X.ctx.currentTime;
  if (fade) {
    v.out.gain.cancelScheduledValues(t);
    v.out.gain.setTargetAtTime(0, t, .008);
    for (const s of v.src) try { s.stop(t + .05); } catch { /* already over */ }
    v.src[v.src.length - 1].onended = () => cut(v);
  } else cut(v);
}
function cut(v) { for (const n of v.nodes) n.disconnect(); v.src.length = v.nodes.length = 0; }
function sweep() {
  const t = X.ctx.currentTime;
  for (let i = X.voices.length; i--;) if (X.voices[i].end < t) release(X.voices[i]);
}
function voice(name, vol, pan, cutoff, pitch, bus, dur) {
  const c = X.ctx, v = { name, prio: vol * (PRIO[name] || 1), at: c.currentTime, end: c.currentTime, cost: 0, pitch, src: [], nodes: [] };
  v.out = c.createGain();
  v.out.gain.value = vol;
  let n = v.out;
  v.nodes.push(n);
  if (cutoff < 15000) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = .3;
    n.connect(f); v.nodes.push(f); n = f;
  }
  if (Math.abs(pan) > .02) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    n.connect(p); v.nodes.push(p); n = p;
  }
  n.connect(bus);
  v.send = c.createGain();
  v.send.gain.value = vol;
  v.send.connect(X.rev); v.nodes.push(v.send);
  v.bus = bus;
  return v;
}
// make room: quietest and oldest voices go first
function makeRoom(prio) {
  while (X.voices.length >= MAX_VOICES || X.sources > MAX_SOURCES) {
    const t = X.ctx.currentTime;
    let worst = null, low = 1e9;
    for (const v of X.voices) {
      const score = v.prio * (1 - .7 * clamp((t - v.at) / (v.end - v.at + .01), 0, 1));
      if (score < low) { low = score; worst = v; }
    }
    if (!worst || low > prio * 1.5) return false;
    release(worst, true);
  }
  return true;
}

// ---------- building blocks
let mul = 1; // a skin turns the gun down a little and its own extra up
// stay: share of its time it holds before it fades
function env(g, t, v, a, d, stay) {
  v *= mul;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(v, .0002), t + a);
  if (stay) g.gain.setValueAtTime(Math.max(v, .0002), t + a + d * stay);
  g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
}
function finish(src, g, t, d, o) {
  let n = g;
  if (o.pan) { const p = X.ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -.8, .8); g.connect(p); n = p; }
  if (o.to) n.connect(o.to);
  else {
    n.connect(cur.out);
    if (o.rv) { const r = X.ctx.createGain(); r.gain.value = o.rv; n.connect(r); r.connect(cur.send); }
    cur.src.push(src); cur.cost++; X.sources++;
    cur.end = Math.max(cur.end, t + d + .1 + (o.rv ? .05 : 0));
  }
  src.stop(t + d + .1);
}
// own: 1 is only there when I fire, so a crowd stays cheap and mine is the fattest
function tone(type, f0, f1, d, v, o = {}) {
  if (o.own && !cur.own) return;
  const c = X.ctx, k = o.to ? 1 : cur.pitch, t = (o.at || c.currentTime) + (o.dl || 0);
  const s = c.createOscillator(), g = c.createGain();
  s.type = type;
  s.frequency.setValueAtTime(f0 * k, t);
  if (f1 != f0) s.frequency.exponentialRampToValueAtTime(Math.max(f1 * k, 8), t + (o.sw || d));
  env(g, t, v, o.a || .003, d, o.stay);
  let n = s;
  if (o.hard) { const h = c.createWaveShaper(); h.curve = X.soft; n.connect(h); n = h; }
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; }
  if (o.vib) {
    const l = c.createOscillator(), a = c.createGain();
    l.frequency.value = o.vib[0]; a.gain.value = o.vib[1];
    l.connect(a); a.connect(s.frequency); l.start(t); l.stop(t + d + .1);
  }
  n.connect(g);
  s.start(t);
  finish(s, g, t, d + (o.a || .003), o);
}
function noise(type, f0, f1, d, v, o = {}) {
  if (o.own && !cur.own) return;
  const c = X.ctx, t = (o.at || c.currentTime) + (o.dl || 0), k = o.to ? 1 : cur.pitch;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = X.noise; s.loop = true;
  f.type = type; f.Q.value = o.q || .8;
  f.frequency.setValueAtTime(Math.min(f0 * k, 16000), t);
  f.frequency.exponentialRampToValueAtTime(clamp(f1 * k, 20, 16000), t + d);
  env(g, t, v, o.a || .002, d, o.stay);
  s.connect(f); f.connect(g);
  s.start(t, Math.random());
  finish(s, g, t, d + (o.a || .002), o);
}
// push the music down for a moment, scaled by how loud the sound is to you
function dip(a, d) {
  if (!X || !cur) return;
  const t = X.ctx.currentTime, g = X.duck.gain, to = 1 - (1 - a) * Math.min(1, cur.near);
  if (to > .95) return;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(to, t, .008);
  g.setTargetAtTime(1, t + .06, d * .45);
}
// my guns step back for a moment, for what I must not miss
function hush(a, d) {
  const t = X.ctx.currentTime, g = X.hush.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(GUNS * a, t, .006);
  g.setTargetAtTime(GUNS, t + d * .4, d * .4);
}
const notes = (type, base, list, gap, d, v, o = {}) =>
  list.forEach((s, i) => tone(type, base * semi(s), base * semi(s), d, v, { ...o, dl: (o.dl || 0) + i * gap }));
function throat(from, to, end, d, v) {
  const c = X.ctx, t = c.currentTime, s = c.createOscillator(), g = c.createGain(), b = from * cur.pitch;
  s.type = 'sawtooth';
  s.frequency.setValueAtTime(b, t);
  s.frequency.linearRampToValueAtTime(b * to, t + d * .3);
  s.frequency.exponentialRampToValueAtTime(b * end, t + d);
  for (const [f, q, k] of [[rr(750, 1000), 6, 1], [rr(1600, 2300), 8, .6]]) {
    const w = c.createBiquadFilter(), a = c.createGain();
    w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; a.gain.value = k;
    s.connect(w); w.connect(a); a.connect(g);
  }
  env(g, t, v, .015, d, .3);
  s.start(t);
  finish(s, g, t, d + .015, { rv: .5 });
}

// ---------- what shots are made of
// the first 5 ms, hard and bright
const crack = (v, f = 3000, o) => noise('highpass', f, f * .5, .016, v, { a: .0005, ...o });
// the punch in the chest: drops onto f (40 to 130) at once and stays there. Bent a little, so small speakers have it too
const thump = (f, v, d = .12, o) => tone('sine', f * 3.4, f, d, v, { a: .001, sw: .035, hard: 1, ...o });
// metal, wood or glass: partials of f as ratios, the higher the shorter
const bell = (f, list, d, v, o) => list.forEach((k, i) => tone(i ? 'sine' : 'triangle', f * k, f * k * .99, d / (1 + i * .6), v / (1 + i * .5), { a: .001, ...o }));
// small clicks in a row, up: each that much higher
const ticks = (n, gap, f, v, o = {}) => { for (let i = 0; i < n; i++) noise('bandpass', f * (o.up || 1) ** i * rr(.94, 1.06), f * .7, .022, v, { q: 3, ...o, dl: (o.dl || 0) + i * gap }); };
// how many times in a row this weapon was heard, no longer than gap apart, from 0
const rows = new Map();
function streak(gap = .5) {
  const t = X.ctx.currentTime, r = rows.get(cur.key), n = r && t >= r.t && t - r.t < gap ? r.n + 1 : 0;
  rows.set(cur.key, { n, t });
  return n;
}
// the shot comes back from the houses, louder from far away
function tail(v) {
  const g = X.ctx.createGain();
  g.gain.value = v * mul * (cur.own ? 1 : 1.5);
  cur.out.connect(g); g.connect(X.slap); cur.nodes.push(g);
}
// a motor that runs as long as shots keep coming and winds down after the last. One for all shots, so it costs next to nothing.
// f pitch, v, parts: [wave or 'noise', times f, loudness, q], lp, hold seconds until it lets go, down and up seconds. Others get one buzz a shot
function whirr(o) {
  const c = X.ctx, t = c.currentTime, [w, k0, , q] = o.parts[0], f = o.f * cur.pitch;
  if (!cur.own) return w == 'noise' ? noise('bandpass', o.f * k0, o.f * k0 * .8, o.hold * .7, o.v, { q, a: .02 }) : tone(w, o.f * k0, o.f * k0 * .96, o.hold * .7, o.v, { lp: o.lp, a: .008 });
  const key = cur.key + '~', off = t + (o.hold || .15), down = o.down || .5, up = o.up || .08;
  let m = X.motors.get(key);
  if (!m || !X.voices.includes(m.voice)) {
    const shot = cur, v = voice(key, shot.near, 0, 20000, 1, shot.bus), g = c.createGain(), l = c.createBiquadFilter();
    l.type = 'lowpass'; l.frequency.value = o.lp || 2000;
    g.gain.setValueAtTime(0, t); l.connect(g); g.connect(v.out); v.nodes.push(g, l);
    m = { voice: v, g: g.gain, f: [] };
    for (const [w, k, loud, q = 1] of o.parts) {
      const a = c.createGain(), s = w == 'noise' ? c.createBufferSource() : c.createOscillator();
      let p = s.frequency;
      a.gain.value = loud; v.nodes.push(a); a.connect(l);
      if (w == 'noise') {
        const b = c.createBiquadFilter();
        s.buffer = X.noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; s.connect(b); b.connect(a); v.nodes.push(b); p = b.frequency;
      } else { s.type = w; s.connect(a); }
      p.setValueAtTime(f * k * .5, t);
      s.start(t); v.src.push(s); v.cost++; X.sources++; m.f.push([p, k]);
    }
    v.key = key; v.prio = shot.prio * 1.5; X.voices.push(v); X.motors.set(key, m);
  }
  const go = (p, a, b, s, e) => { p.cancelScheduledValues(t); p.setTargetAtTime(a, t, s); p.setTargetAtTime(b, off, e); };
  go(m.g, o.v * mul, 0, up, down / 3.5);
  for (const [p, k] of m.f) go(p, f * k, f * k * .4, up * 1.4, down / 2);
  for (const s of m.voice.src) s.stop(off + down * 1.5);
  m.voice.end = off + down * 1.5 + .05;
}

// ---------- recipes
let hitN = 0, hitT = -9, popN = 0, popT = -9, pickN = 0, pickT = -9;
const S = {
  // explosions
  boom() {
    noise('highpass', 2400, 500, .07, .6);
    tone('sine', 118, 26, .95, 1.25);
    tone('triangle', 75, 28, .5, .6);
    noise('lowpass', 2600, 70, 1.1, 1.05, { rv: .7 });
    const n = X.sources > 70 ? 2 : 5;
    for (let i = 0; i < n; i++) noise('bandpass', rr(600, 2200), rr(200, 500), rr(.03, .08), rr(.1, .3), { dl: rr(.12, .8), q: 2 });
    dip(.12, .9);
  },
  bigboom() {
    noise('highpass', 2000, 400, .1, .7);
    tone('sine', 92, 25, 2.4, 1.4);
    tone('triangle', 60, 26, 1.6, .8);
    noise('lowpass', 2400, 60, 2.8, 1.2, { rv: .9 });
    noise('lowpass', 500, 90, 2.4, .8, { dl: .35, a: .3 });
    for (let i = 0; i < 9; i++) noise('bandpass', rr(300, 1800), rr(150, 400), rr(.05, .12), rr(.12, .3), { dl: rr(.3, 2.2), q: 2 });
    dip(.05, 2.4);
  },
  cannon() {
    noise('lowpass', 2400, 120, .5, 1, { rv: .5 });
    tone('sine', 150, 32, .5, 1.2);
    noise('highpass', 2400, 800, .05, .5);
    tone('square', 90, 40, .15, .3, { lp: 500 });
    dip(.35, .5);
  },
  mine() {
    notes('square', 980, [0, 0, 5], .07, .05, .16, { lp: 2600 });
    tone('sine', 200, 90, .08, .4);
  },
  // hits and splats
  hit() {
    hitN = now - hitT < .5 ? hitN + 1 : 0;
    hitT = now;
    const f = 1050 * semi(Math.min(hitN, 12));
    noise('bandpass', 1900, 500, .06, .6, { q: 1, a: .0008 });
    tone('triangle', 340, 120, .07, .45);
    tone('square', f, f, .03, .08, { lp: 3200 });
  },
  head() {
    hush(.6, .16);
    [1760, 2349, 3520].forEach((f, i) => tone('sine', f, f, .5 - .1 * i, .18 / (i + 1), { rv: .4 }));
    noise('highpass', 4200, 2600, .03, .3);
    tone('sine', 300, 110, .08, .4);
  },
  swell() {
    tone('sine', 190, 980, .11, .5);
    tone('square', 190, 980, .11, .1, { lp: 1800 });
  },
  pop() {
    popN = now - popT < 1.7 ? popN + 1 : 0;
    const g = popN ? 1.12 : 1, b = 523 * semi(Math.min(popN, 7) * 2);
    popT = now;
    noise('highpass', 1800, 700, .05, .75);
    noise('bandpass', 1300, 240, .22, .7, { rv: .35 });
    tone('sine', 260 * g, 42, .3, 1);
    tone('triangle', 620 * g, 1500 * g, .08, .3, { dl: .03 });
    notes('triangle', b, [0, 4, 7, 12], .045, .14, .16, { dl: .07, rv: .3 });
    dip(.3, .35);
  },
  yell() { throat(rr(330, 520), rr(1.7, 2.3), .7, .3, .7); },
  hurt() {
    hush(.45, .3);
    tone('sine', 210, 70, .16, .8);
    noise('lowpass', 1100, 300, .1, .6);
    throat(rr(260, 330), 1.3, .6, .16, .3);
  },
  low() {
    hush(.6, .4);
    tone('sine', 64, 46, .13, .9);
    tone('sine', 58, 42, .15, .7, { dl: .17 });
  },
  // bananas and progress
  coin() {
    pickN = now - pickT < .7 ? pickN + 1 : 0;
    pickT = now;
    const n = Math.min(pickN, 14), f = 659 * semi(PEN[n % 5] + 12 * (n / 5 | 0));
    tone('triangle', f, f, .11, .22);
    tone('sine', f * 2, f * 2, .16, .1, { rv: .25 });
  },
  crate() {
    noise('bandpass', 1100, 400, .09, .6, { q: 1.5 });
    tone('triangle', 200, 90, .1, .6);
    notes('triangle', 440, [0, 5, 9, 12], .055, .16, .22, { dl: .06, rv: .3 });
  },
  crown() {
    notes('sawtooth', 392, [0, 4, 7, 12], .08, .2, .13, { lp: 2200, rv: .4 });
    notes('triangle', 784, [0, 4, 7, 12], .08, .3, .16, { rv: .4 });
  },
  levelup() {
    notes('triangle', 523, [0, 2, 4, 7, 9, 12, 16], .05, .2, .2, { rv: .4 });
    noise('bandpass', 700, 4200, .4, .18, { a: .25, q: 1.5 });
    tone('sine', 130, 260, .4, .4);
  },
  rebuild() {
    const f = pick([330, 392, 440, 523]);
    tone('triangle', f, f * 1.5, .07, .25);
    noise('bandpass', 900, 500, .04, .25, { q: 3 });
  },
  win() {
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => {
      const f = 392 * semi(s);
      tone('square', f, f, .3, .12, { dl: i * .085, rv: .5, lp: 2800 });
      tone('triangle', f, f, .5, .25, { dl: i * .085, rv: .4 });
    });
    tone('sine', 98, 98, .9, .5, { dl: .6 });
    dip(.3, 1.6);
  },
  lose() {
    [7, 4, 0, -5].forEach((s, i) => {
      const f = 330 * semi(s);
      tone('triangle', f, f * (i == 3 ? .8 : 1), i == 3 ? .9 : .28, .3, { dl: i * .22, rv: .4, vib: i == 3 ? [5, 9] : null });
      tone('square', f / 2, f / 2, .25, .09, { dl: i * .22, lp: 900 });
    });
    dip(.3, 1.4);
  },
  countdown() {
    tone('square', 440, 440, .12, .16, { lp: 1800 });
    tone('sine', 880, 880, .16, .25, { rv: .2 });
    tone('sine', 150, 70, .1, .5);
  },
  siren() {
    tone('triangle', 420, 840, .45, .32, { a: .05, rv: .3 });
    tone('triangle', 840, 420, .5, .32, { dl: .45, a: .02, rv: .3 });
    tone('sawtooth', 210, 420, .45, .08, { lp: 1200, a: .05 });
  },
  chaos() {
    tone('sawtooth', 55, 110, .7, .35, { lp: 700, a: .2 });
    notes('square', 220, [0, 6, 0, 6], .14, .12, .15, { lp: 1600, rv: .4 });
    noise('bandpass', 300, 2600, .7, .3, { a: .5, q: 1.5 });
    tone('sine', 120, 36, .6, .9, { dl: .68 });
    noise('lowpass', 1800, 200, .4, .5, { dl: .68, rv: .6 });
    dip(.35, .9);
  },
  whistle() { tone('sine', 1700, 320, .62, .3, { a: .05, rv: .2 }); },
  // moving about
  jump() {
    tone('sine', 190, 430, .1, .4);
    noise('bandpass', 700, 1500, .07, .14, { q: 1 });
  },
  land() {
    noise('lowpass', 700, 180, .1, .6);
    tone('sine', 130, 52, .1, .6);
  },
  step() { noise('lowpass', rr(700, 1000), 220, .05, .3); tone('sine', rr(110, 140), 60, .05, .25); },
  jet() {
    noise('lowpass', 1100, 850, .17, .3, { a: .05 });
    tone('sawtooth', 72, 78, .16, .12, { a: .05, lp: 420 });
  },
  slide() { noise('bandpass', 1500, 800, .18, .28, { a: .04, q: .7 }); },
  fling() {
    noise('bandpass', 400, 2200, .18, .5, { a: .03, q: 1.4 });
    tone('sine', 150, 460, .14, .45);
  },
  tap() { noise('bandpass', rr(500, 1300), 300, .05, .2, { pan: rr(-.6, .6), q: 2 }); tone('sine', rr(170, 260), 110, .04, .12); },
  splash() {
    noise('lowpass', 2600, 300, .4, .7, { rv: .3 });
    noise('bandpass', 900, 2200, .22, .3, { dl: .05, q: 1.5 });
    for (let i = 0; i < 3; i++) tone('sine', rr(350, 600), rr(800, 1200), .06, .18, { dl: rr(.08, .3) });
  },
  ice() {
    [1320, 1760, 2217].forEach((f, i) => tone('triangle', f * rr(.98, 1.02), f, .25, .12, { dl: i * .03, rv: .5 }));
    noise('highpass', 3600, 2200, .12, .28);
    for (let i = 0; i < 3; i++) noise('bandpass', rr(1800, 3000), 1500, .03, .3, { dl: rr(.03, .2), q: 4 });
  },
  toast() {
    tone('triangle', 1320, 1320, .3, .22, { rv: .4 });
    noise('bandpass', 1700, 600, .06, .5, { q: 1.5 });
  },
  // rides
  engine() {
    tone('sawtooth', 62, 66, .15, .24, { a: .03, lp: 420 });
    tone('square', 93, 99, .14, .1, { a: .03, lp: 500 });
    noise('lowpass', 420, 300, .13, .16, { a: .03 });
  },
  honk() {
    [330, 415].forEach(f => {
      tone('sawtooth', f, f, .16, .18, { lp: 1900 });
      tone('sawtooth', f, f * .97, .28, .18, { lp: 1900, dl: .2, rv: .3 });
    });
  },
  reload() {
    noise('bandpass', 1700, 900, .05, .45, { q: 2 });
    noise('bandpass', 2500, 1500, .05, .45, { q: 2, dl: .16 });
    tone('triangle', 260, 130, .05, .25, { dl: .16 });
  },
  // the new clip is in
  loaded() {
    noise('bandpass', 1900, 1200, .03, .5, { q: 2.5 });
    noise('bandpass', 2700, 1900, .035, .6, { q: 2.5, dl: .075 });
    thump(120, .5, .06, { dl: .075 });
  },
  empty() { noise('bandpass', 2100, 1700, .025, .35, { q: 4 }); tone('triangle', 420, 300, .03, .2); },
  swap() { tone('square', 420, 640, .05, .08, { lp: 2200 }); noise('bandpass', 2000, 1400, .04, .28, { q: 3 }); },
};
S.splat = S.pop; S.golden = S.crown; S.select = S.swap; S.step2 = S.step;

const UI = {
  hover() { tone('sine', rr(980, 1040), 1300, .028, .1); noise('bandpass', 2400, 1800, .014, .09, { q: 3 }); },
  press() {
    tone('sine', 260, 760, .075, .5);
    tone('triangle', 520, 1180, .06, .2, { dl: .018 });
    tone('sine', 140, 62, .1, .5);
    noise('bandpass', 1900, 900, .03, .35, { q: 1.5 });
  },
  back() {
    tone('sine', 620, 250, .1, .42);
    tone('triangle', 410, 190, .09, .18, { dl: .04 });
    noise('bandpass', 1300, 600, .03, .25, { q: 2 });
  },
  open() {
    noise('bandpass', 500, 2400, .16, .22, { a: .06, q: 1.3 });
    notes('triangle', 440, [0, 7], .06, .13, .26, { rv: .25 });
    tone('sine', 150, 240, .12, .35);
  },
  equip() {
    noise('bandpass', 2100, 1300, .035, .35, { q: 2.5 });
    tone('sine', 210, 90, .09, .5);
    notes('triangle', 784, [0, 4, 7, 12, 16], .042, .17, .18, { rv: .4 });
    notes('sine', 1568, [0, 7, 12], .07, .2, .07, { dl: .08, rv: .5 });
  },
  error() {
    tone('square', 196, 185, .1, .2, { lp: 800 });
    tone('square', 147, 139, .17, .22, { lp: 800, dl: .12 });
    tone('sine', 110, 80, .2, .4, { dl: .12 });
  },
  start() {
    notes('triangle', 392, [0, 4, 7, 12, 16, 19], .065, .2, .24, { rv: .4 });
    notes('square', 196, [0, 4, 7, 12, 16, 19], .065, .09, .07, { lp: 1800 });
    noise('bandpass', 300, 3000, .45, .28, { a: .35, q: 1.2 });
    tone('sine', 150, 40, .5, 1, { dl: .42 });
    noise('lowpass', 2200, 200, .35, .5, { dl: .42, rv: .5 });
  },
};

// shortest gap between two of the same sound, most at once. Player's own sounds are counted apart from everyone else's
const LIM = {
  jet: [.11, 3], engine: [.11, 3], slide: [.12, 2], hit: [.035, 4], tap: [.05, 4], coin: [.03, 6],
  boom: [.07, 5], bigboom: [.5, 1], pop: [.06, 5], rebuild: [.06, 3], yell: [.08, 3], low: [.8, 1], siren: [.9, 1],
  win: [1.5, 1], lose: [1.5, 1], chaos: [1, 1], step: [.09, 2], head: [.06, 3], swell: [.05, 3], hurt: [.12, 2], honk: [.3, 2],
};
const PRIO = {
  bigboom: 5, win: 5, lose: 5, chaos: 4, boom: 2.2, pop: 2, hit: 2, head: 3, hurt: 5, low: 5, countdown: 3, siren: 2, crown: 2, levelup: 2, coin: 1.4,
  tap: .3, step: .4, rebuild: .4, jet: .6, slide: .6, engine: .7,
};
const LOUD = {
  boom: 1.25, bigboom: 1.5, jet: .7, step: .6, rebuild: .8, engine: .9, tap: 1.2, coin: 1.5, hit: 1.9,
  swap: 2, select: 2, empty: 1.5, low: .7, whistle: .6, hurt: 1.8, yell: 1.4, error: .6, hover: 1.6,
};
// distance where it is half as loud
const REACH = { boom: 26, bigboom: 160, chaos: 60, siren: 60, cannon: 26, honk: 20, step: 7, tap: 8, jet: 9 };
// ---------- what a weapon skin adds on top of the gun's own sound. q: a quick gun, so keep it short and light
let skinN = 0;
const pick5 = [0, 4, 7, 11, 14];
const SKIN = [null,
  // Bubblegum drip: a wet, stretchy pop
  q => {
    tone('sine', rr(300, 380), rr(900, 1150), q ? .05 : .09, q ? .3 : .5);
    noise('lowpass', 1100, 300, q ? .05 : .13, q ? .3 : .55, { q: 7, dl: .02 });
    if (!q) { tone('sine', 700, 190, .16, .35, { dl: .1, vib: [22, 60] }); noise('bandpass', 1500, 700, .05, .3, { q: 5, dl: .22 }); }
  },
  // Disco: a funky synth stab that climbs with every shot
  q => {
    const f = 330 * semi([0, 3, 5, 7, 10, 12, 10, 7][skinN % 8]);
    tone('sawtooth', f, f, q ? .06 : .16, q ? .13 : .24, { lp: q ? 2200 : 3000 });
    tone('square', f * 2, f * 2, q ? .04 : .1, q ? .05 : .1, { lp: 3600 });
    if (!q) { tone('sawtooth', f * 1.5, f * 1.5, .16, .16, { lp: 2600 }); noise('highpass', 7000, 6000, .05, .2, { dl: .11 }); noise('highpass', 7000, 6000, .05, .16, { dl: .22 }); }
  },
  // Lava: a deep burn with crackling stones
  q => {
    tone('sawtooth', 92, 40, q ? .07 : .3, q ? .3 : .5, { lp: 420 });
    noise('lowpass', 700, 180, q ? .07 : .4, q ? .3 : .6, { q: 2 });
    for (let i = q ? 1 : 6; i--;) noise('bandpass', rr(1400, 3200), rr(700, 1200), .018, .35, { q: 4, dl: rr(.02, q ? .05 : .36) });
  },
  // Aquarium: bubbles on their way up
  q => {
    for (let i = 0; i < (q ? 1 : 5); i++) { const f = rr(420, 760) * (1 + i * .16); tone('sine', f, f * 2.1, .055, q ? .32 : .36, { dl: i * .055 }); }
    if (!q) noise('bandpass', 620, 1500, .26, .5, { q: 2.2, a: .04 });
  },
  // Galaxy: a shimmering laser
  q => {
    tone('sine', 2100, 380, q ? .06 : .24, q ? .2 : .36, { rv: q ? 0 : .8, vib: [38, 130] });
    if (q) return;
    tone('triangle', 1050, 190, .3, .24, { rv: .6 });
    notes('sine', 1319, [0, 7, 12, 19], .06, .22, .09, { dl: .1, rv: 1.2 });
  },
  // Thunder: a sharp electric crack, then a roll
  q => {
    noise('highpass', 5200, 2600, q ? .025 : .05, q ? .3 : .6);
    tone('square', rr(1500, 2300), 110, q ? .045 : .1, q ? .12 : .22, { vib: [95, 600] });
    if (q) return;
    for (let i = 0; i < 4; i++) noise('bandpass', rr(3000, 5200), 2000, .02, .34, { q: 3, dl: .05 + i * rr(.03, .05) });
    noise('lowpass', 240, 70, .75, .8, { dl: .1, a: .05, rv: .7 });
  },
  // Liquid gold: a ringing coin
  q => {
    const f = 1568 * semi(pick5[skinN % 5]) / (q ? 1 : 2);
    tone('sine', f, f, q ? .09 : .42, q ? .14 : .26, { rv: q ? 0 : .7 });
    tone('sine', f * 2.76, f * 2.76, q ? .05 : .2, q ? .07 : .12);
    if (!q) notes('triangle', f, [0, 7, 12], .055, .16, .12, { dl: .06, rv: .5 });
  },
];
// quick guns get the extra on every second shot, or it would only be a buzz
const QUICK = { minigun: 2, flame: 2 };
// loud guns need more of it to be heard, quiet ones less. Then how much each skin needs
const EXTRA = {}, EVEN = [0, 1, 2.4, 1.7, .8, .75, 1.6, .9];
// All weapons: sound is the shot, sounds are others, played as pistol_name. They get the building blocks.
// limits: lim, prio, loud, reach, extra, each as in the tables above
const TOOLS = { tone, noise, notes, dip, throat, semi, rr, pick, crack, thump, bell, ticks, tail, whirr, streak };
const ARMS = { ...OLD, ...MORE };
for (const k in ARMS) {
  const D = ARMS[k], L = D.limits || {};
  S[k] = () => D.sound(TOOLS);
  for (const n in D.sounds) S[k + '_' + n] = () => D.sounds[n](TOOLS);
  REACH[k + '_boom'] = 26;
  LIM[k] = L.lim || [D.cd ? Math.min(.05, D.cd * .7) : .05, 4];
  for (const [n, t] of [['prio', PRIO], ['loud', LOUD], ['reach', REACH], ['extra', EXTRA]]) if (L[n]) t[k] = L[n];
  REACH[k] ||= 16;
  PRIO[k] ||= 1 / (LOUD[k] || 1);                     // a quiet recipe is not a less important gun
  if (D.cd < .1) QUICK[k] = 2;
}
// reloading, hitting and blowing up in this weapon's own way, where it has one
const ofGun = (name, w) => {
  const more = S[w + '_' + name];
  return !more ? S[name] : name == 'reload' ? more : () => { S[name](); more(); };
};
const dressed = (base, name, skin) => {
  const more = SKIN[skin], q = QUICK[name];
  if (!more || !WEAPONS[name] || WEAPONS[name].power) return base;
  return () => {
    try {
      mul = q ? .5 : .7; base();
      mul = (EXTRA[name] || .5) * EVEN[skin]; skinN++;
      if (!q || skinN % q == 0) more(!!q);
    } finally { mul = 1; }
  };
};

const lastAt = new Map();

function allowed(key, name, count) {
  const [gap, most] = LIM[name] || [.05, 3], t = X.ctx.currentTime;
  if (t - (lastAt.get(key) ?? -9) < gap) return false;
  let n = 0;
  if (count) for (const v of X.voices) if (v.key === key) n++;
  if (n >= most) {
    const old = X.voices.find(v => v.key === key);
    release(old, true);
  }
  lastAt.set(key, t);
  return true;
}
function perform(recipe, key, name, vol, pan, cutoff, pitch, bus, own = true) {
  sweep();
  if (!allowed(key, name, true) || !makeRoom(vol * (PRIO[name] || 1))) return;
  cur = voice(name, vol, pan, cutoff, pitch, bus);
  cur.key = key;
  cur.near = vol;
  cur.own = own;
  X.voices.push(cur);
  try { recipe(); } finally {
    if (!cur.src.length) release(cur);
    cur = null;
  }
}
const ready = () => X && X.ctx.state === 'running' && !document.hidden;

// ---------- music: 138 bpm, 32 bar loop, layers follow the heat
const ROOT = [0, 0, 3, 0, 5, 5, 3, 7], ROOT2 = [-4, -4, 3, 3, -2, -2, 0, 7];
const BASSES = [[0, 3, 6, 8, 11, 14], [0, 3, 6, 10, 12, 14], [0, 2, 6, 8, 10, 14]];
const LEADS = [[0, 3, 6, 10, 12], [0, 4, 6, 8, 14], [2, 3, 6, 11, 14], [0, 6, 8, 11, 12]];
let step = 0, next = 0, spb = 60 / 138, tune = 1, heat = .2;
const rnd = n => { const x = Math.sin(n * 127.1 + tune * 31.7) * 43758.5453; return x - Math.floor(x); };

function bar(s, t) {
  const o = { at: t, to: X.music }, b = s % 16, m = (s >> 4) % 32, part = m >> 3, menu = G.mode == 'menu';
  const root = 41.2 * semi((part == 2 ? ROOT2 : ROOT)[m % 8]);
  const play = (type, f, d, v, x) => tone(type, f, f, d, v, x ? { ...o, ...x } : o);
  if (menu) {
    // hype before the fight: a stomping beat, a bouncing bass and a hook. In a lobby it never lets go
    const room = !!G.net?.room, rest = part == 2 && m % 8 < 4 && !room, rise = part == 2 && m % 8 >= 6, last = m % 8 == 7;
    const r = 41.2 * semi([0, 0, 3, 5, 0, 0, 7, 5][m % 8]), four = b % 4 == 0;
    if (!rest && four || last && b == 14) tone('sine', 165, 44, .2, .95, o);
    if (!rest && b % 8 == 4) { noise('bandpass', 1800, 900, .13, .5, { ...o, q: .7 }); noise('highpass', 3500, 2500, .07, .2, o); }
    if (rise && (m % 8 == 6 ? b % 2 == 0 : true)) noise('bandpass', 1200 + (m % 2 * 16 + b) * 90, 1000, .06, .16 + b * .014, { ...o, q: .8 });
    noise('highpass', b % 4 == 2 ? 6200 : 7200, 6000, b % 4 == 2 ? .07 : .025, b % 4 == 2 ? .2 : .1, o);
    if (!rest && !four) play('sawtooth', r * (b % 4 == 3 ? 4 : 2), .1, .36, { lp: rise ? 500 + b * 60 : 620 });
    if (rest && b == 0) play('sawtooth', r * 2, 1.2, .3, { lp: 300, a: .02 });
    if ([0, 3, 6, 10, 12].includes(b)) for (const n of [12, 15, 19]) play(rest ? 'triangle' : 'sawtooth', r * 4 * semi(n - 12), .12, rest ? .1 : .075, { lp: 2400 });
    // the hook: the same four bars with a new end each time, so it sticks
    const hook = [[0, 0], [3, 0], [6, 3], [8, 5], [10, 3], [12, 0], [14, 7]], up = m % 4 == 3 ? 5 : m % 4 == 1 ? 3 : 0, hit = hook.find(x => x[0] == b);
    if (hit && (part != 0 || room || m >= 4)) {
      const f = 329.6 * semi(hit[1] + (b > 9 ? up : 0) + (part == 3 && m % 8 > 3 ? 12 : 0));
      play('square', f, .11, .13, { lp: 2600 });
      if (part == 3 || room) play('triangle', f * 2, .09, .09);
    }
    if (m % 8 == 0 && b == 0 && !rest) noise('highpass', 5000, 3000, .9, .2, o);
    return;
  }
  const h = heat, fill = m % 8 == 7 && b >= 12, drop = part == 3 && m % 8 < 2 && h < .6;
  if (!drop && (b % 4 == 0 || (h > .7 && b == 14 && m % 2))) tone('sine', 150, 42, .2, 1, o);
  if (b % 8 == 4 || fill) noise('bandpass', fill ? 1500 + b * 90 : 1900, 900, .12, fill ? .4 : .55, { ...o, q: .7 });
  if (h > .25 ? b % 2 == 0 : b % 4 == 2) noise('highpass', 6800, 6000, .03, .17, o);
  if (h > .5 && b % 4 == 3) noise('highpass', 6000, 5000, .02, .14, o);
  if (BASSES[part % 3].includes(b)) play('sawtooth', root * 2 * (b == 14 && m % 2 ? 2 : 1), .13, .38, { lp: 360 + h * 700 });
  if (part == 1 && (b == 2 || b == 10)) for (const n of [12, 15, 19]) play('square', root * 4 * semi(n), .09, .05, { lp: 1800 });
  if (h > .3 && LEADS[(part + (m >> 2)) % 4].includes(b)) {
    const f = 329.6 * semi(PEN[rnd((m % 4) * 16 + b + part * 99) * 5 | 0]);
    play('square', f, .1, .12, { lp: 2200 });
  }
  if (h > .62 && b % 2 && m % 4 != 3) play('square', 659 * semi(PEN[(s * 3 + part) % 5]), .06, .06, { lp: 2800 });
  if (h > .8 && b % 4 == 2) play('triangle', root * 8, .1, .12);
}
function music() {
  const c = X.ctx, t = c.currentTime;
  const left = G.endsAt - G.time, rush = G.mode == 'match' && G.phase == 'play' && left < 30;
  const bpm = G.mode == 'menu' ? 132 : rush ? 156 : 138, S16 = 60 / bpm / 4;
  spb = 60 / bpm;
  if (rush) heat = Math.max(heat, .75);
  if (next < t - .1) next = t + .04;                 // came back from a pause
  const quiet = !(G.save.data.set.music > .01) || !(G.save.data.set.vol > .01);
  const ahead = clamp((G.raw || .016) * 2.5, .12, .3);
  while (next < t + ahead) {
    if (!quiet) bar(step, next);
    next += S16;
    step++;
    if (step % 512 == 0) tune++;                     // new melody every 32 bars
  }
}

// ---------- public
function place(p, name) {
  const cam = G.cam, e = cam.matrixWorld.elements;
  const x = p.x - e[12], y = p.y - e[13], z = p.z - e[14], d = Math.hypot(x, y, z), half = REACH[name] || 13;
  const side = d > .01 ? (x * e[0] + y * e[1] + z * e[2]) / d : 0;
  const behind = d > .01 && (x * e[8] + y * e[9] + z * e[10]) / d > .3 ? .8 : 1;
  return {
    gain: 1 / (1 + (d / half) ** 2),
    pan: clamp(side * .75 * Math.min(1, d / 4), -.75, .75),
    cutoff: Math.max(400, 17000 * Math.exp(-d / (half * (ARMS[name] ? 1.5 : 2.2))) * behind),
  };
}
const audio = {
  intensity: .15, beat: 0,
  // o: {p: where, vol, pitch, skin: of the gun that fired, w: gun behind a hit or a reload, own: it came from me so no distance}
  play(name, o = {}) {
    if (!S[name] || !ready()) return;
    const recipe = dressed(o.w ? ofGun(name, o.w) : S[name], name, o.skin), gun = !!ARMS[name];
    let vol = clamp(o.vol ?? 1, 0, 1.5) * (LOUD[name] || 1), pan = clamp(o.pan || 0, -.8, .8), cutoff = 20000;
    if (o.p && !o.own) {
      const w = place(o.p, name);
      vol *= w.gain * .85; pan = w.pan; cutoff = w.cutoff;
    }
    if (!(vol > .025)) return;
    const t = X.ctx.currentTime, turn = gun ? rr(.975, 1.025) : 1;     // no two shots alike
    if (gun && o.own) {
      const g = X.side.gain;                          // the others step back while I fire
      g.cancelScheduledValues(t); g.setTargetAtTime(SIDE * .6, t, .01); g.setTargetAtTime(SIDE, t + .12, .15);
    }
    perform(recipe, o.own ? name + '*' : name, name, vol, pan, cutoff, clamp(o.pitch || 1, .25, 4) * turn, !gun ? X.sfx : o.own ? X.own : cutoff < 9000 ? X.far : X.rest, !!o.own || !gun);
  },
  ui(name) {
    const recipe = UI[name];
    if (!recipe) return;
    // the very first press is also what wakes the sound up
    if (X && unlocked && X.ctx.state === 'suspended' && name != 'hover' && !document.hidden) {
      const t = performance.now();
      X.ctx.resume().then(() => { if (performance.now() - t < 400 && ready()) audio.ui(name); }, () => {});
      return;
    }
    if (!ready()) return;
    perform(recipe, 'ui ' + name, 'ui', LOUD[name] || 1, 0, 20000, 1, X.ui);
  },
  unlock() {
    unlocked = true;
    if (!X) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { X = build(new AC({ latencyHint: 'interactive' })); } catch { X = null; return; }
      audio.setVol();
    }
    if (X.ctx.state !== 'running' && !document.hidden) X.ctx.resume().catch(() => {});
  },
  setVol(vol = G.save.data.set.vol, m = G.save.data.set.music) {
    if (!X) return;
    const t = X.ctx.currentTime;
    const v = clamp(+vol || 0, 0, 1), k = clamp(+m || 0, 0, 1);
    X.master.gain.setTargetAtTime(v ** 1.6 * 1.3, t, .04);
    X.music.gain.setTargetAtTime(k ** 1.6 * .4, t, .04);
  },
  stats: () => ({ state: X?.ctx.state || 'none', voices: X?.voices.length || 0, sources: X?.sources || 0, heat }),
};
// what the browser tests use to check every recipe for clipping and silence
audio.test = {
  names: () => Object.keys(S), ui: () => Object.keys(UI),
  async render(seconds, script) {
    const live = X, ctx = new OfflineAudioContext(2, seconds * 44100, 44100);
    const e = build(ctx);
    lastAt.clear();
    const swap = f => { const old = X; X = e; try { f(); } finally { X = old; } };
    swap(() => { e.master.gain.value = 1.3; e.music.gain.value = .18; });
    for (const [t, f] of script) {
      if (t <= 0) swap(f);
      else ctx.suspend(t).then(() => { swap(f); ctx.resume(); });
    }
    const out = await ctx.startRendering();
    X = live;
    lastAt.clear();
    return { out, left: e.voices.length };
  },
  arms: () => Object.keys(ARMS),
  // far: 0 is my own gun, above that one of somebody else with that many metres in between
  sound(name, vol = 1, skin = 0, far = 0) {
    const gun = ARMS[name], half = REACH[name] || 13, v = vol * (LOUD[name] || 1) * (far ? .85 / (1 + (far / half) ** 2) : 1), cut = far ? Math.max(400, 17000 * Math.exp(-far / (half * 1.5))) : 20000;
    perform(S[name] ? dressed(S[name], name, skin) : UI[name], name + (far ? '' : '*'), name, v, 0, cut, 1, !S[name] ? X.ui : !gun ? X.sfx : !far ? X.own : cut < 9000 ? X.far : X.rest, !far);
  },
  cost: () => [X.sources, X.voices.length],
  bars(n, h, t0 = .01) { const old = heat; heat = h; for (let i = 0; i < n * 16; i++) bar(i, t0 + i * 60 / 138 / 4); heat = old; },
};

export function init() {
  G.audio = audio;
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.unlock(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!X) return;
    if (document.hidden) X.ctx.suspend().catch(() => {});
    else if (unlocked) X.ctx.resume().catch(() => {});
  });
  const warmer = v => { audio.intensity = Math.min(1, audio.intensity + v); };
  G.on('die', d => warmer(d.by === G.me ? .2 : d.id === G.me ? 0 : .04));
  G.on('hurt', d => { if (d.by === G.me || d.id === G.me) warmer(.012); });
  G.on('chaosgo', () => warmer(.35));
}

export function update() {
  const raw = G.raw || 0;
  now += raw;
  audio.intensity = clamp(audio.intensity - raw * (audio.intensity > .6 ? .035 : .018), .12, 1);
  heat += (audio.intensity - heat) * Math.min(1, raw * 1.5);
  if (ready()) {
    sweep();
    music();
    audio.beat = (((step / 4 - (next - X.ctx.currentTime) / spb) % 1) + 1) % 1;
  } else audio.beat = (performance.now() / 1000 / (60 / 138)) % 1;
}

export function reset(_, mode) {
  audio.intensity = mode == 'menu' ? .12 : .2;
  step = 0;
  tune = 1 + Math.floor(Math.random() * 50);
  hitN = popN = pickN = 0;
}
