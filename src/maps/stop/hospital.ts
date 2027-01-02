// Hospital: three floors, the front torn open where the rescue helicopter flew into it. Bone white, theatre teal and red
import { Plan, Batch, rise, tidy, mats, CREAM } from '../../world/build.ts';
import { STEEL, IRON, frame, word, tube, flat, disc, weed, skeleton } from './kit.ts';

const WHITE = '#fff1ee',
  TEAL = '#46a6a6',
  DEEP = '#2f6f73',
  BLOOD = '#d8404f',
  DARK = '#33405c',
  PANE = '#5f79ab';
const TAR = '#565b74',
  TILE = '#b9d6cc',
  NEON = '#ff4256',
  TUBE = '#dffff4';
// the walls of the house: x0..x1, z0..z1 are their outer cells. A floor every 5, the roof is walked on at 15
const X0 = 66,
  X1 = 85,
  Z0 = 66,
  Z1 = 81;

const cut = (s, x, y, z, w, h, d) => {
  for (let j = 0; j < h; j++) {
    for (let k = 0; k < d; k++) {
      for (let i = 0; i < w; i++) {
        s.del(x + i, y + j, z + k);
      }
    }
  }
};
const floorIn = (i, j, k) => ((i + k) & 1 ? '#a9c9c2' : '#c3dcd4');

function house() {
  const s = new Plan('hospital');
  for (let y = 0; y <= 15; y++) {
    for (let z = Z0; z <= Z1; z++) {
      for (let x = X0; x <= X1; x++) {
        const ex = x == X0 || x == X1,
          ez = z == Z0 || z == Z1;
        if (!ex && !ez) {
          continue;
        }
        const c = ex ? z - Z0 : x - X0,
          end = ex && ez;
        const glass = !end && y < 15 && (y % 5 == 1 || y % 5 == 2) && (c % 4 == 1 || c % 4 == 2);
        let colour;
        if (y == 15) {
          colour = WHITE;
        } else if (glass) {
          colour = PANE;
        } else if (y % 5 == 4) {
          colour = TEAL;
        } else {
          colour = WHITE;
        }
        s.set(x, y, z, colour, { glass: glass ? 1 : 0 });
      }
    }
  }
  for (const y of [4, 9, 14]) {
    s.fill(
      X0 + 1,
      y,
      Z0 + 1,
      X1 - X0 - 1,
      1,
      Z1 - Z0 - 1,
      y == 14 ? (i, j, k) => ((i + k) & 1 ? '#8f98ac' : '#98a1b4') : floorIn,
    );
  }
  // the red cross on the west side, in the wall itself
  for (const [z, y, d, h] of [
    [71, 10, 6, 2],
    [73, 8, 2, 6],
  ]) {
    s.fill(X0, y, z, 1, h, d, BLOOD);
  }

  // ---------- ground floor: lobby in front, stairs and the theatre behind
  s.fill(X0 + 1, 0, 74, X1 - X0 - 1, 4, 1, (i, j) => (j == 1 ? TEAL : WHITE));
  s.fill(76, 0, 75, 1, 4, 6, (i, j) => (j == 1 ? TEAL : WHITE));
  cut(s, 70, 0, 74, 5, 4, 1);
  cut(s, 80, 0, 74, 4, 4, 1);
  cut(s, 76, 0, 75, 1, 4, 3);
  cut(s, 72, 0, Z0, 8, 4, 1); // the front doors
  cut(s, X0, 0, 69, 1, 4, 5); // ambulances unload here
  cut(s, X1, 0, 69, 1, 4, 4);
  cut(s, 73, 0, Z1, 3, 4, 1);
  // doors to the fire escape
  cut(s, 74, 5, Z1, 3, 3, 1);
  cut(s, 82, 10, Z1, 3, 3, 1);
  // the stairs and their holes
  for (const [x, y, dir] of [
    [69, 0, 'e'],
    [78, 5, 'w'],
    [69, 10, 'e'],
  ] as [number, number, string][]) {
    cut(s, x, y + 4, 78, 5, 1, 3);
    rise(s, x, y, 78, 5, 3, dir, 1, (i) => (i % 2 ? '#7e8aa6' : '#95a1bb'));
  }
  // the parapet is open where one comes up
  cut(s, 82, 15, Z1, 3, 1, 1);
  cut(s, X1, 15, 72, 1, 1, 3);

  // ---------- torn open: lowest and highest block gone in each column of the front
  const torn = {
    70: [11, 13],
    71: [7, 15],
    72: [5, 15],
    73: [5, 15],
    74: [5, 15],
    75: [6, 15],
    76: [5, 15],
    77: [5, 15],
    78: [5, 15],
    79: [7, 15],
    80: [11, 15],
    81: [14, 15],
  };
  for (const x in torn) {
    const [lo, hi] = torn[x];
    cut(s, +x, lo, Z0, 1, hi - lo + 1, 1);
  }
  cut(s, 73, 9, 67, 5, 1, 1);
  cut(s, 74, 9, 68, 2, 1, 1);
  cut(s, 71, 14, 67, 5, 1, 4);
  cut(s, 72, 14, 71, 3, 1, 1);
  cut(s, 76, 14, 67, 3, 1, 2);

  // ---------- the fire escape at the back: up to both wards
  const iron = (i) => (i % 2 ? STEEL : '#a4a9bd');
  rise(s, 68, 0, 82, 5, 2, 'e', 1, iron);
  s.fill(73, 4, 82, 4, 1, 2, iron);
  rise(s, 77, 5, 82, 5, 2, 'e', 1, iron);
  s.fill(82, 9, 82, 3, 1, 2, iron);
  for (const x of [76, 84]) {
    s.fill(x, 0, 83, 1, x < 80 ? 4 : 9, 1, STEEL);
  }

  // ---------- the porch the ambulances drive under
  s.fill(71, 4, 63, 11, 1, 3, (i, j, k) => (k == 0 || i == 0 || i == 10 ? BLOOD : WHITE));
  for (const x of [71, 81]) {
    s.fill(x, 0, 63, 1, 4, 1, (i, j) => (j == 3 ? BLOOD : STEEL));
  }
  tidy(s);
  return s;
}

// two ambulances and the truck that takes away those who did not make it
function cars() {
  const s = new Plan('hospital cars'),
    body = (i, j) => (j == 1 ? BLOOD : WHITE);
  // along x, the cab to the west
  s.fill(56, 0, 68, 4, 3, 3, body);
  s.fill(54, 0, 68, 2, 2, 3, WHITE);
  s.fill(54, 1, 68, 1, 1, 3, DARK, { glass: 1 });
  // along z, the cab to the north
  s.fill(68, 0, 53, 3, 3, 4, body);
  s.fill(68, 0, 51, 3, 2, 2, WHITE);
  s.fill(68, 1, 51, 3, 1, 1, DARK, { glass: 1 });
  // the truck: its back is open
  s.fill(51, 0, 82, 2, 3, 4, (i, j) => (j == 2 ? WHITE : DEEP));
  s.fill(51, 1, 82, 1, 1, 4, DARK, { glass: 1 });
  s.fill(53, 0, 82, 5, 1, 4, IRON);
  for (const z of [82, 85]) {
    s.fill(53, 1, z, 5, 1, 1, DEEP);
  }
  return s;
}

// ---------- small things, all drawn around their own feet
// on an axle along z
const wheels = (b, x, y, z, r) => b.thing('shared_wheel', x, y + r * 1.16, z, Math.PI / 2, r * 1.45);
function wheelchair(b, x, y, z) {
  for (const q of [-0.56, 0.56]) {
    wheels(b, x, y, z + q, 0.42);
  }
  b.box(DARK, 0.7, 0.12, 0.7, x, y + 0.62, z, 0.03);
  b.box(DARK, 0.12, 0.75, 0.7, x - 0.38, y + 1.04, z, 0.03);
  for (const q of [-0.3, 0.3]) {
    b.beam(STEEL, 0.03, [x + 0.35, y + 0.62, z + q], [x + 0.55, y + 0.12, z + q], 0, 4);
    b.beam(STEEL, 0.03, [x - 0.4, y + 1.35, z + q], [x - 0.7, y + 1.4, z + q], 0, 4);
  }
}
function drip(b, x, y, z, c) {
  b.cyl(IRON, 0.3, 0.34, 0.1, x, y + 0.05, z, 0, 8);
  b.beam(STEEL, 0.035, [x, y, z], [x, y + 2.3, z], 0.02, 5);
  b.beam(STEEL, 0.025, [x - 0.28, y + 2.25, z], [x + 0.28, y + 2.25, z], 0, 4);
  b.box(c, 0.24, 0.36, 0.1, x + 0.24, y + 1.95, z, 0.025);
  b.beam(c, 0.012, [x + 0.24, y + 1.8, z], [x + 0.5, y + 0.9, z + 0.15], 0, 3);
}
// d: which way the feet point along x. who: somebody is still in it
function bed(b, x, y, z, d, who) {
  b.thing('shared_bed', x, y, z, (d * Math.PI) / 2, 0.75, who ? TEAL : DEEP);
  if (!who) {
    return;
  }
  b.ball('#a8c98a', 0.26, x - d * 0.8, y + 1.1, z, 0.03, 1, 9);
  b.ball(TEAL, 0.45, x + d * 0.15, y + 0.7, z, 0, 0.55, 9);
  for (const v of [-0.2, 0.2]) {
    b.ball('#a8c98a', 0.13, x + d * 0.95, y + 0.82, z + v, 0.025, 1.2, 7);
  }
}
// a privacy curtain on its rail, along x
function curtain(b, x, y, z, w) {
  b.thing('extra_curtain', x + w / 2, y, z - 0.48, 0, 0.72, TEAL);
  for (const u of [0, w]) {
    b.beam(STEEL, 0.04, [x + u, y, z], [x + u, y + 2.6, z], 0.02, 5);
  }
}
// somebody zipped up, lying along x with the head to the west
function bag(b, x, y, z, c = '#4a5568') {
  const lie = [0, 0, Math.PI / 2];
  b.ball(c, 0.3, x - 0.78, y + 0.3, z, 0.04, 0.95, 10);
  b.cyl(c, 0.4, 0.36, 0.75, x - 0.25, y + 0.34, z, 0.04, 10, lie);
  b.cyl(c, 0.36, 0.22, 0.8, x + 0.5, y + 0.3, z, 0.04, 10, lie);
  b.ball(c, 0.22, x + 0.92, y + 0.36, z, 0.04, 1.25, 8);
  b.box(CREAM, 1.4, 0.03, 0.05, x - 0.05, y + 0.73, z, 0, [0, 0, -0.045]);
  b.box('#ffcb1f', 0.22, 0.16, 0.03, x + 1.05, y + 0.45, z + 0.22, 0.015, [0.3, 0, 0.25]);
}

export default {
  at: 'se',
  name: 'Hospital',
  wave: 16,
  sign: NEON,
  skin: ['#dbe6df', '#c2d8d1'],
  kinds: ['nurse', 'surgeon', 'patient'],
  // a heartbeat runs along the top of the wall, every third stretch has given up
  top(b, x, l, n) {
    b.box(TEAL, l, 0.16, 0.96, x, 3.02, 0, 0.03);
    const a = x - l / 2,
      beat =
        n % 3 != 2 && l > 2.5
          ? [
              [-0.9, 0],
              [-0.6, 0.25],
              [-0.35, 0],
              [-0.15, -0.3],
              [0.1, 1.15],
              [0.35, -0.35],
              [0.55, 0],
              [0.85, 0.3],
              [1.1, 0],
            ]
          : [];
    tube(b, BLOOD, [[a, 3.5], ...beat.map(([u, v]) => [x + u, 3.5 + v]), [a + l, 3.5]], 0.07);
    b.beam(IRON, 0.05, [a + 0.2, 3.1, 0], [a + 0.2, 3.5, 0], 0, 4);
  },
  spawns: [
    [70, 47, 'hole'],
    [88.5, 52, 'gap'],
    [89, 74, 'gap'],
    [88, 88, 'hole'],
    [68, 88.5, 'hole'],
    [47.5, 90, 'gap'],
    [49.5, 68.5, 'bus'],
  ],
  crates: [
    [83.5, 69.5, 15],
    [73, 69.5, 10],
    [69.5, 55.5, 3],
    [47.5, 85.5],
    [89, 85],
  ],
  power: [
    [69, 69.5],
    [83, 76.5],
    [72.5, 73, 5],
    [80.5, 72.5, 10],
    [84, 78.5, 15],
    [50, 53],
    [61, 89.5],
    [89, 62],
  ],
  players: [
    [55, 55],
    [75, 56],
    [54, 76],
    [76, 88],
  ],
  props: [
    { k: 'gas', x: 62, z: 71.8 },
    { k: 'gas', x: 72.2, z: 53 },
    { k: 'gas', x: 83.8, z: 79.8 },
    { k: 'vend', x: 83.7, z: 67.9 },
    { k: 'barrel', x: 87.2, z: 81 },
    { k: 'barrel', x: 61, z: 86 },
    { k: 'cone', x: 66.5, z: 55 },
    { k: 'cone', x: 72.6, z: 58.4 },
    { k: 'cone', x: 62, z: 66 },
    { k: 'trash', x: 64.8, z: 75.6 },
    { k: 'hydrant', x: 86.5, z: 47.5 },
    { k: 'glass', x: 75, z: 69 },
  ],
  plans() {
    return [house(), cars()];
  },
  dress({ b, g, lights, glow, root, r, post, hang, group, neon, odd, lamp }) {
    const made = (draw, mat = mats.decor) => {
      const k = new Batch();
      draw(k);
      return k.mesh(mat, mat == mats.decor);
    };
    // words in lights on a dark board, looking to ry
    const board = (x, y, z, ry, text, u, c) => {
      const back = new Batch().box(DARK, u * (text.length * 3 - 1) + 0.5, u * 6, 0.16, 0, 0, 0, 0.04),
        letters = new Batch();
      word(letters, letters, text, 0, 0, u, c);
      const o = group(x, y, z, back.mesh(mats.decor), letters.mesh(glow));
      o.rotation.y = ry;
      root.add(o);
    };
    // what stands on the blocks of the house, and goes with them
    const on = (hold, draw, mat?) => hang(made(draw, mat), hold);

    // ---------- the ground
    flat(g, TAR, 43, 17.6, 69.5, 54.4, 0.026);
    flat(g, TAR, 18, 30, 56.5, 78, 0.03);
    flat(g, TILE, 20, 3, 76, 64.6, 0.036);
    // where the ambulances stop, hatched red, and the way in
    for (const [x, z, w, d] of [
      [57.5, 65.6, 10, 0.22],
      [57.5, 73.4, 10, 0.22],
      [52.6, 69.5, 0.22, 7.6],
    ]) {
      flat(g, CREAM, w, d, x, z, 0.044);
    }
    for (let i = 0; i < 7; i++) {
      flat(g, BLOOD, 0.35, 2.4, 53.8 + i * 1.35, 72, 0.05, 0.7);
    }
    for (const [w, d] of [
      [5.4, 1.8],
      [1.8, 5.4],
    ]) {
      flat(g, CREAM, w + 0.5, d + 0.5, 58.5, 58, w > d ? 0.056 : 0.061);
    }
    flat(g, BLOOD, 5.4, 1.8, 58.5, 58, 0.066);
    flat(g, BLOOD, 1.8, 5.4, 58.5, 58, 0.071);
    for (let i = 0; i < 4; i++) {
      for (const q of [-1, 1]) {
        flat(g, '#ffc23d', 1.6, 0.35, 75.5 + q * 0.58, 51 + i * 3, 0.044 + (q > 0 ? 0.005 : 0), q * 0.7);
      }
    }
    // the floor inside
    flat(g, TILE, 18, 14, 76, 74, 0.03);
    for (let x = 0; x < 18; x += 2) {
      for (let z = 0; z < 14; z += 2) {
        if ((x + z) % 4 == 0) {
          flat(g, '#e4efe6', 2, 2, 68 + x, 68 + z, 0.036);
        }
      }
    }
    for (let i = 0; i < 26; i++) {
      weed(b, 46 + r() * 45, i % 2 ? 90.6 + r() : 45.8 + r(), r, 0.9);
    }
    for (const [x, z, q] of [
      [62.5, 63, 1],
      [78, 60.5, 0.6],
      [66.8, 71.8, 0.8],
      [81, 76.4, 1.1],
      [59.8, 85, 0.7],
    ]) {
      disc(g, '#8e2f42', q, x, z, 0.078, 9);
      for (let i = 0; i < 4; i++) {
        disc(
          g,
          '#8e2f42',
          q * 0.22,
          x + Math.cos(i * 1.9 + x) * q * 1.4,
          z + Math.sin(i * 1.9 + x) * q * 1.4,
          0.083 + i * 0.004,
          7,
        );
      }
    }

    // ---------- the red cross on the roof, turned so that all four gates see it
    const cross = new Batch(),
      lit = new Batch(),
      half = new Batch(),
      C = 6.2;
    for (const u of [-1.7, 1.7]) {
      cross.beam(IRON, 0.18, [u, 0, 0], [u * 0.5, C - 1, 0], 0.05, 6);
    }
    cross.beam(IRON, 0.08, [-1.4, 1, 0], [1, 3.6, 0], 0.02, 5);
    cross.beam(IRON, 0.08, [1.4, 1, 0], [-1, 3.6, 0], 0.02, 5);
    cross.box(CREAM, 7, 2.6, 0.34, 0, C, 0, 0.09);
    cross.box(CREAM, 2.6, 7, 0.3, 0, C, 0, 0.09);
    const arm = [
      [-3.2, -1],
      [-1, -1],
      [-1, -3.2],
      [1, -3.2],
      [1, -1],
      [3.2, -1],
      [3.2, 1],
      [1, 1],
      [1, 3.2],
      [-1, 3.2],
      [-1, 1],
      [-3.2, 1],
      [-3.2, -1],
    ].map(([x, y]) => [x, y + C]);
    for (const s of [-1, 1]) {
      lit.box(NEON, 5.8, 1.4, 0.06, 0, C, s * 0.2, 0);
      for (const v of [-1, 1]) {
        lit.box(NEON, 1.4, 2.2, 0.06, 0, C + v * 1.8, s * 0.2, 0);
      }
      tube(half, '#ffd9d0', arm, 0.09, s * 0.3);
    }
    const mast = group(68.4, 15, 68.4, cross.mesh(mats.decor, true), lit.mesh(glow), odd(half.mesh(glow), 5));
    mast.rotation.y = -Math.PI * 0.75;
    hang(mast, [
      [66, 14, 66],
      [67, 14, 68],
      [68, 14, 67],
      [69, 14, 69],
    ]);

    // ---------- ER over the porch
    const er = group(
      76.5,
      6,
      62.9,
      ...neon(
        2,
        1.15,
        (a, off) => {
          word(a, off, 'ER', 0, 0, 0.44, NEON, 1);
          frame(a, TUBE, 1.75, 0.98);
        },
        12,
      ),
    );
    er.rotation.y = Math.PI;
    hang(er, [
      [74, 4, 63],
      [79, 4, 63],
    ]);
    on(
      [
        [72, 4, 64],
        [80, 4, 64],
      ],
      (k) => {
        for (let x = 72.5; x < 81; x += 2) {
          k.ball('#fff2c0', 0.17, x, 3.9, 64.5, 0, 0.6, 7);
        }
      },
      glow,
    );

    // ---------- the helicopter that did it. Its tail still sticks out of the top ward, the rotor still turns
    on(
      [
        [75, 9, 70],
        [76, 9, 70],
        [74, 9, 71],
      ],
      (k) => {
        // the cabin, on its side in the ward
        k.ball(WHITE, 1.5, 76, 11.35, 70.8, 0.08, 0.78, 16);
        k.ball(DARK, 1.05, 74.95, 11.55, 70.35, 0.05, 0.8, 12);
        k.box(BLOOD, 1.1, 0.36, 0.1, 76.35, 11.5, 69.36, 0.02);
        k.box(BLOOD, 0.36, 1.1, 0.1, 76.35, 11.5, 69.34, 0.02);
        // the skids it should have landed on
        for (const z of [69.8, 71.8]) {
          k.beam(IRON, 0.09, [74.4, 10.1, z], [77.4, 10.1, z], 0.03, 6);
          for (const x of [75.2, 76.6]) {
            k.beam(IRON, 0.06, [x, 10.1, z], [x, 10.7, 70.8], 0.02, 5);
          }
        }
        k.beam(BLOOD, 0.45, [76.4, 11.6, 70], [78.6, 13, 63.4], 0.06, 9);
        k.beam(CREAM, 0.47, [77.5, 12.25, 66.8], [77.9, 12.5, 65.6], 0.02, 9);
        k.box(WHITE, 0.16, 1.7, 0.9, 78.6, 13.6, 63.4, 0.05, [-0.15, -0.3, 0]);
        k.box(WHITE, 1.8, 0.12, 0.6, 78.2, 12.7, 64.6, 0.04, [0, -0.3, 0.1]);
        k.cyl(IRON, 0.22, 0.22, 0.7, 75.8, 12.6, 70.8, 0.03, 8);
        k.box(IRON, 3.2, 0.08, 0.3, 74.6, 12.98, 70.4, 0.03, [0, 0.35, 0.1]);
      },
    );
    const rotor = group(
      78.9,
      13.2,
      63.3,
      made((k) => {
        for (const a of [0, Math.PI / 2]) {
          k.box(IRON, 0.1, 3.6, 0.3, 0, 0, 0, 0.04, [a, 0, 0]);
          for (const q of [-1.6, 1.6]) {
            k.box(BLOOD, 0.12, 0.45, 0.32, 0, Math.cos(a) * q, Math.sin(a) * q, 0, [a, 0, 0]);
          }
        }
        k.ball(CREAM, 0.24, 0.08, 0, 0, 0.02, 1, 7);
      }),
    );
    hang(rotor, [
      [75, 9, 70],
      [76, 9, 70],
    ]);
    // one main blade came down in the yard and stuck there
    b.beam(IRON, 0.22, [84.4, -0.2, 58], [82.6, 6.4, 56.4], 0.05, 5);
    b.beam(CREAM, 0.24, [82.9, 5.4, 56.65], [82.6, 6.4, 56.4], 0.02, 5);
    post(84.2, 57.8, 0.45, 2.5);
    // and what it knocked out of the wall
    for (let i = 0; i < 26; i++) {
      const x = 70 + r() * 13,
        z = 58.6 + r() * 3.6,
        s = 0.15 + r() * 0.35;
      b.box(i % 3 ? WHITE : TEAL, s * 1.6, s, s, x, s * 0.4, z, 0.03, [r() * 0.5, r() * 6, r() * 0.5]);
    }

    // ---------- the helipad
    on(
      [
        [75, 14, 72],
        [82, 14, 72],
        [82, 14, 78],
        [77, 14, 78],
      ],
      (k) => {
        k.cyl('#ffc23d', 4.9, 4.9, 0.03, 79.5, 15.015, 74, 0, 32);
        k.cyl(DARK, 4.45, 4.45, 0.03, 79.5, 15.025, 74, 0, 32);
        for (const u of [-1.35, 1.35]) {
          k.box(CREAM, 0.7, 0.03, 4.2, 79.5 + u, 15.045, 74, 0);
        }
        k.box(CREAM, 2, 0.03, 0.7, 79.5, 15.046, 74, 0);
      },
    );
    on(
      [
        [75, 14, 72],
        [82, 14, 78],
      ],
      (k) => {
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6 + 0.26;
          k.ball(
            i % 2 ? '#a6ff5c' : '#ffd27a',
            0.16,
            79.5 + Math.cos(a) * 4.7,
            15.14,
            74 + Math.sin(a) * 4.7,
            0,
            0.8,
            6,
          );
        }
      },
      glow,
    );
    on(
      [
        [84, 15, 81],
        [85, 14, 80],
      ],
      (k) => {
        k.beam(IRON, 0.09, [85.4, 15, 81.4], [85.4, 18.6, 81.4], 0.03, 6);
        for (let i = 0; i < 4; i++) {
          k.cyl(
            i % 2 ? CREAM : BLOOD,
            0.42 - i * 0.07,
            0.35 - i * 0.07,
            0.55,
            85.4 - 0.35 - i * 0.55,
            18.5 - i * 0.1,
            81.4,
            0.03,
            9,
            [0, 0, Math.PI / 2 - 0.18],
          );
        }
      },
    );

    // ---------- the lobby: the queue that never moved
    for (let i = 0; i < 3; i++) {
      const x = 76.6 + i * 1.05;
      b.thing('shared_chair', x, 0, 72.9, Math.PI, 1, BLOOD);
      post(x, 73, 0.5, 1.3);
    }
    const q = skeleton(b, 77.65, 0.78, 72.65, Math.PI, {
      lean: -0.08,
      legs: [
        [0.55, 0.05],
        [0.55, 0.05],
      ],
      arms: [
        [0.2, 0.15],
        [0.9, -0.1],
      ],
    });
    b.box(CREAM, 0.24, 0.16, 0.02, ...q.hands[0], 0.015, [-0.4, 0, 0.1]);
    board(77.7, 3.2, 73.82, Math.PI, '002', 0.18, '#a6ff5c');
    b.box(TEAL, 3.2, 1.15, 0.9, 69.6, 0.58, 72.2, 0.06);
    b.box(CREAM, 3.5, 0.14, 1.15, 69.6, 1.22, 72.2, 0.04);
    for (const x of [68.6, 69.6, 70.6]) {
      post(x, 72.2, 0.6, 1.3);
    }
    b.box(DARK, 0.8, 0.55, 0.1, 69, 1.62, 72.4, 0.03);
    lights.box('#7dffd0', 0.68, 0.43, 0.02, 69, 1.62, 72.34, 0);
    b.ball('#ffc23d', 0.17, 70.5, 1.42, 72, 0.025, 0.7, 8);
    drip(b, 79.7, 0, 73.2, '#a6ff5c');

    // ---------- the theatre: table, lamp, and the picture that explains the patient
    const T = [80.5, 77.4];
    b.cyl(IRON, 0.3, 0.45, 0.8, T[0], 0.4, T[1], 0.04, 10);
    b.box(STEEL, 2.8, 0.18, 1.2, T[0], 0.88, T[1], 0.04);
    post(T[0] - 0.7, T[1], 0.6, 1.3);
    post(T[0] + 0.7, T[1], 0.6, 1.3);
    b.box(TEAL, 2.2, 0.3, 1.24, T[0] + 0.2, 1.1, T[1], 0.04);
    b.ball('#a8c98a', 0.3, T[0] - 1.15, 1.28, T[1], 0.035, 1, 10);
    b.ball(TEAL, 0.52, T[0] + 0.15, 1.2, T[1], 0.03, 0.7, 10);
    b.box(STEEL, 0.9, 0.08, 0.7, 78.5, 1.05, 79.6, 0.03);
    b.beam(STEEL, 0.05, [78.5, 0, 79.6], [78.5, 1, 79.6], 0.02, 5);
    b.beam(STEEL, 0.04, [78.2, 1.12, 79.4], [78.9, 1.14, 79.7], 0.015, 5);
    b.box('#ff8a3c', 0.5, 0.14, 0.18, 78.5, 1.16, 79.85, 0.02);
    drip(b, 82.7, 0, 78.6, NEON);
    on(
      [
        [80, 4, 77],
        [81, 4, 77],
      ],
      (k) => {
        k.beam(IRON, 0.08, [T[0], 4, T[1]], [T[0], 3.4, T[1]], 0.02, 5);
        k.cyl(CREAM, 0.35, 1.05, 0.35, T[0], 3.25, T[1], 0.05, 14);
      },
    );
    on(
      [
        [80, 4, 77],
        [81, 4, 77],
      ],
      (k) => {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.256;
          k.ball(
            '#fffbe0',
            0.2,
            T[0] + (i ? Math.cos(a) * 0.6 : 0),
            3.07,
            T[1] + (i ? Math.sin(a) * 0.6 : 0),
            0,
            0.4,
            8,
          );
        }
      },
      glow,
    );
    // x-ray on the east wall: ribs, and a banana
    b.box(DARK, 0.1, 1.9, 2.4, 84.93, 2, 78, 0.04);
    lights.box('#bfe9ff', 0.04, 1.65, 2.15, 84.87, 2, 78, 0);
    b.beam(DEEP, 0.05, [84.83, 1.3, 78], [84.83, 2.5, 78], 0, 5);
    b.ball(DEEP, 0.22, 84.84, 2.62, 78, 0, 1, 8);
    for (let i = 0; i < 4; i++) {
      for (const q of [-1, 1]) {
        b.beam(DEEP, 0.035, [84.82, 2.3 - i * 0.24, 78], [84.82, 2.18 - i * 0.24, 78 + q * 0.62], 0, 4);
      }
    }
    for (let i = 0; i < 5; i++) {
      b.beam(
        '#ffcb1f',
        0.09,
        [84.78, 1.5 - Math.sin((i / 5) * 3.14) * 0.25, 77.6 + i * 0.16],
        [84.78, 1.5 - Math.sin(((i + 1) / 5) * 3.14) * 0.25, 77.6 + (i + 1) * 0.16],
        0.015,
        6,
      );
    }

    // ---------- the two wards. Beds along the side walls, curtains between
    for (const [y, x, d, zs] of [
      [5, 68.4, 1, [69, 72.5]],
      [5, 83.6, -1, [69, 72.5, 76]],
      [10, 83.6, -1, [69, 72.5, 76]],
      [10, 68.4, 1, [76]],
    ] as [number, number, number, number[]][]) {
      const hold = zs.flatMap((z) => [
        [Math.floor(x), y - 1, Math.floor(z)],
        [Math.floor(x + d), y - 1, Math.floor(z)],
      ]);
      on(hold, (k) =>
        zs.forEach((z, i) => {
          bed(k, x, y, z, d, (i + y) % 2 == 0);
          curtain(k, d > 0 ? x - 1.3 : x - 1.1, y, z + 1.6, 2.4);
          drip(k, x - d * 0.9, y, z - 1.2, i % 2 ? '#ff6fa8' : '#a6ff5c');
        }),
      );
    }
    on([[79, 4, 70]], (k) => wheelchair(k, 79.5, 5, 70.5));
    on([[80, 9, 75]], (k) => {
      bed(k, 80, 10, 74.6, 1, false);
      wheelchair(k, 77.6, 10, 75.4);
    });
    // strip lights under every ceiling
    for (const y of [3.88, 8.88, 13.88]) {
      for (const x of [69, 82]) {
        on(
          [
            [x, y | 0, 69],
            [x, y | 0, 73],
          ],
          (k) => {
            for (const z of [69.5, 73]) {
              k.box(TUBE, 0.2, 0.08, 1.8, x + 0.5, y, z, 0);
            }
          },
          glow,
        );
      }
    }
    // rails of the fire escape
    on(
      [
        [73, 4, 83],
        [76, 4, 83],
        [82, 9, 83],
        [84, 9, 83],
      ],
      (k) => {
        for (const [a, c] of [
          [
            [68, 1],
            [73, 6],
          ],
          [
            [73, 6],
            [77, 6],
          ],
          [
            [77, 6],
            [82, 11],
          ],
          [
            [82, 11],
            [85, 11],
          ],
        ]) {
          k.beam(BLOOD, 0.06, [a[0], a[1], 83.9], [c[0], c[1], 83.9], 0.02, 5);
          k.beam(IRON, 0.05, [a[0], a[1] - 1, 83.9], [a[0], a[1], 83.9], 0, 4);
        }
      },
    );

    // ---------- the ambulances: wheels, crosses, open doors, lights that never stop
    const ambulance = (x, z, ry, hold) => {
      const body = new Batch(),
        red = new Batch(),
        blue = new Batch();
      for (const u of [-2.1, 1.9]) {
        for (const v of [-1.55, 1.55]) {
          wheels(body, u, 0, v, 0.535);
        }
      }
      for (const v of [-1.53, 1.53]) {
        body.box(CREAM, 1.5, 1.2, 0.04, 1, 1.9, v, 0);
        body.box(BLOOD, 1.05, 0.34, 0.04, 1, 1.9, v * 1.02, 0);
        body.box(BLOOD, 0.34, 1.05, 0.04, 1, 1.9, v * 1.03, 0);
      }
      for (const v of [-1, 1]) {
        body.ball('#fff0b0', 0.22, -3.03, 0.7, v, 0.03, 1, 8);
        body.box(WHITE, 1.3, 2.4, 0.12, 3.55, 1.65, v * 2, 0.04, [0, -v * 0.6, 0]);
        body.box(DARK, 0.6, 0.6, 0.14, 3.55, 2.1, v * 2, 0, [0, -v * 0.6, 0]);
      }
      body.box(STEEL, 0.25, 0.35, 3.1, -3.1, 0.3, 0, 0.03);
      body.box(IRON, 0.5, 0.16, 2.2, -2, 2.1, 0, 0.03);
      red.box(NEON, 0.42, 0.3, 0.9, -2, 2.34, -0.55, 0);
      blue.box('#4fb6ff', 0.42, 0.3, 0.9, -2, 2.34, 0.55, 0);
      const a = red.mesh(glow),
        c = blue.mesh(glow),
        o = group(x, 0, z, body.mesh(mats.decor, true), a, c);
      o.rotation.y = ry;
      hang(o, hold);
      return [a, c];
    };
    const blink = [
      ambulance(57, 69.5, 0, [
        [55, 0, 69],
        [58, 0, 69],
      ]),
      ambulance(69.5, 54, -Math.PI / 2, [
        [69, 0, 52],
        [69, 0, 55],
      ]),
    ];
    // a gurney that never made it in
    bed(b, 63.2, 0, 60.6, 1, false);
    post(62.5, 60.6, 0.6, 1.2);
    post(63.9, 60.6, 0.6, 1.2);

    // ---------- the truck and its load
    for (const x of [52, 56.5]) {
      for (const z of [81.85, 86.15]) {
        wheels(b, x, 0, z, 0.586);
      }
    }
    on(
      [
        [54, 0, 83],
        [56, 0, 84],
      ],
      (k) => {
        for (const [x, y, z] of [
          [54, 1, 83.4],
          [54, 1, 84.6],
          [54.1, 1.62, 84],
          [56.1, 1, 84.65],
        ]) {
          bag(k, x, y, z);
        }
        k.box(DARK, 0.08, 1, 3.6, 50.96, 1.2, 84, 0.02);
      },
    );
    // not everybody in there agrees: it turns on its feet and the head comes up
    const up = group(
      57.4,
      1,
      83.35,
      made((k) => bag(k, -1.12, 0, 0, '#5d6b80')),
    );
    hang(up, [
      [54, 0, 83],
      [56, 0, 83],
    ]);
    for (const [x, z, a] of [
      [59.6, 83.2, 0.4],
      [58.9, 87, -0.2],
    ]) {
      const k = group(
        x,
        0,
        z,
        made((q) => bag(q, 0, 0, 0)),
      );
      k.rotation.y = a;
      root.add(k);
      post(x, z, 0.55, 0.7);
    }
    board(55.5, 3.5, 86.15, 0, 'COLD', 0.17, '#5ff2ff');
    board(55.5, 3.5, 85.85, Math.PI, 'COLD', 0.17, '#5ff2ff');
    for (const u of [-1.4, 1.4]) {
      b.beam(IRON, 0.06, [55.5 + u, 1.9, 85.9], [55.5 + u, 3, 85.9], 0.02, 5);
    }

    // a wheelchair that goes for a roll on its own
    const roller = group(
      75.5,
      0,
      59.6,
      made((k) => wheelchair(k, 0, 0, 0)),
    );
    root.add(roller);
    // a stand with nobody on it
    drip(b, 65, 0, 60.4, '#a6ff5c');
    post(65, 60.4, 0.25, 2.4);

    for (const [x, z, a, bad] of [
      [52, 51.5, 0.8, 0],
      [63.5, 51, 1.2, 1],
      [89, 66, Math.PI, 0],
      [49, 73.5, 0.2, 0],
      [80, 90, -1.6, 1],
    ]) {
      lamp(x, z, a, bad, b);
    }

    return (t) => {
      rotor.children[0].rotation.x = t * 2.2;
      const x = Math.sin(t * 0.31);
      roller.position.x = 75.5 + x * 4.2;
      roller.rotation.y = x * 0.25;
      up.rotation.z = -Math.max(0, Math.sin(t * 0.55) - 0.75) * 3.2;
      const red = ((t * 3) | 0) % 2 == 0;
      for (const [a, c] of blink) {
        a.visible = red;
        c.visible = !red;
      }
    };
  },
};
