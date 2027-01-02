// Where to go in a free for all: flee, heal, crates, power ups, the Golden Banana, cars, hunting.
// A goal is a short word (b.goal), a place (b.goalP) and until when (b.goalT). move.ts and path.ts act on it.
import { G, pick, rr } from '../core.ts';
import { S, chaosKind, visible, dry, spare, flat } from './state.ts';
import { level } from './table.ts';
import { place } from './duel.ts';

// where to go. b.goal is a short word, b.goalP the place
export function aimFor(p, b, k, x, y, z, secs) {
  b.goal = k;
  b.goalP.set(x, y, z);
  b.goalT = G.time + secs;
  b.want = true;
}

/** Try a few random places and go to the one test() likes best. */
export function wander(p, b, k, test, secs) {
  let best = null,
    top = -1e9;
  for (let i = 0; i < 9; i++) {
    const n = pick(S.nav.open),
      s = test(n) + Math.random() * 6;
    if (s > top) {
      top = s;
      best = n;
    }
  }
  if (best) {
    aimFor(p, b, k, best.x, best.y, best.z, secs);
  }
}

// the nearest power up that is worth it. Where to stand for it
export function powerFor(p, far, only?) {
  let best = null;
  for (const o of G.powers?.items.values() || []) {
    if (G.time < o.at || (only && o.k != only) || (o.k == 'heal' && p.hp > p.maxHp - 30) || G.powers.has(p, o.k)) {
      continue;
    }
    const l = Math.hypot(o.p.x - p.p.x, o.p.z - p.p.z),
      y = S.W.float(o.p.x, o.p.z, o.p.y + 0.5);
    // one high in the air is for jets and good luck
    if (l < far && Math.abs(y - p.p.y) < 14 && o.p.y - y < 1.5) {
      far = l;
      best = { x: o.p.x, y, z: o.p.z };
    }
  }
  return best;
}

/** Free for all: choose what to do next, most urgent first. */
export function decide(p, b, foe) {
  const L = level(),
    R = G.rules,
    ck = chaosKind(),
    d = foe ? p.p.distanceTo(foe.p) : 99,
    near = foe && visible(b, foe.id) && d < 22;
  if (b.goal != 'cover') {
    b.hid = 0;
  }
  const tide = S.W.map?.flood?.() || 0; // a map whose own lava comes up
  if ((ck == 'lava' && p.p.y < 3) || p.p.y < tide) {
    if (b.goal != 'up' || G.time > b.goalT) {
      aimFor(p, b, 'up', 0, 0, 0, 5);
    }
    return;
  }
  if (b.goal == 'up') {
    b.goal = '';
  }
  if (ck == 'nuke' && Math.hypot(p.p.x, p.p.z) < 27) {
    if (b.goal != 'hide') {
      wander(p, b, 'hide', (n) => Math.min(Math.hypot(n.x, n.z), 31) * 3 - Math.hypot(n.x - p.p.x, n.z - p.p.z), 5);
    }
    return;
  }
  const over = G.time > b.goalT;
  if (p.golden) {
    // run away with it, over the roofs
    if (b.goal != 'run' || over) {
      wander(
        p,
        b,
        'run',
        (n) =>
          Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.5 +
          Math.min(n.y, 15) +
          (foe ? Math.hypot(n.x - foe.p.x, n.z - foe.p.z) * 0.6 : 0),
        6,
      );
    }
    return;
  }
  if (p.hp < 38 * (1.3 - b.brave) + 8 && near && d < 20 && !G.powers?.has(p, 'shield')) {
    const h = powerFor(p, 24 * L.ups, 'heal');
    if (h) {
      if (b.goal != 'crate' || over) {
        aimFor(p, b, 'crate', h.x, h.y, h.z, 3.5);
      }
      return;
    }
    if (b.goal != 'flee' || over) {
      wander(
        p,
        b,
        'flee',
        (n) => Math.hypot(n.x - foe.p.x, n.z - foe.p.z) - Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.7,
        3.5,
      );
    }
    return;
  }
  // the good ones reload behind something
  if (b.goal == 'cover') {
    if (G.time < (b.hid || b.goalT)) {
      return;
    }
    b.goal = '';
    b.hid = 0;
    b.coverOff = G.time + rr(3, 6);
  } else if (L.cover && near && dry(p) && G.time > b.coverOff) {
    if (place(p, b, foe, true)) {
      return;
    }
    b.coverOff = G.time + 1.5;
  }
  if (!over && b.goal && b.goal != 'hunt' && b.goal != 'rough' && b.goal != 'hide') {
    return;
  }
  const g = R?.golden;
  if (g?.state == 'ground' && G.time > b.goldOff && g.p.distanceTo(p.p) < 15 + b.greed * 30) {
    // not everybody runs for it every time, that leaves room for people
    if (Math.random() < 0.25 + b.greed * 0.3 + S.skill * 0.3) {
      return aimFor(p, b, 'gold', g.p.x, g.p.y, g.p.z, 3);
    }
    b.goldOff = G.time + rr(5, 9);
  }
  const up = powerFor(p, (near ? 12 : 20 + b.greed * 20) * L.ups);
  if (up) {
    return aimFor(p, b, 'crate', up.x, up.y, up.z, 4);
  }
  let crate = null,
    cd = near ? 9 : 14 + b.greed * 22;
  if (R?.crates) {
    for (const c of R.crates.values()) {
      const l = Math.hypot(c.x - p.p.x, c.z - p.p.z) + Math.abs(c.y - p.p.y) * 0.5;
      if (c.y - p.p.y < 14 && l < cd) {
        cd = l;
        crate = c;
      }
    }
  }
  if (crate) {
    return aimFor(p, b, 'crate', crate.x, S.W.ground(crate.x, crate.z, 200), crate.z, 4);
  }
  if (!near && G.vehicles?.drive && G.time > b.rideOff && ck != 'lava') {
    b.rideOff = G.time + rr(4, 9);
    if (Math.random() < b.drives * 0.7 && !G.vehicles.list.some((v) => G.players.get(v.driver)?.bot)) {
      for (const v of G.vehicles.list) {
        if (!v.driver && !v.dead && Math.hypot(v.p.x - p.p.x, v.p.z - p.p.z) < 18 && Math.abs(v.p.y - p.p.y) < 8) {
          return aimFor(p, b, 'car', v.p.x, v.p.y, v.p.z, 6);
        }
      }
    }
  }
  if (foe && !spare(foe) && G.powers?.hidden(foe) && d > 8) {
    const at = b.was?.get(foe.id);
    if (at && flat(at, p.p) > 2) {
      if (b.goal != 'rough' || over) {
        aimFor(p, b, 'rough', at.x, at.y, at.z, 2.5);
      }
      return;
    }
    b.was?.delete(foe.id);
  } else if (foe && !spare(foe)) {
    // not through walls: of somebody not seen lately they only have a rough idea. The Golden Banana is on show
    if (foe.golden || G.time - (b.seen.get(foe.id) ?? -99) < 2 * L.memory) {
      return aimFor(p, b, 'hunt', foe.p.x, foe.p.y, foe.p.z, rr(1, 1.8));
    }
    if (b.goal != 'rough' || over) {
      aimFor(p, b, 'rough', foe.p.x + rr(-9, 9), foe.p.y, foe.p.z + rr(-9, 9), rr(2, 3.5));
    }
    return;
  }
  if (over || !b.goal) {
    wander(p, b, 'roam', (n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.3 + n.y * 0.5, 7);
  }
}
