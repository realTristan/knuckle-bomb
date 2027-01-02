// Small and Medium rooms: pulls the border in, drops what lies outside (spawns, crates, props, pads ...), moves vehicles
// inside and finds new spawns. world.ts calls shrink() after a map is rewound, and restores the KEPT keys first.
// Every screen does it and must get the same answer, so nothing random in here.
// Careful: a new kind of placed thing on a map has to be added to KEPT and to the list filtered in shrink.

import type { Spot } from '../types/world.ts';
import { V, clamp } from '../core.ts';
import { floorAt } from './collide.ts';
import { M, world } from '../world.ts';
import { gridAt } from './grid.ts';

// Small and Medium pull the border in. What lies outside stays as scenery, and nobody starts or finds anything there
export const SIZES = { s: 0.56, m: 0.78 },
  KEPT = ['bx', 'bz', 'spawns', 'crates', 'spots', 'props', 'lairs', 'things', 'pads', 'hides', 'lanes'];
// the border goes where it cuts the fewest blocks, at most 4 m from where it would be
function clearLine(want, across, cell) {
  let best = want,
    least = Infinity;
  for (const step of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const at = want + step;
    let cut = 0;
    for (const side of [-at, at]) {
      for (let u = -across; u < across; u++) {
        for (let y = 0; y < 6; y++) {
          if (cell(side - 1, y, u) && cell(side, y, u)) {
            cut++;
          }
        }
      }
    }
    if (cut < least) {
      least = cut;
      best = at;
    }
  }
  return best;
}
// the nearest flat place inside the border with room for each of these vehicles
function moveIn(m, list, inside) {
  const out: Record<string, any> = {},
    taken = Object.entries(m.spots)
      .filter(([n, q]) => /^(buggy|tank|chopper)\d*$/.test(n) && inside(q))
      .map((e) => e[1] as Spot);
  for (const [n, q] of list) {
    let best = null,
      near = Infinity;
    for (let x = 4 - m.bx; x <= m.bx - 4; x += 2) {
      for (let z = 4 - m.bz; z <= m.bz - 4; z += 2) {
        const d = Math.hypot(x - q.x, z - q.z);
        if (
          d >= near ||
          taken.some((o) => Math.hypot(o.x - x, o.z - z) < 6) ||
          m.props?.some((o) => Math.hypot(o.x - x, o.z - z) < 3) ||
          m.spawns.some((o) => Math.hypot(o.x - x, o.z - z) < 3)
        ) {
          continue;
        }
        const y = floorAt(x, z, q.y + 1.5);
        if (
          y < (m.deep || 0) ||
          m.hazard?.(x, y, z) ||
          !world.free(V(x, y + 0.02, z), 2.4, 3.8) ||
          [
            [2, 0],
            [-2, 0],
            [0, 2],
            [0, -2],
          ].some(([a, b]) => Math.abs(floorAt(x + a, z + b, y + 1) - y) > 0.6)
        ) {
          continue;
        }
        near = d;
        best = V(x, y, z);
      }
    }
    if (best) {
      best.yaw = q.yaw;
      out[n] = best;
      taken.push(best);
    }
  }
  return out;
}
/** Makes the map in use smaller by factor k, see the file header. */
export function shrink(k) {
  // a map with a machine far out says how small it may get: minX, minZ
  const m = M,
    line = (full, least, across, cell) =>
      Math.min(full, Math.max(least, clearLine(Math.max(Math.min(24, full), Math.round(full * k)), across, cell)));
  const bx = line(m.bx, m.minX || 0, m.bz, (a, y, u) => gridAt(m, a, y, u)),
    bz = line(m.bz, m.minZ || 0, m.bx, (a, y, u) => gridAt(m, u, y, a));
  m.bx = bx;
  m.bz = bz;
  const inside = (p) => Math.abs(p.x) < m.bx - 1.5 && Math.abs(p.z) < m.bz - 1.5,
    near = (q) => (q.a && q.b ? inside(q.a) && inside(q.b) : inside(q.p || q));
  const starts = m.spawns,
    high = Math.max(...starts.map((p) => p.y)) + 0.5;
  for (const n of ['spawns', 'crates', 'props', 'lairs', 'things', 'pads', 'hides']) {
    if (m[n]) {
      m[n] = m[n].filter(near);
    }
  }
  // boats keep to rounds inside the border
  if (m.lanes) {
    m.lanes =
      m.shortLanes?.(bx, bz) ||
      m.lanes.map((l) => l.map(([x, z]) => [clamp(x, 5 - bx, bx - 5), clamp(z, 5 - bz, bz - 5)]));
  }
  // a car left outside the border moves in instead of going away
  const cars = moveIn(
    m,
    Object.entries(m.spots).filter(([n, q]) => /^(buggy|tank|chopper)\d*$/.test(n) && !inside(q)),
    inside,
  );
  m.spots = Object.fromEntries(
    Object.entries(m.spots)
      .map(([n, q]) => {
        let choice3;
        if (Array.isArray(q)) {
          choice3 = q.filter(near);
        } else if (near(q)) {
          choice3 = q;
        } else {
          choice3 = null;
        }
        return [n, choice3];
      })
      .filter((e) => e[1]),
  );
  Object.assign(m.spots, cars);
  // open places under the sky, the same on every page
  const open = [];
  for (let x = 2.5 - m.bx; x < m.bx - 2; x += 2) {
    for (let z = 2.5 - m.bz; z < m.bz - 2; z += 2) {
      const y = floorAt(x, z, m.roof ? high : 90),
        p = V(x, y + 0.02, z);
      if (
        y <= high &&
        y >= (m.deep || 0) &&
        !m.hazard?.(x, y, z) &&
        world.free(p, 1.2, 3) &&
        [
          [1.5, 0],
          [-1.5, 0],
          [0, 1.5],
          [0, -1.5],
        ].every(([a, b]) => Math.abs(floorAt(x + a, z + b, y + 1) - y) < 0.6)
      ) {
        open.push(p);
      }
    }
  }
  const more = (l, n) => {
    l = l.slice();
    while (l.length < n && open.length) {
      let best = null,
        far = 3;
      for (const p of open) {
        const d = Math.min(99 - Math.hypot(p.x, p.z), ...l.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
        if (d > far) {
          far = d;
          best = p;
        }
      }
      if (!best) {
        break;
      }
      l.push(best.clone());
    }
    return l;
  };
  m.spawns = more(m.spawns, 10);
  if (!m.spawns.length) {
    m.spawns = [starts[0]];
  }
  m.crates = more(m.crates, 6);
}
