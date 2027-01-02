// Zombies mode: stay with the others, shoot the nearest (the dangerous first), lift friends, buy. Never shoot a player.
import { V, G, rr } from '../core.ts';
import { KINDS } from '../zombies/kinds.ts';
import { front, gone } from '../zombies/moves.ts';
import { sees } from './sight.ts';
import { level } from './table.ts';
import { weaponFor, usable, takeOut } from './arms.ts';
import { aimFor, wander } from './goals.ts';
import { S } from './state.ts';

// ---------- Zombies: stay with the others, shoot what is closest, lift friends. Never a player ----------
const near = [null, null, null];

const far = [0, 0, 0];

const mid = V();

// where to shoot one: the skull of a heap of bones, else what its kind says (zombies/kinds.js)
export function height(z) {
  if (z.sk == 'pile') {
    return z.top || 1.3;
  }
  return z.balls ? (KINDS[z.k].aim ?? z.balls[0][0]) : 1.3;
}

// who is gone for first, and who is better left for somebody else, in metres
const FIRST = { spitter: 3, nurse: 8, screamer: 6, bomber: 2, jumper: 2 };

function want(p, z) {
  if (KINDS[z.k].boss) {
    return 3;
  }
  // a shield held this way swallows shots
  if (z.k == 'shield' && !(z.off & 1) && front(z, p.p.x - z.p.x, p.p.z - z.p.z)) {
    return -5;
  }
  return FIRST[z.k] || 0;
}

// the closest zombie in sight. The dangerous ones come first when it is about the same
function mark(p, b) {
  near.fill(null);
  far.fill(1e9);
  for (const z of G.zombies.list) {
    // not one that cannot be hit just now
    if (!z.alive || gone(z)) {
      continue;
    }
    let s = p.p.distanceTo(z.p) - want(p, z) - (z.id == b.target ? 2 : 0);
    for (let i = 0, q = z; i < 3; i++) {
      if (s < far[i]) {
        const t = far[i],
          o = near[i];
        far[i] = s;
        near[i] = q;
        s = t;
        q = o;
      }
    }
  }
  let best = null;
  for (const z of near) {
    if (z && sees(p, z)) {
      b.seen.set(z.id, G.time);
      best = z;
      break;
    }
  }
  const id = best?.id ?? null;
  if (id && id != b.target) {
    b.react = G.time + rr(0.15, 0.3) * level().react;
    b.track = 0;
    b.burst = 0;
  }
  b.target = id;
  return best;
}

// the middle of the people who still stand, or of the bots when no person does
function group(p) {
  for (const people of [true, false]) {
    let n = 0,
      by = null;
    mid.set(0, 0, 0);
    for (const q of G.players.values()) {
      if (q === p || q.dummy || !q.alive || G.zombies.isDown(q) || (people && q.bot)) {
        continue;
      }
      mid.add(q.p);
      n++;
      if (!by || p.p.distanceToSquared(q.p) < p.p.distanceToSquared(by.p)) {
        by = q;
      }
    }
    // far apart, say in two parts of the map: the middle is nowhere, so stay with the nearest
    if (n) {
      return mid.divideScalar(n).distanceTo(by.p) > 12 ? mid.copy(by.p) : mid;
    }
  }
  return mid.copy(G.world.map?.hold || G.world.spawns[0]);
}

/** The whole of thinking in Zombies. */
export function guard(p, b) {
  const Z = G.zombies,
    foe = mark(p, b),
    d = foe ? p.p.distanceTo(foe.p) : 30;
  weaponFor(p, b, d);
  if (foe && d > 7 && d < 34 && usable(p, d)) {
    takeOut(p, b);
  }
  if (Z.isDown(p)) {
    b.goal = '';
    return;
  }
  let friend = null,
    fd = level().lifts;
  for (const q of G.players.values()) {
    if (q === p || !Z.isDown(q) || Z.spent(q)) {
      continue;
    }
    const l = p.p.distanceTo(q.p);
    if (l < fd) {
      fd = l;
      friend = q;
    }
  }
  if (friend && d > 3) {
    return aimFor(p, b, 'lift', friend.p.x, friend.p.y, friend.p.z, 2);
  }
  // something to buy, between waves
  const stall = Z.wants?.(p);
  if (stall) {
    if (b.goal != 'shop' || G.time > b.goalT) {
      aimFor(p, b, 'shop', stall.x, stall.y, stall.z, 2);
    }
    return;
  }
  const c = group(p);
  if (p.p.distanceTo(c) > 7) {
    if (b.goal != 'group' || G.time > b.goalT) {
      aimFor(p, b, 'group', c.x, c.y, c.z, 2);
    }
    return;
  }
  if (G.time < b.goalT && b.goal && b.goal != 'group' && b.goal != 'lift') {
    return;
  }
  for (const o of G.rules.crates.values()) {
    if (Math.hypot(o.x - c.x, o.z - c.z) < 10) {
      return aimFor(p, b, 'crate', o.x, S.W.ground(o.x, o.z, 200), o.z, 4);
    }
  }
  wander(p, b, 'roam', (n) => -Math.hypot(n.x - c.x, n.z - c.z) - Math.abs(n.y - c.y), 3);
}
