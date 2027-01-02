// A giant kitchen, and you are as small as a mouse on its counter: a toaster that throws you, a tap that floods the sink,
// a blender that sucks you in, stove plates that glow in turn.
import { Mesh, CircleGeometry, PlaneGeometry, MeshBasicMaterial, DoubleSide } from 'three';
import { G, V } from '../core.ts';
import {
  Plan,
  Batch,
  rise,
  pad,
  tidy,
  newMap,
  fix,
  spot,
  hash,
  thing,
  mats,
  INK,
  YEL,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { ball, both, disc, rrect, shell, union, where } from '../world/shapes.ts';
import { arena } from '../world/duel.ts';
import { covering } from './cover.ts';
import * as covers from './mapcovers.ts';

export const SCULPTS = ['kitchen', 'mapthings'];
const SKY = ['#5fb7e8', '#ffe9c4', '#fff1d6', 2.9],
  HEMI = ['#fff8e8', '#c79a72', 1.5];
const WOOD = ['#d99a52', '#c9863f'],
  CHEESE = ['#ffcf3a', '#ffc222'],
  BREAD = '#f2d39a',
  CRUST = '#b56f34';
const wood = (i, j, k) => WOOD[(i + (k >> 1) + j) & 1],
  cheese = (i, j) => CHEESE[(i + j) & 1];

// the sink, the blender, the plates: x, z
const SINK = { x0: -40, x1: -18, z0: -35, z1: -18 },
  TAP = 22,
  RUN = 13;
const BX = -26,
  BZ = 25,
  SPIN = 18,
  SUCK = 11,
  SPIT = 16;
const PLATES = [
    [20, 20],
    [32, 20],
    [32, 32],
    [20, 32],
  ],
  PR = 3.8,
  COOK = 5;
const hot = (i, t) => {
  const s = (((t - i * COOK) % (COOK * 4)) + COOK * 4) % (COOK * 4);
  if (s < 1.8) {
    return (s / 1.8) * 0.45;
  }
  if (s < COOK) {
    return 1;
  }
  if (s < COOK + 1) {
    return (COOK + 1 - s) * 0.45;
  }
  return 0;
};
const POP = 6;

// a cereal box: hollow, a wide way in on two sides
function cereal(P, name, x, z, w, d, h, c, c2) {
  const s = new Plan(name);
  s.fill(x, 0, z, w, h, d, (i, j, k) => {
    if (i > 0 && i < w - 1 && k > 0 && k < d - 1 && j < h - 1) {
      return null;
    }
    if (
      j < 5 &&
      (w < d
        ? (i == 0 || i == w - 1) && Math.abs(k - (d - 1) / 2) < 2
        : (k == 0 || k == d - 1) && Math.abs(i - (w - 1) / 2) < 2)
    ) {
      return null;
    }
    const u = w < d ? k : i;
    if (j == h - 1) {
      return c2;
    }
    if (j == 6 || (j == 7 && u % 4 < 2)) {
      return '#fff6e6';
    }
    if (j > 2 && j < 6 && u % 5 == 2) {
      return c2;
    }
    return c;
  });
  P.push(s);
}
function mug(P, name, cx, cz, r, h, c, door) {
  // round inside and out, where the handle is it stays as it is
  const handle = (x, z) =>
    door ? Math.abs(z - cz - 0.5) < 0.6 && x > cx + r - 0.6 : Math.abs(x - cx - 0.5) < 0.6 && z > cz + r - 0.6;
  const s = new Plan(name, { shape: where((x, _, z) => !handle(x, z), shell(disc(cx, cz, r + 0.3), 1.35)) });
  for (let x = -r; x < r; x++) {
    for (let z = -r; z < r; z++) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d > r + 0.15 || d < r - 1.1) {
        continue;
      }
      for (let y = 0; y < h; y++) {
        if (!(y < 4 && (door ? Math.abs(x + 0.5) : Math.abs(z + 0.5)) < 1.6)) {
          let colour2;
          if (y == h - 1) {
            colour2 = '#fff6e6';
          } else if (y == h - 3) {
            colour2 = '#ffffff';
          } else {
            colour2 = c;
          }
          s.set(cx + x, y, cz + z, colour2);
        }
      }
    }
  }
  for (let y = 1; y < h - 1; y++) {
    for (let i = 0; i < 2; i++) {
      if (y == 1 || y == h - 2 || i) {
        const q = r + i;
        if (door) {
          s.set(cx + q, y, cz, c);
        } else {
          s.set(cx, y, cz + q, c);
        }
      }
    }
  }
  tidy(s);
  P.push(s);
}
// a wedge to run up, full of holes
function wedge(P, name, x, z, dir) {
  const s = new Plan(name);
  s.ramp(x, z, 10, 5, dir, 2, cheese);
  for (let i = 0; i < 7; i++) {
    const u = x + 2 + Math.floor(hash(3, i + x + 60) * 7),
      v = z + (i % 2 ? 0 : 4),
      y = Math.floor(hash(4, i + z + 60) * 2);
    s.del(u, y, v);
    s.del(u + 1, y, v);
    if (i % 3 == 0) {
      s.del(u, y + 1, v);
    }
  }
  tidy(s);
  P.push(s);
}
// a loaf, or a roll: round on top and at the corners, as bread is (world/bend.ts). over, along, corner: how round
function loaf(P, name, x, z, w, d, [over, along, corner] = [2.3, 1.4, 1.5]) {
  const xc = x + w / 2,
    zc = z + d / 2;
  const top = (u, y, half, r) => {
    const a = Math.abs(u) - half + r,
      b = y - 5 + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
  };
  const skin = both(
      (x, y, z) => top(z - zc, y, d / 2, over),
      (x, y) => top(x - xc, y, w / 2, along),
      rrect(xc, zc, w / 2, d / 2, corner),
    ),
    s = new Plan(name, { shape: skin });
  s.fill(x, 0, z, w, 5, d, (i, j, k) => {
    if (j == 4 && (k == 0 || k == d - 1)) {
      return null;
    }
    if (j > 2 || k == 0 || k == d - 1) {
      if (j == 4 && i % 3 == 1) {
        return BREAD;
      }
      return CRUST;
    }
    return BREAD;
  });
  // what would stand out of the round crust is not there at all
  for (const [key, c] of s.cells) {
    if (skin(c.x + 0.5, c.y + 0.5, c.z + 0.5) > 0.15) {
      s.cells.delete(key);
    }
  }
  P.push(s);
}
function tomato(s, x, z, r) {
  for (let i = -r; i <= r; i++) {
    for (let k = -r; k <= r; k++) {
      for (let j = 0; j <= r * 2; j++) {
        if (Math.hypot(i, (j - r + 1) * 1.15, k) < r + 0.3) {
          s.set(x + i, j, z + k, (i + j + k) & 1 ? '#f0483a' : '#e23a30');
        }
      }
    }
  }
  s.set(x, r * 2 - 1, z, '#35a85a');
  s.set(x + 1, r * 2 - 1, z, '#35a85a');
  s.set(x, r * 2 - 1, z - 1, '#35a85a');
}

// push and throw only those that this page moves
const ours = (p) => p.alive && p.move != 'ride' && G.mine(p);
const throwUp = (p, v) => {
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(v.clone());
  } else {
    p.v.copy(v);
    p.ground = false;
  }
  p.fuel = 1;
};

// what is built of blocks here but is a thing gets its shape (mapcovers.ts)
function shapes(m, P) {
  const hang = covering(m),
    plan = (n) => P.find((p) => p.name == n);
  covers.cereal(hang, plan('flakes'), -20, -9, 6, 10, '#ff9a1f');
  covers.cereal(hang, plan('pops'), 19, -4, 6, 10, '#2f8df6');
  covers.cereal(hang, plan('loops'), -9, 30, 10, 6, '#35c46a');
  covers.mug(hang, plan('mug'), 32, -8, '#ee2f78');
  covers.mug(hang, plan('cup'), -31, -4, '#23a99b');
  covers.mug(hang, plan('jug'), -4, -24, '#7c3df0');
  covers.bread(hang, plan('loaf'), 28, -41, 11, 6);
  covers.bun(hang, plan('roll'), 10, 36, 38.5);
}

export function match() {
  const m = newMap('kitchen', 44, 44, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, land: [47, 47], minX: 33, without: ['ice'] });
  m.hazard = (x, y, z, t) => {
    if (y < 0.6) {
      for (let i = 0; i < PLATES.length; i++) {
        const q = PLATES[i];
        if (Math.hypot(x - q[0], z - q[1]) < PR) {
          return t === undefined || hot(i, t) > 0.9 ? 'magma' : '';
        }
      }
    }
    return '';
  };

  // ---------- the island in the middle: a chopping table to stand on and walk under
  const isle = new Plan('island');
  isle.fill(-8, 4, -6, 16, 1, 12, wood);
  for (const x of [-8, 6]) {
    for (const z of [-6, 4]) {
      isle.fill(x, 0, z, 2, 4, 2, CRUST);
    }
  }
  rise(isle, -18, 0, -2, 10, 4, 'e', 2, (i, q) => WOOD[q & 1]);
  rise(isle, 8, 0, -2, 10, 4, 'w', 2, (i, q) => WOOD[q & 1]);
  isle.fill(-2, 5, -6, 4, 2, 2, cheese);
  isle.fill(-2, 5, 4, 4, 2, 2, (i, j) => (j ? '#f0483a' : '#35a85a'));
  P.push(isle);

  // ---------- the toaster. It never breaks. In the slots you wait for the pop. The blocks only carry: it is sculpted
  const toast = new Plan('toaster', { hard: 1, unseen: 1 });
  toast.fill(14, 0, -32, 12, 5, 10, (i, j, k) =>
    ((i > 1 && i < 5) || (i > 6 && i < 10)) && k > 1 && k < 8 && j > 1 ? null : INK,
  );
  rise(toast, 4, 0, -29, 10, 4, 'e', 2, () => INK);
  P.push(toast);
  for (const n of ['toaster', 'toaster_face', 'toaster_bits']) {
    b.thing('kitchen_' + n, 20, 0, -27);
  }
  b.thing('kitchen_board', 4, 0, -27);
  const slots = [
    [17.5, -27],
    [22.5, -27],
  ].map(([x, z]) => {
    const q = { p: V(x, 2, z), r: 0, up: 31 };
    m.pads.push(q);
    return q;
  });

  // ---------- the sink, and the shelves on two walls
  const sink = new Plan('sink', { hard: 1, unseen: 1 });
  for (const z of [SINK.z0, SINK.z1 - 1]) {
    sink.fill(SINK.x0, 0, z, 22, 2, 1, (i) => (i > 8 && i < 14 ? null : INK));
  }
  sink.fill(SINK.x0, 0, SINK.z0 + 1, 1, 2, 15, INK);
  for (const z of [SINK.z0 + 1, SINK.z1 - 5]) {
    sink.fill(SINK.x1 - 1, 0, z, 1, 2, 4, INK);
  }
  P.push(sink);
  b.thing('kitchen_sink', (SINK.x0 + SINK.x1) / 2, 0, (SINK.z0 + SINK.z1) / 2);
  const shelf = new Plan('shelf');
  shelf.fill(-14, 8, -44, 24, 1, 5, wood);
  rise(shelf, -32, 0, -43, 18, 4, 'e', 2, (i, q) => WOOD[q & 1]);
  for (const x of [-14, -3, 8]) {
    shelf.fill(x, 0, -44, 1, 8, 1, CRUST);
  }
  for (const x of [-10, 2]) {
    shelf.fill(x, 9, -44, 3, 3, 2, (i, j) => (j == 2 ? '#fff6e6' : '#2fb58f'));
  }
  P.push(shelf);
  const west = new Plan('rack');
  west.fill(-44, 6, -10, 5, 1, 20, wood);
  rise(west, -44, 0, 10, 14, 4, 'n', 2, (i, q) => WOOD[q & 1]);
  for (const z of [-10, 0, 9]) {
    west.fill(-44, 0, z, 1, 6, 1, CRUST);
  }
  west.fill(-44, 7, -2, 2, 3, 3, (i, j) => (j == 2 ? '#fff6e6' : '#7c3df0'));
  P.push(west);

  // ---------- food and crockery
  cereal(P, 'flakes', -20, -9, 6, 10, 9, '#ff9a1f', '#7c3df0');
  cereal(P, 'pops', 19, -4, 6, 10, 9, '#2f8df6', '#ffcb1f');
  cereal(P, 'loops', -9, 30, 10, 6, 9, '#35c46a', '#ee2f78');
  mug(P, 'mug', 32, -8, 4, 6, '#ee2f78', 1);
  mug(P, 'cup', -31, -4, 4, 6, '#23a99b', 0);
  mug(P, 'jug', -4, -24, 4, 6, '#7c3df0', 1);
  wedge(P, 'cheddar', 4, 13, 'e');
  wedge(P, 'edam', -16, -36, 'w');
  loaf(P, 'loaf', 28, -41, 11, 6);
  loaf(P, 'roll', 6, 36, 8, 5, [2.4, 3, 2.2]);
  // the tomatoes are round, the sugar cubes beside them stay cubes
  const tomatoes = (
    [
      [-39, -40, 3],
      [39, 10, 2],
    ] as number[][]
  ).map(([x, z, r]) => ball(x + 0.5, r - 0.5, z + 0.5, r + 0.5, 1 / 1.15));
  const food = new Plan('food', { shape: union(...tomatoes) });
  tomato(food, -39, -40, 3);
  tomato(food, 39, 10, 2);
  for (const [x, z, n] of [
    [-36, 38, 3],
    [12, -17, 2],
    [-14, 40, 2],
    [36, -20, 3],
    [-38, 18, 2],
    [26, -14, 2],
  ]) {
    for (let j = 0; j < n; j++) {
      food.fill(x, j * 2, z + j, 2, 2, 2, (i, q, k) => ((i + q + k) & 1 ? '#ffffff' : '#e8eefc'));
    }
  }
  P.push(food);
  m.plans = P;

  // ---------- giant cutlery: it does not break
  b.thing('kitchen_fork', -10.35, 0, -12);
  fix(m, -18, 0, -13, 10, 1, 2);
  fix(m, -8, 0, -14, 2, 1, 4);
  // a knife stuck on its edge, and a spoon
  b.thing('kitchen_knife', -4, 0, 17.5);
  fix(m, -10, 0, 17, 12, 2, 1);
  b.thing('kitchen_spoon', 33.5, 0, 2);
  fix(m, 27, 0, 1, 9, 1, 2);
  fix(m, 36, 0, 0, 4, 1, 4);

  // ---------- the tap over the sink
  b.thing('kitchen_tap', -42, 0, -26.5);
  m.posts.push({ x: -42, z: -26.5, r: 1.1, h: 12 });

  // ---------- the blender: a ring of ribs to walk between, a lid high up
  g.cyl(INK, 5.6, 5.6, 0.03, BX, 0.05, BZ, 0, 32);
  g.cyl('#8d97b4', 5.1, 5.1, 0.03, BX, 0.065, BZ, 0, 32);
  g.cyl('#b9c3da', 2, 2, 0.03, BX, 0.08, BZ, 0, 24);
  b.thing('kitchen_blender', BX, 0, BZ);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.785;
    m.posts.push({ x: BX + Math.cos(a) * 5, z: BZ + Math.sin(a) * 5, r: 0.6, h: 11 });
  }

  // ---------- the stove: black glass, four rings, fat knobs
  g.box(INK, 26, 0.03, 26, 26, 0.045, 26, 0);
  g.box('#2c2748', 25.2, 0.03, 25.2, 26, 0.06, 26, 0);
  for (const [x, z] of PLATES) {
    g.cyl('#8d97b4', PR + 0.35, PR + 0.35, 0.02, x, 0.075, z, 0, 32);
    g.cyl('#453d66', PR, PR, 0.02, x, 0.09, z, 0, 32);
    g.cyl('#2c2748', 2.2, 2.2, 0.02, x, 0.1, z, 0, 24);
    g.cyl('#453d66', 1, 1, 0.02, x, 0.11, z, 0, 18);
  }
  for (const x of [18, 24, 30, 36]) {
    b.thing('kitchen_knob', x, 0, 41.5, x);
    m.posts.push({ x, z: 41.5, r: 1.2, h: 1.7 });
  }

  // the HOT sign: a spoon and a whisk hold it up
  b.thing('kitchen_sign', 26, 0, 40.12, Math.PI);
  for (const x of [23.7, 28.3]) {
    m.posts.push({ x, z: 40.12, r: 0.18, h: 3.6 });
  }

  // ---------- the counter, and the rest of the kitchen far beyond it
  g.box('#eadfc8', 96, 1, 96, 0, -0.52, 0, 0);
  for (let x = -44; x < 48; x += 8) {
    for (let z = -44; z < 48; z += 8) {
      if (((x + z + 88) / 8) % 2) {
        g.box('#e2d3b6', 8, 0.02, 8, x, -0.005, z, 0);
      }
    }
  }
  g.box('#8a6a50', 96.6, 0.4, 96.6, 0, -1.1, 0, 0);
  g.box('#d99a52', 95, 20, 95, 0, -11.3, 0, 0);
  g.box('#b9c9e8', 200, 0.2, 200, 0, -22, 0, 0);
  b.box('#bfe6df', 130, 52, 2, 0, 14, -56, 0.1);
  for (let x = -64; x <= 64; x += 8) {
    b.box('#a3d3cc', 0.25, 52, 0.1, x, 14, -54.9, 0);
  }
  for (let y = 0; y <= 40; y += 8) {
    b.box('#a3d3cc', 130, 0.25, 0.1, 0, y, -54.9, 0);
  }
  b.thing('kitchen_window', 12, 20, -55);
  b.thing('kitchen_fridge', 62, -22, -20, -Math.PI / 2);
  for (const z of [-30, -10, 10, 30]) {
    b.thing(z == 10 ? 'kitchen_cupboard_open' : 'kitchen_cupboard', -57, 20, z, Math.PI / 2);
  }
  // jars on the counter edge: x, z, what is in it, its colour, its size
  for (const [x, z, n, c, k] of [
    [-49, 34, 'pickles', '#8fc93a', 1.13],
    [-49, 22, 'beans', '#d2502e', 1.17],
    [49, 30, 'sweets', '#ff4fa0', 1.18],
    [-20, 50, 'pickles', '#c9c23a', 1.02],
    [30, 50, 'sweets', '#7c3df0', 0.86],
  ] as [number, number, string, string, number][]) {
    b.thing('kitchen_' + n, x, 0, z, Math.atan2(-x, -z), k, c);
  }
  for (const [x, y, z, up] of [
    [-12, 0, -27, 26],
    [13, 0, 5, 26],
    [-18, 0, 12, 27],
    [40, 0, -34, 27],
    [-40, 0, 36, 24],
    [10, 0, -38, 27],
  ]) {
    pad(b, m, x, y, z, up);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // ---------- what moves, all by the clock of the match
  m.own = [];
  const flat = (geo, c, x, y, z) => {
    const mat = new MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide });
    m.own.push(mat);
    const o = new Mesh(geo, mat);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, z);
    m.root.add(o);
    return o;
  };
  const glows = PLATES.map(([x, z]) => flat(new CircleGeometry(PR, 32), '#ff5a1f', x, 0.14, z));
  const cores = PLATES.map(([x, z]) => flat(new CircleGeometry(2.1, 24), '#ffcb1f', x, 0.16, z));
  const pool = flat(new PlaneGeometry(21, 15), '#4fd0f0', (SINK.x0 + SINK.x1) / 2, 0.1, (SINK.z0 + SINK.z1) / 2);
  const pour = new Batch();
  pour.cyl('#8fe6ff', 0.55, 0.75, 10, 0, 5, 0, 0.04, 10);
  const stream = pour.mesh(mats.decor);
  stream.position.set(-31, 0, -26.5);
  m.root.add(stream);
  const streaks = [];
  for (let i = 0; i < 9; i++) {
    const o = flat(new PlaneGeometry(2.4, 0.25), '#ffffff', 0, 0.5, SINK.z0 + 2.5 + i * 1.5);
    streaks.push(o);
  }
  const blades = thing('kitchen_blades');
  blades.position.set(BX, 0.22, BZ);
  m.root.add(blades);
  const slices = [],
    levers = [];
  for (const q of slots) {
    const o = thing('kitchen_toast');
    m.root.add(o);
    slices.push(o);
    const k = thing('kitchen_lever');
    k.position.set(q.p.x, 4, -21.6);
    m.root.add(k);
    levers.push(k);
  }
  // the slots glow as the pop comes near
  const warm = slots.map((q) => flat(new CircleGeometry(1.7, 24), '#ffb02e', q.p.x, 2.08, q.p.z));
  const out = V(),
    spat = { n: -1 };
  let popped = -1,
    ran = -1;
  m.tick = (t) => {
    const menu = G.mode == 'menu',
      T = menu ? t : G.time,
      dt = G.dt || 0;
    glows.forEach((o, i) => {
      const k = hot(i, T);
      o.visible = cores[i].visible = k > 0;
      o.material.opacity = k * (0.8 + Math.sin(t * 14) * 0.08);
      cores[i].material.opacity = k > 0.9 ? 0.75 + Math.sin(t * 9) * 0.2 : 0;
    });
    // the toaster
    const s = T % POP,
      pop = Math.floor(T / POP),
      armed = s < 0.45 && T > 1;
    slots.forEach((q) => (q.r = armed ? 1.7 : 0));
    for (const o of warm) {
      if (armed) {
        o.material.opacity = 0.9;
      } else if (s > POP - 2) {
        o.material.opacity = (s - POP + 2) * 0.3 * (1 + Math.sin(t * 16) * 0.4);
      } else {
        o.material.opacity = 0;
      }
    }
    slices.forEach((o, i) => {
      const u = s < 1.1 ? s / 1.1 : 0;
      o.position.set(slots[i].p.x, 2.2 + Math.sin(u * Math.PI) * 10, -27);
      o.rotation.z = u * Math.PI * 2 * (i ? 1 : -1);
      o.visible = u > 0 || s > 1.1;
    });
    for (const o of levers) {
      o.position.y = s < 0.45 ? 4 : 4 - Math.min(1, (s / POP) * 1.2) * 2.6;
    }
    if (armed && pop != popped) {
      popped = pop;
      if (!menu) {
        G.audio?.play?.('boing', { p: slots[0].p, vol: 1, pitch: 0.7 });
      }
    }
    // the tap
    const w = (T % TAP) - RUN,
      level = w < 0 ? 0 : Math.min(1, w / 2, (TAP - RUN - w) / 1.5);
    stream.visible = w >= 0;
    stream.scale.set(1 + Math.sin(t * 20) * 0.1, 1, 1 + Math.cos(t * 17) * 0.1);
    pool.visible = level > 0;
    pool.material.opacity = 0.65 * level;
    pool.position.y = 0.1 + level * 0.6;
    streaks.forEach((o, i) => {
      const u = (t * 0.5 + i * 0.37) % 1;
      o.visible = level > 0.3;
      o.position.x = SINK.x0 + 2 + u * 20;
      o.position.y = pool.position.y + 0.04;
      o.material.opacity = level * Math.sin(u * Math.PI) * 0.8;
    });
    if (w >= 0 && Math.floor(T / TAP) != ran) {
      ran = Math.floor(T / TAP);
      if (!menu) {
        G.audio?.play?.('splash', { p: stream.position, vol: 1, pitch: 0.7 });
      }
    }
    // the blender
    const q = T % SPIN,
      turn = Math.floor(T / SPIN),
      suck = q > SUCK && q < SPIT;
    let choice;
    if (suck) {
      choice = 22;
    } else if (q > SUCK - 1.5 && q < SUCK) {
      choice = 7;
    } else {
      choice = 0.8;
    }
    blades.rotation.y += (G.raw || 0) * choice;
    if (menu || G.mode == 'duel') {
      return;
    }
    const spit = q >= SPIT && q < SPIT + 0.5 && spat.n != turn;
    if (spit) {
      spat.n = turn;
      G.audio?.play?.('pop', { p: blades.position, vol: 1, pitch: 0.5 });
      G.fx?.ring?.(blades.position.clone(), 6, 0.4, CYAN, true);
    }
    for (const p of G.players.values()) {
      if (!ours(p)) {
        continue;
      }
      const x = p.p.x,
        z = p.p.z,
        dx = BX - x,
        dz = BZ - z,
        d = Math.hypot(dx, dz);
      if (suck && d < 14 && d > 0.6 && p.p.y < 9) {
        const v = Math.min(d, (8 - d * 0.35) * dt);
        p.p.x += (dx / d) * v;
        p.p.z += (dz / d) * v;
      }
      if (spit && d < 5 && p.p.y < 9) {
        const a = hash(5, turn) * 6.283 + d;
        throwUp(p, out.set(Math.cos(a) * 17, 20, Math.sin(a) * 17));
      }
      if (level > 0.35 && p.p.y < 1.6 && x > SINK.x0 && x < SINK.x1 + 6 && z > SINK.z0 && z < SINK.z1) {
        p.p.x += 7.5 * level * dt;
        p.p.z += (-26.5 - z) * 0.25 * level * dt;
      }
    }
  };
  m.labels.push(
    { t: 'HOT', c: '#ff8a5a', x: 26, y: 3, z: 40, w: 5, ry: Math.PI, bare: true },
    { t: 'SNACKS', c: YEL, x: -22, y: 11, z: -54.5, w: 14 },
    { t: 'NO MICE', c: CYAN, x: -30, y: 22, z: -54.5, w: 16 },
  );
  m.spawns = [
    [-40, 0, 40],
    [-18, 0, 42],
    [2, 0, 42],
    [41, 0, 42],
    [42, 0, 24],
    [42, 0, -18],
    [42, 0, -43],
    [14, 0, -40],
    [-6, 0, -34],
    [-42, 0, -15],
    [-42, 0, 30],
    [-14, 0, 12],
    [12, 0, -12],
    [-28, 0, 8],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [0.5, 5, 0.5],
    [15, 5, -23],
    [4.5, 9, -41.3],
    [-41.5, 7, -6],
    [-26, 0, 8],
    [12, 0, 25],
    [28, 0, 8],
    [-6, 0, -38],
    [0, 0, 40],
    [-36, 0, 14],
    [34, 0, -24],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-14, 0, 31, 0),
    buggy2: spot(14, 0, 9, 2),
    tank: spot(-17, 0, 8, 1),
    chopper: spot(7, 0, -34, 2),
    banana: V(0.5, 5.5, 2),
    power: [
      [-2, 5, 2],
      [17.5, 2, -27],
      [-6, 9, -41.5],
      [-41.5, 7, 4],
      [BX, 0, BZ],
      [-29, 0, -26.5],
      [26, 0, 26],
      [0, 0, -2],
      [32, 0, -8],
      [22, 0, 1],
      [-4, 0, 33],
      [41, 0, 15],
      [-4, 0, -24],
    ].map((p) => V(...p)),
  };
  m.props = [
    { k: 'ball', x: -12, z: 23 },
    { k: 'ball', x: 12, z: 30 },
    { k: 'ball', x: 20, z: -16 },
    { k: 'ball', x: -34, z: 10 },
    { k: 'barrel', x: -24, z: -13 },
    { k: 'barrel', x: 13, z: -22 },
    { k: 'barrel', x: 40, z: -8 },
    { k: 'barrel', x: -20, z: 40 },
    { k: 'barrel', x: 20, z: 42 },
    { k: 'gas', x: 38, z: -28 },
    { k: 'gas', x: -36, z: 30 },
    { k: 'bell', x: 2, z: 8 },
  ];
  shapes(m, P);
  return m;
}

export const duel = () =>
  arena({
    kind: 'kitchen1v1',
    sky: SKY,
    hemi: HEMI,
    land: [24, 29],
    skin: {
      wall: ['#ef3f63', '#2f8df6'],
      shield: ['#ff9a1f', '#7c3df0'],
      pane: ['#ffcf3a', '#ffc222'],
      tower: ['#f2d39a', '#b56f34'],
      low: ['#ffffff', '#e8eefc'],
      glass: ['#9fe4ff', '#d6f6ff'],
    },
    mid: ['#b56f34', '#d99a52', '#c9863f'],
    tiles: ['#eadfc8', '#f2e2d6', '#dfe8f4', INK, '#fff1dc'],
    ground: (m, g) => {
      g.box('#eadfc8', 50, 1, 60, 0, -0.52, 0, 0);
      g.box('#b9c9e8', 200, 0.2, 200, 0, -22, 0, 0);
      g.box('#d99a52', 49, 20, 59, 0, -11.3, 0, 0);
      m.sea = null;
    },
    out(m, b, twice) {
      twice((s) => {
        // tall ones, to look over the wall: x, z, what is in it, its colour, how much it is drawn out
        for (const [x, z, n, c, h] of [
          [20, 8, 'pickles', '#8fc93a', 1.55],
          [-21, 16, 'beans', '#d2502e', 1.6],
          [11, 26, 'sweets', '#ff4fa0', 1.4],
        ] as [number, number, string, string, number][]) {
          const o = thing('kitchen_' + n, c);
          o.position.set(x * s, 0, z * s);
          o.rotation.y = Math.atan2(-x * s, -z * s);
          o.scale.set(0.9, h, 0.9);
          m.root.add(o);
        }
        b.box('#bfe6df', 30, 22, 2, 0, 10, s * 32, 0.12);
      });
    },
  });
