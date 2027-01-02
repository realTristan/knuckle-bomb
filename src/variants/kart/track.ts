// The track: its shape, which halves break when, where a point is on it, and the surface the buggies drive on (G.surface).
import { clamp, V } from '../../core.ts';
import { X, G, TAU, CP, WIDE, CELL, S } from './state.ts';
import { drive, fence } from './drive.ts';

// ---------- the track ----------
// a loop that goes twice round the middle and crosses itself once, on a bridge
export function shape() {
  const r = X.rng(X.seed),
    b = G.world.bounds,
    ax = b.x - 6,
    az = b.z - 6,
    a = r() * TAU,
    c = r() * TAU,
    way = r() < 0.5 ? -1 : 1;
  // well over everything one can stand on where the map starts people
  const high = clamp(Math.max(...G.world.spawns.map((q) => q.y)) + 14, 26, 46);
  const fine = [];
  let len = 0;
  for (let i = 0; i <= 900; i++) {
    const t = (i / 900) * TAU * 2,
      k = 0.74 + 0.24 * Math.cos(t / 2) + 0.06 * Math.sin(3 * t + a);
    const q = {
      x: ax * k * Math.cos(t * way),
      y: high + 5 + 4.2 * Math.sin(t / 2) + 0.8 * Math.sin(3 * t + c),
      z: az * k * Math.sin(t * way),
      at: 0,
    };
    if (i) {
      len += Math.hypot(q.x - fine[i - 1].x, q.z - fine[i - 1].z);
    }
    q.at = len;
    fine.push(q);
  }
  const N = Math.max(60, Math.round(len / 3.5 / CP) * CP),
    pts = [];
  for (let i = 0, j = 0; i < N; i++) {
    const at = (len * i) / N;
    while (fine[j + 1].at < at) {
      j++;
    }
    const p = fine[j],
      q = fine[j + 1],
      k = (at - p.at) / (q.at - p.at || 1);
    pts.push(V(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k));
  }
  // what never breaks (a crane, a mast) can not be cleared off the road, so the whole track goes over it.
  // Only hard blocks count, so every page and every late joiner gets the same answer
  const blocked = (up) =>
    pts.some((p, i) => {
      const q = pts[(i + 1) % N],
        l = Math.hypot(q.x - p.x, q.z - p.z) || 1,
        sx = -(q.z - p.z) / l,
        sz = (q.x - p.x) / l;
      for (let s = -WIDE; s <= WIDE; s += WIDE / 2) {
        const x = p.x + sx * s,
          z = p.z + sz * s;
        if (Math.abs(x) >= b.x || Math.abs(z) >= b.z) {
          continue;
        }
        for (const dy of [0.5, 2, 3.5, 5]) {
          if (G.world.solid(x, p.y + up + dy, z) && G.world.hard?.(x, p.y + up + dy, z)) {
            return true;
          }
        }
      }
      return false;
    });
  let up = 0;
  while (up < 24 && blocked(up)) {
    up += 3;
  }
  // nowhere free at all (a roofed map): better where it was than far up
  if (up && up < 24) {
    for (const p of pts) {
      p.y += up;
    }
  } else {
    up = 0;
  }
  const seg = pts.map((p, i) => {
    const q = pts[(i + 1) % N],
      dx = q.x - p.x,
      dz = q.z - p.z,
      l = Math.hypot(dx, dz);
    return {
      p,
      q,
      l,
      dx: dx / l,
      dz: dz / l,
      yaw: Math.atan2(-dx, -dz),
      mid: V().addVectors(p, q).multiplyScalar(0.5),
      side: V(-dz / l, 0, dx / l),
    };
  });
  const grid = new Map();
  seg.forEach((s, i) => {
    const m = WIDE + 1.5;
    for (
      let x = Math.floor((Math.min(s.p.x, s.q.x) - m) / CELL);
      x <= Math.floor((Math.max(s.p.x, s.q.x) + m) / CELL);
      x++
    ) {
      for (
        let z = Math.floor((Math.min(s.p.z, s.q.z) - m) / CELL);
        z <= Math.floor((Math.max(s.p.z, s.q.z) + m) / CELL);
        z++
      ) {
        const key = x * 1000 + z;
        if (!grid.has(key)) {
          grid.set(key, []);
        }
        grid.get(key).push(i);
      }
    }
  });
  const pads = [0.12, 0.37, 0.62, 0.87].map((k) => Math.round(N * k)),
    rows = [0.25, 0.5, 0.75].map((k) => Math.round(N * k));
  return { N, seg, grid, pads, rows, holes: breaks(r, N, pads, rows), high: high + up };
}
// what goes at the second and at the last lap. keep 0: the whole width for two pieces, with a ramp before it.
// keep 1 or 2: one half for three pieces, the other stays. Never near the start, a pad, a box or another hole
function breaks(r, N, pads, rows) {
  const free = [],
    holes = [],
    taken = [...pads, ...rows];
  for (let i = 12; i < N - 12; i++) {
    free.push(i);
  }
  for (let i = free.length; --i > 0;) {
    const j = (r() * (i + 1)) | 0;
    [free[i], free[j]] = [free[j], free[i]];
  }
  return [
    [0, 1, 1, 1],
    [0, 0, 1, 1, 1],
  ].map((wants) => {
    const out = [];
    for (const want of wants) {
      // no pad or box in the hole, and four whole pieces between two holes
      const len = want ? 3 : 2,
        i = free.find(
          (i) =>
            !taken.some((j) => j >= i && j < i + len) && holes.every((h) => i + len + 4 <= h.i || h.i + h.len + 4 <= i),
        );
      if (i == null) {
        break;
      }
      holes.push({ i, len });
      out.push({ i, len, keep: want && (r() < 0.5 ? 1 : 2) });
    }
    return out;
  });
}
// the piece under a place: its number, how far to the side, how far past its ends, and the height there
const hit = { i: 0, s: 0, t: 0, y: 0, past: 0, d: 0 };
// Where a point is next to one piece of track
export function measure(i, x, z) {
  const s = S.seg[i],
    ax = x - s.p.x,
    az = z - s.p.z,
    t = (ax * s.dx + az * s.dz) / s.l;
  hit.i = i;
  hit.t = t;
  hit.s = ax * s.side.x + az * s.side.z;
  hit.past = Math.max(0, -t, t - 1) * s.l;
  hit.y = s.p.y + (s.q.y - s.p.y) * clamp(t, 0, 1);
  return hit;
}
// A piece number kept within the lap
export const mod = (i) => ((i % S.N) + S.N) % S.N;
// the piece nearest to a place, looked for only around `from`: where the loop crosses itself this never jumps
export function locate(x, z, from) {
  let best = from,
    d = 1e9;
  for (let k = -4; k <= 6; k++) {
    const i = mod(from + k),
      h = measure(i, x, z),
      q = h.past * h.past + Math.max(0, Math.abs(h.s) - WIDE) ** 2 + h.s * h.s * 0.01;
    if (q < d) {
      d = q;
      best = i;
    }
  }
  return measure(best, x, z);
}
// is there deck under this spot of this piece. The wheels still hold a little way over a missing half
export const solid = (h) => !!(S.mask[h.i] & (h.s < 0 ? 1 : 2)) || (!!S.mask[h.i] && Math.abs(h.s) < 0.7);
// highest deck at or below y, for the camera and for karts that other pages drive. Where two pieces meet,
// the one the place is really over counts, so the height runs smoothly
export function ground(x, z, y = 99) {
  const l = S.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL));
  let best = 0,
    past = 1e9;
  if (l) {
    for (const i of l) {
      const h = measure(i, x, z);
      if (h.t < -0.2 || h.t > 1.2 || Math.abs(h.s) > WIDE || !solid(h) || h.y > y + 0.05 || h.y < best - 2.5) {
        continue;
      }
      if (h.y > best + 2.5 || h.past < past - 0.01 || (h.past <= past + 0.01 && h.y > best)) {
        best = h.y;
        past = h.past;
      }
    }
  }
  return best;
}
// What js/vehicles asks for ground and walls while a race runs
export function surface() {
  const b = G.world.bounds;
  return {
    // our own driving, and no wrecks: only items knock a kart about
    tough: true,
    drive,
    fence,
    // what the keys do here, for the panel of the ride (src/ui.ts)
    keys: [
      [['fwd', 'left', 'back', 'right'], 'Drive'],
      [['jump', 'slide'], 'Drift'],
      [['fire'], 'Use item'],
    ],
    pads: [],
    map: { bx: b.x + 6, bz: b.z + 6, deep: 0, sea: null },
    ground,
    float: ground,
    solid: () => false,
    slick: () => false,
    hazard: () => '',
    ray: () => null,
  };
}
