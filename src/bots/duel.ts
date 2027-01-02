// One against one: fight in the open a while, go behind something, peek again.
import { clamp, G, pick, rr } from '../core.ts';
import { S, visible, dry, smart } from './state.ts';
import { blocked } from './sight.ts';
import { aimFor, wander } from './goals.ts';
import { level, THINK } from './table.ts';

/** Pick a spot near p that is hidden from the foe (hide) or sees it; false when none was found. */
export function place(p, b, foe, hide) {
  const want = clamp((G.weapons.defs?.[p.w]?.range || 20) * 0.42, 5, 15);
  let best = null,
    top = -1e9;
  for (let i = 0, n = 0; i < 40 && n < 10; i++) {
    const q = pick<any>(S.nav.open),
      l = Math.hypot(q.x - p.p.x, q.z - p.p.z);
    if (l > 13 || l < 1.5 || Math.abs(q.y - p.p.y) > 4) {
      continue;
    }
    n++;
    const d = Math.hypot(q.x - foe.p.x, q.z - foe.p.z),
      s = -l - Math.abs(d - want) * (hide ? 0.25 : 0.7) - (d < 4 ? 8 : 0);
    if (s > top && blocked(q, foe) == hide) {
      top = s;
      best = q;
    }
  }
  if (!best) {
    return false;
  }
  aimFor(p, b, hide ? 'cover' : 'peek', best.x, best.y, best.z, hide ? 3 : 2.5);
  b.hid = 0;
  return true;
}

/** The duel version of goals.decide: open fight, cover, peek. */
export function tactics(p, b, foe) {
  if (!foe) {
    b.hid = 0;
    if (G.time > b.goalT || !b.goal) {
      wander(p, b, 'roam', (n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) * 0.3, 4);
    }
    return;
  }
  const L = level(),
    see = visible(b, foe.id, 0.25),
    empty = dry(p);
  b.open = see ? b.open + THINK : Math.max(0, b.open - THINK * 0.5);
  if (see) {
    b.unseen = 0;
  } else if ((b.unseen += THINK) > 0.7) {
    b.lost = true;
  }
  // everybody needs a moment when somebody comes around a corner
  if (see && b.lost) {
    b.lost = false;
    b.react = G.time + (rr(0.24, 0.42) + (1 - smart(b)) * 0.2) * L.react;
    b.track *= 0.3;
    b.burst = 0;
  }
  const late = G.time - b.from > 50; // time runs out, so go and get it
  if (b.goal == 'cover') {
    if (!b.hid && G.time < b.goalT) {
      return;
    }
    // found behind it: stay no longer
    const found = see && G.time - b.hidAt > 0.55;
    if (b.hid && !found && !late && (empty || G.time < b.hid)) {
      return;
    }
    b.hid = b.open = 0;
    b.coverOff = G.time + rr(2.5, 5);
    b.nerve = rr(1.8, 4);
    b.goal = '';
  } else if (
    see &&
    !late &&
    G.time > b.coverOff &&
    (empty || b.open > b.nerve || (G.time - b.hurtT < 0.4 && p.hp < foe.hp - 20))
  ) {
    if (place(p, b, foe, true)) {
      return;
    }
    b.coverOff = G.time + 1.5;
  }
  if (see) {
    if (b.goal != 'hunt' || G.time > b.goalT) {
      aimFor(p, b, 'hunt', foe.p.x, foe.p.y, foe.p.z, 1);
    }
    return;
  }
  if (b.goal && G.time < b.goalT) {
    return;
  }
  if (b.unseen < 4 * L.memory && Math.random() < 0.6 && place(p, b, foe, false)) {
    return;
  }
  // no peeking through walls: only a rough idea where the other one is
  const e = Math.min(6, 1 + b.unseen);
  aimFor(p, b, 'hunt', foe.p.x + rr(-e, e), foe.p.y, foe.p.z + rr(-e, e), rr(1.2, 2));
}
