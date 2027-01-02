// The life of a thing in the air: add() makes it, stepShots() moves all of them once a frame, drop() puts it away.
// Owns: live (everything in the air), owners (firing state per player, shared with the weapons code) and the pool of
// groups. Runs on every screen; s.mine says that this page does the damage.
// Careful: CAP limits how many of a kind there are, LIMIT all together; the oldest goes. clearShots() must run between
// matches, dropOwner() when somebody leaves.
import type { Shot } from '../../types/arms.ts';
import { G, V, rng, skinOf, WEAPONS } from '../../core.ts';
import { LOOK, make, wear } from './looks.ts';
import { dye, ammoOf } from '../../skins/ammo.ts';
import { gunOf } from './hit.ts';
import { eyeOf } from '../util.ts';
import { TYPES } from '../shots.ts';

export const live = [];

export const owners = new Map(); // player id -> firing state, shared with weapons.js

const LIMIT = 150;

export const pool: Record<string, any> = {};

export const CAP = {
  rpg: 20,
  boomerang: 12,
  jam: 12,
  bees: 40,
  toaster: 36,
  freeze: 36,
  bubble: 16,
  plunger: 10,
  glove: 10,
  disco: 10,
  wave: 18,
  puddle: 14,
  piano: 8,
  blackhole: 8,
  nuke: 8,
};

// ---- life cycle
export function add(type, by, mine, o, d, seed, extra?): Shot {
  let n = 0,
    old = null;
  for (const s of live) {
    if (s.type == type) {
      n++;
      old ||= s;
    }
  }
  if (n >= CAP[type] || (live.length >= LIMIT && (old ||= live[0]))) {
    drop(old, true);
  }
  const q = pool[type] || (pool[type] = []);
  let g = q.pop();
  // the real one has arrived since this stand in was made
  if (g?.toy && G.assets.has(LOOK[type][0])) {
    while (g) {
      g.removeFromParent();
      g = q.pop();
    }
  }
  const at = dye(0);
  g ||= make(type);
  if (!g.parent) {
    G.scene.add(g);
  }
  if (g.extra && !g.extra.parent) {
    G.scene.add(g.extra);
  }
  if (g.extra) {
    g.extra.visible = false;
  }
  g.visible = true;
  g.scale.setScalar(1);
  g.rotation.set(0, 0, 0);
  const s = {
    type,
    by,
    mine,
    p: o.clone(),
    d: d.clone(),
    v: V(),
    off: V(),
    t: 0,
    seed,
    f: rng(seed),
    g,
    skip: by,
    life: 4,
    r: 0.15,
    n: 0,
    hit: [],
    state: 0,
    tick: 0,
    done: false,
    ...extra,
    o0: o.clone(),
    d0: d.clone(),
    x0: extra,
    born: G.time,
  };
  const w = gunOf(s),
    skin = skinOf((G.players.get(by) || G.replay?.owner(by))?.look, w);
  s.dye = ammoOf(skin, w);
  wear(g, type, skin);
  live.push(s);
  dye(s.dye);
  TYPES[type].start?.(s);
  dye(at);
  place(s);
  return s;
}

// quiet: it is only put away, so nothing of its skin bursts out
export function drop(s, quiet?) {
  const i = live.indexOf(s);
  if (i < 0) {
    return;
  }
  if (!quiet && !s.caught && !s.got && s.dye && !SILENT.has(s.type) && !TYPES[s.type].stays && s.v.lengthSq() > 4) {
    crumble(s);
  }
  live.splice(i, 1);
  s.done = true;
  s.g.visible = false;
  if (s.g.extra) {
    s.g.extra.visible = false;
  }
  pool[s.type].push(s.g);
  const was = dye(s.dye);
  TYPES[s.type].end?.(s);
  dye(was);
}

export function clearShots() {
  while (live.length) {
    drop(live[live.length - 1], true);
  }
}

export const dropOwner = (id) => {
  for (let i = live.length; i--;) {
    if (live[i]?.by === id) {
      drop(live[i], true);
    }
  }
};

// bits of the skin where it hit, at most once in a moment
const SILENT = new Set(['glove', 'plunger', 'wave', 'puddle', 'piano', 'boomerang']);

export function crumble(s, k = 0.8) {
  if (!s.dye || s.t - (s.burstT ?? -1) < 0.12) {
    return;
  }
  s.burstT = s.t;
  const was = dye(s.dye);
  G.fx?.crumbs?.(s.p, k);
  dye(was);
}

// A shot flies from the eye but is drawn as if it left the gun, which hangs lower and further ahead. near() pulls the
// drawn place q back to this side of whatever stands between it and the true place o, r is how thick the thing is.
// Careful: without it rockets dive through the floor in front of your feet. It asks G.world.ray itself, because the
// shared answer of rayWorld may still be in use by the caller
const way = V();
export function near(o, q, r = 0.05) {
  const l = way.copy(q).sub(o).length();
  if (l > 0.01) {
    const h = G.world?.ray?.(o, way.divideScalar(l), l + r);
    if (h && h.t < l + r) {
      q.copy(o).addScaledVector(way, Math.max(0, h.t - r));
    }
  }
  return q;
}
function place(s) {
  const k = 1 - s.t / 0.22;
  s.g.position.copy(s.p);
  if (k > 0 && (s.off.x || s.off.y || s.off.z)) {
    near(s.p, s.g.position.addScaledVector(s.off, k), s.r);
  }
}

// where shots leave the gun. The view model reports the real tip for me
export const tip = { on: false, p: V(), q: V() };

const eye = V();
export function muzzle(p, out) {
  const left = WEAPONS[p.w]?.two && p.side,
    x = left ? -0.45 : 0.45;
  if (p.id === G.me && tip.on) {
    return near(eyeOf(p, eye), out.copy(left ? tip.q : tip.p));
  }
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  out.set(p.p.x + (c * x - s * 1.1) * p.scale, p.p.y + 1.6 * p.scale, p.p.z + (-s * x - c * 1.1) * p.scale);
  return near(eyeOf(p, eye), out);
}

export function stepShots(dt) {
  dt *= G.shotPace || 1; // slow motion for the locker's stage
  for (let i = live.length; i--;) {
    const s = live[i];
    if (!s) {
      continue;
    }
    dye(s.dye);
    if (dt > 0) {
      if (s.p.y < -28) {
        drop(s, true);
        continue;
      } // fell off the map
      s.t += dt;
      TYPES[s.type].step(s, dt);
      if (s.dye && !s.done && !TYPES[s.type].stays && s.type != 'wave' && s.v.lengthSq() > 36) {
        G.fx?.shed?.(s.g.position, s.v, dt);
      }
    }
    if (!s.done) {
      place(s);
      TYPES[s.type].draw?.(s);
    }
  }
  dye(0);
}
