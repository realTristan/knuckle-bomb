// What a bot can see (line of sight, weather, behind its back) and whom it picks. It never knows where somebody is that it
// has not seen, beyond a rough idea.
import { G, rr } from '../core.ts';
import { A, B, S, brains, smart } from './state.ts';
import { level } from './table.ts';

// one line of sight check
export function sees(p, q) {
  A.copy(p.p).y += p.eye * p.scale;
  B.copy(q.p).y += 1.6 * q.scale;
  B.sub(A);
  const d = B.length();
  if (d < 1) {
    return true;
  }
  S.ray++;
  return !S.W.ray(A, B.multiplyScalar(1 / d), d - 0.7);
}

// the players, and the decoy balloons of others, which they take for players (guns/h.js)
function withDecoys(p) {
  const l = [...G.players.values()];
  for (const q of G.extra) {
    if (q.decoy && q.by !== p.id) {
      l.push(q as any);
    }
  }
  return l;
}

/** Update what this bot has seen: its target each time, everybody else in turn. */
export function look(p, b) {
  // the target every time, everybody else in turn
  const list = withDecoys(p);
  for (let n = 0; n < 2; n++) {
    const q = n ? list[b.scan++ % list.length] : G.target(b.target);
    if (!q || q === p || !q.alive || q.dummy || (n && q.id == b.target)) {
      continue;
    }
    const dx = q.p.x - p.p.x,
      dz = q.p.z - p.p.z,
      d = Math.hypot(dx, dz) || 1;
    if (d > 8 && G.powers?.hidden(q)) {
      continue;
    }
    // night, rain and fog shorten how far they see, unless they were just hurt by that one
    if (d > (G.weather?.sight ?? 1e9) && !(b.hurtBy == q.id && G.time - b.hurtT < 2)) {
      continue;
    }
    const front = (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / d;
    // behind the back they only notice what is close or has hurt them
    if (n && front < -0.1 && d > 9 && !(b.hurtBy == q.id && G.time - b.hurtT < 3 * level().memory)) {
      continue;
    }
    if (sees(p, q)) {
      b.seen.set(q.id, G.time);
      (b.was ||= new Map()).set(q.id, q.p.clone());
    }
  }
}

// how much more a foe counts when it was seen a moment ago
function freshness(ago: number, L) {
  if (ago < 0.7) {
    return 70;
  }
  return ago < 4 * L.memory ? 20 : 0;
}

/** Pick the foe by distance, sight, who hurt it and how many others are on it. */
export function choose(p, b) {
  let best = null,
    top = -1e9;
  const L = level();
  for (const q of withDecoys(p)) {
    if (q === p || !q.alive || q.dummy || !G.variants.foe(p, (q.decoy && G.players.get(q.by)) || q)) {
      continue;
    }
    const d = p.p.distanceTo(q.p),
      ago = G.time - (b.seen.get(q.id) ?? -99);
    let s = -d * 1.5 + freshness(ago, L);
    if (q.golden) {
      s += 55;
    }
    if (q.crown) {
      s += 10 + b.brave * 8;
    }
    if (b.hurtBy == q.id && G.time - b.hurtT < 4) {
      s += 22;
    }
    if (p.nemesis == q.id) {
      s += 8;
    }
    if (q.id == b.target) {
      s += 16;
    }
    if (q.safe > G.time) {
      s -= 50;
    }
    if (!q.bot) {
      // never everybody on the same person
      let on = 0;
      for (const [id, o] of brains) {
        if (id != p.id && o.target == q.id) {
          on++;
        }
      }
      s -= on * 17;
    }
    if (s > top) {
      top = s;
      best = q;
    }
  }
  const id = best?.id ?? null;
  if (id == b.target) {
    return best;
  }
  b.target = id;
  b.track = 0;
  b.react = G.time + (rr(0.25, 0.45) + (1 - smart(b)) * 0.12) * L.react;
  b.burst = 0;
  return best;
}

// duel: fight in the open for a while, go behind something to reload or when it hurts, then peek out again
export function blocked(n, foe) {
  A.copy(foe.p).y += foe.eye * foe.scale;
  B.set(n.x, n.y + 1.5, n.z).sub(A);
  const d = B.length();
  S.ray++;
  return d > 1 && !!S.W.ray(A, B.multiplyScalar(1 / d), d - 0.5);
}
