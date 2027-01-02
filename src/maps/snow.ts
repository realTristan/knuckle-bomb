// A base in the snow: a hollow mountain, a frozen lake to slide over, a cable car across it, and something very old in the ice.
import { Group, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute } from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  building,
  crateStack,
  rise,
  can,
  pine,
  pad,
  land,
  tidy,
  stripe,
  newMap,
  fix,
  spot,
  hash,
  mats,
  thing,
  INK,
  YEL,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { ball as globe, disc as round, level, rbox, union, where } from '../world/shapes.ts';
import { herd } from './herd.ts';
import { cells } from './cover.ts';
import { dress } from './dress.ts';
import { arena } from '../world/duel.ts';

export const SCULPTS = ['cold', 'mapthingsb'];
const SKY = ['#1d6fd6', '#d3efff', '#fff1dc', 3.1],
  HEMI = ['#eaf6ff', '#8fb0dc', 1.5],
  LAND = ['#eaf3fc', '#ffffff', '#c3ddf2', '#8fc0e6'];
const SNOW = ['#f7fbff', '#e9f2fb', '#ffffff'],
  ROCK = ['#6f7f9e', '#7b8bab', '#647493'],
  ICE = ['#9fe4ff', '#b6ecff'],
  WOOD = ['#a8623a', '#b9713f'];
const snow = (x, y, z) => SNOW[(x * 5 + y * 3 + z * 7 + 900) % 3],
  ice = (i, j, k) => ICE[(i + j + k) & 1],
  wood = (i, j, k) => WOOD[(j + ((i + k) >> 2)) & 1],
  steel = (i, j, k) => ((i + k) & 1 ? '#8b97b8' : '#99a5c5');
const LX = 4,
  LZ = 15,
  HOLES = [
    [13, 18, 2],
    [-6, 12, 1.8],
  ],
  onLake = (x, z) => ((x - LX) / 19) ** 2 + ((z - LZ) / 12.5) ** 2 < 1;
const SLIDE = [8, 12, -20, 4]; // the ice run down the mountain: x from, to, z from, to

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

function snowfall(m) {
  const r = rng(4),
    p = [],
    dots = new PointsMaterial({ color: '#ffffff', size: 0.22, transparent: true, opacity: 0.9, depthWrite: false });
  // twice the same flakes, one above the other, so that the fall can start over unseen
  for (let i = 0; i < 420; i++) {
    const x = r() * 96 - 48,
      y = r() * 40,
      z = r() * 96 - 48;
    p.push(x, y, z, x, y + 40, z);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  const o = new Points(g, dots);
  o.frustumCulled = false;
  m.root.add(o);
  (m.own ||= []).push(dots);
  return o;
}

function mountain(P, m) {
  // the terraces curve round like the oval they are cut from
  const STEPS = [2, 0.98, 5, 0.87, 8, 0.74, 12, 0.6, 16, 0.46, 19, 0.3];
  const oval = (x, y, z) => {
    const a = Math.atan2(z + 30, x + 4),
      e = Math.hypot((x + 4) / 21, (z + 30) / 13.5) + Math.sin(a * 5) * 0.035 + Math.sin(a * 9 + 1) * 0.025;
    const j = STEPS.findIndex((v, i) => !(i % 2) && Math.floor(y) <= v);
    return (e - (j < 0 ? 0 : STEPS[j + 1])) * 14;
  };
  const s = new Plan('mountain', { shape: level((x, y, z) => oval(x - 0.5, y, z - 0.5)) }),
    X = -4,
    Z = -30,
    top = (x, z) => {
      const a = Math.atan2(z - Z, x - X),
        e = Math.hypot((x - X) / 21, (z - Z) / 13.5) + Math.sin(a * 5) * 0.035 + Math.sin(a * 9 + 1) * 0.025;
      if (e < 0.3) {
        return 19;
      }
      if (e < 0.46) {
        return 16;
      }
      if (e < 0.6) {
        return 12;
      }
      if (e < 0.74) {
        return 8;
      }
      if (e < 0.87) {
        return 5;
      }
      if (e < 0.98) {
        return 2;
      }
      return -1;
    };
  const solid = (x, y, z) => y <= top(x, z);
  for (let x = X - 22; x <= X + 22; x++) {
    for (let z = Z - 13; z <= Z + 14; z++) {
      for (let y = 0, h = top(x, z); y <= h; y++) {
        // only the outer skin: the inside is a hall
        let skin = y > h - 2;
        for (let a = -1; a < 2 && !skin; a++) {
          for (let c = -1; c < 2 && !skin; c++) {
            skin = !solid(x + a, y + 1, z + c);
          }
        }
        if (skin) {
          let colour;
          if (y > h - 1) {
            colour = snow(x, y, z);
          } else if (y == h - 1 && hash(3, x * 31 + z) < 0.5) {
            colour = snow(x, y, z);
          } else {
            colour = ROCK[(x * 7 + y * 3 + z * 5 + 900) % 3];
          }
          s.set(x, y, z, colour);
        }
      }
    }
  }
  const gate = (x, y, z, w, h, d) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          s.del(x + i, y + j, z + k);
        }
      }
    }
  };
  gate(-8, 0, -23, 9, 6, 9);
  gate(-27, 0, -32, 11, 5, 5);
  gate(8, 0, -33, 11, 5, 5);
  gate(-6, 17, -32, 4, 4, 4);
  gate(-15, 9, -25, 4, 3, 7);
  // steel doors, pushed open
  for (const x of [-9, 1]) {
    s.fill(x, 0, -18, 1, 7, 4, (i, j, k) => {
      if (j == 6) {
        return stripe(k);
      }
      if (j == 3) {
        return '#ff7a3d';
      }
      return steel(x, j, k);
    });
  }
  s.fill(-9, 6, -18, 11, 1, 2, (i) => stripe(i));
  // upstairs in the hall, with screens, and a shaft to the peak
  s.fill(-17, 6, -37, 27, 1, 9, (i, j, k) => {
    if (k > 4 && i > 9 && i < 17) {
      return null;
    }
    if (k == 8) {
      return YEL;
    }
    return steel(i, j, k);
  });
  rise(s, -1, 0, -28, 7, 4, 'e', 1, () => '#ff7a3d');
  rise(s, -14, 0, -28, 7, 4, 'w', 1, () => '#ff7a3d');
  s.fill(-10, 7, -37, 12, 3, 1, (i, j) => {
    if (j == 1 && i % 3) {
      if (i % 2) {
        return CYAN;
      }
      return '#7dffb0';
    }
    return '#2c3560';
  });
  s.fill(-8, 12, -34, 8, 1, 7, (i, j, k) => (i > 1 && i < 6 && k > 1 && k < 6 ? null : steel(i, j, k)));
  for (const [x, z] of [
    [-8, -34],
    [-1, -34],
    [-8, -28],
    [-1, -28],
  ]) {
    s.fill(x, 7, z, 1, 5, 1, '#ff7a3d');
  }
  // teeth of ice over the gate. Shoot them off
  for (let i = 0; i < 9; i += 2) {
    const n = 1;
    for (let j = 0; j < n; j++) {
      s.set(-8 + i, 5 - j, -17, ice(i, j, 0), { glass: 1 });
    }
    m.fangs.add(-8 + i, 5, -17, n);
  }
  // the run: smooth ice from the second ledge down to the lake
  rise(s, SLIDE[0], 0, SLIDE[2], 24, 4, 'n', 2, (i, q) => ICE[((i >> 1) + q) & 1]);
  for (let i = 0; i < 24; i += 1) {
    const y = Math.floor((23 - i) / 2);
    for (const x of [SLIDE[0] - 1, SLIDE[1]]) {
      s.set(x, y, SLIDE[2] + i, i % 6 < 3 ? PINK : '#ffffff');
      s.set(x, y + 1, SLIDE[2] + i, i % 6 < 3 ? PINK : '#ffffff');
    }
  }
  s.fill(7, 11, -25, 6, 1, 5, (i, j, k) => snow(i, j, k));
  s.fill(7, 0, -22, 1, 11, 1, '#8d5a3a');
  s.fill(12, 0, -22, 1, 11, 1, '#8d5a3a');
  tidy(s);
  P.push(s);
}

// a dish that looks for something. It turns on a mast that stays
function radar(P, m, b) {
  const s = roomy('radar', -40, -10, 13, 13, 10, '#4f7fd0', '#ffe27a', {
    floor: '#aab6d4',
    band: '#ffffff',
    open: [
      ['e', 5, 4],
      ['s', 4, 4],
      ['n', 4, 4],
      ['e', 5, 4, 1],
      ['n', 8, 4, 1],
    ],
  });
  s.fill(-38, 0, 0, 1, 3, 2, (i, j) => (j == 1 ? '#7dffb0' : '#2c3560'));
  s.fill(-31, 5, -4, 2, 1, 4, '#ff7a3d');
  P.push(s);
  fix(m, -35, 10, -5, 2, 6, 2);
  b.thing('common_mast', -34, 10, -4, Math.atan2(34, 4));
  const turn = new Group();
  turn.add(thing('common_dish'));
  turn.position.set(-34, 17.2, -4);
  m.root.add(turn);
  return turn;
}

// the shapes over one cabin: fat posts, a round lid, the sill under its windows and the pole it hangs on
function gondola(m, x, y, z, tint) {
  const cx = x + 0.5,
    cz = z + 0.5,
    bits = [{ n: 'hanger', at: [cx, y - 2, cz], hold: cells([x, y - 2, z, 1, 2, 1]) }] as any[];
  for (const a of [-2, 2]) {
    for (const b of [-2, 2]) {
      bits.push({
        n: 'cabpost',
        at: [x + a + 0.5, y - 8, z + b + 0.5],
        tint,
        hold: cells([x + a, y - 8, z + b, 1, 5, 1]),
      });
    }
  }
  for (const [a, b, yaw] of [
    [1, 1, 0],
    [1, -1, Math.PI / 2],
    [-1, -1, Math.PI],
    [-1, 1, -Math.PI / 2],
  ]) {
    bits.push({
      n: 'cabroof',
      at: [cx, y - 3, cz],
      yaw,
      tint,
      hold: cells([x + (a > 0 ? 0 : -2), y - 3, z + (b > 0 ? 0 : -2), 3, 1, 3]),
    });
  }
  for (const u of [-1, 0, 1]) {
    for (const [a, b] of [
      [u, -2],
      [u, 2],
      [-2, u],
      [2, u],
    ]) {
      bits.push({
        n: 'cabsill',
        at: [x + a + 0.5, y - 8, z + b + 0.5],
        yaw: Math.abs(a) == 2 ? Math.PI / 2 : 0,
        hold: [[x + a, y - 8, z + b]],
      });
      if (u) {
        bits.push({
          n: 'cabsill',
          at: [x + a + 0.5, y - 7, z + b + 0.5],
          yaw: Math.abs(a) == 2 ? Math.PI / 2 : 0,
          hold: [[x + a, y - 7, z + b]],
        });
      }
    }
  }
  herd(m, bits);
}

// a mammoth in a block of ice. It has been waiting to get out
function frozen(P, m) {
  const X = 27,
    Z = -11,
    // round where there is fur, the ice round it stays a block of ice
    hide = union(
      rbox(X + 3, 3.4, Z + 2, X + 11, 8, Z + 7, 1.1),
      rbox(X + 4, 7, Z + 3, X + 9, 9, Z + 6, 1),
      rbox(X, 5, Z + 2, X + 3, 10, Z + 7, 1.1),
      rbox(X, 8, Z + 3, X + 2, 11, Z + 6, 0.9),
      ...[4, 9].flatMap((x) => [2, 5].map((z) => round(X + x, Z + z, 1.05))),
    ),
    s = new Plan('frozen', {
      shape: where((x, y, z) => y >= 1 && x >= X && x <= X + 11.5 && z >= Z + 1 && z <= Z + 7.5, hide),
      smooth: (x, y, z) =>
        (y >= 4 && x >= X && x <= X + 10) || [4, 9].some((q) => Math.abs(x - X - q + 0.5) < 1 && z > Z && z < Z + 7),
    }),
    fur = (i, j, k) => ((i + j + k) % 3 ? '#8a5638' : '#764630');
  // the ice has melted down to here. It is still solid inside, so no way leads in that nobody fits through
  for (let i = 0; i < 13; i++) {
    for (let k = 0; k < 9; k++) {
      if (i == 0 || i == 12 || k == 0 || k == 8) {
        for (let j = 0, h = 3 + Math.floor(hash(2, (i >> 1) * 7 + (k >> 1) * 31) * 3); j < h; j++) {
          s.set(X + i, j, Z + k, ice(i, j, k), { glass: 1 });
        }
      }
    }
  }
  for (const x of [4, 9]) {
    for (const z of [2, 5]) {
      s.fill(X + x - 1, 0, Z + z, 2, 4, 2, fur);
    }
  }
  s.fill(X + 3, 4, Z + 2, 8, 4, 5, fur);
  s.fill(X + 4, 8, Z + 3, 5, 1, 3, fur);
  s.fill(X, 5, Z + 2, 3, 5, 5, fur);
  s.fill(X, 10, Z + 3, 2, 1, 3, '#764630');
  for (const z of [2, 6]) {
    s.set(X - 1, 8, Z + z - (z > 4 ? 1 : -1), '#ffffff');
    s.fill(X - 3, 5, Z + z, 3, 1, 1, '#fff6e6');
    s.set(X - 3, 6, Z + z, '#fff6e6');
    s.fill(X + 1, 6, Z + (z > 4 ? 7 : 1), 2, 3, 1, '#764630');
  }
  s.fill(X - 1, 3, Z + 4, 1, 4, 1, '#764630');
  s.fill(X - 2, 2, Z + 4, 2, 1, 1, '#764630');
  for (let i = 1; i < 12; i++) {
    for (let k = 1; k < 8; k++) {
      for (let j = 0; j < 4; j++) {
        if (!s.cells.has(X + i + ',' + j + ',' + (Z + k))) {
          s.set(X + i, j, Z + k, ice(i, j, k), { glass: 1 });
        }
      }
    }
  }
  tidy(s);
  P.push(s);
  mammoth(m, X, Z);
}
// what makes a mammoth of it: trunk, tusks, eyes, ears and shaggy hair
function mammoth(m, X, Z) {
  const bits = [
    { n: 'trunk', at: [X - 0.5, 3, Z + 4.5], hold: cells([X - 1, 3, Z + 4, 1, 4, 1], [X - 2, 2, Z + 4, 2, 1, 1]) },
    {
      n: 'mamface',
      at: [X - 0.5, 8.5, Z + 4.5],
      hold: [
        [X - 1, 8, Z + 3],
        [X - 1, 8, Z + 5],
      ],
    },
  ] as any[];
  for (const k of [2, 6]) {
    bits.push({
      n: 'tusk',
      at: [X, 5, Z + k + 0.5],
      hold: cells([X - 3, 5, Z + k, 3, 1, 1], [X - 3, 6, Z + k, 1, 1, 1]),
    });
    const z = k > 4 ? 7 : 1;
    bits.push({ n: 'mamear', at: [X + 2, 7.5, Z + z + 0.5], hold: cells([X + 1, 6, Z + z, 2, 3, 1]) });
  }
  for (const [x, y, z] of [
    [1, 10.9, 4.5],
    [5, 8.9, 4.5],
    [7.5, 8.9, 4],
    [10.4, 7.6, 4.5],
  ]) {
    bits.push({
      n: 'tuft',
      at: [X + x, y, Z + z],
      hold: [[Math.floor(X + x), Math.floor(y - 0.9), Math.floor(Z + z)]],
    });
  }
  for (let x = 3; x < 11; x++) {
    for (const [z, yaw, k] of [
      [2, Math.PI, 2],
      [7, 0, 6],
    ]) {
      bits.push({ n: 'fringe', at: [X + x + 0.5, 5.2, Z + z], yaw, hold: [[X + x, 5, Z + k]] });
    }
  }
  herd(m, bits);
}

// his coal eyes and grin, carrot, buttons and the twigs he has for arms
function snowmanbits(m, X, Z) {
  const bits = [
    {
      n: 'snowface',
      at: [X + 0.5, 16, Z + 0.5],
      yaw: Math.PI,
      hold: cells([X - 1, 16, Z - 3, 3, 1, 1]),
    },
    { n: 'carrot', at: [X + 0.5, 15, Z - 2], yaw: Math.PI, hold: cells([X, 15, Z - 5, 1, 1, 3]) },
    { n: 'twigarm', at: [X - 2, 11, Z + 0.5], yaw: Math.PI, hold: cells([X - 8, 11, Z, 6, 1, 1]) },
    { n: 'twigarm', at: [X + 3, 11, Z + 0.5], hold: cells([X + 3, 11, Z, 6, 1, 1]) },
    { n: 'twigup', at: [X + 8.5, 11, Z + 0.5], hold: cells([X + 8, 11, Z, 1, 4, 1]) },
  ] as any[];
  for (const y of [9, 11]) {
    bits.push({ n: 'coalbutton', at: [X + 0.5, y + 0.5, Z - 3.5], yaw: Math.PI, hold: [[X, y, Z - 4]] });
  }
  herd(m, bits);
}

export function match() {
  const m = newMap('snow', 44, 44, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [47, 47], without: ['ice', 'lava'] });
  m.fangs = icicles(m);
  m.hazard = (x, y, z, t) => {
    if (y < 0.6 && HOLES.some((h) => Math.hypot(x - h[0], z - h[1]) < h[2])) {
      return 'shark';
    }
    if (t !== undefined && m.fangs.hits(x, y, z, t)) {
      return 'icicle';
    }
    return '';
  };
  m.slick = (x, y, z) =>
    (y < 0.3 && onLake(x, z)) ||
    (x > SLIDE[0] - 0.3 && x < SLIDE[1] + 0.3 && z > SLIDE[2] - 1 && z < SLIDE[3] && y < 13);
  mountain(P, m);
  const dish = radar(P, m, b);
  frozen(P, m);

  // ---------- the lodge, south east. The cable car ends on its roof
  const lodge = roomy('lodge', 24, 22, 14, 13, 10, '#a8623a', '#ffd45a', {
    floor: '#c98a52',
    band: '#ffffff',
    open: [
      ['w', 4, 4],
      ['n', 5, 4],
      ['e', 4, 4],
      ['w', 4, 4, 1],
      ['n', 8, 4, 1],
      ['s', 4, 4, 1],
    ],
  });
  lodge.fill(33, 0, 33, 3, 3, 1, (i, j) => {
    if (i == 1 && j < 2) {
      if (j) {
        return YEL;
      }
      return '#ff7a2f';
    }
    return '#647493';
  });
  lodge.fill(30, 5, 30, 4, 1, 2, '#3f6fd6');
  // snow on the roof, deep enough to hide in
  lodge.fill(24, 11, 22, 14, 1, 1, snow);
  lodge.fill(24, 11, 34, 14, 2, 1, snow);
  lodge.fill(37, 11, 23, 1, 2, 11, snow);
  lodge.fill(33, 10, 31, 4, 3, 3, snow);
  lodge.fill(34, 10, 24, 2, 6, 2, (i, j) => (j % 2 ? '#647493' : '#7b8bab'));
  P.push(lodge);

  // ---------- the cable car. Three cabins stand still over the lake, empty seats run past them
  const A = [-3.5, 27, -29.5],
    B = [28.5, 19, 27.5],
    at = (t) => A.map((v, i) => v + (B[i] - v) * t),
    cab = new Plan('cabins', {
      smooth: (x, y, z) =>
        m.cabins.some((c) => y >= c[1] - 9 && y < c[1] - 2 + 3 && Math.abs(x - c[0]) < 3 && Math.abs(z - c[2]) < 3),
    });
  m.cabins = [];
  for (const [p, y, k, yaw] of [
    [A, 20, 'cold_pylon', 0.6],
    [B, 11, 'cold_pylon_tall', -2.35],
  ] as [number[], number, string, number][]) {
    fix(m, Math.floor(p[0]), y, Math.floor(p[2]), 1, p[1] - y + 1, 1);
    b.thing(k, p[0], y, p[2], yaw);
    m.posts.push({ x: p[0], z: p[2], r: 0.4, h: 0 });
  }
  // the first one stands over the shaft in the peak: two girders carry its feet
  for (const z of [-0.66, 0.66]) {
    b.beam('#46508c', 0.18, [-6.2, 19.9, A[2] + z], [-1.8, 19.9, A[2] + z]);
  }
  const side = V(B[2] - A[2], 0, A[0] - B[0])
      .normalize()
      .multiplyScalar(1.7),
    two = [1, -1].map((q) => [
      [A[0] + side.x * q, A[1] + 0.9, A[2] + side.z * q],
      [B[0] + side.x * q, B[1] + 0.9, B[2] + side.z * q],
    ]);
  for (const [p, q] of two) {
    b.beam(INK, 0.09, p, q, 0, 6);
  }
  for (const [i, t] of [
    [0, 0.28],
    [1, 0.5],
    [2, 0.73],
  ]) {
    const p = at(t),
      x = Math.floor(p[0]),
      y = Math.floor(p[1]),
      z = Math.floor(p[2]),
      c = [PINK, YEL, '#35c46a'][i];
    fix(m, x, y, z, 1, 1, 1);
    m.cabins.push([x, y, z]);
    gondola(m, x, y, z, c);
    b.thing('cold_grip', p[0], p[1] + 0.9, p[2], -Math.atan2(side.z, side.x));
    b.thing('cold_hub', x + 0.5, y, z + 0.5);
    cab.fill(x, y - 2, z, 1, 2, 1, INK);
    cab.fill(x - 2, y - 3, z - 2, 5, 1, 5, c);
    cab.fill(x - 2, y - 8, z - 2, 5, 5, 5, (i, j, k) => {
      const e = Number(i == 0 || i == 4) + Number(k == 0 || k == 4);
      if (j == 0) {
        return steel(i, j, k);
      }
      if (e > 1) {
        return c;
      }
      if (e && j == 1 && i != 2 && k != 2) {
        return '#ffffff';
      }
      return null;
    });
    for (const [u, v] of [
      [-2, 0],
      [2, -1],
      [0, 2],
      [-1, -2],
    ]) {
      const n = 1 + Math.floor(hash(6, i * 9 + u + v + 4) * 3);
      for (let j = 0; j < n; j++) {
        cab.set(x + u, y - 9 - j, z + v, ice(u + 2, j, v + 2), { glass: 1 });
      }
      herd(m, [
        {
          n: 'icicle',
          at: [x + u + 0.5, y - 8 - n, z + v + 0.5],
          s: [1, n, 1],
          hold: cells([x + u, y - 8 - n, z + v, 1, n, 1]),
        },
      ]);
      m.fangs.add(x + u, y - 9, z + v, n);
    }
  }
  P.push(cab);
  const seats = [];
  for (let i = 0; i < 6; i++) {
    const o = thing('cold_seat', i % 2 ? PINK : YEL);
    m.root.add(o);
    seats.push(o);
  }
  // one of them never got off
  seats[2].add(thing('cold_rider'));

  // ---------- a bridge with icicles, from the radar roof to the ledge of the mountain
  // the bridge runs at a slant: straight sides
  const slanted = (x, _, z) => (Math.abs(z - (-9 - 0.8 * (x - 0.5 + 28) + 1)) - 2) / 1.28;
  const br = new Plan('bridge', { shape: level(where((_, y) => y > 10 && y < 11, slanted)) });
  for (let x = -28; x < -12; x++) {
    for (let k = 0; k < 3; k++) {
      const z = -9 - Math.max(0, Math.round((x + 28) * 0.8)) + k;
      br.set(x, 10, z, wood(x + 30, 0, 0));
      br.set(x, 10, z - 1, wood(x + 30, 0, 0));
      if (k == 1 && x % 3 == 0) {
        const n = 1 + Math.floor(hash(4, x + 50) * 4);
        for (let j = 0; j < n; j++) {
          br.set(x, 9 - j, z, ice(x + 40, j, 0), { glass: 1 });
        }
        m.fangs.add(x, 9, z, n);
      }
    }
  }
  for (const [x, z] of [
    [-26, -10],
    [-20, -15],
  ]) {
    br.fill(x, 0, z, 1, 10, 1, '#8d5a3a');
  }
  P.push(br);

  // ---------- south west: a very big snowman with sunglasses, and snow forts round him
  // three round balls. The arms and the hat keep their edges
  const balls = [
    [3, 5],
    [10, 3.6],
    [15.5, 2.7],
  ].map(([y, r]) => globe(-29 + 0.5, y + 0.5, 27 + 0.5, r + 0.3));
  const man = new Plan('snowman', {
      shape: where(
        (x, y) => !(y > 10.5 && y < 12.5 && Math.abs(x + 28.5) > 3),
        // the balls, his scarf, and the hat on top of them
        union(
          ...balls.map((q) => (x, y, z) => (y < 17.9 ? q(x, y, z) : 99)),
          (x, y, z) => (y > 12.9 && y < 14.1 ? round(-28.5, 27.5, 3.7)(x, y, z) : 99),
          (x, y, z) => (y >= 17.9 && y < 19.1 ? round(-28.5, 27.5, 3.6)(x, y, z) : 99),
          (x, y, z) => (y >= 19.1 ? round(-28.5, 27.5, 2.6)(x, y, z) : 99),
        ),
      ),
      smooth: 1,
    }),
    MX = -29,
    MZ = 27;
  for (const [y0, r] of [
    [3, 5],
    [10, 3.6],
    [15.5, 2.7],
  ]) {
    for (let x = -5; x <= 5; x++) {
      for (let y = -5; y <= 5; y++) {
        for (let z = -5; z <= 5; z++) {
          const d = Math.hypot(x, y * 1.05, z),
            Y = Math.round(y0 + y);
          if (d < r + 0.2 && d > r - 1.6 && Y >= 0) {
            man.set(MX + x, Y, MZ + z, snow(x, Y, z + 9));
          }
        }
      }
    }
  }
  for (let i = -2; i < 3; i++) {
    man.set(MX + i, 16, MZ - 3, snow(MX + i, 16, MZ));
    if (i) {
      man.set(MX + i, 15, MZ - 3, snow(MX + i, 15, MZ));
    }
  }
  man.set(MX, 15, MZ - 3, '#ff8a1e');
  man.set(MX, 15, MZ - 4, '#ff8a1e');
  man.set(MX, 15, MZ - 5, '#ff8a1e');
  for (const y of [9, 11]) {
    man.set(MX, y, MZ - 4, INK);
  }
  man.fill(MX - 3, 18, MZ - 3, 7, 1, 7, (i, j, k) => (Math.hypot(i - 3, k - 3) < 3.7 ? '#3a2f6c' : null));
  man.fill(MX - 2, 19, MZ - 2, 5, 3, 5, (i, j) => (j ? '#3a2f6c' : PINK));
  man.fill(MX - 3, 13, MZ - 3, 7, 1, 7, (i, j, k) => (Math.hypot(i - 3, k - 3) < 3.7 ? '#d9304f' : null));
  for (const s of [-1, 1]) {
    man.fill(s < 0 ? MX - 8 : MX + 3, 11, MZ, 6, 1, 1, '#8d5a3a');
  }
  man.fill(MX + 8, 11, MZ, 1, 4, 1, '#8d5a3a');
  // he is hollow: in through the back, up through the hat
  for (let y = 0; y < 5; y++) {
    for (let x = -2; x < 2; x++) {
      for (let z = 1; z < 6; z++) {
        man.del(MX + x, y, MZ + z);
      }
    }
  }
  for (let y = 5; y < 18; y++) {
    for (let x = -1; x < 2; x++) {
      for (let z = -1; z < 2; z++) {
        man.del(MX + x, y, MZ + z);
      }
    }
  }
  tidy(man);
  P.push(man);
  snowmanbits(m, MX, MZ);
  // the igloo is a dome, the walls round about are walls
  const igloo = where((x, _, z) => Math.abs(x - 1.5) < 9 && Math.abs(z - 37.5) < 9, globe(1.5, 0.5, 37.5, 7.15, 0.91));
  const fort = new Plan('forts', { shape: igloo });
  const wall = (x, z, n, turn, h = 3) => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < h; j++) {
        if (j < h - 1 || i % 3 != 1) {
          fort.set(x + (turn ? 0 : i), j, z + (turn ? i : 0), snow(i, j, turn ? 1 : 2));
        }
      }
    }
  };
  // a few walls, each one out from the edge, none in the way
  wall(-44, 17, 6, 0);
  wall(-44, 33, 6, 0);
  wall(38, 14, 6, 0);
  wall(-16, 38, 6, 1);
  wall(16, 38, 6, 1);
  wall(38, -18, 6, 0);
  // the igloo, with a wide door on every side
  for (let x = -7; x <= 7; x++) {
    for (let z = -7; z <= 7; z++) {
      for (let y = 0; y < 8; y++) {
        const q = (X, Y, Z) => X * X + Z * Z + Y * Y * 1.05 <= 46;
        if (
          q(x, y, z) &&
          !q(Math.abs(x) + 1, y + 1, Math.abs(z) + 1) &&
          !((Math.abs(x) < 3 || Math.abs(z) < 3) && y < 5)
        ) {
          fort.set(1 + x, y, 37 + z, y % 2 ? snow(x + 9, y, z + 9) : ICE[(x + z) & 1]);
        }
      }
    }
  }
  tidy(fort);
  for (const [x, z] of [
    [-44, 5],
    [27, -44],
    [41, -40],
  ]) {
    crateStack(fort, x, z);
  }
  can(fort, 30, 0, -44, '#ff7a3d', '#ff9457', 1);
  can(fort, 30, 3, -44, '#3f6fd6', '#5582e0', 1);
  P.push(fort);
  m.plans = P;

  // ---------- pines, lights, the ground
  // nobody starts inside a tree: the pines keep away from these
  const starts = [
    [-10, 0, 42],
    [40, 0, 40],
    [-40, 0, 40.5],
    [41, 0, 6],
    [-41, 0, 11],
    [41, 0, -24],
    [-41, 0, -40],
    [22, 0, -33],
    [-36, 0, -14],
    [13, 0, 36],
    [21, 0, 3],
    [-14, 0, 9],
    [-3.5, 0, -24],
    [-16, 0, 28],
  ];
  const r = rng(12),
    full = new Set();
  for (const p of P) {
    for (const q of p.cells.values()) {
      if (q.y < 4) {
        full.add(q.x + ',' + q.z);
      }
    }
  }
  for (let i = 0, n = 0; i < 600 && n < 17; i++) {
    const x = r() * 82 - 41,
      z = r() * 82 - 41;
    let ok = !onLake(x, z) && Math.max(Math.abs(x), Math.abs(z)) > 35 && !(z < -15 && Math.abs(x + 4) < 24);
    for (let u = -2; u < 3 && ok; u++) {
      for (let v = -2; v < 3; v++) {
        if (full.has(Math.floor(x + u) + ',' + Math.floor(z + v))) {
          ok = false;
          break;
        }
      }
    }
    if (
      !ok ||
      m.posts.some((p) => Math.hypot(p.x - x, p.z - z) < 5) ||
      starts.some((p) => Math.hypot(p[0] - x, p[2] - z) < 6)
    ) {
      continue;
    }
    pine(b, m, x, z, 5.5 + r() * 4, n % 3 ? '#1f7a5c' : '#2a9070');
    n++;
  }
  land(g, 47, 47, LAND);
  const disc = (c, x, z, rx, rz, y) => {
    const k = 40,
      p = g.p.length / 3;
    for (let i = 0; i <= k; i++) {
      const a = (i / k) * 6.283,
        w = i == k ? 0 : 1,
        q = [x + Math.cos(a) * rx * w, y, z + Math.sin(a) * rz * w];
      g.p.push(...q);
      g.n.push(0, 1, 0);
      g.c.push(...c);
    }
    for (let i = 0; i < k; i++) {
      g.i.push(p + k, p + ((i + 1) % k), p + i);
    }
  };
  const rgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2);
  };
  disc(rgb('#ffffff'), LX, LZ, 20, 13.5, 0.03);
  disc(rgb('#7fcdf0'), LX, LZ, 19, 12.5, 0.045);
  disc(rgb('#9ee0fa'), LX + 1, LZ + 0.5, 15, 9.5, 0.055);
  for (let i = 0; i < 22; i++) {
    const a = r() * 6.283,
      q = Math.sqrt(r()) * 0.85,
      x = LX + Math.cos(a) * 18 * q,
      z = LZ + Math.sin(a) * 11.5 * q;
    g.box('#e4f8ff', 0.09 + r() * 0.1, 0.02, 1.5 + r() * 4, x, 0.07, z, 0, r() * 3);
  }
  for (const [x, z, q] of HOLES) {
    disc(rgb('#ffffff'), x, z, q + 0.5, q + 0.5, 0.075);
    disc(rgb('#124a86'), x, z, q, q, 0.09);
  }
  for (const [x, z, a] of [
    [-4, -10, 0],
    [-28, 10, 1.2],
    [20, -22, 0.9],
    [-14, 24, 0.7],
  ]) {
    for (let i = 0; i < 2; i++) {
      g.box('#cfe0f0', 0.8, 0.03, 15, x + (i - 0.5) * 2.6 * Math.cos(a), 0.03, z - (i - 0.5) * 2.6 * Math.sin(a), 0, a);
    }
  }
  // floes far out, a penguin on some
  [
    [-56, 20, 4],
    [-60, -12, 5],
    [57, 8, 5],
    [61, -28, 4],
    [20, 60, 5],
    [-25, 59, 4],
    [8, -60, 5],
  ].forEach(([x, z, q], i) => {
    b.thing('cold_floe', x, -0.4, z, i * 2.1, q / 4.4);
    if (i % 2 == 0) {
      b.thing('cold_penguin', x, -0.4, z, Math.atan2(-x, -z) + (i - 3) * 0.2, 1.5);
    }
  });
  for (const [x, z] of [
    [-10, -15.5],
    [3, -15.5],
    [25, 18],
    [-27.5, 2.5],
  ]) {
    b.thing('common_lamp', x, 0, z, Math.atan2(-x, -z), 0.78);
    m.posts.push({ x, z, r: 0.15, h: 3.5 });
  }
  // the way round the lake, trodden flat
  for (const [x, z, w, d] of [
    [0.5, -10, 47, 6],
    [0.5, 28, 47, 6],
    [-20, 9, 6, 32],
    [21, 9, 6, 32],
  ]) {
    g.box('#c9dbef', w, 0.02, d, x, w > d ? 0.062 : 0.058, z, 0);
  }
  for (const [x, y, z, up] of [
    [-16, 0, -3, 27],
    [16, 0, -4, 28],
    [-34, 0, 39, 27],
    [40, 0, 20, 27],
    [-36, 0, -20, 27],
    [4, 0, -3, 25],
  ]) {
    pad(b, m, x, y, z, up);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  const flakes = snowfall(m);
  m.tick = (t) => {
    dish.rotation.y = t * 0.5;
    m.fangs.tick();
    flakes.position.y = -((t * 2.4) % 40);
    flakes.position.x = Math.sin(t * 0.3) * 1.5;
    seats.forEach((o, i) => {
      const s = (t * 0.018 + i / seats.length) % 1,
        k = s < 0.5 ? s * 2 : 2 - s * 2,
        [p, q] = two[s < 0.5 ? 0 : 1];
      o.position.set(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k);
      o.rotation.set(Math.sin(t * 1.4 + i) * 0.1, Math.atan2(side.x, side.z) + Math.PI / 2, 0);
    });
  };
  m.labels.push(
    { t: 'BASE ZERO', c: CYAN, x: -3.5, y: 8, z: -15.9, w: 7 },
    { t: 'HOT COCOA', c: YEL, x: 31, y: 4.6, z: 21.94, w: 6, ry: Math.PI },
    { t: 'DO NOT THAW', c: '#ff7a3d', x: 33.5, y: 2, z: -1.9, w: 7 },
  );
  m.spawns = starts.map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [-3.5, 20, -33],
    [-37.5, 10, 0],
    [30.5, 10, 31],
    [-29, 22, 27],
    [33, 9, -6.5],
    [4, 0, 15],
    [-22, 0, 7],
    [10, 12, -23],
    [24, 0, 0],
    [1.5, 7, 37.5],
    [36, 0, -30],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-20, 0, -6, 0),
    buggy2: spot(22, 0, 38, 2),
    tank: spot(-34, 0, 13, 1),
    chopper: spot(24, 0, -29, 2),
    banana: V(-4, 7, -34),
    power: [
      [-3.5, 0, -33],
      [-11, 7, -32],
      [-4, 13, -33],
      [-30.5, 10, -5],
      [-35, 5, 1],
      [33.5, 0, 1],
      [35, 5, 27],
      [27.5, 10, 32],
      [1, 0, 37],
      [-28.5, 0, 27.5],
      [10, 0, 18],
      [16, 0, 9],
      [5.5, 17, -13.5],
      [19.5, 14, 12.5],
    ].map((p) => V(...p)),
  };
  // things that react, see src/world/props.ts
  m.props = [
    { k: 'barrel', x: -15.2, z: -21 },
    { k: 'barrel', x: -24, z: -27 },
    { k: 'barrel', x: 13, z: -28 },
    { k: 'barrel', x: 23, z: 26 },
    { k: 'barrel', x: -26.2, z: 2 },
    { k: 'barrel', x: 40.6, z: -7 },
    { k: 'barrel', x: 17.8, z: 43 },
    { k: 'cone', x: -12, z: -16.4 },
    { k: 'cone', x: 4.6, z: -16.4 },
    { k: 'cone', x: 40.8, z: -37.4 },
    { k: 'cone', x: -38, z: 18.6 },
    { k: 'gas', x: -0.8, z: -28.6 },
    { k: 'gas', x: -7.2, z: -40.2 },
    { k: 'gas', x: 25.8, z: 30 },
    { k: 'gas', x: -34.2, z: -6 },
    { k: 'vend', x: 12.8, z: -38.8 },
    { k: 'vend', x: 28.8, z: 27.8 },
    { k: 'vend', x: -31.2, z: 1 },
  ];
  dress(m, ['lamp', 'boom', 'panel', 'wanted', 'hazard'], {
    max: 26,
    gap: 7,
    skip: ['mountain', 'frozen', 'snowman', 'forts', 'cabins'],
  });
  return m;
}

// ---------- icicles come down: one after the other by the clock of the match, with a shake first, and those that lose their hold
const EACH = 1.5,
  SHAKE = 1,
  PULL = 15;
function icicles(m) {
  const rows = [],
    cells = new Map(),
    loose = [],
    spikes = [],
    now = [];
  for (let i = 0; i < 8; i++) {
    const o = thing('cold_icicle');
    o.visible = false;
    m.root.add(o);
    spikes.push(o);
  }
  // its tip u seconds after it let go, null once it is on the ground
  const tip = (q, u) => {
    const y = q.y - PULL * u * u;
    return y < G.world.ground(q.x, q.z, q.y - 0.2) ? null : y;
  };
  // everything in the air at time t, as [x, y of the tip, z, seconds since it let go]
  const list = (t) => {
    now.length = 0;
    const put = (q, u) => {
      const y = u < 0 ? q.y : tip(q, u);
      if (y !== null) {
        now.push([q.x, y, q.z, u]);
      }
      return y;
    };
    if (rows.length && G.mode != 'menu') {
      for (let k = Math.floor(t / EACH), i = k; i > k - 3 && i >= 0; i--) {
        const q = rows[Math.floor(hash(i, 77) * rows.length)],
          u = t - i * EACH - SHAKE;
        if (G.world.solid(q.x, q.y + 1.2, q.z)) {
          put(q, u);
        }
      }
    }
    for (let i = loose.length; i--;) {
      const u = t - loose[i].t;
      if (u < 0 || u > 3 || put(loose[i], u) === null) {
        loose.splice(i, 1);
      }
    }
    return now;
  };
  // m.fell: a block that lost its hold, see drop() in src/world.ts. A whole column is one icicle
  m.fell = (x, y, z) => {
    if (
      cells.get(x + ',' + z)?.(y) &&
      loose.length < 12 &&
      !loose.some((q) => q.x == x + 0.5 && q.z == z + 0.5 && G.time - q.t < 0.3)
    ) {
      loose.push({ x: x + 0.5, y: y - 0.2, z: z + 0.5, t: G.time });
    }
  };
  let was = new Set<string>();
  return {
    add(x, y, z, n) {
      cells.set(x + ',' + z, (v) => v <= y && v > y - n);
      rows.push({ x: x + 0.5, y: y - n, z: z + 0.5 });
    },
    hits: (x, y, z, t) =>
      list(t).some((q) => q[3] > 0 && q[1] < y + 3 && q[1] > y - 0.6 && Math.hypot(q[0] - x, q[2] - z) < 0.95),
    tick() {
      const all = list(G.time),
        on = new Set<string>();
      spikes.forEach((o, i) => {
        const q = all[i];
        o.visible = !!q;
        if (!q) {
          return;
        }
        const k = Math.min(1, (q[3] + SHAKE) * 2.5),
          id = q[0] + ',' + q[2];
        on.add(id);
        o.userData.at = [q[0], q[1], q[2]];
        o.scale.set(k, k, k);
        o.position.set(q[0] + (q[3] < 0 ? Math.sin(G.time * 55) * 0.07 : 0), q[1] + 0.75 * k, q[2]);
        if (!was.has(id) && q[3] < 0) {
          G.audio?.play?.('crack', { p: V(...o.userData.at), vol: 0.6, pitch: 1.5 });
        }
      });
      for (const id of was) {
        if (!on.has(id)) {
          const [x, z] = id.split(',').map(Number),
            y = G.world.ground(x, z, 9);
          shatter(x, y, z);
        }
      }
      was = on;
    },
  };
}
function shatter(x, y, z) {
  if (G.cam.position.distanceTo(V(x, y, z)) > 45) {
    return;
  }
  G.audio?.play?.('ice', { p: V(x, y, z), vol: 0.7 });
  for (let i = 0; i < 7; i++) {
    G.fx?.cube?.({
      p: V(x, y + 0.3, z),
      v: V(Math.cos(i * 0.9) * 3, 3 + (i % 3), Math.sin(i * 0.9) * 3),
      s: 0.17,
      c: i % 2 ? '#e4f8ff' : '#7fcdf0',
      life: 0.6,
      g: 18,
      b: 0,
      fl: -2,
    });
  }
}

export const duel = () =>
  arena({
    kind: 'snow1v1',
    sky: SKY,
    hemi: HEMI,
    land: [24, 29],
    skin: {
      wall: ['#4f7fd0', '#d9604f'],
      shield: ['#3f6fd6', '#ff7a3d'],
      pane: ['#9fe4ff', '#b6ecff'],
      tower: ['#f7fbff', '#e1ebf8'],
      low: ['#ffffff', '#dfeaf6'],
      glass: ['#9fe4ff', '#d6f6ff'],
    },
    mid: ['#6f7f9e', '#f7fbff', '#e9f2fb'],
    tiles: ['#dfeaf6', '#f3f8fd', '#cfe0f2', '#8ed6f5', '#aee6fb'],
    slick: (x, y, z) => y < 0.3 && Math.hypot(x, z) < 7.4,
    ground: (m, g) => land(g, 24, 29, LAND),
    cover(both, hole, capped, S) {
      both(-3, 0, 9, 5, 3, 1, capped(S.low, 2));
      hole(-1, 1, 9, 1, 2, 1);
      both(6, 0, 10, 2, 6, 2, capped(S.pane, 5));
      both(-14, 0, 8, 5, 4, 1, capped(S.tower, 3));
      hole(-12, 1, 8, 2, 2, 1);
      both(-14, 0, 12, 1, 3, 4, capped(S.low, 2));
      both(11, 0, 2, 1, 5, 7, capped(S.tower, 4));
      both(11, 1, 4, 1, 2, 3, S.glass, { glass: 1 });
      both(12, 0, 12, 3, 2, 2, capped(S.low, 1));
      both(-10, 0, 16, 3, 2, 1, capped(S.low, 1));
      both(-15, 0, 0, 4, 2, 1, capped(S.low, 1));
      both(-12, 0, 3, 1, 4, 3, capped(S.pane, 3));
    },
    out(m, b, twice) {
      const none = { posts: [] };
      twice((s) => {
        for (const [x, z, h] of [
          [19, 8, 15],
          [20, -14, 12],
          [-20, 15, 13],
          [9, 25, 13],
          [-12, 26, 11],
        ]) {
          pine(b, none, x * s, z * s, h);
        }
        b.cyl('#7b8bab', 3, 13, 20, s * 36, 6, s * 12, 0.15, 9);
        b.cyl('#ffffff', 0.3, 5.2, 8, s * 36, 17.5, s * 12, 0.1, 9);
        b.cyl('#6f7f9e', 3, 10, 14, s * 33, 3, s * -8, 0.15, 8);
        b.cyl('#ffffff', 0.3, 4.6, 6, s * 33, 12, s * -8, 0.1, 8);
      });
    },
  });
