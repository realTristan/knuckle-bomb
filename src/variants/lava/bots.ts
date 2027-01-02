// Ropes for everybody (move) and how a bot hops from disc to disc.
import { V, rr, G } from '../../core.ts';
import { levelNow } from '../../rules.ts';
import { tower, S, X } from './state.ts';
import { level } from './tower.ts';

// ---------- climbing ----------
export const plans = new Map();
// how long a bot looks before it leaps, by difficulty
const SLOW = { easy: 2.2, medium: 1, hard: 0.6 };
// a bot jumps from disc to disc by itself, the ways to walk know nothing of them. nerve: how long it looks before it leaps
function aim(p) {
  let o = plans.get(p.id);
  if (!o) {
    plans.set(
      p.id,
      (o = {
        go: V(),
        at: null,
        fire: undefined,
        run: true,
        d: null,
        think: 0,
        nerve: rr(0.1, 0.7),
        wait: 0,
        air: true,
      }),
    );
  }
  const gone = o.d && (o.d.until || o.d.sunk || o.d.fuse);
  if (G.time < o.think && o.d && !gone && o.think - G.time < 1) {
    o.go.set(o.d.x, o.d.y, o.d.z);
    return o;
  }
  o.think = G.time + 0.35;
  const y = p.p.y;
  let best = null,
    top = 1e9;
  for (const d of tower.discs) {
    if (d.until || d.sunk || d.fuse) {
      continue;
    }
    const up = d.y - y;
    if (up < 0.6 || up > 3.4) {
      continue;
    }
    const far = Math.hypot(d.x - p.p.x, d.z - p.p.z),
      s = far - up + (d === o.d ? -2 : 0);
    if (s < top) {
      top = s;
      best = d;
    }
  }
  if (!best && y < tower.top - 0.5) {
    // nothing just above: the lowest one that is left
    for (const d of tower.discs) {
      if (d.until || d.sunk || d.y < y - 1) {
        continue;
      }
      const s = Math.hypot(d.x - p.p.x, d.z - p.p.z) + (d.y - y) * 3;
      if (s < top) {
        top = s;
        best = d;
      }
    }
  }
  o.d = best || tower.discs[tower.discs.length - 1];
  o.go.set(o.d.x, o.d.y, o.d.z);
  return o;
}
// Asked by the bot code; aims at the next disc
export function bot(b) {
  if (!tower || S.phase != 'climb') {
    return null;
  }
  const o = aim(b);
  o.at = null;
  for (const q of X.people()) {
    if (q !== b && q.alive && q.p.distanceToSquared(b.p) < 196 && Math.abs(q.p.y - b.p.y) < 5) {
      o.at = q;
      break;
    }
  }
  o.fire = !!o.at && G.time % 2.5 < 0.7;
  // standing and looking is not being stuck
  const m = G.time < o.wait && G.bots.brain?.(b.id);
  if (m) {
    m.idle = G.time + 0.3;
  }
  return o;
}
function hop(p, v) {
  const o = aim(p),
    d = o.d,
    dx = d.x - p.p.x,
    dz = d.z - p.p.z,
    l = Math.hypot(dx, dz) || 1,
    up = d.y - p.p.y,
    g = 25 * G.grav;
  if (p.ground) {
    if (up < 0.4 && l < d.r) {
      return;
    }
    // just landed: a look before the next leap, shorter when the lava is near
    if (o.air) {
      o.air = false;
      o.wait = G.time + (p.p.y - level() < 3 ? 0.05 : o.nerve * rr(0.5, 1.6) * SLOW[levelNow()]);
    }
    if (G.time < o.wait) {
      v.x *= 0.8;
      v.z *= 0.8;
      return;
    }
    // under it: step out first, or the head hits it
    const under = up > 1 && l < d.r + 0.6;
    const s = under ? -8 : 9;
    v.x = (dx / l) * s;
    v.z = (dz / l) * s;
    if (!under && up <= 3.4 && l < d.r + 5.5) {
      v.y = Math.sqrt(2 * g * (Math.max(up, 0) + 1.3));
      // on Easy some leaps fall short
      const t = v.y / g + Math.sqrt((2 * 1.3) / g),
        k = Math.min(11, l / t) * (levelNow() == 'easy' ? rr(0.85, 1) : 1);
      v.x = (dx / l) * k;
      v.z = (dz / l) * k;
    }
  } else {
    o.air = true;
    if (p.p.y > d.y - 1.2 || l > d.r + 0.9) {
      const k = Math.min(10, l * 2.6);
      v.x = (dx / l) * k;
      v.z = (dz / l) * k;
    }
  }
  // falling short: the jets
  if (!p.ground && up > 0.2 && v.y < 2 && l < 5 && p.fuel > 0.05) {
    v.y = Math.min(9, v.y + 2.5);
    p.fuel = Math.max(0, p.fuel - 0.012);
  }
}
// Climbing ropes, and the bots' jumps
export function move(p, v, _dt) {
  if (!tower || !p.alive) {
    return;
  }
  for (const r of tower.ropes) {
    const dx = r.x - p.p.x,
      dz = r.z - p.p.z;
    if (dx * dx + dz * dz > 1.5 || p.p.y < r.y0 - 2.4 || p.p.y > r.y1 || r.y1 < level()) {
      continue;
    }
    const I = G.input,
      me = p.id === G.me;
    if (me && I?.slide) {
      continue;
    }
    if (p.bot || I?.fwd > 0 || I?.jump) {
      v.y = 7.5;
      v.x *= 0.85;
      v.z *= 0.85;
    } else {
      v.y = Math.max(v.y, -1.5);
    }
    return;
  }
  // thrown by the lava: let it fly
  if (p.bot && !p.dummy && S.phase == 'climb' && G.time >= (p.lavaSafe || 0)) {
    hop(p, v);
  }
}
