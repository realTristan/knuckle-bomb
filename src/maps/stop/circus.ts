// Circus: the big top in the south west, its clown face looks at the east gates. Midway, mirror booth and cage wagons round it
import { BufferGeometry, ConeGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { Plan, Batch, rise, tidy, mats, INK } from '../../world/build.ts';
import { FONT, flat, disc, word } from './kit.ts';

const RED = '#d6334a',
  CREAM = '#fff0d6',
  BLUE = '#2f4fa8',
  GOLD = '#ffbe2e',
  SAND = '#e8bd74',
  PINK = '#ff8a9a',
  STEEL = '#b9c3dc',
  WOOD = '#9a5b3c';
const BULB = ['#ffe9a8', '#ff6a5a', '#ffe9a8', '#6fd6ff'];
FONT.U ||= ['04 00 20 24'];
FONT.H ||= ['00 04', '20 24', '02 22'];
FONT.K ||= ['00 04', '24 02 20'];

// the big top: the eave on its poles, the rim of the hole in the roof, the two masts. FZ: the middle line of tent and face
const EAVE = { x0: -85, x1: -64, z0: 63, z1: 86, y: 8.8 },
  HOLE = { x0: -74.5, x1: -68.5, z0: 66.5, z1: 81.5, y: 14.2 };
const POLES = [
    [-85, 63],
    [-75, 63],
    [-65, 63],
    [-85, 74],
    [-85, 85],
    [-75, 85],
    [-65, 85],
  ],
  MASTS = [67, 80],
  MX = -72,
  FZ = 74,
  TOP = 17;
const FACE = { x: -63, y: 6, r: 7.3 };

const striped =
  (a, b, n = 1) =>
  (i, j, k) =>
    (i + k) % (n * 2) < n ? a : b;

function tent() {
  const s = new Plan('tent');
  for (const [x, z] of POLES) {
    s.fill(x, 0, z, 1, 9, 1, (i, j) => (j % 2 ? CREAM : RED));
  }
  for (const z of MASTS) {
    s.fill(MX, 0, z, 1, TOP, 1, (i, j) => (j % 4 < 2 ? BLUE : GOLD));
  }
  // the stands: five rows up to a deck, two aisles, and a way through underneath
  const row = (k, y, z) => {
    if (y < k) {
      return '#243a80';
    }
    if (z % 5 == 2) {
      return CREAM;
    }
    if (k % 2) {
      return RED;
    }
    return BLUE;
  };
  for (let k = 0; k < 5; k++) {
    for (let z = 66; z < 83; z++) {
      for (let y = 0; y <= k; y++) {
        s.set(-78 - k, y, z, row(k, y, z));
      }
    }
  }
  for (let z = 66; z < 83; z++) {
    for (const x of [-84, -83]) {
      for (let y = 0; y < 5; y++) {
        let colour;
        if (y == 4) {
          if (z % 2) {
            colour = WOOD;
          } else {
            colour = '#ad6a45';
          }
        } else if (z % 4 == 2) {
          colour = GOLD;
        } else {
          colour = RED;
        }
        s.set(x, y, z, colour);
      }
    }
  }
  for (const z of [66, 81]) {
    for (let x = -82; x < -77; x++) {
      for (let y = 0; y < 5; y++) {
        for (const q of [0, 1]) {
          s.del(x, y, z + q);
        }
      }
    }
    rise(s, -82, 0, z, 5, 2, 'w', 1, (i) => (i % 2 ? GOLD : WOOD), 4);
  }
  for (let x = -84; x < -77; x++) {
    for (let z = 72; z < 75; z++) {
      for (let y = 0; y < 3; y++) {
        s.del(x, y, z);
      }
    }
  }
  // the face: white, a ruff round the neck, the mouth is the way in
  for (let z = 66; z < 82; z++) {
    for (let y = 0; y < 14; y++) {
      const dz = z + 0.5 - FZ,
        dy = y + 0.5 - FACE.y,
        mouth = Math.abs(dz) < (y < 4 ? 3 : 2) && y < 5;
      if (mouth || !(y < 2 || dz * dz + dy * dy < FACE.r * FACE.r)) {
        continue;
      }
      let colour2;
      if (y < 2) {
        if ((z + y) % 2) {
          colour2 = BLUE;
        } else {
          colour2 = CREAM;
        }
      } else if (Math.abs(dz) < 4 && y < 6) {
        colour2 = RED;
      } else {
        colour2 = '#fbf3e6';
      }
      s.set(FACE.x, y, z, colour2);
    }
  }
  tidy(s);
  return s;
}

function midway() {
  const s = new Plan('midway');
  // the mirror booth: ways in from the west, north and south, steps up to its roof
  for (let x = -73; x < -65; x++) {
    for (let z = 51; z < 57; z++) {
      const ex = x == -73 || x == -66,
        ez = z == 51 || z == 56;
      for (let y = 0; y < 4; y++) {
        if (ex || ez) {
          let colour3;
          if (ex && ez) {
            colour3 = GOLD;
          } else if ((x + z) % 2) {
            colour3 = BLUE;
          } else {
            colour3 = '#3a63c4';
          }
          s.set(x, y, z, colour3);
        }
      }
      let colour4;
      if (ex || ez) {
        colour4 = GOLD;
      } else if ((x + z) % 2) {
        colour4 = CREAM;
      } else {
        colour4 = '#e9d6b4';
      }
      s.set(x, 4, z, colour4);
    }
  }
  const open = (x, z, w, d) => {
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < d; k++) {
        for (let y = 0; y < 4; y++) {
          s.del(x + i, y, z + k);
        }
      }
    }
  };
  open(-73, 53, 1, 2);
  open(-70, 56, 3, 1);
  open(-70, 51, 2, 1);
  for (const [x, z] of [
    [-71, 53],
    [-68, 54],
  ]) {
    s.fill(x, 0, z, 1, 4, 1, '#bfefff', { glass: 1 });
  }
  rise(s, -65, 0, 51, 5, 2, 's', 1, (i) => (i % 2 ? GOLD : RED), 4);
  // two cage wagons. The bed and the roof are blocks, the bars are drawn
  for (const [x, z] of [
    [-60, 88],
    [-53, 46],
  ]) {
    s.fill(x, 0, z, 7, 1, 3, (i) => (i % 6 ? RED : GOLD));
    for (const u of [0, 6]) {
      for (const v of [0, 2]) {
        s.fill(x + u, 1, z + v, 1, 4, 1, GOLD);
      }
    }
    s.fill(x, 5, z, 7, 1, 3, striped(RED, CREAM));
  }
  // the popcorn stand
  s.fill(-87, 0, 52, 1, 1, 4, (i, j, k) => (k % 2 ? CREAM : RED));
  s.fill(-90, 0, 52, 1, 1, 4, WOOD);
  for (const x of [-90, -87]) {
    for (const z of [52, 55]) {
      s.fill(x, 0, z, 1, 4, 1, (i, j) => (j % 2 ? CREAM : RED));
    }
  }
  s.fill(-90, 4, 52, 4, 1, 4, striped(RED, CREAM));
  return s;
}

// ------------------------------------------------------------------ what does not break

const shape = (b, c, pts, ink = 0) => {
  const g = new BufferGeometry(),
    p = [];
  for (let i = 1; i < pts.length - 1; i++) {
    p.push(...pts[0], ...pts[i], ...pts[i + 1]);
  }
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  b.add(g, c, b.at(0, 0, 0), ink);
};
const mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
const corners = (q) => [
  [q.x0, q.y, q.z0],
  [q.x1, q.y, q.z0],
  [q.x1, q.y, q.z1],
  [q.x0, q.y, q.z1],
];
// the canvas: stripes from the eave to the hole, sagging on the way, with a scalloped hem
function canvas(b) {
  const out = corners(EAVE),
    inn = corners(HOLE);
  for (let side = 0; side < 4; side++) {
    const n = side % 2 ? 8 : 6,
      a = out[side],
      c = out[(side + 1) % 4],
      d = inn[side],
      e = inn[(side + 1) % 4];
    for (let i = 0; i < n; i++) {
      const p = mix(a, c, i / n),
        q = mix(a, c, (i + 1) / n),
        u = mix(d, e, i / n),
        v = mix(d, e, (i + 1) / n),
        m = mix(p, u, 0.5),
        w = mix(q, v, 0.5),
        col = i % 2 ? CREAM : RED;
      m[1] -= 0.8;
      w[1] -= 0.8;
      shape(b, col, [p, q, w, m]);
      shape(b, col, [m, w, v, u]);
      const low = mix(p, q, 0.5);
      low[1] -= 1;
      shape(b, i % 2 ? RED : CREAM, [p, q, low]);
      b.beam(GOLD, 0.06, u, m, 0, 4).beam(GOLD, 0.06, m, p, 0, 4);
    }
    b.beam(GOLD, 0.14, a, c, 0.05, 6).beam(GOLD, 0.18, d, e, 0.05, 6);
  }
}

// a string of bulbs from a to b
function string(b, lights, a, c, sag = 0.8, step = 1.5) {
  const n = Math.max(2, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / step)),
    at = (t) => {
      const p = mix(a, c, t);
      p[1] -= Math.sin(t * Math.PI) * sag;
      return p;
    };
  for (let i = 0; i < n; i++) {
    b.beam(INK, 0.025, at(i / n), at((i + 1) / n), 0, 3);
    const p = at((i + 0.5) / n);
    lights.add(new SphereGeometry(0.14, 5, 3), BULB[i % 4], lights.at(p[0], p[1] - 0.14, p[2]));
  }
}

// a flat round thing on a wall that looks east
const dot = (b, c, r, x, y, z, ink = 0.06, seg = 18) => b.cyl(c, r, r, 0.14, x, y, z, ink, seg, [0, 0, Math.PI / 2]);
const line = (b, c, r, x, pts, ink = 0.05) => {
  for (let i = 1; i < pts.length; i++) {
    b.beam(c, r, [x, pts[i - 1][1], pts[i - 1][0]], [x, pts[i][1], pts[i][0]], ink, 7);
  }
  pts.forEach(([z, y]) => b.ball(c, r, x, y, z, 0, 1, 7));
};

function face(hang) {
  const X = FACE.x + 1,
    part = (hold, draw) => {
      const b = new Batch();
      draw(b);
      hang(
        b.mesh(mats.decor, true),
        hold.map(([y, z]) => [FACE.x, y, z]),
      );
    };
  for (const s of [-1, 1]) {
    const z = FZ + s * 2.9;
    part([[9, Math.floor(z)]], (b) => {
      dot(b, BLUE, 1.75, X + 0.07, 9.2, z);
      dot(b, '#ffffff', 1.25, X + 0.18, 9.2, z, 0.04);
      dot(b, INK, 0.52, X + 0.3, 9, z - s * 0.25, 0, 12);
      dot(b, '#ffffff', 0.16, X + 0.39, 9.25, z - s * 0.05, 0, 8);
      line(b, INK, 0.17, X + 0.2, [
        [z - 1.4, 11.2],
        [z, 11.9 + s * 0.15],
        [z + 1.4, 11.2],
      ]);
      // the paint over and under the eye
      for (const [y, h] of [
        [11, 0.6],
        [6.9, 0.8],
      ]) {
        shape(
          b,
          BLUE,
          [
            [X + 0.22, y + h, z],
            [X + 0.22, y, z - 0.36],
            [X + 0.22, y - h, z],
            [X + 0.22, y, z + 0.36],
          ],
          0.04,
        );
      }
    });
    part([[4, Math.floor(FZ + s * 5)]], (b) => {
      dot(b, PINK, 1.15, X + 0.1, 4.6, FZ + s * 5.1);
    });
    part([[8, s < 0 ? 67 : 80]], (b) => {
      for (const [dz, y, r] of [
        [6.4, 10.3, 1.25],
        [7.3, 8.4, 1.5],
        [7.1, 6.1, 1.15],
        [5.4, 11.8, 1],
      ]) {
        b.ball('#ff8a2a', r, FACE.x + 0.5, y, FZ + s * dz, 0.09, 1, 11);
      }
    });
  }
  part([[6, 73]], (b) => {
    b.ball(RED, 1.35, X + 0.55, 6.9, FZ, 0.09, 1, 16);
    b.ball('#ff9a9a', 0.34, X + 1.6, 7.5, FZ - 0.55, 0, 1, 8);
  });
  part(
    [
      [5, 73],
      [4, 70],
    ],
    (b) => {
      // a big grin: two bows on top, the corners curl up onto the cheeks
      line(
        b,
        RED,
        0.46,
        X + 0.25,
        [
          [69.4, 7.1],
          [69.9, 6.15],
          [70.8, 5.5],
          [72.2, 5.2],
          [74, 5.35],
          [75.8, 5.2],
          [77.2, 5.5],
          [78.1, 6.15],
          [78.6, 7.1],
        ],
        0.07,
      );
      line(b, RED, 0.3, X + 0.2, [
        [70.8, 5.4],
        [70.75, 2.2],
        [70.9, 0.2],
      ]);
      line(b, RED, 0.3, X + 0.2, [
        [77.2, 5.4],
        [77.25, 2.2],
        [77.1, 0.2],
      ]);
      // teeth, one of them gold
      for (let i = 0; i < 5; i++) {
        if (i != 1) {
          b.box(
            i == 3 ? GOLD : '#fffdf4',
            0.2,
            i % 2 ? 0.6 : 0.85,
            0.78,
            X + 0.08,
            5 - (i % 2 ? 0.3 : 0.42),
            72.4 + i * 0.8,
            0.04,
          );
        }
      }
    },
  );
  // a rim round the top of the head hides the steps of its blocks
  part(
    [
      [12, 70],
      [12, 77],
    ],
    (b) => {
      line(
        b,
        CREAM,
        0.42,
        FACE.x + 0.75,
        Array.from({ length: 13 }, (_, i) => {
          const a = 0.5 + (i * (Math.PI - 1)) / 12;
          return [FZ + Math.cos(a) * FACE.r, FACE.y + Math.sin(a) * FACE.r];
        }),
        0.07,
      );
    },
  );
  // a hat too small for the head, and the frills of the ruff
  part(
    [
      [12, 74],
      [12, 72],
    ],
    (b) => {
      b.cyl(BLUE, 1.9, 1.9, 0.3, FACE.x + 0.5, 13.15, FZ - 0.6, 0.06, 16, [0.16, 0, 0]);
      b.cyl(BLUE, 0.28, 1.45, 3.4, FACE.x + 0.5, 14.9, FZ - 0.9, 0.08, 14, [-0.18, 0, 0]);
      b.cyl(GOLD, 1.12, 1.25, 0.45, FACE.x + 0.5, 13.95, FZ - 0.73, 0, 14, [-0.18, 0, 0]);
      b.ball(GOLD, 0.55, FACE.x + 0.5, 16.8, FZ - 1.25, 0.06, 1, 10);
      for (const [y, z] of [
        [14.2, -1.7],
        [15.3, 0.0],
      ]) {
        b.ball(CREAM, 0.24, X + 0.55, y, FZ + z, 0.03, 1, 8);
      }
    },
  );
  part(
    [
      [1, 68],
      [1, 79],
    ],
    (b) => {
      for (let z = 66.6; z < 82; z += 1.06) {
        if (Math.abs(z - FZ) > 3.6) {
          b.ball(z % 2 < 1 ? CREAM : GOLD, 0.62, X + 0.05, 2, z, 0.06, 0.6, 9);
        }
      }
    },
  );
}

function poster(b, x, z, yaw, text, c, y = 2.4) {
  const p = new Batch();
  p.box(CREAM, 4.2, 2.2, 0.12, 0, 0, 0, 0.06);
  p.box(c, 3.8, 1.8, 0.12, 0, 0, 0.03, 0);
  const rows = text.split('|');
  rows.forEach((t, i) =>
    word(p, p, t, 0, rows.length > 1 ? 0.42 - i * 0.84 : -0.35, Math.min(0.17, 3.4 / (t.length * 3 - 1)), CREAM),
  );
  if (rows.length < 2) {
    for (let i = -1; i < 2; i++) {
      p.add(new ConeGeometry(0.24, 0.34, 5), GOLD, p.at(i * 0.8, 0.55, 0.12, Math.PI / 2));
    }
  }
  const m = p.mesh(mats.decor, true);
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  b.push(m);
}

// a wagon wheel on an axle along z
const wheel = (b, x, y, z, r) => b.thing('shared_wheel', x, y, z, Math.PI / 2, r / 0.8, GOLD);

export default {
  at: 'sw',
  name: 'Circus',
  wave: 10,
  sign: '#ff4d5e',
  skin: [RED, CREAM],
  kinds: ['clown', 'strongman', 'stilts'],
  // bunting on the wall and a gold knob on every length
  top(b, x, l, _n) {
    b.box(BLUE, l, 0.18, 0.96, x, 3.03, 0, 0.03);
    for (let u = x - l / 2 + 0.5; u < x + l / 2 - 0.2; u += 1) {
      for (const z of [-0.5, 0.5]) {
        shape(b, ((u * 2) | 0) % 4 < 2 ? GOLD : BLUE, [
          [u - 0.45, 2.94, z],
          [u + 0.45, 2.94, z],
          [u, 2.25, z],
        ]);
      }
    }
    b.cyl(GOLD, 0.08, 0.08, 0.5, x - l / 2, 3.35, 0, 0, 6);
    b.ball(GOLD, 0.22, x - l / 2, 3.72, 0, 0.04, 1, 8);
  },
  spawns: [
    [-89, 48, 'hole'],
    [-89, 88, 'grave'],
    [-69, 89.5, 'hole'],
    [-47, 88, 'gap'],
    [-48, 72, 'hole'],
    [-55, 55, 'grave'],
    [-89, 70, 'gap'],
  ],
  crates: [
    [-71.5, 54.5],
    [-83, 78, 5],
    [-70, 70.5],
    [-56.5, 89.5, 1],
    [-69, 53, 5],
  ],
  power: [
    [-83, 69, 5],
    [-81, 73.5],
    [-67, 77],
    [-68, 59.5],
    [-54.5, 66],
    [-49.5, 47.5, 1],
    [-75, 89],
    [-88, 60.5],
  ],
  players: [
    [-57, 64],
    [-60, 75],
    [-75, 60],
    [-69, 74],
  ],
  props: [
    { k: 'ball', x: -66.5, z: 68 },
    { k: 'ball', x: -75.5, z: 79 },
    { k: 'ball', x: -58.5, z: 82 },
    { k: 'barrel', x: -49.8, z: 68 },
    { k: 'barrel', x: -49.6, z: 69.4 },
    { k: 'gas', x: -88.8, z: 57.2 },
    { k: 'tire', x: -56, z: 72.8 },
    { k: 'tire', x: -80, z: 89 },
    { k: 'vend', x: -84.6, z: 50 },
    { k: 'trash', x: -84.8, z: 53 },
    { k: 'cone', x: -57.5, z: 68.4 },
    { k: 'bell', x: -49, z: 53, y: 9.6 },
  ],
  plans: () => [tent(), midway()],
  dress({ b, g, lights, glow, root, r, post, hang, lamp }) {
    // ---------- ground: trodden earth, sawdust, the ring
    flat(g, '#8f6a66', 46.6, 46.6, -68.6, 68.6, 0.024);
    flat(g, '#c99a6c', 21.4, 23.4, -74.4, 74.5, 0.03);
    // the runner that leads to the mouth, and one to each gate
    for (const [w, d, x, z, y] of [
      [16, 5.4, -54, FZ, 0.036],
      [4.4, 13, -79.5, 51.8, 0.04],
      [4.4, 13, -59.5, 51.8, 0.044],
      [13, 4.4, -51.8, 59.5, 0.048],
      [13, 4.4, -51.8, 79.5, 0.052],
    ]) {
      flat(g, '#b5374c', w, d, x, z, y);
      for (const s of [-1, 1]) {
        flat(
          g,
          GOLD,
          w > d ? w : 0.22,
          w > d ? 0.22 : d,
          x + (w > d ? 0 : s * (w / 2 - 0.3)),
          z + (w > d ? s * (d / 2 - 0.3) : 0),
          y + 0.004,
        );
      }
    }
    disc(g, RED, 5.9, -71.5, FZ, 0.06, 40);
    disc(g, SAND, 5.2, -71.5, FZ, 0.066, 40);
    disc(g, '#d9a862', 2.6, -71.5, FZ, 0.072, 24);
    for (let i = 0; i < 20; i++) {
      if (i != 0 && i != 10) {
        const a = (i / 20) * 6.283;
        b.box(i % 2 ? CREAM : RED, 0.5, 0.3, 1.72, -71.5 + Math.cos(a) * 5.55, 0.16, FZ + Math.sin(a) * 5.55, 0.03, -a);
      }
    }
    for (let i = 0; i < 90; i++) {
      const x = -91 + r() * 45,
        z = 46 + r() * 45;
      flat(g, [RED, GOLD, CREAM, BLUE][i % 4], 0.16, 0.1, x, z, 0.08 + (i % 3) * 0.001, r() * 6);
    }
    // spilled popcorn
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.3,
        d = r() * r() * 3.4;
      b.add(
        new SphereGeometry(0.09 + r() * 0.07, 5, 3),
        i % 5 ? '#fff4c2' : GOLD,
        b.at(-85.4 + Math.cos(a) * d * 0.7, 0.09, 54 + Math.sin(a) * d),
      );
    }

    // ---------- the big top
    const roof = new Batch(),
      lit = new Batch(),
      flags = [];
    canvas(roof);
    for (const z of MASTS) {
      const cz = z + 0.5;
      for (const [x, pz] of POLES) {
        if (Math.abs(pz + 0.5 - cz) < 13) {
          string(roof, lit, [MX + 0.5, TOP - 0.6, cz], [x + 0.5, EAVE.y + 0.2, pz + 0.5], 0.5, 1.8);
        }
      }
      // a perch for the trapeze
      const q = z < FZ ? 1 : -1;
      roof.box(WOOD, 2, 0.16, 1.6, MX + 0.5, 10, cz + q * 1.2, 0.05);
      for (const s of [-0.8, 0.8]) {
        roof.beam(STEEL, 0.06, [MX + 0.5 + s, 10, cz + q * 1.9], [MX + 0.5, 8.6, cz + q * 0.5], 0, 5);
      }
    }
    roof.beam(STEEL, 0.16, [MX + 0.5, TOP - 0.2, MASTS[0] + 0.5], [MX + 0.5, TOP - 0.2, MASTS[1] + 0.5], 0.05, 7);
    const hold = [...POLES.map(([x, z]) => [x, 7, z]), [MX, 12, MASTS[0]], [MX, 12, MASTS[1]]];
    hang(roof.mesh(mats.decor), hold);
    hang(lit.mesh(glow), hold);
    for (const z of MASTS) {
      const p = new Batch();
      p.cyl(GOLD, 0.1, 0.1, 3, 0, 1.5, 0, 0.03, 7);
      p.ball(GOLD, 0.32, 0, 3.1, 0, 0.05, 1, 9);
      const top = p.mesh(mats.decor),
        f = new Batch();
      shape(f, z < FZ ? RED : BLUE, [
        [0, 0.6, 0],
        [0, -0.6, 0],
        [3.4, 0, 0],
      ]);
      const flag = f.mesh(mats.decor);
      flag.position.y = 2.3;
      top.add(flag);
      top.position.set(MX + 0.5, TOP, z + 0.5);
      flags.push(flag);
      hang(top, [[MX, TOP - 1, z]]);
    }
    // the trapeze, somebody in spotted pants still hangs on it
    const t = new Batch();
    for (const s of [-0.8, 0.8]) {
      t.beam(CREAM, 0.05, [s, 0, 0], [s, -7.2, 0], 0, 5);
    }
    t.beam(RED, 0.12, [-1.1, -7.2, 0], [1.1, -7.2, 0], 0.04, 7);
    for (const s of [-0.28, 0.28]) {
      t.beam(BLUE, 0.2, [s, -7, 0], [s * 1.3, -8.3, 0.1], 0.05, 7);
      t.ball(RED, 0.3, s * 1.3, -8.35, 0.18, 0.05, 0.7, 8);
    }
    t.beam('#fbf3e6', 0.42, [0, -8.2, 0.1], [0, -9.4, 0.1], 0.06, 9);
    t.ball('#a8704a', 0.42, 0, -9.9, 0.1, 0.06, 1, 10);
    t.ball(RED, 0.14, 0, -9.95, 0.52, 0, 1, 7);
    for (const s of [-0.5, 0.5]) {
      t.beam('#fbf3e6', 0.13, [s * 0.6, -8.6, 0.1], [s * 1.9, -9.6, 0.1], 0.04, 6);
      t.ball('#a8704a', 0.17, s * 2, -9.7, 0.1, 0.03, 1, 7);
    }
    const swing = t.mesh(mats.decor, true);
    swing.position.set(MX + 0.5, TOP - 0.3, FZ);
    hang(swing, [
      [MX, TOP - 1, MASTS[0]],
      [MX, TOP - 1, MASTS[1]],
    ]);
    // whoever was shot out of the cannon came down through the hole
    for (const s of [-1, 1]) {
      b.beam(s < 0 ? BLUE : GOLD, 0.24, [-68.6, 0, 76 + s * 0.35], [-68.6 + s * 0.25, 1.5, 76 + s * 0.8], 0.06, 8);
      b.box(RED, 0.9, 0.34, 0.5, -68.3 + s * 0.25, 1.65, 76 + s * 0.82, 0.05, [0, s * 0.3, s * 0.2]);
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698;
      b.box(SAND, 0.6, 0.16, 0.25, -68.6 + Math.cos(a) * 1.1, 0.14, 76 + Math.sin(a) * 1.1, 0.03, [0, -a, 0.4]);
    }
    // tubs for the animals that are not here
    for (const [x, z, h, c] of [
      [-74.5, 69.5, 1, BLUE],
      [-68.5, 68.8, 0.7, RED],
    ] as [number, number, number, string][]) {
      b.cyl(c, 0.75, 1, h, x, h / 2, z, 0.06, 12);
      b.cyl(GOLD, 0.82, 0.82, 0.12, x, h + 0.04, z, 0.03, 12);
      post(x, z, 0.9, h);
    }
    face(hang);
    const big = new Batch(),
      name = new Batch();
    big.box(INK, 9.4, 2.2, 0.24, 0, 0, 0, 0.07);
    for (const y of [-1.18, 1.18]) {
      big.box(GOLD, 9.4, 0.14, 0.3, 0, y, 0, 0.03);
    }
    word(name, name, 'CIRCUS', 0, 0, 0.36, '#ffd04a');
    const over = big.mesh(mats.decor, true);
    over.add(name.mesh(glow));
    over.position.set(-74.5, 11.5, EAVE.z0 - 0.2);
    over.rotation.y = Math.PI;
    hang(over, [
      [-75, 7, 63],
      [-65, 7, 63],
    ]);

    // ---------- the cannon, aimed at the big top
    b.box(RED, 3.2, 0.7, 2, -52.4, 1.1, 70, 0.07);
    b.box(GOLD, 3.3, 0.14, 2.1, -52.4, 1.5, 70, 0);
    for (const z of [68.75, 71.25]) {
      wheel(b, -52.4, 1.15, z, 1.15);
    }
    const A = [-51, 1.9, 70],
      M = [-55.4, 5.2, 70],
      on = (t2) => mix(A, M, t2);
    b.beam(BLUE, 0.85, A, M, 0.1, 16);
    for (const [u, w] of [
      [0.04, 0.98],
      [0.36, 0.93],
      [0.68, 0.93],
    ]) {
      b.beam(GOLD, w, on(u), on(u + 0.06), 0.05, 16);
    }
    b.beam(GOLD, 1.05, on(0.9), on(1.02), 0.07, 16);
    b.beam(INK, 0.68, on(1), on(1.035), 0, 16);
    b.ball(BLUE, 0.88, -51, 1.9, 70, 0.08, 1, 14);
    b.ball(GOLD, 0.3, -50.2, 1.4, 70, 0.04, 1, 9);
    post(-52.4, 70, 1.45, 3);
    post(-51.2, 70, 1.2, 2.6);
    for (const [x, y, z] of [
      [-49.4, 0.35, 71.6],
      [-48.7, 0.35, 72.1],
      [-49.2, 0.35, 72.6],
      [-49.1, 0.92, 72.1],
    ]) {
      b.ball('#333a5c', 0.36, x, y, z, 0.05, 1, 10);
    }
    const sp = new Batch();
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      sp.beam(
        i % 2 ? GOLD : '#fff6c0',
        0.04,
        [0, 0, 0],
        [Math.cos(a) * 0.45, Math.sin(a) * 0.45, ((i % 3) - 1) * 0.2],
        0,
        4,
      );
    }
    b.beam(WOOD, 0.05, [-50.3, 2.5, 70], [-49.7, 3.1, 70.3], 0, 5);
    const spark = sp.mesh(glow);
    spark.position.set(-49.7, 3.1, 70.3);
    root.add(spark);

    // ---------- the cage wagons: bars, wheels, a crest
    for (const [x, z, open] of [
      [-60, 88, 0],
      [-53, 46, 1],
    ]) {
      const bars = new Batch(),
        front = open ? z + 2.9 : z + 0.1;
      for (let u = 1.4; u < 6; u += 0.55) {
        for (const v of [z + 0.1, z + 2.9]) {
          if (v == front && u > 2.2 && u < 4.8) {
            continue;
          }
          bars.beam(STEEL, 0.06, [x + u, 1, v], [x + u, 5, v], 0.025, 5);
        }
      }
      for (const u of [0.5, 6.5]) {
        for (let v = 1; v < 2.2; v += 0.55) {
          bars.beam(STEEL, 0.06, [x + u, 1, z + v], [x + u, 5, z + v], 0.025, 5);
        }
      }
      hang(bars.mesh(mats.decor, true), [
        [x, 5, z + 1],
        [x + 3, 5, z],
        [x + 6, 5, z + 1],
      ]);
      for (const u of [1.1, 5.9]) {
        for (const v of [-0.14, 3.14]) {
          wheel(b, x + u, 0.62, z + v, 0.62);
        }
      }
      for (let i = 0; i < 5; i++) {
        for (const v of [-0.02, 3.02]) {
          b.ball(i % 2 ? CREAM : GOLD, 0.45, x + 0.9 + i * 1.3, 6, z + v, 0.04, 0.8, 8);
        }
      }
      // straw and a gnawed bone inside
      for (let i = 0; i < 24; i++) {
        b.box(
          i % 2 ? '#e8c25a' : '#c99a3a',
          0.5,
          0.05,
          0.08,
          x + 0.6 + r() * 5.8,
          1.04,
          z + 0.4 + r() * 2.2,
          0,
          r() * 3,
        );
      }
      b.beam(CREAM, 0.09, [x + 1.6, 1.12, z + 1], [x + 2.4, 1.12, z + 1.4], 0.03, 6);
    }
    // what was in the one up north bent its door off
    for (let u = 0; u < 5; u++) {
      b.beam(STEEL, 0.06, [-51.4 + u * 0.55, 0.12 + u * 0.03, 50.2], [-50.8 + u * 0.62, 0.12, 53], 0.025, 5);
    }
    b.beam(STEEL, 0.08, [-51.6, 0.14, 50.4], [-48.9, 0.3, 50.2], 0.03, 5);
    for (let i = 0; i < 5; i++) {
      const x = -53.5 - i * 0.9,
        z = 51.5 + i * 1.5 + (i % 2) * 0.7;
      disc(g, '#4a2f3a', 0.42, x, z, 0.088, 8);
      for (let k = -1; k < 2; k++) {
        disc(g, '#4a2f3a', 0.15, x - 0.35 + k * 0.12, z + 0.5 + k * 0.3, 0.092 + (k + 1) * 0.001, 6);
      }
    }

    // ---------- the mirror booth: mirrors in gold frames, its name over the doors
    const mirrors = new Batch();
    for (const [x, z, ry] of [
      [-71.9, 55.96, Math.PI],
      [-66.96, 53.5, -Math.PI / 2],
      [-71.9, 52.04, 0],
    ]) {
      const c = Math.cos(ry),
        s = Math.sin(ry);
      mirrors.box(GOLD, 1.6, 2.9, 0.08, x, 1.8, z, 0.03, ry);
      mirrors.box('#d8f6ff', 1.25, 2.55, 0.08, x + s * 0.03, 1.8, z + c * 0.03, 0, ry);
      mirrors.beam(
        '#ffffff',
        0.06,
        [x - c * 0.4 + s * 0.1, 1.2, z + s * 0.4 + c * 0.1],
        [x + c * 0.2 + s * 0.1, 2.8, z - s * 0.2 + c * 0.1],
        0,
        4,
      );
    }
    // bulbs under its ceiling
    const inside = new Batch();
    string(mirrors, inside, [-71.9, 3.95, 52.1], [-66.1, 3.95, 55.9], 0, 1.2);
    hang(inside.mesh(glow), [
      [-72, 4, 52],
      [-67, 4, 55],
    ]);
    const sign = new Batch();
    sign.box(INK, 6.4, 1.15, 0.2, 0, 0, 0, 0.06);
    word(sign, sign, 'MIRRORS', 0, 0, 0.19, '#6fe8ff');
    const head = sign.mesh(glow);
    head.position.set(-69, 4.55, 50.87);
    head.rotation.y = Math.PI;
    hang(mirrors.mesh(mats.decor, true), [
      [-72, 3, 56],
      [-66, 3, 53],
      [-72, 3, 51],
    ]);
    hang(head, [
      [-72, 4, 51],
      [-67, 4, 51],
    ]);

    // ---------- popcorn: a glass machine and the name on the roof
    const corn = new Batch(),
      pc = new Batch();
    corn.box(RED, 1.4, 1, 1.6, -89.2, 1.5, 54, 0.05);
    corn.box(GOLD, 1.5, 0.14, 1.7, -89.2, 2.9, 54, 0.03);
    for (const u of [-0.65, 0.65]) {
      for (const v of [-0.75, 0.75]) {
        corn.beam(GOLD, 0.05, [-89.2 + u, 2, 54 + v], [-89.2 + u, 2.9, 54 + v], 0, 5);
      }
    }
    for (let i = 0; i < 34; i++) {
      corn.add(
        new SphereGeometry(0.14, 5, 3),
        i % 4 ? '#fff4c2' : GOLD,
        corn.at(-89.2 + r() * 0.9 - 0.45, 2.05 + r() * 0.45, 54 + r() * 1.2 - 0.6),
      );
    }
    pc.box(INK, 5.4, 1.2, 0.18, 0, 0, 0, 0.05);
    word(pc, pc, 'POPCORN', 0, 0, 0.17, GOLD);
    const ps = pc.mesh(glow);
    ps.position.set(-86.4, 5.7, 54);
    ps.rotation.y = Math.PI / 2;
    hang(corn.mesh(mats.decor, true), [
      [-90, 0, 53],
      [-90, 0, 54],
    ]);
    hang(ps, [
      [-87, 4, 52],
      [-87, 4, 55],
    ]);

    // ---------- test your strength. The bell on top is a prop
    b.box(BLUE, 2.2, 0.5, 2.2, -49, 0.25, 53, 0.07);
    b.box(CREAM, 0.5, 9, 0.34, -49, 4.8, 53, 0.07);
    for (let i = 0; i < 8; i++) {
      b.box([BLUE, GOLD, RED][(i / 3) | 0], 0.7, 0.55, 0.16, -49 - 0.01, 1.4 + i * 1.02, 53.16, 0.03);
    }
    b.box(GOLD, 1.5, 0.3, 0.8, -49, 9.4, 53, 0.05);
    b.box(RED, 0.8, 0.35, 0.6, -49, 2.6, 53.32, 0.04);
    b.beam(WOOD, 0.1, [-47.2, 0.12, 54.2], [-48.2, 1.5, 54.6], 0.04, 6);
    b.cyl(RED, 0.34, 0.34, 0.9, -47.1, 0.36, 54.15, 0.05, 10, [0, 0, Math.PI / 2]);
    post(-49, 53, 0.9, 9);
    // the weights of the strongman, and he has bent one bar
    for (const s of [-1.3, 1.3]) {
      b.ball('#333a5c', 0.72, -89 + s, 0.72, 77, 0.07, 1, 12);
      b.cyl(GOLD, 0.75, 0.75, 0.16, -89 + s * 0.99, 0.72, 77, 0, 12, [0, 0, Math.PI / 2]);
      post(-89 + s, 77, 0.7, 1.4);
    }
    b.beam(STEEL, 0.12, [-89.8, 0.72, 77], [-89, 1.15, 77], 0.04, 7);
    b.beam(STEEL, 0.12, [-89, 1.15, 77], [-88.2, 0.72, 77], 0.04, 7);
    // a pair of stilts somebody left against the wall
    for (const z of [62.4, 63.4]) {
      b.beam(WOOD, 0.1, [-89.6, 0.1, z], [-91.6, 5.4, z + 0.3], 0.04, 6);
      b.box(RED, 0.5, 0.18, 0.34, -90.2, 2, z + 0.1, 0.03);
    }
    // one enormous shoe
    b.ball(RED, 0.8, -63.5, 0.45, 89.5, 0.08, 0.6, 12);
    b.ball(RED, 0.62, -62.3, 0.38, 89.5, 0.07, 0.62, 12);
    b.cyl(GOLD, 0.5, 0.5, 0.7, -64, 0.8, 89.5, 0.05, 10);
    post(-63.2, 89.5, 1, 0.9);

    // ---------- posters
    const boards = [];
    poster(boards, -75, 91.6, Math.PI, 'THE GREAT|KONG', BLUE);
    poster(boards, -91.6, 83, Math.PI / 2, 'STRONG|MAN', RED);
    poster(boards, -91.6, 67, Math.PI / 2, 'CLOWNS', BLUE, 3);
    poster(boards, -45.4, 68, -Math.PI / 2, 'CANNON', RED, 2.6);
    poster(boards, -45.4, 88, -Math.PI / 2, 'SEE THE|APE', BLUE);
    for (const o of boards) {
      root.add(o);
    }

    // ---------- the midway: poles with bulbs from one to the next
    const posts = [
      [-57, 51.5],
      [-46.5, 65],
      [-58, 66],
      [-46.5, 74],
      [-58, 84],
      [-46.5, 85.5],
    ];
    for (const [x, z] of posts) {
      b.cyl(CREAM, 0.14, 0.18, 6.6, x, 3.3, z, 0.05, 8);
      b.cyl(RED, 0.2, 0.2, 0.7, x, 2, z, 0, 8);
      b.ball(GOLD, 0.3, x, 6.8, z, 0.05, 1, 9);
      post(x, z, 0.2, 6.6);
    }
    for (const [i, j] of [
      [0, 2],
      [2, 1],
      [2, 3],
      [3, 4],
      [4, 5],
      [1, 3],
    ]) {
      string(b, lights, [posts[i][0], 6.5, posts[i][1]], [posts[j][0], 6.5, posts[j][1]]);
    }
    for (const [a, c] of [
      [
        [-86.5, 4.9, 52],
        [-85, 6.6, 63],
      ],
      [
        [-86.5, 4.9, 56],
        [-73, 5, 51],
      ],
      [
        [-65, 5.2, 57],
        [-58, 6.5, 66],
      ],
      [
        [-58, 6.5, 84],
        [-64.5, 8.4, 85.5],
      ],
      [
        [-57, 6.5, 51.5],
        [-65, 5.2, 51],
      ],
    ]) {
      string(b, lights, a, c);
    }
    for (const l of [
      [-83.5, 58.5, -0.4],
      [-53, 82.8, -2],
      [-89.5, 84, 0],
    ]) {
      lamp(l[0], l[1], l[2], 0, b);
    }

    // ---------- balloons that got tied to things
    const balloons = [
      [-56, 1.2, 66.4],
      [-87, 5, 56],
      [-61.5, 6, 57],
      [-79, 5, 86],
    ].map(([x, y, z], i) => {
      const q = new Batch();
      for (const [u, v, w, c] of [
        [0, 2.6, 0, RED],
        [0.55, 2.1, 0.2, GOLD],
        [-0.4, 2, -0.25, BLUE],
      ] as [number, number, number, string][]) {
        q.beam(CREAM, 0.012, [0, 0, 0], [u, v - 0.5, w], 0, 3);
        q.thing('extra_balloon', u, v - 0.54, w, u, 0.53, c);
      }
      const o = q.mesh(mats.decor);
      o.position.set(x, y, z);
      o.rotation.y = i * 2;
      root.add(o);
      return o;
    });
    b.beam(INK, 0.04, [-56, 0, 66.4], [-56, 1.2, 66.4], 0, 4);
    return (time) => {
      swing.rotation.x = Math.sin(time * 1.15) * 0.55;
      flags.forEach((f, i) => {
        f.rotation.y = Math.sin(time * 2.1 + i * 2) * 0.35 + 0.5;
      });
      balloons.forEach((o, i) => {
        o.rotation.z = Math.sin(time * 0.9 + i * 1.7) * 0.14;
      });
      spark.scale.setScalar(0.6 + Math.abs(Math.sin(time * 17)) * 0.6);
      spark.rotation.z = time * 9;
    };
  },
};
