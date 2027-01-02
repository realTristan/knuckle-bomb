// The front door of all sound: G.audio with play (one sound, placed in the world or flat), ui (menu clicks), bed (weather
// loop), unlock and setVol. main.ts runs init once, reset on every new game and update every frame.
// Parts in src/audio/: engine (context, buses, voice pool), blocks (tone, noise, painted sounds), paint (the painter),
// recipes (every sound by name), feel (hits), guns (skins and gun families), levels (loudness tables), music, loops.
// State: st in audio/state.ts. Every screen hears its own, nothing is sent.
// Careful: browsers start audio only after a key or click (unlock). play() of an unknown name is silently nothing.

import { G, skinOf, clamp, rr } from './core.ts';
import type { SoundOpts } from './types/world.ts';
import { LOUD, REACH, UI } from './audio/levels.ts';
import { ARMS, SHOTS, dressed, lastAt, ofGun, perform, ready } from './audio/guns.ts';
import { JINGLES, S } from './audio/recipes.ts';
import { SIDE, build, sweep } from './audio/engine.ts';
import { LOOP_GAIN, LOOP_TOP, TAPES, TAPE_AT, loopOf } from './audio/loops.ts';
import { bar, music, next, quiet, spb } from './audio/music.ts';
import { warm } from './audio/warm.ts';
import { st } from './audio/state.ts';

// ---------- public
// an explosion: its bus goes past the compressor (audio/engine)
const isBang = (name) => name == 'boom' || name == 'bigboom' || name.endsWith('_boom');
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
function bed(k, v, dull) {
  const c = st.X.ctx,
    t = c.currentTime;
  let b = st.X.bed;
  if (b && b.k != k) {
    const old = b;
    old.g.gain.setTargetAtTime(0, t, 0.2);
    old.s.onended = () => {
      for (const n of [old.s, old.f, old.g]) {
        n.disconnect();
      }
    };
    old.s.stop(t + 1.2);
    st.X.bed = b = null;
  }
  if (!k || !(ready() || c instanceof OfflineAudioContext)) {
    return;
  }
  if (!b) {
    const buffer = loopOf(k);
    if (!buffer) {
      return;
    }
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      from = k == 'rain' ? 0 : TAPE_AT; // painted ones have no spare ends
    s.buffer = buffer;
    s.loop = true;
    f.type = 'lowpass';
    f.Q.value = 0.3;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(st.X.sfx);
    s.loopStart = from;
    s.loopEnd = from + TAPES[k];
    s.start(t, from + rr(0, TAPES[k]));
    st.X.bed = b = { k, s, f, g, at: -1, dull: false };
  }
  if (Math.abs(b.at - v) < 0.03 && b.dull == dull) {
    return;
  }
  b.at = v;
  b.dull = dull;
  const roof = k == 'rain' ? 1400 : 900,
    top = LOOP_TOP[k] || 11000;
  b.f.frequency.setTargetAtTime(dull ? roof : top, t, 0.3);
  b.g.gain.setTargetAtTime(0.5 * v * (LOOP_GAIN[k] ?? 0.5), t, 0.3);
}
export const audio: Record<string, any> = {
  intensity: 0.15,
  beat: 0,
  disco: 0,
  // o: {p: where, vol, pitch, skin: of the gun that fired, w: gun behind a hit or a reload, own: it came from me so no distance}
  play(name, o: SoundOpts = {}) {
    // the locker is there to be listened to, even over a game
    const shown = G.screen == 'locker' && !o.p;
    if (!S[name] || !ready() || (st.X.level == 0 && !shown)) {
      return;
    }
    if (G.phase == 'results' && name.startsWith('ride_')) {
      return;
    } // no engine drones on behind the results
    if (name == 'hit') {
      st.lastW = o.w;
    } else if (name == 'head') {
      o.w ||= st.lastW;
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
    const t = st.X.ctx.currentTime,
      turn = gun && !hum ? rr(0.975, 1.025) : 1; // no two shots alike
    if (gun && o.own && !hum) {
      const g = st.X.side.gain; // the others step back while I fire
      g.cancelScheduledValues(t);
      g.setTargetAtTime(SIDE * 0.6, t, 0.01);
      g.setTargetAtTime(SIDE, t + 0.12, 0.15);
    }
    let bus;
    if (shown) {
      bus = st.X.ui;
    } else if (isBang(name)) {
      bus = st.X.bang;
    } else if (!gun) {
      bus = st.X.sfx;
    } else if (o.own) {
      bus = st.X.own;
    } else if (cutoff < 9000) {
      bus = st.X.far;
    } else {
      bus = st.X.rest;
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
  // the weather and the place (src/weather.ts): one quiet loop that stays (audio/loops).
  // k 'rain', 'sand', 'wind', 'night', 'sea', 'lava', '' ends it. v 0..1 how strong right now. dull: heard from under a roof
  bed(k = '', v = 1, dull = false) {
    if (st.X) {
      bed(k, v, dull);
    }
  },
  ui(name) {
    const recipe = UI[name];
    if (!recipe) {
      return;
    }
    // the very first press is also what wakes the sound up
    if (st.X && st.unlocked && st.X.ctx.state === 'suspended' && name != 'hover' && !document.hidden) {
      const t = performance.now();
      st.X.ctx.resume().then(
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
    perform(recipe, 'ui ' + name, 'ui', LOUD[name] || 1, 0, 20000, 1, st.X.ui);
  },
  unlock() {
    st.unlocked = true;
    if (!st.X) {
      const AC =
        window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) {
        return;
      }
      try {
        st.X = build(new AC({ latencyHint: 'interactive' }));
      } catch {
        st.X = null;
        return;
      }
      audio.setVol();
    }
    if (st.X.ctx.state !== 'running' && !document.hidden) {
      st.X.ctx.resume().catch(() => {});
    }
  },
  setVol(vol = G.save.data.set.vol, m = G.save.data.set.music) {
    if (!st.X) {
      return;
    }
    const t = st.X.ctx.currentTime;
    const v = clamp(+vol || 0, 0, 1),
      k = clamp(+m || 0, 0, 1);
    st.X.master.gain.setTargetAtTime(v ** 1.6 * 1.3, t, 0.04);
    st.X.music.gain.setTargetAtTime(k ** 1.6 * 0.4, t, 0.04);
  },
  stats: () => ({
    state: st.X?.ctx.state || 'none',
    voices: st.X?.voices.length || 0,
    sources: st.X?.sources || 0,
    heat: st.heat,
  }),
};
// what the browser tests use to check every recipe for clipping and silence
audio.test = {
  names: () => Object.keys(S),
  ui: () => Object.keys(UI),
  async render(seconds, script) {
    const live = st.X,
      ctx = new OfflineAudioContext(2, seconds * 44100, 44100);
    const e = build(ctx);
    if (live) {
      e.beds = live.beds;
    }
    lastAt.clear();
    const swap = (f) => {
      const old = st.X;
      st.X = e;
      try {
        f();
      } finally {
        st.X = old;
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
    st.X = live;
    lastAt.clear();
    return { out, left: e.voices.length };
  },
  // a weather loop as a match plays it. It has to be there already (G.audio.bed fetches it)
  loop: (k) => bed(k, 1, false),
  arms: () => Object.keys(ARMS),
  // far: 0 is my own gun, above that one of somebody else with that many metres in between
  sound(name, vol = 1, skin = 0, far = 0) {
    const gun = SHOTS[name],
      half = REACH[name] || 13,
      v = vol * (LOUD[name] || 1) * (far ? 0.85 / (1 + (far / half) ** 2) : 1),
      cut = far ? Math.max(400, 17000 * Math.exp(-far / (half * 1.5))) : 20000;
    let route;
    if (!S[name]) {
      route = st.X.ui;
    } else if (isBang(name)) {
      route = st.X.bang;
    } else if (!gun) {
      route = st.X.sfx;
    } else if (!far) {
      route = st.X.own;
    } else if (cut < 9000) {
      route = st.X.far;
    } else {
      route = st.X.rest;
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
  cost: () => [st.X.sources, st.X.voices.length],
  bars(n, h, t0 = 0.01) {
    const old = st.heat;
    st.heat = h;
    for (let i = 0; i < n * 16; i++) {
      bar(i, t0 + (i * 60) / 138 / 4);
    }
    st.heat = old;
  },
};

/** Called once by main.ts: hangs G.audio on the game and listens for events that warm the music. */
export function init() {
  G.audio = audio;
  for (const e of ['pointerdown', 'keydown', 'touchend']) {
    addEventListener(e, () => audio.unlock(), { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!st.X) {
      return;
    }
    if (document.hidden) {
      st.X.ctx.suspend().catch(() => {});
    } else if (st.unlocked) {
      st.X.ctx.resume().catch(() => {});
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

/** Every frame: countdown ticks, music heat, voice clean up and painting ahead. */
export function update() {
  const raw = G.raw || 0;
  st.now += raw;
  audio.disco = Math.max(0, (audio.disco || 0) - raw);
  audio.intensity = clamp(audio.intensity - raw * (audio.intensity > 0.6 ? 0.035 : 0.018), 0.12, 1);
  // the last seconds of a match tick
  const left = G.mode == 'match' && G.phase == 'play' ? Math.ceil(G.endsAt - G.time) : 0;
  if (left != st.ticked) {
    st.ticked = left;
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
  st.heat += (audio.intensity - st.heat) * Math.min(1, raw * 1.5);
  if (ready()) {
    sweep();
    quiet();
    warm();
    music();
    audio.beat = (((st.step / 4 - (next - st.X.ctx.currentTime) / spb) % 1) + 1) % 1;
  } else {
    audio.beat = (performance.now() / 1000 / (60 / 138)) % 1;
  }
}

/** Every new game: music and sound counters from the start. */
export function reset(_, mode) {
  audio.intensity = mode == 'menu' ? 0.12 : 0.2;
  st.step = 0;
  st.tune = 1 + Math.floor(Math.random() * 50);
  audio.disco = 0;
  st.hitN = st.popN = st.pickN = 0;
}
