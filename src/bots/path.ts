// Walking the path from nav.ts: jumps, jets, leaps, hops and slides. heed and brink keep them off trains and out of holes.
import { G, rr, lerp } from '../core.ts';
import { DROP, WALK, UP, LEAP } from './nav.ts';
import { S, chaosKind, flat, A } from './state.ts';
import { firm } from './move.ts';
import { level } from './table.ts';

/** Ask nav for a way to the goal. At most one bot per frame, searching costs time. */
export function findPath(p, b) {
  if (S.paths > 0) {
    return;
  }
  S.paths++;
  b.want = false;
  const over = G.world.map?.flood?.() || 0;
  const ride = G.vehicles?.of?.(p.id),
    lava = chaosKind() == 'lava' || over > 0,
    drive = ride && ride.kind != 'chopper',
    from = S.nav.nearest(p.p, drive);
  const high = b.goal == 'up',
    to = high ? null : S.nav.nearest(b.goalP, drive);
  const ok = S.nav.path(from, to, b.path, { lava, high, drive, over, now: G.time });
  b.at = ok ? Math.min(1, b.path.length - 1) : -1;
  b.last = -1;
  if (ok && !drive && b.path.length > 1) {
    // already past the first place: do not turn back for it
    const a = S.nav.nodes[b.path[0] >> 2];
    if (flat(a, p.p) > 2.2 || Math.abs(a.y - p.p.y) > 1.6) {
      b.at = 0;
    }
  }
}

// walk along the path. Sets the wishes of the body, returns false without a path
export function follow(p, b, c) {
  if (b.at < 0 || b.at >= b.path.length) {
    return false;
  }
  let n = S.nav.nodes[b.path[b.at] >> 2],
    kind = b.path[b.at] & 3,
    dx = n.x - p.p.x,
    dz = n.z - p.p.z,
    l = Math.hypot(dx, dz);
  // standing on a thing that is no block (the shop, a car, a lamp), with the place right under it: walk on, off its edge
  const dy = n.y - p.p.y,
    gone = dy > 0.8 && !n.wet && S.W.ground(n.x, n.z, n.y + 0.6) < n.y - 1.6;
  if (
    l < (firm(p) ? 1.25 : 1.7) + Math.hypot(p.v.x, p.v.z) * 0.05 &&
    (Math.abs(dy) < 1.5 || gone || (dy < 0 && firm(p) && (kind == DROP || !S.W.solid(p.p.x, p.p.y - 0.3, p.p.z))))
  ) {
    b.last = n.i;
    if (++b.at >= b.path.length) {
      b.at = -1;
      if (b.goal != 'cover') {
        b.goalT = Math.min(b.goalT, G.time + 0.1);
      }
      return false;
    }
    n = S.nav.nodes[b.path[b.at] >> 2];
    kind = b.path[b.at] & 3;
    dx = n.x - p.p.x;
    dz = n.z - p.p.z;
    l = Math.hypot(dx, dz);
  }
  c.x = dx / (l || 1);
  c.z = dz / (l || 1);
  const up = n.y - p.p.y,
    v = Math.hypot(p.v.x, p.v.z);
  if (!gone) {
    c.top = n.y + 0.4;
  }
  if (gone) {
    return true;
  }
  // a high wall: the keen ones leap up it on the way
  if (c.climbing && up > 4 && b.zip > 0.4 && level().dodge >= 1 && c.climbT > 0.5 && c.climbT < 0.56) {
    c.jump = true;
  }
  if (up > 1.3) {
    // jump, then hold the jets until the feet are over the edge
    if (firm(p) && (l < 4.5 || kind != WALK) && p.fuel > Math.min(0.95, up / 12) && kind != WALK) {
      c.jump = true;
    }
    if (kind != WALK) {
      c.jet = true;
    }
    if (kind == WALK && firm(p) && b.lowWall) {
      c.jump = true;
    }
    // stay under the gap until high enough
    if (kind == UP && l < 1.5) {
      c.x *= 0.5;
      c.z *= 0.5;
    }
  } else if (kind == LEAP && firm(p) && l > 2.2) {
    c.jump = true;
  } else if (!firm(p) && (kind == LEAP || kind == UP) && up > -1.5) {
    c.jet = p.v.y < 3 && l > 1.2;
  } else if (p.ground && kind == WALK && v > 9 && l > 1.5) {
    flavour(p, b, c);
  } else if (!p.ground && kind == WALK && up < -8 && l < 1) {
    c.slam = false;
  }
  return true;
}

// hop, slide and fling on the long straight bits
function flavour(p, b, c) {
  if (G.time < b.hopT) {
    return;
  }
  const next = S.nav.nodes[b.path[Math.min(b.at + 2, b.path.length - 1)] >> 2],
    x = next.x - p.p.x,
    z = next.z - p.p.z,
    l = Math.hypot(x, z);
  if (l < 5 || Math.abs(next.y - p.p.y) > 1 || (x * c.x + z * c.z) / l < 0.85) {
    return;
  }
  if (Math.random() < 0.45) {
    b.slideT = G.time + rr(0.4, 0.8);
  } else {
    c.jump = true;
  }
  b.hopT = G.time + (lerp(3.2, 0.7, b.zip) * rr(0.6, 1.4)) / level().dodge;
}

// a train that will be there in a moment: those only count with a time
export const train = (x, y, z, soon = 0.8) => !!S.W.map?.trains && !!S.W.hazard(x, y, z, G.time + soon);

// get off the track before it comes, and get low on a roof before the tunnel
export function heed(p, c) {
  if (S.W.map?.duck?.(p.p)) {
    c.x = c.z = 0;
    c.jump = c.jet = false;
    c.slide = true;
    p.duckT = G.time + 0.4;
    return;
  }
  const { x, y, z } = p.p;
  if (![0, 0.4, 0.8, 1.2, 1.6].some((t) => train(x, y, z, t))) {
    return;
  }
  // the tracks run along x, so the short way off is to the side
  const d = [2, -2, 4, -4].find(
    (d) => ![0.4, 0.8, 1.2].some((t) => train(x, y, z + d, t)) && S.W.free(A.set(x, y + 0.05, z + d)),
  );
  if (d) {
    c.x = 0;
    c.z = Math.sign(d);
  }
}

// would a hop that way end in the water, the void or on the rails
export function brink(p, x, z) {
  if (S.W.map?.hazard) {
    for (const d of [3, 5.5]) {
      const X = p.p.x + x * d,
        Z = p.p.z + z * d;
      const Y = S.W.ground(X, Z, p.p.y + 0.5);
      if (S.W.hazard(X, Y, Z) || train(X, Y, Z)) {
        return true;
      }
    }
  }
  return false;
}
