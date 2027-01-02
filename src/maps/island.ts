// The lair: a volcano with a hall inside, a rocket in its silo, a laser that turns on the roof, jungle and lava all round.
import { herd } from './herd.ts';
import { cells } from './cover.ts';
import { Group, MeshBasicMaterial } from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  thing,
  crateStack,
  rise,
  can,
  palm,
  pad,
  land,
  tidy,
  stripe,
  newMap,
  fix,
  spot,
  hash,
  mats,
  INK,
  YEL,
  CREAM,
  PINK,
  WAIT,
} from '../world/build.ts';
import { ball, disc, level, shell, union, where } from '../world/shapes.ts';
import { arena } from '../world/duel.ts';

export const SCULPTS = ['landmarks', 'extra', 'mapsa', 'mapthingsb'];
// the yellow submarine: an egg of these half widths round (44.5, 1.5, 4.5)
const SUB = [2.85, 2.9, 7.8];
const subshape = (x, y, z) =>
  (Math.hypot((x - 44.5) / SUB[0], (y - 1.5) / SUB[1], (z - 4.5) / SUB[2]) - 1) * SUB[0];
const SKY = ['#3b2f8f', '#ff9d6e', '#ffd9a0', 2.9],
  HEMI = ['#ffe0d0', '#8a5a7a', 1.35];
const ROCK = ['#5b4a7a', '#67558a', '#524270'],
  rock = (x, y, z) => ROCK[(x * 7 + y * 3 + z * 5 + 999) % 3];
const LEAF = ['#2f9e57', '#3bb567', '#268a4b'],
  STEEL = ['#8d93b8', '#9ba1c6'],
  steel = (i, j, k) => STEEL[(i + k) & 1];
const WOOD = (i, j, k) => ((i + k) % 2 ? '#b9713f' : '#a8623a');
// the lava river: from the mouth of the volcano to the south beach, as [z, x in the middle, half its width]
const river = (z) =>
  z < 4 || z > 52 ? null : [Math.sin(Math.max(0, z - 13) * 0.19) * 5, 2.1 + (z > 40 ? (z - 40) * 0.16 : 0)];
// the loop round the mountain crosses the river here on solid stone
const FORD = [20, 27];
const inRiver = (x, z) => {
  const r = river(z);
  return r && !(z > FORD[0] && z < FORD[1]) && Math.abs(x - r[0]) < r[1];
};

function volcano(P, m, _b) {
  const H = 21,
    r0 = (y) => 15.5 - y * 0.52,
    ragged = (a, y) => r0(y) + Math.sin(a * 5 + y * 0.35) * 0.7 + Math.sin(a * 11) * 0.35;
  // every ledge of the cone is round
  const cliff = (x, y, z) => Math.hypot(x - 0.5, z - 0.5) - ragged(Math.atan2(z - 0.5, x - 0.5), Math.floor(y)) - 0.3;
  const s = new Plan('volcano', { shape: level(cliff) });
  for (let y = 0; y <= H; y++) {
    for (let x = -17; x <= 17; x++) {
      for (let z = -17; z <= 17; z++) {
        const a = Math.atan2(z, x),
          d = Math.hypot(x, z),
          out = ragged(a, y);
        let inn;
        if (y < 12) {
          inn = Math.max(out - 2.3, 0);
        } else if (y == 12) {
          inn = 0;
        } else {
          inn = 2.9;
        }

        if (d > out || d < inn) {
          continue;
        }
        // a shell as far down as the hall, rings of glowing cracks further up
        const edge = d > out - 1.25;
        if (y > 13 && !edge && d > 4.1) {
          continue;
        }
        let colour2;
        if (y > H - 2) {
          colour2 = '#ff7a2f';
        } else if (y == H - 2) {
          colour2 = '#c8402f';
        } else if (hash(5, Math.round(a * 9) * 31 + (y >> 1)) < 0.07 && edge) {
          colour2 = '#ff8a3c';
        } else {
          colour2 = rock(x, y, z);
        }
        s.set(x, y, z, colour2);
      }
    }
  }
  // ways in: south over the river, west, east, and one high up in the north
  const gate = (x, y, z, w, h, d) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          s.del(x + i, y + j, z + k);
        }
      }
    }
  };
  gate(-4, 0, 9, 9, 7, 8);
  gate(-17, 0, -3, 8, 5, 6);
  gate(9, 0, -3, 8, 5, 6);
  gate(-2, 7, -17, 5, 5, 8);
  // stone teeth over the big gate
  for (const x of [-4, -2, 0, 2, 4]) {
    s.set(x, 6, 12, CREAM);
    if (x % 4 == 0) {
      s.set(x, 5, 12, CREAM);
    }
  }
  // the control floor inside, a ring around the lava in the middle
  for (let x = -12; x <= 12; x++) {
    for (let z = -12; z <= 12; z++) {
      const d = Math.hypot(x, z);
      if (d < 9.6 && d > 5.4 && !(z > 4 && Math.abs(x) < 4)) {
        s.set(x, 6, z, steel(x, 0, z));
      }
    }
  }
  // a path from the west ramp round the outside, up to the crater
  for (let i = 0; i < 62; i++) {
    const a = 2.3 + i * 0.105,
      y = Math.min(20, 6 + Math.floor(i * 0.3)),
      r = r0(y) + 1.2;
    for (let q = -2.4; q < 3.7; q += 0.6) {
      const x = Math.round(Math.cos(a) * (r + q)),
        z = Math.round(Math.sin(a) * (r + q));
      if (!s.cells.has(x + ',' + y + ',' + z)) {
        s.set(x, y, z, i % 9 < 2 ? '#8b7bb0' : '#75659c');
      }
    }
  }
  // two wide ramps beside the big gate, up to the floor inside
  for (const x of [-10, 7]) {
    gate(x, 7, 7, 4, 5, 8);
    for (let z = 15; z < 22; z++) {
      gate(x, 0, z, 4, 12, 1);
    }
    rise(s, x, 0, 15, 7, 4, 'n', 1, () => '#ff8a1e', 9);
    s.fill(x, 0, 12, 4, 6, 3, () => '#5b4a7a');
    s.fill(x, 6, 7, 4, 1, 8, (i, j, k) => ((i + k) % 2 ? '#ffa047' : '#ff8a1e'));
  }
  tidy(s);
  P.push(s);
  // the smoke
  m.smoke = [];
  for (let i = 0; i < 5; i++) {
    const c = thing(i == 2 ? 'landmarks_skull' : 'landmarks_puff', i % 2 ? '#fff6e6' : '#e8d8ea', false),
      o = new Group().add(c);
    c.scale.setScalar(1.5 + i * 0.35);
    c.rotation.y = i == 2 ? 0 : i * 2.4;
    m.root.add(o);
    m.smoke.push(o);
  }
}

// the big one. The gantry and the silo break, the rocket stands on a pad that does not
function silo(P, m, b) {
  const X = 31,
    Z = -33;
  // the silo wall is round, the floor ring round its hole too. The gantry's posts stay square
  const wall = shell(disc(X + 0.5, Z + 0.5, 8.9), 1.4),
    floor = shell(disc(X + 0.5, Z + 0.5, 8.9), 5.3),
    post = (x, z) => x > X + 7.5 && Math.abs(Math.abs(z - Z - 0.5) - 3) < 1;
  const s = new Plan('silo', {
    shape: where(
      (x, y, z) => y < 7 && !post(x, z),
      (x, y, z) => (y <= 1 ? floor(x, y, z) : wall(x, y, z)),
    ),
  });
  for (let x = -8; x <= 8; x++) {
    for (let z = -8; z <= 8; z++) {
      const d = Math.hypot(x, z);
      if (d < 8.6) {
        let tall = d > 3.6 ? 1 : 0;
        if (d > 7.5) {
          tall = 6;
        }
        for (let y = 0; y < tall; y++) {
          let colour3;
          if (y == 5) {
            colour3 = stripe(Math.round(Math.atan2(z, x) * 4) + 20);
          } else if (y == 2) {
            colour3 = '#ff5a8c';
          } else {
            colour3 = steel(x, y, z);
          }
          s.set(X + x, y, Z + z, colour3);
        }
      }
    }
  }
  // three wide ways in: west, south and north
  for (const [x, z, w, d] of [
    [-9, -2, 4, 5],
    [-2, 5, 5, 4],
    [-2, -9, 5, 4],
  ]) {
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < d; k++) {
        for (let y = 1; y < 6; y++) {
          s.del(X + x + i, y, Z + z + k);
        }
      }
    }
  }
  // three floors of gantry that stand on the wall, with arms to the rocket
  for (const z of [-3, 3]) {
    s.fill(X + 8, 1, Z + z, 1, 20, 1, (i, j) => (j % 5 == 4 ? YEL : '#d9304f'));
  }
  for (const y of [6, 11, 16, 21]) {
    s.fill(X + 3, y, Z - 3, 7, 1, 7, (i, j, k) => (y < 21 && i > 0 && i < 4 && k < 3 ? null : steel(i, j, k)));
    if (y > 6) {
      s.set(X + 2, y, Z, YEL);
    }
  }
  // up to the first floor from the east
  rise(s, X + 10, 0, Z - 2, 7, 4, 'w', 1, () => '#ff8a1e', 9);
  P.push(s);
  fix(m, X - 2, 0, Z - 2, 5, 1, 5);
  fix(m, X - 1, 1, Z - 1, 3, 20, 3);
  b.thing('mapsa_launchpad', X + 0.5, 0, Z + 0.5);
  b.thing('landmarks_rocket', X + 0.5, 0, Z + 0.5);
  // a window with a worried banana behind it
  b.thing('landmarks_porthole', X + 0.5, 15, Z + 2.33);
}

// one high room with a roof to stand on. Doors are [side, offset along it], 5 wide and 5 high
function hall(name, x0, z0, w, d, paint, band, floor, doors) {
  const s = new Plan(name);
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < w; x++) {
      for (let z = 0; z < d; z++) {
        const ex = x == 0 || x == w - 1,
          ez = z == 0 || z == d - 1,
          c = ex ? z : x;
        if (!ex && !ez) {
          continue;
        }
        if (
          doors.some(
            ([q, off]) =>
              ((q == 'n' && z == 0) || (q == 's' && z == d - 1) || (q == 'w' && x == 0) || (q == 'e' && x == w - 1)) &&
              c >= off &&
              c < off + 5,
          )
        ) {
          continue;
        }
        const glass = !(ex && ez) && (y == 2 || y == 3) && c % 3;
        let colour4;
        if (glass) {
          colour4 = '#ffb02e';
        } else if (y == 0) {
          colour4 = band;
        } else {
          colour4 = paint;
        }
        s.set(x0 + x, y, z0 + z, colour4, { glass: glass ? 1 : 0 });
      }
    }
  }
  s.fill(x0, 5, z0, w, 1, d, (i, j, k) => (i == 0 || k == 0 || i == w - 1 || k == d - 1 ? band : floor));
  return s;
}

// its tower, periscope, screw, portholes and the eyes it looks ahead with
function submarine(m) {
  const bits = [
    { n: 'subtower', at: [44.5, 4, 7.5], hold: cells([43, 4, 6, 3, 2, 3]) },
    { n: 'periscope', at: [44.5, 6, 7.5], hold: cells([44, 6, 7, 1, 2, 1], [44, 7, 8, 1, 1, 1]) },
    { n: 'propeller', at: [44.5, 1.5, -2.9], s: 1.5, hold: cells([44, 1, -3, 1, 1, 1]) },
  ] as any[];
  // how far the side of the egg is out at a height and a place along it
  const side = (y, z) =>
    SUB[0] * Math.sqrt(Math.max(0, 1 - ((y - 1.5) / SUB[1]) ** 2 - ((z - 4.5) / SUB[2]) ** 2));
  for (const s of [-1, 1]) {
    for (const z of [-1.5, 2.5, 6.5, 9.5]) {
      bits.push({
        n: 'porthole',
        at: [44.5 + s * (side(2.5, z) + 0.05), 2.5, z],
        yaw: (s * Math.PI) / 2,
        s: 1.3,
        hold: [[44 + s * 2, 2, Math.floor(z)]],
      });
    }
    bits.push({
      n: 'bigeye',
      at: [44.5 + s * (side(2.4, 10.5) - 0.05), 2.4, 10.5],
      yaw: s * 0.95,
      hold: [[44 + s, 2, 10]],
    });
  }
  herd(m, bits);
}

export function match() {
  const m = newMap('island', 52, 52, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [55, 55] });
  m.hazard = (x, y, z) => (y < 0.6 && (inRiver(x, z) || Math.hypot(x, z) < 4.6) ? 'magma' : '');
  volcano(P, m, b);
  silo(P, m, b);

  // ---------- the base: a bunker with the laser on top, north west. Doors south, east and west, a ramp at the back
  const base = hall('base', -44, -44, 14, 12, '#6a5acb', '#3a2a55', '#8d93b8', [
    ['s', 4],
    ['e', 3],
    ['w', 3],
  ]);
  base.fill(-40, 0, -43, 6, 2, 1, (i, j) => (j ? '#4be1ff' : '#3a2a55'));
  rise(base, -38, 0, -48, 6, 4, 'w', 1, () => '#ff8a1e', 9);
  P.push(base);
  fix(m, -44, 6, -44, 3, 3, 3);
  b.thing('landmarks_drum', -42.5, 6, -42.5);
  const laser = thing('landmarks_ray', '', false);
  laser.position.set(-42.5, 10.6, -42.5);
  m.root.add(laser);
  const fire = new MeshBasicMaterial({ vertexColors: true });
  m.own = [fire];
  const ray = new Batch();
  ray.cyl('#ff5a8c', 0.22, 0.22, 70, 0, 0, 35, 0, 8, [Math.PI / 2, 0, 0]);
  ray.cyl('#ffffff', 0.09, 0.09, 70.2, 0, 0, 35, 0, 6, [Math.PI / 2, 0, 0]);
  const beam = ray.mesh(fire);
  beam.position.set(0, 0.4, 6);
  laser.add(beam);

  // ---------- the village on poles, south west: three huts, a ramp to each, bridges between them
  const tree = new Plan('huts'),
    H = 6,
    TR = [
      [-37, 10, -38, -1, 's'],
      [-22, 24, -23, 30, 'n'],
      [-37, 36, -48, 35, 'e'],
    ] as [number, number, number, number, string][];
  TR.forEach(([x, z, rx, rz, dir], n) => {
    fix(m, x, 0, z, 2, H + 11, 2);
    b.thing('shared_trunk_tall', x + 1, 0, z + 1, Math.atan2(-x, -z), (H + 11) / 15.8, '#7a4a30');
    m.posts.push({ x: x + 1, z: z + 1, r: 1.25, h: 3 });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + x,
        q = i ? 2.3 : 0;
      b.thing(
        i == 1 ? 'shared_leaves_fruit' : 'shared_leaves',
        x + 1 + Math.cos(a) * q,
        H + 11 + (i ? 0 : 1.2),
        z + 1 + Math.sin(a) * q,
        a,
        (i ? 2.7 : 3.3) / 3.6,
        LEAF[i % 3],
      );
    }
    tree.fill(x - 4, H, z - 4, 10, 1, 10, (i, j, k) =>
      (i == 4 || i == 5) && (k == 4 || k == 5) ? null : WOOD(i, j, k),
    );
    // posts on the corners the bridges leave free
    const taken = [['9,9'], ['0,0', '0,9'], ['9,0']][n];
    for (const [i, k] of [
      [0, 0],
      [9, 0],
      [0, 9],
      [9, 9],
    ]) {
      if (!taken.includes(i + ',' + k)) {
        tree.fill(x - 4 + i, H + 1, z - 4 + k, 1, 5, 1, '#8d5a3a');
      }
    }
    tree.fill(x - 4, H + 6, z - 4, 10, 1, 10, (i, j, k) => {
      if (i > 3 && i < 6 && k > 3 && k < 6) {
        return null;
      }
      if (Math.max(Math.abs(i - 4.5), Math.abs(k - 4.5)) % 2 > 1) {
        return '#e0b45a';
      }
      return '#cf9f45';
    });
    rise(tree, rx, 0, rz, 7, 4, dir, 1, () => '#c98a52', 9);
  });
  P.push(tree);
  const rope = new Plan('bridges');
  const span = (x0, y0, z0, x1, y1, z1, wide = 5) => {
    let was = null;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)),
      ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = Math.round(x0 + (x1 - x0) * t),
        z = Math.round(z0 + (z1 - z0) * t),
        y = Math.round(y0 + (y1 - y0) * t);
      const row = (x, y, z) => {
        for (let q = 0; q < wide; q++) {
          rope.set(x + (ax ? 0 : q), y, z + (ax ? q : 0), i % 2 ? '#d9a866' : '#b9713f');
        }
      };
      // one plank more wherever it turns or climbs, so that it hangs together
      if (was && was[0] != y) {
        row(x, was[0], z);
      }
      if (was && was[1] != (ax ? z : x)) {
        if (ax) {
          row(x, y, was[1]);
        } else {
          row(was[1], y, z);
        }
      }
      row(x, y, z);
      was = [y, ax ? z : x];
    }
    for (const q of [0, wide]) {
      const o = ax ? [0, q] : [q, 0];
      b.rope('#ffd968', 0.07, [x0 + o[0], y0 + 2.2, z0 + o[1]], [x1 + o[0], y1 + 2.2, z1 + o[1]], 0.4);
    }
  };
  span(-34, H, 14, -27, H, 21);
  span(-27, H, 27, -34, H, 34);
  // from the bunker roof to the mountain, and from the high gate on to the rocket
  span(-33, 5, -34, -11, 9, -9);
  span(-2, 6, -17, 24, 5, -33);
  P.push(rope);

  // ---------- the boss's pool house, south east
  const villa = hall('villa', 24, 24, 14, 13, '#f4efe2', PINK, '#d6c8ea', [
    ['w', 4],
    ['n', 4],
    ['s', 4],
  ]);
  villa.fill(28, 6, 29, 6, 1, 4, (i, j, k) => (i % 5 && k % 3 ? '#37d3f5' : CREAM));
  rise(villa, 38, 0, 27, 6, 4, 'n', 1, () => '#d6c8ea', 9);
  P.push(villa);
  // the yellow submarine is one smooth hull, its tower and the ramp stay square
  const dock = new Plan('dock', {
    shape: where((x, y) => y < 4.5 && x > 41.5, subshape),
    smooth: (x, y, z) => x > 41 && z >= -4,
  });
  // the sub in its harbour, east
  for (let u = -7; u <= 7; u++) {
    for (let v = -2; v <= 2; v++) {
      for (let y = 0; y < 4; y++) {
        const d = (u / 7.6) ** 2 + (v / 2.7) ** 2 + ((y - 1) / 2.8) ** 2;
        if (d < 1) {
          dock.set(44 + v, y, 4 + u, y == 1 ? CREAM : '#ffcb1f');
        }
      }
    }
  }
  dock.fill(43, 4, 6, 3, 2, 3, (i, j) => (j ? '#ff8a1e' : '#ffcb1f'));
  dock.set(44, 6, 7, '#8d93b8');
  dock.set(44, 7, 7, '#8d93b8');
  dock.set(44, 7, 8, '#4be1ff');
  for (const z of [-2, 2, 6, 9]) {
    dock.set(42, 2, z, '#ffcb1f');
    dock.set(46, 2, z, '#ffcb1f');
  }
  rise(dock, 38, 0, 1, 4, 4, 'e', 1, WOOD, 9);
  P.push(dock);
  submarine(m);

  // ---------- jungle: trees, old stones and crates, all of it out by the edges and walls
  const TREES = [
    [-47, -17, 6],
    [-18, -47, 5],
    [10, -47, 6],
    [47, -17, 5],
    [47, 22, 6],
    [42, 46, 6],
    [12, 45, 5],
    [-14, 47, 5],
    [-48, 18, 6],
  ];
  // round crowns
  const crowns = TREES.map(([x, z, h]) => ball(x + 0.5, h + 1, z + 0.5, 2.75, 0.72));
  const bush = new Plan('jungle', { shape: where((_, y) => y > 3.5, union(...crowns)) });
  for (const [x, z, h] of TREES) {
    bush.fill(x, 0, z, 1, h, 1, (i, j) => (j % 2 ? '#8d5a3a' : '#7a4a30'));
    for (let i = -2; i < 3; i++) {
      for (let k = -2; k < 3; k++) {
        for (let j = 0; j < 3; j++) {
          if (i * i + k * k + (j - 0.5) ** 2 * 2 < 6.2) {
            bush.set(x + i, h + j, z + k, LEAF[(i * 3 + k + j + 30) % 3]);
          }
        }
      }
    }
  }
  for (const [x, z, w, d] of [
    [14, 33, 1, 3],
    [-9, 37, 3, 1],
    [-30, -14, 3, 1],
    [31, -13, 1, 4],
    [-51, 0, 1, 4],
    [51, 18, 1, 4],
    [-6, -44, 3, 1],
  ]) {
    bush.fill(x, 0, z, w, 2, d, (i, j, k) => {
      if (j && (i + k) % 3 == 1) {
        return null;
      }
      if (j) {
        return LEAF[(i + k) % 3];
      }
      return '#8b84a0';
    });
  }
  for (const [x, z] of [
    [-31, -40],
    [12, -52],
    [30, 50],
    [-30, 46],
    [49, 40],
  ]) {
    crateStack(bush, x, z);
  }
  can(bush, 20, 0, -45, '#6a5acb', '#7a6adb', 1);
  can(bush, -52, 0, -26, '#ff8a1e', '#ffa047');
  P.push(bush);
  m.plans = P;

  // ---------- ground
  land(g, ...m.land);
  const flat = (c, w, d, x, z, y, r = 0) => g.box(c, w, 0.04, d, x, y - 0.02, z, 0, r);
  // the jungle floor, patches of it, and the paths
  for (const [x, z, r] of [
    [-31, 28, 18],
    [-27, -19, 13],
    [29, -17, 13],
    [19, 14, 12],
    [33, 38, 12],
    [-12, 43, 9],
    [-40, -6, 12],
    [12, -41, 11],
    [40, -4, 10],
  ]) {
    g.cyl('#7ccf6a', r, r, 0.04, x, 0.03, z, 0, 9);
  }
  // one wide loop all round the mountain, and a way from it to every place
  g.cyl('#e6c48f', 27, 27, 0.04, 0, 0.048, 0, 0, 40);
  g.cyl('#68bd58', 21, 21, 0.04, 0, 0.052, 0, 0, 40);
  g.cyl('#4a3c66', 17.6, 17.6, 0.04, 0, 0.06, 0, 0, 26);
  g.cyl('#5b4a7a', 16.4, 16.4, 0.04, 0, 0.07, 0, 0, 26);
  flat('#e6c48f', 10, 6, -20, 0, 0.065);
  flat('#e6c48f', 17, 6, 30, 3, 0.065);
  flat('#e6c48f', 6, 15, -31, -25, 0.058, -0.55);
  flat('#e6c48f', 6, 12, 22, -22, 0.058, 0.8);
  flat('#e6c48f', 12, 6, -29, 17, 0.058, 0.7);
  flat('#e6c48f', 6, 12, 22, 22, 0.058, -0.8);
  flat('#4d4463', 18, 20, -37, -40, 0.055);
  flat('#4d4463', 26, 20, 35, -33, 0.055);
  flat('#f1e4f7', 20, 17, 32, 30.5, 0.06);
  // lava glows, so the sun does not colour it
  const hot = new Batch();
  hot.cyl('#ff5a1f', 4.7, 4.7, 0.1, 0, 0.1, 0, 0, 28);
  hot.cyl('#ffb02e', 3.1, 3.1, 0.1, 0, 0.13, 0, 0, 20);
  for (let z = 4; z < 58; z += 1) {
    const r = river(Math.min(z, 52)),
      w = r[1] + 0.15,
      x = r[0];
    if (z > 4.5) {
      g.box('#3a2f4f', w * 2 + 1.5, 0.1, 1.3, x, 0.05, z + 0.5, 0);
    }
    hot.box('#ff5a1f', w * 2, 0.12, 1.06, x, 0.1, z + 0.5, 0);
    hot.box('#ffb02e', w * 0.9, 0.12, 1.06, x + Math.sin(z * 0.8) * 0.5, 0.12, z + 0.5, 0);
  }
  hot.cyl('#ff5a1f', 3.2, 3.2, 0.3, 0, 20.4, 0, 0, 20);
  hot.cyl('#ffb02e', 2.1, 2.1, 0.3, 0, 20.5, 0, 0, 16);
  for (let z = FORD[0]; z < FORD[1]; z++) {
    g.box(z % 2 ? '#e6c48f' : '#d9b47f', 7, 0.3, 1.04, river(z + 0.5)[0], 0.06, z + 0.5, 0);
  }
  fix(m, -3, 18, -3, 7, 2, 7);
  const r = rng(4),
    lumps = [];
  for (let i = 0; i < 9; i++) {
    // one of them is a bath toy having a bad day
    const o = i == 4 ? thing('extra_duck', '', false) : thing('landmarks_crust', '', false);
    if (i == 4) {
      const f = thing('extra_flame', '', false);
      f.position.set(0, 0.45, -0.15);
      f.scale.setScalar(0.7);
      o.add(f);
    } else {
      o.scale.setScalar(i % 2 ? 1.4 : 1.1);
    }
    m.root.add(o);
    lumps.push([o, i / 9, (r() - 0.5) * 1.6]);
  }

  for (const [x, z, h, l] of [
    [-50, -50, 7, 1],
    [50, -48, 6, 4],
    [49, 50, 7, 0],
    [-50, 47, 6, 2],
    [50, 8, 6.4, 3],
    [-7, 49, 6, 5],
    [3, -50, 6.6, 2],
  ]) {
    palm(b, m, x, z, h, l);
  }
  for (const [x, z] of [
    [-13, 31],
    [17, 34],
    [-27, -23],
    [19, -34],
    [-47, 27],
    [47, -8],
  ]) {
    pad(b, m, x, 0, z, 29);
  }
  pad(b, m, -38, 0, -28, 27);
  for (const [x, z] of [
    [-27.5, -31],
    [22.5, -20.5],
    [-8.5, 28.5],
    [8.5, 28.5],
  ]) {
    b.thing('common_torch', x, 0, z, Math.atan2(-x, -z));
    m.posts.push({ x, z, r: 0.14, h: 3.2 });
  }
  // a face cut into the mountain, over the gate: two eyes that glow
  b.thing('landmarks_gate', 0.5, 9, 11.8);
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true), hot.mesh(fire));

  // once in a while the laser fires over everybody's head. The same moment on every page
  // it hums while it fills up, then zaps, both from the gun
  let stage = 0;
  m.tick = (t) => {
    const c = G.time % 24,
      on = c > 20 && c < 22.5;
    let now;
    if (on) {
      now = 2;
    } else if (c > 18.5 && c <= 20) {
      now = 1;
    } else {
      now = 0;
    }

    if (now != stage && G.mode != 'menu' && G.phase == 'play') {
      stage = now;
      if (now) {
        G.audio?.play?.(now == 1 ? 'orbital_charge' : 'zap', {
          own: true,
          vol: now == 1 ? 0.35 : 0.45,
          pitch: now == 1 ? 1 : 0.5,
        });
      }
    }
    laser.rotation.y = 0.75 + Math.sin(t * 0.22) * 0.9;
    laser.rotation.x = -0.06;
    beam.visible = on;
    beam.scale.set(1 + Math.sin(t * 40) * 0.25, 1 + Math.sin(t * 40) * 0.25, 1);
    m.smoke.forEach((o, i) => {
      const k = (t * 0.1 + i / 5) % 1;
      o.position.set(Math.sin(i * 2 + t * 0.2) * k * 5, 21 + k * 17, Math.cos(i * 3) * k * 4);
      o.scale.setScalar(0.35 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.15 * (k > 0.9 ? 10 - k * 10 : 1) + 0.001);
    });
    for (const [o, k, dx] of lumps) {
      const z = 5 + ((t * 0.03 + k) % 1) * 46,
        q = river(z);
      o.position.set((q ? q[0] : 0) + dx, 0.22 + Math.sin(t * 2 + k * 9) * 0.05, z);
      o.rotation.y = t * 0.3 + k * 6;
    }
  };

  m.labels.push(
    { t: 'KEEP OUT', c: '#ff8ac0', x: -35, y: 5.5, z: -31.96, w: 5 },
    { t: 'BOSS ONLY', c: YEL, x: -29.96, y: 5.5, z: -35, w: 4, ry: Math.PI / 2 },
    { t: 'SPA', c: '#7deaff', x: 23.96, y: 4.6, z: 34.5, w: 4, ry: -Math.PI / 2 },
  );
  m.spawns = [
    [-48, 0, -49],
    [-24, 0, -45],
    [4, 0, -44],
    [48, 0, -46],
    [48, 0, -24],
    [49, 0, 19],
    [46, 0, 43],
    [17, 0, 42],
    [-12, 0, 42],
    [-47, 0, 43],
    [-48, 0, 8],
    [-46, 0, -20],
    [32, 0, 12],
    [-14, 0, 22],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [-28, 0, -17],
    [-36, 6, -36],
    [33.5, 1, -28.5],
    [35, 6, 26],
    [8, 7, -23],
    [30, 0, -10],
    [-32, 0, -10],
    [9.5, 0, 31],
    [-26, 0, 42],
    [39, 0, 18],
    [4, 0, 45],
  ].map((p) => V(...p));
  m.spots = {
    banana: V(0, 7, -7.5),
    buggy: spot(-27, 0, 1, Math.PI / 2),
    buggy2: spot(32, 0, -4, Math.PI / 2),
    tank: spot(16, 0, -22, 2.4),
    chopper: spot(-43, 0, -5, 0),
    power: [
      [37, 22, -33],
      [37, 12, -33],
      [-41, 6, -34],
      [0, 20, 0],
      [-36, 7, 7.5],
      [-19, 7, 21.5],
      [-38, 7, 33.5],
      [-21, 13, 22],
      [27, 6, 33],
      [44, 4, 1],
      [6, 7, 5.5],
      [29.5, 1, -28.5],
      [-46, 0, 14],
      [15, 0, -40],
    ].map((p) => V(...p)),
  };
  // things that react, see js/world/props.js
  m.props = [
    { k: 'barrel', x: -28, z: -30 },
    { k: 'barrel', x: 27, z: -24.2 },
    { k: 'barrel', x: -18.2, z: 32 },
    { k: 'barrel', x: -39, z: 6 },
    { k: 'cone', x: 22.2, z: -36 },
    { k: 'cone', x: 30.4, z: -23.4 },
    { k: 'gas', x: -34, z: -31.2 },
    { k: 'gas', x: 14.8, z: 36.8 },
    { k: 'gas', x: 35.8, z: -40.6 },
    { k: 'glass', x: -27.4, z: -40 },
    { k: 'tire', x: -20, z: -20 },
    { k: 'trash', x: 36, z: 23.2 },
    { k: 'trash', x: -28, z: -12.2 },
    { k: 'vend', x: 23, z: 28 },
    { k: 'vend', x: -42, z: -34 },
  ];
  return m;
}

export const duel = () =>
  arena({
    kind: 'island1v1',
    sky: SKY,
    hemi: HEMI,
    skin: {
      wall: ['#8a5cb0', '#4f9e6a'],
      shield: ['#d9304f', '#6a5acb'],
      pane: ['#ff8a1e', '#2f9e57'],
      tower: ['#67558a', '#3b8f6a'],
      low: ['#8b84a0', '#9c95b0'],
      glass: ['#ffb02e', '#8ff0ff'],
    },
    mid: ['#67558a', '#ff8a3c', '#ffb02e'],
    tiles: ['#d8b98a', '#e0a884', '#a8c98a', '#3a2f4f', '#ff8a3c'],
    cover(both, hole, capped, S) {
      // stone heads and pipes
      both(-14, 0, 9, 5, 5, 2, (i, j) => {
        if (j == 4) {
          return CREAM;
        }
        if (j == 3 && i % 2) {
          return YEL;
        }
        if (j == 1 && i > 0 && i < 4) {
          return INK;
        }
        return S.tower;
      });
      both(-3, 0, 9, 4, 2, 1, capped(S.low, 1));
      both(5, 0, 8, 2, 5, 2, capped(S.tower, 4));
      both(9, 0, 11, 3, 2, 1, capped(S.low, 1));
      both(11, 0, 2, 1, 4, 8, capped(S.pane, 3));
      hole(11, 1, 5, 1, 2, 2);
      both(6, 0, 5, 3, 2, 1, S.low);
      both(-15, 0, 0, 4, 2, 1, capped(S.low, 1));
      both(-12, 0, 4, 1, 3, 2, capped(S.pane, 2));
      both(-10, 0, 15, 2, 2, 2, capped(S.low, 1));
    },
    out(m, b, twice) {
      const none = { posts: [] };
      for (const [x, z, h, a] of [
        [-20, 11, 12.5, 1],
        [20.5, 3, 13.5, 4],
      ]) {
        palm(b, none, x, z, h, a);
        palm(b, none, -x, -z, h, a + Math.PI);
      }
      twice((s) => {
        // the mountain behind each end
        for (let i = 0; i < 7; i++) {
          b.cyl(ROCK[i % 3], 11 - i * 1.45 - 1.4, 11 - i * 1.45, 3, s * 4, i * 3, s * 34, 0.1, 9);
        }
        b.cyl('#ff5a1f', 1.9, 1.9, 0.5, s * 4, 20, s * 34, 0, 12);
        b.thing('landmarks_puff', s * 5, 24, s * 34, 0, 2, '#fff6e6');
        b.thing('landmarks_puff', s * 7.5, 28, s * 34.5, 2, 2.7, '#e8d8ea');
        for (let i = 0; i < 3; i++) {
          b.box(
            i % 2 ? '#ffb02e' : '#ff5a1f',
            1.3,
            5.6,
            0.6,
            s * 4 + (i - 1) * 2.4,
            15.5 - i,
            s * 29.4 - s * (i * 0.5),
            0.05,
            [s * -0.5, 0, 0],
          );
        }
      });
    },
  });
