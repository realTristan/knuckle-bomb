import { G, WEAPONS, skinOf, clamp, rr, pick } from './core.ts';
import type { Engine, SoundOpts, Voice } from './types/world.ts';
import { MORE } from './guns/index.ts';
import { ALL } from './skins/index.ts';
import OLD from './guns/old.ts';
import RIDES from './guns/rides.ts';
import HORROR, { bar as horrorBar } from './horror/sound.ts';
import { fear } from './horror/fear.ts';
import ZOMBIE from './zombies/sound.ts';
import PROPS from './world/props.sound.ts';
import TRAINS from './maps/subway.sound.ts';
import { SOUNDS as ENDS, endOf } from './skins/ends.ts';
import { paint, shared, lasts, RATE } from './audio/paint.ts';

// Every sound is made here, none is a file. What sounds like a thing is painted into buffers once (audio/paint.js) and played
// with a little chance, the rest is made on the fly. A crack, a body and a tail, mixed per voice, placed in the world,
// then run through one limiter and a soft ceiling so nothing can ever get painfully loud.
// screens that lie over a running game. Results and the like are not among them: their sounds are the point
const MENUS = new Set([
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
const MAX_VOICES = 28,
  MAX_SOURCES = 130,
  CEILING = 0.82,
  GUNS = 0.55,
  SIDE = 0.5;
const PEN = [0, 2, 4, 7, 9];
const semi = (n) => 2 ** (n / 12);

let X: Engine = null; // the live engine: context, buses, buffers
let cur = null; // voice being built right now
let unlocked = false,
  now = 0;

// ---------- engine
function build(ctx) {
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
function release(v, fade?) {
  const i = X.voices.indexOf(v);
  if (i < 0) {
    return;
  }
  X.voices.splice(i, 1);
  X.sources -= v.cost;
  const t = X.ctx.currentTime;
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
function sweep() {
  const t = X.ctx.currentTime;
  for (let i = X.voices.length; i--;) {
    if (X.voices[i].end < t) {
      release(X.voices[i]);
    }
  }
}
function voice(name, vol, pan, cutoff, pitch, bus, _dur?) {
  const c = X.ctx,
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
  v.send.connect(X.rev);
  v.nodes.push(v.send);
  v.bus = bus;
  return v;
}
// make room: quietest and oldest voices go first
function makeRoom(prio) {
  while (X.voices.length >= MAX_VOICES || X.sources > MAX_SOURCES) {
    const t = X.ctx.currentTime;
    let worst = null,
      low = 1e9;
    for (const v of X.voices) {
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

// ---------- building blocks
let mul = 1; // a skin turns the gun down a little and its own extra up
// stay: share of its time it holds before it fades
function env(g, t, v, a, d, stay) {
  v *= mul;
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
    const p = X.ctx.createStereoPanner();
    p.pan.value = clamp(o.pan, -0.8, 0.8);
    g.connect(p);
    n = p;
  }
  if (o.to) {
    n.connect(o.to);
  } else {
    n.connect(cur.out);
    if (o.rv) {
      const r = X.ctx.createGain();
      r.gain.value = o.rv;
      n.connect(r);
      r.connect(cur.send);
    }
    cur.src.push(src);
    cur.cost++;
    X.sources++;
    cur.end = Math.max(cur.end, t + d + 0.1 + (o.rv ? 0.05 : 0));
  }
  src.stop(t + d + 0.1);
}
// own: 1 is only there when I fire, so a crowd stays cheap and mine is the fattest
function tone(type, f0, f1, d, v, o: SoundOpts = {}) {
  if (dry || (o.own && !cur.own)) {
    return;
  }
  const c = X.ctx,
    k = o.to ? 1 : cur.pitch,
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
    h.curve = X.soft;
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
function noise(type, f0, f1, d, v, o: SoundOpts = {}) {
  if (dry || (o.own && !cur.own)) {
    return;
  }
  const c = X.ctx,
    t = (o.at || c.currentTime) + (o.dl || 0),
    k = o.to ? 1 : cur.pitch;
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = X.noise;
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
function dip(a, d) {
  if (!X || !cur || dry) {
    return;
  }
  const t = X.ctx.currentTime,
    g = X.duck.gain,
    to = 1 - (1 - a) * Math.min(1, cur.near);
  if (to > 0.95) {
    return;
  }
  g.cancelScheduledValues(t);
  g.setTargetAtTime(to, t, 0.008);
  g.setTargetAtTime(1, t + 0.06, d * 0.45);
}
// my guns step back for a moment, for what I must not miss
function hush(a, d) {
  if (dry) {
    return;
  }
  const t = X.ctx.currentTime,
    g = X.hush.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(GUNS * a, t, 0.006);
  g.setTargetAtTime(GUNS, t + d * 0.4, d * 0.4);
}
function throat(from, to, end, d, v) {
  if (dry) {
    return;
  }
  const c = X.ctx,
    t = c.currentTime,
    s = c.createOscillator(),
    g = c.createGain(),
    b = from * cur.pitch;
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
const { crack, thump, bell, ticks, notes } = shared(tone, noise, rr);

// ---------- painted sounds
// A take is a whole sound worked out once (see paint.js). Each has a few takes, no two the same, and costs one source however
// much is in it. They are made while nothing happens (warm), or on the spot if nobody saw it coming
const takes = new Map(),
  ROOM_FOR = 150; // seconds of sound to keep, about 26 MB
let held = 0,
  dry = false,
  fresh = 0; // dry: run a recipe only to see which takes it needs
// name: the same name is always the same sound. recipe(p) paints it, v is its loudest point.
// o: rate pitch and speed, takes how many, wild how far off a take may be played, and dl pan rv lp own as everywhere
function take(name, seconds, recipe, v = 1, o: SoundOpts = {}) {
  if (o.own && !cur.own) {
    return;
  }
  let T = takes.get(name);
  takes.delete(name);
  takes.set(name, (T ||= { l: [], n: 0 })); // the longest unused one is first
  if (T.l.length < (o.takes || 3) && T.n >= T.l.length && (!dry || !fresh)) {
    const d = paint(seconds, recipe),
      b = X.ctx.createBuffer(1, d.length, RATE);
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
  const c = X.ctx,
    t = c.currentTime + (o.dl || 0),
    s = c.createBufferSource(),
    g = c.createGain(),
    wild = o.wild ?? 0.025,
    k = cur.pitch * (o.rate || 1) * rr(1 - wild, 1 + wild);
  s.buffer = T.l[T.n++ % T.l.length];
  s.playbackRate.value = k;
  g.gain.value = v * mul;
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
const struck = (what, f, v, o: SoundOpts = {}) =>
  lone(1, f, lasts(what, f, o), what, v, o, (p, f, o) => p.struck(what, f, 1, o));
const pluck = (f, d, v, o: SoundOpts = {}) =>
  lone(2, f, d * 1.1, 'pluck' + two(d), v, o, (p, f, o) => p.pluck(f, d, 1, o));
const say = (vowels, pitch, d, v, o: SoundOpts = {}) =>
  lone(4, pitch[0], d, vowels + two(d) + pitch.map((x) => two(x / pitch[0])), v, o, (p, f, o) =>
    p.say(
      vowels,
      pitch.map((x) => (x / pitch[0]) * f),
      d,
      1,
      o,
    ),
  );
const air = (f, d, v, o: SoundOpts = {}) => lone(1, f, d, 'air' + two(d), v, o, (p, f, o) => p.air(f, d, 1, o));
const drop = (f, v, d = 0.3, o: SoundOpts = {}) =>
  lone(3, f, d, 'drop' + two(d), v, o, (p, f, o) => p.drop(f, 1, d, o));
const blast = (f, d, v, o: SoundOpts = {}) => lone(1, f, d, 'blast' + two(d), v, o, (p, f, o) => p.blast(f, d, 1, o));
const spring = (f, d, v, o: SoundOpts = {}) =>
  lone(2, f, d * 1.2, 'spring' + two(d), v, o, (p, f, o) => p.spring(f, d, 1, o));
const drops = (what, f, n, v, o: SoundOpts = {}) =>
  lone(1, f, n * 0.12 + lasts(what, f, o), 'drops' + what + n, v, o, (p, f, o) => p.drops(what, f, n, 1, o));
const part = (name, v, o: SoundOpts = {}) =>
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
function warm() {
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
  cur = { key: 'dry', own: true, pitch: 1, near: 0 };
  try {
    todo[0][0]();
  } finally {
    dry = false;
    cur = null;
    if (!fresh || --todo[0][1] < 0) {
      todo.shift();
    }
    rest = performance.now() * 11 - t * 10;
  }
}

// how many times in a row this weapon was heard, no longer than gap apart, from 0
const rows = new Map();
function streak(gap = 0.5, key = cur.key) {
  if (dry) {
    return (Math.random() * 24) | 0;
  }
  const t = X.ctx.currentTime,
    r = rows.get(key),
    n = r && t >= r.t && t - r.t < gap ? r.n + 1 : 0;
  rows.set(key, { n, t });
  return n;
}
// seconds until this sound's own next beat, so that it stays even however uneven the frames are
function beat(gap) {
  if (dry) {
    return 0;
  }
  const t = X.ctx.currentTime,
    was = rows.get(cur.key + '|')?.t ?? -9,
    at = was + gap > t - gap * 0.6 && was + gap < t + gap ? Math.max(t, was + gap) : t;
  rows.set(cur.key + '|', { t: at });
  return at - t;
}
// the shot comes back from the houses, louder from far away
function tail(v) {
  if (dry) {
    return;
  }
  const g = X.ctx.createGain();
  g.gain.value = v * mul * (cur.own ? 1 : 1.5);
  cur.out.connect(g);
  g.connect(X.slap);
  cur.nodes.push(g);
}
// a motor that runs as long as shots keep coming and winds down after the last. One for all shots, so it costs next to nothing.
// f pitch, v, parts: [wave or 'noise', times f, loudness, q], lp, hold seconds until it lets go, down and up seconds. Others get one buzz a shot
function whirr(o) {
  if (dry) {
    return;
  }
  const c = X.ctx,
    t = c.currentTime,
    [w, k0, , q] = o.parts[0],
    f = o.f * cur.pitch;
  if (!cur.own) {
    return w == 'noise'
      ? noise('bandpass', o.f * k0, o.f * k0 * 0.8, o.hold * 0.7, o.v, { q, a: 0.02 })
      : tone(w, o.f * k0, o.f * k0 * 0.96, o.hold * 0.7, o.v, { lp: o.lp, a: 0.008 });
  }
  const key = cur.key + '~',
    off = t + (o.hold || 0.15),
    down = o.down || 0.5,
    up = o.up || 0.08;
  let m = X.motors.get(key);
  if (!m || !X.voices.includes(m.voice)) {
    const shot = cur,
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
      X.sources++;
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
        s.buffer = X.noise;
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
    X.voices.push(v);
    X.motors.set(key, m);
  }
  const go = (p, a, b, s, e) => {
    p.cancelScheduledValues(t);
    p.setTargetAtTime(a, t, s);
    p.setTargetAtTime(b, off, e);
  };
  go(m.g, o.v * mul, 0, up, down / 3.5);
  for (const [p, k] of m.f) {
    go(p, f * k, f * k * 0.4, up * 1.4, down / 2);
  }
  for (const s of m.voice.src) {
    s.stop(off + down * 1.5);
  }
  m.voice.end = off + down * 1.5 + 0.05;
}

// ---------- how it feels to hit with it. Painted: on the body, on the head, and the last one
const FEEL = {
  // small and quick: a slap on a drum
  shot: {
    hit(p) {
      p.noise('bandpass', 2300, 700, 0.05, 1, { q: 0.9, a: 0.0006 });
      p.struck('skin', 165, 1, { d: 0.35 });
      p.struck('flesh', 300, 0.6);
    },
    head(p) {
      p.struck('tin', 640, 1, { d: 1.3 });
      p.struck('log', 330, 0.7);
      p.noise('highpass', 3500, 2000, 0.02, 0.8, { a: 0.0005 });
    },
    ko(p) {
      p.blast(5000, 0.28, 0.9);
      p.drop(58, 1, 0.32);
      p.struck('tin', 410, 0.6, { d: 2, dl: 0.03 });
      p.room('room', 0.3);
    },
  },
  // fists, clubs and everything you get thrown at you
  blunt: {
    hit(p) {
      p.struck('flesh', 105, 1.2, { d: 1.6 });
      p.struck('log', 190, 0.8, { d: 0.7 });
      p.noise('lowpass', 1500, 260, 0.06, 1, { a: 0.0008 });
    },
    head(p) {
      p.struck('log', 440, 1.2, { d: 1.5, hard: 2 });
      p.struck('wood', 690, 0.6, { d: 1.5 });
      p.struck('flesh', 130, 0.7);
    }, // bonk
    ko(p) {
      p.struck('skin', 52, 1.2, { d: 1.2 });
      p.struck('log', 130, 1);
      p.drop(44, 0.8, 0.4, { dirt: 5 });
      p.noise('lowpass', 2600, 300, 0.12, 0.9);
      p.room('box', 0.4);
    },
  },
  // a bite into a melon, and steel that sings after it
  blade: {
    hit(p) {
      p.noise('highpass', 5200, 2600, 0.05, 0.8, { a: 0.001 });
      p.noise('bandpass', 1300, 420, 0.08, 1, { dl: 0.012, q: 1.2, grain: 3000 });
      p.struck('steel', 1450, 0.4, { d: 0.3 });
      p.struck('flesh', 170, 0.8);
    },
    head(p) {
      p.struck('steel', 1180, 1, { d: 0.6, hard: 2 });
      p.struck('china', 900, 0.6);
      p.noise('highpass', 6000, 3600, 0.04, 0.7);
    },
    ko(p) {
      p.air(3200, 0.16, 0.8, { at: 0.7, edge: 0.6 });
      p.struck('steel', 820, 0.9, { dl: 0.1, d: 1, hard: 2 });
      p.drop(62, 0.9, 0.28, { dl: 0.1 });
      p.noise('bandpass', 1500, 400, 0.12, 0.9, { dl: 0.1, grain: 4000 });
    },
  },
  // splat
  wet: {
    hit(p) {
      p.noise('lowpass', 1900, 300, 0.1, 1, { q: 5 });
      p.tone('sine', 420, 150, 0.06, 0.7);
      p.struck('flesh', 190, 0.7);
    },
    head(p) {
      p.tone('sine', 300, 1150, 0.07, 1, { stay: 0.3 });
      p.noise('lowpass', 2600, 500, 0.14, 0.8, { q: 7, dl: 0.03 });
      p.struck('log', 380, 0.6);
    },
    ko(p) {
      p.noise('lowpass', 3600, 240, 0.4, 1, { q: 3 });
      p.drop(70, 0.8, 0.25);
      for (let i = 0; i < 6; i++) {
        p.tone('sine', p.rr(300, 700), p.rr(800, 1500), 0.05, 0.35, { dl: p.rr(0.08, 0.4) });
      }
    },
  },
  // sparks jump over
  zap: {
    hit(p) {
      p.tone('sawtooth', 900, 180, 0.07, 0.7, { fm: [2.7, 1.5] });
      p.noise('highpass', 4200, 2800, 0.05, 0.8, { grain: 2500 });
      p.struck('skin', 150, 0.7, { d: 0.3 });
    },
    head(p) {
      p.tone('square', 1900, 420, 0.14, 0.6, { fm: [1.41, 1.2, 0] });
      p.struck('glass', 1250, 0.9, { d: 0.5 });
      p.struck('log', 360, 0.6);
    },
    ko(p) {
      p.tone('sawtooth', 1500, 46, 0.45, 0.7, { fm: [3.1, 1.3, 0.2], sw: 0.3 });
      p.noise('highpass', 5200, 1800, 0.3, 0.7, { grain: 1200 });
      p.drop(50, 0.9, 0.3);
    },
  },
  // something big arrived
  heavy: {
    hit(p) {
      p.drop(68, 1, 0.16, { dirt: 5 });
      p.struck('stone', 420, 0.9);
      p.noise('lowpass', 2400, 300, 0.09, 1, { a: 0.0006 });
    },
    head(p) {
      p.struck('bell', 300, 1, { d: 0.45 });
      p.struck('log', 260, 0.8);
      p.drop(80, 0.7, 0.14);
    }, // gong
    ko(p) {
      p.blast(4200, 0.5, 1, { dirt: 4 });
      p.drop(37, 1, 0.55, { dirt: 6 });
      p.drops('stone', 520, 7, 0.5, { dl: 0.16, gap: 0.07 });
      p.room('hall', 0.25);
    },
  },
};
const GROUP = { Shotguns: 'heavy', Launchers: 'heavy', 'Throw and punch': 'blunt', Sprayers: 'wet' };
// what has no gun behind it: slams, being thrown, being run over
const ROUGH = new Set(['slam', 'fling', 'buggy', 'tank', 'chopper', 'boat', 'mech', 'kart', 'ride']);
const feelOf = (w) => (ROUGH.has(w) ? 'heavy' : SHOTS[w]?.limits?.feel || GROUP[WEAPONS[w]?.g] || 'shot');

// ---------- recipes
let ticked = 0,
  hitN = 0,
  hitT = -9,
  popN = 0,
  popT = -9,
  pickN = 0,
  pickT = -9;
const S: Record<string, any> = {
  // explosions
  boom() {
    take(
      'boom',
      1.7,
      (p) => {
        p.crack(0.7, 2400);
        p.blast(700, 1.1, 0.45, { dl: 0.28, dirt: 3 });
        p.blast(5200, 0.75, 1.1, { dirt: 5 });
        p.drop(36, 1.2, 0.7, { dirt: 6, curve: 1.2 });
        p.struck('log', 78, 0.8, { d: 1.5 });
        p.drops('stone', 620, 9, 0.5, { dl: 0.2, gap: 0.12 });
        p.room('hall', 0.3);
      },
      1.25,
      { takes: 4, wild: 0.06, rv: 0.25 },
    );
    dip(0.12, 0.9);
  },
  bigboom() {
    take(
      'bigboom',
      2.3,
      (p) => {
        p.crack(0.8, 2000);
        p.blast(4200, 1.8, 1, { dirt: 6 });
        p.drop(28, 1, 1.9, { dirt: 7, curve: 1.2 });
        p.blast(900, 1.8, 0.8, { dl: 0.4 });
        p.drops('stone', 380, 10, 0.6, { dl: 0.3, gap: 0.25 });
        p.room('hall', 0.4);
      },
      1.2,
      { takes: 1, rv: 0.5 },
    );
    dip(0.05, 2.4);
  },
  mine() {
    notes('square', 980, [0, 0, 5], 0.07, 0.05, 0.16, { lp: 2600 });
    tone('sine', 200, 90, 0.08, 0.4);
  },
  // hits and splats
  // feel: what kind of weapon it was, see FEEL. A little wooden note climbs with every hit in a row
  hit(feel = 'shot') {
    if (!dry) {
      hitN = now - hitT < 0.5 ? hitN + 1 : 0;
      hitT = now;
    }
    take('hit ' + feel, 0.5, FEEL[feel].hit, 1, { takes: 4, wild: 0.05 });
    struck('wood', 1050 * semi(Math.min(hitN, 12)), 0.2, { takes: 1, wild: 0 });
  },
  // the two notes on top are always the same, so everybody learns what a head shot is
  head(feel = 'shot') {
    hush(0.6, 0.16);
    take('head ' + feel, 0.7, FEEL[feel].head, 0.45, { rv: 0.2 });
    take(
      'ding',
      1,
      (p) => {
        p.struck('bell', 1760, 1, { d: 0.5 });
        p.struck('bell', 2349, 0.8, { dl: 0.045, d: 0.5 });
      },
      0.32,
      { takes: 1, wild: 0, rv: 0.3 },
    );
  },
  // I knocked somebody out
  ko(feel = 'shot') {
    hush(0.45, 0.3);
    dip(0.3, 0.35);
    take('ko ' + feel, 1, FEEL[feel].ko, 1, { rv: 0.2 });
  },
  swell() {
    tone('sine', 190, 980, 0.11, 0.5);
    tone('square', 190, 980, 0.11, 0.1, { lp: 1800 });
  },
  pop() {
    if (!dry) {
      popN = now - popT < 1.7 ? popN + 1 : 0;
    }
    const g = popN ? 1.12 : 1,
      b = 523 * semi(Math.min(popN, 7) * 2);
    popT = now;
    take(
      'pop',
      0.5,
      (p) => {
        p.crack(1, 1800);
        p.noise('lowpass', 3600, 300, 0.24, 1.6, { q: 3 });
        p.struck('rubber', 90, 1, { d: 1.5 });
        p.drop(50, 1, 0.24);
        p.drops('flesh', 420, 4, 0.5, { dl: 0.08, gap: 0.06 });
      },
      0.7,
      { rate: g, rv: 0.2 },
    );
    tone('triangle', 620 * g, 1500 * g, 0.08, 0.3, { dl: 0.03 });
    notes('triangle', b, [0, 4, 7, 12], 0.045, 0.14, 0.16, { dl: 0.07, rv: 0.3 });
    dip(0.3, 0.35);
  },
  yell() {
    throat(rr(330, 520), rr(1.7, 2.3), 0.7, 0.3, 0.7);
  },
  hurt() {
    hush(0.45, 0.3);
    tone('sine', 210, 70, 0.16, 0.8);
    noise('lowpass', 1100, 300, 0.1, 0.6);
    throat(rr(260, 330), 1.3, 0.6, 0.16, 0.3);
  },
  low() {
    hush(0.6, 0.4);
    tone('sine', 64, 46, 0.13, 0.9);
    tone('sine', 58, 42, 0.15, 0.7, { dl: 0.17 });
  },
  // bananas and progress
  coin() {
    pickN = now - pickT < 0.7 ? pickN + 1 : 0;
    pickT = now;
    const n = Math.min(pickN, 14),
      f = 659 * semi(PEN[n % 5] + 12 * ((n / 5) | 0));
    tone('triangle', f, f, 0.11, 0.22);
    tone('sine', f * 2, f * 2, 0.16, 0.1, { rv: 0.25 });
  },
  crate() {
    noise('bandpass', 1100, 400, 0.09, 0.6, { q: 1.5 });
    tone('triangle', 200, 90, 0.1, 0.6);
    notes('triangle', 440, [0, 5, 9, 12], 0.055, 0.16, 0.22, { dl: 0.06, rv: 0.3 });
  },
  crown() {
    notes('sawtooth', 392, [0, 4, 7, 12], 0.08, 0.2, 0.13, { lp: 2200, rv: 0.4 });
    notes('triangle', 784, [0, 4, 7, 12], 0.08, 0.3, 0.16, { rv: 0.4 });
  },
  levelup() {
    notes('triangle', 523, [0, 2, 4, 7, 9, 12, 16], 0.05, 0.2, 0.2, { rv: 0.4 });
    noise('bandpass', 700, 4200, 0.4, 0.18, { a: 0.25, q: 1.5 });
    tone('sine', 130, 260, 0.4, 0.4);
  },
  // a new prestige: a deep hit, a wall of brass that builds and a run of bells over it
  prestige() {
    tone('sine', 110, 41, 1.3, 0.9, { hard: 1 });
    noise('bandpass', 500, 5200, 0.7, 0.22, { a: 0.5, q: 1.3 });
    [0, 7, 12, 16, 19, 24].forEach((s, i) => {
      const f = 196 * semi(s),
        dl = 0.08 + i * 0.09;
      tone('sawtooth', f, f, 1.9 - dl, 0.06, { dl, a: 0.04, lp: 2400, rv: 0.6 });
      tone('triangle', f * 2, f * 2, 1.6 - dl, 0.11, { dl, rv: 0.5 });
    });
    notes('triangle', 784, [0, 4, 7, 12, 16, 19, 24], 0.075, 0.45, 0.14, { dl: 0.7, rv: 0.6 });
    dip(0.25, 2.6);
  },
  rebuild() {
    const f = pick([330, 392, 440, 523]);
    tone('triangle', f, f * 1.5, 0.07, 0.25);
    noise('bandpass', 900, 500, 0.04, 0.25, { q: 3 });
  },
  // the two ends of a match: the punch first, then the crack, then the tune as its tail
  win() {
    tone('sine', 190, 49, 0.34, 0.9, { hard: 1, sw: 0.07 });
    noise('highpass', 3000, 1500, 0.025, 0.6, { dl: 0.025 });
    noise('lowpass', 2200, 240, 0.45, 0.35, { dl: 0.035, rv: 0.7 });
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => {
      const f = 392 * semi(s);
      tone('square', f, f, 0.3, 0.12, { dl: 0.12 + i * 0.085, rv: 0.5, lp: 2800 });
      tone('triangle', f, f, 0.5, 0.25, { dl: 0.12 + i * 0.085, rv: 0.4 });
    });
    tone('sine', 98, 98, 0.9, 0.5, { dl: 0.72 });
    dip(0.3, 1.6);
  },
  lose() {
    tone('sine', 130, 36, 0.45, 0.9, { hard: 1, sw: 0.1 });
    noise('lowpass', 1500, 300, 0.06, 0.6, { dl: 0.025 });
    noise('lowpass', 600, 110, 0.6, 0.3, { dl: 0.05, rv: 0.8 });
    [7, 4, 0, -5].forEach((s, i) => {
      const f = 330 * semi(s),
        dl = 0.14 + i * 0.22;
      tone('triangle', f, f * (i == 3 ? 0.8 : 1), i == 3 ? 0.9 : 0.28, 0.3, {
        dl,
        rv: 0.4,
        vib: i == 3 ? [5, 9] : null,
      });
      tone('square', f / 2, f / 2, 0.25, 0.09, { dl, lp: 900 });
    });
    dip(0.3, 1.4);
  },
  countdown() {
    tone('square', 440, 440, 0.12, 0.16, { lp: 1800 });
    tone('sine', 880, 880, 0.16, 0.25, { rv: 0.2 });
    tone('sine', 150, 70, 0.1, 0.5);
  },
  siren() {
    tone('triangle', 420, 840, 0.45, 0.32, { a: 0.05, rv: 0.3 });
    tone('triangle', 840, 420, 0.5, 0.32, { dl: 0.45, a: 0.02, rv: 0.3 });
    tone('sawtooth', 210, 420, 0.45, 0.08, { lp: 1200, a: 0.05 });
  },
  chaos() {
    tone('sawtooth', 55, 110, 0.7, 0.35, { lp: 700, a: 0.2 });
    notes('square', 220, [0, 6, 0, 6], 0.14, 0.12, 0.15, { lp: 1600, rv: 0.4 });
    noise('bandpass', 300, 2600, 0.7, 0.3, { a: 0.5, q: 1.5 });
    tone('sine', 120, 36, 0.6, 0.9, { dl: 0.68 });
    noise('lowpass', 1800, 200, 0.4, 0.5, { dl: 0.68, rv: 0.6 });
    dip(0.35, 0.9);
  },
  // a dive into the floor: the drop, the stone and what is thrown up
  slam() {
    take(
      'slam',
      1,
      (p) => {
        p.crack(0.6, 1800);
        p.drop(40, 1.2, 0.45, { dirt: 6 });
        p.struck('stone', 120, 1.1, { d: 2 });
        p.blast(1600, 0.35, 0.8, { dirt: 3 });
        p.drops('stone', 520, 7, 0.5, { dl: 0.14, gap: 0.08 });
        p.room('hall', 0.2);
      },
      1.1,
      { wild: 0.08 },
    );
    dip(0.35, 0.5);
  },
  // a wall that gives way
  crumble() {
    take(
      'crumble',
      0.8,
      (p) => {
        p.crack(0.4, 1200);
        p.drop(55, 0.8, 0.25, { dirt: 5 });
        p.struck('wood', 130, 0.8, { d: 1.5 });
        p.drops('stone', 520, 11, 0.8, { gap: 0.05 });
        p.blast(1100, 0.3, 0.5, { dirt: 3 });
      },
      0.9,
      { wild: 0.12 },
    );
  },
  // a lap done, and the bell for the last one
  lap() {
    notes('triangle', 784, [0, 4, 7], 0.06, 0.18, 0.22, { rv: 0.3 });
    tone('sine', 160, 70, 0.1, 0.5);
  },
  lastlap() {
    [0, 0.22, 0.44].forEach((dl) => {
      tone('triangle', 1245, 1245, 0.35, 0.25, { dl, rv: 0.5 });
      tone('sine', 1870, 1870, 0.25, 0.12, { dl });
    });
    hush(0.6, 0.5);
    dip(0.4, 0.7);
  },
  // splats in a row: a rising sting, higher with every step
  streak() {
    notes('sawtooth', 330, [0, 4, 7, 12], 0.05, 0.14, 0.12, { lp: 2600 });
    notes('triangle', 660, [0, 4, 7, 12], 0.05, 0.18, 0.16, { rv: 0.35 });
    tone('sine', 110, 60, 0.18, 0.6);
  },
  // something falling: a wavering whistle with its own breath
  whistle() {
    tone('sine', 1700, 320, 0.62, 0.3, { a: 0.05, vib: [24, 45], rv: 0.2 });
    tone('triangle', 2560, 482, 0.62, 0.07, { a: 0.08 });
    noise('bandpass', 3400, 640, 0.62, 0.25, { a: 0.1, q: 9 });
  },
  // a bolt from a machine: it snaps, buzzes down and rings the tin
  zap() {
    take(
      'zap shot',
      0.5,
      (p) => {
        p.crack(1, 3800);
        p.tone('sawtooth', 1600, 90, 0.28, 0.8, { fm: [1.73, 2, 0.2] });
        p.tone('square', 240, 60, 0.3, 0.35, { lp: 1400, flut: [55, 0.9] });
        p.struck('tin', 880, 0.4, { d: 0.5 });
        p.drop(70, 0.6, 0.15);
      },
      0.6,
      { wild: 0.07, rv: 0.2 },
    );
  },
  // a boulder comes down
  stone() {
    take(
      'stone land',
      1.3,
      (p) => {
        p.crack(0.6, 1600);
        p.drop(42, 1.1, 0.6, { dirt: 5 });
        p.struck('stone', 95, 1.2, { d: 2.5 });
        p.blast(1300, 0.4, 0.7, { dirt: 3 });
        p.drops('stone', 420, 10, 0.5, { dl: 0.1, gap: 0.11 });
        p.room('hall', 0.2);
      },
      1.1,
      { wild: 0.08 },
    );
    dip(0.5, 0.6);
  },
  // a crane, the front of a train, a spike
  punch() {
    take(
      'punch body',
      0.45,
      (p) => {
        p.noise('lowpass', 2600, 240, 0.07, 1.2, { a: 0.0006 });
        p.struck('skin', 82, 1.2, { d: 0.9 });
        p.struck('flesh', 230, 0.8);
        p.drop(64, 0.9, 0.2, { dirt: 4 });
      },
      0.85,
      { takes: 4, wild: 0.08 },
    );
  },
  // something soft put down on the track: plop and a little squeak
  drop() {
    take(
      'set down',
      0.3,
      (p) => {
        p.struck('rubber', 280, 1, { d: 0.7 });
        p.tone('sine', 560, 170, 0.11, 0.8);
        p.tone('sine', 900, 1500, 0.05, 0.25, { dl: 0.1 });
      },
      0.55,
      { wild: 0.1 },
    );
  },
  // moving about
  jump() {
    tone('sine', 190, 430, 0.1, 0.4);
    noise('bandpass', 700, 1500, 0.07, 0.14, { q: 1 });
  },
  land() {
    take(
      'land',
      0.25,
      (p) => {
        p.noise('lowpass', 800, 180, 0.1, 0.8);
        p.struck('flesh', 75, 1, { d: 2 });
        p.noise('bandpass', 1800, 900, 0.07, 0.4, { grain: 2500 });
      },
      0.75,
      { takes: 4, wild: 0.08 },
    );
  },
  step() {
    take(
      'step',
      0.15,
      (p) => {
        p.struck('flesh', 105, 1, { d: 1.2 });
        p.noise('bandpass', 1300, 600, 0.05, 0.7, { grain: 3000, a: 0.006 });
      },
      0.2,
      { takes: 6, wild: 0.12 },
    );
  },
  // a burner: a fluttering roar, crackle and a small turbine. Asked for nine times a second, the takes overlap
  jet() {
    take(
      'jet burn',
      0.28,
      (p) => {
        p.tone('sine', 68, 60, 0.24, 1, { a: 0.05, stay: 0.4, hard: 2, flut: [31, 0.7] });
        p.tone('sawtooth', 102, 94, 0.24, 0.4, { a: 0.05, stay: 0.4, lp: 520, flut: [43, 0.8] });
        p.noise('bandpass', 850, 450, 0.24, 0.42, { a: 0.04, q: 1, grain: 260 });
        p.tone('triangle', p.rr(430, 470), p.rr(500, 540), 0.22, 0.07, { a: 0.07 });
      },
      0.38,
      { takes: 5, wild: 0.07 },
    );
  },
  // soles dragging: a scrape over stone and grit that jumps
  slide() {
    take(
      'slide grit',
      0.3,
      (p) => {
        p.struck('stone', 170, 0.9, { rub: 0.2, d: 0.4 });
        p.noise('bandpass', 1300, 600, 0.24, 0.55, { a: 0.05, q: 1.1, grain: 700 });
        p.tone('triangle', 130, 95, 0.22, 0.25, { a: 0.05, flut: [37, 0.9] });
      },
      0.3,
      { takes: 4, wild: 0.1 },
    );
  },
  fling() {
    noise('bandpass', 400, 2200, 0.18, 0.5, { a: 0.03, q: 1.4 });
    tone('sine', 150, 460, 0.14, 0.45);
  },
  tap() {
    noise('bandpass', rr(500, 1300), 300, 0.05, 0.2, { pan: rr(-0.6, 0.6), q: 2 });
    tone('sine', rr(170, 260), 110, 0.04, 0.12);
  },
  chomp() {
    for (const t of [0.12, 0.3]) {
      noise('bandpass', 1400, 500, 0.06, 0.7, { dl: t, q: 2 });
      tone('square', 240, 90, 0.07, 0.3, { dl: t, lp: 900 });
    }
    tone('sawtooth', 70, 130, 0.3, 0.3, { lp: 400 });
  },
  // the slap, the hole closing with a glug, and what was thrown up coming back down
  splash() {
    take(
      'splash in',
      1,
      (p) => {
        p.noise('lowpass', 3200, 320, 0.11, 1, { a: 0.001 });
        p.drop(72, 0.7, 0.2, { dirt: 2, from: 1.5 });
        p.tone('sine', 190, 520, 0.13, 0.7, { dl: 0.07, a: 0.02 });
        for (let i = 0; i < 34; i++) {
          const t = p.rr(0.06, 0.75),
            f = p.rr(500, 2400);
          p.tone('sine', f, f * p.rr(1.3, 2), p.rr(0.015, 0.045), p.rr(0.1, 0.45) * (1 - t), { dl: t });
        }
        p.noise('bandpass', 2400, 1200, 0.5, 0.35, { dl: 0.05, a: 0.05, grain: 700 });
      },
      0.75,
      { takes: 3, wild: 0.1, rv: 0.3 },
    );
  },
  // head under: everything goes dull, and bubbles run up
  dive() {
    noise('lowpass', 1300, 140, 0.5, 0.7, { a: 0.02 });
    tone('sine', 170, 60, 0.3, 0.4);
    for (let i = 0; i < 7; i++) {
      const f = rr(240, 520);
      tone('sine', f, f * 1.9, 0.06, 0.2, { dl: 0.12 + i * 0.06 + rr(0, 0.04) });
    }
  },
  // vinyl: a skin that gives way and springs back, and a little air through the seam
  boing() {
    tone('sine', 105, 290, 0.24, 0.6, { a: 0.012 });
    tone('triangle', 215, 560, 0.17, 0.2, { dl: 0.015, lp: 1800 });
    noise('bandpass', 900, 420, 0.07, 0.5, { q: 1.2 });
    noise('highpass', 4200, 6500, 0.2, 0.1, { a: 0.03, dl: 0.05 });
  },
  // the water on the slide: gurgles and spatter, in short pieces that overlap
  chute() {
    take(
      'chute run',
      0.34,
      (p) => {
        for (let i = 0; i < 16; i++) {
          const t = p.rr(0, 0.27),
            f = p.rr(300, 1300);
          p.tone('sine', f, f * p.rr(1.4, 2), p.rr(0.02, 0.05), p.rr(0.2, 0.8), { dl: t, a: 0.005 });
        }
        p.noise('lowpass', 900, 600, 0.3, 0.5, { a: 0.09, grain: 900 });
      },
      0.34,
      { takes: 5, wild: 0.08 },
    );
  },
  ice() {
    [1320, 1760, 2217].forEach((f, i) =>
      tone('triangle', f * rr(0.98, 1.02), f, 0.25, 0.12, { dl: i * 0.03, rv: 0.5 }),
    );
    noise('highpass', 3600, 2200, 0.12, 0.28);
    for (let i = 0; i < 3; i++) {
      noise('bandpass', rr(1800, 3000), 1500, 0.03, 0.3, { dl: rr(0.03, 0.2), q: 4 });
    }
  },
  toast() {
    tone('triangle', 1320, 1320, 0.3, 0.22, { rv: 0.4 });
    noise('bandpass', 1700, 600, 0.06, 0.5, { q: 1.5 });
  },
  // power ups
  power() {
    noise('bandpass', 500, 3800, 0.22, 0.35, { a: 0.12, q: 1.4 });
    notes('triangle', 392, [0, 7, 12, 19], 0.045, 0.22, 0.3, { rv: 0.5 });
    notes('square', 784, [0, 12], 0.09, 0.09, 0.07, { lp: 3000, dl: 0.05 });
    tone('sine', 120, 52, 0.24, 0.9, { dl: 0.03 });
  },
  powerend() {
    notes('triangle', 587, [0, -5, -12], 0.075, 0.14, 0.26, { rv: 0.25 });
    noise('bandpass', 1800, 320, 0.26, 0.2, { q: 1.3 });
  },
  clank() {
    take(
      'clank',
      0.5,
      (p) => {
        p.struck('steel', 620, 1, { d: 0.4 });
        p.struck('tin', 380, 0.7);
      },
      0.25,
      { wild: 0.08, rv: 0.3 },
    );
  },
  crack() {
    noise('highpass', 4200, 1800, 0.3, 0.5);
    for (let i = 0; i < 6; i++) {
      tone('triangle', rr(1500, 3200), rr(1100, 1500), 0.09, 0.16, { dl: rr(0, 0.24), rv: 0.4 });
    }
    tone('sine', 300, 60, 0.25, 0.7);
  },
  // rides
  honk() {
    [330, 415].forEach((f) => {
      tone('sawtooth', f, f, 0.16, 0.18, { lp: 1900 });
      tone('sawtooth', f, f * 0.97, 0.28, 0.18, { lp: 1900, dl: 0.2, rv: 0.3 });
    });
  },
  reload() {
    take(
      'reload',
      0.5,
      (p) => {
        p.part('magout', 0.8);
        p.part('mag', 1.1, { dl: 0.2 });
      },
      0.15,
    );
  },
  // the new clip is in
  loaded() {
    take(
      'loaded',
      0.3,
      (p) => {
        p.part('slide', 1);
        p.drop(95, 0.4, 0.07, { dl: 0.07, from: 2 });
      },
      0.45,
    );
  },
  empty() {
    take(
      'empty',
      0.1,
      (p) => {
        p.part('click', 1);
        p.struck('plastic', 420, 0.6);
      },
      0.13,
    );
  },
  swap() {
    take(
      'swap',
      0.25,
      (p) => {
        p.air(1400, 0.11, 0.5, { at: 0.4 });
        p.part('clack', 0.7, { dl: 0.07, size: 0.8 });
      },
      0.05,
    );
  },
};
S.splat = S.pop;

// the prestige entrances and pets
Object.assign(S, {
  // the lights go out: everything drops away, a thin hum of the laser
  ex_dark() {
    tone('sine', 220, 30, 0.5, 0.7);
    noise('lowpass', 900, 60, 0.45, 0.5, { a: 0.02 });
    tone('sine', 2400, 2400, 0.5, 0.05, { a: 0.1 });
    dip(0.4, 0.8);
  },
  // a soft thud and brass on the floor
  ex_casings() {
    tone('sine', 90, 40, 0.22, 0.8);
    [0, 0.09, 0.15, 0.24, 0.31, 0.45, 0.52].forEach((dl, i) => {
      tone('sine', 3100 + ((i * 731) % 1400), 2900 + ((i * 377) % 900), 0.09, 0.11, { dl, rv: 0.35 });
      noise('bandpass', 5200, 4200, 0.03, 0.12, { dl, q: 6 });
    });
  },
  // a rising shimmer over a clock that runs too fast, and back
  ex_rift() {
    tone('triangle', 180, 900, 0.75, 0.2, { a: 0.2, vib: [11, 30], rv: 0.5 });
    tone('sawtooth', 900, 220, 0.25, 0.09, { dl: 0.8, lp: 1800, rv: 0.3 });
    for (let i = 0; i < 13; i++) {
      tone('square', i & 1 ? 1500 : 1900, 700, 0.025, 0.14, { dl: 0.06 + i * 0.085, lp: 3600 });
    }
  },
  ex_lock() {
    tone('sine', 130, 50, 0.25, 1);
    noise('bandpass', 2600, 900, 0.06, 0.6, { q: 2 });
    bell(587, [1, 2, 2.74], 1.1, 0.25);
    bell(880, [1, 2], 0.9, 0.15, { dl: 0.04 });
  },
  // a choir opens the sky
  ex_sky() {
    for (const [f, v] of [
      [220, 0.14],
      [277, 0.1],
      [330, 0.11],
      [440, 0.09],
      [554, 0.06],
    ]) {
      tone('sawtooth', f, f * 1.03, 1.1, v, { a: 0.35, lp: 1500, vib: [5.5, 4], rv: 0.6 });
    }
    noise('bandpass', 300, 2600, 0.6, 0.3, { a: 0.45, q: 1.2 });
  },
  // the hand lands: a blow, the bell of heaven and thunder rolling off
  ex_smite() {
    tone('sine', 120, 28, 0.9, 1.2);
    noise('lowpass', 3000, 90, 1.1, 1, { rv: 0.6 });
    noise('highpass', 3000, 1500, 0.12, 0.8);
    noise('bandpass', 420, 110, 0.9, 0.7, { dl: 0.22, q: 0.7, rv: 0.7 });
    bell(196, [1, 1.19, 2, 2.74], 1.6, 0.3);
    bell(392, [1, 1.5, 2], 1.3, 0.18, { dl: 0.03 });
    dip(0.35, 0.9);
  },
  // the crawling hand: fingers on a table, a wet slap, a tut tut and a squeak of approval
  ex_drum() {
    for (let i = 0; i < 4; i++) {
      tone('sine', 520 - i * 40, 160, 0.035, 0.5, { dl: i * 0.09 });
      noise('bandpass', 2600, 1400, 0.02, 0.25, { dl: i * 0.09, q: 3 });
    }
  },
  ex_slap() {
    noise('bandpass', 2400, 500, 0.09, 0.8, { q: 1 });
    tone('sine', 190, 60, 0.1, 0.7);
    noise('lowpass', 900, 200, 0.14, 0.4, { dl: 0.03 });
  },
  ex_tut() {
    for (let i = 0; i < 3; i++) {
      noise('bandpass', 3400, 2200, 0.025, 0.6, { dl: i * 0.2, q: 7 });
    }
  },
  ex_thumb() {
    tone('square', 330, 660, 0.1, 0.12, { lp: 2400 });
    tone('square', 440, 990, 0.16, 0.12, { dl: 0.11, lp: 2800 });
    noise('lowpass', 700, 200, 0.1, 0.35);
  },
  // the doll: three notes of a music box that has dropped one, its neck, its knife
  ex_doll() {
    [1319, 1568, 1245, 988].forEach((f, i) => bell(f * (i == 2 ? 0.97 : 1), [1, 2.74], 0.7, 0.14, { dl: i * 0.17 }));
  },
  ex_creak() {
    tone('sawtooth', 70, 120, 1.9, 0.07, { lp: 900, vib: [23, 14], a: 0.3 });
    for (let i = 0; i < 14; i++) {
      noise('bandpass', 1900, 1500, 0.012, 0.22, { dl: 0.15 + i * 0.14, q: 9 });
    }
  },
  ex_knife() {
    noise('highpass', 3000, 7500, 0.12, 0.35, { a: 0.03 });
    tone('sine', 2900, 2500, 0.14, 0.1, { rv: 0.3 });
  },
  // the trails
  ex_guts() {
    tone('sine', 240, 80, 0.14, 0.45, { vib: [31, 60] });
    noise('lowpass', 1200, 250, 0.12, 0.4, { a: 0.02 });
    tone('sine', 420, 900, 0.06, 0.2, { dl: 0.14 });
  },
  ex_shadow() {
    noise('bandpass', 500, 180, 0.9, 0.3, { a: 0.4, q: 2 });
    tone('sine', 150, 92, 1, 0.16, { a: 0.35, vib: [6, 9], rv: 0.6 });
    tone('sine', 227, 140, 0.9, 0.07, { a: 0.45, rv: 0.7 });
  },
  // grave rise
  ex_grave() {
    noise('lowpass', 500, 120, 0.55, 0.9, { a: 0.05 });
    for (let i = 0; i < 7; i++) {
      noise('bandpass', 1500 - i * 110, 500, 0.05, 0.35, { dl: i * 0.06, q: 2 });
    }
    tone('sine', 60, 130, 0.45, 0.5, { dl: 0.12 });
  },
  ex_burst() {
    tone('sine', 130, 35, 0.35, 1);
    noise('lowpass', 2600, 150, 0.4, 0.9, { rv: 0.35 });
    tone('sawtooth', 110, 75, 0.6, 0.12, { dl: 0.4, lp: 700, vib: [9, 12] });
  },
  ex_kick() {
    tone('sine', 170, 55, 0.14, 0.9);
    noise('bandpass', 900, 300, 0.12, 0.7, { q: 1.2 });
    bell(233, [1, 1.41], 0.5, 0.14, { dl: 0.03 });
  },
  // dead channel
  ex_static() {
    noise('highpass', 1800, 2600, 1.5, 0.22, { dl: 0.4, a: 0.06 });
    tone('sine', 7600, 7600, 1.4, 0.025, { dl: 0.4 });
    tone('square', 60, 58, 1.4, 0.07, { dl: 0.42, lp: 500 });
    tone('sine', 110, 40, 0.25, 0.8, { dl: 0.29 });
  },
  ex_crawl() {
    for (let i = 0; i < 6; i++) {
      noise('bandpass', 2200, 900, 0.035, 0.5, { dl: i * 0.12, q: 8 });
      tone('triangle', 240 - i * 18, 90, 0.06, 0.3, { dl: i * 0.12 + 0.02 });
    }
  },
  ex_snap() {
    tone('sine', 140, 1500, 0.16, 0.4);
    noise('highpass', 2500, 5000, 0.08, 0.4, { dl: 0.12 });
  },
  ex_smash() {
    noise('highpass', 5200, 2200, 0.45, 0.8, { rv: 0.4 });
    tone('sine', 110, 35, 0.35, 1);
    for (let i = 0; i < 9; i++) {
      tone('triangle', 2100 + ((i * 911) % 2300), 1500, 0.07, 0.14, { dl: 0.03 + i * 0.045, rv: 0.4 });
    }
    tone('sine', 900, 50, 0.3, 0.25);
  },
  ex_hiss() {
    noise('highpass', 4200, 6500, 0.45, 0.4, { a: 0.08 });
    noise('bandpass', 2600, 2000, 0.4, 0.2, { a: 0.05, q: 3 });
  },
  ex_bite() {
    noise('highpass', 5200, 3000, 0.09, 0.45);
    tone('sine', 900, 200, 0.08, 0.4);
    noise('bandpass', 1800, 700, 0.05, 0.4, { dl: 0.05, q: 2 });
  },
  ex_ink() {
    tone('sine', 420, 90, 0.2, 0.55, { vib: [26, 90] });
    noise('lowpass', 1600, 200, 0.22, 0.5, { a: 0.01 });
    tone('sine', 300, 900, 0.08, 0.25, { dl: 0.14 });
  },
  ex_flare() {
    noise('bandpass', 500, 2600, 0.22, 0.55, { a: 0.04, q: 1 });
    tone('sawtooth', 110, 60, 0.35, 0.25, { lp: 700 });
    tone('triangle', 1318, 880, 0.25, 0.12, { rv: 0.4 });
  },
});

// a little tune for each emote and dance: [wave, base note, steps, seconds apart]
/** dance id: wave, base note, semitone steps, seconds between two */
const JINGLES: Record<string, [OscillatorType, number, number[], number]> = {
  wave: ['triangle', 523, [0, 4, 7], 0.11],
  flex: ['sawtooth', 196, [0, 0, 7, 12], 0.13],
  laugh: ['square', 523, [7, 4, 7, 4, 0], 0.09],
  point: ['square', 440, [0, 12], 0.08],
  clap: ['triangle', 660, [0, 0, 0, 0], 0.16],
  flip: ['triangle', 392, [0, 7, 12, 19], 0.07],
  groove: ['square', 262, [0, 3, 5, 7, 5, 10], 0.16],
  twist: ['triangle', 330, [0, 4, 2, 5, 4, 7, 12], 0.13],
  floss: ['square', 392, [0, 7, 0, 7, 2, 9, 12], 0.12],
  disco: ['sawtooth', 330, [0, 12, 0, 12, 7, 19], 0.13],
  robot: ['square', 165, [0, 0, 12, 0, 7, 12], 0.14],
  chicken: ['square', 587, [0, 0, 3, 0, -5, 0, 7], 0.1],
  kicks: ['sawtooth', 294, [0, 5, 0, 7, 0, 8, 12], 0.12],
  lasso: ['triangle', 392, [0, 4, 7, 9, 7, 4, 12], 0.13],
  guitar: ['sawtooth', 165, [0, 0, 3, 5, 3, 0, 10, 12], 0.11],
  windmill: ['triangle', 262, [0, 7, 12, 16, 12, 7, 19], 0.11],
  sprinkler: ['square', 494, [0, 0, 0, 0, 2, 4, 7], 0.09],
  dab: ['sawtooth', 330, [0, 7, 12], 0.07],
};
for (const [k, [wave, f, steps, gap]] of Object.entries(JINGLES)) {
  S['jingle_' + k] = () => {
    notes(wave, f, steps, gap, gap * 1.4, wave == 'triangle' ? 0.22 : 0.1, { lp: 2600, rv: 0.2 });
    steps.forEach((_, i) => {
      if (!(i & 1)) {
        tone('sine', 150, 55, 0.09, 0.35, { dl: i * gap });
      }
    });
  };
}

const UI = {
  level() {
    S.pop();
  },
  hover() {
    tone('sine', rr(980, 1040), 1300, 0.028, 0.1);
    noise('bandpass', 2400, 1800, 0.014, 0.09, { q: 3 });
  },
  press() {
    tone('sine', 260, 760, 0.075, 0.5);
    tone('triangle', 520, 1180, 0.06, 0.2, { dl: 0.018 });
    tone('sine', 140, 62, 0.1, 0.5);
    noise('bandpass', 1900, 900, 0.03, 0.35, { q: 1.5 });
  },
  back() {
    tone('sine', 620, 250, 0.1, 0.42);
    tone('triangle', 410, 190, 0.09, 0.18, { dl: 0.04 });
    noise('bandpass', 1300, 600, 0.03, 0.25, { q: 2 });
  },
  open() {
    noise('bandpass', 500, 2400, 0.16, 0.22, { a: 0.06, q: 1.3 });
    notes('triangle', 440, [0, 7], 0.06, 0.13, 0.26, { rv: 0.25 });
    tone('sine', 150, 240, 0.12, 0.35);
  },
  equip() {
    noise('bandpass', 2100, 1300, 0.035, 0.35, { q: 2.5 });
    tone('sine', 210, 90, 0.09, 0.5);
    notes('triangle', 784, [0, 4, 7, 12, 16], 0.042, 0.17, 0.18, { rv: 0.4 });
    notes('sine', 1568, [0, 7, 12], 0.07, 0.2, 0.07, { dl: 0.08, rv: 0.5 });
  },
  error() {
    tone('square', 196, 185, 0.1, 0.2, { lp: 800 });
    tone('square', 147, 139, 0.17, 0.22, { lp: 800, dl: 0.12 });
    tone('sine', 110, 80, 0.2, 0.4, { dl: 0.12 });
  },
  start() {
    notes('triangle', 392, [0, 4, 7, 12, 16, 19], 0.065, 0.2, 0.24, { rv: 0.4 });
    notes('square', 196, [0, 4, 7, 12, 16, 19], 0.065, 0.09, 0.07, { lp: 1800 });
    noise('bandpass', 300, 3000, 0.45, 0.28, { a: 0.35, q: 1.2 });
    tone('sine', 150, 40, 0.5, 1, { dl: 0.42 });
    noise('lowpass', 2200, 200, 0.35, 0.5, { dl: 0.42, rv: 0.5 });
  },
};

// shortest gap between two of the same sound, most at once. Player's own sounds are counted apart from everyone else's
const LIM = {
  jet: [0.11, 3],
  slide: [0.12, 2],
  chute: [0.12, 2],
  boing: [0.07, 4],
  splash: [0.06, 4],
  dive: [0.3, 2],
  hit: [0.035, 4],
  tap: [0.05, 4],
  coin: [0.03, 6],
  boom: [0.07, 5],
  bigboom: [0.5, 1],
  stone: [0.1, 3],
  slam: [0.1, 3],
  crumble: [0.12, 3],
  punch: [0.06, 3],
  pop: [0.06, 5],
  rebuild: [0.06, 3],
  yell: [0.08, 3],
  low: [0.8, 1],
  siren: [0.9, 1],
  win: [1.5, 1],
  lose: [1.5, 1],
  chaos: [1, 1],
  step: [0.09, 2],
  head: [0.06, 3],
  swell: [0.05, 3],
  hurt: [0.12, 2],
  ko: [0.08, 2],
  honk: [0.3, 2],
};
const PRIO = {
  bigboom: 5,
  ko: 4,
  win: 5,
  lose: 5,
  chaos: 4,
  boom: 2.2,
  stone: 2,
  slam: 3,
  crumble: 1.5,
  punch: 2,
  pop: 2,
  hit: 2,
  head: 3,
  hurt: 5,
  low: 5,
  countdown: 3,
  siren: 2,
  crown: 2,
  levelup: 2,
  prestige: 5,
  coin: 1.4,
  tap: 0.3,
  step: 0.4,
  rebuild: 0.4,
  jet: 0.6,
  slide: 0.6,
};
const LOUD = {
  boom: 1.25,
  bigboom: 1.5,
  jet: 0.7,
  step: 0.6,
  rebuild: 0.8,
  tap: 1.2,
  coin: 1.5,
  hit: 1.9,
  swap: 2,
  empty: 1.5,
  low: 0.7,
  whistle: 0.6,
  hurt: 1.8,
  yell: 1.4,
  error: 0.6,
  hover: 1.6,
};
// distance where it is half as loud
const REACH = {
  boom: 26,
  stone: 26,
  slam: 30,
  crumble: 24,
  zap: 22,
  bigboom: 160,
  chaos: 60,
  siren: 60,
  honk: 20,
  step: 7,
  tap: 8,
  jet: 9,
};
// warnings and big arrivals: [reach, prio], they must carry across the map
const FAR = {
  airstrike_roar: [90, 4],
  meteor_fall: [70, 4],
  meteor_giant: [110, 5],
  tornado_roar: [60, 3],
  tornado_burst: [40, 2],
  orbital_sat: [90, 4],
  orbital_beam: [70, 4],
  orbital_charge: [90, 4],
  ghosttrain_horn: [100, 4],
  ghosttrain_chug: [40, 2],
  mechdrop_fall: [80, 4],
  mechdrop_land: [60, 4],
  mechdrop_roar: [50, 3],
  mechdrop_step: [30, 2],
  mechdrop_punch: [30, 2],
  mechdrop_dash: [34, 2],
  mechdrop_swarm: [40, 3],
  giant_grow: [70, 4],
  giant_slam: [60, 4],
  giant_step: [34, 2],
  giant_heave: [34, 2],
  giant_shrink: [34, 2],
  piano_chord: [40, 3],
  blackhole_open: [60, 3],
  hammer_slam: [34, 2],
};
// ---------- what a weapon skin adds on top of the gun's own sound: sound(SYNTH, q, n) in js/skins.
// q: a quick gun, so keep it short and light. n counts the times it is heard from 0, for a tune, a pause starts it again.
// loud: how much of it, [slow guns, quick guns]. hit(SYNTH) is a very short one on top of my own hits
let lastW;
const pick5 = [0, 4, 7, 11, 14],
  PAINTED = { take, struck, pluck, say, air, drop, blast, spring, drops, part },
  SYNTH = { tone, noise, notes, semi, pick5, rr, bell, ticks, ...PAINTED };
// quick guns get the short extra, the quickest only on every second shot, or it would only be a buzz
const QUICK = { minigun: 2, flame: 2 };
// All weapons: sound is the shot, sounds are others, played as pistol_name. They get the building blocks.
// limits: lim, prio, loud, reach, each as in the tables above
const TOOLS = {
  tone,
  noise,
  notes,
  dip,
  throat,
  semi,
  rr,
  pick,
  crack,
  thump,
  bell,
  ticks,
  tail,
  whirr,
  streak,
  beat,
  ...PAINTED,
};
const ARMS = { ...OLD, ...MORE },
  SHOTS = { ...ARMS, ...RIDES, ...ENDS, ...HORROR, ...ZOMBIE, ...PROPS, ...TRAINS }; // SHOTS: everything that goes through the channels for guns
for (const k in SHOTS) {
  const D = SHOTS[k],
    L = D.limits || {};
  S[k] = () => D.sound(TOOLS);
  for (const n in D.sounds) {
    S[k + '_' + n] = () => D.sounds[n](TOOLS);
  }
  REACH[k + '_boom'] = 26;
  LIM[k] = L.lim || [D.cd ? Math.min(0.05, D.cd * 0.7) : 0.05, 4];
  for (const [n, t] of [
    ['prio', PRIO],
    ['loud', LOUD],
    ['reach', REACH],
  ]) {
    if (L[n]) {
      t[k] = L[n];
    }
  }
  REACH[k] ||= 16;
  PRIO[k] ||= 1 / (LOUD[k] || 1); // a quiet recipe is not a less important gun
  if (ARMS[k] && D.cd < 0.24) {
    QUICK[k] = D.cd > 0.1 ? 1 : 2;
  }
}
for (const k in FAR) {
  [REACH[k], PRIO[k]] = FAR[k];
}
// reloading, hitting and blowing up in this weapon's own way, where it has one
const ofGun = (name, w) => {
  const more = S[w + '_' + name],
    base = name == 'hit' || name == 'head' || name == 'ko' ? () => S[name](feelOf(w)) : S[name];
  if (!more) {
    return base;
  }
  if (name == 'reload') {
    return more;
  }
  return () => {
    base();
    more();
  };
};
const dressed = (base, name, skin) => {
  const D = ALL[skin],
    more = D?.sound,
    q = QUICK[name];
  if (name == 'hit' && D?.hit) {
    return () => {
      base();
      mul = 0.45;
      try {
        D.hit(SYNTH);
      } finally {
        mul = 1;
      }
    };
  }
  if (!more || !WEAPONS[name] || WEAPONS[name].power) {
    return base;
  }
  return () => {
    try {
      mul = q ? 0.32 : 0.53;
      base();
      const n = streak(2, cur.key + '$');
      mul = (0.4 * D.loud[q ? 1 : 0]) / (LOUD[name] || 1); // as loud on every gun
      if (!q) {
        mul *= Math.min(1, (2 * (SHOTS[name].cd || 0.5)) ** 0.5);
      } // and when the long ones overlap
      if (!q || n % q == 0) {
        more(SYNTH, !!q, n / (q || 1));
      }
    } finally {
      mul = 1;
    }
  };
};

const lastAt = new Map();

function allowed(key, name, count) {
  const [gap, most] = LIM[name] || [0.05, 3],
    t = X.ctx.currentTime;
  if (t - (lastAt.get(key) ?? -9) < gap) {
    return false;
  }
  let n = 0;
  if (count) {
    for (const v of X.voices) {
      if (v.key === key) {
        n++;
      }
    }
  }
  if (n >= most) {
    const old = X.voices.find((v) => v.key === key);
    release(old, true);
  }
  lastAt.set(key, t);
  return true;
}
function perform(recipe, key, name, vol, pan, cutoff, pitch, bus, own = true) {
  sweep();
  if (!allowed(key, name, true) || !makeRoom(vol * (PRIO[name] || 1))) {
    return;
  }
  cur = voice(name, vol, pan, cutoff, pitch, bus);
  cur.key = key;
  cur.near = vol;
  cur.own = own;
  X.voices.push(cur);
  try {
    recipe();
  } finally {
    if (!cur.src.length) {
      release(cur);
    }
    cur = null;
  }
}
const ready = () => X && X.ctx.state === 'running' && !document.hidden;

// ---------- a menu over the game
// somebody else is in the room: then the game goes on while I am in a menu, and stays to be heard
function company() {
  if (!G.online) {
    return false;
  }
  for (const p of G.players.values()) {
    if (p.id !== G.me && !p.bot && !p.dummy) {
      return true;
    }
  }
  return false;
}
function quiet() {
  const over = G.mode != 'menu' && G.phase != 'results' && MENUS.has(G.screen);
  let to;
  if (!over) {
    to = 1;
  } else if (company()) {
    to = 0.2;
  } else {
    to = 0;
  }

  if (to == X.level) {
    return;
  }
  // what was sounding when all fell silent does not come back
  if (X.level == 0) {
    for (let i = X.voices.length; i--;) {
      if (X.voices[i].bus != X.ui) {
        release(X.voices[i]);
      }
    }
  }
  X.level = to;
  const g = X.world.gain,
    t = X.ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(to, t + 0.25);
}

// ---------- music: 138 bpm, 32 bar loop, layers follow the heat
const ROOT = [0, 0, 3, 0, 5, 5, 3, 7],
  ROOT2 = [-4, -4, 3, 3, -2, -2, 0, 7];
const BASSES = [
  [0, 3, 6, 8, 11, 14],
  [0, 3, 6, 10, 12, 14],
  [0, 2, 6, 8, 10, 14],
];
const LEADS = [
  [0, 3, 6, 10, 12],
  [0, 4, 6, 8, 14],
  [2, 3, 6, 11, 14],
  [0, 6, 8, 11, 12],
];
let step = 0,
  next = 0,
  spb = 60 / 138,
  tune = 1,
  heat = 0.2;
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + tune * 31.7) * 43758.5453;
  return x - Math.floor(x);
};

function bar(s, t) {
  const o = { at: t, to: X.music },
    b = s % 16,
    m = (s >> 4) % 32,
    part = m >> 3,
    menu = G.mode == 'menu';
  const root = 41.2 * semi((part == 2 ? ROOT2 : ROOT)[m % 8]);
  if (G.mode == 'horror' && G.phase == 'play') {
    return horrorBar(s, o, tone, noise, fear());
  }
  const play = (type, f, d, v, x?) => tone(type, f, f, d, v, x ? { ...o, ...x } : o);
  if (menu) {
    // hype before the fight: a stomping beat, a bouncing bass and a hook. In a lobby it never lets go
    const room = !!G.net?.room,
      rest = part == 2 && m % 8 < 4 && !room,
      rise = part == 2 && m % 8 >= 6,
      last = m % 8 == 7;
    const r = 41.2 * semi([0, 0, 3, 5, 0, 0, 7, 5][m % 8]),
      four = b % 4 == 0;
    if ((!rest && four) || (last && b == 14)) {
      tone('sine', 165, 44, 0.2, 0.95, o);
    }
    if (!rest && b % 8 == 4) {
      noise('bandpass', 1800, 900, 0.13, 0.5, { ...o, q: 0.7 });
      noise('highpass', 3500, 2500, 0.07, 0.2, o);
    }
    if (rise && (m % 8 == 6 ? b % 2 == 0 : true)) {
      noise('bandpass', 1200 + ((m % 2) * 16 + b) * 90, 1000, 0.06, 0.16 + b * 0.014, { ...o, q: 0.8 });
    }
    noise('highpass', b % 4 == 2 ? 6200 : 7200, 6000, b % 4 == 2 ? 0.07 : 0.025, b % 4 == 2 ? 0.2 : 0.1, o);
    if (!rest && !four) {
      play('sawtooth', r * (b % 4 == 3 ? 4 : 2), 0.1, 0.36, { lp: rise ? 500 + b * 60 : 620 });
    }
    if (rest && b == 0) {
      play('sawtooth', r * 2, 1.2, 0.3, { lp: 300, a: 0.02 });
    }
    if ([0, 3, 6, 10, 12].includes(b)) {
      for (const n of [12, 15, 19]) {
        play(rest ? 'triangle' : 'sawtooth', r * 4 * semi(n - 12), 0.12, rest ? 0.1 : 0.075, { lp: 2400 });
      }
    }
    // the hook: the same four bars with a new end each time, so it sticks
    const hook = [
      [0, 0],
      [3, 0],
      [6, 3],
      [8, 5],
      [10, 3],
      [12, 0],
      [14, 7],
    ];
    let up;
    if (m % 4 == 3) {
      up = 5;
    } else if (m % 4 == 1) {
      up = 3;
    } else {
      up = 0;
    }
    const hit = hook.find((x) => x[0] == b);

    if (hit && (part != 0 || room || m >= 4)) {
      const f = 329.6 * semi(hit[1] + (b > 9 ? up : 0) + (part == 3 && m % 8 > 3 ? 12 : 0));
      play('square', f, 0.11, 0.13, { lp: 2600 });
      if (part == 3 || room) {
        play('triangle', f * 2, 0.09, 0.09);
      }
    }
    if (m % 8 == 0 && b == 0 && !rest) {
      noise('highpass', 5000, 3000, 0.9, 0.2, o);
    }
    return;
  }
  if (audio.disco > 0) {
    if (b % 4 == 0) {
      tone('sine', 160, 45, 0.2, 1, o);
    }
    if (b % 8 == 4) {
      noise('bandpass', 1800, 900, 0.12, 0.55, { ...o, q: 0.7 });
    }
    noise('highpass', 7000, 6000, b % 4 == 2 ? 0.1 : 0.025, b % 4 == 2 ? 0.22 : 0.1, o);
    play('sawtooth', root * (b % 4 < 2 ? 2 : 4), 0.09, 0.34, { lp: 900 });
    if (b == 2 || b == 6 || b == 11 || b == 14) {
      for (const n of [12, 15, 19]) {
        play('square', root * 4 * semi(n), 0.08, 0.07, { lp: 3000 });
      }
    }
    return;
  }
  const h = heat,
    fill = m % 8 == 7 && b >= 12,
    drop = part == 3 && m % 8 < 2 && h < 0.6;
  if (!drop && (b % 4 == 0 || (h > 0.7 && b == 14 && m % 2))) {
    tone('sine', 150, 42, 0.2, 1, o);
  }
  if (b % 8 == 4 || fill) {
    noise('bandpass', fill ? 1500 + b * 90 : 1900, 900, 0.12, fill ? 0.4 : 0.55, { ...o, q: 0.7 });
  }
  if (h > 0.25 ? b % 2 == 0 : b % 4 == 2) {
    noise('highpass', 6800, 6000, 0.03, 0.17, o);
  }
  if (h > 0.5 && b % 4 == 3) {
    noise('highpass', 6000, 5000, 0.02, 0.14, o);
  }
  if (BASSES[part % 3].includes(b)) {
    play('sawtooth', root * 2 * (b == 14 && m % 2 ? 2 : 1), 0.13, 0.38, { lp: 360 + h * 700 });
  }
  if (part == 1 && (b == 2 || b == 10)) {
    for (const n of [12, 15, 19]) {
      play('square', root * 4 * semi(n), 0.09, 0.05, { lp: 1800 });
    }
  }
  if (h > 0.3 && LEADS[(part + (m >> 2)) % 4].includes(b)) {
    const f = 329.6 * semi(PEN[(rnd((m % 4) * 16 + b + part * 99) * 5) | 0]);
    play('square', f, 0.1, 0.12, { lp: 2200 });
  }
  if (h > 0.62 && b % 2 && m % 4 != 3) {
    play('square', 659 * semi(PEN[(s * 3 + part) % 5]), 0.06, 0.06, { lp: 2800 });
  }
  if (h > 0.8 && b % 4 == 2) {
    play('triangle', root * 8, 0.1, 0.12);
  }
}
function music() {
  const c = X.ctx,
    t = c.currentTime;
  const left = G.endsAt - G.time,
    rush = G.mode == 'match' && G.phase == 'play' && left < 30;
  let bpm;
  if (G.mode == 'menu') {
    bpm = 132;
  } else if (G.mode == 'horror' && G.phase == 'play') {
    bpm = 72;
  } else if (rush) {
    bpm = 156;
  } else {
    bpm = 138;
  }
  const S16 = 60 / bpm / 4;

  spb = 60 / bpm;
  if (rush) {
    heat = Math.max(heat, 0.75);
  }
  if (next < t - 0.1) {
    next = t + 0.04;
  } // came back from a pause
  const quiet = !(G.save.data.set.music > 0.01) || !(G.save.data.set.vol > 0.01);
  const ahead = clamp((G.raw || 0.016) * 2.5, 0.12, 0.3);
  while (next < t + ahead) {
    if (!quiet) {
      bar(step, next);
    }
    next += S16;
    step++;
    if (step % 512 == 0) {
      tune++;
    } // new melody every 32 bars
  }
}

// ---------- loops
// The weather and the places are recordings (who made them: LICENSES.md). Seconds that come round without a seam, and one
// more after them, as a browser may cut the ends of an mp3
const TAPES = { rain: 24, wind: 12, sand: 10, night: 24, sea: 40, lava: 24 },
  TAPE_AT = 0.5;
const asked = new Set();
async function load(k) {
  try {
    const r = await fetch(new URL(`js/audio/tapes/${k}.mp3`, document.baseURI));
    if (r.ok) {
      X.beds.set(k, await X.ctx.decodeAudioData(await r.arrayBuffer()));
    }
  } catch {
    /* no network: weather without a sound */
  }
}
// the loop of that name, once it is there
function loopOf(k) {
  if (TAPES[k] && !asked.has(k)) {
    asked.add(k);
    load(k);
  }
  return X.beds.get(k);
}

// ---------- public
function place(p, name) {
  const cam = G.cam,
    e = cam.matrixWorld.elements;
  const x = p.x - e[12],
    y = p.y - e[13],
    z = p.z - e[14],
    d = Math.hypot(x, y, z),
    half = REACH[name] || 13;
  const side = d > 0.01 ? (x * e[0] + y * e[1] + z * e[2]) / d : 0;
  const behind = d > 0.01 && (x * e[8] + y * e[9] + z * e[10]) / d > 0.3 ? 0.8 : 1;
  return {
    gain: 1 / (1 + (d / half) ** 2),
    pan: clamp(side * 0.75 * Math.min(1, d / 4), -0.75, 0.75),
    cutoff: Math.max(400, 17000 * Math.exp(-d / (half * (SHOTS[name] ? 1.5 : 2.2))) * behind),
  };
}
const audio: Record<string, any> = {
  intensity: 0.15,
  beat: 0,
  disco: 0,
  // o: {p: where, vol, pitch, skin: of the gun that fired, w: gun behind a hit or a reload, own: it came from me so no distance}
  play(name, o: SoundOpts = {}) {
    // the locker is there to be listened to, even over a game
    const shown = G.screen == 'locker' && !o.p;
    if (!S[name] || !ready() || (X.level == 0 && !shown)) {
      return;
    }
    if (G.phase == 'results' && name.startsWith('ride_')) {
      return;
    } // no engine drones on behind the results
    if (name == 'hit') {
      lastW = o.w;
    } else if (name == 'head') {
      o.w ||= lastW;
    } // comes right after the hit it belongs to
    const skin = name == 'hit' && o.own && o.w ? skinOf(G.players.get(G.me)?.look, o.w) : o.skin;
    const recipe = dressed(o.w ? ofGun(name, o.w) : S[name], name, skin),
      gun = !!SHOTS[name],
      hum = name.startsWith('ride_');
    let vol = clamp(o.vol ?? 1, 0, 1.5) * (LOUD[name] || 1),
      pan = clamp(o.pan || 0, -0.8, 0.8),
      cutoff = 20000;
    if (o.p && !o.own) {
      const w = place(o.p, name);
      vol *= w.gain * 0.85;
      pan = w.pan;
      cutoff = w.cutoff;
    }
    if (!(vol > 0.025)) {
      return;
    }
    const t = X.ctx.currentTime,
      turn = gun && !hum ? rr(0.975, 1.025) : 1; // no two shots alike
    if (gun && o.own && !hum) {
      const g = X.side.gain; // the others step back while I fire
      g.cancelScheduledValues(t);
      g.setTargetAtTime(SIDE * 0.6, t, 0.01);
      g.setTargetAtTime(SIDE, t + 0.12, 0.15);
    }
    let bus;
    if (shown) {
      bus = X.ui;
    } else if (!gun) {
      bus = X.sfx;
    } else if (o.own) {
      bus = X.own;
    } else if (cutoff < 9000) {
      bus = X.far;
    } else {
      bus = X.rest;
    }
    perform(
      recipe,
      o.own ? name + '*' : name,
      name,
      vol,
      pan,
      cutoff,
      clamp(o.pitch || 1, 0.25, 4) * turn * (G.squeaky?.(o) ? 1.55 : 1),
      bus,
      !!o.own || !gun,
    );
  },
  // the weather and the place (js/weather.js): one quiet loop that stays (audio/tapes).
  // k 'rain', 'sand', 'wind', 'night', 'sea', 'lava', '' ends it. v 0..1 how strong right now. dull: heard from under a roof
  bed(k = '', v = 1, dull = false) {
    if (!X) {
      return;
    }
    const c = X.ctx,
      t = c.currentTime;
    let b = X.bed;
    if (b && b.k != k) {
      const old = b;
      old.g.gain.setTargetAtTime(0, t, 0.2);
      old.s.onended = () => {
        for (const n of [old.s, old.f, old.g]) {
          n.disconnect();
        }
      };
      old.s.stop(t + 1.2);
      X.bed = b = null;
    }
    if (!k || !ready()) {
      return;
    }
    if (!b) {
      const buffer = loopOf(k);
      if (!buffer) {
        return;
      }
      const s = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain();
      s.buffer = buffer;
      s.loop = true;
      f.type = 'lowpass';
      f.frequency.value = 11000;
      f.Q.value = 0.3;
      g.gain.value = 0;
      s.connect(f);
      f.connect(g);
      g.connect(X.sfx);
      s.loopStart = TAPE_AT;
      s.loopEnd = TAPE_AT + TAPES[k];
      s.start(t, TAPE_AT + rr(0, TAPES[k]));
      X.bed = b = { k, s, f, g, at: -1, dull: false };
    }
    if (Math.abs(b.at - v) < 0.03 && b.dull == dull) {
      return;
    }
    b.at = v;
    b.dull = dull;
    b.f.frequency.setTargetAtTime(dull ? 900 : 11000, t, 0.3);
    b.g.gain.setTargetAtTime(0.5 * v, t, 0.3);
  },
  ui(name) {
    const recipe = UI[name];
    if (!recipe) {
      return;
    }
    // the very first press is also what wakes the sound up
    if (X && unlocked && X.ctx.state === 'suspended' && name != 'hover' && !document.hidden) {
      const t = performance.now();
      X.ctx.resume().then(
        () => {
          if (performance.now() - t < 400 && ready()) {
            audio.ui(name);
          }
        },
        () => {},
      );
      return;
    }
    if (!ready()) {
      return;
    }
    perform(recipe, 'ui ' + name, 'ui', LOUD[name] || 1, 0, 20000, 1, X.ui);
  },
  unlock() {
    unlocked = true;
    if (!X) {
      const AC =
        window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) {
        return;
      }
      try {
        X = build(new AC({ latencyHint: 'interactive' }));
      } catch {
        X = null;
        return;
      }
      audio.setVol();
    }
    if (X.ctx.state !== 'running' && !document.hidden) {
      X.ctx.resume().catch(() => {});
    }
  },
  setVol(vol = G.save.data.set.vol, m = G.save.data.set.music) {
    if (!X) {
      return;
    }
    const t = X.ctx.currentTime;
    const v = clamp(+vol || 0, 0, 1),
      k = clamp(+m || 0, 0, 1);
    X.master.gain.setTargetAtTime(v ** 1.6 * 1.3, t, 0.04);
    X.music.gain.setTargetAtTime(k ** 1.6 * 0.4, t, 0.04);
  },
  stats: () => ({ state: X?.ctx.state || 'none', voices: X?.voices.length || 0, sources: X?.sources || 0, heat }),
};
// what the browser tests use to check every recipe for clipping and silence
audio.test = {
  names: () => Object.keys(S),
  ui: () => Object.keys(UI),
  async render(seconds, script) {
    const live = X,
      ctx = new OfflineAudioContext(2, seconds * 44100, 44100);
    const e = build(ctx);
    lastAt.clear();
    const swap = (f) => {
      const old = X;
      X = e;
      try {
        f();
      } finally {
        X = old;
      }
    };
    swap(() => {
      e.master.gain.value = 1.3;
      e.music.gain.value = 0.18;
    });
    // the context stops once for each block of 128 samples, so what falls into the same block goes together
    const at = new Map();
    for (const [t, f] of script) {
      const n = Math.ceil((t * 44100) / 128);
      if (n <= 0) {
        swap(f);
      } else if (at.has(n)) {
        at.get(n).push(f);
      } else {
        at.set(n, [f]);
      }
    }
    for (const [n, l] of at) {
      ctx.suspend((n * 128) / 44100).then(() => {
        for (const f of l) {
          swap(f);
        }
        ctx.resume();
      });
    }
    const out = await ctx.startRendering();
    X = live;
    lastAt.clear();
    return { out, left: e.voices.length };
  },
  arms: () => Object.keys(ARMS),
  // far: 0 is my own gun, above that one of somebody else with that many metres in between
  sound(name, vol = 1, skin = 0, far = 0) {
    const gun = SHOTS[name],
      half = REACH[name] || 13,
      v = vol * (LOUD[name] || 1) * (far ? 0.85 / (1 + (far / half) ** 2) : 1),
      cut = far ? Math.max(400, 17000 * Math.exp(-far / (half * 1.5))) : 20000;
    let route;
    if (!S[name]) {
      route = X.ui;
    } else if (!gun) {
      route = X.sfx;
    } else if (!far) {
      route = X.own;
    } else if (cut < 9000) {
      route = X.far;
    } else {
      route = X.rest;
    }
    perform(
      S[name] ? dressed(S[name], name, skin) : UI[name],
      name + (far ? '' : '*'),
      name,
      v,
      0,
      cut,
      1,
      route,
      !far,
    );
  },
  cost: () => [X.sources, X.voices.length],
  bars(n, h, t0 = 0.01) {
    const old = heat;
    heat = h;
    for (let i = 0; i < n * 16; i++) {
      bar(i, t0 + (i * 60) / 138 / 4);
    }
    heat = old;
  },
};

export function init() {
  G.audio = audio;
  for (const e of ['pointerdown', 'keydown', 'touchend']) {
    addEventListener(e, () => audio.unlock(), { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!X) {
      return;
    }
    if (document.hidden) {
      X.ctx.suspend().catch(() => {});
    } else if (unlocked) {
      X.ctx.resume().catch(() => {});
    }
  });
  const warmer = (v) => {
    audio.intensity = Math.min(1, audio.intensity + v);
  };
  G.on('die', (d) => {
    let choice3;
    if (d.by === G.me) {
      choice3 = 0.2;
    } else if (d.id === G.me) {
      choice3 = 0;
    } else {
      choice3 = 0.04;
    }
    warmer(choice3);
    if (d.by === G.me && d.id !== G.me) {
      audio.play('ko', { own: 1, w: d.w });
    }
  });
  G.on('hurt', (d) => {
    if (d.by === G.me || d.id === G.me) {
      warmer(0.012);
    }
  });
  G.on('chaosgo', () => warmer(0.35));
  // zombies go by their own events
  G.on('zdie', (d) => {
    warmer(d.by === G.me ? 0.07 : 0.02);
    if (d.by === G.me) {
      audio.play('ko', { own: 1, w: d.w, vol: 0.6 });
    }
  });
  G.on('zhurt', (d) => {
    if (d.by === G.me) {
      warmer(0.006);
    }
  });
  G.on('zwave', () => warmer(0.35));
  G.on('emote', (d) => {
    const p = G.players.get(d.id),
      k = typeof d.k === 'number' ? G.monkes?.emotes?.[d.k] : d.k;
    if (p && JINGLES[k]) {
      audio.play('jingle_' + k, { p: p.p, own: d.id === G.me, vol: 0.8 });
    }
  });
}

export function update() {
  const raw = G.raw || 0;
  now += raw;
  audio.disco = Math.max(0, (audio.disco || 0) - raw);
  audio.intensity = clamp(audio.intensity - raw * (audio.intensity > 0.6 ? 0.035 : 0.018), 0.12, 1);
  // the last seconds of a match tick
  const left = G.mode == 'match' && G.phase == 'play' ? Math.ceil(G.endsAt - G.time) : 0;
  if (left != ticked) {
    ticked = left;
    if (left > 0 && left <= 10) {
      audio.play('countdown', { own: true, vol: 0.6 });
    }
  }
  // a horde never lets the music calm down
  if (G.mode == 'zombie' && G.phase == 'play') {
    let n = 0;
    for (const z of G.zombies?.list || []) {
      if (z.alive) {
        n++;
      }
    }
    if (n) {
      audio.intensity = Math.max(audio.intensity, Math.min(0.75, 0.2 + n * 0.025));
    }
  }
  heat += (audio.intensity - heat) * Math.min(1, raw * 1.5);
  if (ready()) {
    sweep();
    quiet();
    warm();
    music();
    audio.beat = (((step / 4 - (next - X.ctx.currentTime) / spb) % 1) + 1) % 1;
  } else {
    audio.beat = (performance.now() / 1000 / (60 / 138)) % 1;
  }
}

export function reset(_, mode) {
  audio.intensity = mode == 'menu' ? 0.12 : 0.2;
  step = 0;
  tune = 1 + Math.floor(Math.random() * 50);
  audio.disco = 0;
  hitN = popN = pickN = 0;
}
