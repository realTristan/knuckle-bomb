// Out at sea: a small island in the middle of clear deep water, an old galleon, a fishing boat, a yacht and a wreck round it,
// and everything that can be blown up with a pump in between. Nobody sinks, nothing bites.
import * as THREE from 'three';
import { V, clamp } from '../core.ts';
import {
  Plan,
  Batch,
  rise,
  hull,
  palm,
  tidy,
  newMap,
  fix,
  spot,
  hash,
  mats,
  crowd,
  thing,
  INK,
  YEL,
  CREAM,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { level } from '../world/shapes.ts';
import { herd } from './herd.ts';
import { cells } from './cover.ts';
import { hullbits, shipshape, type Hull } from './shipsb.ts';
import { dress } from './dress.ts';
import { ground, seabed } from '../world/water.ts';
import { inflate } from '../world/soft.ts';
import * as toys from '../world/toys.ts';

export const SCULPTS = ['sea', 'extra', 'mapthingsb'];

// the surface. Decks and inflatables are a little higher, at 5. Blocks of ships start at 4, smooth keels hang below
const DEEP = 4.3,
  LINE = 4;
const SKY = ['#0f7fd6', '#c8f1ff', '#fff3d6', 3.1],
  HEMI = ['#e9fbff', '#5fa9bd', 1.45];
const WOOD = ['#a8623a', '#b9713f', '#9c5833'],
  plank = (i, k) => WOOD[(i * 3 + (k >> 2) + 300) % 3];
// warm cliff in layers, not one grey wall
const ROCK = [
    ['#d98b5f', '#cf8055'],
    ['#f0bd7e', '#e8b273'],
    ['#b9705a', '#ad6650'],
    ['#e3a06c', '#d99562'],
  ],
  rock = (x, y, z) => ROCK[(y >> 1) % 4][(x * 7 + z * 5 + 999) % 2];

const up = (s, by) => {
  const L = [...s.cells.values()];
  s.cells.clear();
  for (const q of L) {
    s.set(q.x, q.y + by, q.z, q.c, { glass: q.glass, a: q.a, bx: q.bx, bz: q.bz });
  }
  return s;
};
// a chain from a hull down to its anchor in the sand
function chain(b, e, f, sag) {
  const at = (t) =>
    V(...e)
      .lerp(V(f[0], 1.45, f[2]), t)
      .setY(e[1] + (1.45 - e[1]) * t + Math.sin(t * Math.PI) * sag);
  const n = Math.ceil(at(0).distanceTo(at(1)) / 0.82),
    q = new THREE.Quaternion(),
    r = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const a = at(i / n),
      d = at((i + 1) / n),
      p = a.clone().add(d).multiplyScalar(0.5);
    r.setFromQuaternion(q.setFromUnitVectors(V(0, 0, 1), d.sub(a).normalize()));
    b.thing('sea_chain', p.x, p.y, p.z, [r.x, r.y, r.z]);
  }
  b.thing('sea_anchor', f[0], 0, f[2], Math.atan2(f[0] - e[0], f[2] - e[2]) + Math.PI / 2);
}
// what is under water of a ship: round, solid, and nothing to blow up
function keel(m, b, { x, z, len, along }, half, c, _line = CREAM) {
  const L = len >> 1,
    P = [],
    ix = [],
    rows = [
      [1, 4.02],
      [0.99, 3.45],
      [0.92, 2.5],
      [0.6, 1.6],
      [0.05, 1.15],
      [-0.05, 1.15],
      [-0.6, 1.6],
      [-0.92, 2.5],
      [-0.99, 3.45],
      [-1, 4.02],
    ],
    n = rows.length;
  for (let u = -L; u <= L + 1; u++) {
    const w = u > L ? 0.12 : half(u) + 0.5,
      t = clamp((u - L + 6) / 7, 0, 1),
      rear = u == -L ? 0.92 : 1;
    for (const [v, y] of rows) {
      const a = u + t * (y - 2.5) * 0.25,
        e = v * w * rear;
      P.push(
        ...(along == 'x'
          ? [x + a, y + t * t * (4 - y) * 0.55, z + 0.5 + e]
          : [x + 0.5 + e, y + t * t * (4 - y) * 0.55, z + a]),
      );
    }
    if (u > -L) {
      for (let i = 0; i < n - 1; i++) {
        const s = (u + L) * n + i;
        ix.push(s, s - n, s + 1, s + 1, s - n, s - n + 1);
      }
    }
  }
  for (let i = 1; i < n - 1; i++) {
    ix.push(0, i, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  b.add(g, c, b.at(0, 0, 0), 0.05);
  for (let u = -L; u <= L; u++) {
    for (const [y, less] of [
      [3, 0],
      [2, 1],
      [1, 3],
    ]) {
      const h = half(u) - less;
      if (h >= 0) {
        if (along == 'x') {
          fix(m, x + u, y, z - h, 1, 1, h * 2 + 1);
        } else {
          fix(m, x - h, y, z + u, h * 2 + 1, 1, 1);
        }
      }
    }
  }
  // and a chain to the sand
  const e = along == 'x' ? [x + L - 1, 4.4, z + 0.5] : [x + 0.5, 4.4, z + L - 1],
    f = along == 'x' ? [x + L + 4, 0.2, z + 2.5] : [x + 2.5, 0.2, z + L + 4];
  chain(b, e, f, 0.6);
}

// ------------------------------------------------------------------ the island

// how high the sand lies: flat on top, a beach, and then down to the sea floor
const ragged = (x, z) => {
  const a = Math.atan2(z, x);
  return Math.hypot(x, z) + Math.sin(a * 3 + 0.6) * 0.9 + Math.sin(a * 5 + 2) * 0.45;
};
function sand(x, z) {
  const e = ragged(x, z);
  if (e < 9) {
    return 6;
  }
  if (e < 13.4) {
    return 6 - (e - 9) * 0.4;
  }
  return Math.max(0, 4.24 - (e - 13.4) * 0.78);
}
const RING = { x: 0, z: -1 };
function island(P, m, b) {
  P.push(ground(m, sand, 21));
  const { x: X, z: Z } = RING,
    r0 = (y) => 6.7 - (y - 6) * 0.5,
    ragged = (a, y) => r0(y) + Math.sin(a * 4 + y * 0.5) * 0.5 + Math.sin(a * 9) * 0.3;
  // a round rock, ledge by ledge
  const crag = (x, y, z) => {
    const a = Math.atan2(z - Z - 0.5, x - X - 0.5);
    return Math.hypot(x - X - 0.5, z - Z - 0.5) - ragged(a, Math.floor(y)) - 0.3;
  };
  const s = new Plan('hill', { shape: level(crag) });
  for (let y = 6; y < 13; y++) {
    for (let x = -9; x <= 9; x++) {
      for (let z = -8; z <= 8; z++) {
        const a = Math.atan2(z, x),
          d = Math.hypot(x, z),
          out = ragged(a, y);
        if (d > out) {
          continue;
        }
        s.set(
          X + x,
          y,
          Z + z,
          (d > out - 1.1 && y > 10) || y == 12
            ? ['#6fc95a', '#7fd668', '#62b94f'][(x * 5 + z * 3 + 99) % 3]
            : rock(x, y, z),
        );
      }
    }
  }
  // the cave: a tunnel from beach to beach, a round hall in the middle and a hole in its roof
  for (let x = -9; x <= 9; x++) {
    for (let z = -8; z <= 8; z++) {
      for (let y = 6; y < 12; y++) {
        const d = Math.hypot(x, z);
        if (
          (Math.abs(z) < 2 && y < 10) ||
          (Math.abs(x) < 2 && z > 0 && y < 9) ||
          (d < 3.6 && y < 11) ||
          (Math.abs(x + 0.5) < 1.6 && Math.abs(z + 0.5) < 1.6)
        ) {
          s.del(X + x, y, Z + z);
        }
      }
    }
  }
  for (const x of [-2, -1, 0, 1]) {
    for (const z of [-2, -1, 0, 1]) {
      s.del(X + x, 12, Z + z);
    }
  }
  // a path round the outside to the top
  for (let i = 0; i < 30; i++) {
    const a = 2.5 + i * 0.19,
      y = 6 + Math.floor(i * 0.24),
      r = r0(y) + 1;
    for (let q = -1.6; q < 1.8; q += 0.55) {
      const x = X + Math.round(Math.cos(a) * (r + q)),
        z = Z + Math.round(Math.sin(a) * (r + q));
      for (let j = 6; j <= Math.min(12, y); j++) {
        if (
          !s.cells.has(x + ',' + j + ',' + z) &&
          !(Math.abs(z - Z) < 2 && Math.abs(x) > 2 && j < 10) &&
          !(Math.abs(x) < 2 && z > Z && j < 9) &&
          Math.hypot(x - X, z - Z) > 3.7
        ) {
          s.set(x, j, z, j == y ? '#e8c98c' : rock(x, j, z));
        }
      }
    }
  }
  tidyOn(s, 6);
  P.push(s);
  // gems in the hall, for the light
  for (const [x, z, c] of [
    [-1.9, -1.75, CYAN],
    [2.1, -2.1, PINK],
    [-3.2, 0.9, YEL],
  ] as [number, number, string][]) {
    b.thing('sea_gems', X + x + 0.3, 6, Z + z + 0.15, x, 1, c);
  }

  // the lookout on the hill: a hut on legs under a straw roof
  const h = new Plan('hut'),
    hx = X - 3,
    hz = Z - 3;
  for (const [x, z] of [
    [0, 0],
    [5, 0],
    [0, 5],
    [5, 5],
  ]) {
    h.fill(hx + x, 13, hz + z, 1, 10, 1, (i, j) => (j % 3 == 2 ? '#7a4a2c' : '#8d5a3a'));
  }
  h.fill(hx - 1, 17, hz - 1, 8, 1, 8, (i, j, k) => (i > 2 && i < 5 && k > 2 && k < 5 ? null : plank(i, k)));
  for (let i = -1; i < 7; i++) {
    for (const k of [-1, 6]) {
      if (i < 1 || i > 4) {
        h.set(hx + i, 18, hz + k, i % 2 ? '#d9a866' : '#c98a52');
        h.set(hx + k, 18, hz + i, i % 2 ? '#d9a866' : '#c98a52');
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    for (let i = j - 1; i < 7 - j; i++) {
      for (let k = j - 1; k < 7 - j; k++) {
        if (j == 3 || i <= j || i >= 5 - j || k <= j || k >= 5 - j) {
          h.set(hx + i, 22 + j, hz + k, (i + k + j) % 2 ? '#e8c55c' : '#d9ad45');
        }
      }
    }
  }
  P.push(h);
  b.beam(INK, 0.09, [X, 26, Z], [X, 30, Z]);
  b.thing('common_flagtop', X, 30, Z, 0.6);
  b.thing('common_flag', X, 29.2, Z, -0.4, 1, PINK);

  // cover on the beach: a sand castle, a bar, boards stuck in the sand
  const c = new Plan('castle', { smooth: 1 }),
    castle = (x, z) => {
      const y = Math.ceil(sand(x + 1.5, z + 1.5) - 0.05);
      sandcastle(m, x, y, z);
      c.fill(x, y - 1, z, 3, 3, 3, (i, j, k) => (j == 2 && (i + k) % 2 ? null : '#e9c580'));
      for (const [a, e] of [
        [-1, -1],
        [3, -1],
        [-1, 3],
        [3, 3],
      ]) {
        c.fill(x + a, y - 2, z + e, 1, 4, 1, (i, j) => (j == 3 ? '#f2d797' : '#dcb36c'));
      }
    };
  castle(8, 5);
  castle(-10, -8);
  P.push(c);
  const bar = new Plan('bar');
  bar.fill(-4, 6, 8, 6, 2, 1, (i, j) => (j ? '#f2d797' : ['#ff8a1e', '#ffa647'][i % 2]));
  for (const x of [-4, 1]) {
    bar.fill(x, 8, 8, 1, 3, 1, '#8d5a3a');
  }
  bar.fill(-5, 11, 6, 8, 1, 4, (i, j, k) => ((i + k) % 2 ? '#e8c55c' : '#d9ad45'));
  for (const x of [-4, 1]) {
    bar.fill(x, 6, 6, 1, 5, 1, '#8d5a3a');
  }
  P.push(bar);
  for (const [x, z, h, a] of [
    [9.2, -6.5, 12, 1],
    [-9.4, 2.8, 12.6, 4],
    [7.5, 9, 11.6, 0.5],
    [-7, 9, 11.8, 2.6],
    [-2.5, -11, 12.4, 3.4],
    [11, 1.5, 11, 1.6],
  ]) {
    palm(b, m, x, z, h, a);
  }
  // boards face the sea, one has met it
  for (const [x, z, c1, a, name] of [
    [5.5, -10, PINK, 0.3, 'board'],
    [-11.3, -3.2, CYAN, 1.9, 'bitten'],
    [3.6, 11.3, YEL, 2.8, 'board'],
  ] as [number, number, string, number, string][]) {
    const y = sand(x, z);
    b.thing('sea_' + name, x, y, z, [0, a + Math.PI, 0.1], 1, c1);
    m.posts.push({ x, z, r: 0.4, y, h: y + 2.8 });
  }
  // little things: towels that lie as the sand does, a bucket, a crab
  const tilt = new THREE.Quaternion(),
    turn = new THREE.Quaternion(),
    r = new THREE.Euler();
  for (const [x, z, c1, a] of [
    [10.3, 3.8, '#ff6f61', 0.4],
    [-9.8, 6, '#4fa3e0', 1.2],
    [-3, 12, '#35c46a', 2],
  ] as [number, number, string, number][]) {
    tilt.setFromUnitVectors(
      V(0, 1, 0),
      V(sand(x - 0.7, z) - sand(x + 0.7, z), 1.4, sand(x, z - 0.7) - sand(x, z + 0.7)).normalize(),
    );
    r.setFromQuaternion(tilt.multiply(turn.setFromAxisAngle(V(0, 1, 0), a)));
    b.thing('sea_towel', x, sand(x, z), z, [r.x, r.y, r.z], 1, c1);
  }
  b.thing('sea_bucket', 9.4, sand(9.4, 9), 9, 0.8);
  b.thing('sea_crab', -8, sand(-8, 10.4), 10.4, -0.6);
}
// the shapes over a castle of blocks: a round tower on each corner, a face with a grin on each side
function sandcastle(m, x, y, z) {
  const bits = [];
  for (const [a, e] of [
    [-1, -1],
    [3, -1],
    [-1, 3],
    [3, 3],
  ]) {
    const at = [x + a + 0.5, y - 2, z + e + 0.5],
      yaw = Math.atan2(a - 1, e - 1);
    bits.push({ n: 'turretfoot', at, yaw, hold: cells([x + a, y - 2, z + e, 1, 2, 1]) });
    bits.push({ n: 'turrettop', at: [at[0], y, at[2]], yaw, hold: cells([x + a, y, z + e, 1, 2, 1]) });
  }
  for (const [u, v, yaw, hold] of [
    [1.5, 3, 0, [x, y - 1, z + 2, 3, 2, 1]],
    [1.5, 0, Math.PI, [x, y - 1, z, 3, 2, 1]],
    [3, 1.5, Math.PI / 2, [x + 2, y - 1, z, 1, 2, 3]],
    [0, 1.5, -Math.PI / 2, [x, y - 1, z, 1, 2, 3]],
  ] as [number, number, number, [number, number, number, number, number, number]][]) {
    bits.push({ n: 'keepface', at: [x + u, y - 1, z + v], yaw, hold: cells(hold) });
  }
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 3; k++) {
      if (!((i + k) % 2)) {
        bits.push({ n: 'merlon', at: [x + i + 0.5, y + 1, z + k + 0.5], hold: [[x + i, y + 1, z + k]] });
      }
    }
  }
  herd(m, bits);
}
// what stands on the sand counts from there, not from the sea floor
function tidyOn(s, y) {
  up(s, -y);
  tidy(s);
  up(s, y);
}

// ------------------------------------------------------------------ ships

function galleon(P, m, b) {
  const o = {
      x: -4,
      z: -31,
      len: 41,
      wide: 11,
      along: 'x',
      // round to the bow, drawn in a little at the stern
      shapeOf: (t) => (t > 0.5 ? Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.54) ** 2)) : 1 - 0.2 * +(t < -0.8)),
    },
    s = new Plan('galleon', {
      smooth: (x, y, z) => y > LINE + 6 || ((x == -12 || x == 2) && y > LINE + 4) || x < -15 || shipshape(s, x, y, z),
    }),
    h = hull(s, {
      ...o,
      deck: 4,
      rail: 6,
      top: '#7a3f28',
      shape: o.shapeOf,
      side: (y) => {
        if (y == 0) {
          return '#5a2d22';
        }
        if (y == 2) {
          return YEL;
        }
        if (y == 3) {
          return '#a8623a';
        }
        return '#8a4a30';
      },
      planks: plank,
    });
  // the captain's cabin with the poop deck on top, and a raised bow
  for (let u = -20; u <= -12; u++) {
    const w = h.half(u);
    for (let v = -w; v <= w; v++) {
      const edge = Math.abs(v) == w || u == -20 || u == -12;
      if (edge) {
        for (let y = 5; y < 8; y++) {
          h.put(
            u,
            y,
            v,
            y == 6 && (u == -20 ? v % 2 : u % 2) && u != -12 ? '#ffe27a' : '#8a4a30',
            y == 6 && u != -12 ? { glass: 1 } : {},
          );
        }
      }
      h.put(u, 8, v, edge ? '#7a3f28' : plank(u + 40, v + 20));
      if (edge && u != -12) {
        h.put(u, 9, v, (u + v) % 2 ? YEL : '#7a3f28');
      }
    }
  }
  h.cut(-12, 5, -1, 1, 3, 3);
  h.cut(-20, 5, -1, 1, 3, 3);
  rise(s, o.x - 11, 5, o.z + 1, 4, 2, 'w', 1, () => '#c98a52'); // up to the poop
  h.fill(10, 5, -3, 6, 2, 7, (i, j, k) => (j ? plank(i, k) : '#8a4a30'));
  rise(s, o.x + 8, 5, o.z - 1, 2, 3, 'e', 1, () => '#c98a52', 0);
  // the gun deck: stairs down to it, doors just above the water, gun ports
  h.cut(-3, 4, -3, 6, 1, 2);
  rise(s, o.x - 3, 1, o.z - 3, 4, 2, 'e', 1, () => '#c98a52');
  for (const u of [-9, 5]) {
    for (const v of [-5, 5]) {
      h.cut(u, 1, v, 3, 3, 1);
    }
  }
  for (const u of [-14, -12, 0, 10]) {
    for (const v of [-5, 5]) {
      h.del(u, 2, v);
    }
  }
  for (const u of [-13, 8]) {
    for (const v of [-3, 3]) {
      h.fill(u, 1, v, 2, 1, 1, INK);
    }
  }
  for (const [u, v] of [
    [-17, -2],
    [-17, 2],
    [13, 0],
  ]) {
    h.fill(u, 1, v, 1, 2, 1, (i, j) => (j ? '#ffcb1f' : '#8d5a3a'));
  }
  // cover on deck
  h.fill(-9, 5, -3, 2, 2, 2, '#d9a866');
  h.fill(5, 5, 2, 2, 2, 2, '#c98a52');
  h.fill(-5, 5, 2, 1, 1, 3, INK);
  // the bowsprit, and a plank to walk on each side
  for (let i = 0; i < 6; i++) {
    h.put(19 + i, 5, 0, i % 2 ? '#8a4a30' : YEL);
  }
  h.fill(1, 4, -8, 1, 1, 3, '#d9a866');
  h.fill(-2, 4, 6, 1, 1, 2, '#d9a866');
  h.del(-2, 5, 5);
  h.del(1, 5, -5);
  // masts never break. Nests, yards and sails hang on them and do
  for (const [u, top, wide] of [
    [-9, 19, 4],
    [5, 21, 5],
  ]) {
    const x = o.x + u,
      z = o.z;
    s.fill(x - 2, top - 4, z - 2, 5, 1, 5, (i, j, k) => (i == 2 && k == 2 ? null : plank(i, k)));
    for (const i of [-2, 2]) {
      for (const q of [-2, 2]) {
        s.set(x + i, top - 3, z + q, '#7a3f28');
      }
    }
    s.fill(x + 1, top - 7, z - wide, 1, 1, wide * 2 + 1, '#7a3f28');
    // a grin with an eye patch on the big sail
    const face = ['.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..'];
    for (let j = 0; j < 7; j++) {
      for (let k = -wide + 1; k < wide; k++) {
        let colour2;
        if (wide == 5 && face[j][k + 4] == '#') {
          colour2 = '#3a2a55';
        } else if (j % 3 == 2) {
          colour2 = '#ff6f61';
        } else {
          colour2 = CREAM;
        }
        s.set(x + 1, top - 8 - j, z + k, colour2, { glass: 1 });
      }
    }
    fix(m, x, 5 + LINE, z, 1, top - 5, 1);
    b.thing(wide > 4 ? 'sea_mast2' : 'sea_mast1', x + 0.5, 5 + LINE, z + 0.5);
    if (wide < 5) {
      b.thing('sea_note', x + 0.5, 12.1, z + 1, 0, 1);
    }
  }
  up(s, LINE);
  // the crow's nests are round tubs
  const sides = s.o.shape;
  s.o.shape = level((x, y, z) =>
    y > LINE + 13
      ? Math.min(Math.hypot(x - o.x + 9 - 0.5, z - o.z - 0.5), Math.hypot(x - o.x - 5 - 0.5, z - o.z - 0.5)) - 2.55
      : sides(x, y, z),
  );
  P.push(s);
  keel(m, b, o, h.half, '#7a3326', YEL);
  galleonbits(m, o, h);
  // nets on the sides, to climb out of the water
  for (const [u, v, a] of [
    [-16, 6.22, 0],
    [-3, -5.22, Math.PI],
    [11, 6.22, 0],
  ]) {
    b.thing('sea_net', o.x + u + 1.2, 3.5, o.z + v, a);
  }
}

function galleonbits(m, o, h: Hull) {
  const { x: X, z: Z } = o,
    L = o.len >> 1,
    mid = Z + 0.5,
    bits = hullbits(o, h, LINE + 5, [-L, L], o.shapeOf);
  // the rail of the poop, and the cabin's windows on the stern
  for (let u = -20; u <= -14; u += 2) {
    for (const s of [-1, 1]) {
      const v = s * h.half(u);
      bits.push({
        n: 'bulwark',
        at: [X + u + 1, 13, Z + v + 0.5],
        s: [2, 1, 1],
        hold: cells([X + u, 13, Z + v, 2, 1, 1]),
      });
    }
  }
  for (const v of [-3, 3]) {
    bits.push({
      n: 'sterngallery',
      at: [X - 20, 10, Z + v + 0.5],
      yaw: -Math.PI / 2,
      hold: cells([X - 20, 9, Z + v, 1, 3, 1]),
    });
  }
  bits.push({
    n: 'figurehead',
    at: [X + L + 1.5, LINE + 3.3, mid],
    s: 1.25,
    yaw: Math.PI / 2,
    hold: cells([X + L, LINE + 2, Z, 1, 1, 1], [X + L, LINE + 4, Z, 1, 1, 1]),
  });
  bits.push({ n: 'sprit', at: [X + 19, LINE + 5, mid], yaw: Math.PI / 2, hold: cells([X + 19, LINE + 5, Z, 6, 1, 1]) });
  // the yards the sails hang on are round timber
  for (const [u, top, wide] of [
    [-9, 19, 4],
    [5, 21, 5],
  ]) {
    const x = X + u + 1,
      y = LINE + top - 7,
      n = wide * 2 + 1;
    bits.push({ n: 'log', at: [x + 0.5, y, mid], s: [1, 1, n / 4.2], hold: cells([x, y, Z - wide, 1, 1, n]) });
  }
  // guns in the small ports
  for (const u of [-14, -12, 0, 10]) {
    for (const s of [-1, 1]) {
      bits.push({
        n: 'cannon',
        at: [X + u + 0.5, LINE + 2.5, Z + s * 5 + 0.5 + s * 0.45],
        yaw: s > 0 ? 0 : Math.PI,
        hold: cells([X + u, LINE + 1, Z + s * 5, 1, 1, 1]),
      });
    }
  }
  herd(m, bits);
}
// a piece on the side of a hull that runs along z. s: which side, u: how far along, out: from the hull outwards
function flank(o, h: Hull, n, u, s, y, out = 0, size = 1) {
  const W = o.wide >> 1,
    L = o.len >> 1,
    at = (a) => W * o.shapeOf(Math.max(-1, Math.min(1, (a - 0.5) / L))) + 0.5,
    across = at(u + 0.5),
    turn = Math.atan2(s * (at(u + 1.5) - at(u - 0.5)), -2 * s);
  // the way out of the hull, seen from above: square to the curve
  const yaw = turn + (Math.sin(turn) * s < 0 ? Math.PI : 0),
    x = o.x + 0.5 + s * across + Math.sin(yaw) * out,
    z = o.z + u + 0.5 + Math.cos(yaw) * out;
  const v = s * h.half(u);
  return { n, at: [x, y, z], yaw, s: size, hold: cells([o.x + v, LINE + 1, o.z + u, 1, 1, 1]) };
}
function fisherbits(m, o, h: Hull) {
  const { x: X, z: Z } = o,
    L = o.len >> 1,
    bits = hullbits(o, h, LINE + 2, [-L, L], o.shapeOf);
  for (const s of [-1, 1]) {
    bits.push(flank(o, h, 'bigeye', 9, s, LINE + 1.55, 0.06, 1.05));
    for (const u of [-9, -4, 1]) {
      bits.push(flank(o, h, 'fender', u, s, LINE + 0.9, 0.06));
    }
  }
  // the wheelhouse: a rim round its roof, and the funnel
  roofrim(bits, X - 2, LINE + 7, Z + 1, 5, 6, '#e8433f');
  bits.push({ n: 'funnel', at: [X, LINE + 7, Z + 4], hold: cells([X - 1, LINE + 7, Z + 3, 2, 2, 2]) });
  herd(m, bits);
}
function yachtbits(m, o, h: Hull) {
  const { x: X, z: Z } = o,
    L = o.len >> 1,
    bits = hullbits(o, h, LINE + 2, [-L, L], o.shapeOf);
  for (const s of [-1, 1]) {
    bits.push(flank(o, h, 'bigeye', 10, s, LINE + 1.5, 0.06, 0.9));
    for (const u of [-10, -6, -2, 2, 6]) {
      bits.push(flank(o, h, 'porthole', u, s, LINE + 1.4, 0.08));
    }
  }
  roofrim(bits, X - 3, LINE + 6, Z - 7, 7, 13, PINK);
  herd(m, bits);
}
// a round edge round a roof of blocks from (x, z), w by d. y: its top
function roofrim(bits, x, y, z, w, d, tint) {
  const put = (a, b, yaw, cx, cz) => bits.push({ n: 'rooflip', at: [a, y, b], yaw, tint, hold: [[cx, y - 1, cz]] });
  for (let i = 0; i < w; i++) {
    put(x + i + 0.5, z + d, 0, x + i, z + d - 1);
    put(x + i + 0.5, z, Math.PI, x + i, z);
  }
  for (let k = 0; k < d; k++) {
    put(x + w, z + k + 0.5, Math.PI / 2, x + w - 1, z + k);
    put(x, z + k + 0.5, -Math.PI / 2, x, z + k);
  }
}

function fisher(P, m, b) {
  const o = {
      x: -33,
      z: 18,
      len: 25,
      wide: 9,
      along: 'z',
      shapeOf: (t) => (t > 0.35 ? Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.7) ** 2)) : 1),
    },
    s = new Plan('fisher', { smooth: (x, y, z) => shipshape(s, x, y, z) }),
    h = hull(s, {
      ...o,
      deck: 1,
      rail: 5,
      top: YEL,
      shape: o.shapeOf,
      side: (y) => (y ? '#23b3a4' : '#16324a'),
      planks: plank,
    });
  // the wheelhouse
  h.fill(1, 2, -2, 6, 5, 5, (i, j, k) => {
    const e = i == 0 || i == 5 || k == 0 || k == 4;
    if (j == 4) {
      return '#e8433f';
    }
    if (!e) {
      return null;
    }
    if (j == 2 && (i % 5 ? i % 2 : k % 2)) {
      return null;
    }
    if (j == 3) {
      return '#ffb52e';
    }
    return CREAM;
  });
  for (let i = 1; i < 5; i++) {
    for (const k of [-2, 2]) {
      if (i % 2) {
        h.put(1 + i, 4, k, '#7fd8f0', { glass: 1 });
      }
    }
  }
  for (const k of [-1, 1]) {
    h.put(6, 4, k, '#7fd8f0', { glass: 1 });
  }
  h.cut(1, 2, 0, 1, 3, 1);
  h.cut(1, 2, -1, 1, 3, 1);
  h.cut(6, 2, 0, 1, 3, 1);
  h.cut(6, 2, 1, 1, 3, 1);
  h.fill(3, 7, -1, 2, 2, 2, (i, j) => (j ? CREAM : '#e8433f'));
  // boxes of ice and fish, a winch
  h.fill(-11, 2, -3, 3, 2, 2, (i, j) => (j ? '#bfe9ff' : '#4fa3e0'));
  h.fill(-8, 2, 1, 2, 2, 2, (i, j) => (j ? '#bfe9ff' : '#ff8a1e'));
  h.fill(-3, 2, 2, 2, 1, 2, '#4fa3e0');
  h.fill(9, 2, -1, 1, 1, 3, '#d9a866');
  for (const v of [-4, 4]) {
    for (const u of [-6, 4]) {
      h.cut(u, 2, v, 2, 1, 1);
    }
  }
  up(s, LINE);
  P.push(s);
  keel(m, b, o, h.half, '#c4432f');
  fisherbits(m, o, h);
  fix(m, -33, 6, 13, 1, 13, 1);
  fix(m, -33, 18, 3, 1, 1, 10);
  b.thing('sea_derrick', -32.5, 6, 13.5);
  b.beam(INK, 0.06, [-32.5, 18.9, 3.5], [-32.5, 11.4, 21], 0.02, 5);
  // the big catch, it swings
  m.ball = thing('sea_catch');
  m.ball.position.set(-32.5, 18.2, 4);
  m.root.add(m.ball);
}

function yacht(P, m, b) {
  const o = {
      x: 32,
      z: 22,
      len: 29,
      wide: 9,
      along: 'z',
      shapeOf: (t) => (t > 0.15 ? Math.sqrt(Math.max(0, 1 - ((t - 0.15) / 0.88) ** 2)) : 1),
    },
    s = new Plan('yacht', { smooth: (x, y, z) => shipshape(s, x, y, z) }),
    y = hull(s, {
      ...o,
      deck: 1,
      rail: 4,
      top: CREAM,
      shape: o.shapeOf,
      side: (q) => (q ? '#ffffff' : '#3b2b66'),
      planks: (u, v) => (v % 2 ? '#e0b070' : '#d6a462'),
    });
  // the saloon: glass all round, its roof is a landing place
  y.fill(-7, 2, -3, 13, 4, 7, (i, j, k) => {
    const e = i == 0 || i == 12 || k == 0 || k == 6;
    if (j == 3) {
      if (e) {
        return PINK;
      }
      return '#f4f7ff';
    }
    if (!e) {
      return null;
    }
    if (j == 0 || (i % 4 == 0 && k % 6 == 0)) {
      return '#ffffff';
    }
    return null;
  });
  for (let i = 1; i < 12; i++) {
    for (const v of [-3, 3]) {
      for (const j of [3, 4]) {
        if (i % 4) {
          y.put(i - 7, j, v, '#54c8ee', { glass: 1 });
        }
      }
    }
  }
  for (const v of [-2, 2]) {
    for (const u of [-7, 5]) {
      for (const j of [3, 4]) {
        y.put(u, j, v, '#54c8ee', { glass: 1 });
      }
    }
  }
  y.cut(-7, 2, -1, 1, 3, 3);
  y.cut(5, 2, -1, 1, 3, 3);
  y.cut(-2, 2, -3, 3, 3, 1);
  y.cut(-2, 2, 3, 3, 3, 1);
  rise(s, 33, 2, 11, 4, 2, 's', 1, () => CREAM);
  y.fill(-3, 2, 0, 2, 1, 1, '#ff8ac0');
  // a pool on the bow, chairs, a bar at the stern
  y.fill(7, 2, -1, 3, 1, 3, (i, j, k) => {
    if (i == 1 && k == 1) {
      return '#37d3f5';
    }
    if (i % 2 || k % 2) {
      return '#37d3f5';
    }
    return '#ffffff';
  });
  y.fill(-13, 2, -3, 1, 2, 3, (i, j) => (j ? '#ffffff' : PINK));
  for (const v of [-4, 4]) {
    for (const u of [-10, 2]) {
      y.cut(u, 2, v, 2, 1, 1);
    }
  }
  y.cut(-14, 2, -1, 1, 1, 3);
  up(s, LINE);
  P.push(s);
  keel(m, b, o, y.half, '#4a3a86');
  yachtbits(m, o, y);
  // the landing place is painted on
  b.cyl(YEL, 2.6, 2.6, 0.03, 32.5, 10.03, 21.5, 0, 30);
  b.cyl('#3b2b66', 2.3, 2.3, 0.03, 32.5, 10.045, 21.5, 0, 30);
  for (const x of [-0.8, 0.8]) {
    b.box(YEL, 0.45, 0.03, 2.2, 32.5 + x, 10.07, 21.5, 0);
  }
  b.box(YEL, 1.5, 0.03, 0.45, 32.5, 10.07, 21.5, 0);
}

// half of an old steamer, its bow in the air and its stern in the sand
function wreck(P, m, b) {
  const c = Math.cos(0.5),
    d = Math.sin(0.5),
    X = -14,
    Z = 35;
  // its bow is a curve. The slant itself stays in steps, they are the way up
  const sides = (px, py, pz) => {
    const t = ((px - X - 0.5) * c + (py + 1.7) * d) / 24,
      wide = t > 0.55 ? 4 * Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.5) ** 2)) : 4;
    return Math.abs(pz - Z - 0.5) - wide - 0.5;
  };
  const s = new Plan('wreck', { shape: level(sides) });
  const RUST = ['#a8482f', '#bd5a37', '#93402c', '#c96f3f'];
  for (let u = 0; u < 25; u += 0.45) {
    for (let w = 0; w < 7; w += 0.45) {
      for (let v = -4; v <= 4; v++) {
        const t = u / 24,
          half = t > 0.55 ? 4 * Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.5) ** 2)) : 4,
          e = Math.abs(v);
        if (e > half + 0.3) {
          continue;
        }
        const side = e > half - 0.8,
          floor = w < 0.9,
          deck = w > 4.9 && w < 5.8;
        if ((!side && !floor && !deck) || (w > 5.8 && !side)) {
          continue;
        }
        const x = Math.round(X + u * c - w * d),
          y = Math.round(u * d + w * c - 2.2),
          z = Z + v;
        if (y < 0) {
          continue;
        }
        // holes it went down with, and some that came later
        if (
          (side && !deck && ((u > 5 && u < 8.5) || (u > 13 && u < 15.5)) && w > 1 && w < 4.5) ||
          (deck && ((u > 9 && u < 12) || (u > 2 && u < 5)) && e < 2.5)
        ) {
          continue;
        }
        if (w > 5.8 && hash(4, x * 9 + z) < 0.35) {
          continue;
        }
        let colour3;
        if (y < 4) {
          colour3 = ['#5f8f76', '#6da383'][y & 1];
        } else if (w > 5.8) {
          colour3 = CREAM;
        } else if (deck) {
          colour3 = ['#b98a5c', '#a87a4e'][Math.abs(v) % 2];
        } else {
          colour3 = RUST[(y * 2 + ((x + z + 99) >> 2)) & 3];
        }
        s.set(x, y, z, colour3);
      }
    }
  }
  // its funnel, leaning with it
  for (let j = 0; j < 7; j++) {
    for (let x = -1; x < 2; x++) {
      for (let z = -1; z < 2; z++) {
        if (x || z) {
          let colour4;
          if (j == 4) {
            colour4 = CREAM;
          } else if (j > 4) {
            colour4 = INK;
          } else {
            colour4 = '#e8433f';
          }
          s.set(Math.round(X + 15 * c - 6 * d - j * d * 0.8) + x, Math.round(15 * d + 5 * c - 2.2) + j, Z + z, colour4);
        }
      }
    }
  }
  tidy(s);
  P.push(s);
  chain(b, [8, 11, 35.5], [13, 0, 41], 1.5);
}

// ------------------------------------------------------------------ round about

// what lies on the sand, seen through the water: coral, weed, a chest, lost things
function floor(m) {
  const b = new Batch(),
    C = ['#ff7fa6', '#ff8a5c', '#b07cf0', '#ffcf5c'];
  for (let i = 0; i < 58; i++) {
    const x = hash(1, i) * 84 - 42,
      z = hash(2, i) * 84 - 42,
      k = hash(3, i),
      s = 0.6 + hash(5, i) * 0.7;
    if (Math.hypot(x, z) < 20) {
      continue;
    }
    if (k < 0.4) {
      b.thing('sea_coral', x, 0, z, i, s * 0.8, C[i % 4]);
    } else if (k < 0.7) {
      b.thing('sea_kelp', x, 0, z, i, s);
    } else if (k < 0.9) {
      b.thing('sea_reef', x, 0, z, i, s * 0.9);
    } else {
      b.thing('sea_star', x, 0.02, z, i, s * 0.9);
    }
  }
  b.thing('sea_chest', 22.5, 0, 18, 0.5);
  m.root.add(b.mesh(mats.decor));
}
// far outside: islands, sails, a fin. All of it only for the eye
function afar(m) {
  const b = new Batch(),
    no = { posts: [] };
  for (const [x, z, r] of [
    [-92, -50, 15],
    [80, -76, 19],
    [104, 42, 13],
    [-74, 88, 17],
    [20, 112, 12],
  ]) {
    b.add(new THREE.SphereGeometry(1, 20, 8).scale(r, 4.2, r * 0.8), '#f2dcaf', b.at(x, DEEP - 1.6, z), 0);
    b.add(
      new THREE.SphereGeometry(1, 16, 7).scale(r * 0.55, 4, r * 0.42),
      '#57b868',
      b.at(x - r * 0.1, DEEP + 0.9, z),
      0,
    );
    for (let i = 0; i < 3; i++) {
      palm(b, no, x + (i - 1) * r * 0.32, z + Math.sin(i * 4) * r * 0.2, DEEP + 10 + i, i * 2 + x);
    }
  }
  const far = [];
  for (const [kind, x, z, c] of [
    ['sail', -62, 8, PINK],
    ['sail', 70, -14, YEL],
    ['sail', 34, 74, CYAN],
    ['fin', -58, -58, 0],
    ['fin', 62, 60, 0],
  ] as [string, number, number, string | number][]) {
    const o = thing('sea_' + kind, c, false);
    m.root.add(o);
    far.push({ o, kind, x, z, i: far.length });
  }
  m.root.add(b.mesh(mats.decor));
  return (t) => {
    for (const { o, kind, x, z, i } of far) {
      const a = t * (kind == 'fin' ? 0.3 : 0.05) * (i % 2 ? 1 : -1) + i,
        r = kind == 'fin' ? 9 : 14;
      o.position.set(x + Math.cos(a) * r, DEEP + Math.sin(t * 0.9 + i) * 0.15, z + Math.sin(a) * r);
      o.rotation.set(0, -a + (i % 2 ? 0 : Math.PI) + (kind == 'sail' ? 1.57 : 0), Math.sin(t * 0.8 + i) * 0.05);
    }
  };
}
// buoys to take cover behind, and shoals of fish that go round
function floats(m, buoys, shoals) {
  const all = buoys.map(([x, z], i) => {
    const o = thing('sea_buoy'),
      chain = new Batch().beam('#6b6488', 0.05, [0, -0.4, 0], [0, -4.2, 0], 0, 5);
    o.add(chain.mesh(mats.decor));
    o.position.set(x, DEEP, z);
    m.root.add(o);

    m.posts.push({ x, z, r: 0.9, y: DEEP - 1, h: DEEP + 2 });
    return { o, i };
  });
  const fish = shoals.map(([x, z, r, c], i) => {
    const b = new Batch();
    for (let k = 0; k < 9; k++) {
      const a = k * 0.17,
        e = r + Math.sin(k * 5) * 0.8;
      b.thing('sea_fish', Math.cos(a) * e, Math.sin(k * 2.3) * 0.5, Math.sin(a) * e, -a, 1, c);
    }
    const o = b.mesh(mats.decor);
    m.root.add(o);
    return { o, x, z, i };
  });
  return (t) => {
    for (const { o, i } of all) {
      o.rotation.set(Math.sin(t * 0.9 + i) * 0.08, i, Math.cos(t * 0.8 + i * 2) * 0.08);
      o.position.y = DEEP + Math.sin(t * 1.1 + i) * 0.08;
    }
    for (const { o, x, z, i } of fish) {
      o.position.set(x, 1.7 + Math.sin(t * 0.4 + i) * 0.5, z);
      o.rotation.y = -t * (0.32 + i * 0.04);
    }
  };
}

// ------------------------------------------------------------------

const PADS = ['#ff8ab8', '#ffd84d', '#6fe3ff', '#8df08a', '#ffa35c', '#c79bff'];
const hide = (m) => {
  for (const q of m.builds) {
    if (q.name == 'sand' || q.name == 'chute') {
      q.mesh.visible = false;
    }
  }
};
// grass that runs out into dry sand, in patches
const SHORE = new THREE.Color(),
  DRY = new THREE.Color('#fbe9bd'),
  GRASS = [new THREE.Color('#79cf5e'), new THREE.Color('#62b94c')];
const paint = (x, z, h) =>
  h < DEEP + 0.1
    ? null
    : SHORE.copy(DRY).lerp(
        GRASS[Math.sin(x * 0.9) + Math.sin(z * 1.1 + x * 0.6) > 0.2 ? 0 : 1],
        clamp((h - 5.45 + Math.sin(x * 1.3) * Math.sin(z * 1.1) * 0.12) * 2.6, 0, 1),
      );

export function match() {
  const m = newMap('sea', 44, 44, WAIT),
    P = [],
    b = new Batch(),
    chute = new Plan('chute', { hard: 1 });
  Object.assign(m, { sky: SKY, hemi: HEMI, deep: DEEP, sea: DEEP, land: [0.1, 0.1], without: ['lava'], after: hide });
  seabed(m, { h: sand, size: 22, paint });
  island(P, m, b);
  galleon(P, m, b);
  fisher(P, m, b);
  yacht(P, m, b);
  wreck(P, m, b);

  // ---------- the inflatables
  toys.slide(m, chute, 33, -34);
  P.push(chute);
  // three jumping routes far out, so the water round the island stays open
  // west: galleon to fishing boat
  toys.pillow(m, -34, -32);
  toys.pad(m, -29, -23, PADS[0]);
  toys.duck(m, -32, -13, 0);
  toys.donut(m, -32, -1);
  // east: slide to yacht
  toys.tramp(m, 24, -21, 24);
  toys.flamingo(m, 32, -8, 2);
  toys.pad(m, 32, 2, PADS[2]);
  // south: yacht, wreck, fishing boat
  toys.iceberg(m, 18, 33);
  toys.course(m, -25, 36);
  inflate(m);
  m.plans = P;

  // flags from mast to mast
  const bunting = [PINK, YEL, CYAN, '#35c46a'].map((c) => [c, []] as [string, number[][]]);
  for (const [a, e, q] of [
    [[-12.5, 23, -30.5], [0, 28, -1], 4],
    [[1.5, 25, -30.5], [33, 17.3, -36.5], 4],
    [[0, 28, -1], [32.5, 11, 21.5], 3],
    [[0, 28, -1], [-32.5, 18.8, 13.5], 3],
  ] as [number[], number[], number][]) {
    b.rope('#fff6e6', 0.06, a, e, q, 8);
    for (let i = 1; i < 15; i++) {
      const t = i / 15;
      bunting[i % 4][1].push([
        a[0] + (e[0] - a[0]) * t,
        a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * q - 0.03,
        a[2] + (e[2] - a[2]) * t,
        Math.atan2(a[2] - e[2], e[0] - a[0]),
      ]);
    }
  }
  m.root.add(b.mesh(mats.decor, true), ...bunting.map(([c, l]) => crowd('common_pennant', l, c)));
  floor(m);
  const far = afar(m),
    near = floats(
      m,
      [
        [39, -26],
        [-40, -22],
      ],
      [
        [-22, 12, 3, '#ffb52e'],
        [22, -9, 3.4, '#4fa3ff'],
        [8, 22, 2.6, '#ff6fa8'],
        [-14, -22, 3, '#8df08a'],
      ],
    );
  m.tick = (t) => {
    far(t);
    near(t);
  };

  m.labels.push(
    { t: 'SPLASH BAY', c: YEL, x: -3.5, y: 6.5, z: -24.96, w: 7 },
    { t: 'FISH', c: CYAN, x: -27.96, y: 5.1, z: 15.5, w: 3.6, ry: Math.PI / 2 },
    { t: 'JUICE', c: '#ff8ac0', x: -1, y: 11.5, z: 10.04, w: 3.6 },
  );
  m.spawns = [
    [5.5, 6, 6.5],
    [-8.5, 6, -1],
    [8.5, 6, -2.5],
    [-13.6, 9, -27.1],
    [1, 9, -34],
    [-33, 6, 9.5],
    [-33, 7, 27],
    [32.5, 6, 33],
    [30.5, 6, 11],
    [31, 12, -35],
    [-34.5, 5, -13],
    [-32.5, 5, 36],
    [-34.2, 5, -1],
    [30, 5, -8],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [4.5, 9, -28.3],
    [-18, 13, -30.5],
    [-30.7, 8, 11.4],
    [32, 10, 25],
    [-4.5, sand(-4.5, 12), 12],
    [18, 11, 33],
    [33, 12, -33],
    [-24, 4, 28],
    [24, 4, -4],
    [-22, 4, 20],
    [6.5, 4, 41],
  ].map((p) => V(...p));
  m.spots = {
    banana: V(0, 6, -1),
    chopper: spot(32.5, 10, 21.5, Math.PI),
    boat: spot(21.5, 4, 3, 0),
    boat2: spot(-21.5, 4, 0, 0),
    boat3: spot(41, 4, -18, 0),
    boat4: spot(-14, 4, -41, Math.PI / 2),
    power: [
      [-12.2, 20, -32.3],
      [1.8, 22, -32.3],
      [20.5, 10, -30.5],
      [-32.5, 6, 7.7],
      [-30.8, 11, 20],
      [-1.6, 18, -2.3],
      [28, 13, -8],
      [-30, 9, -13],
      [4, 16, 33],
      [-4, 5, -31],
      [-34, 5, -32],
      [33, 4, -24],
      [17, 4, -22],
      [-27, 4, 5],
    ].map((p) => V(...p)),
  };
  // rounds on the water, for the bots: one round the island, one along the edge, one through the gaps in the west
  const round = (r, n) =>
    Array.from(
      { length: n },
      (_, i) => [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r] as [number, number],
    );
  m.lanes = [
    round(21.6, 16),
    [
      [41.6, -37],
      [41.6, 36],
      [36, 41.8],
      [-36, 41.8],
      [-41.6, 36],
      [-41.6, -36],
      [-36, -41.6],
      [37, -41.6],
    ],
  ];
  // things that react, see src/world/props.ts
  m.props = [
    { k: 'ball', x: -36.2, z: 13, y: 6 },
    { k: 'ball', x: 0.2, z: 7, y: 6 },
    { k: 'ball', x: -3, z: 38.2, y: 5 },
    { k: 'ball', x: 15, z: -32.2, y: 5 },
    { k: 'barrel', x: -22.2, z: -33.4, y: 9 },
    { k: 'barrel', x: -22.2, z: -27.8, y: 9 },
    { k: 'barrel', x: -7.8, z: -34.2, y: 9 },
    { k: 'barrel', x: -4.2, z: -26.6, y: 9 },
    { k: 'barrel', x: -33, z: 17.8, y: 6 },
    { k: 'bell', x: -17, z: -34.2, y: 13 },
    { k: 'bell', x: -17, z: -26.6, y: 13 },
    { k: 'bell', x: -6.6, z: 38.6, y: 9 },
    { k: 'tire', x: 31.8, z: 14.6, y: 6 },
    { k: 'tire', x: -2.2, z: -34.2, y: 5 },
    { k: 'tire', x: 7, z: -27, y: 5 },
  ];
  dress(m, ['vine', 'ring', 'lamp', 'vine', 'flowers'], { max: 30, gap: 5, skip: ['sand', 'chute'] });
  return m;
}

// One against one: a pool at sea. A wooden pier at each end, deep water between them and a bouncy castle of a middle.
// Only the south half is written down, every second thing is its exact half turn
export function duel() {
  const m = newMap('sea1v1', 16, 21, Infinity),
    b = new Batch(),
    W = 16,
    L = 21,
    LID = 13;
  Object.assign(m, { sky: SKY, hemi: HEMI, deep: DEEP, sea: DEEP, roof: LID, land: [0.1, 0.1], reef: 17 });
  const wall = new Plan('walls', { hard: 1 }),
    cover = new Plan('cover');
  // the walls are the sides of two barges
  for (let y = 0; y < LID; y++) {
    for (let x = -W - 1; x <= W; x++) {
      for (let z = -L - 1; z <= L; z++) {
        const side = x == -W - 1 || x == W,
          end = z == -L - 1 || z == L;
        if (!side && !end) {
          continue;
        }
        let c;
        if (side) {
          if (z < 0) {
            c = -1 - z;
          } else {
            c = z;
          }
        } else if (x < 0) {
          c = -1 - x;
        } else {
          c = x;
        }
        const hot = z >= 0;

        let colour5;
        if (y == LID - 1) {
          colour5 = YEL;
        } else if (y == 4) {
          colour5 = CREAM;
        } else if (y < 4) {
          colour5 = '#3f8fa8';
        } else if ((side && end) || c % 7 == 6) {
          colour5 = CREAM;
        } else if (y == 9 || y == 10) {
          if (c % 7 == 3) {
            colour5 = '#8ff0ff';
          } else if (hot) {
            colour5 = '#e0506f';
          } else {
            colour5 = '#2f78c4';
          }
        } else if (hot) {
          colour5 = '#ff6f88';
        } else {
          colour5 = '#3f8fe0';
        }
        wall.set(x, y, z, colour5);
      }
    }
  }
  const both = (x, y, z, w, h, d, c, o: { bx?: number; bz?: number; [more: string]: any } = {}) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          const a = x + i,
            e = z + k,
            q = typeof c === 'function' ? c(i, j, k) : c,
            [s, n] = Array.isArray(q) ? q : [q, q];
          cover.set(a, y + j, e, s, o);
          cover.set(-1 - a, y + j, -1 - e, n, { ...o, bx: -(o.bx || 0), bz: -(o.bz || 0) });
        }
      }
    }
  };
  const HOT = ['#ff8a1e', '#23a99b'],
    MILD = ['#ffc94d', '#6fe0d0'],
    capped = (c, top) => (i, j) => (j == top ? CREAM : c);
  // the pier, on legs. The legs never break, so it hangs on nothing
  both(-16, 4, 15, 32, 1, 6, (i, j, k) => ((k + (i >> 3)) % 2 ? '#d9a866' : '#cc9a58'));
  both(-16, 4, 11, 5, 1, 4, (i, j, k) => ((k + 1) % 2 ? '#d9a866' : '#cc9a58'));
  both(12, 4, 12, 4, 1, 3, (i, j, k) => ((k + 1) % 2 ? '#d9a866' : '#cc9a58'));
  for (const [x, z] of [
    [-15, 12],
    [-15, 19],
    [-8, 16],
    [-8, 20],
    [0, 16],
    [0, 20],
    [7, 16],
    [7, 20],
    [14, 13],
    [14, 19],
  ]) {
    for (const s of [1, -1]) {
      const X = s > 0 ? x : -1 - x,
        Z = s > 0 ? z : -1 - z;
      fix(m, X, 0, Z, 1, 4, 1);
      b.cyl('#8d5a3a', 0.42, 0.48, 4, X + 0.5, 2, Z + 0.5, 0.05, 9);
      b.cyl('#57b8a0', 0.5, 0.52, 0.5, X + 0.5, 4, Z + 0.5, 0, 9);
    }
  }
  // cover on it: a shield in front of the start, boxes, boats turned over
  const grin = ['..YYYY..', '.YY..YY.', '.Y....Y.'];
  both(-4, 5, 16, 8, 4, 1, (i, j) => {
    if (j == 3) {
      return CREAM;
    }
    if (grin[j][i] == 'Y') {
      return YEL;
    }
    return HOT;
  });
  both(7, 5, 16, 2, 2, 2, (i, j) => (j ? MILD : '#d9a866'));
  both(-10, 5, 17, 2, 3, 2, (i, j) => (j == 2 ? CREAM : HOT));
  both(-15, 5, 12, 3, 3, 1, capped(HOT, 2));
  both(13, 5, 12, 2, 2, 1, capped(MILD, 1));
  m.plans = [wall, cover];
  // in the water: a fat ring with a trampoline in the middle, and things to hide behind on both sides
  toys.tramp(m, 0, 0, 20);
  const twice = (f, x, z, ...a) => {
    f(m, x, z, ...a);
    f(m, -x, -z, ...a);
  };
  // few things and wide water between them
  twice(toys.pad, 0, 9, PADS[0]);
  twice(toys.pad, 12, 1, PADS[1]);
  for (const s of [1, -1]) {
    toys.tower(m, 8 * s, 7 * s);
    toys.tower(m, -8 * s, 7 * s);
  }
  inflate(m);
  seabed(m, { half: 50 });
  // palms on small islands look over the walls, and a mast with a flag in each colour
  const no = { posts: [] };
  for (const s of [1, -1]) {
    for (const [x, z, h, a] of [
      [-21, 9, 17, 1],
      [21, 14, 18, 4],
      [8, 27, 17.5, 0],
    ]) {
      palm(b, no, x * s, z * s, h, a + (s < 0 ? Math.PI : 0));
      b.add(new THREE.SphereGeometry(1, 16, 7).scale(4.5, 3.2, 4.5), '#f2dcaf', b.at(x * s, DEEP - 1.4, z * s), 0);
    }
    for (const x of [-W - 0.5, W + 0.5]) {
      b.cyl(CREAM, 0.18, 0.22, 5, x, LID + 2.5, s * (L + 0.5), 0.04, 8);
      b.thing('common_flag', x, LID + 4.3, s * (L + 0.35), (s * Math.PI) / 2, 1, s > 0 ? PINK : CYAN);
      b.thing('common_flagtop', x, LID + 5, s * (L + 0.5), s > 0 ? Math.PI : 0);
    }
    b.rope('#fff6e6', 0.06, [-W - 0.5, LID + 3.4, s * (L + 0.5)], [W + 0.5, LID + 3.4, s * (L + 0.5)], 1.6, 8);
  }
  m.root.add(b.mesh(mats.decor, true));
  m.spots = { duel: [spot(0, 5, 19.2, 0), spot(0, 5, -19.2, Math.PI)], banana: V(0, 5, 0) };
  m.spawns = m.spots.duel;
  return m;
}
