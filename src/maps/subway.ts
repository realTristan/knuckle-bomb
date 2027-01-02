// Deep Line: a big station far under the ground, the second map of Zombies. The great hall in the middle with a through
// line, a clock tower, a gallery and two shops. In Zombies eight more areas lie round it behind walls and open later,
// each in a file of its own in subway/, and a second line runs through the north. Trains: subway.train.js.
// Every other mode has the great hall only.
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  building,
  crateStack,
  rise,
  tidy,
  pad,
  fix,
  newMap,
  spot,
  mats,
  blockAt,
  INK,
  CREAM,
  WAIT,
} from '../world/build.ts';
import { arena } from '../world/duel.ts';
import { plot, makeAreas, furnish } from './areas.ts';
import { LINES, trains } from './subway.train.ts';
import { walls } from './subway/walls.ts';
import {
  LID,
  FLOOR,
  TILE,
  GROUT,
  BED,
  RAIL,
  SLEEPER,
  TEAL,
  MUSTARD,
  RED,
  STEEL,
  IRON,
  CONCRETE,
  PLANK,
  GLASS,
  LINE,
  LAMP,
  SKYBLUE,
  PINK,
  flat,
  tiles,
  bench,
  board,
} from './subway/kit.ts';

export const SCULPTS = ['extra'];
import tickets from './subway/tickets.ts';
import platformsArea from './subway/platforms.ts';
import tunnels from './subway/tunnels.ts';
import depot from './subway/depot.ts';
import mall from './subway/mall.ts';
import sewer from './subway/sewer.ts';
import bunker from './subway/bunker.ts';
import baths from './subway/baths.ts';

// the great hall, where one starts. doors: where the gates to the four sides start
const MIDDLE = {
  name: 'Great hall',
  doors: { w: [-26, 13], n: [-18, 13], s: [-18, 16], e: [-20, 13] },
  spawns: [
    [-8, -42, 'gap'],
    [7, -42, 'hole'],
    [37, -38, 'grave'],
    [41, 2, 'gap'],
    [40, 36, 'hole'],
    [8, 41, 'gap'],
    [-10, 41, 'hole'],
    [-38, 38, 'grave'],
    [-41, 2, 'gap'],
    [-39, -38, 'grave'],
    [22, -29, 'hole'],
    [-22, -29, 'hole'],
  ],
  crates: [
    [-10, -4],
    [10, -4],
    [0, 6],
    [-26, 14],
    [26, 14],
    [-12, -28],
    [14, -27],
    [-36, 2],
    [36, 2],
    [10, 38],
    [-24, 36],
    [24, 36],
    [-10, -38, 5],
    [10, -38, 5],
    [-1, -10, 5],
  ],
  power: [
    [0, -12, 5],
    [-20, -38, 5],
    [20, -38, 5],
    [-1.5, 26, 5],
    [-35, -8, 5],
    [35, -8, 5],
    [-15, 0],
    [16, 0],
    [-28, -16],
    [28, -16],
    [-8, 18],
    [8, 18],
    [-28, 34],
    [28, 34],
    [0, -30],
  ],
  players: [
    [-12, -4],
    [12, -4],
    [-12, 10],
    [12, 10],
    [0, -24],
    [-28, -2],
    [28, -2],
    [-30, -18],
    [30, -18],
    [-30, 36],
    [30, 36],
    [-8, 37],
    [8, 37],
    [-38, 18],
    [38, 20],
    [0, 8],
  ],
};
// in the order they open
const ROUND = [tickets, platformsArea, tunnels, depot, mall, sewer, bunker, baths];

const SKY = ['#120e22', '#2c2346', '#ffd9a0', 1.5],
  HEMI = ['#ffe9c8', '#5f5680', 1.75],
  FOG = [10, 72];

// ---------- blocks of the great hall
// the line has a platform on each side, one block up, with a slope at both ends
function platforms() {
  const s = new Plan('platforms', { hard: 1 }),
    top = (i) => (i % 3 ? CONCRETE[0] : CONCRETE[1]);
  for (const z of [21, 29]) {
    s.fill(-34, 0, z, 68, 1, 2, (i) => top(i));
    rise(s, -37, 0, z, 3, 2, 'e', 3, top);
    rise(s, 34, 0, z, 3, 2, 'w', 3, top);
  }
  return s;
}
const PILLARS = [
  [-20, -22],
  [18, -22],
  [-20, 4],
  [18, 4],
  [-36, -26],
  [34, -26],
];
function pillars() {
  const s = new Plan('pillars', { hard: 1 });
  for (const [x, z] of PILLARS) {
    s.fill(x, 0, z, 2, LID, 2, (i, j) => {
      if (j == 0 || j == LID - 1) {
        return IRON;
      }
      if (j == 3) {
        return TEAL;
      }
      if (j % 2) {
        return CREAM;
      }
      return '#e4d8c6';
    });
  }
  return s;
}
// the clock in the middle, with stairs to its roof
function tower() {
  const s = new Plan('tower');
  s.fill(-3, 0, -15, 6, 5, 6, (i, j, k) => {
    if (j == 4) {
      return IRON;
    }
    if (j == 2 && (i % 5 || k % 5)) {
      return GLASS;
    }
    return TEAL;
  });
  rise(s, 3, 0, -13, 5, 2, 'w', 1, (i) => PLANK[i % 3]);
  return s;
}
function gallery() {
  const s = new Plan('gallery');
  s.fill(-28, 4, -40, 56, 1, 4, (i, j, k) => {
    if (k == 3) {
      return RED;
    }
    if ((i + k) % 2) {
      return CREAM;
    }
    return MUSTARD;
  });
  for (const x of [-26, -12, 11, 25]) {
    s.fill(x, 0, -37, 1, 4, 1, STEEL);
  }
  rise(s, 28, 0, -40, 5, 4, 'w', 1, (i) => PLANK[i % 3]);
  rise(s, -33, 0, -40, 5, 4, 'e', 1, (i) => PLANK[i % 3]);
  return s;
}
// over the line
function footbridge() {
  const s = new Plan('footbridge');
  s.fill(-3, 4, 17, 3, 1, 18, (i, j, k) => ((i + k) % 2 ? RED : CREAM));
  for (const x of [-3, -1]) {
    for (const z of [18, 33]) {
      s.fill(x, 0, z, 1, 4, 1, STEEL);
    }
  }
  rise(s, -3, 0, 12, 5, 3, 's', 1, (i) => PLANK[i % 3]);
  rise(s, -3, 0, 35, 5, 3, 'n', 1, (i) => PLANK[i % 3]);
  return s;
}
// a shop with a flat roof, easy to get on and off
function shop(name, x, paint, glass, door) {
  const s = building(name, x, -12, 10, 9, 5, paint, glass, {
    band: CREAM,
    floor: '#a99da6',
    open: [
      [door, 3, 3],
      ['s', 3, 3],
    ],
  });
  for (const q of [...s.cells.values()]) {
    if (q.y == 5) {
      s.del(q.x, 5, q.z);
    }
  }
  s.fill(x + 4, 0, -7, 3, 1, 1, (i) => (i % 2 ? CREAM : RED));
  return s;
}
function cover() {
  const s = new Plan('cover');
  for (const [x, z] of [
    [-14, -2],
    [12, -2],
    [-34, 14],
    [28, 18],
    [-18, 38],
    [14, -31],
  ]) {
    crateStack(s, x, z);
  }
  // information stands and the barrier before the stairs down
  for (const [x, z, w, d] of [
    [-9, -20, 5, 1],
    [4, -20, 5, 1],
    [-24, -6, 1, 5],
    [23, -6, 1, 5],
    [-24, 32, 5, 1],
    [18, 32, 5, 1],
    [-6, 6, 1, 3],
    [5, 6, 1, 3],
  ]) {
    s.fill(x, 0, z, w, 1, d, (i, j, k) => ((i + k) % 2 ? MUSTARD : IRON));
  }
  return s;
}

// ---------- what never breaks and what is only looked at ----------
// One batch for each of the nine places (the hall and the eight round it), hidden when the fog hides it
function chunks(m, edge) {
  const side = (v) => {
      if (v < -44.5) {
        return 0;
      }
      if (v > 44.5) {
        return 2;
      }
      return 1;
    },
    box = [
      [-edge, -44.5],
      [-44.5, 44.5],
      [44.5, edge],
    ],
    parts = [];
  const part = (x, z) =>
    (parts[side(x) + 3 * side(z)] ||= {
      b: new Batch(),
      g: new Batch(),
      lit: new Batch(),
      root: new Group(),
      x: box[side(x)],
      z: box[side(z)],
    });
  return {
    part,
    done(glow) {
      for (const p of Object.values(parts)) {
        if (p.g.p.length) {
          p.root.add(p.g.mesh(mats.ground));
        }
        if (p.b.p.length) {
          p.root.add(p.b.mesh(mats.decor));
        }
        if (p.lit.p.length) {
          p.root.add(p.lit.mesh(glow));
        }
        m.root.add(p.root);
      }
    },
    cull() {
      const c = G.cam.position,
        far = ((G.scene.fog as THREE.Fog)?.far || FOG[1]) + 6;
      for (const p of Object.values(parts)) {
        p.root.visible =
          Math.hypot(Math.max(p.x[0] - c.x, 0, c.x - p.x[1]), Math.max(p.z[0] - c.z, 0, c.z - p.z[1])) < far;
      }
    },
  };
}
function ground(g, parts, r, lines, edge, round) {
  flat(g, FLOOR, edge * 2 + 12, edge * 2 + 12, 0, 0, 0);
  tiles(g, [-44, -44, 44, 44], r);
  for (const L of lines) {
    for (let x = L.x0 - 0.4; x < L.x1 + 1; x += 1.25) {
      flat(parts.part(x, L.z).g, SLEEPER, 0.45, 3, x, L.z, 0.06);
    }
    flat(g, BED, L.x1 - L.x0 + 2, 4, (L.x0 + L.x1) / 2, L.z, 0.03);
    for (const v of [-0.9, 0.9]) {
      g.box(RAIL, L.x1 - L.x0 + 2, 0.1, 0.16, (L.x0 + L.x1) / 2, 0.08, L.z + v, 0);
    }
  }
  // the yellow lines that say where to wait
  for (const z of [22.75, 29.25]) {
    flat(g, LINE, 68, 0.3, 0, z, 1.012);
  }
  if (!round) {
    return;
  }
  // arrows on the floor from the middle to the gates
  for (const [x, z, a] of [
    [-34, -23, Math.PI / 2],
    [-34, 16, Math.PI / 2],
    [-15.5, -34, 0],
    [15.5, -34, 0],
    [34, -17, -Math.PI / 2],
    [34, 16, -Math.PI / 2],
    [-15.5, 34, Math.PI],
    [19, 34, Math.PI],
  ]) {
    for (let i = 0; i < 3; i++) {
      for (const v of [-1, 1]) {
        flat(
          g,
          LINE,
          1.3,
          0.28,
          x - Math.sin(a) * i * 1.1 + Math.cos(a) * v * 0.45,
          z - Math.cos(a) * i * 1.1 - Math.sin(a) * v * 0.45,
          0.02,
          a - v * 0.7,
        );
      }
    }
  }
}
// where zombies come out: a broken grate with its bars bent up
function holes(parts, AREAS, r) {
  for (const A of AREAS) {
    for (const [x, z] of A.spawns) {
      const b = parts.part(x, z).b;
      b.cyl(INK, 1.15, 1.15, 0.03, x, 0.05, z, 0, 10);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + r(),
          d = 1.1 + r() * 0.25;
        b.box(i % 2 ? CONCRETE[1] : TILE, 0.5, 0.16, 0.35, x + Math.cos(a) * d, 0.08, z + Math.sin(a) * d, 0.03, [
          r() * 0.5 - 0.25,
          a,
          r() * 0.5 - 0.25,
        ]);
      }
      for (const v of [-0.5, 0.15]) {
        b.beam(IRON, 0.06, [x + v, 0.06, z - 0.9], [x + v + 0.25, 0.45 + r() * 0.3, z - 0.15], 0.02, 5);
      }
    }
  }
}
// the walls of the whole station, up to the ceiling, with posters
function shell(parts, edge, r) {
  const n = Math.round((edge * 2) / 6),
    l = (edge * 2) / n;
  for (const [ax, q] of [
    [0, -1],
    [0, 1],
    [1, -1],
    [1, 1],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = -edge + l * (i + 0.5),
        at = q * (edge + 0.25);
      const b = parts.part(ax ? u : q * edge, ax ? q * edge : u).b,
        put = (c, w, h, v, y, out, ink = 0) =>
          b.box(c, ax ? w : 0.4, h, ax ? 0.4 : w, ax ? v : at + q * out, y, ax ? at + q * out : v, ink);
      put(i % 2 ? '#d9cfc0' : '#e8dfcf', l, 3.4, u, 1.7, 0);
      put(TEAL, l, 0.6, u, 3.7, -0.04);
      put('#4a4168', l, 8.6, u, 8.3, 0);
      put(IRON, 0.5, LID + 0.6, u + l / 2, LID / 2, -0.12, 0.05);
      // a portrait in a frame of some colour, but not where the mall or the baths have their own wall. out: from the wall into the station
      if (i % 3 == 1) {
        const tint = [RED, MUSTARD, SKYBLUE, PINK][(r() * 4) | 0];
        let own;
        if (q > 0) {
          own = u > 46;
        } else if (ax) {
          own = u < -61;
        } else {
          own = u > -66 && u < -45;
        }

        let face;
        if (ax) {
          if (q > 0) {
            face = Math.PI;
          } else {
            face = 0;
          }
        } else {
          face = (-q * Math.PI) / 2;
        }
        const hung = (name, y, out, c?) =>
          b.thing(name, ax ? u : at - q * out, y, ax ? at - q * out : u, face, 1.15, c);

        if (!own) {
          hung('extra_frame', 2, 0.14, tint);
          hung('extra_portrait', 2.07, 0.22);
        }
      }
    }
  }
}
// the ceiling looks down only, so a camera above the station sees in
function ceiling(m, parts, edge) {
  const dark = new MeshBasicMaterial({ color: '#221b38' }),
    b = new Batch(),
    wide = Math.floor((edge - 5) / 13) * 13,
    deep = Math.floor((edge - 4) / 16) * 16;
  m.own.push(dark);
  const top = new Mesh(new PlaneGeometry(edge * 2 + 2, edge * 2 + 2).rotateX(Math.PI / 2), dark);
  top.position.y = LID + 0.8;
  for (let z = -deep; z <= deep; z += 16) {
    b.box(IRON, edge * 2 + 1, 0.5, 0.7, 0, LID + 0.5, z, 0.05);
  }
  for (let x = -wide; x <= wide; x += 13) {
    for (let z = -deep; z <= deep; z += 16) {
      if (Math.abs(x) < 4 && z == -16) {
        continue;
      }
      const p = parts.part(x, z);
      p.b.beam(INK, 0.04, [x, LID + 0.4, z], [x, 9, z], 0, 4);
      p.b.cyl(TEAL, 0.25, 0.9, 0.5, x, 8.8, z, 0.05, 10);
      p.lit.cyl(LAMP, 0.72, 0.72, 0.08, x, 8.52, z, 0, 10);
    }
  }
  m.root.add(top, b.mesh(mats.decor));
}
// small things of the great hall
function things(m, b, lights, r) {
  const post = (x, z, rad, h, y) => m.posts.push({ x, z, r: rad, h, y });
  // four faces on the clock tower
  for (const [x, z, ry] of [
    [0, -15.06, Math.PI],
    [0, -8.94, 0],
    [-3.06, -12, -Math.PI / 2],
    [3.06, -12, Math.PI / 2],
  ]) {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      flatX = Math.abs(c) > 0.5;
    b.thing('extra_clock', x + s * 0.045, 3.6, z + c * 0.045, ry, 1.5);
    b.box(INK, flatX ? 0.1 : 0.06, 0.55, flatX ? 0.06 : 0.1, x + s * 0.33, 3.87, z + c * 0.33, 0);
    b.box(INK, flatX ? 0.4 : 0.06, 0.1, flatX ? 0.06 : 0.4, x + s * 0.33 + c * 0.18, 3.6, z + c * 0.33 - s * 0.18, 0);
  }
  // capitals of the pillars
  for (const [x, z] of PILLARS) {
    b.box(IRON, 3, 1, 3, x + 1, LID + 0.3, z + 1, 0.05);
  }
  for (const [x, z] of [
    [-15, 17],
    [12, 17],
    [-15, 34],
    [12, 34],
    [-30, -30],
    [30, -31],
  ]) {
    bench(b, post, x, z);
  }
  // departure boards on chains
  for (const [x, z] of [
    [-13, 16],
    [13, 16],
    [0, -30],
  ]) {
    board(b, lights, x, 7.4, z, r);
  }
}
// what a dress() may use, see lead/fx/subway.md
function toolbox(m, glow, shine) {
  const flicker = [],
    loose = [],
    pools = new Batch(),
    bulbs = new Batch();
  const post = (x, z, rad, h, y?) => m.posts.push({ x, z, r: rad, h, y });
  const odd = (mesh, seed) => {
    flicker.push({ mesh, seed });
    return mesh;
  };
  // what hangs on blocks goes when they go
  const hang = (obj, hold) => {
    loose.push({ obj, on: true, want: true, still: 1, hold });
    m.root.add(obj);
    return obj;
  };
  const group = (x, y, z, ...kids) => {
    const o = new Group();
    o.position.set(x, y, z);
    for (const k of kids) {
      o.add(k);
    }
    return o;
  };
  const neon = (w, h, draw, seed) => {
    const back = new Batch(),
      on = new Batch(),
      off = new Batch();
    back.box('#2a2040', w * 2, h * 2, 0.22, 0, 0, 0, 0.07);
    draw(on, off, back);
    const o = [back.mesh(mats.decor, true), on.mesh(glow)];
    if (off.p.length) {
      o.push(odd(off.mesh(glow), seed));
    }
    return o;
  };
  // a station lamp on a post with two globes. angle: the way they reach, bad: it flickers, o: the batch of the post
  const lamp = (x, z, angle, bad, o) => {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      lit = bad ? new Batch() : bulbs,
      pool = bad ? new Batch() : pools;
    o.cyl(IRON, 0.11, 0.2, 4.6, x, 2.3, z, 0.04, 8);
    o.cyl(TEAL, 0.3, 0.36, 0.5, x, 0.25, z, 0.04, 8);
    o.beam(IRON, 0.07, [x - c * 0.7, 4.5, z - s * 0.7], [x + c * 0.7, 4.5, z + s * 0.7], 0.03, 5);
    for (const q of [-0.7, 0.7]) {
      o.cyl('#3d3458', 0.1, 0.3, 0.2, x + c * q, 4.5, z + s * q, 0.03, 8);
      lit.ball(LAMP, 0.24, x + c * q, 4.24, z + s * q, 0, 0.9, 9);
    }
    pool.cyl('#ffb861', 2.6, 2.6, 0.01, x, 0.075, z, 0, 14);
    post(x, z, 0.2, 4.6);
    if (bad) {
      m.root.add(odd(lit.mesh(glow), x * 7 + z), odd(pool.mesh(shine), x * 7 + z));
    }
  };
  return {
    tools: { post, hang, group, neon, odd, lamp },
    done() {
      if (bulbs.p.length) {
        m.root.add(bulbs.mesh(glow), pools.mesh(shine));
      }
      m.after = () => {
        for (const s of loose) {
          s.hold = s.hold.map((h) => blockAt(m, ...(h as [number, number, number]))).filter((i) => i >= 0);
          m.signs.push(s);
        }
      };
    },
    flicker(t) {
      for (const q of flicker) {
        q.mesh.visible =
          Math.sin(t * 1.3 + q.seed) + Math.sin(t * 0.47 + q.seed * 3) < 1.15 ||
          Math.sin(t * 37 + q.seed) * Math.sin(t * 23) > 0.1;
      }
    },
  };
}

// the fog of this map, and no white clouds under the ground
function gloom() {
  const f = G.scene.fog,
    e = G.world?.env;
  if (f && G.mode != 'horror') {
    [(f as THREE.Fog).near, (f as THREE.Fog).far] = G.world?.map?.haze || FOG;
  }
  if (e) {
    e.clouds.visible = false;
  }
}

export const match = () => build(44, []);
export const zombie = () => build(92, ROUND);
// edge: half of the side, list: the areas round the middle
function build(edge, list) {
  const m = newMap('subway', edge, edge, WAIT),
    { AREAS, BARS } = plot(MIDDLE, list),
    r = rng(71),
    g = new Batch(),
    b = new Batch(),
    lights = new Batch(),
    glow = new MeshBasicMaterial({ vertexColors: true });
  const shine = new MeshBasicMaterial({
    color: '#ffffff',
    vertexColors: true,
    transparent: true,
    opacity: 0.13,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, stars: true, roof: LID, own: [glow, shine] });
  // the trains end where the map does. The second line is out of reach of the hall
  const lines = LINES.filter((L) => Math.abs(L.z) < edge).map((L) => ({ ...L, x0: 1 - edge, x1: edge - 1 }));
  // the rail ways through the walls, and where their red lamps hang
  const through = [];
  for (const w of BARS) {
    if (w.axis == 'z') {
      (w as typeof w & { cuts?: number[][] }).cuts = lines
        .filter((L) => L.z > w.from && L.z < w.to)
        .map((L) => [L.z - 3, L.z + 3]);
      for (const [a] of (w as typeof w & { cuts?: number[][] }).cuts) {
        through.push([w.at + 0.5, a + 3]);
      }
    }
  }
  m.plans = [
    platforms(),
    pillars(),
    tower(),
    gallery(),
    footbridge(),
    shop('news', -40, MUSTARD, '#9fe8d0', 'e'),
    shop('cafe', 30, RED, GLASS, 'w'),
    cover(),
    ...AREAS.slice(1).flatMap((a) => a.plans()),
  ];
  for (const s of m.plans.slice(8)) {
    tidy(s);
  }
  makeAreas(AREAS, BARS, { wall: 4 }).setup(m);
  const parts = chunks(m, edge),
    box = toolbox(m, glow, shine);
  ground(g, parts, r, lines, edge, list.length);
  holes(parts, AREAS, r);
  things(m, b, lights, r);
  const grilles = walls(m, glow, AREAS, BARS);
  shell(parts, edge, r);
  ceiling(m, parts, edge);
  // the posts of the tunnel mouths are solid
  for (const L of lines) {
    for (const x of [L.x0 - 1, L.x1 - 1]) {
      for (const z of [L.z - 3, L.z + 2]) {
        fix(m, x, 0, z, 2, 4, 1);
      }
    }
  }
  const run = trains(m, glow, lines, through);
  for (const [x, z] of [
    [-27, -12],
    [27, -12],
    [-31, 37],
    [24, -33],
  ]) {
    pad(b, m, x, 0, z, 20);
  }
  const area = furnish(m, AREAS, { far: 66, glow, tools: box.tools });
  parts.done(glow);
  box.done();

  m.labels.push(
    { t: 'DEEP LINE', c: MUSTARD, x: 0, y: 4.5, z: -35.96, w: 7 },
    { t: 'NEWS', c: CREAM, x: -29.96, y: 4.5, z: -7.5, w: 4, ry: Math.PI / 2 },
    { t: 'CAFE', c: CREAM, x: 29.96, y: 4.5, z: -7.5, w: 4, ry: -Math.PI / 2 },
  );
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true), lights.mesh(glow));

  m.hold = spot(0, 0, 1);
  m.spots.banana = V(1.5, 5, -12);
  m.trains = { at: run.at };
  m.hazard = (x, y, z, t) => (t !== undefined && run.at(x, y, z, t) ? 'train' : '');
  m.tick = (t, dt) => {
    if (G.mode != 'zombie') {
      m.areas.openAll();
    }
    gloom();
    run.tick();
    parts.cull();
    area(t);
    box.flicker(t);
    for (const q of grilles) {
      q.o.scale.y += ((run.due(q.z) ? 0.08 : 1) - q.o.scale.y) * Math.min(1, (dt || 0.016) * 7);
    }
  };
  m.props = [
    ...(
      [
        ['gas', -15, -19],
        ['gas', 15, -19],
        ['gas', -27, 16],
        ['gas', 26, -2],
        ['barrel', -12, 14],
        ['barrel', 12, 14],
        ['barrel', -30, -34],
        ['barrel', 31, -34],
        ['barrel', -40, 15],
        ['barrel', 40, 15],
        ['trash', -6, -6],
        ['trash', 8, -7],
        ['trash', -34, 34],
        ['cone', 2, 18],
        ['cone', -6, 34],
        ['tire', -24, 39],
        ['tire', -21.5, 39],
        ['tire', 24, 39],
        ['tire', 7, -31],
        ['tire', -8, -31],
        ['ball', 4, 38],
        ['ball', 20, 12],
        ['hydrant', -34, -18],
        ['hydrant', 34, 10],
      ] as [string, number, number][]
    ).map(([k, x, z]) => ({ k, x, y: 0, z })),
    { k: 'vend', x: -43, y: 0, z: -33, yaw: Math.PI / 2 },
    { k: 'vend', x: 43, y: 0, z: -33, yaw: -Math.PI / 2 },
    { k: 'bell', x: 0, y: 5, z: -14 },
    ...AREAS.slice(1).flatMap((a) => (a.props || []).map((p) => ({ y: 0, ...p }))),
  ];
  return m;
}

// the 1v1 arena in the colours of the line
export function duel() {
  return arena({
    kind: 'duel',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    tick: gloom,
    skin: {
      wall: ['#e8dfcf', TEAL],
      shield: [RED, TEAL],
      pane: ['#c9616f', '#3f7f8f'],
      tower: [MUSTARD, STEEL],
      low: [CONCRETE[0], '#8a5a52'],
      glass: [GLASS, '#9dffcf'],
    },
    mid: [IRON, MUSTARD, LINE],
    tiles: [TILE, FLOOR, GROUT, INK, CREAM],
    out(m, b, twice) {
      twice((s) => {
        for (const [x, z] of [
          [20, 10],
          [-22, 2],
          [21, -12],
          [-8, 27],
          [9, 29],
        ]) {
          b.box('#e4d8c6', 2, 12, 2, x * s, 6, z * s, 0.07);
          b.box(TEAL, 2.1, 0.6, 2.1, x * s, 3.4, z * s, 0);
          b.box(IRON, 2.8, 0.5, 2.8, x * s, 11.8, z * s, 0.05);
        }
      });
    },
    ground(m, g) {
      flat(g, FLOOR, 120, 120, 0, 0, 0);
      for (const z of [-25, 25]) {
        flat(g, BED, 120, 4, 0, z, 0.03);
        for (const v of [-0.9, 0.9]) {
          g.box(RAIL, 120, 0.1, 0.16, 0, 0.08, z + v, 0);
        }
      }
    },
  });
}
