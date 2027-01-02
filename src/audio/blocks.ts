// What recipes are made of: tone, noise, dips, throats, and sounds painted once into a buffer and replayed (take, lone,
// struck, pluck ...). warm() paints the weapons in small steps while there is time. Runs inside a voice (st.cur).
// Careful: live synthesis is expensive, long or layered sounds belong in the painted ones.

import { G, skinOf, clamp, rr } from '../core.ts';
import type { SoundOpts } from '../types/world.ts';
import { endOf } from '../skins/ends.ts';
import { paint, shared, lasts, RATE } from './paint.ts';
import { GUNS, voice } from './engine.ts';
import { S } from './recipes.ts';
import { SHOTS, dressed, ofGun } from './guns.ts';
import { st } from './state.ts';

// stay: share of its time it holds before it fades
function env(g, t, v, a, d, stay) {
  v *= st.mul;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t + a);
  if (stay) {
    g.gain.setValueAtTime(Math.max(v, 0.0002), t + a + d * stay);
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function finish(src, g, t, d, o) {
  let n = g;
  if (o.pan) {
    const p = st.X.ctx.createStereoPanner();
    p.pan.value = clamp(o.pan, -0.8, 0.8);
    g.connect(p);
    n = p;
  }
  if (o.to) {
    n.connect(o.to);
  } else {
    n.connect(st.cur.out);
    if (o.rv) {
      const r = st.X.ctx.createGain();
      r.gain.value = o.rv;
      n.connect(r);
      r.connect(st.cur.send);
    }
    st.cur.src.push(src);
    st.cur.cost++;
    st.X.sources++;
    st.cur.end = Math.max(st.cur.end, t + d + 0.1 + (o.rv ? 0.05 : 0));
  }
  src.stop(t + d + 0.1);
}
// own: 1 is only there when I fire, so a crowd stays cheap and mine is the fattest
export function tone(type, f0, f1, d, v, o: SoundOpts = {}) {
  if (dry || (o.own && !st.cur.own)) {
    return;
  }
  const c = st.X.ctx,
    k = o.to ? 1 : st.cur.pitch,
    t = (o.at || c.currentTime) + (o.dl || 0);
  const s = c.createOscillator(),
    g = c.createGain();
  s.type = type;
  s.frequency.setValueAtTime(f0 * k, t);
  if (f1 != f0) {
    s.frequency.exponentialRampToValueAtTime(Math.max(f1 * k, 8), t + (o.sw || d));
  }
  env(g, t, v, o.a || 0.003, d, o.stay);
  let n: AudioNode = s;
  if (o.hard) {
    const h = c.createWaveShaper();
    h.curve = st.X.soft;
    n.connect(h);
    n = h;
  }
  if (o.lp) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    n.connect(f);
    n = f;
  }
  if (o.vib) {
    const l = c.createOscillator(),
      a = c.createGain();
    l.frequency.value = o.vib[0];
    a.gain.value = o.vib[1];
    l.connect(a);
    a.connect(s.frequency);
    l.start(t);
    l.stop(t + d + 0.1);
  }
  n.connect(g);
  s.start(t);
  finish(s, g, t, d + (o.a || 0.003), o);
}
/** A filtered burst of noise, the other half of tone(). */
export function noise(type, f0, f1, d, v, o: SoundOpts = {}) {
  if (dry || (o.own && !st.cur.own)) {
    return;
  }
  const c = st.X.ctx,
    t = (o.at || c.currentTime) + (o.dl || 0),
    k = o.to ? 1 : st.cur.pitch;
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = st.X.noise;
  s.loop = true;
  f.type = type;
  f.Q.value = o.q || 0.8;
  f.frequency.setValueAtTime(Math.min(f0 * k, 16000), t);
  f.frequency.exponentialRampToValueAtTime(clamp(f1 * k, 20, 16000), t + d);
  env(g, t, v, o.a || 0.002, d, o.stay);
  s.connect(f);
  f.connect(g);
  s.start(t, Math.random());
  finish(s, g, t, d + (o.a || 0.002), o);
}
// push the music down for a moment, scaled by how loud the sound is to you
export function dip(a, d) {
  if (!st.X || !st.cur || dry) {
    return;
  }
  const t = st.X.ctx.currentTime,
    g = st.X.duck.gain,
    to = 1 - (1 - a) * Math.min(1, st.cur.near);
  if (to > 0.95) {
    return;
  }
  g.cancelScheduledValues(t);
  g.setTargetAtTime(to, t, 0.008);
  g.setTargetAtTime(1, t + 0.06, d * 0.45);
}
// my guns step back for a moment, for what I must not miss
export function hush(a, d) {
  if (dry) {
    return;
  }
  const t = st.X.ctx.currentTime,
    g = st.X.hush.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(GUNS * a, t, 0.006);
  g.setTargetAtTime(GUNS, t + d * 0.4, d * 0.4);
}
/** A voice like sweep, for growls and shouts. */
export function throat(from, to, end, d, v) {
  if (dry) {
    return;
  }
  const c = st.X.ctx,
    t = c.currentTime,
    s = c.createOscillator(),
    g = c.createGain(),
    b = from * st.cur.pitch;
  s.type = 'sawtooth';
  s.frequency.setValueAtTime(b, t);
  s.frequency.linearRampToValueAtTime(b * to, t + d * 0.3);
  s.frequency.exponentialRampToValueAtTime(b * end, t + d);
  for (const [f, q, k] of [
    [rr(750, 1000), 6, 1],
    [rr(1600, 2300), 8, 0.6],
  ]) {
    const w = c.createBiquadFilter(),
      a = c.createGain();
    w.type = 'bandpass';
    w.frequency.value = f;
    w.Q.value = q;
    a.gain.value = k;
    s.connect(w);
    w.connect(a);
    a.connect(g);
  }
  env(g, t, v, 0.015, d, 0.3);
  s.start(t);
  finish(s, g, t, d + 0.015, { rv: 0.5 });
}

// ---------- what shots are made of
export const { crack, thump, bell, ticks, notes } = shared(tone, noise, rr);

// ---------- painted sounds
// A take is a whole sound worked out once (see paint.js). Each has a few takes, no two the same, and costs one source however
// much is in it. They are made while nothing happens (warm), or on the spot if nobody saw it coming
const takes = new Map(),
  ROOM_FOR = 150; // seconds of sound to keep, about 26 MB
export let held = 0,
  dry = false,
  fresh = 0; // dry: run a recipe only to see which takes it needs
// name: the same name is always the same sound. recipe(p) paints it, v is its loudest point.
// o: rate pitch and speed, takes how many, wild how far off a take may be played, and dl pan rv lp own as everywhere
export function take(name, seconds, recipe, v = 1, o: SoundOpts = {}) {
  if (o.own && !st.cur.own) {
    return;
  }
  let T = takes.get(name);
  takes.delete(name);
  takes.set(name, (T ||= { l: [], n: 0 })); // the longest unused one is first
  if (T.l.length < (o.takes || 3) && T.n >= T.l.length && (!dry || !fresh)) {
    const d = paint(seconds, recipe),
      b = st.X.ctx.createBuffer(1, d.length, RATE);
    b.copyToChannel(d, 0);
    T.l.push(b);
    held += b.duration;
    fresh++;
    for (const [n, old] of takes) {
      if (held < ROOM_FOR || old == T) {
        break;
      }
      takes.delete(n);
      for (const b of old.l) {
        held -= b.duration;
      }
    }
  }
  if (dry) {
    T.n = T.l.length;
    return;
  }
  const c = st.X.ctx,
    t = c.currentTime + (o.dl || 0),
    s = c.createBufferSource(),
    g = c.createGain(),
    wild = o.wild ?? 0.025,
    k = st.cur.pitch * (o.rate || 1) * rr(1 - wild, 1 + wild);
  s.buffer = T.l[T.n++ % T.l.length];
  s.playbackRate.value = k;
  g.gain.value = v * st.mul;
  let n: AudioNode = s;
  if (o.lp) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    n.connect(f);
    n = f;
  }
  n.connect(g);
  s.start(t);
  finish(s, g, t, s.buffer.duration / k, o);
}
// one painted thing by itself, played at the pitch it is asked for. steps: how many of them an octave gets, more for what has a mouth
const LIVE = ['dl', 'pan', 'rv', 'lp', 'own', 'takes', 'wild'],
  two = (x) => +(+x).toPrecision(2);
function lone(steps, f, seconds, key, v, o, draw) {
  const ref = 2 ** (Math.round(Math.log2(f) * steps) / steps),
    how = {},
    live = { rate: f / ref };
  for (const k in o) {
    if (LIVE.includes(k)) {
      live[k] = o[k];
    } else {
      how[k] = typeof o[k] === 'number' ? two(o[k]) : o[k];
    }
  }
  take(key + two(ref) + JSON.stringify(how), (seconds * f) / ref, (p) => draw(p, ref, how), v, live);
}
/** A painted knock on wood, steel or another matter. */
export const struck = (what, f, v, o: SoundOpts = {}) =>
  lone(1, f, lasts(what, f, o), what, v, o, (p, f, o) => p.struck(what, f, 1, o));
/** A painted plucked string. */
export const pluck = (f, d, v, o: SoundOpts = {}) =>
  lone(2, f, d * 1.1, 'pluck' + two(d), v, o, (p, f, o) => p.pluck(f, d, 1, o));
/** A painted word made of vowels. */
export const say = (vowels, pitch, d, v, o: SoundOpts = {}) =>
  lone(4, pitch[0], d, vowels + two(d) + pitch.map((x) => two(x / pitch[0])), v, o, (p, f, o) =>
    p.say(
      vowels,
      pitch.map((x) => (x / pitch[0]) * f),
      d,
      1,
      o,
    ),
  );
/** Painted rushing air. */
export const air = (f, d, v, o: SoundOpts = {}) => lone(1, f, d, 'air' + two(d), v, o, (p, f, o) => p.air(f, d, 1, o));
/** A painted falling thud. */
export const drop = (f, v, d = 0.3, o: SoundOpts = {}) =>
  lone(3, f, d, 'drop' + two(d), v, o, (p, f, o) => p.drop(f, 1, d, o));
/** A painted explosion. */
export const blast = (f, d, v, o: SoundOpts = {}) =>
  lone(1, f, d, 'blast' + two(d), v, o, (p, f, o) => p.blast(f, d, 1, o));
/** A painted boing. */
export const spring = (f, d, v, o: SoundOpts = {}) =>
  lone(2, f, d * 1.2, 'spring' + two(d), v, o, (p, f, o) => p.spring(f, d, 1, o));
/** Several painted knocks in a row, for debris. */
export const drops = (what, f, n, v, o: SoundOpts = {}) =>
  lone(1, f, n * 0.12 + lasts(what, f, o), 'drops' + what + n, v, o, (p, f, o) => p.drops(what, f, n, 1, o));
/** A painted click or slide of a gun part. */
export const part = (name, v, o: SoundOpts = {}) =>
  lone(1, 1 / (o.size || 1), 1, 'part' + name, v, { ...o, size: undefined }, (p, f) =>
    p.part(name, 1, { size: 1 / f }),
  );

// What everybody hears all the time and what is in somebody's hands is painted before it is heard: one take at a time. Mine with all its sounds, others only the shot
const COMMON = [
    'hit',
    'boom',
    'pop',
    'slam',
    'land',
    'step',
    'jet',
    'slide',
    'swap',
    'loaded',
    'reload',
    'empty',
    'bigboom',
  ],
  todo = COMMON.map((n) => [() => S[n](), 20] as [() => void, number]),
  seen = new Set();
let pulse = 0,
  rest = 0; // a slow computer rests longer in between
function soon(name, skin, all?) {
  const key = name + '|' + skin + (all ? '*' : '');
  if (!SHOTS[name] || seen.has(key)) {
    return;
  }
  seen.add(key);
  todo.push([dressed(S[name], name, skin), 20]);
  if (endOf(skin)) {
    soon('end_' + endOf(skin), 0);
  } // how this skin sends somebody off
  if (all) {
    for (const n in S) {
      if (n.startsWith(name + '_')) {
        todo.push([S[n], 20]);
      }
    }
    for (const n of ['hit', 'head', 'ko']) {
      todo.push([dressed(ofGun(n, name), n, skin), 20]);
    }
  }
}
/** Each frame: paints one queued sound ahead of time, resting longer on a slow computer. */
export function warm() {
  if (++pulse % 30 == 0) {
    for (const p of G.players.values()) {
      if (p.w) {
        soon(p.w, p.look ? skinOf(p.look, p.w) : 0, p.id === G.me);
      }
    }
  }
  const t = performance.now();
  if (t < rest || !todo.length) {
    return;
  }
  dry = true;
  fresh = 0;
  st.cur = { key: 'dry', own: true, pitch: 1, near: 0 };
  try {
    todo[0][0]();
  } finally {
    dry = false;
    st.cur = null;
    if (!fresh || --todo[0][1] < 0) {
      todo.shift();
    }
    rest = performance.now() * 11 - t * 10;
  }
}

// how many times in a row this weapon was heard, no longer than gap apart, from 0
const rows = new Map();
/** Counts hits of one kind that follow quickly, so that they can climb in pitch. */
export function streak(gap = 0.5, key = st.cur.key) {
  if (dry) {
    return (Math.random() * 24) | 0;
  }
  const t = st.X.ctx.currentTime,
    r = rows.get(key),
    n = r && t >= r.t && t - r.t < gap ? r.n + 1 : 0;
  rows.set(key, { n, t });
  return n;
}
// seconds until this sound's own next beat, so that it stays even however uneven the frames are
export function beat(gap) {
  if (dry) {
    return 0;
  }
  const t = st.X.ctx.currentTime,
    was = rows.get(st.cur.key + '|')?.t ?? -9,
    at = was + gap > t - gap * 0.6 && was + gap < t + gap ? Math.max(t, was + gap) : t;
  rows.set(st.cur.key + '|', { t: at });
  return at - t;
}
// the shot comes back from the houses, louder from far away
export function tail(v) {
  if (dry) {
    return;
  }
  const g = st.X.ctx.createGain();
  g.gain.value = v * st.mul * (st.cur.own ? 1 : 1.5);
  st.cur.out.connect(g);
  g.connect(st.X.slap);
  st.cur.nodes.push(g);
}
// a motor that runs as long as shots keep coming and winds down after the last. One for all shots, so it costs next to nothing.
// f pitch, v, parts: [wave or 'noise', times f, loudness, q], lp, hold seconds until it lets go, down and up seconds. Others get one buzz a shot
export function whirr(o) {
  if (dry) {
    return;
  }
  const c = st.X.ctx,
    t = c.currentTime,
    [w, k0, , q] = o.parts[0],
    f = o.f * st.cur.pitch;
  if (!st.cur.own) {
    return w == 'noise'
      ? noise('bandpass', o.f * k0, o.f * k0 * 0.8, o.hold * 0.7, o.v, { q, a: 0.02 })
      : tone(w, o.f * k0, o.f * k0 * 0.96, o.hold * 0.7, o.v, { lp: o.lp, a: 0.008 });
  }
  const key = st.cur.key + '~',
    off = t + (o.hold || 0.15),
    down = o.down || 0.5,
    up = o.up || 0.08;
  let m = st.X.motors.get(key);
  if (!m || !st.X.voices.includes(m.voice)) {
    const shot = st.cur,
      v = voice(key, shot.near, 0, 20000, 1, shot.bus),
      g = c.createGain(),
      l = c.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.value = o.lp || 2000;
    g.gain.setValueAtTime(0, t);
    l.connect(g);
    g.connect(v.out);
    v.nodes.push(g, l);
    m = { voice: v, g: g.gain, f: [] };
    const start = (s) => {
      s.start(t);
      v.src.push(s);
      v.cost++;
      st.X.sources++;
    };
    // noise is let through in puffs at the beat of the motor: without that it is only a hiss
    const puffs = () => {
      const gate = c.createGain(),
        lfo = c.createOscillator(),
        depth = c.createGain();
      gate.gain.value = 0.55;
      depth.gain.value = 0.45;
      lfo.type = 'triangle';
      lfo.frequency.value = o.f < 250 ? clamp(o.f / 2, 13, 110) : 10;
      lfo.connect(depth);
      depth.connect(gate.gain);
      gate.connect(l);
      v.nodes.push(gate, depth);
      start(lfo);
      return gate;
    };
    for (const [w, k, loud, q = 1] of o.parts) {
      const a = c.createGain(),
        s: any = w == 'noise' ? c.createBufferSource() : c.createOscillator();
      let p = s.frequency;
      a.gain.value = loud;
      v.nodes.push(a);
      if (w == 'noise') {
        const b = c.createBiquadFilter();
        s.buffer = st.X.noise;
        s.loop = true;
        b.type = 'bandpass';
        b.Q.value = q;
        s.connect(b);
        b.connect(a);
        v.nodes.push(b);
        p = b.frequency;
        a.connect(puffs());
      } else {
        s.type = w;
        s.connect(a);
        a.connect(l);
      }
      p.value = f * k * 0.5;
      start(s);
      m.f.push([p, k]);
    }
    v.key = key;
    v.prio = shot.prio * 1.5;
    st.X.voices.push(v);
    st.X.motors.set(key, m);
  }
  const go = (p, a, b, s, e) => {
    p.cancelScheduledValues(t);
    p.setTargetAtTime(a, t, s);
    p.setTargetAtTime(b, off, e);
  };
  go(m.g, o.v * st.mul, 0, up, down / 3.5);
  for (const [p, k] of m.f) {
    go(p, f * k, f * k * 0.4, up * 1.4, down / 2);
  }
  for (const s of m.voice.src) {
    s.stop(off + down * 1.5);
  }
  m.voice.end = off + down * 1.5 + 0.05;
}
