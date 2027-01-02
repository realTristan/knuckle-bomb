// Places on whatever map is loaded: team ends, open spots, the middle of a roof, the highest tower, a seeded random.
// Every page must get the same answer from the same map and seed, so no Math.random in here.
// Careful: sidesOf() is remembered for the whole match (homes), cleared in reset().
import { V } from '../../core.ts';
import { G } from './state.ts';

// ---------- places ----------
export let homes = null;
export const setHomes = (v: any) => (homes = v);
// The two ends of the map as lists of spawns
export function sidesOf() {
  if (homes) {
    return homes;
  }
  const s = G.world.spawns.map((q) => V(q.x, q.y, q.z)),
    size = (k) => Math.max(...s.map((q) => q[k])) - Math.min(...s.map((q) => q[k]));
  const k = size('x') >= size('z') ? 'x' : 'z';
  s.sort((a, b) => a[k] - b[k]);
  const h = Math.max(1, Math.floor(s.length / 2));
  return (homes = [s.slice(0, h), s.length > 1 ? s.slice(-h) : s]);
}
// the place at the far end of the own half
export const side = (t) => {
  const half = sidesOf()[t ? 1 : 0];
  return half.at(t ? -1 : 0).clone();
};
// A spawn dropped onto the ground
export const place = (q) => V(q.x, G.world.ground(q.x, q.z, (q.y ?? 0) + 1), q.z);
// Open, crate, high or middle places
export function spot(kind = 'open') {
  const W = G.world,
    l = kind == 'crate' ? W.crates : W.spawns,
    out = l
      .filter(Boolean)
      .map(place)
      .filter((q) => isFinite(q.y) && !W.hazard?.(q.x, q.y, q.z, G.time));
  if (!out.length) {
    out.push(...W.spawns.map((q) => V(q.x, q.y, q.z)));
  }
  if (kind == 'high') {
    out.sort((a, b) => b.y - a.y);
  }
  if (kind == 'mid') {
    out.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  }
  return out;
}
// the middle of the roof that q lies on. A raised edge, a hut or a stairwell belongs to the roof, and y is the height most
// of it has. room is how far the edge is, 0 for a place as big as a street
export function centre(q, again = true) {
  const W = G.world,
    MOST = 1200,
    key = (x, z) => x + ',' + z,
    at = (x, z) => W.ground(q.x + x, q.z + z, 60),
    near = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
  const shape = new Map([[key(0, 0), [0, 0, q.y]]]);
  let edge = [[0, 0, q.y]],
    lo = [0, 0],
    hi = [0, 0];
  while (edge.length && shape.size < MOST) {
    const on = [];
    for (const [x, z, y] of edge) {
      for (const [a, b] of near) {
        const k = key(x + a, z + b),
          h = at(x + a, z + b);
        if (shape.has(k) || Math.abs(h - y) > 1.1 || Math.abs(h - q.y) > 3.1) {
          continue;
        }
        const e = [x + a, z + b, h];
        shape.set(k, e);
        on.push(e);
        lo = [Math.min(lo[0], e[0]), Math.min(lo[1], e[1])];
        hi = [Math.max(hi[0], e[0]), Math.max(hi[1], e[1])];
      }
    }
    edge = on;
  }
  if (shape.size >= MOST) {
    return Object.assign(q.clone(), { room: 0 });
  }
  // a small cap in the middle of a wider roof: the wider one is the place
  const round = [
    [lo[0] - 1, 0],
    [hi[0] + 1, 0],
    [0, lo[1] - 1],
    [0, hi[1] + 1],
  ]
    .map(([x, z]) => [x, z, at(x, z)])
    .sort((a, b) => b[2] - a[2]);
  if (again && Math.min(hi[0] - lo[0], hi[1] - lo[1]) < 6 && round[2][2] > q.y - 5) {
    const [x, z, y] = round[0],
      w = centre(V(q.x + x, y, q.z + z), false);
    if (w.room > 3) {
      return w;
    }
  }
  // what can not be reached from outside without crossing the roof is part of it
  const out = new Set(),
    todo = [[lo[0] - 1, lo[1] - 1]];
  while (todo.length) {
    const [x, z] = todo.pop(),
      k = key(x, z);
    if (x < lo[0] - 1 || z < lo[1] - 1 || x > hi[0] + 1 || z > hi[1] + 1 || out.has(k) || shape.has(k)) {
      continue;
    }
    out.add(k);
    for (const [a, b] of near) {
      todo.push([x + a, z + b]);
    }
  }
  for (let x = lo[0]; x <= hi[0]; x++) {
    for (let z = lo[1]; z <= hi[1]; z++) {
      const k = key(x, z);
      if (!out.has(k) && !shape.has(k)) {
        shape.set(k, [x, z, at(x, z)]);
      }
    }
  }
  const cells = [...shape.values()];
  const usual = (list) => {
    const many = new Map();
    for (const e of list) {
      const h = Math.round(e[2]);
      many.set(h, (many.get(h) || 0) + 1);
    }
    return [...many].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  };
  const y = usual(cells);
  const mx = cells.reduce((s, e) => s + e[0], 0) / cells.length,
    mz = cells.reduce((s, e) => s + e[1], 0) / cells.length;
  const firm = (x, z) => {
    const e = shape.get(key(x, z));
    return !!e && e[2] > y - 0.6;
  };
  const wide = (x, z) => {
    let r = 1;
    while (
      r < 12 &&
      [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [r * 0.7, r * 0.7],
        [r * 0.7, -r * 0.7],
        [-r * 0.7, r * 0.7],
        [-r * 0.7, -r * 0.7],
      ].every(([a, b]) => shape.has(key(x + Math.round(a), z + Math.round(b))))
    ) {
      r++;
    }
    return r;
  };
  // near the middle, and with floor under most of the circle
  let best = cells[0],
    room = 0,
    top = -1e9;
  for (const e of cells) {
    if (!firm(e[0], e[1])) {
      continue;
    }
    let n = 0,
      all = 0;
    for (let a = -3; a <= 3; a++) {
      for (let b = -3; b <= 3; b++) {
        if (a * a + b * b < 12) {
          all++;
          if (firm(e[0] + a, e[1] + b)) {
            n++;
          }
        }
      }
    }
    const r = wide(e[0], e[1]),
      s = Math.min(r, 5) - Math.hypot(e[0] - mx, e[1] - mz) + Math.min(n / all, 0.7) * 14;
    if (s > top) {
      top = s;
      best = e;
      room = r;
    }
  }
  // on a plain roof the exact middle, also between two blocks
  const exact = Math.hypot(best[0] - mx, best[1] - mz) < 1.1 && firm(Math.floor(mx + 0.5), Math.floor(mz + 0.5));
  const here = usual(cells.filter((e) => Math.hypot(e[0] - best[0], e[1] - best[1]) < 3.4));
  return Object.assign(
    V(Math.floor(q.x) + 0.5 + (exact ? mx : best[0]), here, Math.floor(q.z) + 0.5 + (exact ? mz : best[1])),
    { room },
  );
}
// The highest roof worth standing on
export function tower() {
  const W = G.world,
    B = W.bounds;
  let best = null;
  for (let x = -B.x + 5; x < B.x - 4; x += 2) {
    for (let z = -B.z + 5; z < B.z - 4; z += 2) {
      const y = W.ground(x, z, 60);
      if (
        isFinite(y) &&
        y < 45 &&
        (!best || y > best.y + 0.2) &&
        Math.abs(W.ground(x + 1, z, 60) - y) < 0.6 &&
        Math.abs(W.ground(x, z + 1, 60) - y) < 0.6
      ) {
        best = V(x, y, z);
      }
    }
  }
  return best ? centre(best) : spot('high')[0];
}
// The same random numbers on every page
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
