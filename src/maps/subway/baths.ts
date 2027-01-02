// Baths: the old grand baths under the city. A half drained pool with the diving tower standing in it, a hot pool that
// still steams, an arcade with a walk on top, changing cabins and a bar. Marble, turquoise, coral and gold
import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { Plan, Batch, rise, palm, umbrella, thing, mats, INK, CREAM } from '../../world/build.ts';
import { tiles, flat, disc, word, tube } from './kit.ts';

const MARBLE = '#f6ead6',
  SHADE = '#dccbb8',
  AQUA = '#35bcae',
  DEEP = '#1d6a78',
  CORAL = '#ff7466',
  GOLD = '#f4b63c';
const STONE = '#e9e4ee',
  SLIME = '#93d62c',
  NEON = '#5ff2ff',
  PLANKC = '#b57d52';

const POOL = { x0: 63, z0: 62, x1: 84, z1: 80 }; // outer edge of the deck round it
const SPRING = [87, 55]; // the hot pool
const COLS = [54, 60, 67, 73, 79, 85];

function pool() {
  const s = new Plan('bath pool'),
    { x0, z0, x1, z1 } = POOL;
  for (let x = x0; x < x1; x++) {
    for (let z = z0; z < z1; z++) {
      const d = Math.min(x - x0, x1 - 1 - x, z - z0, z1 - 1 - z);
      if (d < 2) {
        s.set(x, 0, z, d ? AQUA : MARBLE);
      }
    }
  }
  // wide steps over the rim, outside and in
  const step = (i) => (i % 2 ? MARBLE : SHADE);
  rise(s, 61, 0, 67, 2, 7, 'e', 2, step);
  rise(s, 65, 0, 67, 2, 7, 'w', 2, step);
  rise(s, 69, 0, 60, 2, 6, 's', 2, step);
  rise(s, 69, 0, 64, 2, 6, 'n', 2, step);
  rise(s, 68, 0, 80, 2, 6, 'n', 2, step);
  rise(s, 68, 0, 76, 2, 6, 's', 2, step);

  // ---------- the diving tower: two decks and two boards, up from the deep end
  for (const [x, z] of [
    [78, 69],
    [82, 69],
    [78, 77],
    [82, 77],
  ]) {
    s.fill(x, 0, z, 1, 4, 1, (i, j) => (j % 2 ? CORAL : MARBLE));
  }
  s.fill(78, 4, 69, 5, 1, 9, (i, j, k) => (i == 0 || i == 4 || k == 8 ? CORAL : MARBLE));
  for (const [x, z] of [
    [78, 69],
    [82, 69],
    [78, 72],
    [82, 72],
  ]) {
    s.fill(x, 5, z, 1, 3, 1, (i, j) => (j % 2 ? MARBLE : CORAL));
  }
  s.fill(78, 8, 69, 5, 1, 4, CORAL);
  s.fill(75, 4, 70, 3, 1, 1, GOLD);
  s.fill(76, 8, 70, 2, 1, 1, GOLD);
  rise(s, 79, 0, 64, 5, 2, 's', 1, (i) => (i % 2 ? DEEP : AQUA));
  rise(s, 81, 5, 73, 4, 2, 'n', 1, (i) => (i % 2 ? DEEP : AQUA));
  return s;
}

function hall() {
  const s = new Plan('bath hall');
  // ---------- the arcade in the south, walked on top
  for (const x of COLS) {
    for (const z of [86, 89]) {
      s.fill(x, 0, z, 1, 4, 1, (i, j) => {
        if (j == 0) {
          return DEEP;
        }
        if (j == 3) {
          return GOLD;
        }
        return MARBLE;
      });
      for (const d of [-1, 1]) {
        if (x + d > 53 && x + d < 86) {
          s.set(x + d, 3, z, MARBLE);
        }
      }
    }
  }
  s.fill(54, 4, 86, 32, 1, 4, (i, j, k) => {
    if (k == 0 || k == 3) {
      return AQUA;
    }
    if ((i + k) & 1) {
      return MARBLE;
    }
    return SHADE;
  });
  const up = (i) => (i % 2 ? MARBLE : SHADE);
  rise(s, 49, 0, 86, 5, 3, 'e', 1, up);
  rise(s, 86, 0, 86, 5, 3, 'w', 1, up);

  // ---------- the rim of the hot pool, open to the west and the south
  const [cx, cz] = SPRING;
  for (let x = cx - 5; x < cx + 5; x++) {
    for (let z = cz - 5; z < cz + 5; z++) {
      const u = x + 0.5 - cx,
        v = z + 0.5 - cz,
        d = Math.hypot(u, v);
      if (d > 3 && d <= 4.3 && !(u < 0 && Math.abs(v) < 1.2) && !(v > 0 && Math.abs(u) < 1.2)) {
        s.set(x, 0, z, (x + z) & 1 ? CORAL : MARBLE);
      }
    }
  }

  // ---------- changing cabins between the two gates
  const wall = (i, j) => {
    if (j == 2) {
      return GOLD;
    }
    if (j) {
      return AQUA;
    }
    return DEEP;
  };
  s.fill(64, 0, 46, 13, 3, 1, wall);
  for (const x of [64, 68, 72, 76]) {
    s.fill(x, 0, 47, 1, 3, 2, wall);
  }
  s.fill(64, 3, 46, 13, 1, 3, (i, j, k) => {
    if (k == 2) {
      return MARBLE;
    }
    if (i & 1) {
      return CORAL;
    }
    return '#ff9487';
  });

  // ---------- the counter of the bar
  const counter = (i, j, k) => ((i + k) & 1 ? CORAL : MARBLE);
  s.fill(51, 0, 67, 5, 1, 1, counter);
  s.fill(51, 0, 68, 1, 1, 5, counter);
  return s;
}

// ---------- small things
const seg8 = (b, c, r, x, y, z, ink = 0.03, sy = 1) => b.ball(c, r, x, y, z, ink, sy, 8);
// s: one that is 1.34 high. Its beak looks along x turned by ry
function duck(b, x, y, z, s, ry) {
  b.thing('extra_duck', x, y, z, ry + Math.PI / 2, s * 1.155);
}
// a marble athlete with swimming goggles, looking to ry
function statue(x, z, ry, pose) {
  const k = new Batch().thing('zmall_athlete' + pose, 0, 0, 0);
  // the one with his hands on his hips stands in a ring, with a friend
  if (pose == 1) {
    k.thing('extra_lifering', 0, 2.62, 0, [Math.PI / 2, 0, 0], 1.1);
    duck(k, 0, 2.7, 0.8, 0.45, -Math.PI / 2);
  }
  const m = k.mesh(mats.decor, true);
  m.position.set(x, 0, z);
  m.rotation.y = ry;
  return m;
}
// the half pipe from the top deck into the pool
function flume(b, post) {
  const curve = new CatmullRomCurve3(
    [
      [78.1, 9.2, 72],
      [75.2, 8.4, 72.6],
      [72.4, 7, 74.2],
      [73, 5.4, 77],
      [75.8, 4, 76.6],
      [75.4, 2.7, 74.2],
      [72.6, 1.6, 73.6],
      [69.6, 0.75, 75],
      [67.4, 0.55, 75],
    ].map((p) => new Vector3(...p)),
  );
  const N = 34,
    M = 8,
    side = new Vector3(),
    UP = new Vector3(0, 1, 0),
    at = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      p = curve.getPoint(t);
    side.crossVectors(curve.getTangent(t), UP).normalize();
    at.push([p, side.clone()]);
  }
  const ring = ([p, s], a, R) => [
    p.x + s.x * Math.cos(a) * R,
    p.y + 0.75 - Math.sin(a) * R,
    p.z + s.z * Math.cos(a) * R,
  ];
  const skin = (R, c, ink) => {
    for (let half = 0; half < 2; half++) {
      const p = [],
        ix = [];
      for (let i = half; i <= N; i += 1) {
        for (let j = 0; j <= M; j++) {
          p.push(...ring(at[i], (j / M) * Math.PI, R));
        }
      }
      for (let i = half; i < N; i += 2) {
        const o = (i - half) * (M + 1);
        for (let j = 0; j < M; j++) {
          ix.push(o + j, o + j + M + 1, o + j + 1, o + j + 1, o + j + M + 1, o + j + M + 2);
        }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      b.add(g, half ? MARBLE : c, b.at(0, 0, 0), ink);
    }
  };
  skin(0.85, CORAL, 0);
  skin(0.94, CORAL, 0);
  for (const a of [0, Math.PI]) {
    for (let i = 0; i < N; i++) {
      b.beam(GOLD, 0.1, ring(at[i], a, 0.9), ring(at[i + 1], a, 0.9), 0.025, 5);
    }
  }
  for (const i of [5, 11, 17, 23, 29]) {
    const p = at[i][0];
    b.beam(DEEP, 0.11, [p.x, 0, p.z], [p.x, p.y - 0.1, p.z], 0.035, 7);
    post(p.x, p.z, 0.18, Math.max(0.6, p.y - 0.2));
    if (p.y < 3) {
      post(p.x, p.z, 0.8, 0.8, Math.max(0, p.y - 0.2));
    }
  }
}
// an arch of gold between two posts, flat against a wall or a face. across: it spans along z
function arch(b, x, z, y, rx, ry, across, c = GOLD, r = 0.11) {
  const P = (i) => {
    const a = (i / 10) * Math.PI,
      u = Math.cos(a) * rx;
    return [across ? x : x + u, y + Math.sin(a) * ry, across ? z + u : z];
  };
  for (let i = 0; i < 10; i++) {
    b.beam(c, r, P(i), P(i + 1), 0.025, 5);
  }
}

export default {
  at: 'se',
  name: 'Baths',
  wave: 16,
  sign: NEON,
  skin: ['#a8d8d0', '#d8f0e6'],
  kinds: ['sewage', 'nurse'],
  // waves along the top of the wall, and here and there a duck that sits them out
  top(b, x, l, n) {
    const m = Math.max(1, Math.round(l)),
      w = l / m;
    for (let i = 0; i < m; i++) {
      b.thing('zmall_wave', x - l / 2 + w * (i + 0.5), 3.4, 0, 0, w);
    }
    if (n % 3 == 1) {
      duck(b, x, 3.92, 0, 0.65, n % 2 ? 0 : Math.PI);
    }
  },
  spawns: [
    [89.5, 47.5, 'gap'],
    [89.5, 66, 'gap'],
    [70, 90.8, 'hole'],
    [47.6, 90.5, 'gap'],
    [47.6, 69.5, 'hole'],
    [73.5, 71, 'grave'],
    [70, 53, 'hole'],
  ],
  crates: [
    [80, 70.5, 9],
    [76.5, 87.5, 5],
    [67, 77],
    [89, 81],
    [47.5, 49],
  ],
  power: [
    [79.5, 75.5, 5],
    [58, 87.5, 5],
    [83, 87.5, 5],
    [68, 66],
    [87, 58],
    [54, 70],
    [70, 48],
    [89, 73],
  ],
  players: [
    [55, 56],
    [73, 57],
    [57, 80],
    [88, 71],
  ],
  props: [
    { k: 'ball', x: 73, z: 66.5 },
    { k: 'ball', x: 66, z: 72.5 },
    { k: 'ball', x: 58, z: 51 },
    { k: 'barrel', x: 85.4, z: 63.5 },
    { k: 'barrel', x: 52.5, z: 83 },
    { k: 'gas', x: 60.5, z: 84.8 },
    { k: 'gas', x: 74.5, z: 51 },
    { k: 'vend', x: 63, z: 47.4, yaw: 0 },
    { k: 'glass', x: 53, z: 67.5, y: 1 },
    { k: 'glass', x: 51.5, z: 71, y: 1 },
    { k: 'cone', x: 66.5, z: 59 },
    { k: 'trash', x: 56.5, z: 74 },
    { k: 'tire', x: 89.5, z: 78 },
    { k: 'hydrant', x: 48, z: 53 },
  ],
  plans() {
    return [pool(), hall()];
  },
  dress({ m, root, b, lights, g, glow, r, post, hang, group, neon, lamp }) {
    const made = (draw, mat = mats.decor) => {
      const k = new Batch();
      draw(k);
      return k.mesh(mat, mat == mats.decor);
    };
    const on = (hold, draw, mat?) => hang(made(draw, mat), hold);
    const { x0, z0, x1, z1 } = POOL,
      [hx, hz] = SPRING;

    // ---------- floors: marble with aqua checks, a carpet of tiles from every gate
    flat(g, SHADE, 46.6, 46.6, 68.5, 68.5, 0.006);
    tiles(g, [45, 45, 92, 92], r, '#d3c9b6', '#c6d2c4');
    for (const [x, z, across] of [
      [59.5, 51, 0],
      [79.5, 51, 0],
      [51, 59.5, 1],
      [51, 79.5, 1],
    ]) {
      flat(g, DEEP, across ? 11 : 4.4, across ? 4.4 : 11, x, z, 0.018);
      flat(g, MARBLE, across ? 10.6 : 3.8, across ? 3.8 : 10.6, x, z, 0.024);
      for (let i = -2; i <= 2; i++) {
        flat(
          g,
          i & 1 ? GOLD : CORAL,
          1.25,
          1.25,
          x + (across ? i * 2.1 : 0),
          z + (across ? 0 : i * 2.1),
          0.03,
          Math.PI / 4,
        );
      }
    }
    // round the pool a border of deep blue with gold corners
    for (const [x, z, w, d] of [
      [(x0 + x1) / 2, z0 - 2.7, x1 - x0 + 6, 0.7],
      [(x0 + x1) / 2, z1 + 2.7, x1 - x0 + 6, 0.7],
      [x0 - 2.7, (z0 + z1) / 2, 0.7, z1 - z0 + 4.7],
      [x1 + 2.7, (z0 + z1) / 2, 0.7, z1 - z0 + 4.7],
    ]) {
      flat(g, AQUA, w, d, x, z, 0.036);
    }
    for (const x of [x0 - 2.7, x1 + 2.7]) {
      for (const z of [z0 - 2.7, z1 + 2.7]) {
        flat(g, GOLD, 1.5, 1.5, x, z, 0.042, Math.PI / 4);
      }
    }
    // a sun of tiles in the open corner
    for (const [R, c, y] of [
      [5, DEEP, 0.044],
      [4.4, MARBLE, 0.049],
      [2.2, CORAL, 0.064],
      [1.4, GOLD, 0.069],
    ] as [number, string, number][]) {
      disc(g, c, R, 54, 54.5, y, 24);
    }
    for (let i = 0; i < 8; i++) {
      flat(
        g,
        i & 1 ? AQUA : GOLD,
        4.2,
        0.55,
        54 + Math.cos(i * 0.7854) * 2.6,
        54.5 + Math.sin(i * 0.7854) * 2.6,
        0.054 + (i & 1) * 0.004,
        -i * 0.7854,
      );
    }

    // ---------- the pool: pale at the shallow end, what is left of the water at the deep one
    flat(g, '#8fe0d6', 18, 14, 73.5, 71, 0.05);
    for (let x = 66; x < 82; x += 2) {
      for (let z = 65; z < 78; z += 2) {
        if ((x / 2 + (z - 1) / 2) & 1) {
          flat(g, '#b6ece2', 1.94, 1.94, x + 1, z + 1, 0.056);
        }
      }
    }
    for (const z of [68, 74]) {
      flat(g, DEEP, 12, 0.45, 71.5, z, 0.062);
      for (const x of [65.6, 77.4]) {
        flat(g, DEEP, 0.45, 1.8, x, z, 0.068);
      }
    }
    flat(g, '#2aa7b8', 7.2, 14, 78.9, 71, 0.074);
    for (const [x, z, q] of [
      [75.4, 66, 1.5],
      [75.2, 69.4, 1.1],
      [75.5, 73, 1.4],
      [75.3, 76.4, 1.2],
    ]) {
      disc(g, '#2aa7b8', q, x, z, 0.079, 10);
    }
    for (let i = 0; i < 12; i++) {
      flat(
        lights,
        '#d6fffa',
        0.5 + r() * 1.2,
        0.09,
        76 + r() * 6,
        64.6 + r() * 12.8,
        0.082 + i * 0.0006,
        r() * 0.4 - 0.2,
      );
    }
    // the drain the dead come up
    disc(g, DEEP, 1.2, 73.5, 71, 0.088, 14);
    for (let i = -2; i <= 2; i++) {
      flat(g, INK, 0.18, 1.9 - Math.abs(i) * 0.25, 73.5 + i * 0.42, 71, 0.093);
    }
    // floats and a rope of corks across the deep end
    for (let z = 64.6; z < 69; z += 0.6) {
      b.thing('zmall_cork', 74.6, 0.2, z, 0, 1, ((z / 0.6) | 0) & 1 ? CORAL : MARBLE);
    }
    duck(b, 76.8, 0.05, 66.4, 1.5, 2.4);
    post(76.8, 66.4, 0.8, 1.6);
    duck(b, 81, 0.05, 75.2, 0.7, 4);
    duck(b, 66.5, 0.02, 65.5, 0.55, 0.6);
    for (const [x, z, c] of [
      [77, 75.8, CORAL],
      [66.8, 75.8, GOLD],
    ] as [number, number, string][]) {
      b.thing('extra_lifering', x, 0.28, z, [Math.PI / 2, 0, 0], 1.2, c);
    }

    // ---------- the flume and the tower's rails, sign and bulbs
    const top = [
      [78, 8, 69],
      [82, 8, 69],
      [78, 8, 72],
      [82, 8, 72],
    ];
    const slide = new Batch();
    flume(slide, post);
    hang(slide.mesh(mats.decor, true), [
      [78, 8, 72],
      [78, 4, 69],
    ]);
    on(top, (k) => {
      for (const [a, c] of [
        [
          [78.1, 69.1],
          [82.9, 69.1],
        ],
        [
          [82.9, 69.1],
          [82.9, 72.9],
        ],
      ]) {
        for (let i = 0; i <= 4; i++) {
          const x = a[0] + ((c[0] - a[0]) * i) / 4,
            z = a[1] + ((c[1] - a[1]) * i) / 4;
          k.beam(GOLD, 0.06, [x, 9, z], [x, 10.1, z], 0.02, 5);
        }
        k.beam(GOLD, 0.09, [a[0], 10.1, a[1]], [c[0], 10.1, c[1]], 0.025, 6);
      }
      // the mast with the flag of the house
      k.beam(DEEP, 0.1, [82.5, 9, 69.5], [82.5, 11.8, 69.5], 0.03, 6);
      k.thing('common_flag', 82.5, 11.25, 69.5, Math.PI, 0.72, CORAL);
    });
    // DIVE in lights, turned to the two west gates and the north ones
    const dive = group(
      79.6,
      10.75,
      69.6,
      ...neon(
        2.5,
        0.9,
        (a, off) => {
          word(a, off, 'DIVE', 0, 0, 0.36, NEON, 2);
          tube(
            a,
            CORAL,
            [
              [-2.25, -0.74],
              [2.25, -0.74],
            ],
            0.08,
            0.16,
          );
        },
        31,
      ),
    );
    dive.rotation.y = -Math.PI * 0.75;
    hang(dive, top);
    // tubes of light round both decks and up the legs, so that the tower shows from every gate
    for (const [y, z, hold, c] of [
      [
        4.5,
        77,
        [
          [78, 4, 69],
          [82, 4, 76],
        ],
        NEON,
      ],
      [8.5, 72, top, '#ff5a8a'],
    ] as [number, number, number[][], string][]) {
      on(
        hold,
        (k) => {
          tube(
            k,
            c,
            [
              [77.92, y],
              [83.08, y],
            ],
            0.09,
            68.92,
          );
          tube(
            k,
            c,
            [
              [77.92, y],
              [83.08, y],
            ],
            0.09,
            z + 1.08,
          );
          for (const x of [77.92, 83.08]) {
            k.beam(c, 0.09, [x, y, 68.92], [x, y, z + 1.08], 0, 5);
          }
        },
        glow,
      );
    }
    for (const [x, z] of [
      [77.9, 68.9],
      [83.1, 68.9],
    ]) {
      on([[x | 0, 3, 69]], (k) => k.beam('#ffd27a', 0.07, [x, 0.2, z], [x, 4.4, z], 0, 5), glow);
    }

    // boards with springs and what hangs from them
    on(
      [
        [76, 8, 70],
        [77, 8, 70],
      ],
      (k) => {
        k.beam(INK, 0.03, [76.2, 8, 70.5], [76.2, 6.6, 70.5], 0, 4);
        k.thing('extra_lifering', 76.2, 6, 70.5, 0.5, 0.85);
      },
    );

    // strings of bulbs from the tower down to posts at the corners of the pool
    const posts = [
      [x0 - 0.8, z0 - 0.8],
      [x0 - 0.8, z1 + 0.8],
      [x1 + 0.8, z1 + 0.8],
      [x1 + 0.8, z0 - 0.8],
    ];
    for (const [x, z] of posts) {
      b.thing('zmall_bulbpost', x, 0, z);
      post(x, z, 0.16, 5);
    }
    const string = (a, c, sag) => {
      b.rope(INK, 0.025, a, c, sag, 7);
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        seg8(
          lights,
          ['#ffd27a', CORAL, NEON][i % 3],
          0.14,
          a[0] + (c[0] - a[0]) * t,
          a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag - 0.17,
          a[2] + (c[2] - a[2]) * t,
          0,
        );
      }
    };
    const P = posts.map(([x, z]) => [x, 5, z]);
    string(P[0], P[1], 0.9);
    string(P[0], P[3], 1);
    string(P[1], P[2], 1);

    // ---------- the hot pool: it glows, it steams, and the fountain in it still runs
    disc(lights, '#2fe0c0', 3.35, hx, hz, 0.05, 24);
    disc(lights, '#8dffe0', 2.2, hx + 0.2, hz - 0.1, 0.058, 18);
    disc(lights, '#e0fff4', 0.9, hx - 0.5, hz + 0.6, 0.066, 12);
    // a golden banana on a plinth, as big as the man who paid for it
    b.thing('zmall_banana', hx + 0.8, 0, hz - 0.8, -0.9);
    for (let i = 1; i < 6; i++) {
      seg8(lights, '#bffff0', 0.12, hx + 0.55 - i * 0.35, 4.3 + i * 0.12 - i * i * 0.14, hz - 1.11 - i * 0.15, 0);
    }
    post(hx + 0.8, hz - 0.8, 0.8, 2.2);
    // somebody's head, still enjoying it
    b.thing('zmall_bather', hx - 1.4, 0, hz - 1.2, -Math.PI / 2);
    const mist = new MeshBasicMaterial({ color: '#e8fff8', transparent: true, opacity: 0.2, depthWrite: false });
    m.own.push(mist);
    const puff = new SphereGeometry(0.6, 8, 6),
      steam = [...Array(9)].map((_, i) => {
        const o = new Mesh(puff, mist);
        o.position.set(hx + Math.cos(i * 2.4) * (1 + (i % 3) * 0.6), 1, hz + Math.sin(i * 2.4) * (1 + (i % 3) * 0.6));
        root.add(o);
        return o;
      });

    // ---------- the arcade: gold arches, a rail on top
    for (let i = 0; i < COLS.length - 1; i++) {
      const a = COLS[i] + 1,
        c = COLS[i + 1],
        x = (a + c) / 2,
        half = (c - a) / 2;
      on(
        [
          [COLS[i], 3, 86],
          [COLS[i + 1], 3, 86],
        ],
        (k) => {
          arch(k, x, 85.94, 2, half, 2.2, false);
          k.thing('zmall_shell', x, 4.4, 85.9, Math.PI);
        },
      );
    }
    for (let x = 54.5; x < 86; x += 6.2) {
      on(
        [
          [x | 0, 4, 89],
          [Math.min(85, (x + 6) | 0), 4, 89],
        ],
        (k) => {
          const w = Math.min(6.2, 85.8 - x);
          k.beam(GOLD, 0.1, [x, 6.05, 89.85], [x + w, 6.05, 89.85], 0.025, 6);
          for (let u = 0; u <= w; u += w / 4) {
            k.beam(MARBLE, 0.09, [x + u, 5, 89.85], [x + u, 6, 89.85], 0.025, 6);
          }
        },
      );
    }
    for (const x of [57, 63.5, 70, 76, 82]) {
      on([[x | 0, 4, 87]], (k) => {
        k.beam(INK, 0.02, [x, 4, 87.8], [x, 3.75, 87.8], 0, 3);
        k.thing('zmall_hanglamp', x, 3.4, 87.8);
      });
    }

    // ---------- the walls of the hall, east and south: pilasters, arched windows, a band of tiles
    for (const [across, from] of [
      [true, 47],
      [false, 47],
    ] as [boolean, number][]) {
      for (let i = 0; i <= 7; i++) {
        const u = from + i * 6.2,
          w = 92.05,
          P = (v, y, off = 0) => (across ? [w - off, y, v] : [v, y, w - off]);
        b.box(MARBLE, across ? 0.35 : 0.8, 6, across ? 0.8 : 0.35, ...P(u, 3), 0.045);
        b.box(GOLD, across ? 0.5 : 1.1, 0.35, across ? 1.1 : 0.5, ...P(u, 6.15), 0.035);
        if (i == 7) {
          continue;
        }
        const [x, y, z] = P(u + 3.1, 4.6, 0.1);
        arch(b, x, z, y, 2.3, 2.3, across, i & 1 ? CORAL : GOLD, 0.16);
        for (const [dv, h] of [
          [-1.15, 2.2],
          [0, 2.7],
          [1.15, 2.2],
        ]) {
          lights.box(
            (i + (across ? 0 : 1)) & 1 ? '#7fe9ff' : '#ffd9a0',
            across ? 0.08 : 0.95,
            h,
            across ? 0.95 : 0.08,
            ...P(u + 3.1 + dv, 3.5 + h / 2, 0.12),
            0,
          );
        }
        for (let v = 0.5; v < 6; v += 0.78) {
          b.box(
            ((v / 0.78) | 0) & 1 ? AQUA : DEEP,
            across ? 0.16 : 0.74,
            1.1,
            across ? 0.74 : 0.16,
            ...P(u + v, 1.3, 0.05),
            0,
          );
        }
      }
    }

    // ---------- the cabins: one shut with feet under the curtain, one open, one nobody should open
    const curtain = (x, c, from, to, low) => {
      const hold = [
          [x - 2, 3, 48],
          [x + 1, 3, 48],
        ],
        cloth = thing('zmall_curtain', c);
      cloth.position.set(x - 1.5 + (from + to) / 2, 2.85, 49.05);
      cloth.scale.set((to - from) / 3, (2.85 - low) / 1.2, 1);
      hang(cloth, hold);
      on(hold, (k) => k.beam(GOLD, 0.04, [x - 1.5, 2.85, 49.05], [x + 1.5, 2.85, 49.05], 0.02, 5));
    };
    curtain(66.5, CORAL, 0, 3, 0.65);
    curtain(70.5, GOLD, 0, 1.1, 0.15);
    curtain(74.5, '#7f5fb8', 0.4, 3, 0.3);
    b.thing('zmall_feet', 66.5, 0, 48.5);
    on([[68, 2, 47]], (k) => k.thing('zmall_mirror', 70.5, 2, 47.15));
    b.thing('shared_bench', 70.5, 0, 47.6);
    for (const q of [-0.28, 0.28]) {
      seg8(lights, SLIME, 0.1, 74.5 + q - 1.2, 1.9, 48.6, 0);
    }
    disc(g, SLIME, 0.9, 73.8, 49.9, 0.098, 10);
    disc(g, SLIME, 0.35, 74.9, 50.8, 0.103, 8);
    disc(g, SLIME, 0.25, 74.2, 51.9, 0.108, 7);
    const cabins = new Batch();
    word(cabins, cabins, 'DRESS', 0, 0, 0.2, NEON);
    const tin = thing('common_sign_tin');
    tin.scale.set(0.46, 0.39, 0.5);
    const sign = group(70.5, 3.55, 49.05, tin, cabins.mesh(glow));
    hang(sign, [
      [68, 3, 48],
      [72, 3, 48],
    ]);

    // ---------- the bar: a striped roof on four poles, stools, bottles
    const BAR = [
      [50.4, 65.6],
      [56.4, 65.6],
      [50.4, 73.4],
      [56.4, 73.4],
    ];
    for (const [x, z] of BAR) {
      b.thing('zmall_tikipole', x, 0, z);
      post(x, z, 0.18, 3.5);
    }
    on(
      [
        [51, 0, 67],
        [55, 0, 67],
        [51, 0, 72],
      ],
      (k) => {
        k.thing('zmall_tikiroof', 53.4, 0, 69.5);
      },
    );
    for (const [x, z] of [
      [52.6, 68.6],
      [52.6, 70.4],
      [52.6, 72.2],
      [54.4, 68.4],
    ]) {
      b.thing('shared_stool', x, 0, z, x > 53 ? 0 : Math.PI / 2, 0.88);
      post(x, z, 0.3, 0.9);
    }
    on(
      [
        [51, 0, 68],
        [55, 0, 67],
      ],
      (k) => {
        for (const [x, z, c] of [
          [51.4, 68.6, SLIME],
          [51.5, 69.1, CORAL],
          [51.35, 69.7, GOLD],
          [54.4, 67.4, AQUA],
        ]) {
          k.thing('zmall_bottle', x, 1, z, 0, 0.9, c);
        }
        k.thing('zmall_coconut', 55.2, 1, 67.5);
      },
    );

    // ---------- statues in goggles, palms, parasols with their deck chairs
    for (const [x, z, ry, pose] of [
      [67.2, 58.6, Math.PI, 0],
      [75.6, 59, -2.6, 1],
      [49.8, 49.4, 0.8, 2],
      [56, 84.6, Math.PI, 0],
    ]) {
      root.add(statue(x, z, ry, pose));
      post(x, z, 0.85, 4.4);
    }
    for (const [x, z, h, lean] of [
      [63.4, 52.4, 4.6, 0.4],
      [48, 64.4, 5, 2],
      [48, 74.6, 4.4, 1],
      [90, 61.6, 4.8, -1.6],
      [86.5, 84.6, 5.2, -2],
      [63, 84.8, 4.2, 2.6],
    ]) {
      b.thing('zmall_planter', x, 0, z);
      palm(b, m, x, z, h, lean);
      post(x, z, 0.8, 1.1);
    }
    for (const [x, z, c] of [
      [86.6, 68.5, CORAL],
      [86.6, 76, AQUA],
      [66, 55, GOLD],
    ] as [number, number, string][]) {
      umbrella(b, m, x, z, c);
      post(x + 1.7, z - 0.6, 0.55, 0.6);
      post(x + 1.7, z + 0.6, 0.55, 0.6);
    }
    // the one who never left his lounger: bones leaning back in the deck chair of the second parasol
    const sx = 88.5,
      sz = 68.5,
      bone = (name, x, y, z, rx, rz = 0) => b.thing('extra_skel_' + name, sx + x, y, sz + z, [rx, 0, rz]);
    bone('ribs', 0, 0.8, -0.03, -0.9);
    bone('skull', 0, 1.13, -0.46, -0.45);
    for (const q of [-1, 1]) {
      bone('arm', q * 0.27, 1.07, -0.4, -1.1, q * 0.1);
      bone('leg', q * 0.11, 0.74, -0.05, -1.42, q * 0.06);
    }

    // ---------- the warning nobody read
    b.thing('zmall_nodiving', 64, 0, 60.2);
    for (const x of [62.3, 65.7]) {
      post(x, 60.2, 0.15, 3);
    }
    for (const [z, ry] of [
      [60.08, Math.PI],
      [60.32, 0],
    ]) {
      const t = new Batch();
      word(t, t, 'NO DIVING', 0, 0, 0.14, '#d9434b');
      const o = group(64, 2.75, z, t.mesh(mats.decor));
      o.rotation.y = ry;
      root.add(o);
    }

    for (const [x, z, a, bad] of [
      [48.5, 55.5, 1.57, 0],
      [74, 53.5, 0, 0],
      [49, 83.8, 0.5, 1],
      [89, 63.5, 1.57, 0],
    ]) {
      lamp(x, z, a, bad, b);
    }

    return (t) => {
      steam.forEach((o, i) => {
        const u = (t * (0.16 + (i % 4) * 0.02) + i * 0.31) % 1;
        o.position.y = 0.4 + u * 3.4;
        o.scale.setScalar(Math.max(0.05, Math.sin(u * Math.PI)) * (0.7 + u));
      });
    };
  },
};
