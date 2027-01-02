// Every frame: turn the goal into the body's wishes, circle in a fight, and look out for walls, water and ledges.
import { G, clamp, rr, lerp } from '../core.ts';
import { fling } from './body.ts';
import { level, TIP } from './table.ts';
import { brink, train, findPath, follow } from './path.ts';
import { dueling, flat, A, B, S, visible, C } from './state.ts';

// ---------- moving ----------
// Feet on the floor, or swimming: from both a jump works
export const firm = (p) => p.ground || p.move == 'swim';

// circle around the one we are fighting
function dance(p, b, c, q, d, dt) {
  const L = level();
  const D = G.weapons.defs?.[p.w] || {},
    hold = (D.power && TIP[p.w]?.min) || 0,
    want = Math.max(hold && hold + 3, clamp((D.range || 20) * 0.42, 3.6, 15) * (p.hp < 40 ? 1.4 : 1));
  const dx = (q.p.x - p.p.x) / d,
    dz = (q.p.z - p.p.z) / d,
    k = clamp((d - want) / 5, -1, 1);
  if (G.time > b.sideT) {
    b.sideT = G.time + rr(0.5, 1.5) / L.dodge;
    if (Math.random() < 0.6) {
      b.side = -b.side;
    }
  }
  const s = b.side * (1 - Math.abs(k) * 0.55) * Math.min(1, L.dodge);
  c.x = dx * k - dz * s;
  c.z = dz * k + dx * s;
  if (firm(p) && G.time > b.hopT && !brink(p, c.x, c.z)) {
    c.jump = true;
    b.hopT = G.time + (lerp(3, 1, b.zip) * rr(0.6, 1.5) * (dueling() && d > 9 ? 2.5 : 1)) / L.dodge;
    b.jets = Math.random() < 0.35 * L.jet;
  }
  if (!firm(p) && b.jets && p.fuel > 0.25) {
    c.jet = true;
  }
  // drop on them from above
  if (!p.ground && p.p.y - q.p.y > 3.5 && d < 7 && flat(p.p, q.p) < 3 && Math.random() < dt * 5 * L.jet) {
    c.slam = true;
  }
}

// look at the ground and the wall just ahead
export function feel(p, b, c) {
  const l = Math.hypot(c.x, c.z);
  if (l < 0.2) {
    return;
  }
  A.copy(p.p).y += 0.7;
  B.set(c.x / l, 0, c.z / l);
  S.ray++;
  const h = S.W.ray(A, B, 2.3);
  b.lowWall = false;
  if (h) {
    const X = h.p.x + B.x * 0.4,
      Z = h.p.z + B.z * 0.4;
    const top = S.W.ground(X, Z, p.p.y + (p.move == 'swim' ? 4.4 : 3.4)) - p.p.y;
    if (h.kind == 'block' && top > 0.9 && top < 2.6 && !S.W.solid(X, p.p.y + top + 1, Z)) {
      b.lowWall = true;
      if (firm(p)) {
        c.jump = true;
      }
    } else {
      b.side = -b.side;
      b.sideT = G.time + 0.6;
    }
    return;
  }
  // not into the water, unless a jump over it is the plan
  const X2 = p.p.x + B.x * 2.4,
    Z2 = p.p.z + B.z * 2.4,
    Y2 = S.W.ground(X2, Z2, p.p.y + 0.5);
  if (
    S.W.map.hazard &&
    p.ground &&
    !c.jump &&
    !(b.at >= 0 && b.path[b.at] & 3) &&
    (S.W.hazard(X2, Y2, Z2) || train(X2, Y2, Z2))
  ) {
    b.side = -b.side;
    b.sideT = G.time + 0.8;
    b.fx = -B.x;
    b.fz = -B.z;
    b.freeT = G.time + 0.25;
    return;
  }
  // a ledge in the middle of a fight: turn around, unless brave. Never into lava
  const x = p.p.x + B.x * 2.4,
    z = p.p.z + B.z * 2.4;
  if (b.duel && p.ground && p.p.y > 2 && S.W.ground(x, z, p.p.y + 0.5) < p.p.y - 3) {
    if (S.W.floor == 'lava' || Math.random() > b.brave * 0.35) {
      b.side = -b.side;
      b.sideT = G.time + 0.8;
      b.fx = -B.x;
      b.fz = -B.z;
      b.freeT = G.time + 0.25;
    }
  }
}

/** Every frame: turn goal, path and fight into the wishes of the body. */
export function steer(p, b, dt, foe) {
  const c = b.body;
  c.x = c.z = 0;
  c.top = Infinity;
  c.jet = false;
  c.slide = false;
  if (b.want) {
    findPath(p, b);
  }
  if (G.time < b.taunt) {
    return;
  }
  // not next to something that is about to blow
  const bang = G.props?.danger(p.p);
  if (bang) {
    const x = p.p.x - bang.x,
      z = p.p.z - bang.z,
      l = Math.hypot(x, z) || 1;
    c.x = x / l;
    c.z = z / l;
    return;
  }
  const d = foe ? Math.max(0.5, flat(p.p, foe.p)) : 99,
    fight = foe && visible(b, foe.id, 0.5) && Math.abs(foe.p.y - p.p.y) < 9;
  const range = G.weapons.defs?.[p.w]?.range || 20,
    busy =
      (b.goal == 'go' && (b.wish?.run || b.wish?.fire === false)) ||
      ['up', 'hide', 'run', 'flee', 'gold', 'crate', 'car', 'cover', 'lift', 'group'].includes(b.goal);
  b.duel = false;
  if (G.time < b.idle && !busy) {
    return;
  }
  const cx = b.goalP.x - p.p.x,
    cz = b.goalP.z - p.p.z,
    cl = Math.hypot(cx, cz);
  if (b.goal == 'cover' && p.ground && cl < 2.3) {
    if (!b.hid) {
      b.hidAt = G.time;
      b.hid = G.time + rr(0.9, 1.8);
    }
    if (cl > 0.4) {
      c.x = (cx / cl) * 0.6;
      c.z = (cz / cl) * 0.6;
    }
    return;
  }
  // standing by a friend until they are up
  if (b.goal == 'lift' && cl < 1.5 && Math.abs(b.goalP.y - p.p.y) < 1.5) {
    return;
  }
  if (G.time < b.freeT) {
    c.x = b.fx;
    c.z = b.fz;
    c.jet = b.jets;
  } else if (fight && !busy && d < Math.max(7, Math.min(range * 0.8, dueling() ? 30 : 24))) {
    b.duel = true;
    dance(p, b, c, foe, d, dt);
  } else if (!follow(p, b, c)) {
    const x = b.goalP.x - p.p.x,
      z = b.goalP.z - p.p.z,
      l = Math.hypot(x, z);
    if (b.goal && b.goal != 'up' && l > 0.5) {
      c.x = x / l;
      c.z = z / l;
      if (b.goalP.y - p.p.y > 1.5 && l < 6) {
        c.jump ||= firm(p);
        c.jet = true;
      }
    } else if (l <= 0.5) {
      b.goalT = 0;
    }
  } else if (
    !firm(p) &&
    G.time > b.hopT &&
    b.body.airT > 0.15 &&
    Math.random() < dt * 5 * b.zip * level().jet &&
    p.v.y < 6
  ) {
    // a wall in reach on the way: grab it and go
    const n = S.nav.nodes[b.path[Math.min(b.at + 2, b.path.length - 1)] >> 2];
    C.set(n.x - p.p.x, 0, n.z - p.p.z);
    if (C.length() > 7) {
      C.normalize();
      if (fling(p, c, C)) {
        b.hopT = G.time + rr(0.5, 1.5);
      }
    }
  }
  if (G.time < b.slideT) {
    c.slide = true;
  }
}
