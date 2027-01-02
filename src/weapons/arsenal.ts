// G.weapons: what the rest of the game may ask for. Choosing, giving and putting away weapons, how far a reload is,
// clearing between duel rounds, and handing a late joiner the shots that are still under way.
// Careful: a new shot type that lives for seconds has to be named in LONG or a late joiner never sees it.
import { DEFS } from './defs.ts';
import { state, later } from './state.ts';
import { drawn as quickDraw, clipOf, relOf } from '../upgrades.ts';
import { G, skinOf, vec, arr, clamp } from '../core.ts';
import { view } from './view.ts';
import { sound } from './util.ts';
import { live, owners, clearShots, add, stepShots } from './shots.ts';
import { fire, reload, loose, bang } from './trigger.ts';
import { explode, forgetAll } from './combat.ts';
import { GO } from './pulls.ts';
import { MORE } from '../guns/index.ts';

// ---------- choosing
export function setW(p, w) {
  if (!DEFS[w] || p.w === w) {
    return;
  }
  const k = state(p);
  if (!DEFS[p.w]?.power) {
    k.prev = p.w;
  }
  p.w = k.last = w;
  k.cool = Math.max(k.cool, quickDraw(p) ? 0.02 : 0.16);
  k.back = k.left = k.pull = 0;
  if (p.id === G.me) {
    view.draw();
    sound('swap', p.p, { own: true });
  }
}

// the shots that last long enough for a late joiner to meet them
const LONG = new Set([
  'piano',
  'blackhole',
  'nuke',
  'bigboy',
  'airstrike',
  'meteor',
  'orbital',
  'giant',
  'ghosttrain',
  'tornado',
]);

export const weapons = {
  defs: DEFS,
  list: live,
  fire,
  explode,
  reload,
  view,
  // a charged pull, for auto fire (js/aim.js): seconds so far, let it go now, or put it down again
  pulled(p) {
    const k = owners.get(p.id);
    return k?.pull ? G.time - k.pull : 0;
  },
  loose(p) {
    const k = owners.get(p.id);
    if (k?.pull) {
      loose(p, k);
    }
  },
  cancel(p) {
    const k = owners.get(p.id);
    if (k) {
      k.pull = 0;
    }
  },
  refused: -9, // when the trigger last did nothing (js/status.js)
  // a shot seen again in the play of the match (js/replay.js): looks and noise, nobody is hurt
  echo(p, d) {
    if (!Object.hasOwn(GO, d.w) || !Array.isArray(d.o) || !Array.isArray(d.d)) {
      return;
    }
    sound(d.w, p.p, { skin: skinOf(p.look, d.w) });
    bang(p, d.w, vec(d.o), vec(d.d).normalize(), d.s | 0, false, d.x);
  },
  // everything in the air is gone and every clip is full, for a new duel round
  clear() {
    clearShots();
    for (const k in MORE) {
      MORE[k].clear?.();
    }
    later.length = 0;
    owners.clear();
    forgetAll();
    for (const p of G.players.values()) {
      if (G.mine(p)) {
        p.ammo = {};
      }
    }
  },
  // somebody who joins late gets the big ones that are already under way
  snapshot() {
    return live
      .filter((s) => LONG.has(s.type))
      .map((s) => [
        s.type,
        s.by,
        arr(s.o0),
        arr(s.d0),
        s.seed,
        s.x0?.b ? { b: arr(s.x0.b) } : s.x0 || null,
        +(G.time - s.born).toFixed(2),
        s.way?.map(arr) || null,
      ]);
  },
  restore(l) {
    if (G.isHost || !Array.isArray(l)) {
      return;
    }
    const ok = (a) => Array.isArray(a) && a.length == 3 && a.every(Number.isFinite),
      vecs = (x) => (x?.b ? { ...x, b: vec(x.b) } : { ...x });
    const todo = l
      .slice(0, 24)
      .filter((e) => Array.isArray(e) && LONG.has(e[0]) && ok(e[2]) && ok(e[3]) && e[6] > 0 && e[6] < 20)
      .sort((a, b) => b[6] - a[6]);
    if (!todo.length) {
      return;
    }
    // played forward to now, without the noise of everything it did on the way
    const play = G.audio?.play;
    if (play) {
      G.audio.play = () => {};
    }
    const old = [];
    try {
      for (let t = todo[0][6], i = 0; t > 0; t -= 0.05) {
        for (; i < todo.length && todo[i][6] >= t; i++) {
          const [type, by, o, d, seed, x, age, way] = todo[i],
            q = G.players.get(by),
            hp = q?.hp;
          const s = add(type, by, false, vec(o), vec(d), seed | 0, x ? vecs(x) : undefined);
          s.born = G.time - age;
          if (Array.isArray(way) && way.length == 9 && way.every(ok)) {
            s.way = way.map(vec);
          }
          if (q && q.giantS === s) {
            q.hp = hp;
            old.push([q, age]);
          }
        }
        stepShots(0.05);
      }
    } finally {
      if (play) {
        G.audio.play = play;
      }
    }
    for (const [q, age] of old) {
      q.giantT -= age;
    }
  },
  // my own weapon, by key
  select(w) {
    const p = G.self();
    if (p && DEFS[w] && !(DEFS[w].power && p.power !== w)) {
      setW(p, w);
    }
  },
  // crate finds become the fourth weapon, power weapons wait on Q
  give(p, w) {
    if (typeof p === 'string') {
      p = G.players.get(p);
    }
    const D = DEFS[w];
    if (!p || !D) {
      return;
    }
    if (D.power) {
      const holding = DEFS[p.w]?.power;
      p.power = w;
      if (holding) {
        setW(p, w);
      }
      return;
    }
    if (!p.load.includes(w)) {
      p.load = G.zombies?.keeps?.(p.load, w) || [...p.load.slice(0, 3), w];
    }
    if (D.clip) {
      p.ammo[w] = clipOf(p, w);
    }
    state(p).rel[w] = 0;
    setW(p, w);
  },
  // Q: bring out the power weapon, or put it away again. Bots can use this, then fire
  power(p = G.self()) {
    if (!p?.power || !p.alive) {
      return false;
    }
    setW(p, p.w === p.power ? state(p).prev || p.load[0] : p.power);
    // auto fire leaves these to the player
    if (p.id === G.me && p.w === p.power && G.save.data.set.autofire) {
      G.ui?.toast?.(G.input?.touch ? 'Tap Fire' : 'Click to throw', '#ffcb1f');
    }
    return true;
  },
  // seconds until this player may fire again, and how far a reload is (-1 when none)
  ready(p) {
    const k = state(p);
    return Math.max(0, k.cool, k.rel[p.w] || 0);
  },
  reloading(p) {
    const r = owners.get(p.id)?.rel[p.w] || 0,
      D = DEFS[p.w];
    return r > 0 && D?.clip ? clamp(1 - r / relOf(p), 0, 1) : -1;
  },
};
