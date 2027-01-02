// Hospital: three floors, the front torn open where the rescue helicopter flew into it. Bone white, theatre teal and red
import { Euler, Quaternion, Vector3 } from 'three';
import { Plan, Batch, rise, tidy, mats, thing, CREAM } from '../../world/build.ts';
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
// it looks east
const wheelchair = (b, x, y, z) => b.thing('zpower_chair', x, y, z, Math.PI / 2);
const drip = (b, x, y, z, c) => b.thing('zpower_drip', x, y, z, 0, 1, c);
// d: which way the feet point along x. who: somebody is still in it
function bed(b, x, y, z, d, who) {
  b.thing('shared_bed', x, y, z, (d * Math.PI) / 2, 0.75, who ? TEAL : DEEP);
  if (who) {
    b.thing('zpower_patient', x, y + 0.68, z, (d * Math.PI) / 2, 0.95);
  }
}
// a privacy curtain on its rail, along x
const curtain = (b, x, y, z, w) => b.thing('extra_curtain', x + w / 2, y, z - 0.48, 0, 0.72, TEAL);
// somebody zipped up, lying along x with the head to the west
const bag = (b, x, y, z, c = '#4a5568') => b.thing('zpower_bag', x, y, z, 0, 1, c);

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
    const board = (x, y, z, ry, text, u, size, c) => {
      const back = new Batch().thing('common_sign_tin', 0, 0, 0, 0, size),
        letters = new Batch();
      word(letters, letters, text, 0, 0, u, c);
      for (let i = 2; i < letters.p.length; i += 3) {
        letters.p[i] -= 0.08;
      }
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
      half = new Batch(),
      C = 6.2;
    for (const name of ['zpower_cross', 'zpower_crosslit']) {
      cross.thing(name, 0, 0, 0);
    }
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
      tube(half, '#ffd9d0', arm, 0.09, s * 0.3);
    }
    const mast = group(68.4, 15, 68.4, cross.mesh(mats.decor, true), odd(half.mesh(glow), 5));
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
          k.thing('zpower_padlamp', x, 3.86, 64.5, [Math.PI, 0, 0], 1, '#fff2c0');
        }
      },
    );

    // ---------- the helicopter that did it. Its tail still sticks out of the top ward, the rotor still turns
    // where a point of the wreck is in the world
    const AT = [76, 9.8, 68.8],
      TILT = [0.18, -0.34, 0.12],
      BIG = 1.15,
      turn = new Euler(...TILT);
    const spot = (x, y, z) =>
      new Vector3(x, y, z)
        .multiplyScalar(BIG)
        .applyEuler(turn)
        .add(new Vector3(...AT))
        .toArray();
    on(
      [
        [75, 9, 70],
        [76, 9, 70],
        [74, 9, 71],
      ],
      (k) => {
        k.thing('zombieride_chopper', ...AT, TILT, BIG);
        // what is left of the big rotor
        const hub = spot(0, 3.45, -0.2);
        for (const [a, len] of [
          [3.5, 1],
          [0.4, 0.55],
        ]) {
          k.thing(
            'zpower_blade',
            hub[0] + Math.cos(a) * 1.7 * len,
            hub[1],
            hub[2] - Math.sin(a) * 1.7 * len,
            [0, a, -0.08],
            len,
          );
        }
      },
    );
    const tail = thing('zombieride_tailrotor'),
      rotor = group(...spot(0.22, 2.9, -4.2), tail);
    rotor.rotation.copy(turn);
    tail.scale.setScalar(BIG);
    hang(rotor, [
      [75, 9, 70],
      [76, 9, 70],
    ]);
    // one main blade came down in the yard and stuck there
    const stuck = new Quaternion()
      .setFromUnitVectors(new Vector3(1, 0, 0), new Vector3(-1.8, 6.6, -1.6).normalize())
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 1.2));
    b.thing('zpower_blade', 83.5, 3.1, 57.2, new Euler().setFromQuaternion(stuck).toArray().slice(0, 3), 2.1);
    post(84.2, 57.8, 0.45, 2.5);
    // and what it knocked out of the wall
    for (let i = 0; i < 26; i++) {
      const x = 70 + r() * 13,
        z = 58.6 + r() * 3.6,
        s = 0.15 + r() * 0.35;
      b.thing('zpower_chunk', x, -0.04, z, [r() * 0.5, r() * 6, r() * 0.5], s * 1.5, i % 3 ? WHITE : TEAL);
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
          k.thing(
            'zpower_padlamp',
            79.5 + Math.cos(a) * 4.7,
            15.17,
            74 + Math.sin(a) * 4.7,
            0,
            1,
            i % 2 ? '#a6ff5c' : '#ffd27a',
          );
        }
      },
    );
    on(
      [
        [84, 15, 81],
        [85, 14, 80],
      ],
      (k) => k.thing('zpower_sock', 85.4, 15, 81.4),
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
    board(77.7, 3.2, 73.94, Math.PI, '002', 0.15, 0.3, '#a6ff5c');
    b.thing('zpower_desk', 69.6, 0, 72.2, Math.PI);
    for (const x of [68.6, 69.6, 70.6]) {
      post(x, 72.2, 0.6, 1.3);
    }
    b.thing('extra_tv', 69, 1.3, 72.35, Math.PI, 0.34);
    drip(b, 79.7, 0, 73.2, '#a6ff5c');

    // ---------- the theatre: table, lamp, and the picture that explains the patient
    const T = [80.5, 77.4];
    b.thing('zpower_optable', T[0], 0, T[1]);
    post(T[0] - 0.7, T[1], 0.6, 1.3);
    post(T[0] + 0.7, T[1], 0.6, 1.3);
    b.thing('zpower_trolley', 78.5, 0, 79.6);
    drip(b, 82.7, 0, 78.6, NEON);
    on(
      [
        [80, 4, 77],
        [81, 4, 77],
      ],
      (k) => k.thing('zpower_oplamp', T[0], 4, T[1]),
    );
    // x-ray on the east wall: ribs, and a banana
    b.thing('zpower_xray', 84.9, 2, 78, -Math.PI / 2);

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
              k.thing('zpower_strip', x + 0.5, y, z);
            }
          },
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
      const body = new Batch();
      for (const u of [-2.1, 1.9]) {
        for (const v of [-1.55, 1.55]) {
          wheels(body, u, 0, v, 0.535);
        }
      }
      body.thing('zpower_amb', 0, 0, 0);
      const a = thing('zpower_beacon', NEON, false),
        c = thing('zpower_beacon', '#4fb6ff', false),
        o = group(x, 0, z, body.mesh(mats.decor, true), a, c);
      a.position.set(-2, 2.34, -0.55);
      c.position.set(-2, 2.34, 0.55);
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
    board(55.5, 3.5, 86.15, 0, 'COLD', 0.17, 0.36, '#5ff2ff');
    board(55.5, 3.5, 85.85, Math.PI, 'COLD', 0.17, 0.36, '#5ff2ff');
    for (const u of [-1.4, 1.4]) {
      b.beam(IRON, 0.06, [55.5 + u, 1.9, 85.9], [55.5 + u, 3.15, 85.9], 0.02, 5);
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
      tail.rotation.x = t * 2.2;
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
