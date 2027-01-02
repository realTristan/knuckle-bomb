// An old temple deep in the jungle: a pyramid to climb and to go into, a river with crocodiles, spikes, and a stone head that spits boulders.
import { Points, PointsMaterial, BufferGeometry, Float32BufferAttribute } from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  building,
  crateStack,
  rise,
  pad,
  land,
  tidy,
  newMap,
  spot,
  hash,
  thing,
  mats,
  INK,
  YEL,
  WAIT,
} from '../world/build.ts';
import { dress } from './dress.ts';
import { arena } from '../world/duel.ts';
import { rbox, union, where, type Shape } from '../world/shapes.ts';
import { herd } from './herd.ts';
import { cells } from './cover.ts';

export const SCULPTS = ['wild', 'extra', 'mapthingsb'];

const SKY = ['#1b8a86', '#ffe9b0', '#fff0c0', 3.1],
  HEMI = ['#efffdc', '#5f7d4a', 1.45],
  LAND = ['#5f9e4c', '#7fb35a', '#8d7a4e', '#5b6f4a'];
const OLD = ['#b9a983', '#c6b78f', '#ab9c78'],
  MOSS = ['#6f9a52', '#7daa5b'],
  JADE = '#2fb58f',
  GOLD = ['#ffcb1f', '#ffb81a'],
  RED = '#c8452f',
  LEAF = ['#2f8f4a', '#3ba556', '#237a40'];
const stone = (x, y, z) => {
  const h = hash(6, x * 73 + y * 31 + z * 997 + 90000);
  return h < 0.14 ? MOSS[h < 0.07 ? 0 : 1] : OLD[(x * 5 + y * 3 + z * 7 + 900) % 3];
};
const gold = (i, j, k) => GOLD[(i + j + k) & 1];

// the river in the east, from north to south
const river = (z) => 28.5 + Math.sin(z * 0.11) * 3,
  WIDE = 3.6;
const inRiver = (x, z) => Math.abs(x - river(z)) < WIDE;
// spikes: fields of 3 blocks that leave a way past them. They come out for a second and a bit, one after the other
const SPIKES = [
    [-13, -1, 4, 3],
    [10, -1, 4, 3],
    [-1, -13, 3, 4],
    [-1, 10, 3, 4],
    [-38, 9, 3, 5],
    [14, -24, 5, 3],
  ],
  ROUND = 3.6;
const spikeUp = (i, t) => {
  const s = (t + i * 0.9) % ROUND;
  if (s < 1.9) {
    return 0;
  }
  if (s < 2.4) {
    return 0.15;
  }
  if (s < 2.5) {
    return 0.15 + (s - 2.4) * 8.5;
  }
  if (s < 3.4) {
    return 1;
  }
  return (ROUND - s) * 5;
};
// the boulder: out of the mouth, down the lane, into the hole at its end. Then the next one
const LANE = -21,
  FROM = -35,
  TO = 39,
  EVERY = 11,
  ROLL = 6.2,
  BIG = 2.1;
const boulder = (t) => {
  const s = t % EVERY;
  return s < ROLL ? FROM + (TO - FROM) * (s / ROLL) : null;
};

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
  // the two rows of each flight, copied once more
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

function pyramid(P, _m, _b) {
  const s = new Plan('pyramid'),
    top = (x, z) => {
      const d = Math.max(Math.abs(x), Math.abs(z));
      if (d > 15) {
        return -1;
      }
      if (d <= 5) {
        return 17;
      }
      return Math.floor((15.9 - d) / 2) * 3 + 2;
    };
  for (let x = -15; x <= 15; x++) {
    for (let z = -15; z <= 15; z++) {
      for (let y = 0, h = top(x, z); y <= h; y++) {
        let skin = y == h;
        for (let a = -1; a < 2 && !skin; a++) {
          for (let c = -1; c < 2 && !skin; c++) {
            skin = y + 1 > top(x + a, z + c);
          }
        }
        if (skin) {
          let colour;
          if (y % 3 == 2 && Math.max(Math.abs(x), Math.abs(z)) % 2 && (x + z) % 4 == 0) {
            colour = RED;
          } else if (y % 3 == 1 && hash(9, x * 31 + y * 7 + z * 131) < 0.05) {
            colour = JADE;
          } else {
            colour = stone(x, y, z);
          }
          s.set(x, y, z, colour);
        }
      }
    }
  }
  const cut = (x, y, z, w, h, d) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          s.del(x + i, y + j, z + k);
        }
      }
    }
  };
  for (const q of [-15, 11]) {
    cut(q, 0, -3, 5, 5, 7);
    cut(-3, 0, q, 7, 5, 5);
  }
  // upstairs: a gallery round the idol, and a hole in the roof over it
  for (let x = -9; x <= 9; x++) {
    for (let z = -9; z <= 9; z++) {
      const d = Math.max(Math.abs(x), Math.abs(z));
      if (d > 4) {
        s.set(x, 8, z, d == 5 ? '#8a7c5e' : stone(x, 8, z));
      }
    }
  }
  for (const [x, z] of [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ]) {
    s.fill(x, 0, z, 1, 17, 1, (i, j) => (j % 4 == 1 ? RED : stone(x, j, z)));
  }
  rise(s, -13, 0, 6, 9, 4, 'e', 1, (i, q) => OLD[(i + q) % 3]);
  rise(s, 5, 0, -9, 9, 4, 'w', 1, (i, q) => OLD[(i + q) % 3]);
  cut(-9, 8, 6, 4, 1, 4);
  cut(6, 8, -9, 4, 1, 4);
  for (const z of [-9, 9]) {
    cut(-1, 9, z - 1, 3, 3, 3);
  }
  for (const x of [-9, 9]) {
    cut(x - 1, 9, -1, 3, 3, 3);
  }
  cut(-2, 17, -2, 5, 1, 5);
  // the idol: a fat golden monkey that holds a banana
  s.fill(-3, 0, -3, 7, 1, 7, (i, j, k) => ((i + k) % 2 ? '#8a7c5e' : '#9a8c6c'));
  s.fill(-2, 1, -2, 5, 1, 5, RED);
  s.fill(-2, 2, -1, 5, 4, 3, gold);
  s.fill(-1, 3, 2, 3, 2, 1, '#ffe27a');
  s.fill(-2, 6, -1, 5, 4, 4, gold);
  s.fill(-1, 6, 3, 3, 2, 1, '#ffe27a');
  s.fill(-3, 7, 0, 7, 2, 1, gold);
  for (const x of [-1, 1]) {
    s.set(x, 8, 2, INK);
    s.set(x, 8, 3, '#ff3b2f');
  }
  s.fill(-3, 2, 1, 1, 1, 3, gold);
  s.fill(3, 3, 1, 1, 1, 3, gold);
  for (let j = 0; j < 4; j++) {
    s.set(3, 4 + j, j == 0 || j == 3 ? 4 : 3, '#fff29a');
  }
  s.set(3, 4, 3, '#fff29a');
  s.set(3, 6, 4, '#fff29a');
  // stairs up two sides, with snakes for a rail
  for (const q of [1, -1]) {
    rise(s, -2, 0, q > 0 ? 5 : -22, 18, 5, q > 0 ? 'n' : 's', 1, (i, k) => (k == 0 || k == 4 ? JADE : OLD[i % 3]));
    for (const x of [-3, 3]) {
      for (let i = 0; i < 18; i++) {
        const z = q * (22 - i);
        s.set(x, i, z, i % 4 < 2 ? JADE : '#24977a');
        if (i) {
          s.set(x, i - 1, z, '#24977a');
        }
        if (i) {
          s.set(x, i, z + q, i % 4 < 2 ? JADE : '#24977a');
        }
      }
      s.fill(x, 0, q > 0 ? 22 : -24, 1, 3, 3, JADE);
      s.set(x, 2, q * 24, YEL);
      s.set(x, 1, q * 25, RED);
    }
  }
  // the shrine on top
  for (const [x, z] of [
    [-4, -4],
    [4, -4],
    [-4, 4],
    [4, 4],
  ]) {
    s.fill(x, 18, z, 1, 5, 1, (i, j) => (j == 2 ? RED : stone(x, j, z)));
  }
  s.fill(-5, 23, -5, 11, 1, 11, (i, j, k) => {
    if (i > 3 && i < 7 && k > 3 && k < 7) {
      return null;
    }
    if ((i + k) % 2) {
      return RED;
    }
    return stone(i, 23, k);
  });
  s.fill(-4, 24, -4, 9, 1, 9, (i, j, k) => (i == 0 || i == 8 || k == 0 || k == 8 ? stone(i, 24, k) : null));
  for (const [x, z] of [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ]) {
    s.fill(x, 24, z, 1, 2, 1, gold);
  }
  tidy(s);
  P.push(s);
}

// the head that spits boulders
function head(P, m) {
  const X = LANE,
    Z = -44,
    // its skull is rounded, the face is sculpted over it
    s = new Plan('head', {
      shape: where((x, y) => y < 15.5, rbox(X - 7, -3, Z, X + 7, 15, Z + 8, 1.5)),
      smooth: 1,
    });
  s.fill(X - 7, 0, Z, 14, 15, 8, (i, j, k) => {
    const e = Number(i == 0 || i == 13) + Number(j == 14) + Number(k == 0 || k == 7);
    if ((i > 3 && i < 10 && j < 6 && k > 2) || (e > 1 && hash(1, i * 7 + j * 31 + k) < 0.5)) {
      return null;
    }
    return i > 1 && i < 12 && j < 13 && k > 0 && k < 6 && !(i > 2 && i < 11 && j < 7) ? null : stone(X + i, j, Z + k);
  });
  // brow, eyes that glow, nose, teeth, ears and a crown
  s.fill(X - 6, 12, Z + 8, 12, 2, 1, (i, j) => stone(i, j, 3));
  for (const x of [-5, 2]) {
    s.fill(X + x, 9, Z + 7, 3, 3, 1, INK);
    s.fill(X + x + 1, 10, Z + 8, 1, 1, 1, '#ffb02e');
  }
  s.fill(X - 1, 7, Z + 8, 2, 5, 2, (i, j, k) => (j > 2 && k ? null : stone(i, j, k)));
  for (const x of [-3, -1, 0, 2]) {
    s.fill(X + x, 5, Z + 7, 1, 1, 1, '#fff6e6');
  }
  s.fill(X - 9, 5, Z + 2, 2, 6, 3, (i, j) => (j == 0 ? gold(i, j, 0) : stone(i, j, 1)));
  s.fill(X + 7, 5, Z + 2, 2, 6, 3, (i, j) => (j == 0 ? gold(i, j, 0) : stone(i, j, 1)));
  s.fill(X - 7, 15, Z + 1, 14, 1, 6, gold);
  for (let i = 0; i < 14; i += 3) {
    s.fill(X - 7 + i, 16, Z + 3, 2, 2 + (i == 6 ? 2 : 0), 2, i % 2 ? JADE : RED);
  }
  tidy(s);
  P.push(s);
  headbits(m, X, Z);
}
function headbits(m, X, Z) {
  const bits = [
    { n: 'hbrow', at: [X, 12, Z + 8.5], hold: cells([X - 6, 12, Z + 8, 12, 2, 1]) },
    { n: 'hnose', at: [X, 7, Z + 8], hold: cells([X - 1, 7, Z + 8, 2, 3, 2], [X - 1, 10, Z + 8, 2, 2, 1]) },
    { n: 'hlip', at: [X, 6.4, Z + 8], hold: cells([X - 4, 6, Z + 5, 8, 1, 1]) },
  ] as any[];
  for (const x of [-5, 2]) {
    bits.push({ n: 'heye', at: [X + x + 1.5, 10.5, Z + 8], hold: cells([X + x, 9, Z + 7, 3, 3, 1]) });
  }
  for (const x of [-3, -1, 0, 2]) {
    bits.push({ n: 'htooth', at: [X + x + 0.5, 5, Z + 7.5], hold: [[X + x, 5, Z + 7]] });
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? X - 9 : X + 7;
    bits.push({ n: 'hear', at: [x + 1, 5, Z + 3.5], yaw: s < 0 ? Math.PI : 0, hold: cells([x, 5, Z + 2, 2, 6, 3]) });
  }
  ['plumered', 'plumejade', 'plumetall', 'plumejade', 'plumered'].forEach((n, i) => {
    const x = X - 7 + i * 3;
    bits.push({ n, at: [x + 1, 16, Z + 4], hold: cells([x, 16, Z + 3, 2, i == 2 ? 4 : 2, 2]) });
  });
  herd(m, bits);
}

// a giant tree with vines
function tree(b, m, x, z, h, a) {
  const tall = h >= 12;
  b.thing(tall ? 'shared_trunk_tall' : 'shared_trunk', x, 0, z, Math.atan2(-x, -z), h / (tall ? 15 : 10), '#6f4a34');
  for (let i = 0; i < 6; i++) {
    const q = a + i * 1.256,
      r = i ? 3 : 0,
      y = h + (i ? (i % 2) * 0.8 : 1.8);
    b.thing(
      i == 1 ? 'shared_leaves_fruit' : 'shared_leaves',
      x + Math.cos(q) * r,
      y,
      z + Math.sin(q) * r,
      q,
      (i ? 2.9 : 3.7) / 3.6,
      LEAF[i % 3],
    );
    if (i) {
      b.beam(
        '#3ba556',
        0.09,
        [x + Math.cos(q) * 4.4, y - 0.6, z + Math.sin(q) * 4.4],
        [x + Math.cos(q) * 4.5, y - 3 - (i % 3) * 1.5, z + Math.sin(q) * 4.5],
        0.03,
        5,
      );
    }
  }
  m.posts.push({ x, z, r: 1.35, h: h - 1 });
}

// where the middle of the serpent's body runs, t from tail to neck
const spine = (t) => [
  4 + t * 34,
  Math.abs(Math.sin(t * Math.PI * 2.5 + 0.25)) * 8 + t * 2 - 0.7,
  33 + Math.sin(t * 7) * 4,
];
// a round body along it, and a round head
function serpentShape(): Shape {
  const pts = Array.from({ length: 49 }, (_, i) => spine(i / 48));
  const body = (x, y, z) => {
    let best = 1e9;
    for (let i = 0; i < 48; i++) {
      const a = pts[i],
        b = pts[i + 1],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        t = Math.max(
          0,
          Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)),
        );
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t));
    }
    return best - 2.05;
  };
  return union(body, rbox(36, 6.6, 33, 42, 12, 40, 1.4));
}
// eyes, nostrils, fangs, a forked tongue and a crest
function serpentbits(m) {
  const bits = [
    { n: 'stongue', at: [39, 8, 38], hold: cells([38, 8, 38, 2, 1, 5]) },
    { n: 'snout', at: [39, 11.3, 39.85], hold: cells([38, 11, 39, 2, 1, 1]) },
  ] as any[];
  for (const x of [36, 41]) {
    bits.push({
      n: 'seye',
      at: [x + 0.5 + (x < 39 ? 0.2 : -0.2), 10.6, 38.8],
      yaw: x < 39 ? -0.3 : 0.3,
      s: 1.15,
      hold: [[x, 10, 38]],
    });
  }
  for (const x of [37, 40]) {
    bits.push({ n: 'sfang', at: [x + 0.5, 8, 39.5], hold: [[x, 8, 39]] });
  }
  for (let i = -2; i < 3; i++) {
    const h = 4 - Math.abs(i);
    bits.push({
      n: 'screst',
      at: [39.5 + i, 12, 33],
      s: [1, h / 2, 1],
      tint: i % 2 ? RED : GOLD[0],
      hold: cells([39 + i, 12, 32, 1, h, 2]),
    });
  }
  herd(m, bits);
}

export function match() {
  const m = newMap('temple', 44, 44, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [47, 47], without: ['lava'] });
  // without a time it is the bots who ask where not to walk
  m.hazard = (x, y, z, t) => {
    if (y < 0.6 && inRiver(x, z)) {
      return 'croc';
    }
    if (y < 1) {
      for (let i = 0; i < SPIKES.length; i++) {
        const q = SPIKES[i];
        if (x > q[0] && x < q[0] + q[2] && z > q[1] && z < q[1] + q[3]) {
          return t === undefined || spikeUp(i, t) > 0.5 ? 'spike' : '';
        }
      }
    }
    if (t !== undefined && y < BIG * 2 && Math.abs(x - LANE) < BIG) {
      const r = boulder(t);
      if (r !== null && Math.abs(z - r) < BIG) {
        return 'boulder';
      }
    }
    return '';
  };
  pyramid(P, m, b);
  head(P, m);

  // ---------- the old water line, north: arches to run on, one of them broken
  const aq = new Plan('arches');
  for (let x = -12; x < 42; x++) {
    for (let z = -37; z < -33; z++) {
      const u = (((x + 12) % 9) + 9) % 9,
        edge = z == -37 || z == -34,
        arch = u < 2 ? 0 : 9 - Math.abs(u - 5) * 0.9 - (Math.abs(u - 5) > 2 ? 2 : 0);
      if (x > 15 && x < 22) {
        continue;
      } // the broken part
      for (let y = 0; y < 11; y++) {
        if (y >= arch && (y > 9 ? edge && x % 3 : true) && !(y > 2 && y < 8 && u < 2 && !edge)) {
          aq.set(x, y, z, y == 9 && !edge ? '#4fc3b0' : stone(x, y, z));
        }
      }
    }
  }
  rise(aq, -12, 0, -33, 10, 4, 'e', 1, (i) => OLD[i % 3]);
  aq.fill(-3, 9, -33, 4, 1, 4, (i, j, k) => stone(i, 9, k));
  tidy(aq);
  P.push(aq);

  // ---------- two watch towers and the ball court
  const t1 = roomy('tower', 34, -16, 10, 11, 15, '#b9a983', '#3f5a48', {
    floor: '#8a7c5e',
    band: '#6f9a52',
    open: [
      ['w', 3, 5],
      ['s', 3, 4],
      ['n', 3, 4],
      ['w', 3, 4, 1],
      ['w', 2, 4, 2],
      ['s', 4, 4, 2],
    ],
  });
  for (let x = 0; x < 10; x++) {
    for (let z = 0; z < 11; z++) {
      const h = 15 - Math.max(0, Math.round((x - 3) * 0.7 + (z - 5) * 0.6 + hash(3, x * 11 + z) * 2));
      for (let y = h + 1; y < 16; y++) {
        t1.del(34 + x, y, -16 + z);
      }
    }
  }
  tidy(t1);
  P.push(t1);
  const t2 = roomy('gatehouse', -44, -24, 11, 11, 10, '#ab9c78', '#3f5a48', {
    floor: '#8a7c5e',
    band: RED,
    open: [
      ['e', 4, 4],
      ['s', 4, 4],
      ['e', 2, 4, 1],
      ['s', 5, 4, 1],
      ['n', 4, 4],
    ],
  });
  t2.fill(-44, 11, -24, 2, 2, 2, gold);
  t2.fill(-35, 11, -15, 2, 2, 2, gold);
  P.push(t2);
  const court = new Plan('court');
  for (const x of [-44, -32]) {
    court.fill(x, 0, 2, 3, 8, 20, (i, j, k) => {
      if (j > 5 && (k + 1) % 5 > 2) {
        return null;
      }
      if (j == 5) {
        return RED;
      }
      return stone(x + i, j, k);
    });
  }
  for (const [x, z] of [
    [-41, 11],
    [-33, 11],
  ]) {
    for (let y = -1; y < 2; y++) {
      for (let k = -1; k < 2; k++) {
        if (y || k) {
          court.set(x, 5 + y, z + k, gold(0, y + 1, k + 1));
        }
      }
    }
  }
  rise(court, -44, 0, 22, 8, 4, 'n', 1, (i) => OLD[i % 3]);
  rise(court, -33, 0, -6, 8, 4, 's', 1, (i) => OLD[i % 3]);
  // two wide gates in the inner wall
  for (const z of [5, 15]) {
    for (let x = -32; x < -29; x++) {
      for (let k = 0; k < 4; k++) {
        for (let j = 0; j < 5; j++) {
          court.del(x, j, z + k);
        }
      }
    }
  }
  tidy(court);
  P.push(court);

  // ---------- the stone serpent, south east: in and out of the ground, over the river
  const snake = new Plan('serpent', {
    shape: where((x, y, z) => y > 0.5 && z > 26 && x > 2, serpentShape()),
    smooth: 1,
  });
  for (let u = 0; u <= 150; u++) {
    const t = u / 150,
      x = 4 + t * 34,
      z = 33 + Math.sin(t * 7) * 4,
      y = Math.abs(Math.sin(t * Math.PI * 2.5 + 0.25)) * 8 + t * 2;
    let c;
    if (Math.floor(u / 6) % 3) {
      c = JADE;
    } else if (Math.floor(u / 6) % 2) {
      c = YEL;
    } else {
      c = '#24977a';
    }

    for (let i = -2; i < 2; i++) {
      for (let j = -3; j < 1; j++) {
        for (let k = -2; k < 2; k++) {
          if (Math.abs(i + 0.5) + Math.abs(j + 1.5) + Math.abs(k + 0.5) < 3.2) {
            snake.set(Math.round(x) + i, Math.round(y) + j, Math.round(z) + k, j == -3 ? '#e9d9a0' : c);
          }
        }
      }
    }
  }
  snake.fill(36, 7, 33, 6, 5, 7, (i, j, k) => {
    if (((i == 0 || i == 5) && (j == 0 || j == 4)) || (j == 1 && k > 3)) {
      return null;
    }
    if (j == 0) {
      return '#e9d9a0';
    }
    return JADE;
  });
  for (const x of [36, 41]) {
    snake.fill(x, 10, 38, 1, 1, 1, '#ff3b2f');
  }
  for (const x of [37, 40]) {
    snake.set(x, 8, 39, '#fff6e6');
  }
  snake.fill(38, 8, 38, 2, 1, 5, RED);
  snake.fill(37, 0, 34, 4, 7, 3, (i, j, k) => stone(i, j, k));
  for (let i = -2; i < 3; i++) {
    snake.fill(39 + i, 12, 32, 1, 4 - Math.abs(i), 2, i % 2 ? RED : YEL);
  }
  // where the body hangs low it reaches the ground, so no gap looks like a way through
  const low = new Map();
  for (const q of snake.cells.values()) {
    const k = q.x + ',' + q.z;
    if (!low.has(k) || q.y < low.get(k).y) {
      low.set(k, q);
    }
  }
  for (const q of low.values()) {
    if (q.y < 5) {
      for (let y = 0; y < q.y; y++) {
        snake.set(q.x, y, q.z, q.c);
      }
    }
  }
  tidy(snake);
  P.push(snake);
  serpentbits(m);

  // ---------- bridges over the river, and planks from the towers to the pyramid
  const br = new Plan('bridges');
  for (const z of [-27, -2, 20]) {
    const c = Math.round(river(z + 2));
    rise(br, c - 8, 0, z, 3, 4, 'e', 1, () => OLD[1]);
    br.fill(c - 5, 2, z, 11, 1, 4, (i, j, k) => stone(i, 2, k));
    rise(br, c + 6, 0, z, 3, 4, 'w', 1, () => OLD[1]);
    for (const x of [-5, 5]) {
      br.fill(c + x, 0, z, 1, 2, 4, (i, j, k) => stone(x + 9, j, k));
    }
  }
  const plank = (x0, y0, z0, x1, y1) => {
    let w = y0;
    for (let x = x0, n = x1 - x0; x <= x1; x++) {
      const t = (x - x0) / n,
        y = Math.round(y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1.4);
      for (let k = 0; k < 2; k++) {
        br.set(x, y, z0 + k, x % 2 ? '#a8623a' : '#b9713f');
        if (w != y) {
          br.set(x, w, z0 + k, '#8d5a3a');
        }
      }
      w = y;
    }
    for (const k of [0, 2]) {
      b.rope('#3ba556', 0.08, [x0, y0 + 2.2, z0 + k], [x1 + 1, y1 + 2.2, z0 + k], 1.4);
    }
  };
  plank(12, 8, -10, 32, 9);
  plank(-32, 9, -18, -12, 9);
  br.fill(-12, 9, -18, 3, 1, 6, (i, j, k) => stone(i, 9, k));
  br.fill(-12, 0, -18, 1, 9, 1, RED);
  plank(-29, 7, 13, -12, 6);
  tidy(br);
  P.push(br);

  // ---------- fallen stones, pillars, a dig that somebody left
  const old = new Plan('stones');
  // fewer of them, all out by the edges
  for (const [x, z, h] of [
    [-37, 36, 7],
    [-30, 42, 4],
    [42, 8, 5],
    [42, -30, 4],
    [42, 20, 6],
    [22, -44, 3],
    [6, 42, 4],
    [-14, 42, 6],
  ]) {
    old.fill(x, 0, z, 2, h, 2, (i, j, k) => (j == h - 1 ? MOSS[i] : stone(x + i, j, z + k)));
    if (h > 4) {
      old.fill(x - 1, h - 1, z - 1, 4, 1, 4, (i, j, k) => stone(x + i, 9, z + k));
    }
  }
  for (const [x, z, w, d] of [
    [-44, 34, 5, 1],
    [12, 43, 6, 1],
    [-9, -44, 6, 1],
    [34, -44, 1, 5],
  ]) {
    old.fill(x, 0, z, w, 3, d, (i, j, k) => (j == 2 && (i + k) % 3 == 1 ? null : stone(x + i, j, z + k)));
  }
  for (const [x, z] of [
    [-26, 42],
    [41, 26],
    [-44, -34],
    [26, 42],
  ]) {
    crateStack(old, x, z);
  }
  for (let i = 0; i < 4; i++) {
    const w = 11 - i * 2;
    old.fill(-40 + i, i, -44 + i, w, 1, Math.max(2, 8 - i * 2), (a, j, c) =>
      a % (w - 1) && c ? '#c98a52' : '#a8623a',
    );
  }
  P.push(old);
  m.plans = P;

  // ---------- trees wherever there is room, grass, the river
  const r = rng(21),
    full = new Set();
  for (const p of P) {
    for (const q of p.cells.values()) {
      if (q.y < 12) {
        full.add(q.x + ',' + q.z);
      }
    }
  }
  const room = (x, z, q) => {
    if (
      (x > 29 && z > 25) ||
      Math.abs(x - LANE) < 4 + q ||
      Math.abs(x - river(z)) < WIDE + 1.4 + q ||
      Math.max(Math.abs(x), Math.abs(z)) < 17
    ) {
      return false;
    }
    for (let u = -q; u <= q; u++) {
      for (let v = -q; v <= q; v++) {
        if (full.has(Math.floor(x + u) + ',' + Math.floor(z + v))) {
          return false;
        }
      }
    }
    return !m.posts.some((p) => Math.hypot(p.x - x, p.z - z) < 8);
  };
  for (const [x, z, h] of [
    [-36, 40, 16],
    [20, 41, 14],
    [41, -36, 15],
    [41, 2, 14],
    [13, 42, 13],
    [-15, -42, 15],
    [-10, 40, 13],
  ]) {
    if (room(x, z, 1)) {
      tree(b, m, x + 0.5, z + 0.5, h, x);
    }
  }
  for (let i = 0, n = 0; i < 600 && n < 6; i++) {
    const x = Math.floor(r() * 82 - 41),
      z = Math.floor(r() * 82 - 41);
    if (Math.max(Math.abs(x), Math.abs(z)) > 31 && room(x, z, 1)) {
      tree(b, m, x + 0.5, z + 0.5, 9 + r() * 6, x);
      n++;
    }
  }
  // vines between the trees and the temple
  for (const [p, q] of [
    [
      [-4, 23, -4],
      [-15, 13, -42],
    ],
    [
      [4, 23, 4],
      [20, 13, 41],
    ],
    [
      [-4, 23, 4],
      [-10, 12, 40],
    ],
    [
      [4, 23, -4],
      [41, 13, -36],
    ],
  ]) {
    b.rope('#3ba556', 0.11, p, q, 3, 10);
  }
  land(g, 47, 47, LAND);
  for (let i = 0; i < 46; i++) {
    const x = r() * 84 - 42,
      z = r() * 84 - 42;
    g.cyl(
      ['#6bab54', '#558f44', '#74b35c'][i % 3],
      1.5 + r() * 3.5,
      1.5 + r() * 3.5,
      0.02,
      x,
      0.012 + i * 0.0004,
      z,
      0,
      9,
    );
  }
  for (let x = -22; x <= 22; x += 2) {
    for (let z = -26; z <= 26; z += 2) {
      if (hash(7, x * 90 + z) < 0.62) {
        g.box(hash(8, x * 90 + z) < 0.5 ? '#a89a76' : '#9a8c6a', 1.86, 0.05, 1.86, x, 0.03, z, 0);
      }
    }
  }
  for (let z = FROM; z < TO; z += 2) {
    g.box('#7d6a48', 4.6, 0.02, 2.02, LANE, 0.065, z + 1, 0);
    for (const q of [-1, 1]) {
      g.box('#6a5a3c', 0.5, 0.02, 1.5, LANE + q * 1.3, 0.08, z + 1, 0);
    }
  }
  for (let z = -47; z < 47; z++) {
    const x = river(z + 0.5);
    g.box('#7a6a45', WIDE * 2 + 1.6, 0.02, 1.02, x, 0.07, z + 0.5, 0);
    g.box('#2f8f86', WIDE * 2, 0.02, 1.02, x, 0.085, z + 0.5, 0);
    if (z % 3 == 0) {
      g.box('#5fc0ac', 0.9 + r() * 2, 0.02, 0.16, x + (r() - 0.5) * 4, 0.1, z + 0.5, 0);
    }
  }
  g.cyl(INK, 3.1, 3.1, 0.03, LANE, 0.09, TO, 0, 24);
  g.cyl('#8a7c5e', 3.6, 3.6, 0.03, LANE, 0.075, TO, 0, 24);
  // a floor of holes for each field of spikes, in a jaw of stone
  for (const [x, z, w, d] of SPIKES) {
    g.box('#5a4c38', w, 0.05, d, x + w / 2, 0.06, z + d / 2, 0);
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < d; k++) {
        b.thing('wild_plate', x + i + 0.5, 0, z + k + 0.5);
      }
    }
    for (let i = 0; i < w; i++) {
      b.thing('wild_jaw', x + i + 0.5, 0, z - 0.1);
      b.thing('wild_jaw', x + i + 0.5, 0, z + d + 0.1, Math.PI);
    }
    for (let k = 0; k < d; k++) {
      b.thing('wild_jaw', x - 0.1, 0, z + k + 0.5, Math.PI / 2);
      b.thing('wild_jaw', x + w + 0.1, 0, z + k + 0.5, -Math.PI / 2);
    }
    for (const u of [x - 0.1, x + w + 0.1]) {
      for (const v of [z - 0.1, z + d + 0.1]) {
        b.thing('wild_knuckle', u, 0, v);
      }
    }
  }
  const flames = [
    [-4.5, 23.5, 0],
    [5.5, 23.5, 0],
    [-4.5, -23.5, Math.PI],
    [5.5, -23.5, Math.PI],
    [-16.5, -6, -Math.PI / 2],
    [-16.5, 7, -Math.PI / 2],
  ].map(([x, z, yaw]) => {
    b.thing('wild_firemonke', x, 0, z, yaw);
    m.posts.push({ x, z, r: 0.6, h: 1.6 });
    const o = thing('extra_flame', '', false);
    o.position.set(x, 1.52, z);
    m.root.add(o);
    return o;
  });
  for (const [x, y, z, up] of [
    [15, 0, -19, 28],
    [-15, 0, -22, 27],
    [-37, 0, 26, 27],
    [21, 0, 26, 27],
    [38, 0, -20, 27],
    [0.5, 9.02, -7, 24],
  ]) {
    pad(b, m, x, y, z, up);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // ---------- what moves: spikes, the boulder, crocodile eyes, fireflies. All by the clock of the match, so every page sees the same
  // the fangs of one field are one mesh. On one of them somebody's skull
  const teeth = SPIKES.map(([x, z, w, d], n) => {
    const c = new Batch(),
      si = n % w,
      sk = (n * 2 + 1) % d;
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < d; k++) {
        c.thing(
          'wild_fangs',
          x + i + 0.5,
          -1.15,
          z + k + 0.5,
          i == si && k == sk ? 0 : (Math.floor(hash(12, i * 7 + k * 31 + n) * 4) * Math.PI) / 2,
        );
      }
    }
    c.thing('extra_skel_skull', x + si + 0.43, -0.39, z + sk + 0.33, n * 2.2, 1.45);
    const o = c.mesh(mats.decor);
    m.root.add(o);
    return o;
  });
  const ball = thing('wild_boulder');
  m.root.add(ball);
  const crocs = [];
  for (let i = 0; i < 5; i++) {
    const o = thing('match_croc', '', false),
      jaw = thing('match_croc_jaw', '', false);
    jaw.position.set(0, 0.02, 0.5);
    o.add(jaw);
    o.scale.setScalar(0.37);
    m.root.add(o);
    crocs.push(o);
  }
  const p = [];
  for (let i = 0; i < 130; i++) {
    p.push(r() * 84 - 42, 0.8 + r() * 9, r() * 84 - 42);
  }
  const fg = new BufferGeometry(),
    dots = new PointsMaterial({ color: '#fff7a0', size: 0.2, transparent: true, opacity: 0.9, depthWrite: false });
  fg.setAttribute('position', new Float32BufferAttribute(p, 3));
  const fly = new Points(fg, dots);
  m.root.add(fly);
  m.own = [dots];
  // what is heard of them: the ball rumbles and thuds, spikes click, then shoot up
  const tips = SPIKES.map(() => 0),
    mid = SPIKES.map((q) => V(q[0] + q[2] / 2, 0.5, q[1] + q[3] / 2));
  let roll = 0,
    hum = 0;
  const thud = (p) => {
    G.audio?.play?.('stone', { p, vol: 1, pitch: 0.7 });
    const d = Math.hypot(G.cam.position.x - p.x, G.cam.position.z - p.z);
    if (d < 16) {
      G.fx?.shake?.(0.35 * (1 - d / 16));
    }
  };
  const heard = (T, z) => {
    SPIKES.forEach((q, i) => {
      const k = spikeUp(i, T);
      let s;
      if (!k) {
        s = 0;
      } else if (k <= 0.15) {
        s = 1;
      } else {
        s = 2;
      }

      if (s == tips[i]) {
        return;
      }
      if (s == 1 && !tips[i]) {
        G.audio?.play?.('empty', { p: mid[i], vol: 1, pitch: 0.7 });
      }
      if (s == 2 && tips[i] == 1) {
        G.audio?.play?.('clank', { p: mid[i], vol: 0.8, pitch: 1.7 });
      }
      tips[i] = s;
    });
    // 1 rolling, 2 going into the hole
    let now;
    if (z === null) {
      now = 0;
    } else if (T % EVERY < ROLL - 0.25) {
      now = 1;
    } else {
      now = 2;
    }

    if (now && now != roll) {
      thud(ball.position);
    }
    roll = now;
    if (now == 1 && (hum -= G.dt || 0) <= 0) {
      hum = 0.25;
      G.audio?.play?.('land', { p: ball.position, vol: 1, pitch: 0.4 });
      G.fx?.puff?.({ p: V(LANE, 0.3, z - 1.8), s: 0.8, grow: 0.3, c: '#e9d9a0', c2: '#8a7c5e' });
    }
  };
  m.tick = (t) => {
    const T = G.mode == 'menu' ? t : G.time;
    teeth.forEach((o, i) => {
      const k = spikeUp(i, T);
      o.visible = k > 0;
      o.position.y = k * 1.15;
    });
    const z = boulder(T);
    ball.visible = z !== null;
    if (ball.visible) {
      const s = T % EVERY,
        drop = Math.max(0, s - ROLL + 0.25) * 14;
      ball.position.set(LANE, BIG - drop, z);
      ball.rotation.x = z / BIG;
    }
    if (G.mode != 'menu') {
      heard(T, z);
    }
    crocs.forEach((o, i) => {
      const k = (t * 0.03 * (1 + (i % 2) * 0.4) + i * 0.2) % 1,
        z = k * 84 - 42;
      o.position.set(river(z) + Math.sin(t * 0.5 + i * 2) * 1.6, 0.06 + Math.sin(t * 1.3 + i) * 0.06, z);
      o.rotation.y = Math.atan(Math.cos(z * 0.11) * 0.33);
    });
    flames.forEach((o, i) => {
      const s = 0.78 + Math.sin(t * 11 + i * 2) * 0.04;
      o.scale.set(s, s * (1 + Math.sin(t * 7.3 + i) * 0.14), s);
      o.rotation.y = Math.sin(t * 2 + i) * 0.5;
    });
    fly.position.set(Math.sin(t * 0.3) * 1.5, Math.sin(t * 0.7) * 0.6, Math.cos(t * 0.25) * 1.5);
    dots.opacity = 0.6 + Math.sin(t * 2.2) * 0.35;
  };
  m.labels.push(
    { t: 'NO BANANAS', c: YEL, x: 0.5, y: 6, z: 16, w: 6 },
    { t: 'KEEP LEFT', c: '#ff8a5a', x: -28.9, y: 6.4, z: 12, w: 5, ry: Math.PI / 2 },
  );
  m.spawns = [
    [-40, 0, 40],
    [-3, 0, 42],
    [34, 0, 42],
    [41, 0, 24],
    [22.5, 0, 9],
    [40, 0, -4],
    [40, 0, -42],
    [10, 0, -41],
    [-12, 0, -39],
    [-41, 0, -6],
    [-36, 0, 15],
    [-25.5, 0, 24],
    [8, 0, 20],
    [-26, 0, -12],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [0.5, 18, 3.5],
    [-36.5, 10, -19],
    [36.4, 15, -9.2],
    [7, 10, -35],
    [-30.4, 8, 11],
    [-7, 0, 20],
    [20, 0, -12],
    [34, 0, 27],
    [-30, 0, 33],
    [37.7, 0, 16.3],
    [12, 0, -20],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-26, 0, -6, 0),
    buggy2: spot(20, 0, 16, 2),
    tank: spot(-10, 0, 27.5, 1),
    chopper: spot(9, 0, -27, 2),
    banana: V(0.5, 10, 0.5),
    power: [
      [1, 25, 4.5],
      [5.6, 9, 0.5],
      [-8.4, 9, 0.5],
      [-9, 0, -9],
      [9, 0, 9],
      [35, 5, -10],
      [-42.5, 6, 5],
      [-38.7, 5, -18.8],
      [27, 10, -35],
      [-21.7, 16, -41.8],
      [27, 3, -0.6],
      [29, 3, 21.5],
      [-36.5, 0, 6.5],
      [21.6, 9, 32.8],
    ].map((p) => V(...p)),
  };
  // things that react, see src/world/props.ts
  m.props = [
    { k: 'ball', x: -35.4, z: 20 },
    { k: 'ball', x: 17, z: -8 },
    { k: 'ball', x: 3, z: 36 },
    { k: 'ball', x: -31, z: -35.2 },
    { k: 'ball', x: 31.2, z: -25.6 },
    { k: 'barrel', x: -16, z: 5.4 },
    { k: 'barrel', x: 16.4, z: 3.4 },
    { k: 'barrel', x: 4.8, z: -19 },
    { k: 'barrel', x: -8, z: 16.8 },
    { k: 'barrel', x: 36, z: -17 },
    { k: 'barrel', x: -33, z: -25.2 },
    { k: 'barrel', x: -39.2, z: 29.8 },
    { k: 'barrel', x: 8, z: -32.2 },
    { k: 'barrel', x: -6, z: -5.4 },
    { k: 'bell', x: -15.8, z: -10 },
    { k: 'bell', x: 17.4, z: 31.2 },
    { k: 'bell', x: -2.2, z: 8.4, y: 9 },
    { k: 'bell', x: 36.4, z: 2.6 },
  ];
  // the walls were big and plain: vines, old faces and flowers that grew out of them
  dress(m, ['vine', 'mask', 'vine', 'flowers'], { max: 44, gap: 6, skip: ['serpent', 'bridges'] });
  return m;
}

export const duel = () =>
  arena({
    kind: 'temple1v1',
    sky: SKY,
    hemi: HEMI,
    land: [24, 29],
    skin: {
      wall: ['#b9a983', '#7daa5b'],
      shield: ['#c8452f', '#2fb58f'],
      pane: ['#c6b78f', '#ab9c78'],
      tower: ['#b9a983', '#a3946f'],
      low: ['#d3c49c', '#b9a983'],
      glass: ['#4fc3b0', '#8de3d0'],
    },
    mid: ['#8a7c5e', '#ffcb1f', '#ffb81a'],
    tiles: ['#a89a76', '#6f9a52', '#8fae62', RED, '#3a5b48'],
    ground: (m, g) => land(g, 24, 29, LAND),
    cover(both, hole, capped, S) {
      // broken pillars and two walls with a gate in them
      for (const [x, z, h] of [
        [-13, 6, 6],
        [-8, 12, 3],
        [5, 7, 5],
        [12, 13, 4],
      ]) {
        both(x, 0, z, 2, h, 2, capped(S.tower, h - 1));
      }
      both(-4, 0, 9, 6, 2, 1, capped(S.low, 1));
      both(9, 0, 1, 1, 5, 6, capped(S.pane, 4));
      both(9, 1, 3, 1, 2, 2, S.glass, { glass: 1 });
      both(-15, 0, 12, 5, 4, 1, capped(S.pane, 3));
      hole(-13, 0, 12, 1, 3, 1);
      both(-15, 0, 0, 4, 2, 1, capped(S.low, 1));
      both(6, 0, 16, 4, 2, 1, capped(S.low, 1));
    },
    out(m, b, twice) {
      const none = { posts: [] };
      twice((s) => {
        for (const [x, z, h] of [
          [20, 12, 13],
          [-20, 4, 15],
          [20, -18, 14],
          [-11, 26, 14],
        ]) {
          tree(b, none, x * s, z * s, h, x);
        }
        // a stone face that looks over the wall
        b.box('#b9a983', 10, 15, 4, 0, 6.5, s * 25, 0.12);
        b.box('#a3946f', 11, 1.6, 1.4, 0, 12, s * 22.6, 0.08);
        b.box('#a3946f', 1.8, 3.2, 1.2, 0, 9.6, s * 22.6, 0.08);
        b.box('#6f9a52', 10.6, 0.8, 4.6, 0, 14.3, s * 25, 0.08);
        for (const x of [-2.8, 2.8]) {
          b.box(INK, 2.4, 1.5, 0.3, x, 10.4, s * 22.9, 0);
          b.box('#ffb02e', 0.9, 0.9, 0.4, x, 10.3, s * 22.8, 0);
        }
      });
    },
  });
