// Host only: repairing and breaking wall blocks, from bullets (onShot) and explosions (blastAt).
import { V, clamp } from '../../core.ts';
import { G, flat, wall, N, tell, made, X, isPos, base, HP } from './state.ts';

// a wall block may not grow inside somebody
function taken(c) {
  for (const p of G.players.values()) {
    if (p.alive && flat(p.p, c) < p.r + 0.6 && p.p.y < c.y + 0.5 && p.p.y + p.h > c.y - 0.5) {
      return true;
    }
  }
  return false;
}
// Host: puts a number of wall blocks back, never inside somebody
export function fix(t, count) {
  const w = wall[t];
  let mask = w.mask;
  for (let i = 0; i < N && count > 0; i++) {
    // bottom row first
    const k = i < N / 2 ? i * 2 : (i - N / 2) * 2 + 1,
      c = w.cells[k];
    if (!c || mask & (2 ** k) || taken(c)) {
      continue;
    }
    mask += 2 ** k;
    count--;
  }
  if (mask !== w.mask) {
    tell(t, mask);
  }
}
// Whether a wall has a hole
export const missing = (t) => {
  const w = wall[t];
  for (let i = 0; i < N; i++) {
    if (w.cells[i] && !(w.mask & (2 ** i))) {
      return true;
    }
  }
  return false;
};
function hurtBlocks(t, list, dmg) {
  const w = wall[t];
  let mask = w.mask;
  for (let i of list) {
    // a column comes down from the top, nothing hangs in the air
    if (!(i & 1) && mask & (2 ** (i + 1))) {
      i++;
    }
    if (mask & (2 ** i) && (w.hp[i] -= dmg) <= 0) {
      mask -= 2 ** i;
    }
  }
  if (mask !== w.mask) {
    tell(t, mask);
  }
}
// a bullet of anybody. Where it meets the first block of a wall, if nothing is in between
export function onShot(d) {
  if (!made || !X.host || !isPos(d.o) || !isPos(d.d) || typeof d.x === 'string') {
    return;
  }
  const D = G.weapons.defs?.[d.w];
  if (!D) {
    return;
  }
  let bt = -1,
    bi = -1,
    best = Math.min(D.range || 40, 80);
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < N; i++) {
      const c = wall[t].cells[i];
      if (!c || !(wall[t].mask & (2 ** i))) {
        continue;
      }
      let lo = 0,
        hi = best;
      for (let a = 0; a < 3; a++) {
        const o = d.o[a],
          v = d.d[a] || 1e-9,
          m = c.getComponent(a),
          u = (m - 0.52 - o) / v,
          q = (m + 0.52 - o) / v;
        lo = Math.max(lo, Math.min(u, q));
        hi = Math.min(hi, Math.max(u, q));
      }
      if (lo < hi && lo < best) {
        best = lo;
        bt = t;
        bi = i;
      }
    }
  }
  if (bt < 0) {
    return;
  }
  const h = G.world.ray(V(...d.o), V(...d.d).normalize(), best);
  if (h && h.t < best - 0.7) {
    return;
  }
  hurtBlocks(bt, [bi], D.batch ? clamp(d.x | 0, 1, 4) : 2);
}
// Host: explosions eat wall blocks
export function blastAt(a, r) {
  if (!made || !X.host || !isPos(a) || !(r > 0)) {
    return;
  }
  for (let t = 0; t < 2; t++) {
    if (Math.hypot(a[0] - base[t].x, a[2] - base[t].z) > r + 6) {
      continue;
    }
    const list = [];
    wall[t].cells.forEach((c, i) => {
      if (c && Math.hypot(c.x - a[0], c.y - a[1], c.z - a[2]) < r * 0.8 + 0.5) {
        list.push(i);
      }
    });
    hurtBlocks(t, list, HP);
  }
}
