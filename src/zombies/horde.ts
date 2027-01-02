// The horde: the list of zombies, making and removing one, and the ways in it comes out of. make() is used by the host
// (director.ts, the special moves, the way out) and by guests for what the host sent (sync.ts).
// Owns: list, byId, targets (with state.ts) and st.next, the number of the next zombie.
// Careful: targets is filled again only between frames and on news (refresh), so a fresh zombie is not in it until then.
// A zombie carries the fields of a player so that weapons work on it; a new field a weapon reads must be added in make().
import { V } from '../core.ts';
import type { Zombie } from '../types/zombies.ts';
import { KINDS } from './kinds.ts';
import * as brain from './brain.ts';
import * as moves from './moves.ts';
import { levelNow } from '../rules.ts';
import * as areas from './areas.ts';
import { A, D, EYE, FAR, G, NEAR, byId, list, people, st, standing, targets } from './state.ts';

// ---------- the list ----------
// players and zombies in one array, for whatever looks for a target. Filled again only between frames and on news
export function refresh() {
  targets.length = 0;
  for (const p of G.players.values()) {
    targets.push(p);
  }
  for (const z of list) {
    if (!moves.gone(z)) {
      targets.push(z);
    }
  }
}
/** Adds zombie number n of a kind; health grows with wave, difficulty and (bosses) people. */
export function make(n, kind, at, yaw = 0) {
  const K = KINDS[kind],
    wave = Math.max(1, D.wave);
  const hp = Math.round(
    brain.TOUGH[levelNow()] *
      (K.boss
        ? (K.hp + 700 * (people().length - 1)) * (1 + Math.max(0, wave - 25) * 0.04)
        : K.hp * (1 + 0.07 * (wave - 1))),
  );
  // what weapons read from a player is here too
  const z: Zombie = {
    id: 'z' + n,
    n,
    k: kind,
    zombie: true,
    name: K.n,
    p: at.clone(),
    v: V(),
    yaw,
    pitch: 0,
    hp,
    maxHp: hp,
    scale: K.scale,
    r: K.r,
    h: K.h,
    eye: EYE,
    alive: true,
    bot: false,
    dummy: false,
    king: false,
    look: { char: 0, fit: 0, skin: 0 },
    st: {},
    w: null,
    load: [],
    move: 'ground',
    ground: true,
    jet: false,
    firing: false,
    stun: 0,
    fuel: 1,
    act: 'rise',
    actT: G.time,
    hitT: -9,
    hitDir: V(0, 0, 1),
    by: null,
    burnBy: null,
    seed: Math.imul(n, 2654435761) >>> 0,
    from: at.clone(),
    to: at.clone(),
    blend: 1,
    yawTo: yaw,
  };
  moves.born(z);
  // what can be shot off grows tougher with the waves like the rest
  z.sh *= hp / K.hp;
  if (K.boss) {
    D.boss = false;
  }
  list.push(z);
  byId.set(z.id, z);
  st.next = n > 9e5 ? 1 : Math.max(st.next, n + 1);
  return z;
}
/** Takes list entry i out. */
export function remove(i) {
  byId.delete(list[i].id);
  list.splice(i, 1);
}
/** How many are alive. */
export const alive = () => {
  let n = 0;
  for (const z of list) {
    if (z.alive) {
      n++;
    }
  }
  return n;
};
// ---------- places ----------
/** The middle of the map people hold. */
export const hold = () => G.world.map?.hold || G.world.spawns[0];
/** The ways in of the map. */
export const gates = () => G.world.map?.gates || G.world.spawns.map((p) => ({ p, yaw: 0 }));
// out of reach of everybody, but not at the other end of a big map, and never twice the same way
export function gate() {
  let best = null,
    top = -1e9;
  for (const g of areas.from(gates())) {
    let near = 1e9;
    for (const p of G.players.values()) {
      if (standing(p)) {
        near = Math.min(near, Math.hypot(p.p.x - g.p.x, p.p.z - g.p.z));
      }
    }
    const s = near > 1e8 ? Math.random() : Math.min(near, NEAR) - Math.max(0, near - FAR) * 0.6 + Math.random() * 14;
    if (s > top) {
      top = s;
      best = g;
    }
  }
  return best;
}
/** A free place at a gate. */
export function spot(g) {
  A.set(g.p.x + Math.random() * 1.6 - 0.8, g.p.y, g.p.z + Math.random() * 1.6 - 0.8);
  return G.world.free?.(A) === false ? A.copy(g.p) : A;
}
