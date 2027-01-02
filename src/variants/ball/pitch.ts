// Where the goals and the middle go on a map that was not built for football. Every page works it out for itself;
// late joiners get the host's answer through restore(). A new map must leave two open goal mouths (see ../list.ts, not:).
import { G, V } from '../../core.ts';
import { X, WIDE, DEEP, ROOM, goals, R } from './state.ts';

// ---------- where things go ----------
export const floor = (x, z, y = 1.2) => (G.world.float || ((a, b, c) => G.world.ground(a, b, c)))(x, z, y);
// How many blocks stand in a goal mouth, so the host can clear them
export function cluttered(g) {
  let n = 0;
  const tx = -g.nz,
    tz = g.nx;
  for (let l = -6; l <= 6; l += 2) {
    for (let d = -3; d <= 12; d += 1.5) {
      for (const h of [0.6, 2.4, 4.4, 6.2]) {
        const x = g.x + tx * l + g.nx * d,
          y = g.y + h,
          z = g.z + tz * l + g.nz * d;
        // what can be broken is cleared away, a hard wall would stay in the goal
        if (G.world.solid(x, y, z)) {
          n += G.world.hard(x, y, z) ? 6 : 1;
        }
      }
    }
  }
  return n;
}
// two goals facing each other, point mirrored, wherever the fewest blocks are
export function place() {
  const b = G.world.bounds;
  let best = null,
    top = 1e9;
  // the way the two sides stand apart, team 0 at the low end as in src/variants.ts
  const from = X.side(0),
    to = X.side(1),
    along = Math.abs(to.x - from.x) > Math.abs(to.z - from.z) ? 1 : 0;
  for (const axis of [0, 1]) {
    const half = axis ? b.x : b.z,
      wide = axis ? b.z : b.x;
    for (const u of [0, -5, 5, -10, 10, -15, 15, -20, 20, -25, 25]) {
      // the train has its floor high up
      for (const d of [3.6, 5, 7, 10, 13]) {
        for (const up of [1.2, 4.5]) {
          if (Math.abs(u) + WIDE / 2 + 1 > wide) {
            continue;
          }
          const pair = [-1, 1].map((s) => {
            const x = axis ? s * (half - d) : s * u,
              z = axis ? s * u : s * (half - d);
            return { x, y: floor(x, z, up), z, nx: axis ? -s : 0, nz: axis ? 0 : -s };
          });
          const cost =
            cluttered(pair[0]) +
            cluttered(pair[1]) +
            Math.abs(u) * 0.2 +
            (d - 3.6) * 0.4 +
            (axis != along ? 6 : 0) +
            (up > 2 ? 3 : 0);
          if (cost < top) {
            top = cost;
            best = pair;
          }
        }
      }
    }
  }
  return best;
}
// room to play around both goals: nothing stands or parks in them or in front of them
const inGoal = (g, x, z) => {
  const d = (x - g.x) * g.nx + (z - g.z) * g.nz,
    l = Math.abs((x - g.x) * -g.nz + (z - g.z) * g.nx);
  return d > -DEEP - 1.5 && d < ROOM && l < WIDE / 2 + 3;
};
// Flattens both goal mouths at the start
export function makeRoom() {
  G.world.keepFree((x, y, z) => goals.some((g) => y > g.y && inGoal(g, x, z)));
  G.vehicles?.clear?.((p) => goals.some((g) => inGoal(g, p.x, p.z)));
}
// Whether a ball fits at a place
export function openAt(x, y, z, high = 12) {
  for (let h = 1; h < high; h += 2) {
    for (const [a, c] of [
      [0, 0],
      [R, 0],
      [-R, 0],
      [0, R],
      [0, -R],
    ]) {
      if (G.world.solid(x + a, y + h, z + c)) {
        return false;
      }
    }
  }
  return true;
}
// the open place nearest the middle, on the floor of the goals. Under a roof (Mega mall) there is less air: asked
// again with less, and never the roof itself
export function middle() {
  for (const high of [12, 6]) {
    for (let r = 0; r < 24; r += 2.5) {
      for (let i = 0; i < (r ? 10 : 1); i++) {
        const x = Math.cos(i * 0.628) * r,
          z = Math.sin(i * 0.628) * r,
          y = floor(x, z, high == 12 ? 40 : 3);
        if (y <= 3 && openAt(x, y, z, high)) {
          return V(x, y + R, z);
        }
      }
    }
  }
  return V(0, floor(0, 0, 3) + R, 0);
}
