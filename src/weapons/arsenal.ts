// G.weapons: what the rest of the game may ask for. Choosing, giving and putting away weapons, how far a reload is,
// clearing between duel rounds, and handing a late joiner what stays (late.ts).
import { DEFS } from './defs.ts';
import { state, later } from './state.ts';
import { snapshot, restore } from './late.ts';
import { gunOf } from './shots/hit.ts';
import { drawn as quickDraw, clipOf, relOf } from '../upgrades.ts';
import { G, skinOf, vec, clamp } from '../core.ts';
import { view } from './view.ts';
import { sound } from './util.ts';
import { live, owners, clearShots } from './shots.ts';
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

export const weapons = {
  defs: DEFS,
  list: live,
  fire,
  explode,
  reload,
  view,
  // a charged pull, for auto fire (src/aim.ts): seconds so far, let it go now, or put it down again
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
  refused: -9, // when the trigger last did nothing (src/status.ts)
  // a shot seen again in the play of the match (src/replay.ts): looks and noise, nobody is hurt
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
  // somebody who joins late gets everything that stays (late.ts)
  snapshot,
  restore,
  // [weapon, shooter] of all that is out there, for the guards of a late joiner or after a change of host (net)
  out: () => live.map((s) => [gunOf(s), s.by]),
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
