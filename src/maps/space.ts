// A station in orbit: a hub, a ring round it, modules on the ring and rocks between them. Half the gravity, and a long way down.
import { MeshBasicMaterial, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  can,
  pad,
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
import { both, disc, shell, slant, union, where } from '../world/shapes.ts';
import { arena } from '../world/duel.ts';
import { covering } from './cover.ts';
import * as covers from './mapcovers.ts';

export const SCULPTS = ['cold', 'mapthings'];
const SKY = ['#0b0a2c', '#3d2a86', '#ffe9d2', 3.2],
  HEMI = ['#cfd6ff', '#5a46a8', 1.5],
  AIR = 0.5;
const WHITE = ['#e9edf8', '#d9dff0'],
  DARK = ['#4b5380', '#545d8c'],
  ORANGE = '#ff8a1e',
  Y = 4;
const tile = (x, z) => WHITE[(x + z) & 1],
  dark = (x, z) => DARK[(x + z) & 1];

// stars, a ringed planet and its moon. Far away, so they never move
function sky(m) {
  const r = rng(9),
    p = [],
    fire = new MeshBasicMaterial({ vertexColors: true, fog: false }),
    dots = new PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, fog: false });
  for (let i = 0; i < 700; i++) {
    const a = r() * 6.283,
      h = r() * 2 - 1,
      q = Math.sqrt(1 - h * h);
    p.push(Math.cos(a) * q * 360, h * 360, Math.sin(a) * q * 360);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  const s = new Points(g, dots);
  s.frustumCulled = false;
  const b = new Batch();
  b.ball('#ff8f5a', 62, -150, -46, -230, 0, 1, 40);
  // bands of cloud and a shadow side, as rings a little wider than the ball
  for (const [h, c, w] of [
    [30, '#ffb27a', 7],
    [12, '#ffd09a', 9],
    [-8, '#ff7a55', 8],
    [-26, '#e0604f', 10],
  ] as [number, string, number][]) {
    b.cyl(
      c,
      Math.sqrt(62.6 ** 2 - (h + w / 2) ** 2),
      Math.sqrt(62.6 ** 2 - (h - w / 2) ** 2),
      w,
      -150,
      -46 + h,
      -230,
      0,
      40,
    );
  }
  for (const [o, i, c] of [
    [104, 96, '#ffe2b0'],
    [94, 84, '#c99ae8'],
    [82, 76, '#8fd6ff'],
  ] as [number, number, string][]) {
    for (let k = 0; k < 56; k++) {
      const a = (k / 56) * 6.283,
        d = (o + i) / 2;
      const x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      b.box(c, d * 0.118, 0.7, o - i, -150 + x, -46 + x * 0.42, -230 + z, 0, [0, -a + Math.PI / 2, 0.4 * Math.cos(a)]);
    }
  }
  b.ball('#dfe6f7', 17, 190, 74, -150, 0, 1, 24);
  for (const [x, y, q] of [
    [-9, 6, 5],
    [4, 10, 3],
    [-4, -6, 4],
  ]) {
    b.ball('#b9c3dd', q, 190 + x, 74 + y, -138, 0, 1, 14);
  }
  m.root.add(s, b.mesh(fire));
  (m.own ||= []).push(fire, dots);
  return s;
}

function rocks(P, m, list) {
  // boulders: flat on top, round below
  const boulder =
    ([x, z, r, y = 2]) =>
    (px, py, pz) => {
      const j = py - y - 0.5,
        w = j < 0 ? r * (1 - Math.min(1, j / r) ** 2) + 0.7 : r + 0.5;
      return Math.max(Math.hypot(px - x - 0.5, pz - z - 0.5) - w, j - 2.6);
    };
  const s = new Plan('rocks', { shape: union(...list.map(boulder)) });
  for (const [x, z, r, y = 2] of list) {
    fix(m, x, y, z, 1, r > 3 ? 2 : 1, 1);
    for (let i = -r - 1; i <= r + 1; i++) {
      for (let k = -r - 1; k <= r + 1; k++) {
        for (let j = -r; j <= 2; j++) {
          const d = Math.hypot(i, k) + hash(x, i * 31 + k) * 0.35,
            w = j < 0 ? r * (1 - (j / r) ** 2) + 0.4 : r + 0.2;
          if (d < w && !(i == 0 && k == 0 && (j == 0 || (r > 3 && j == 1)))) {
            s.set(
              x + i,
              y + j,
              z + k,
              hash(7, i * 7 + k * 13 + j * 3 + x) < 0.09
                ? '#8ff0ff'
                : ['#8a7bb5', '#9b8cc6', '#7a6ba5'][(i * 5 + k * 3 + j + 300) % 3],
            );
          }
        }
      }
    }
  }
  tidyAir(s, m);
  P.push(s);
}
// like tidy(), for a map without a ground: only what reaches something fixed stays
function tidyAir(s, m) {
  const see = new Set(),
    L = [],
    N6 = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
  for (const [k, q] of s.cells) {
    if (N6.some(([a, b, c]) => m.grid[q.x + a + 46 + 92 * (q.z + c + 46 + 92 * (q.y + b))] == 65535)) {
      see.add(k);
      L.push(q);
    }
  }
  while (L.length) {
    const q = L.pop();
    for (const [a, b, c] of N6) {
      const k = q.x + a + ',' + (q.y + b) + ',' + (q.z + c),
        n = s.cells.get(k);
      if (n && !see.has(k)) {
        see.add(k);
        L.push(n);
      }
    }
  }
  for (const k of [...s.cells.keys()]) {
    if (!see.has(k)) {
      s.cells.delete(k);
    }
  }
}

export function match() {
  const m = newMap('space', 44, 44, WAIT),
    P = [],
    b = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, stars: 1, air: AIR, without: ['lava', 'ice'] });
  m.hazard = (x, y, _z) => (y < 0.5 ? 'void' : '');

  // ---------- the hub: three floors round a shaft with the reactor in it
  const hub = new Plan('hub', { shape: disc(0.5, 0.5, 9.6) }),
    R = 9;
  fix(m, -1, 1, -1, 3, 19, 3);
  const out = (x, z) => Math.hypot(x, z);
  for (let x = -R; x <= R; x++) {
    for (let z = -R; z <= R; z++) {
      const d = out(x, z),
        a = Math.round((Math.atan2(z, x) / 6.2832 + 1) * 48);
      if (d > R + 0.4 || Math.max(Math.abs(x), Math.abs(z)) < 2) {
        continue;
      }
      const edge = d > R - 0.6,
        door = Math.min(Math.abs(x), Math.abs(z)) < 3;
      for (const y of [Y, Y + 6, Y + 12]) {
        let colour;
        if (edge) {
          if (y == Y) {
            colour = ORANGE;
          } else {
            colour = '#3aa0ff';
          }
        } else if (d < 4) {
          colour = dark(x, z);
        } else {
          colour = tile(x, z);
        }
        hub.set(x, y, z, colour);
      }
      if (edge) {
        for (let y = Y + 1; y < Y + 12; y++) {
          if (y == Y + 6) {
            continue;
          }
          const low = y < Y + 6,
            h = (y - Y) % 6;
          if (door && h < 6) {
            continue;
          }
          if (!low && h > 1 && h < 5) {
            if (a % 3) {
              hub.set(x, y, z, '#7de3ff', { glass: 1 });
            } else {
              hub.set(x, y, z, '#ffffff');
            }
            continue;
          }
          let colour2;
          if (h == 1) {
            colour2 = '#3aa0ff';
          } else if (a % 4) {
            colour2 = WHITE[0];
          } else {
            colour2 = ORANGE;
          }
          hub.set(x, y, z, colour2);
        }
      }
    }
  }
  // wide hatches in the floors to float through
  for (const [x, z, y] of [
    [2, 2, Y + 6],
    [-5, -5, Y + 6],
    [2, -5, Y + 12],
    [-5, 2, Y + 12],
  ]) {
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 4; k++) {
        hub.del(x + i, y, z + k);
      }
    }
  }
  P.push(hub);
  // the keel under it and the reactor column
  b.thing('cold_keel', 0.5, -3.5, 0.5);
  b.thing('cold_column', 0.5, 2.9, 0.5);
  b.thing('common_aerial', 0.5, 20, 0.5, Math.PI / 4);
  const d1 = thing('common_boom'),
    d3 = thing('common_dish'),
    d2 = new Group();
  d1.position.y = d3.position.y = 0.6;
  d3.position.z = 2;
  d3.scale.setScalar(0.67);
  d2.add(d1, d3);
  d2.position.set(0.5, 21.5, 0.5);
  m.root.add(d2);

  // ---------- the ring and four spokes. Their keel never breaks, so there is always a way
  const ring = new Plan('ring', { shape: shell(disc(0.5, 0.5, 28.1), 7.3) }),
    IN = 21,
    OUT = 28;
  // no wall where a module, a mast or a pad stands next to it
  const busy = (x, z) =>
    (Math.abs(x) < 17 && Math.abs(z) > 24) ||
    (Math.abs(x) > 24 && Math.abs(z) < 13) ||
    [
      [19, -19],
      [-20, 19],
      [19, 19],
      [-19, -19],
    ].some(([a, c]) => Math.hypot(x - a, z - c) < 7);
  for (let x = -OUT - 1; x <= OUT + 1; x++) {
    for (let z = -OUT - 1; z <= OUT + 1; z++) {
      const d = out(x, z),
        a = Math.round((Math.atan2(z, x) / 6.2832 + 1) * 96),
        edge = d < IN + 0.9 || d > OUT - 0.9;
      if (d > IN && d < OUT) {
        let colour3;
        if (edge) {
          if (a % 4 < 2) {
            colour3 = ORANGE;
          } else {
            colour3 = '#ffffff';
          }
        } else {
          colour3 = tile(x, z);
        }
        ring.set(x, Y, z, colour3);
        // windows along the outer side only, so the way stays wide
        const q = ((a % 24) + 24) % 24;
        if (d > OUT - 0.9 && q > 7 && q < 17 && !busy(x, z)) {
          ring.set(x, Y + 1, z, '#3aa0ff');
          for (const h of [2, 3, 4]) {
            ring.set(x, Y + h, z, '#7de3ff', { glass: 1 });
          }
          ring.set(x, Y + 5, z, q % 4 ? '#ffffff' : ORANGE);
        }
      }
      if (d > 25 && d < 26.2) {
        fix(m, x, Y - 1, z, 1, 1, 1);
      }
    }
  }
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    for (let i = R; i <= IN + 1; i++) {
      for (let q = -3; q <= 3; q++) {
        const x = dx * i + (dz ? q : 0),
          z = dz * i + (dx ? q : 0),
          e = Math.abs(q) == 3;
        let colour4;
        if (e) {
          if (i % 4 < 2) {
            colour4 = YEL;
          } else {
            colour4 = INK;
          }
        } else {
          colour4 = dark(x, z);
        }
        ring.set(x, Y, z, colour4);
        if (q == 0) {
          fix(m, x, Y - 1, z, 1, 1, 1);
        }
      }
    }
  }
  P.push(ring);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 6.283,
      e = ((i + 1) / 48) * 6.283,
      q = 26;
    b.beam(
      i % 2 ? '#545d8c' : ORANGE,
      0.5,
      [0.5 + Math.cos(a) * q, Y - 0.6, 0.5 + Math.sin(a) * q],
      [0.5 + Math.cos(e) * q, Y - 0.6, 0.5 + Math.sin(e) * q],
      0.05,
      7,
    );
  }
  for (const [x, z] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    b.beam('#545d8c', 0.5, [0.5 + x * 8, Y - 0.6, 0.5 + z * 8], [0.5 + x * 26, Y - 0.6, 0.5 + z * 26], 0.05, 7);
  }

  // ---------- modules outside the ring. Each on a keel of its own
  const keel = (x, z, w, d) => {
    fix(m, x, Y - 1, z, w, 1, d);
    b.box('#545d8c', w + 0.6, 1.1, d + 0.6, x + w / 2, Y - 0.6, z + d / 2, 0.06);
  };
  // south: the hangar with a shuttle half out of the door
  const bay = new Plan('hangar');
  keel(-9, 34, 19, 2);
  keel(-1, 28, 3, 7);
  bay.fill(-11, Y, 28, 23, 1, 15, (i, j, k) => {
    if (i == 0 || i == 22) {
      return stripe(k);
    }
    if (k > 12 && i % 4 < 2) {
      return YEL;
    }
    return dark(i, k);
  });
  for (const x of [-11, 11]) {
    bay.fill(x, Y + 1, 29, 1, 8, 12, (i, j, k) => {
      if (k % 4 == 0 || j > 5) {
        return '#ffffff';
      }
      if (j > 0 && j < 4) {
        return '#7de3ff';
      }
      return '#3aa0ff';
    });
  }
  for (let x = -11; x <= 11; x++) {
    const h = Y + 9 + Math.round(Math.cos((x / 11) * 1.5) * 3);
    for (let y = Y + 9; y <= h; y++) {
      for (let z = 29; z < 41; z++) {
        if (y == h || z == 29 || z == 40 || Math.abs(x) == 11) {
          bay.set(x, y, z, (z - 29) % 4 == 0 ? ORANGE : WHITE[x & 1]);
        }
      }
    }
    if (Math.abs(x) < 11) {
      for (let y = Y + 6; y < Y + 9; y++) {
        bay.set(x, y, 29, y == Y + 8 ? INK : WHITE[0]);
      }
    }
  }
  for (const x of [-10, -9, -8, 8, 9, 10]) {
    bay.fill(x, Y + 1, 29, 1, 5, 1, '#3aa0ff');
  }
  // the shuttle is parked against the east wall, solid down to the floor
  for (let z = 30; z <= 40; z++) {
    for (let v = -2; v <= 2; v++) {
      const e = Math.abs(v) == 2;
      bay.set(8 + v, Y + 1, z, e ? ORANGE : '#ffffff');
      bay.set(8 + v, Y + 2, z, e ? PINK : '#ffffff');
      let colour5;
      if (z > 35 && z < 39 && !e) {
        colour5 = '#7de3ff';
      } else if (e) {
        colour5 = '#3aa0ff';
      } else {
        colour5 = '#ffffff';
      }
      bay.set(8 + v, Y + 3, z, colour5);
    }
  }
  bay.fill(10, Y + 4, 30, 1, 3, 4, (i, j, k) => (j <= 3 - k ? PINK : null));
  can(bay, -10, Y + 1, 30, '#35c46a', '#52d883');
  P.push(bay);
  // east: the greenhouse, glass over a small jungle
  // the green house is round: straight up to y 5 above the deck, then a dome
  const glass = (x, y, z) => Math.hypot(x - 35.5, z - 0.5, 1.7 * Math.max(0, y - Y - 5.5)) - 8.7;
  const green = new Plan('green', { shape: both(glass, slant(44, 0, 0, 1, 0, 0)) });
  keel(28, -1, 7, 3);
  keel(34, -5, 2, 11);
  for (let x = -8; x <= 8; x++) {
    for (let z = -8; z <= 8; z++) {
      const d = out(x, z),
        X = 35 + x;
      if (d > 8.4 || X > 43) {
        continue;
      }
      let colour6;
      if (d > 7.4) {
        colour6 = '#35c46a';
      } else if (d > 3 && d < 6 && (x + z) % 5) {
        colour6 = '#4fbf5a';
      } else if (x > 2 && Math.abs(z) > 3) {
        if ((x + z) % 3) {
          colour6 = '#35c46a';
        } else {
          colour6 = '#ff7ad9';
        }
      } else {
        colour6 = tile(x, z);
      }
      green.set(X, Y, z, colour6);
      // walls go straight up before the dome starts, so nothing leans over your head
      const inside = (x, y, z) => x * x + z * z + Math.max(0, y - 5) ** 2 * 3 <= 70;
      for (let y = 1; y < 12; y++) {
        if (
          (inside(x, y, z) &&
            !inside(Math.abs(x) + 1, y + 1, Math.abs(z) + 1) &&
            !(x < -3 && Math.abs(z) < 3 && y < 6) &&
            !(Math.abs(x) < 3 && y < 6) &&
            d > 2.4) ||
          (x > 6 && Math.abs(z) < 2 && y < 6)
        ) {
          green.set(
            X,
            Y + y,
            z,
            x % 4 == 0 || z % 4 == 0 || y == 1 ? '#ffffff' : '#9dffcf',
            x % 4 && z % 4 && y > 1 ? { glass: 1 } : {},
          );
        }
      }
    }
  }
  tidyAir(green, m);
  P.push(green);
  // west: the reactor, a big humming ball in a cage you can stand on
  // round deck and round catwalk above it, the step to the pad stays square
  const deck = disc(-35.5, 0.5, 8.7),
    walk = shell(disc(-35.5, 0.5, 7.9), 4.5);
  const react = new Plan('reactor', {
    shape: where(
      (x, y, z) => x > -43 && !(z > 6.5 && x > -38 && x < -33) && (y < Y + 2 || y > Y + 6),
      (x, y, z) => (y < Y + 2 ? deck(x, y, z) : walk(x, y, z)),
    ),
  });
  keel(-35, -1, 7, 3);
  keel(-37, -5, 2, 11);
  fix(m, -37, Y + 1, -1, 3, 13, 3);
  for (let x = -8; x <= 8; x++) {
    for (let z = -8; z <= 8; z++) {
      const d = out(x, z),
        X = -36 + x;
      if (d > 8.4 || X < -43) {
        continue;
      }
      react.set(X, Y, z, d > 7.4 ? stripe(Math.round(Math.atan2(z, x) * 5) + 40) : dark(x, z));
      if (d > 3.3 && d < 7.6 && !(x > 1 && Math.abs(z) < 3)) {
        react.set(X, Y + 7, z, d > 6.6 ? YEL : tile(x, z));
      }
    }
  }
  // a step out past the catwalk, for the pad
  keel(-37, 8, 3, 4);
  react.fill(-37, Y, 7, 3, 1, 5, (i, j, k) => dark(i, k));
  for (const [x, z] of [
    [-5, -5],
    [-5, 5],
    [5, -5],
    [5, 5],
  ]) {
    react.fill(-36 + x, Y + 1, z, 1, 6, 1, (i, j) => (j % 3 ? '#ff5a8c' : INK));
  }
  for (const [x, z] of [
    [-36, 2],
    [-36, -2],
    [-34, 0],
    [-38, 0],
  ]) {
    react.fill(x, Y + 7, z, 1, 1, 1, '#ffffff');
  }
  P.push(react);
  const ball = thing('cold_core', '', false);
  ball.position.set(-35.5, Y + 11.5, 0.5);
  ball.rotation.y = Math.PI / 2;
  m.root.add(ball);
  m.posts.push({ x: -35.5, z: 0.5, r: 2.1, h: 18 });
  const hoop = ['cold_gyro_a', 'cold_gyro_b'].map((k) => {
    const o = thing(k, '', false);
    o.position.copy(ball.position);
    m.root.add(o);
    return o;
  });
  b.thing('cold_drum', -35.5, 4.8, 0.5, Math.PI / 2);
  // north: where they sleep and eat. Two cabins with a bar between them
  const home = new Plan('home');
  keel(-13, -36, 27, 2);
  keel(-1, -35, 3, 8);
  home.fill(-15, Y, -42, 31, 1, 15, (i, j, k) => (i == 0 || i == 30 || k == 0 ? '#3aa0ff' : tile(i, k)));
  for (const x of [-15, 5]) {
    home.fill(x, Y + 1, -42, 11, 6, 10, (i, j, k) => {
      const e = i == 0 || i == 10 || k == 0 || k == 9;
      if (j == 5) {
        if (e) {
          return ORANGE;
        }
        return WHITE[(i + k) & 1];
      }
      if (!e) {
        return null;
      }
      if ((k == 9 && i > 2 && i < 8) || ((i == 0 || i == 10) && k > 1 && k < 7)) {
        return null;
      }
      if (j == 0) {
        return '#3aa0ff';
      }
      if (j == 2 && (i + k) % 3) {
        return '#ffe27a';
      }
      return '#ffffff';
    });
    home.fill(x + 1, Y + 1, -41, 3, 1, 1, (i) => (i ? PINK : '#ffffff'));
  }
  home.fill(-4, Y + 1, -42, 9, 4, 1, (i, j) => {
    if (j == 3) {
      return '#3a2f6c';
    }
    if (j % 2 && i % 2) {
      return CYAN;
    }
    return '#8c5cf0';
  });
  home.fill(-5, Y + 9, -39, 11, 1, 4, (i, _j, _k) => stripe(i));
  for (const x of [-5, 5]) {
    home.fill(x, Y + 7, -39, 1, 2, 4, '#ffffff');
  }
  P.push(home);

  // ---------- solar wings: wide flat roofs to run on, on masts that stay
  // the wings lie at a slant, their long edges are straight lines
  const strip = (x, z) => (px, _, pz) => (Math.abs(px - x + pz - z - 1) - 3.5) / Math.SQRT2;
  const left = strip(19, -19),
    right = strip(-20, 19);
  const wing = new Plan('wings', { shape: (x, y, z) => (z < 0 ? left(x, y, z) : right(x, y, z)) });
  for (const [x, z, s] of [
    [19, -19, 1],
    [-20, 19, -1],
  ]) {
    fix(m, x, Y + 1, z, 1, 7, 1);
    b.thing('cold_strut', x + 0.5, Y + 1, z + 0.5, Math.atan2(-x, -z));
    m.posts.push({ x: x + 0.5, z: z + 0.5, r: 0.7, h: Y + 8 });
    ring.fill(x - 2, Y, z - 2, 5, 1, 5, (i, j, k) => dark(i, k));
    fix(m, x - 1, Y - 1, z - 1, 3, 1, 3);
    for (let u = -4; u < 20; u++) {
      for (let v = -3; v <= 3; v++) {
        const X = x + s * u,
          Z = z - s * u + v;
        let c;
        if (Math.abs(v) == 3 || u % 5 == 0) {
          c = '#ffffff';
        } else if ((u + v) % 2) {
          c = '#2f5fe0';
        } else {
          c = '#3a74f5';
        }

        if (Math.abs(X) < 43 && Math.abs(Z) < 43) {
          wing.set(X, Y + 8, Z, c);
        }
      }
    }
  }
  P.push(wing);
  // close any slit in the floor between the ring and what stands beside it
  const floor = (x, z) => P.some((p) => p.cells.has(x + ',' + Y + ',' + z));
  const slit = (x, z, a, b) => {
    const to = (s) => [1, 2, 3].find((i) => floor(x + a * s * i, z + b * s * i)) || 9;
    return to(1) + to(-1) <= 4;
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let x = -43; x < 43; x++) {
      for (let z = -43; z < 43; z++) {
        if (Math.max(Math.abs(x), Math.abs(z)) > 1 && !floor(x, z) && (slit(x, z, 1, 0) || slit(x, z, 0, 1))) {
          ring.set(x, Y, z, dark(x, z));
        }
      }
    }
  }
  // ---------- rocks to hop over in the corners
  rocks(P, m, [
    [36, 36, 5],
    [-36, -36, 5],
    [-35, 33, 4],
    [34, -34, 4],
    [37, 20, 3, 3],
    [-38, -19, 3, 3],
    [-22, 40, 2, 4],
    [23, -39, 2, 4],
    [40, 14, 2, 4],
  ]);
  m.plans = P;

  // everything that lights up bounces. Little gravity, so less of a push
  for (const [x, y, z] of [
    [19.5, 5, 19.5],
    [-18.5, 5, -18.5],
  ]) {
    fix(m, Math.floor(x) - 1, Y - 1, Math.floor(z) - 1, 3, 1, 3);
    ring.fill(Math.floor(x) - 2, Y, Math.floor(z) - 2, 5, 1, 5, (i, j, k) => tile(i, k));
    pad(b, m, x, y, z, 17);
  }
  pad(b, m, -6.5, 5, 7, 16);
  pad(b, m, 12.5, 5, 36.5, 17);
  pad(b, m, 0.5, 5, -32, 17);
  pad(b, m, -35.5, 5, 9.5, 17);
  // bits that drift
  const r = rng(3),
    drift = [];
  for (let i = 0; i < 12; i++) {
    const [k, size] = [
        ['boot', 1],
        ['bubble', 0.8],
        ['satellite', 0.6],
        ['toilet', 1],
      ][i % 4] as [string, number],
      o = thing('cold_' + k);
    o.scale.setScalar(size);
    m.root.add(o);
    drift.push([o, r() * 6.283, 12 + r() * 32, 1 + r() * 20, r() * 3]);
  }
  m.root.add(b.mesh(mats.decor, true));
  const stars = sky(m);
  m.tick = (t) => {
    stars.rotation.y = t * 0.002;
    d2.rotation.y = t * 0.25;
    const k = 1 + Math.sin(t * 2.6) * 0.05;
    ball.scale.setScalar(k);
    hoop[0].rotation.set(t * 0.9, t * 0.4, 0);
    hoop[1].rotation.set(1.5 - t * 0.7, 0, t * 0.5);
    for (const [o, a, q, y, s] of drift) {
      const e = a + t * 0.02 * (s > 1.5 ? 1 : -1);
      o.position.set(Math.cos(e) * q, y + Math.sin(t * 0.4 + a) * 0.6, Math.sin(e) * q);
      o.rotation.set(t * 0.2 + s, t * 0.15, s);
    }
  };
  m.labels.push(
    { t: 'DOCK 7', c: YEL, x: 0.5, y: Y + 7.5, z: 28.96, w: 6, ry: Math.PI },
    { t: 'SNACKS', c: '#8ff0ff', x: 0.5, y: Y + 9.5, z: -34.96, w: 6 },
  );
  m.spawns = [
    [36, 5, 36],
    [-36, 5, -36],
    [-35, 5, 32.5],
    [11, 5, -30.5],
    [-4, 5, 39],
    [-8, 5, 41],
    [0, 5, -36.5],
    [22.3, 5, 13.2],
    [-21.7, 5, 13.2],
    [25, 5, -8],
    [-21.7, 5, -12.4],
    [-9, 5, 24],
    [13, 5, -21.8],
    [-37.4, 6, -18.2],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [0, 17, 6],
    [-6.5, 17, -1],
    [25.6, 13, -24.5],
    [-27, 13, 26],
    [12.8, 5, 22.3],
    [25, 5, 2.5],
    [-25.5, 5, 2.8],
    [10.5, 11, -37],
    [-9, 11, -37],
    [14, 5, 17.2],
    [-3, 5, -31],
    [37.1, 6, 20.8],
  ].map((p) => V(...p));
  m.spots = {
    banana: V(3.6, 17, 0.5),
    power: [
      [35.5, 13, -35],
      [-36.5, 13, 36],
      [35, 14, 4],
      [-35.5, 12, -4.5],
      [0.5, 14, -37.5],
      [0, 17, 35],
      [-17, 5, 17],
      [17, 5, -17],
      [40, 7, 14],
      [-22, 7, 40],
      [23, 7, -39],
      [3.5, 11, -4],
      [-3.5, 5, 6],
      [41.3, 5, 36.4],
    ].map((p) => V(...p)),
  };
  // things that react, see src/world/props.ts
  m.props = [
    { k: 'barrel', x: 5.4, z: 6.4, y: 5 },
    { k: 'barrel', x: -5.4, z: -4.4, y: 5 },
    { k: 'barrel', x: 28, z: 5.8, y: 5 },
    { k: 'barrel', x: -29.2, z: -4.4, y: 5 },
    { k: 'barrel', x: -30, z: 4.4, y: 5 },
    { k: 'cone', x: -9, z: 28.6, y: 5 },
    { k: 'cone', x: 5.2, z: 39, y: 5 },
    { k: 'cone', x: 29.6, z: -2.4, y: 5 },
    { k: 'gas', x: 7.2, z: -3.4, y: 11 },
    { k: 'gas', x: -5.4, z: 5.4, y: 11 },
    { k: 'gas', x: 5.4, z: 31, y: 5 },
    { k: 'gas', x: -6, z: -31.2, y: 5 },
    { k: 'glass', x: -5.6, z: -40.4, y: 5 },
    { k: 'glass', x: 39.4, z: 5.4, y: 5 },
    { k: 'glass', x: -3.4, z: -6.4, y: 11 },
    { k: 'glass', x: -33.6, z: -1.4, y: 5 },
    { k: 'vend', x: -10, z: -40, y: 5 },
    { k: 'vend', x: 10, z: -40, y: 5 },
    { k: 'vend', x: -7, z: 2.2, y: 5 },
  ];
  // a lid with a flower on the greenhouse
  covers.crown(
    covering(m),
    P.find((p) => p.name == 'green'),
    35.5,
    Y + 5.5 + 8.7 / 1.7,
    0.5,
  );
  return m;
}

export const duel = () =>
  arena({
    kind: 'space1v1',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    stars: 1,
    air: AIR,
    land: [25, 30],
    skin: {
      wall: ['#ff8a5a', '#5f7df5'],
      shield: ['#ff8a1e', '#3aa0ff'],
      pane: ['#f5547f', '#7c5cf0'],
      tower: ['#dfe6f7', '#9fb0dc'],
      low: ['#ffc94d', '#7de3ff'],
      glass: ['#ffe27a', '#8ff0ff'],
    },
    mid: ['#8c5cf0', '#e9edf8', '#d9dff0'],
    tiles: ['#545d8c', '#6a6498', '#4f6aa8', CYAN, '#3a2f6c'],
    ground(m, g) {
      for (let i = 0; i < 4; i++) {
        g.box(i % 2 ? '#ff8a1e' : '#dfe6f7', 36 - i * 7, 1.4, 46 - i * 8, 0, -0.72 - i * 1.4, 0, 0.09);
      }
      sky(m);
    },
    cover(both, hole, capped, S) {
      // the crawl through the middle is closed up, nobody fits in it
      both(-1, 1, 2, 2, 2, 1, S.low);
      both(-4, 0, 0, 8, 3, 2, S.low);
      // floating steps, as there is time in the air. Each stands against a wall or well clear of it
      both(-16, 0, 9, 8, 4, 1, capped(S.pane, 3));
      both(5, 0, 9, 2, 6, 2, capped(S.tower, 5));
      both(11, 0, 3, 1, 5, 7, capped(S.tower, 4));
      both(11, 1, 5, 1, 2, 3, S.glass, { glass: 1 });
      both(-10, 0, 16, 2, 3, 2, capped(S.low, 2));
      both(-16, 0, 0, 5, 2, 1, capped(S.low, 1));
      both(-12, 0, 4, 1, 4, 2, capped(S.pane, 3));
      both(10, 0, 13, 2, 3, 2, capped(S.pane, 2));
    },
    out(m, b, twice) {
      twice((s, turn) => {
        // engines at the ends, solar wings at the sides
        for (const x of [-9, 0, 9]) {
          b.thing('cold_engine', x, -2, s * 25, turn);
        }
        b.beam('#dfe6f7', 0.4, [s * 17, 6, 0], [s * 24, 9, 0]);
        for (let i = 0; i < 4; i++) {
          b.thing(i == 1 ? 'cold_panel_cracked' : 'cold_panel', s * 24, 9, -12 + i * 8, [0, 0, s * -0.35]);
        }
      });
    },
  });
