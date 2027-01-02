// Blocks with bent corners. A Plan made with { shape } (shapes.ts) says what it really is. While the map is made, every
// corner of the block grid that lies on the rim of such blocks and within REACH of the true surface is moved onto it.
// The offset belongs to the grid corner, not to a block: all blocks that share it get the same one, so they stay
// watertight, also when one is shot away. Blocks left with almost no volume are dropped before they are made, and the
// blocks behind them take over their corners (a second pass).
// bend() gives every cell of a shaped plan `c.bend`, 8 corners x 3 in units of 1/UNIT m, corner = x + 2y + 4z.
// grid.ts packs that into two vec4 per block, build.ts (mats.bent) moves the vertices, collide.ts stands on it.
// Careful:
// - A corner shared with a block that is not shaped only slides within the face they share, or a gap would show.
// - Only faces that look the way the shape's surface does are pulled: the inside of a hollow wall stays square unless
//   the shape is a shell().
// - Rays (bullets) still stop at the unbent boxes.
// - Shot or regrown blocks keep their offsets: nothing here runs during play.
import { HALF, cellAt, STATIC } from './build.ts';
import type { Shape } from './shapes.ts';

export const UNIT = 160; // offsets are whole numbers of 1/UNIT m, at most 127 of them
const REACH = 0.75; // a corner never moves further than this, in metres
const SLIVER = 0.24; // a block with less than this many cubic metres is dropped
const STILL = [0, 0, 0];

const key = (x, y, z) => x + ',' + y + ',' + z;
// the six faces of a hexahedron, outwards, by corner number
const FACES = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
];

function gradient(s: Shape, x, y, z) {
  const h = 0.02;
  return [
    (s(x + h, y, z) - s(x - h, y, z)) / (2 * h),
    (s(x, y + h, z) - s(x, y - h, z)) / (2 * h),
    (s(x, y, z + h) - s(x, y, z - h)) / (2 * h),
  ];
}
// Newton's way from `from` to the surface. null: too far from the corner, or the surface there looks the wrong way
function reach(s: Shape, c, from, free, empty) {
  const p = [...from];
  for (let t = 0; t < 8; t++) {
    const d = s(p[0], p[1], p[2]);
    if (Math.abs(d) < 0.004) {
      break;
    }
    const g = gradient(s, p[0], p[1], p[2]).map((v, a) => (free[a] ? v : 0)),
      gg = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
    if (gg < 0.04) {
      return null;
    }
    for (let a = 0; a < 3; a++) {
      p[a] -= (g[a] * d) / gg;
    }
  }
  const m = [p[0] - c[0], p[1] - c[1], p[2] - c[2]],
    l = Math.hypot(...m);
  if (l > REACH || l < 0.006 || Math.abs(s(p[0], p[1], p[2])) > 0.05) {
    return null;
  }
  // the surface there must look towards the side where nothing is
  const g = gradient(s, p[0], p[1], p[2]),
    size = Math.hypot(...g) * Math.hypot(...empty);
  if (size && (g[0] * empty[0] + g[1] * empty[1] + g[2] * empty[2]) / size < 0.15) {
    return null;
  }
  return m.map((v) => Math.max(-127, Math.min(127, Math.round(v * UNIT))));
}
// where the corner at c goes: onto the surface, along the axes it may move on
function project(s: Shape, c, free, empty) {
  const d0 = s(c[0], c[1], c[2]);
  if (Math.abs(d0) < 0.01 || Math.abs(d0) > REACH * 1.5) {
    return STILL;
  }
  const near = reach(s, c, c, free, empty);
  if (near) {
    return near;
  }
  // the nearest surface was the other side of a thin wall: look again from towards the open side, then level with it
  for (const [i, k, j] of [
    [1, 1, 1],
    [1, 0, 1],
  ]) {
    const dir = [empty[0] * i, empty[1] * k, empty[2] * j],
      e = Math.hypot(...dir);
    const m =
      e &&
      reach(
        s,
        c,
        c.map((v, a) => v + (free[a] ? (dir[a] / e) * 0.6 : 0)),
        free,
        empty,
      );
    if (m) {
      return m;
    }
  }
  return STILL;
}
// how the corner at (x, y, z) moves. who(cell): the shape of the block there, null for a square one, undefined for none
function corner(x, y, z, who) {
  const around = [];
  let shape: Shape | null = null;
  for (let o = 0; o < 8; o++) {
    const q = who(x - 1 + (o & 1), y - 1 + ((o >> 1) & 1), z - 1 + ((o >> 2) & 1));
    around.push(q);
    shape ||= q || null;
  }
  const free = [true, y > 0, true],
    empty = [0, 0, 0];
  let open = false;
  for (let o = 0; o < 8; o++) {
    if (around[o] === undefined) {
      // below the ground is not a way out
      if (y == 0 && !(o & 2)) {
        continue;
      }
      open = true;
      for (let a = 0; a < 3; a++) {
        empty[a] += (o >> a) & 1 ? 1 : -1;
      }
    } else if (around[o] === null) {
      for (let a = 0; a < 3; a++) {
        if (around[o ^ (1 << a)]) {
          free[a] = false;
        }
      }
    }
  }
  if (!open || !shape) {
    return STILL;
  }
  return shape.level ? inLayer(shape, [x, y, z], free, around) : project(shape, [x, y, z], free, empty);
}
// a level shape: the outline of the layer above the corner if the rim is there, else of the one below
function inLayer(shape: Shape, c, free, around) {
  for (const h of [1, 0]) {
    const empty = [0, 0, 0];
    let full = 0;
    for (const o of [0, 1, 4, 5]) {
      if (around[o + 2 * h] === undefined) {
        empty[0] += o & 1 ? 1 : -1;
        empty[2] += o & 4 ? 1 : -1;
      } else {
        full++;
      }
    }
    if (full && full < 4) {
      const m = project(shape, [c[0], c[1] - 0.5 + h, c[2]], [free[0], false, free[2]], empty);
      if (m != STILL) {
        return m;
      }
    }
  }
  return STILL;
}
function volume(c) {
  const p = [];
  for (let i = 0; i < 8; i++) {
    p.push([0, 1, 2].map((a) => ((i >> a) & 1) + c.bend[i * 3 + a] / UNIT));
  }
  let v = 0;
  for (const [a, b, d, e] of FACES) {
    for (const [i, j, k] of [
      [a, b, d],
      [a, d, e],
    ]) {
      const [u, w, q] = [p[i], p[j], p[k]];
      v += u[0] * (w[1] * q[2] - w[2] * q[1]) - u[1] * (w[0] * q[2] - w[2] * q[0]) + u[2] * (w[0] * q[1] - w[1] * q[0]);
    }
  }
  return v / 6;
}
/** Gives the cells of shaped plans their corner offsets and drops the slivers. Called by finish() before the blocks. */
export function bend(map, plans) {
  if (!plans.some((p) => p.o.shape)) {
    return;
  }
  const owner = new Map<string, Shape | null>();
  for (const p of plans) {
    for (const k of p.cells.keys()) {
      owner.set(k, p.o.shape || null);
    }
  }
  const H = HALF;
  const who = (x, y, z) => {
    const q = owner.get(key(x, y, z));
    if (q !== undefined) {
      return q;
    }
    const solid = y >= 0 && x >= -H && x < H && z >= -H && z < H && map.grid[cellAt(x + H, y, z + H)] == STATIC;
    return solid ? null : undefined;
  };
  for (let pass = 0; pass < 2; pass++) {
    const moved = new Map<string, number[]>();
    let dropped = 0;
    for (const p of plans) {
      if (!p.o.shape) {
        continue;
      }
      for (const [k, c] of p.cells) {
        c.bend = new Int8Array(24);
        for (let i = 0; i < 8; i++) {
          const x = c.x + (i & 1),
            y = c.y + ((i >> 1) & 1),
            z = c.z + ((i >> 2) & 1),
            at = key(x, y, z);
          if (!moved.has(at)) {
            moved.set(at, corner(x, y, z, who));
          }
          c.bend.set(moved.get(at), i * 3);
        }
        // not one that something stands on
        if (!pass && volume(c) < SLIVER && !owner.has(key(c.x, c.y + 1, c.z))) {
          p.cells.delete(k);
          owner.delete(k);
          dropped++;
        }
      }
    }
    if (!dropped) {
      return;
    }
  }
}
