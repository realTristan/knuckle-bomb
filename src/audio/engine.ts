// The audio graph (buses, limiter, room reverb, noise) and the pool of voices: every sound is one voice with a priority,
// and quiet or unimportant ones are cut when there are too many. build() also serves the offline render of the tests.
// Careful: every node and source of a voice goes into v.nodes and v.src, or it is never disconnected.

import { clamp } from '../core.ts';
import type { Engine, Voice } from '../types/world.ts';
import { PRIO } from './levels.ts';
import { st } from './state.ts';

// Every sound is made here, none is a file. What sounds like a thing is painted into buffers once (audio/paint.js) and played
// with a little chance, the rest is made on the fly. A crack, a body and a tail, mixed per voice, placed in the world,
// then run through one limiter and a soft ceiling so nothing can ever get painfully loud.
// screens that lie over a running game. Results and the like are not among them: their sounds are the point
export const MENUS = new Set([
  'pause',
  'settings',
  'pad',
  'locker',
  'join',
  'home',
  'road',
  'rank',
  'prestige',
  'adventure',
  'photo',
]);
export const MAX_VOICES = 28,
  MAX_SOURCES = 130,
  CEILING = 0.82,
  GUNS = 0.55,
  SIDE = 0.5,
  BANG = 1.35;
export const PEN = [0, 2, 4, 7, 9];
/** Pitch factor of n semitones. */
export const semi = (n) => 2 ** (n / 12);

// ---------- engine
export function build(ctx) {
  const e: Engine = { ctx, voices: [], sources: 0, motors: new Map(), beds: new Map() };
  const gain = (v, to) => {
    const g = ctx.createGain();
    g.gain.value = v;
    if (to) {
      g.connect(to);
    }
    return g;
  };
  // soft ceiling: straight up to .5, then bends and never passes CEILING
  const clip = ctx.createWaveShaper(),
    curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) {
    const x = (i / 1024 - 1) * 2,
      a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.5 ? a : 0.5 + (CEILING - 0.5) * Math.tanh((a - 0.5) / (CEILING - 0.5)));
  }
  clip.curve = curve;
  clip.connect(ctx.destination);
  const pre = gain(0.5, clip); // the curve covers -2..2
  e.master = gain(0, pre);
  const tame = ctx.createBiquadFilter(); // take the edge off the very top
  tame.type = 'highshelf';
  tame.frequency.value = 6500;
  tame.gain.value = -5;
  tame.connect(e.master);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 10;
  comp.knee.value = 10;
  comp.attack.value = 0.006;
  comp.release.value = 0.12; // slow enough for the first crack of a shot
  comp.connect(tame);
  // explosions go past the compressor: they are the loudest and fullest thing there is, the soft ceiling alone holds them
  e.bang = gain(BANG, tame);
  const dc = ctx.createBiquadFilter();
  dc.type = 'highpass';
  dc.frequency.value = 24;
  dc.connect(comp);
  // everything that happens in the game goes through world, so that a menu can turn it down (see quiet). Menus and music go past it
  e.world = gain(1, dc);
  e.level = 1;
  e.sfx = gain(0.8, e.world);
  e.ui = gain(0.6, dc);
  // guns: mine straight on, everybody else's squeezed into one layer behind it. hush turns both down when something matters more
  e.hush = gain(GUNS, e.world);
  e.own = gain(1, e.hush);
  e.side = gain(SIDE, e.hush);
  const crowd = ctx.createDynamicsCompressor();
  crowd.threshold.value = -30;
  crowd.ratio.value = 9;
  crowd.knee.value = 8;
  crowd.attack.value = 0.005;
  crowd.release.value = 0.2;
  crowd.connect(e.side);
  e.rest = gain(0.6, crowd); // the squeezer makes up for it by itself
  // far away the houses swallow the highs and the boom stays
  const swell = ctx.createBiquadFilter();
  swell.type = 'lowshelf';
  swell.frequency.value = 150;
  swell.gain.value = 6;
  swell.connect(e.rest);
  e.far = swell;
  const soft = new Float32Array(257);
  for (let i = 0; i < 257; i++) {
    soft[i] = Math.tanh((i / 128 - 1) * 2.6) / Math.tanh(2.6);
  }
  e.soft = soft;
  e.duck = gain(1, dc);
  e.music = gain(0, e.duck);

  const rate = ctx.sampleRate;
  e.noise = ctx.createBuffer(1, rate * 2, rate);
  const d = e.noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = Math.random() * 2 - 1;
  }
  const ir = ctx.createBuffer(2, (rate * 1.1) | 0, rate);
  for (let c = 0; c < 2; c++) {
    const w = ir.getChannelData(c);
    let s = 0;
    for (let i = 0; i < w.length; i++) {
      s += (Math.random() * 2 - 1 - s) * 0.5;
      w[i] = s * (1 - i / w.length) ** 3.2;
    }
  }
  const room = ctx.createConvolver();
  room.buffer = ir;
  room.connect(e.sfx);
  e.rev = gain(0.45, room);
  // the slap of a shot between houses: left, right, left again
  const late = (t, pan) => {
    const d = ctx.createDelay(0.5),
      p = ctx.createStereoPanner(),
      f = ctx.createBiquadFilter();
    d.delayTime.value = t;
    p.pan.value = pan;
    f.type = 'lowpass';
    f.frequency.value = 1700;
    f.Q.value = 0.1;
    d.connect(f);
    f.connect(p);
    p.connect(e.hush);
    return { d, f };
  };
  const l = late(0.088, -0.6),
    q = late(0.131, 0.6);
  l.f.connect(gain(0.6, q.d));
  q.f.connect(gain(0.45, l.d));
  e.slap = gain(0.5, l.d);
  return e;
}

// ---------- voices
export function release(v, fade?) {
  const i = st.X.voices.indexOf(v);
  if (i < 0) {
    return;
  }
  st.X.voices.splice(i, 1);
  st.X.sources -= v.cost;
  const t = st.X.ctx.currentTime;
  if (fade) {
    v.out.gain.cancelScheduledValues(t);
    v.out.gain.setTargetAtTime(0, t, 0.008);
    for (const s of v.src) {
      try {
        s.stop(t + 0.05);
      } catch {
        /* already over */
      }
    }
    v.src[v.src.length - 1].onended = () => cut(v);
  } else {
    cut(v);
  }
}
function cut(v) {
  for (const n of v.nodes) {
    n.disconnect();
  }
  v.src.length = v.nodes.length = 0;
}
/** Each frame: lets go of the voices that have ended. */
export function sweep() {
  const t = st.X.ctx.currentTime;
  for (let i = st.X.voices.length; i--;) {
    if (st.X.voices[i].end < t) {
      release(st.X.voices[i]);
    }
  }
}
/** Starts a voice on a bus, or gives nothing when quieter ones cannot be cut. */
export function voice(name, vol, pan, cutoff, pitch, bus, _dur?) {
  const c = st.X.ctx,
    v: Voice = {
      name,
      prio: vol * (PRIO[name] || 1),
      at: c.currentTime,
      end: c.currentTime,
      cost: 0,
      pitch,
      src: [],
      nodes: [],
    };
  v.out = c.createGain();
  v.out.gain.value = vol;
  let n: AudioNode = v.out;
  v.nodes.push(n);
  if (cutoff < 15000) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    f.Q.value = 0.3;
    n.connect(f);
    v.nodes.push(f);
    n = f;
  }
  if (Math.abs(pan) > 0.02) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    n.connect(p);
    v.nodes.push(p);
    n = p;
  }
  n.connect(bus);
  v.send = c.createGain();
  v.send.gain.value = vol;
  v.send.connect(st.X.rev);
  v.nodes.push(v.send);
  v.bus = bus;
  return v;
}
// make room: quietest and oldest voices go first
export function makeRoom(prio) {
  while (st.X.voices.length >= MAX_VOICES || st.X.sources > MAX_SOURCES) {
    const t = st.X.ctx.currentTime;
    let worst = null,
      low = 1e9;
    for (const v of st.X.voices) {
      const score = v.prio * (1 - 0.7 * clamp((t - v.at) / (v.end - v.at + 0.01), 0, 1));
      if (score < low) {
        low = score;
        worst = v;
      }
    }
    if (!worst || low > prio * 1.5) {
      return false;
    }
    release(worst, true);
  }
  return true;
}
