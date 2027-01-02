// Areas of a Zombies map. Number 0 in the middle is open from the start, eight more lie round it behind walls and open
// at a wave. Every map has a file for each (maps/stop/, maps/subway/), plot() puts them in their places, makeAreas()
// opens and closes them. A map in another mode has the middle only.
import { Box3, Group, Sphere } from 'three';
import { G, V, rng } from '../core.ts';
import { Batch, HALF, TALL, STATIC, cellAt, mats, spot } from '../world/build.ts';

const DOOR = 5; // how wide a gate
// the middle is 88 m wide, a side 88 by 47, a corner 47 by 47. In metres: x0, z0, x1, z1
export const PLOTS = {
  w: [-92, -44, -45, 44],
  n: [-44, -92, 44, -45],
  s: [-44, 45, 44, 92],
  e: [45, -44, 92, 44],
  nw: [-92, -92, -45, -45],
  ne: [45, -92, 92, -45],
  sw: [-92, 45, -45, 92],
  se: [45, 45, 92, 92],
};
// the walls: one cell thick. axis: the way it runs, at: where it stands, doors: where each gate starts
const WALLS = [
  [0, 'w', 'z', -45, -44, 44],
  [0, 'n', 'x', -45, -44, 44],
  [0, 's', 'x', 44, -44, 44],
  [0, 'e', 'z', 44, -44, 44],
  ['w', 'nw', 'x', -45, -92, -44],
  ['n', 'nw', 'z', -45, -92, -44],
  ['n', 'ne', 'z', 44, -92, -44],
  ['e', 'ne', 'x', -45, 44, 92],
  ['w', 'sw', 'x', 44, -92, -44],
  ['s', 'sw', 'z', -45, 44, 92],
  ['s', 'se', 'z', 44, 44, 92],
  ['e', 'se', 'x', 44, 44, 92],
] as [number | string, string, string, number, number, number][];
// middle: area 0 with its doors { w, n, s, e }, far: the doors towards the corners as [low side, high side].
// list: the files of the others, each with its plot `at`. The place in the list is the number of the area
export function plot(
  middle,
  list,
  {
    far = [
      [-82, -62],
      [57, 77],
    ],
  } = {},
) {
  const AREAS = [
    { ...middle, id: 0, wave: 1, box: [-44, -44, 44, 44] },
    ...list.map((a, i) => ({ ...a, id: i + 1, box: PLOTS[a.at] })),
  ];
  const id = (k) => (k ? AREAS.findIndex((a) => a.at == k) : 0);
  const BARS = WALLS.map(([a, b, axis, at, from, to]) => ({
    a: id(a),
    b: id(b),
    axis,
    at,
    from,
    to,
    doors: a ? far[+(from > 0)] : middle.doors[b],
  })).filter((w) => w.a >= 0 && w.b > 0);
  return { AREAS, BARS };
}
// AREAS and BARS from plot(), wall: how high the walls are that stay
export function makeAreas(AREAS, BARS, { wall: WALL = 3 } = {}) {
  // x, z: the middle of a gate, w: how wide, yaw: looking in from the other side, to: the area on the other side.
  // A gate between two areas opens when both are open
  for (const a of AREAS) {
    a.gates = [];
  }
  for (const w of BARS) {
    for (const s of w.doors) {
      for (const [me, to] of w.a
        ? [
            [w.a, w.b],
            [w.b, w.a],
          ]
        : [[w.b, 0]]) {
        const [x0, z0, x1, z1] = AREAS[me].box,
          x = w.axis == 'x' ? s + DOOR / 2 : w.at + 0.5,
          z = w.axis == 'x' ? w.at + 0.5 : s + DOOR / 2;
        let choice;
        if (w.axis == 'x') {
          if ((z0 + z1) / 2 > z) {
            choice = Math.PI;
          } else {
            choice = 0;
          }
        } else if ((x0 + x1) / 2 > x) {
          choice = -Math.PI / 2;
        } else {
          choice = Math.PI / 2;
        }
        AREAS[me].gates.push({
          x,
          z,
          w: DOOR,
          yaw: choice,
          to,
        });
      }
    }
  }
  AREAS[0].gates = [];

  let m = null;
  const open = AREAS.map(() => true);
  const isOpen = (i) => !!open[i];
  // the number of the area at a place
  function areaAt(x, z) {
    for (let i = 1; i < AREAS.length; i++) {
      const b = AREAS[i].box;
      if (x >= b[0] && x < b[2] && z >= b[1] && z < b[3]) {
        return i;
      }
    }
    return 0;
  }
  // the cells of a wall. A closed one goes up to the sky, unseen. Blocks are left alone
  function fill(w, shut) {
    for (let u = w.from; u < w.to; u++) {
      // cuts: [from, to] that open with the wall, like a gate (the rail ways of maps/subway.js)
      const door = w.doors.some((s) => u >= s && u < s + DOOR) || !!w.cuts?.some(([a, b]) => u >= a && u < b),
        x = w.axis == 'x' ? u : w.at,
        z = w.axis == 'x' ? w.at : u;
      for (let y = 0; y < TALL; y++) {
        const i = cellAt(x + HALF, y, z + HALF),
          v = m.grid[i];
        if (!v || v == STATIC) {
          m.grid[i] = shut || (!door && y < WALL) ? STATIC : 0;
        }
      }
    }
  }
  const closed = (w) => !open[w.a] || !open[w.b];
  // walls, pictures and lists follow from what is open. The lists stay the same arrays, others hold on to them
  function apply() {
    if (!m) {
      return;
    }
    for (const w of BARS) {
      fill(w, closed(w));
      if (w.shut) {
        w.shut.visible = closed(w);
      }
    }
    const all = (k) => AREAS.flatMap((a) => (open[a.id] ? a[k] : [])),
      put = (l, n) => l.splice(0, l.length, ...n);
    put(
      m.spawns,
      all('players').map(([x, z]) => spot(x, 0, z)),
    );
    put(
      m.gates,
      all('spawns').map(([x, z, k]) => {
        const p = spot(x, 0, z);
        return { p, yaw: p.yaw, k };
      }),
    );
    put(
      m.crates,
      all('crates').map(([x, z, y = 0]) => V(x, y, z)),
    );
    put(
      m.spots.power,
      all('power').map(([x, z, y = 0]) => V(x, y, z)),
    );
    m.rev++;
    if (G.world?.map === m) {
      G.world.shadows?.();
    }
  }
  const api = {
    AREAS,
    BARS,
    isOpen,
    areaAt,
    // A new map, with everything open. rev goes up with every change, for bots/nav.js and zombies/look.js
    setup(map) {
      m = map;
      open.fill(true);
      Object.assign(m, {
        areas: api,
        rev: 0,
        gates: [],
        shut: (x, z) => !open[areaAt(x, z)],
        // is any area closed, and is this the cell of a wall that keeps one closed
        closed: () => !open.every((o) => o),
        barred: (x, z) =>
          BARS.some(
            (w) =>
              closed(w) &&
              Math.floor(w.axis == 'x' ? z : x) == w.at &&
              (w.axis == 'x' ? x : z) >= w.from &&
              (w.axis == 'x' ? x : z) < w.to,
          ),
        // run f with every gate open: the paths are found once for the whole map
        whole(f) {
          for (const w of BARS) {
            fill(w, false);
          }
          try {
            return f();
          } finally {
            for (const w of BARS) {
              fill(w, closed(w));
            }
          }
        },
      });
      m.spots.power = [];
      apply();
    },
    // opens one area for good: its gates are gone, and bots, zombies, crates and power ups may use it
    openArea(i) {
      if (!AREAS[i] || open[i]) {
        return;
      }
      open[i] = true;
      apply();
    },
    // for a new game: only the middle is open
    closeAll() {
      if (open.every((o, i) => o == !i)) {
        return;
      }
      open.fill(false);
      open[0] = true;
      apply();
    },
    openAll() {
      if (open.every((o) => o)) {
        return;
      }
      open.fill(true);
      apply();
    },
  };
  return api;
}
// builds what stands in the areas 1 to 8, each in its own group, hidden while the fog hides it. Gives back tick(t).
// far: how far one sees. tools: what every dress() of this map gets, see maps/README.md
export function furnish(m, AREAS, { far, glow, tools }) {
  const parts = AREAS.slice(1).map((a) => {
    const root = new Group(),
      b = new Batch(),
      lights = new Batch(),
      g = new Batch();
    const tick = a.dress?.({ ...tools, m, a, root, b, lights, g, glow, r: rng(101 + a.id * 17) });
    if (g.p.length) {
      m.still.push(g.mesh(mats.ground));
    }
    if (b.p.length) {
      m.still.push(b.mesh(mats.decor, true));
    }
    if (lights.p.length) {
      m.still.push(lights.mesh(glow));
    }
    m.root.add(root);
    // from far off: no outlines, and none of the small things that move on their own. g, b and lights: see world/still.js
    const thin = [],
      size = new Sphere(),
      all = new Box3();
    root.updateMatrixWorld(true);
    for (const o of root.children) {
      if (o.visible && !(o as THREE.Light).isLight) {
        if (all.setFromObject(o).getBoundingSphere(size).radius < 3) {
          thin.push(o);
        } else {
          o.traverse((q) => {
            if ((q as THREE.Mesh).isMesh && (q as THREE.Mesh).material == mats.ink) {
              thin.push(q);
            }
          });
        }
      }
    }
    return { root, tick, box: a.box, thin, near: true };
  });
  return (t) => {
    const c = G.cam.position;
    for (const p of parts) {
      const { root, tick, box } = p,
        d = Math.hypot(Math.max(box[0] - c.x, 0, c.x - box[2]), Math.max(box[1] - c.z, 0, c.z - box[3]));
      root.visible = d < Math.min(far, (G.scene.fog as any)?.far ?? far) + 4;
      if (root.visible) {
        tick?.(t);
      }
      // after the tick, which may show and hide things of its own
      const near = d < (p.near ? 30 : 26);
      if (near && !p.near) {
        for (const o of p.thin) {
          o.visible = true;
        }
      }
      if (!near) {
        for (const o of p.thin) {
          o.visible = false;
        }
      }
      p.near = near;
    }
  };
}
