// A film studio: a western street, a space set and a castle set side by side in one big hall. Now and then a clapperboard
// shuts, and painted walls drop into the floor while others rise. All of it follows the clock of the match and its seed.
import { G, V } from '../core.ts';
import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import {
  Plan,
  Batch,
  building,
  crateStack,
  rise,
  pad,
  tidy,
  newMap,
  spot,
  hash,
  cellAt,
  HALF,
  STATIC,
  mats,
  INK,
  YEL,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { ball as globe, carve, disc, union, where } from '../world/shapes.ts';
import { arena } from '../world/duel.ts';

export const SCULPTS = ['extra', 'train'];

const SKY = ['#2a2258', '#7a5c9a', '#fff0d8', 2.7],
  HEMI = ['#f4eeff', '#8a7490', 1.55];
const PLANK = ['#a8623a', '#b9713f'],
  STONE = ['#9a97ad', '#aaa7bd', '#87849c'],
  MOON = ['#c9c6dc', '#b8b5cc'];
const stone = (x, y, z) => STONE[(x * 5 + y * 3 + z * 7 + 900) % 3],
  plank = (i, j, k) => PLANK[(j + ((i + k) >> 2)) & 1];

// ---------- the walls that move: x, z, along x, along z. Two thick, and on the lines where bots stand, so a wall that is up closes them
const WALLS = [],
  TALL_W = 7;
for (const x of [-16, 14]) {
  for (let i = 0; i < 5; i++) {
    WALLS.push([x, -30 + i * 12, 2, 12]);
  }
}
WALLS.push([-36, -1, 12, 2], [-6, -1, 12, 2], [24, -1, 12, 2]);
const bits = (l) => l.reduce((a, i) => a | (1 << i), 0);
// which are up. Every layout leaves ways through, and the back of the hall is always open
const LAYOUTS = [
  [1, 3, 6, 8, 11],
  [0, 2, 4, 5, 7, 9, 10, 12],
  [1, 2, 7, 8, 10, 11],
  [0, 3, 4, 5, 6, 9, 12],
].map(bits);
const EVERY = 70;
// at time t: n changes so far, when the last and the next one are, the layout now and the one before
const S = { n: 0, last: -99, next: EVERY, now: 0, was: 0 };
function change(at) {
  S.was = S.now;
  S.now = (S.now + 1 + Math.floor(hash((G.chaos?.seed | 0) + 3, S.n) * 3)) % LAYOUTS.length;
  S.n++;
  S.last = at;
}
function scene(t) {
  const half = G.endsAt < 1e8 ? G.endsAt / 2 : 0;
  let next = 0;
  S.n = S.now = S.was = 0;
  S.last = -99;
  // one at half time, the others every so often and never close to it
  let h = !!half;
  for (let k = 1; !next && k < 200; k++) {
    const at = k * EVERY;
    if (h && half <= at) {
      if (half > t) {
        next = half;
      } else {
        change(half);
      }
      h = false;
    }
    if (next || (half && Math.abs(at - half) < 25)) {
      continue;
    }
    if (at > t) {
      next = at;
    } else {
      change(at);
    }
  }
  S.next = next || 1e9;
  return S;
}

// like building(), with ground doors 5 m high and stairs 4 m wide
function roomy(name, x0, z0, w, d, h, paint, glass, o) {
  const p = building(name, x0, z0, w, d, h, paint, glass, o);
  for (const [side, off, wide, fl = 0] of o.open) {
    for (let i = 0; i < wide; i++) {
      let x;
      if (side == 'w') {
        x = 0;
      } else if (side == 'e') {
        x = w - 1;
      } else {
        x = off + i;
      }
      let z;
      if (side == 'n') {
        z = 0;
      } else if (side == 's') {
        z = d - 1;
      } else {
        z = off + i;
      }

      p.del(x0 + x, fl * 5 + (fl ? 3 : 4), z0 + z);
    }
  }
  for (let f = 0; f < h / 5; f++) {
    const south = (f % 2 == 1) != !!o.flip,
      x1 = x0 + (f % 2 ? w - 7 : 2);
    for (let x = x1; x < x1 + 5; x++) {
      for (let y = f * 5; y < f * 5 + 5; y++) {
        for (const r of [3, 4]) {
          const at = (r) => z0 + (south ? d - 1 - r : r),
            q = p.cells.get(x + ',' + y + ',' + at(2));
          if (q) {
            p.set(x, y, at(r), q.c, { a: q.a, bx: q.bx, bz: q.bz });
          } else {
            p.del(x, y, at(r));
          }
        }
      }
    }
  }
  return p;
}
const ball = (s, x, y0, z, r, c, open?) => {
  for (let i = -r; i <= r; i++) {
    for (let k = -r; k <= r; k++) {
      for (let j = 0; j <= r; j++) {
        const q = (a, b, e) => a * a + b * b + e * e <= r * r + r * 0.6;
        if (
          q(i, j, k) &&
          !q(Math.abs(i) + 1, j + 1, Math.abs(k) + 1) &&
          !(open && (Math.abs(i) < 2 || Math.abs(k) < 2) && j < 4)
        ) {
          s.set(x + i, y0 + j, z + k, c(i, j, k));
        }
      }
    }
  }
};

function western(P, m, b) {
  const saloon = roomy('saloon', -43, -32, 10, 12, 10, '#c8452f', '#ffe27a', {
    floor: '#c98a52',
    band: '#fff6e6',
    open: [
      ['e', 4, 4],
      ['s', 3, 4],
      ['e', 4, 4, 1],
    ],
  });
  saloon.fill(-34, 11, -30, 1, 3, 8, (i, j, k) => {
    if (j == 2 && (k < 2 || k > 5)) {
      return null;
    }
    if (j == 1) {
      return '#fff6e6';
    }
    return '#c8452f';
  });
  const bank = roomy('bank', -43, 18, 10, 12, 10, '#2fa58f', '#ffe27a', {
    floor: '#c98a52',
    band: '#ffcb1f',
    open: [
      ['e', 4, 4],
      ['n', 3, 4],
      ['e', 4, 4, 1],
    ],
  });
  bank.fill(-34, 11, 20, 1, 3, 8, (i, j, k) => {
    if (j == 2 && (k < 2 || k > 5)) {
      return null;
    }
    if (j == 1) {
      return '#ffcb1f';
    }
    return '#2fa58f';
  });
  const jail = roomy('jail', -28, -36, 8, 10, 5, '#d9a05a', '#8ff0ff', {
    floor: '#a8623a',
    open: [
      ['w', 3, 4],
      ['e', 3, 4],
      ['s', 2, 4],
    ],
  });
  const store = roomy('store', -28, 24, 8, 10, 5, '#7c5cc8', '#ffe27a', {
    floor: '#a8623a',
    open: [
      ['w', 3, 4],
      ['e', 3, 4],
      ['n', 2, 4],
    ],
  });
  P.push(saloon, bank, jail, store);
  // a porch roof to run along, hitching rails and barrels of blocks
  const street = new Plan('street');
  street.fill(-33, 4, -30, 3, 1, 8, plank);
  street.fill(-31, 0, -30, 1, 4, 1, '#8d5a3a');
  street.fill(-31, 0, -23, 1, 4, 1, '#8d5a3a');
  street.fill(-33, 4, 20, 3, 1, 8, plank);
  street.fill(-31, 0, 20, 1, 4, 1, '#8d5a3a');
  street.fill(-31, 0, 27, 1, 4, 1, '#8d5a3a');
  for (const [x, z] of [
    [-42, -14],
    [-42, 10],
    [-23, -14],
    [-24, 12],
  ]) {
    crateStack(street, x, z);
  }
  // a wagon
  street.fill(-31, 1, 7, 3, 1, 6, plank);
  street.fill(-31, 2, 7, 3, 3, 6, (i, j, k) => {
    if (((i != 1 && j < 2) || j == 2) && k > 0 && k < 5) {
      if (k % 2) {
        return '#fff6e6';
      }
      return '#e8ddc4';
    }
    return null;
  });
  for (const x of [-31, -29]) {
    for (const z of [8, 11]) {
      street.set(x, 0, z, INK);
    }
  }
  P.push(street);
  // the water tower
  for (const [x, z] of [
    [-42, 36],
    [-37, 36],
    [-42, 41],
    [-37, 41],
  ]) {
    b.cyl('#8d5a3a', 0.25, 0.3, 8, x, 4, z, 0.05, 7);
    m.posts.push({ x, z, r: 0.35, h: 8 });
  }
  b.thing('extra_watertank', -39.5, 8, 38.5, Math.atan2(39.5, -38.5), 1.5);
  for (const [x, z] of [
    [-42, 2],
    [-19, -20],
    [-19, 40],
  ]) {
    b.thing('train_cactus', x, 0, z, Math.atan2(-x, -z), 0.92);
    m.posts.push({ x, z, r: 0.6, h: 4.3 });
  }
}

function space(P, m, b) {
  // a rocket to hide in, its nose is made of blocks too
  // round all the way up, the nose a smooth cone. The fins stay flat
  const skin = (x, y, z) => Math.hypot(x, z + 34) - 4.85 + Math.max(0, y - 14) * 0.6;
  const rocket = new Plan('rocket', { shape: where((x) => Math.abs(x) < 5.1, skin) });
  for (let x = -5; x < 5; x++) {
    for (let z = -5; z < 5; z++) {
      for (let y = 0; y < 22; y++) {
        const d = Math.hypot(x + 0.5, z + 0.5),
          r = y < 14 ? 4.6 : 4.6 - (y - 14) * 0.6;
        if (d > r || d < r - 1.5 || (y < 5 && (Math.abs(x + 0.5) < 2 || Math.abs(z + 0.5) < 2))) {
          continue;
        }
        let colour;
        if (y > 17) {
          colour = '#ee2f78';
        } else if (y == 8 || y == 9) {
          if ((x + z) % 3) {
            colour = '#ee2f78';
          } else {
            colour = CYAN;
          }
        } else {
          colour = '#eef3fc';
        }
        rocket.set(x, y, -34 + z, colour);
      }
    }
  }
  for (const [x, z] of [
    [-6, -34],
    [5, -34],
  ]) {
    rocket.fill(x, 0, z, 1, 6, 1, '#ee2f78');
  }
  tidy(rocket);
  P.push(rocket);
  const dome = new Plan('dome', { shape: globe(-5.5, 0.5, -12.5, 5.65) });
  ball(dome, -6, 0, -13, 5, (i, j, k) => (j == 2 ? CYAN : MOON[(i + k + 20) & 1]), 1);
  tidy(dome);
  P.push(dome);
  // the saucer, on three legs that stay. The deck is round: its rim meets the sculpted dish under it
  const [ux, uz, ur] = [4.5, 20.5, 5.6];
  const ufo = new Plan('saucer', { hard: 1, shape: disc(ux, uz, ur) });
  carve(ufo, disc(ux, uz, ur), [-2, 5, 14], [11, 6, 27], (x, _, z) => {
    if (Math.hypot(x - 4, z - 20) <= 4) {
      return '#b7c3e6';
    }
    return (x + z) & 1 ? YEL : PINK;
  });
  const gangway = new Plan('gangway', { hard: 1 });
  rise(gangway, -13, 0, 18, 12, 4, 'e', 2, (i, q) => MOON[((i >> 1) + q) & 1]);
  P.push(ufo, gangway);
  for (const [x, z] of [
    [ux, uz - 3.5],
    [ux - 3, uz + 2.5],
    [ux + 3, uz + 2.5],
  ]) {
    b.cyl('#8d97b4', 0.35, 0.7, 5, x, 2.5, z, 0.06, 8);
    m.posts.push({ x, z, r: 0.5, h: 5 });
  }
  b.cyl('#9fa9c8', ur - 0.05, 2.6, 1.2, ux, 4.4, uz, 0.09, 40);
  const STONES = [
    [9, -17, 2],
    [-9, 9, 2],
    [9, 34, 3],
    [-11, -40, 2],
    [9, -40, 2],
  ];
  const stones = STONES.map(([x, z, r]) => globe(x + 0.5, 0.5, z + 0.5, Math.sqrt(r * r + r * 0.6) + 0.35));
  const rocks = new Plan('moon', { shape: union(...stones) });
  for (const [x, z, r] of STONES) {
    ball(rocks, x, 0, z, r, (i, j, k) => MOON[(i + j * 2 + k + 30) & 1]);
  }
  rocks.fill(5, 0, -12, 4, 2, 2, (i, j) => {
    if (j) {
      if (i % 2) {
        return CYAN;
      }
      return '#7dffb0';
    }
    return '#454c7a';
  });
  rocks.fill(-11, 0, 36, 5, 3, 1, (i, j) => (j == 2 && i % 2 ? null : MOON[i & 1]));
  P.push(rocks);
}

function castle(P, m, b) {
  const keep = roomy('keep', 33, -34, 11, 12, 15, '#9a97ad', '#454c7a', {
    floor: '#87849c',
    band: '#aaa7bd',
    open: [
      ['w', 4, 4],
      ['s', 4, 4],
      ['w', 4, 4, 1],
      ['s', 4, 4, 2],
    ],
  });
  const tower = roomy('tower', 33, 20, 11, 11, 10, '#aaa7bd', '#454c7a', {
    floor: '#87849c',
    band: '#ee2f78',
    open: [
      ['w', 4, 4],
      ['n', 4, 4],
      ['w', 4, 4, 1],
    ],
  });
  for (const [t, x, z, w, d, y] of [
    [keep, 33, -34, 11, 12, 16],
    [tower, 33, 20, 11, 11, 11],
  ] as [any, number, number, number, number, number][]) {
    t.fill(x, y, z, w, 1, d, (i, j, k) =>
      (i == 0 || i == w - 1 || k == 0 || k == d - 1) && (i + k) % 3 != 1 ? stone(i, y, k) : null,
    );
  }
  P.push(keep, tower);
  const wall = new Plan('curtain');
  wall.fill(20, 0, -14, 24, 6, 2, (i, j, k) => {
    if (i > 8 && i < 15 && j < 5) {
      return null;
    }
    if (j == 5 && i % 3 == 1 && (i < 9 || i > 14)) {
      return null;
    }
    return stone(i, j, k);
  });
  wall.fill(28, 6, -14, 1, 2, 2, YEL);
  wall.fill(35, 6, -14, 1, 2, 2, YEL);
  P.push(wall);
  const court = new Plan('court');
  court.fill(20, 0, 10, 7, 1, 7, (i, j, k) => ((i + k) % 2 ? '#87849c' : '#9a97ad'));
  court.fill(22, 1, 15, 3, 1, 1, '#ffcb1f');
  court.fill(22, 1, 16, 3, 4, 1, (i, j) => (j == 3 && i == 1 ? PINK : '#ffcb1f'));
  court.set(22, 5, 16, '#ffcb1f');
  court.set(24, 5, 16, '#ffcb1f');
  for (const [x, z] of [
    [18, -28],
    [28, 30],
    [40, 8],
    [18, 28],
  ]) {
    crateStack(court, x, z);
  }
  court.fill(24, 0, -32, 2, 3, 5, plank);
  court.fill(22, 0, 34, 6, 3, 1, (i, j) => (j == 2 && i % 2 ? null : stone(i, j, 0)));
  P.push(court);
  for (const [x, z, c] of [
    [19, -16.5, PINK],
    [19, 6, CYAN],
    [40, -6, YEL],
    [30, 16, PINK],
  ] as [number, number, string][]) {
    b.cyl(INK, 0.12, 0.16, 7, x, 3.5, z, 0.04, 7);
    b.thing('common_flag', x, 5.9, z, -Math.PI / 2, 1.3, c).thing('common_flagtop', x, 7, z);
    m.posts.push({ x, z, r: 0.2, h: 7 });
  }
}

// ---------- the hall: painted backdrops, lamps on girders, cameras
function hall(m, b, g) {
  const rx = [
    [-46, -15, '#d9a865'],
    [-15, 15, '#4a4470'],
    [15, 46, '#6d8a5a'],
  ] as [number, number, string][];
  g.box('#6a6078', 150, 0.4, 150, 0, -0.22, 0, 0);
  for (const [a, e, c] of rx) {
    g.box(c, e - a - (a == -15 ? 2 : 1), 0.02, 90, (a + e) / 2, -0.005, 0, 0);
  }
  for (const x of [-15, 15]) {
    for (let z = -44; z < 44; z += 2) {
      g.box((z / 2) & 1 ? INK : YEL, 2.2, 0.02, 2, x, 0.012, z + 1, 0);
    }
  }
  for (const [x, z, w, d] of [
    [-30, 0, 12, 2],
    [0, 0, 12, 2],
    [30, 0, 12, 2],
  ]) {
    for (let i = 0; i < w; i += 2) {
      g.box((i / 2) & 1 ? INK : YEL, 2, 0.02, d, x - w / 2 + i + 1, 0.025, z, 0);
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = hash(8, i) * 22 - 11,
      z = hash(9, i) * 70 - 35,
      r = 1.5 + hash(10, i) * 2;
    g.cyl('#625c8c', r, r, 0.02, x, 0.02 + i * 0.0008, z, 0, 14);
    g.cyl('#3f3a62', r * 0.65, r * 0.65, 0.02, x, 0.03 + i * 0.0008, z, 0, 14);
  }
  // the three painted cloths, behind both ends
  for (const s of [-1, 1]) {
    const z = s * 47.5,
      f = z - s * 0.8;
    b.box('#ffb070', 30, 22, 1, -31, 11, z, 0.12);
    b.cyl('#ffe27a', 3.6, 3.6, 0.2, -36, 13, f, 0, 20, [Math.PI / 2, 0, 0]);
    for (const [x, w, h] of [
      [-42, 7, 7],
      [-28, 10, 10],
      [-20, 6, 5],
    ]) {
      b.box('#c8603f', w, h, 0.3, x, h / 2, f, 0);
      b.box('#e07a4a', w * 0.7, 1.4, 0.34, x, h + 0.7, f, 0);
    }
    b.box('#241a5c', 30, 22, 1, 0, 11, z, 0.12);
    for (let i = 0; i < 40; i++) {
      b.box('#ffffff', 0.3, 0.3, 0.1, hash(11, i) * 27 - 13.5, 2 + hash(12, i) * 19, f + s * 0.2, 0);
    }
    b.ball('#ff8a5a', 3.4, 6, 14, z - s * 0.4, 0);
    b.cyl(CYAN, 5.6, 5.6, 0.18, 6, 14, f, 0, 24, [Math.PI / 2 - 0.3, 0, 0.3]);
    b.box('#8fd0f0', 30, 22, 1, 31, 11, z, 0.12);
    for (const [x, h] of [
      [22, 11],
      [31, 15],
      [40, 10],
    ]) {
      b.box('#aaa7bd', 5, h, 0.3, x, h / 2, f, 0);
      b.cyl(PINK, 0.05, 3.6, 4, x, h + 2, f, 0, 4);
    }
    b.box('#6fae5a', 30, 3, 0.4, 31, 1.5, f - s * 0.2, 0);
    for (const x of [-46, -15.5, 15.5, 46]) {
      b.box('#8d5a3a', 1, 24, 1.2, x, 12, z, 0.08);
    }
  }
  // side walls of the hall with big doors
  for (const s of [-1, 1]) {
    b.box('#8a7a9e', 2, 30, 104, s * 52, 15, 0, 0.15);
    for (let z = -40; z <= 40; z += 20) {
      b.box('#6a5c80', 1, 30, 2, s * 50.6, 15, z, 0.08);
      if (z < 40) {
        b.box('#3f3566', 0.4, 12, 10, s * 50.8, 6, z + 10, 0.1);
        b.box(YEL, 0.5, 1, 10, s * 50.7, 12.4, z + 10, 0.04);
        b.ball('#fff3b0', 1.1, s * 50.6, 19, z + 10, 0.06);
      }
    }
  }
  // girders with film lamps
  for (const z of [-22, 22]) {
    b.box('#454c7a', 104, 0.6, 0.6, 0, 27, z, 0.06);
    b.box('#454c7a', 104, 0.4, 0.4, 0, 29, z, 0.05);
    for (let x = -50; x < 50; x += 5) {
      b.beam('#454c7a', 0.14, [x, 27, z], [x + 5, 29, z], 0.03, 5);
    }
    for (let x = -40; x <= 40; x += 16) {
      const q = z < 0 ? 0.6 : -0.6;
      b.cyl(INK, 0.12, 0.12, 1.4, x, 26.2, z, 0.03, 6);
      b.cyl('#2c3560', 0.9, 1.3, 2, x, 24.8, z, 0.08, 14, [-q, 0, 0]);
      b.cyl('#fff3b0', 1.15, 1.15, 0.2, x, 23.9, z + q * 1.2, 0.03, 14, [-q, 0, 0]);
    }
  }
  // cameras on tripods
  for (const [x, z, a] of [
    [-19, 6, 1.6],
    [19, 26, -1.6],
    [-9, 42, 3.1],
    [9, -24, -0.6],
    [-20, -43, 0.5],
    [43, 40, -2.4],
  ]) {
    for (let i = 0; i < 3; i++) {
      const q = i * 2.094;
      b.beam(INK, 0.09, [x + Math.cos(q), 0, z + Math.sin(q)], [x, 2.4, z], 0.03, 6);
    }
    const fx = -Math.sin(a),
      fz = -Math.cos(a);
    b.box('#2c3560', 1, 1.1, 1.8, x, 3, z, 0.07, a);
    b.cyl(INK, 0.36, 0.46, 0.8, x + fx * 1.2, 3, z + fz * 1.2, 0.05, 12, [Math.PI / 2, 0, -a]);
    for (const q of [-0.45, 0.55]) {
      b.cyl('#ee2f78', 0.55, 0.55, 0.4, x + fx * q, 4.1, z + fz * q, 0.05, 14, [0, a, Math.PI / 2]);
    }
    m.posts.push({ x, z, r: 0.8, h: 4.4 });
  }
  // lamps on stands
  for (const [x, z] of [
    [-19, 20],
    [19, -20],
    [-19, -6],
    [19, 40],
  ]) {
    b.cyl(INK, 0.1, 0.14, 5, x, 2.5, z, 0.04, 7);
    b.box('#454c7a', 1.5, 1.2, 1, x, 5.4, z, 0.07);
    b.box('#fff3b0', 1.2, 0.9, 0.2, x, 5.4, z + (z < 0 ? 0.55 : -0.55), 0.02);
    m.posts.push({ x, z, r: 0.18, h: 6 });
  }
}

// one moving wall: a painted flat, each face for the set that it looks at
function flatWall([x, z, w, d]) {
  const b = new Batch(),
    along = d > w,
    L = along ? d : w,
    set = (i) => {
      if (i < -14) {
        return 0;
      }
      if (i < 14) {
        return 1;
      }
      return 2;
    };
  const box = (c, u, y, v, lu, h, lv, ink = 0) =>
    along ? b.box(c, lv, h, lu, v, y, u, ink) : b.box(c, lu, h, lv, u, y, v, ink);
  box('#8d5a3a', 0, TALL_W / 2, 0, L - 0.06, TALL_W, 1.7, 0.08);
  for (const s of [-1, 1]) {
    const look = along ? set(x + 1 + s * 2) : set(x + w / 2),
      f = s * 0.88;
    box(['#ffb070', '#241a5c', '#aaa7bd'][look], 0, TALL_W / 2, f, L - 0.7, TALL_W - 0.7, 0.08);
    for (let i = 0; i < 6; i++) {
      const u = (hash(13, i + x * 7 + z + s * 50) - 0.5) * (L - 3),
        y = 1.2 + hash(14, i + z * 5 + s * 9) * (TALL_W - 2.6);
      if (look == 0) {
        box(
          i % 2 ? '#c8603f' : '#ffe27a',
          u,
          i % 2 ? 1 : 5,
          f + s * (0.05 + i * 0.004),
          i % 2 ? 2.2 : 1,
          i % 2 ? 1.3 + i * 0.2 : 0.7,
          0.06,
        );
      } else if (look == 1) {
        box(i % 3 ? '#ffffff' : CYAN, u, y, f + s * 0.06, 0.25, 0.25, 0.06);
      } else {
        box('#87849c', u, 1 + i, f + s * (0.05 + i * 0.004), 2, 0.7, 0.06);
        if (i < 2) {
          box(INK, u, 3.6, f + s * 0.09, 0.8, 1.6, 0.06);
        }
      }
    }
  }
  box(YEL, 0, TALL_W + 0.2, 0, L - 0.06, 0.4, 1.9, 0.05);
  const o = b.mesh(mats.decor);
  o.position.set(x + w / 2, 0, z + d / 2);
  o.visible = false;
  return o;
}

// ---------- the clapperboard on the screen
let clap = null;
function board(n) {
  if (!clap) {
    clap = document.createElement('div');
    clap.className = 'studio-clap';
    clap.setAttribute('aria-hidden', 'true');
    const stripes = (y) =>
      [0, 1, 2, 3, 4].map((i) => `<path d="M${22 + i * 36} ${y}h18l-12 22h-18z" fill="#fff6e6"/>`).join('');
    clap.innerHTML = `<svg viewBox="0 0 200 160"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><rect x="8" y="62" width="184" height="92" rx="14" fill="#2c2748"/><rect x="8" y="46" width="184" height="24" rx="6" fill="${INK}"/></g>${stripes(47)}
      <g class="studio-arm"><rect x="8" y="22" width="184" height="24" rx="6" fill="${INK}" stroke="${INK}" stroke-width="5"/>${stripes(23)}</g><circle cx="16" cy="46" r="7" fill="${YEL}" stroke="${INK}" stroke-width="3"/><text x="100" y="121" text-anchor="middle"></text></svg>`;
    document.body.append(clap);
  }
  clap.querySelector('text').textContent = 'SCENE ' + n;
  const mid = 'translate(-50%,-50%) ';
  clap.animate?.(
    [
      { opacity: 0, transform: mid + 'scale(.5) rotate(-12deg)' },
      { opacity: 1, transform: mid + 'scale(1.06) rotate(-3deg)', offset: 0.15 },
      { opacity: 1, transform: mid + 'scale(1) rotate(-3deg)', offset: 0.8 },
      { opacity: 0, transform: mid + 'scale(1.2) rotate(4deg)' },
    ],
    { duration: 2000 },
  );
  clap
    .querySelector('.studio-arm')
    .animate?.(
      [
        { transform: 'rotate(-6deg)' },
        { transform: 'rotate(-30deg)', offset: 0.35 },
        { transform: 'rotate(-30deg)', offset: 0.48 },
        { transform: 'rotate(0deg)', offset: 0.55 },
        { transform: 'rotate(0deg)' },
      ],
      { duration: 2000 },
    );
}

export function match() {
  const m = newMap('studio', 44, 44, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, land: [47, 47], without: ['ice'], rev: 0 });
  western(P, m, b);
  space(P, m, b);
  castle(P, m, b);
  m.plans = P;
  hall(m, b, g);
  for (const [x, y, z, up] of [
    [-21, 0, -2, 27],
    [21, 0, 4, 27],
    [-38, 0, -2, 26],
    [39, 0, -2, 28],
    [0, 0, 8, 24],
    [0, 0, -22, 27],
  ]) {
    pad(b, m, x, y, z, up);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // ---------- the moving walls. Solid cells that come and go, the same on every page
  const meshes = WALLS.map(flatWall),
    solid = WALLS.map(() => false);
  for (const o of meshes) {
    m.root.add(o);
  }
  const fill = (i, v) => {
    const [x, z, w, d] = WALLS[i];
    for (let u = x; u < x + w; u++) {
      for (let q = z; q < z + d; q++) {
        for (let y = 0; y < TALL_W; y++) {
          const c = cellAt(u + HALF, y, q + HALF);
          if (v) {
            if (!m.grid[c]) {
              m.grid[c] = STATIC;
            }
          } else if (m.grid[c] == STATIC) {
            m.grid[c] = 0;
          }
        }
      }
    }
  };
  // bots: measured with all walls down, then those that are up are left out
  m.whole = (f) => {
    solid.forEach((on, i) => on && fill(i, false));
    try {
      return f();
    } finally {
      solid.forEach((on, i) => on && fill(i, true));
    }
  };
  m.shut = (x, z) =>
    WALLS.some(
      (q, i) => solid[i] && x > q[0] - 0.5 && x < q[0] + q[2] + 0.5 && z > q[1] - 0.5 && z < q[1] + q[3] + 0.5,
    );
  // painted strips where a wall can rise. Those about to flash
  const marks = WALLS.map(([x, z, w, d]) => {
    const mat = new MeshBasicMaterial({ color: YEL, transparent: true, opacity: 0.22, depthWrite: false });
    const o = new Mesh(new PlaneGeometry(w - 0.3, d - 0.3).rotateX(-Math.PI / 2), mat);
    o.position.set(x + w / 2, 0.05, z + d / 2);
    m.root.add(o);
    (m.own ||= []).push(mat);
    return o;
  });
  let told = 0,
    seen = 0;
  m.tick = () => {
    const menu = G.mode == 'menu',
      t = menu ? 0 : G.time,
      q = scene(t),
      age = t - q.last;
    if (G.world.env) {
      G.world.env.clouds.visible = false;
    }
    for (let i = 0; i < WALLS.length; i++) {
      const up = (LAYOUTS[q.now] >> i) & 1,
        was = age < 1.2 ? (LAYOUTS[q.was] >> i) & 1 : up,
        k = was + (up - was) * Math.min(1, Math.max(0, age / 1.2)),
        o = meshes[i];
      o.visible = k > 0.01;
      o.position.y = (k - 1) * (TALL_W + 0.5) + (age < 1.2 && k > 0.01 ? Math.sin(age * 40 + i) * 0.05 : 0);
      // solid a moment after it starts to rise, gone a moment after it starts to drop
      let on;
      if (was == up) {
        on = !!up;
      } else if (up) {
        on = age > 0.4;
      } else {
        on = age < 0.4;
      }

      if (on != solid[i]) {
        solid[i] = on;
        fill(i, on);
        m.rev++;
      }
    }
    const soon = !menu && q.next - t < 3,
      coming = soon
        ? LAYOUTS[(q.now + 1 + Math.floor(hash((G.chaos?.seed | 0) + 3, q.n) * 3)) % LAYOUTS.length] & ~LAYOUTS[q.now]
        : 0;
    marks.forEach((o, i) => {
      o.material.opacity = (coming >> i) & 1 ? 0.55 + Math.sin(t * 14) * 0.35 : 0.22;
    });
    if (menu) {
      return;
    }
    if (q.next - t > 2) {
      told = 0;
    } else if (q.next - t < 1.1 && told != q.next && !G.screen) {
      told = q.next;
      board(q.n + 2);
      G.audio?.play?.('whistle', { own: true, vol: 0.6 });
    }
    if (q.n != seen) {
      seen = q.n;
      if (q.n && age < 1) {
        G.audio?.play?.('punch', { own: true, vol: 1, pitch: 0.6 });
        G.audio?.play?.('land', { own: true, vol: 0.8, pitch: 0.5 });
        G.fx?.shake?.(0.25);
      }
    }
  };
  m.labels.push(
    { t: 'WEST', c: YEL, x: -32.9, y: 12.5, z: -26, w: 6, ry: Math.PI / 2 },
    { t: 'WEST', c: YEL, x: -31, y: 16, z: 46.5, w: 14, ry: Math.PI },
    { t: 'SPACE', c: CYAN, x: 0, y: 19, z: 46.5, w: 14, ry: Math.PI },
    { t: 'CASTLE', c: '#ff8a5a', x: 31, y: 19, z: 46.5, w: 14, ry: Math.PI },
    { t: 'WEST', c: YEL, x: -31, y: 16, z: -46.5, w: 14 },
    { t: 'SPACE', c: CYAN, x: 0, y: 19, z: -46.5, w: 14 },
    { t: 'CASTLE', c: '#ff8a5a', x: 31, y: 19, z: -46.5, w: 14 },
  );
  m.spawns = [
    [-40, 0, -40],
    [-19, 0, -40],
    [-40, 0, 6],
    [-31, 0, 40],
    [-20, 0, -8],
    [-20, 0, 14],
    [-7, 0, -42],
    [10, 0, 41],
    [-8, 0, 30],
    [10, 0, 6],
    [20, 0, -40],
    [40, 0, -41],
    [41, 0, 40],
    [20, 0, 40],
    [40, 0, 3],
    [20, 0, -6],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [-30, 0, 5],
    [-30, 0, -10],
    [-38.5, 10, -26],
    [4, 6, 20],
    [38.5, 15, -28],
    [-10, 0, 5],
    [0, 0, 38],
    [20, 0, 2],
    [28, 0, -40],
    [-31, 0, 35],
    [10, 0, -22],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-37, 0, -12, 0),
    buggy2: spot(29, 0, 40, 2),
    tank: spot(-2, 0, 40, 1),
    chopper: spot(26, 0, -24, 2),
    banana: V(0.5, 0.5, 5),
    power: [
      [-38, 0, -26],
      [-38, 5, -27],
      [-38, 0, 24],
      [0, 0, -34],
      [-6, 0, -13],
      [4, 6, 18],
      [38.5, 10, -28],
      [39.3, 0, 25.7],
      [30, 0, -8],
      [-30, 0, 5.5],
      [0, 0, 8],
      [-19, 0, 34],
      [26, 0, 38],
      [31, 0, -20],
    ].map((p) => V(...p)),
  };
  m.props = [
    { k: 'barrel', x: -33, z: -18 },
    { k: 'barrel', x: -33, z: 15 },
    { k: 'barrel', x: -20, z: 30 },
    { k: 'barrel', x: 30, z: 6 },
    { k: 'barrel', x: 19, z: -22 },
    { k: 'gas', x: 8, z: -6 },
    { k: 'gas', x: -10, z: 14 },
    { k: 'cone', x: -12, z: -34 },
    { k: 'cone', x: 12, z: 12 },
    { k: 'cone', x: -12, z: 44 },
    { k: 'bell', x: 30, z: 10 },
    { k: 'vend', x: 12.5, z: -34 },
  ];
  return m;
}

export const duel = () =>
  arena({
    kind: 'studio1v1',
    sky: SKY,
    hemi: HEMI,
    land: [24, 29],
    skin: {
      wall: ['#c8452f', '#454c7a'],
      shield: ['#ff8a1e', '#7c3df0'],
      pane: ['#ffb070', '#4a4470'],
      tower: ['#b9713f', '#9a97ad'],
      low: ['#d9a05a', '#c9c6dc'],
      glass: ['#ffe27a', '#8ff0ff'],
    },
    mid: ['#454c7a', YEL, '#ee2f78'],
    tiles: ['#8a8098', '#d9a865', '#4a4470', INK, '#a89cb8'],
    ground: (m, g) => {
      g.box('#6a6078', 60, 0.4, 70, 0, -0.22, 0, 0);
      m.sea = null;
    },
    out(m, b, twice) {
      twice((s) => {
        b.box(s > 0 ? '#ffb070' : '#241a5c', 30, 18, 1, 0, 9, s * 29, 0.12);
        for (const x of [-19, 19]) {
          b.cyl(INK, 0.25, 0.3, 13, x * s, 6.5, s * 13, 0.05, 7);
          b.box('#454c7a', 3, 2.4, 2, x * s, 13.6, s * 13, 0.1);
          b.box('#fff3b0', 0.3, 1.8, 1.5, x * s - s * Math.sign(x) * 1.6, 13.6, s * 13, 0.03);
        }
      });
    },
  });
