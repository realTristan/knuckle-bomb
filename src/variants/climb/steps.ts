// The order of guns (same on every page from the seed) and, host only, who goes up or down (`cstep`).
import {
  X,
  FEEL,
  G,
  PATTERN,
  LAST,
  stepOf,
  count,
  dry,
  HOOK,
  TOP,
  LEADS,
  bestStep,
  FAR,
  DRY,
  here,
  LATE,
} from './state.ts';

// The guns of this match, the same on every page from the seed
export function draft(seed) {
  const r = X.rng(seed),
    left: Record<string, string[]> = {};
  for (const k in FEEL) {
    left[k] = FEEL[k].filter((w) => G.weapons.defs?.[w]);
  }
  const out = [];
  for (const f of PATTERN) {
    const l = left[f].length ? left[f] : Object.values(left).find((q) => q.length);
    if (l) {
      out.push(l.splice((r() * l.length) | 0, 1)[0]);
    }
  }
  out.push(LAST);
  return out;
}
// Who is furthest; ties go to me
export function leader() {
  let best = null,
    top = -1;
  for (const p of X.people()) {
    const n = stepOf(p.id);
    if (n > top || (n == top && p.id == G.me)) {
      top = n;
      best = p;
    }
  }
  return best;
}

// ---------- host ----------
export function move(a, n, k, b?) {
  n = count(n);
  if (n != stepOf(a)) {
    X.send('cstep', { a, n, k, b });
  }
}
// a splat climbs. Far behind, or taking down the one in front, climbs two
export function gain(id, victim, w) {
  const at = stepOf(id),
    v = stepOf(victim);
  dry.delete(id);
  // only the hook itself wins, not a rocket that was still flying
  if (at >= HOOK) {
    if (w == LAST || w == 'fall') {
      move(id, TOP, 'win');
    }
    return;
  }
  const down = v >= LEADS && v > bestStep(victim),
    far = bestStep(id) - at >= FAR;
  let why = far ? 'double' : 'splat';
  if (down) {
    why = 'leader';
  }
  move(id, Math.min(HOOK, at + (down || far ? 2 : 1)), why);
}
// splatted over and over and far behind: have one for free
export function pity(id) {
  const n = (dry.get(id) || 0) + 1;
  dry.set(id, n);
  if (n < DRY || bestStep(id) - stepOf(id) < 3) {
    return;
  }
  dry.delete(id);
  move(id, stepOf(id) + 1, 'pity');
}
// who joins late starts just behind the middle of the field, not at the bottom
export function catchUp(p) {
  if (here.has(p.id)) {
    return;
  }
  here.add(p.id);
  if (!X.host || G.time < LATE || stepOf(p.id)) {
    return;
  }
  const others = X.people()
    .filter((q) => q !== p)
    .map((q) => stepOf(q.id))
    .sort((a, b) => a - b);
  if (others.length) {
    move(p.id, others[others.length >> 1] - 1, 'late');
  }
}
