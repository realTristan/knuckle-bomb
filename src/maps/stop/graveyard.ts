// Graveyard: the ruined chapel with its bell tower, the mausoleum with a bridge from its roof to the tower,
// a headless angel, crooked stones, open graves and far too many candles
import {
  AdditiveBlending,
  CircleGeometry,
  ConeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three';
import { Plan, Batch, building, rise, mats, hash, thing, crowd, YEL, INK } from '../../world/build.ts';
import { IRON, WOOD, word, flat, disc, snag, weed, skeleton } from './kit.ts';

// moonstone, moss, violet slate and candle light
const STONE = ['#a2a6c4', '#8a8eb0', '#b6b9d2'],
  TRIM = '#d9d4e4',
  SLATE = '#54467e',
  MOSS = '#5f8a6c',
  FLAG = '#6e6a8c';
const GLASS = '#c58cff',
  AMBER = '#ffb347',
  WAX = '#f3e8cc',
  DIRT = '#5a4452',
  PIT = '#1b1028',
  BRONZE = '#c89445';
// calm walls: one stone, a stray lighter one, and moss only at the foot
const stones = (x, y, z) => {
  const h = hash(5, x * 31 + y * 7 + z);
  if (y == 0) {
    if (h < 0.35) {
      return MOSS;
    }
    return STONE[1];
  }
  return STONE[h < 0.1 ? 2 : 0];
};

const paint = (s, x, y, z, c) => {
  const q = s.cells.get(x + ',' + y + ',' + z);
  if (q && !q.glass) {
    q.c = c;
  }
};

// ---------- the chapel: the tower over its porch, the nave without a roof, the bridge over the road
function chapel() {
  const s = building('graveyard_chapel', -9, 65, 9, 9, 15, STONE[0], GLASS, {
    band: TRIM,
    floor: FLAG,
    open: [
      ['w', 3, 3],
      ['e', 3, 3],
      ['s', 3, 3],
      ['w', 3, 3, 1],
    ],
  });
  for (const q of [...s.cells.values()]) {
    if (q.y == 15) {
      s.del(q.x, q.y, q.z);
    } else if (q.c == YEL || q.c == '#ffd968') {
      q.c = '#c9c2da';
    } else if (q.c == STONE[0]) {
      q.c = stones(q.x, q.y, q.z);
    }
  }
  // the first and last flights run the other way: their foot is then where bots look for a way up
  for (const y of [0, 10]) {
    for (let x = -8; x <= -3; x++) {
      for (const z of [66, 67]) {
        for (let j = 0; j < 4; j++) {
          s.del(x, y + j, z);
        }
        if (x < -3) {
          s.del(x, y + 4, z);
        } else {
          s.set(x, y + 4, z, FLAG);
        }
      }
    }
    rise(s, -8, y, 66, 5, 2, 'w', 1, (i) => (i % 2 ? '#c9c2da' : TRIM));
  }
  // pale corner stones, and buttresses that lean on the west face
  for (let y = 0; y < 15; y += 2) {
    for (const [x, z] of [
      [-9, 65],
      [-1, 65],
      [-9, 73],
      [-1, 73],
    ]) {
      paint(s, x, y, z, TRIM);
    }
  }
  for (const z of [65, 73]) {
    s.fill(-10, 0, z, 1, 7, 1, (i, j) => (j ? STONE[0] : STONE[1]));
    s.set(-10, 7, z, TRIM, { a: 0.5, bx: 1 });
  }
  // the great door to the north, shut for good, in a pointed stone frame
  for (let x = -7; x <= -3; x++) {
    for (let y = 0; y < 6; y++) {
      const u = Math.abs(x + 5),
        top = 5 - u;
      if (y <= top) {
        let colour;
        if (y == top || u == 2) {
          colour = TRIM;
        } else if (u) {
          colour = WOOD;
        } else {
          colour = '#5e3f3a';
        }
        s.set(x, y, 65, colour);
      }
    }
  }
  // the belfry, and a steep slate roof on it
  for (const x of [-9, -1]) {
    for (const z of [65, 73]) {
      s.fill(x, 15, z, 1, 4, 1, TRIM);
    }
  }
  for (let n = 0, y = 19; n < 5; n++) {
    const w = 9 - n * 2,
      x0 = -9 + n,
      z0 = 65 + n;
    if (n) {
      s.fill(x0, y, z0, w, 1, w, SLATE);
      y++;
    }
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < w; k++) {
        let slope;
        if (i == 0) {
          slope = { a: 0.5, bx: 1 };
        } else if (i == w - 1) {
          slope = { a: 0.5, bx: -1 };
        } else if (k == 0) {
          slope = { a: 0.5, bz: 1 };
        } else if (k == w - 1) {
          slope = { a: 0.5, bz: -1 };
        } else {
          slope = {};
        }

        s.set(x0 + i, y, z0 + k, w == 1 ? TRIM : SLATE, slope);
      }
    }
    y++;
  }
  // a piece of the south face fell out long ago
  for (const [x, y] of [
    [-6, 11],
    [-5, 11],
    [-5, 12],
    [-4, 11],
    [-4, 12],
    [-4, 13],
    [-3, 12],
  ]) {
    s.del(x, y, 73);
  }

  // the nave: what is left of its walls, tall windows, a door on each side
  const high = { 64: [8, 8, 7, 7, 6, 6, 5, 5, 6, 6, 6, 4, 3], 75: [9, 7, 6, 6, 5, 5, 6, 7, 6, 4, 3, 3, 2] };
  for (const z of [64, 75]) {
    for (let x = 0; x < 13; x++) {
      const h = high[z][x],
        door = x >= 5 && x <= 7,
        win = x == 2 || x == 3 || x == 9 || x == 10;
      for (let y = 0; y < h; y++) {
        if (!(door && y < 4) && !(win && y >= 1 && y < (x == 2 || x == 10 ? 4 : 5))) {
          s.set(x, y, z, stones(x, y, z));
        }
      }
    }
  }
  for (const x of [0, 4, 11]) {
    for (const z of [63, 76]) {
      s.fill(x, 0, z, 1, 3, 1, STONE[1]);
      s.set(x, 3, z, TRIM, { a: 0.5, bz: z < 70 ? 1 : -1 });
    }
  }
  // the east gable, its arch and the rose window
  for (let z = 64; z <= 75; z++) {
    const h = 7 + Math.min(z - 64, 75 - z) - (z == 66 || z == 67 ? 2 : 0);
    for (let y = 0; y < h; y++) {
      if (!(z >= 68 && z <= 71 && y < 5)) {
        s.set(13, y, z, stones(13, y, z));
      }
    }
    s.set(13, h, z, TRIM);
  }
  for (const [z, y] of [
    [69, 7],
    [70, 7],
    [68, 8],
    [71, 8],
    [69, 9],
    [70, 9],
  ]) {
    s.set(13, y, z, GLASS, { glass: 1 });
  }
  for (const z of [69, 70]) {
    s.set(13, 8, z, AMBER, { glass: 1 });
  }
  for (const z of [68, 71]) {
    s.set(13, 4, z, TRIM);
    paint(s, 13, 5, z, TRIM);
  }
  // an altar, and two pews somebody threw about
  s.fill(9, 0, 65, 3, 1, 1, TRIM);
  s.fill(1, 0, 65, 3, 1, 1, WOOD);
  s.fill(1, 0, 73, 1, 1, 2, WOOD);

  // the bridge from the mausoleum roof to the tower, on two pairs of legs beside the road
  s.fill(-24, 4, 68, 15, 1, 3, (i, j, k) => {
    if (k == 1) {
      return FLAG;
    }
    if (i % 2) {
      return TRIM;
    }
    return STONE[2];
  });
  for (const x of [-20, -11]) {
    for (const z of [68, 70]) {
      s.fill(x, 0, z, 1, 4, 1, (i, j) => (j ? STONE[1] : MOSS));
    }
  }
  for (const [x, z] of [
    [-19, 68],
    [-19, 70],
    [-12, 68],
    [-12, 70],
  ]) {
    s.set(x, 3, z, STONE[1]);
  }
  return s;
}

// ---------- the mausoleum: the crypt below, a ramp to its roof
function tomb() {
  const s = new Plan('graveyard_tomb');
  for (let x = -35; x <= -25; x++) {
    for (let z = 64; z <= 74; z++) {
      const ex = x == -35 || x == -25,
        ez = z == 64 || z == 74,
        corner = ex && ez;
      s.set(x, 4, z, ex || ez ? TRIM : SLATE);
      if (!ex && !ez) {
        continue;
      }
      const door = ez ? x >= -31 && x <= -29 : x == -25 && z >= 68 && z <= 70;
      for (let y = 0; y < 4; y++) {
        if (!(door && y < 3)) {
          s.set(x, y, z, corner || y == 3 ? TRIM : stones(x, y, z));
        }
      }
    }
  }
  // a gable over both fronts
  for (const z of [64, 74]) {
    s.fill(-33, 5, z, 7, 1, 1, STONE[2]);
    s.fill(-31, 6, z, 3, 1, 1, TRIM);
  }
  rise(s, -37, 0, 70, 5, 2, 'n', 1, (i) => (i % 2 ? STONE[2] : TRIM));
  s.fill(-37, 4, 67, 2, 1, 3, STONE[2]);
  s.fill(-37, 0, 67, 1, 4, 1, STONE[1]);
  // the one who has the best place
  s.fill(-31, 0, 68, 2, 1, 3, (i, j, k) => (k == 1 ? SLATE : TRIM));
  return s;
}

export default {
  at: 's',
  name: 'Graveyard',
  wave: 8,
  sign: '#c3a6ff',
  skin: ['#8e90b4', '#767a9f'],
  kinds: ['digger', 'ghost'],
  // churchyard wall: iron spikes, and a candle somebody left on every third stretch
  top(b, x, l, n) {
    b.box(TRIM, l, 0.18, 1, x, 3.06, 0, 0.03);
    b.box(IRON, l, 0.08, 0.08, x, 3.5, 0, 0);
    for (let i = 0; i < l * 2; i++) {
      const u = x - l / 2 + 0.25 + i * 0.5;
      b.box(IRON, 0.07, 0.6, 0.07, u, 3.43, 0, 0);
      b.add(new ConeGeometry(0.1, 0.26, 4), IRON, b.at(u, 3.86, 0));
    }
    if (n % 3 == 1) {
      b.thing('extra_candle', x, 3.15, 0.36, 0, 1.3);
    }
  },
  spawns: [
    [-39, 50, 'grave'],
    [-5, 49, 'hole'],
    [36, 50, 'grave'],
    [31, 70, 'grave'],
    [-29, 87, 'hole'],
    [5, 87, 'grave'],
    [33, 88, 'gap'],
  ],
  crates: [
    [-33, 66, 5],
    [-4.5, 69.5, 10],
    [-27.5, 72, 0],
    [10, 69.5, 0],
    [41, 70, 0],
    [-24, 87, 0],
  ],
  power: [
    [-32.5, 70, 0],
    [-28, 69, 5],
    [-4.5, 69.5, 5],
    [-15.5, 69.5, 5],
    [-7, 69, 15],
    [3, 69.5, 0],
    [7, 55, 0],
    [27, 79, 0],
  ],
  players: [
    [-6, 58],
    [10, 58],
    [22, 70],
    [-22, 79],
    [2, 80],
  ],
  props: [
    { k: 'bell', x: -4.5, y: 15, z: 69.5 },
    { k: 'barrel', x: -21.5, z: 65 },
    { k: 'barrel', x: 23, z: 66 },
    { k: 'gas', x: -41.5, z: 70 },
    { k: 'gas', x: 16.5, z: 74 },
    { k: 'glass', x: -30.5, y: 1, z: 68.5 },
    { k: 'glass', x: 9.5, y: 1, z: 65.5 },
    { k: 'glass', x: 25, y: 0, z: 72.5 },
    { k: 'trash', x: -22.5, z: 75 },
    { k: 'trash', x: 17, z: 65 },
    { k: 'tire', x: 37, z: 66 },
  ],
  plans() {
    return [chapel(), tomb()];
  },

  dress({ b, g, lights, glow, root, r, m, post, hang, odd, lamp }) {
    const soft = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const wisp = new MeshBasicMaterial({ color: '#9fffd8', transparent: true, opacity: 0.55, depthWrite: false });
    m.own.push(soft, wisp);
    const halos = new Batch();
    let halo = 0;
    // the warm patch a bunch of candles throws on the floor
    const warm = (x, z, rad, y = 0) => {
      const c = new CircleGeometry(rad, 14),
        n = c.attributes.position.count,
        col = [];
      for (let i = 0; i < n; i++) {
        col.push(...(i ? [0, 0, 0] : [0.5, 0.27, 0.08]));
      }
      c.rotateX(-Math.PI / 2);
      const P = c.attributes.position,
        s = halos.p.length / 3;
      for (let i = 0; i < n; i++) {
        halos.p.push(P.getX(i) + x, y + 0.09 + (halo % 23) * 0.0045, P.getZ(i) + z);
        halos.n.push(0, 1, 0);
        halos.c.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
      }
      for (const v of c.index.array) {
        halos.i.push(s + v);
      }
      halo++;
    };
    // the many on the ground are drawn at once, the others go into the batch of what they stand on
    const stubs = [];
    const candle = (x, z, y = 0, wax?) => {
      const q = [x, y, z],
        size = 0.7 + r() * 0.67,
        turn = r() * 6.3;
      if (wax) {
        wax.thing('extra_candle', ...q, turn, size);
      } else {
        stubs.push([...q, turn, size]);
      }
    };
    // n of them between two circles
    const ring = (x, z, n, inner, outer, y = 0, wax?) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + r(),
          d = inner + (outer - inner) * Math.sqrt(r());
        candle(x + Math.cos(a) * d, z + Math.sin(a) * d, y, wax);
      }
    };

    // ---------- ground: sour grass, flag paths from the gates, the floors
    flat(g, '#566654', 88, 47, 0, 68.5, 0.021);
    for (let i = 0; i < 46; i++) {
      const x = r() * 80 - 40,
        z = 49 + r() * 39;
      disc(g, ['#4d5c52', '#657558', '#5f5a62'][i % 3], 1.4 + r() * 2.4, x, z, 0.022 + i * 0.00006, 9);
    }
    const slab = (x, z, w, d, i) =>
      flat(
        g,
        ['#77748f', '#6c6985', '#7f7c98'][i % 3],
        w * 0.8,
        d * 0.82,
        x,
        z,
        0.027 + (i % 5) * 0.0009,
        (r() - 0.5) * 0.16,
      );
    // from the north gate to the arch of the east gable, and along both walks
    for (let i = 0, z = 46; z < 61; z += 1.5, i++) {
      slab(18.5 + (r() - 0.5) * 0.5, z, 3.2, 1.2, i);
    }
    for (let i = 0, x = -10; x < 41; x += 2.1, i++) {
      slab(x, 59.5 + (r() - 0.5) * 0.6, 1.4, 2.6, i);
      slab(x, 79.5 + (r() - 0.5) * 0.6, 1.4, 2.6, i + 1);
    }
    for (let i = 0, x = -41; x < -20; x += 2.1, i++) {
      slab(x, 59.5 + (r() - 0.5) * 0.6, 1.4, 2.6, i);
      slab(x, 79.5 + (r() - 0.5) * 0.6, 1.4, 2.6, i + 2);
    }
    for (let i = 0, z = 61.5; z < 64; z += 1.4, i++) {
      slab(6.5, z, 2.8, 1.1, i);
      slab(-29.5, z, 2.8, 1.1, i + 1);
    }
    flat(g, '#5b5678', 14, 12, 6.5, 70, 0.033);
    flat(g, '#514c6e', 11, 11, -29.5, 69.5, 0.034);
    flat(g, '#5b5678', 9, 9, -4.5, 69.5, 0.035);
    for (let x = 1; x < 13; x += 2) {
      for (let z = 66; z < 75; z += 2) {
        flat(g, '#7b7899', 1.8, 1.8, x + (z % 4) / 4, z, 0.037 + (x % 4) * 0.0004);
      }
    }
    // the red carpet, half of it eaten
    flat(g, '#8c3354', 9.5, 2.2, 6, 69.9, 0.042);
    flat(g, '#c89445', 9.5, 0.14, 6, 68.9, 0.047);
    flat(g, '#c89445', 9.5, 0.14, 6, 70.9, 0.048);
    for (let i = 0; i < 70; i++) {
      const x = r() * 84 - 42,
        z = r() < 0.5 ? 46 + r() * 8 : 84 + r() * 7;
      if (Math.abs(x + 15) > 4) {
        weed(b, x, z, r, 0.7 + r() * 0.6);
      }
    }

    // ---------- stones: four shapes, none of them straight
    const grave = (x, z, kind, yaw) => {
      const tip = (r() - 0.5) * 0.3,
        c = r() < 0.2 ? '#7f9a86' : STONE[Math.floor(r() * 3)],
        tall = 0.9 + r() * 0.7;
      b.thing('shared_grave' + [1, 2, 1, 3][kind], x, 0, z, [0, yaw, tip * 0.5], Math.min(1.15, 0.55 + tall * 0.36), c);
      post(x, z, 0.42, tall);
    };
    // a plot of them: the mound before each, and now and then a candle or three
    const plot = (x0, x1, z, dx, face) => {
      for (let x = x0; x <= x1; x += dx) {
        if (r() < 0.12) {
          continue;
        }
        const px = x + (r() - 0.5) * 0.9,
          pz = z + (r() - 0.5) * 0.8;
        grave(px, pz, Math.floor(r() * 4), (r() - 0.5) * 0.45 + (face < 0 ? Math.PI : 0));
        flat(
          g,
          r() < 0.5 ? '#5c4a56' : '#4f5a48',
          1.1,
          1.9,
          px,
          pz + face * 1.25,
          0.044 + r() * 0.008,
          (r() - 0.5) * 0.2,
        );
        if (r() < 0.5) {
          ring(px, pz + face * 0.55, 1 + Math.floor(r() * 4), 0, 0.45);
        }
      }
    };
    plot(-34, -24, 47.5, 3.4, 1);
    plot(-34, -22, 52, 3.4, 1);
    plot(-1, 13, 46.8, 3.5, 1);
    plot(25, 33, 46.8, 3.4, 1);
    plot(40, 43, 47, 3, 1);
    plot(25, 42, 53, 3.4, -1);
    plot(-42, -34, 86.5, 3.6, 1);
    plot(-24, -22, 89.5, 3, -1);
    plot(-8, 1, 86.5, 3.2, 1);
    plot(10, 27, 86.5, 3.4, 1);
    plot(-7, 14, 90, 3.4, -1);
    plot(38, 42, 87, 3.4, 1);
    plot(25, 37, 65.5, 4, 1);
    plot(25, 37, 75, 4, -1);

    // ---------- the fresh graves: pits with planks, heaps, the digger's things
    const heap = (x, z, s) => {
      b.ball(DIRT, 1.1 * s, x, 0, z, 0.05, 0.55, 9);
      b.ball('#6b5060', 0.7 * s, x + 0.6 * s, 0, z + 0.4 * s, 0.04, 0.7, 8);
    };
    const pit = (x, z, yaw) => {
      flat(g, '#6b5060', 2, 3.2, x, z, 0.06, yaw);
      flat(g, PIT, 1.4, 2.6, x, z, 0.068, yaw);
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (const u of [-0.86, 0.86]) {
        b.box(WOOD, 0.24, 0.12, 2.9, x + c * u, 0.08, z - s * u, 0.03, yaw);
      }
      heap(x + c * 2, z - s * 2, 0.85);
      post(x + c * 2.1, z - s * 2.1, 0.8, 0.6);
    };
    pit(27.5, 69.5, 0.12);
    pit(36, 72, -0.3);
    pit(-38, 89, 1.5);
    pit(20, 89.5, 1.65);
    // an open coffin leaning on its heap, its tenant sitting beside it with a mug
    b.box(WOOD, 1, 0.3, 2.3, 33.6, 0.5, 74.3, 0.05, [0, 0.5, 0.5]);
    b.box('#8c3354', 0.7, 0.06, 1.9, 33.5, 0.68, 74.3, 0, [0, 0.5, 0.5]);
    b.box(STONE[1], 1.1, 0.5, 0.8, 34.9, 0.25, 75.9, 0.05);
    const [u, v, w] = skeleton(b, 34.9, 0.57, 75.55, Math.PI - 0.4, {
      lean: -0.06,
      legs: [
        [0.86, 0.08],
        [0.86, 0.08],
      ],
      arms: [
        [0.15, 0.25],
        [1.5, -0.1],
      ],
    }).hands[0];
    b.cyl('#ee2f78', 0.14, 0.12, 0.26, u, v + 0.08, w, 0.025, 8);
    post(34.9, 75.6, 0.7, 1.4);
    // shovel stuck in a heap, a barrow, a lantern
    const shovel = (x, z, lean) => {
      b.beam(WOOD, 0.06, [x, 0.3, z], [x + lean, 1.9, z], 0.03, 5);
      b.box(WOOD, 0.34, 0.09, 0.09, x + lean, 1.92, z, 0.02);
      b.box(IRON, 0.4, 0.55, 0.07, x - lean * 0.1, 0.4, z, 0.03, [0, 0, -lean * 0.6]);
    };
    shovel(29.7, 69.2, 0.45);
    shovel(-38.6, 87.4, -0.3);
    b.box('#5f8a6c', 1.4, 0.55, 0.9, 23.5, 0.75, 73.6, 0.05, [0, 0.3, 0.1]);
    b.ball(DIRT, 0.5, 23.5, 1, 73.6, 0.03, 0.6, 7);
    b.thing('shared_wheel', 24.4, 0.36, 73.9, Math.PI / 2, 0.45);
    for (const v of [-0.35, 0.35]) {
      b.beam(WOOD, 0.06, [24.1, 0.6, 73.8 + v], [22.2, 0.75, 73.2 + v], 0.02, 5);
    }
    post(23.4, 73.6, 0.7, 1.1);
    const lantern = (x, y, z) => {
      b.box(IRON, 0.34, 0.08, 0.34, x, y + 0.04, z, 0.02);
      b.cyl(IRON, 0.02, 0.26, 0.2, x, y + 0.55, z, 0.02, 4);
      lights.box(AMBER, 0.22, 0.34, 0.22, x, y + 0.26, z, 0);
      warm(x, z, 1.8, y);
    };
    lantern(29, 0, 71.6);
    lantern(-37, 0, 88);

    // ---------- the iron fence, in pieces
    const fence = (x0, x1, z) => {
      for (let x = x0, i = 0; x <= x1 + 0.01; x += 0.5, i++) {
        const end = i % 6 == 0,
          h = end ? 2 : 1.6 + (hash(9, i + z * 7) < 0.12 ? -0.5 : 0),
          lean = hash(10, i + z * 3) < 0.08 ? 0.2 : 0;
        b.box(IRON, end ? 0.14 : 0.07, h, end ? 0.14 : 0.07, x, h / 2, z, 0, [0, 0, lean]);
        b.add(
          new ConeGeometry(end ? 0.14 : 0.09, 0.26, 4),
          end ? TRIM : IRON,
          b.at(x - (Math.sin(lean) * h) / 2, h + 0.1, z, 0, 0, lean),
        );
        if (i % 2 == 0) {
          post(x, z, 0.3, 1.6);
        }
      }
      for (const y of [0.35, 1.35]) {
        b.box(IRON, x1 - x0, 0.09, 0.09, (x0 + x1) / 2, y, z, 0.02);
      }
    };
    fence(-36, -31, 55);
    fence(-26, -22, 55);
    fence(25, 31, 55.4);
    fence(35, 38.5, 55.4);
    fence(-37, -33, 83.6);
    fence(-25, -21.5, 83.6);
    fence(-7, -2, 83.8);
    fence(9, 14, 83.8);
    fence(22, 28, 83.8);
    fence(35, 40, 83.8);

    // ---------- the angel who lost her head
    const AX = 3,
      AZ = 51.5;
    disc(g, '#8a87a6', 3.3, AX, AZ, 0.055, 20);
    disc(g, '#6e6a8c', 2.7, AX, AZ, 0.062, 20);
    b.box(STONE[1], 3, 0.6, 3, AX, 0.3, AZ, 0.07);
    b.box(TRIM, 2.3, 0.3, 2.3, AX, 0.75, AZ, 0.05);
    b.box(STONE[0], 1.8, 1.6, 1.8, AX, 1.7, AZ, 0.06);
    b.box(TRIM, 2.2, 0.3, 2.2, AX, 2.65, AZ, 0.05);
    post(AX, AZ, 1.6, 2.8);
    post(AX, AZ, 0.8, 4.4, 2.8);
    b.cyl(TRIM, 0.5, 1.05, 2.5, AX, 4.05, AZ, 0.07, 12);
    b.cyl(TRIM, 0.62, 0.5, 1.1, AX, 5.85, AZ, 0.06, 12);
    b.ball(TRIM, 0.66, AX, 6.35, AZ, 0.05, 0.55, 10);
    b.cyl(STONE[1], 0.19, 0.22, 0.36, AX, 6.8, AZ, 0.04, 8);
    b.ball(PIT, 0.15, AX, 6.99, AZ, 0, 0.35, 7);
    for (const s of [-1, 1]) {
      // arms held to pray
      b.beam(TRIM, 0.17, [AX + s * 0.6, 6.1, AZ], [AX + s * 0.6, 5.2, AZ - 0.45], 0.04, 7);
      b.beam(TRIM, 0.14, [AX + s * 0.6, 5.2, AZ - 0.45], [AX + s * 0.08, 5.6, AZ - 0.75], 0.04, 7);
      // a wing: a bone along the top and feathers hanging from it
      const top = [
        [0.35, 5.9],
        [1.4, 7.7],
        [2.5, 8.3],
        [3.4, 7.7],
      ];
      for (let i = 1; i < top.length; i++) {
        b.beam(
          TRIM,
          0.2 - i * 0.03,
          [AX + s * top[i - 1][0], top[i - 1][1], AZ + 0.5],
          [AX + s * top[i][0], top[i][1], AZ + 0.5],
          0.05,
          7,
        );
      }
      // long ones below, a row of short ones over their roots
      const feather = (u, y, l, w, turn, v, c) =>
        b.add(
          new SphereGeometry(1, 8, 6).scale(w, l / 2, 0.09),
          c,
          b.at(AX + s * u + (s * Math.sin(turn) * l) / 2, y - (Math.cos(turn) * l) / 2, AZ + v, 0, 0, s * turn),
          0.035,
        );
      [
        [0.6, 6.3, 1.5],
        [1, 6.9, 2.2],
        [1.45, 7.5, 2.7],
        [1.95, 7.95, 3],
        [2.5, 8.2, 3],
        [3, 8.05, 2.7],
        [3.35, 7.75, 2.2],
      ].forEach(([u, y, l], i) =>
        feather(u, y, l, 0.27, 0.05 + i * i * 0.021, 0.5 + (i % 2) * 0.05, i % 2 ? STONE[2] : TRIM),
      );
      [
        [0.7, 6.4],
        [1.15, 7.2],
        [1.7, 7.8],
        [2.3, 8.2],
        [2.9, 8.15],
      ].forEach(([u, y], i) => {
        for (const v of [0.4, 0.62]) {
          feather(u, y, 1.15, 0.3, 0.2 + i * 0.1, v, TRIM);
        }
      });
    }
    b.cyl(INK, 0.02, 0.02, 0.1, AX, 5.6, AZ - 0.8, 0, 4);
    b.ball('#e0525f', 0.16, AX, 5.68, AZ - 0.8, 0.02, 1, 7);
    // her head, where it came down, and who mourns it
    b.ball(TRIM, 0.52, 6.4, 0.45, 53.3, 0.06, 1.05, 12);
    b.ball(STONE[1], 0.54, 6.48, 0.58, 53.22, 0.03, 0.75, 10);
    for (const u of [-0.17, 0.17]) {
      b.ball(INK, 0.07, 6.35 + u, 0.5, 53.78, 0, 0.35, 6);
    }
    post(6.4, 53.3, 0.55, 0.9);
    ring(6.4, 53.4, 14, 0.75, 1.25);
    warm(6.4, 53.4, 2.2);
    ring(AX, AZ, 70, 1.75, 3);
    warm(AX, AZ, 5.2);
    for (const u of [-1.2, -0.7, 0.7, 1.2]) {
      for (const v of [-1.2, 1.2]) {
        candle(AX + u, AZ + v, 0.9);
      }
    }
    for (const u of [-0.9, -0.45, 0, 0.45, 0.9]) {
      candle(AX + u, AZ - 1, 2.8);
    }

    // ---------- inside the chapel: the big bell that came down, and who stood under it
    const bx = 9.6,
      bz = 72.4;
    // lying on its side: u runs from the mouth to the crown
    const bell = (top, bot, h, u, c = BRONZE) => b.cyl(c, top, bot, h, bx + u, 1.4, bz, 0.06, 16, [0, 0, -Math.PI / 2]);
    bell(1.25, 1.5, 0.5, -0.8, '#a8743a');
    bell(1.05, 1.25, 0.8, -0.15);
    bell(0.85, 1.05, 0.8, 0.65);
    bell(0.5, 0.85, 0.35, 1.2);
    bell(0.25, 0.25, 0.4, 1.55, '#a8743a');
    bell(1.58, 1.58, 0.16, -1.08, '#e0b060');
    bell(1.3, 1.3, 0.02, -1.17, '#33200f');
    for (const s of [-0.35, 0.35]) {
      b.beam('#4f6a8a', 0.2, [bx - 1.2, 0.55, bz + s], [bx - 2.5, 0.2, bz + s * 1.6], 0.04, 7);
      b.box('#7a4a36', 0.3, 0.6, 0.36, bx - 2.72, 0.3, bz + s * 1.75, 0.045, [0, 0, 0.2]);
    }
    for (const s of [-1, 1]) {
      post(bx + s * 0.7, bz, 1.3, 2.8);
    }
    ring(10.5, 66.6, 22, 0.1, 1.4);
    warm(10.5, 66.5, 3);
    const altar = new Batch();
    for (let i = 0; i < 12; i++) {
      candle(9.15 + i * 0.24, 65.35 + (i % 3) * 0.22, 1, altar);
    }
    hang(altar.mesh(mats.decor), [
      [9, 0, 65],
      [11, 0, 65],
    ]);
    ring(1.3, 69, 9, 0.1, 0.5);
    ring(-7, 72, 11, 0.1, 0.7);
    warm(-7, 72, 1.8);
    // the iron on the great door, and what people leave in front of it
    const iron = new Batch();
    for (const y of [0.8, 2.6]) {
      for (const u of [-1, 1]) {
        iron.box(INK, 1.15, 0.16, 0.08, -4.5 + u * 0.85, y, 64.94, 0.02);
        for (let i = 0; i < 3; i++) {
          iron.box(BRONZE, 0.09, 0.09, 0.06, -4.5 + u * (0.45 + i * 0.4), y, 64.88, 0);
        }
      }
    }
    for (const x of [-4.8, -4.2]) {
      iron.cyl(BRONZE, 0.2, 0.2, 0.06, x, 1.8, 64.93, 0.025, 10, [Math.PI / 2, 0, 0]);
      iron.cyl(INK, 0.11, 0.11, 0.08, x, 1.8, 64.92, 0, 8, [Math.PI / 2, 0, 0]);
    }
    hang(iron.mesh(mats.decor), [
      [-6, 1, 65],
      [-4, 1, 65],
    ]);
    for (const x of [-6.6, -2.4]) {
      ring(x, 64.4, 8, 0, 0.4);
      warm(x, 64.3, 1.8);
    }
    // candles up in the tower, for whoever rings
    const up = new Batch();
    for (const [x, z] of [
      [-7.4, 72.4],
      [-1.9, 72.4],
      [-7.4, 66.6],
    ]) {
      ring(x, z, 6, 0, 0.4, 15, up);
    }
    hang(up.mesh(mats.decor), [
      [-7, 14, 72],
      [-2, 14, 72],
    ]);
    // two coils of rope down from the bell beam
    const rig = new Batch();
    rig.beam(WOOD, 0.16, [-8, 18.5, 69.5], [-1, 18.5, 69.5], 0.05, 6);
    rig.rope(WAX, 0.04, [-4.5, 18.4, 69.5], [-4.5, 16, 69.5], 0, 3);
    rig.rope(WAX, 0.035, [-2.5, 18.4, 69.5], [-0.5, 13, 72], 1.4, 8);
    hang(rig.mesh(mats.decor, true), [
      [-9, 18, 68],
      [-1, 18, 70],
    ]);

    // ---------- the clock, stopped at twelve, and the cross on the roof
    const clock = (x, y, z, yaw, hold) => {
      const c = new Batch().thing('extra_clock', 0, 0, 0, 0, 2.7);
      c.box(INK, 0.15, 0.95, 0.06, 0, 0.4, 0.5, 0);
      c.box(INK, 0.13, 0.7, 0.06, 0.08, 0.28, 0.54, 0, [0, 0, -0.25]);
      c.cyl(INK, 0.14, 0.14, 0.12, 0, 0, 0.54, 0, 8, [Math.PI / 2, 0, 0]);
      const o = new Group();
      o.position.set(x, y, z);
      o.rotation.y = yaw;
      o.add(c.mesh(mats.decor, true));
      hang(o, hold);
    };
    clock(-4.5, 12.4, 65, Math.PI, [
      [-7, 12, 65],
      [-5, 14, 65],
      [-2, 12, 65],
    ]);
    clock(-9, 12.4, 69.5, -Math.PI / 2, [
      [-9, 12, 66],
      [-9, 14, 70],
      [-9, 12, 72],
    ]);
    const cross = new Batch();
    cross.box(BRONZE, 0.26, 2.8, 0.26, -4.5, 29.3, 69.5, 0.06);
    cross.box(BRONZE, 1.6, 0.26, 0.26, -4.5, 29.9, 69.5, 0.06, [0, 0, 0.22]);
    cross.ball(BRONZE, 0.3, -4.5, 28.1, 69.5, 0.05, 1, 8);
    hang(cross.mesh(mats.decor, true), [[-5, 27, 69]]);
    // ivy up the corners and along the nave
    const ivy = (x, y, z, n, along, hold) => {
      const v = new Batch();
      for (let i = 0; i < n; i++) {
        v.ball(
          i % 3 ? MOSS : '#4d7358',
          0.2 + r() * 0.22,
          x + (along == 'x' ? r() * 1.8 - 0.9 : 0),
          y - i * 0.34 - r() * 0.2,
          z + (along == 'z' ? r() * 1.8 - 0.9 : 0),
          0.03,
          0.8,
          6,
        );
      }
      hang(v.mesh(mats.decor, true), hold);
    };
    ivy(-7.6, 8.6, 64.95, 14, 'x', [
      [-8, 4, 65],
      [-8, 8, 65],
    ]);
    ivy(-9.05, 13, 72, 12, 'z', [
      [-9, 9, 73],
      [-9, 12, 73],
    ]);
    ivy(1, 7.6, 63.95, 10, 'x', [
      [0, 4, 64],
      [1, 6, 64],
    ]);
    ivy(14.05, 8, 66, 13, 'z', [
      [13, 3, 65],
      [13, 6, 66],
    ]);

    // ---------- the mausoleum: columns at its doors, urns, R.I.P. and the crypt
    for (const [z, d] of [
      [63.55, -1],
      [74.45, 1],
    ]) {
      for (const x of [-32, -28]) {
        b.box(TRIM, 0.9, 0.24, 0.9, x, 0.12, z, 0.04);
        b.cyl(TRIM, 0.28, 0.34, 2.8, x, 1.64, z, 0.05, 10);
        b.box(TRIM, 0.86, 0.28, 0.86, x, 3.18, z, 0.04);
        post(x, z, 0.4, 3.2);
        ring(x + 0.2, z + d * 0.85, 7, 0, 0.45);
      }
    }
    warm(-30, 62.6, 2.8);
    warm(-30, 75.6, 2.8);
    const rip = new Batch(),
      ripf = new Batch(),
      sign = new Group();
    word(ripf, ripf, 'RIP', 0, 0, 0.19, '#ffd76a');
    rip.box('#2a2040', 2.1, 0.92, 0.16, 0, 0, 0, 0.05);
    sign.position.set(-29.5, 4.05, 63.84);
    sign.rotation.y = Math.PI;
    sign.add(rip.mesh(mats.decor, true), odd(ripf.mesh(glow), 31));
    hang(sign, [
      [-31, 3, 64],
      [-29, 3, 64],
      [-30, 4, 64],
    ]);
    const urns = new Batch(),
      urnf = new Batch();
    for (const x of [-34.5, -24.5]) {
      for (const z of [64.5, 74.5]) {
        urns.cyl(SLATE, 0.4, 0.2, 0.7, x, 5.35, z, 0.05, 8);
        urnf.add(new ConeGeometry(0.26, 0.7, 6), '#8dffc8', urnf.at(x, 6.05, z));
        urnf.add(new ConeGeometry(0.15, 0.45, 6), '#e4fff0', urnf.at(x + 0.08, 5.95, z - 0.12));
      }
    }
    for (let i = 0; i < 11; i++) {
      candle(-33.6 + i * 0.25, 73.1 - r() * 0.3, 5, urns);
      candle(-33.9 + r() * 0.4, 66.5 + i * 0.33, 5, urns);
    }
    hang(urns.mesh(mats.decor, true), [
      [-35, 4, 64],
      [-25, 4, 74],
    ]);
    hang(urnf.mesh(glow), [
      [-35, 4, 64],
      [-25, 4, 74],
    ]);
    for (const [x, z] of [
      [-33.4, 65.6],
      [-26.6, 65.6],
      [-33.4, 72.4],
      [-26.6, 72.4],
    ]) {
      ring(x, z, 10, 0, 0.6);
      warm(x, z, 2);
    }
    // skulls in the corner, as they are in a crypt
    for (const [x, y, z] of [
      [-33.4, 0.2, 66.8],
      [-33.5, 0.2, 67.4],
      [-33.3, 0.2, 68],
      [-33.45, 0.55, 67.1],
      [-33.4, 0.55, 67.7],
      [-33.5, 0.9, 67.4],
    ]) {
      b.thing('extra_skel_skull', x, y - 0.2, z, Math.PI / 2, 1.1);
    }

    // ---------- dead trees and their crows
    const crow = (x, y, z, yaw = r() * 6.3) => b.thing('extra_crow_body', x, y, z, yaw, 0.85);
    for (const [x, z, h] of [
      [-41.5, 54, 9],
      [-20.6, 49, 7],
      [-9, 53, 8.5],
      [41.5, 53.5, 9],
      [22.8, 49.5, 7],
      [-20.8, 86, 8],
      [-42, 90, 7],
      [18, 86, 9.5],
      [41.5, 90, 8],
      [40.5, 74, 7.5],
    ]) {
      snag(b, x, z, h, r, 0.07);
      post(x, z, h * 0.06, h * 0.6);
    }
    // a sawn branch for them to sit on
    for (const [x, z, y] of [
      [-9, 53, 5],
      [18, 86, 5.6],
      [-41.5, 54, 5.2],
    ]) {
      b.beam('#5c4660', 0.14, [x, y - 0.8, z], [x + 2, y, z], 0.04, 6);
      crow(x + 1.9, y, z, 1.4);
      crow(x + 1.2, y - 0.36, z, -1.2);
    }
    crow(-22, 5, 68.4, 3);
    crow(-13, 5, 70.4, 0.3);
    crow(AX + 3.4, 7.85, AZ + 0.5, -1.4);
    crow(1, 8, 64.5, 3);
    crow(-30.5, 7, 64.5, 2.6);
    crow(-36, 2.2, 55, 2);

    // ---------- lamps along the road
    for (const l of [
      [-19.8, 54, 0, 0],
      [-10.4, 60, Math.PI, 1],
      [-19.8, 81, 0, 0],
      [-10.4, 87, Math.PI, 0],
      [23.4, 63.6, -1.57, 0],
    ]) {
      lamp(...l, b);
    }

    // ---------- what moves: crows round the spire, and lights that should not be there
    const birds = Array.from({ length: 6 }, (_, i) => {
      const o = new Group(),
        [l, q] = [1, -1].map((s) => {
          const w = thing('extra_crow_wing', '', false);
          w.position.set(s * 0.15, 0.33, 0);
          return w;
        });
      q.rotation.y = Math.PI;
      o.add(thing('extra_crow_body', '', false), l, q);
      o.scale.setScalar(1.8);
      root.add(o);
      return { o, l, q, a: i * 1.9, r: 6.5 + (i % 3) * 2.2, y: 21.4 + i * 1.3, v: 0.32 + (i % 2) * 0.12 };
    });
    const puff = new Batch()
      .ball('#fff', 0.2, 0, 0, 0, 0, 1, 8)
      .ball('#fff', 0.12, 0.08, -0.27, 0, 0, 1, 7)
      .ball('#fff', 0.07, -0.02, -0.46, 0, 0, 1, 6)
      .ball('#fff', 0.04, -0.1, -0.6, 0, 0, 1, 5)
      .mesh(wisp).geometry;
    const souls = [
      [29, 70],
      [36, 72],
      [-29, 49],
      [6, 88],
      [-38, 86],
      [9, 68],
    ].map(([x, z], i) => {
      const o = new Mesh(puff, wisp);
      root.add(o);
      return { o, x, z, a: i * 2.1 };
    });

    const wax = crowd('extra_candle', stubs);
    wax.castShadow = false;
    root.add(wax);
    const flicker = halos.mesh(soft);
    flicker.geometry.setAttribute('color', new Float32BufferAttribute(halos.c, 3));
    root.add(flicker);
    return (t) => {
      // candle light never holds still
      soft.opacity = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.06;
      for (const q of birds) {
        const a = q.a + t * q.v,
          flap = Math.sin(t * 8 + q.a) * 0.7;
        q.o.position.set(-4.5 + Math.cos(a) * q.r, q.y + Math.sin(t * 0.8 + q.a), 69.5 + Math.sin(a) * q.r);
        q.o.rotation.y = -a;
        q.l.rotation.z = q.q.rotation.z = flap;
      }
      for (const q of souls) {
        q.o.position.set(
          q.x + Math.sin(t * 0.4 + q.a) * 1.6,
          1.7 + Math.sin(t * 1.3 + q.a) * 0.35,
          q.z + Math.cos(t * 0.31 + q.a) * 1.4,
        );
      }
    };
  },
};
