// Last Stop: a lonely petrol station and diner at a crossroads, late dusk. Made for the mode Zombies.
// The diner with its roof and the pumps are in the middle, what is left of the road trade stands around them,
// then comes a ring of other places: an arcade, a drive-in, a parking deck, a park, a shop, a car wash and a market.
// In Zombies eight more areas lie round that behind walls and open later, each in a file of its own in stop/.
// Every other mode has the middle only.
import {
  AdditiveBlending,
  CircleGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
} from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  thing,
  building,
  crateStack,
  rise,
  tidy,
  newMap,
  spot,
  hash,
  mats,
  blockAt,
  INK,
  CREAM,
  WAIT,
  can,
} from '../world/build.ts';
import { arena } from '../world/duel.ts';
import { plot, makeAreas, furnish } from './areas.ts';
import { walls } from './stop/walls.ts';
import {
  DIRT,
  PATCH,
  ROAD,
  PAINT,
  LINE,
  STEEL,
  IRON,
  RUST,
  PLANK,
  WOOD,
  RED,
  MINT,
  MUSTARD,
  GLASS,
  WEED,
  house,
  PINK,
  LIME,
  SKYBLUE,
  BANANA,
  LAMP,
  WRECKS,
  bare,
  plank,
  tube,
  word,
  frame,
  flat,
  disc,
  weed,
  shroom,
  snag,
  wreck,
} from './stop/kit.ts';
import motel from './stop/motel.ts';
import junkyard from './stop/junkyard.ts';
import playground from './stop/playground.ts';
import graveyard from './stop/graveyard.ts';
import circus from './stop/circus.ts';
import park from './stop/park.ts';
import power from './stop/power.ts';
import hospital from './stop/hospital.ts';

// the middle, where one starts. doors: where the gates to the four sides start
const MIDDLE = {
  name: 'Last Stop',
  doors: { w: [-26, 13], n: [-18, 22], s: [-18, 16], e: [-20, 13] },
  spawns: [
    [-15, -40, 'gap'],
    [12, -38, 'grave'],
    [38, -23, 'hole'],
    [39, 1.5, 'gap'],
    [39.5, 15.5, 'bus'],
    [18, 37.5, 'hole'],
    [-15, 39.5, 'gap'],
    [-38.5, 37, 'grave'],
    [-39.5, 15.5, 'gap'],
    [-38, -29, 'grave'],
    [-4, -21.6, 'grave'],
    [21.5, -20.5, 'hole'],
    [0, 21.8, 'gap'],
    [-21.6, 21.6, 'hole'],
  ],
  crates: [
    [-9.5, 0],
    [9, -7],
    [0, 13],
    [-15, -8],
    [16, 1],
    [3, -17],
    [17, -8, 5],
    [-3, -8, 10],
    [-4, 6, 6],
    [-15, 15.5],
    [4, 21.5],
    [-30.5, -17, 5],
    [-37, -8],
    [1, -29],
    [24, -28.5, 5],
    [36, -2],
    [30, 30, 5],
    [7, 31, 5],
    [-27, 36],
    [18.6, -31],
  ],
  power: [
    [-3, -6, 10],
    [-5, -8, 5],
    [3, 8, 6],
    [18, -11, 5],
    [12, 15.5, 4],
    [-9, -13],
    [1, -6],
    [16.7, -10.3],
    [15, 15.5],
    [-20.5, -15],
    [-6, 16],
    [-18.5, 5],
    [6.5, 12],
    [-30, -13],
    [-30, -9.5, 5],
    [-18, -21.5, 5],
    [0, -32],
    [28, -30],
    [29, -6, 8],
    [30, 8.5],
    [25.5, 17, 5],
    [31, 30],
    [6, 31.5],
    [-25, 30],
    [-32.5, -30.5],
  ],
  players: [
    [-21.5, -16],
    [1, -16],
    [21, -2],
    [16, 8],
    [1, 21],
    [-22, 7],
    [-36, -18],
    [-24, -27],
    [-15, -31],
    [13, -22.6],
    [36, -38],
    [36, -17],
    [36, 9],
    [36, 27],
    [12, 39],
    [-3, 33],
    [-20, 36],
    [-40, 22],
  ],
};
// in the order they open
const ROUND = [motel, junkyard, playground, graveyard, circus, park, power, hospital];

// sick green above, orange where the sun went
const SKY = ['#33604f', '#f29455', '#ffc48a', 2.2],
  HEMI = ['#d2f0bc', '#75567c', 1.55],
  FOG = [9, 78];
function earth(g, r, n = 160) {
  flat(g, DIRT, 640, 640, 0, 0, 0);
  for (let i = 0; i < n; i++) {
    disc(g, PATCH[i % 4], 1.2 + r() * 3.2, r() * 104 - 52, r() * 104 - 52, 0.004 + i * 0.00007, 9);
  }
  const o = rng(29);
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      d = 46 + o() * 48;
    disc(g, PATCH[i % 4], 1.6 + o() * 3.4, Math.cos(a) * d, Math.sin(a) * d, 0.0155 + i * 0.00004, 8);
  }
}
function roads(g, r) {
  flat(g, ROAD, 320, 7, 0, 15.5, 0.03);
  flat(g, ROAD, 7, 320, -15, 0, 0.032);
  for (let u = -96; u < 96; u += 3.4) {
    if (Math.abs(u + 15) > 4.5) {
      for (const s of [-0.22, 0.22]) {
        flat(g, LINE, 2.1, 0.18, u, 15.5 + s, 0.046);
      }
    }
    if (Math.abs(u - 15.5) > 4.5) {
      for (const s of [-0.22, 0.22]) {
        flat(g, LINE, 0.18, 2.1, -15 + s, u, 0.047);
      }
    }
  }
  // white edges, broken where the roads meet
  for (const [a, b] of [
    [-100, -18.7],
    [-11.3, 100],
  ]) {
    for (const s of [-3, 3]) {
      flat(g, PAINT, b - a, 0.16, (a + b) / 2, 15.5 + s, 0.044);
    }
  }
  for (const [a, b] of [
    [-100, 11.8],
    [19.2, 100],
  ]) {
    for (const s of [-3, 3]) {
      flat(g, PAINT, 0.16, b - a, -15 + s, (a + b) / 2, 0.045);
    }
  }
  for (let i = 0; i < 5; i++) {
    flat(g, PAINT, 0.6, 2.4, -17.5 + i * 1.25, 10.3, 0.048);
  }
  // cracks that wander, and holes in the tar
  for (let i = 0; i < 44; i++) {
    let x = i % 2 ? -18 + r() * 6 : r() * 64 - 32,
      z = i % 2 ? r() * 64 - 32 : 12.6 + r() * 5.8;
    const a = r() * 6.3;
    for (let k = 0; k < 4; k++) {
      const l = 0.5 + r() * 0.7,
        q = a + (r() - 0.5) * 1.7;
      flat(
        g,
        '#2e2440',
        l,
        0.09 - k * 0.016,
        x + (Math.cos(q) * l) / 2,
        z - (Math.sin(q) * l) / 2,
        0.052 + k * 0.0005,
        q,
      );
      x += Math.cos(q) * l;
      z -= Math.sin(q) * l;
    }
  }
  for (const [x, z, q] of [
    [-13.5, -9, 1],
    [-16.5, 7, 0.7],
    [4, 17, 0.9],
    [-4, 13.8, 0.6],
    [-15.5, 17, 1.2],
  ]) {
    disc(g, '#6d6078', q * 1.25, x, z, 0.05, 9);
    disc(g, '#342a46', q, x + 0.1, z, 0.056, 7);
  }
}
// dead hills, trees and a low sun beyond the edge, so that the world does not stop
// edge: where the map ends
function beyond(m, r, edge) {
  const b = new Batch(),
    h = new Batch(),
    glow = new Batch();
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283 + r() * 0.1,
      d = edge + 84 + r() * 34,
      q = 18 + r() * 20;
    h.ball(
      ['#5c4a63', '#665566', '#4f4a5c'][i % 3],
      q,
      Math.cos(a) * d,
      -q * 0.12,
      Math.sin(a) * d,
      0,
      0.34 + r() * 0.18,
      12,
    );
  }
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      d = edge + 3 + r() * 46,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (Math.max(Math.abs(x), Math.abs(z)) > edge + 3 && Math.abs(x + 15) > 6 && Math.abs(z - 15.5) > 6) {
      snag(b, x, z, 4 + r() * 5, r, d < edge + 12 ? 0.07 : 0);
    }
  }
  glow.cyl('#ffb45a', 17, 17, 1, -120, 13, -190, 0, 32, [Math.PI / 2, -0.56, 0]);
  for (const [x, y, z, w] of [
    [-60, 46, -190, 26],
    [40, 60, -180, 18],
    [170, 38, 40, 22],
    [-180, 52, 60, 24],
  ]) {
    for (const [u, v, q] of [
      [0, 0, 1],
      [0.8, -0.1, 0.7],
      [-0.9, -0.16, 0.6],
    ]) {
      glow.ball('#7d8a58', w * q, x + u * w, y + v * w, z, 0, 0.14, 10);
    }
  }
  const sky = new MeshBasicMaterial({ vertexColors: true, fog: false });
  (m.own ||= []).push(sky);
  m.root.add(h.mesh(mats.ground), b.mesh(mats.decor), glow.mesh(sky));
}

// ---------- the blocks
// boards in a few windows. Gives back the boarded cells of each side, for the crooked planks on top
function boards(s, x0, z0, w, d) {
  const sides = [[], [], [], []];
  for (const q of s.cells.values()) {
    if (!q.glass) {
      continue;
    }
    let n;
    if (q.z == z0 + d - 1) {
      n = 0;
    } else if (q.z == z0) {
      n = 1;
    } else if (q.x == x0 + w - 1) {
      n = 2;
    } else {
      n = 3;
    }
    const along = n < 2 ? q.x - x0 : q.z - z0;

    if (hash(21, n * 97 + ((along / 3) | 0) * 13 + ((q.y / 5) | 0) * 5 + 2) > 0.55) {
      continue;
    }
    q.c = plank(q.x, q.y, q.z);
    q.glass = 0;
    sides[n].push(q);
  }
  return sides;
}
function diner() {
  const s = building('diner', -7, -12, 14, 9, 10, MINT, GLASS, {
    band: RED,
    floor: '#c9a98a',
    open: [
      ['s', 2, 3],
      ['s', 9, 3],
      ['n', 9, 3],
      ['w', 3, 3],
      ['e', 3, 3],
      ['e', 2, 2, 1],
      ['s', 5, 4, 1],
      ['n', 9, 3, 1],
      ['w', 3, 3, 1],
      ['s', 6, 2, 2],
      ['w', 4, 2, 2],
      ['n', 10, 2, 2],
      ['e', 6, 2, 2],
    ],
  });
  // the counter and two booths
  s.fill(-2, 0, -8, 4, 1, 1, (i) => (i % 2 ? RED : CREAM));
  for (const [x, z] of [
    [-6, -5],
    [5, -11],
  ]) {
    s.set(x, 0, z, RED);
  }
  // the stairs up from outside
  rise(s, 7, 0, -10, 5, 2, 'w', 1, (i) => PLANK[i % 3]);
  return s;
}
function canopy() {
  const s = new Plan('pumproof');
  for (const x of [-6, 5]) {
    for (const z of [2, 9]) {
      s.fill(x, 0, z, 1, 5, 1, (i, j) => (j % 2 ? CREAM : RED));
    }
  }
  s.fill(-7, 5, 1, 14, 1, 10, (i, j, k) => {
    if (i == 0 || i == 13 || k == 0 || k == 9) {
      return RED;
    }
    if ((i + k) % 5) {
      return CREAM;
    }
    return '#d9cbb8';
  });
  rise(s, 7, 0, 4, 6, 2, 'w', 1, (i) => (i % 2 ? STEEL : '#a4a9bd'));
  return s;
}
function garage() {
  const s = building('garage', 12, -14, 10, 9, 5, '#d9783f', '#9fe8d0', {
    band: IRON,
    floor: STEEL,
    open: [
      ['w', 2, 5],
      ['s', 5, 3],
      ['s', 2, 3, 1],
      ['w', 3, 3, 1],
    ],
  });
  s.fill(19, 0, -9, 2, 1, 3, RED);
  for (const z of [-10, -9]) {
    s.set(20, 1, z, IRON);
  }
  return s;
}
// lies on its side: the underside looks south, the roof looks at the middle, the windows at the sky
function bus() {
  const s = new Plan('bus', { hard: 1 }),
    X = 10;
  for (let i = 0; i < 10; i++) {
    const x = X + i;
    for (let y = 0; y < 3; y++) {
      // a way out through the roof, so that nobody is trapped in the middle
      if (i < 4 || i > 5) {
        s.set(x, y, 13, y == 1 ? CREAM : MUSTARD);
      }
      s.set(x, y, 17, i % 4 == 2 ? '#3c3450' : IRON);
    }
    for (let z = 13; z < 18; z++) {
      const pane = z > 13 && z < 17 && i % 3;
      if (!(i == 7 && z > 13 && z < 17)) {
        let colour;
        if (pane) {
          colour = '#3b4a66';
        } else if (z == 15) {
          colour = RED;
        } else {
          colour = MUSTARD;
        }
        s.set(x, 3, z, colour, { glass: pane ? 1 : 0 });
      }
    }
  }
  return s;
}
function lowWalls() {
  const s = new Plan('walls'),
    stone = (x, y, z) => ['#a89a9c', '#968a94', '#b5a79f'][(x * 3 + y * 5 + z + 900) % 3];
  for (const [x, z, w, d] of [
    [-9, -19, 6, 1],
    [0, -19, 4, 1],
    [19, -2, 1, 3],
    [19, 5, 1, 5],
    [-8, 19, 5, 1],
    [3, 19, 5, 1],
    [-20, -4, 1, 7],
    [-20, -13, 1, 3],
    [-21, 5, 1, 5],
    [18, -17, 4, 1],
  ]) {
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < d; k++) {
        for (let y = 0; y < 2; y++) {
          if (!y || hash(31, (x + i) * 17 + z + k) < 0.7) {
            s.set(x + i, y, z + k, stone(x + i, y, z + k));
          }
        }
      }
    }
  }
  // a dumpster, crates and a car that will not start again
  s.fill(-5, 0, -16, 4, 2, 2, (i, j) => (j ? '#4f8a64' : '#3f6f55'));
  crateStack(s, -10, -11);
  crateStack(s, 8, 20);
  crateStack(s, 15, 4);
  s.fill(8, 0, -2, 2, 1, 5, SKYBLUE);
  s.fill(8, 1, -1, 2, 1, 2, '#3b4a66', { glass: 1 });
  tidy(s);
  return s;
}

// ---------- the blocks further out. Doors sit on multiples of 3: that is where bots and zombies look for a way (bots/nav.js)
function arcade() {
  const s = house('arcade', -34, -24, 8, 17, '#8f7fb8', SKYBLUE, {
    band: PINK,
    floor: '#6f6488',
    open: [
      ['e', 5, 2],
      ['e', 11, 2],
      ['w', 8, 2],
      ['w', 14, 2],
      ['s', 3, 2],
    ],
  });
  // a wall inside with a way through, and a few machines
  for (const x of [-33, -32, -29, -28]) {
    s.fill(x, 0, -17, 1, 4, 1, '#c9a0a8');
  }
  for (const z of [-19, -18, -14, -13]) {
    s.fill(-33, 0, z, 1, 2, 1, (i, j) => (j ? '#3b4a66' : WRECKS[z & 3]));
  }
  // to the roof from the yard, and from there over the road
  rise(s, -26, 0, -9, 5, 2, 'w', 1, (i) => PLANK[i % 3]);
  return s;
}
// a footbridge over each road, without rails to jump off anywhere
function bridges() {
  const s = new Plan('bridges'),
    deck = (at, side) => {
      if (side != 1) {
        if (at & 1) {
          return RED;
        }
        return CREAM;
      }
      return '#8a7a8e';
    };
  s.fill(-26, 4, -23, 14, 1, 3, (i, j, k) => deck(i, k));
  for (const x of [-20, -14]) {
    s.fill(x, 0, -22, 1, 4, 1, STEEL);
  }
  rise(s, -12, 0, -23, 5, 3, 'w', 1, (i) => PLANK[i % 3]);
  s.fill(24, 4, 11, 3, 1, 14, (i, j, k) => deck(k, i));
  for (const z of [12, 20]) {
    s.fill(25, 0, z, 1, 4, 1, STEEL);
  }
  rise(s, 24, 0, 6, 5, 3, 's', 1, (i) => PLANK[i % 3]);
  return s;
}
// the screen of the drive-in, its ticket booth and a row that never drove home
function drivein() {
  const s = new Plan('drivein');
  for (const x of [-8, -1, 6]) {
    s.fill(x, 0, -35, 1, 3, 1, IRON);
  }
  s.fill(-8, 3, -35, 15, 5, 1, (i, j) => (i == 0 || i == 14 || j == 0 || j == 4 ? RED : '#e9dfd2'));
  s.fill(-2, 0, -25, 3, 2, 2, (i, j) => (j ? CREAM : MUSTARD));
  s.fill(-2, 2, -25, 3, 1, 2, RED);
  wreck(s, -8, -31, 5);
  wreck(s, 4, -31, 3);
  wreck(s, -8, -25, 1, 1);
  wreck(s, 9, -26, 4, 1);
  return s;
}
function parking() {
  const x = 22,
    z = -35,
    s = house('parking', x, z, 12, 9, STEEL, GLASS, { frame: 1, band: '#a4a9bd', floor: '#8a7a8e' });
  bare(s, x, z, 12, 9);
  rise(s, 31, 0, -26, 5, 2, 'n', 1, (i) => (i % 2 ? STEEL : '#a4a9bd'));
  wreck(s, 31, -33, 0);
  wreck(s, 26, -30, 5, 1, 5);
  return s;
}
// the tank in the park, with a round to stand on
function tower() {
  const s = new Plan('tower');
  for (const x of [29, 33]) {
    for (const z of [-6, -2]) {
      s.fill(x, 0, z, 1, 7, 1, (i, j) => (j % 3 ? IRON : RUST[0]));
    }
  }
  s.fill(28, 7, -7, 7, 1, 7, (i, j, k) => PLANK[(i + k * 2) % 3]);
  s.fill(30, 8, -5, 3, 4, 3, (i, j, k) => {
    if (i == 1 && k == 1 && j < 3) {
      return '';
    }
    if (j == 3) {
      return RUST[1];
    }
    if (j == 1) {
      return IRON;
    }
    return '#b7795a';
  });
  return s;
}
function mart() {
  const s = house('mart', 22, 25, 12, 9, MUSTARD, '#9fe8d0', {
    flip: true,
    band: RED,
    floor: '#a99da6',
    open: [
      ['n', 7, 2],
      ['w', 4, 2],
      ['e', 4, 2],
      ['s', 10, 2],
      ['n', 1, 2],
    ],
  });
  s.fill(26, 0, 28, 5, 1, 1, (i) => WRECKS[(i * 2) % 6]);
  return s;
}
// a tunnel to drive through, open at both ends
function wash() {
  const s = new Plan('wash'),
    c = '#5fa9c4';
  for (const [z, gaps] of [
    [28, [2, 3, 5, 6]],
    [34, [8, 9]],
  ] as [number, number[]][]) {
    for (let i = 0; i < 12; i++) {
      if (!gaps.includes(i)) {
        s.fill(i, 0, z, 1, 4, 1, (a, j) => (j == 1 ? CREAM : c));
      }
    }
  }
  s.fill(0, 4, 28, 12, 1, 7, (i, j, k) => {
    if (i == 0 || i == 11 || k == 0 || k == 6) {
      return CREAM;
    }
    if (i % 4) {
      return c;
    }
    return '#4f8fa8';
  });
  rise(s, 10, 0, 23, 5, 2, 's', 1, (i) => (i % 2 ? STEEL : '#a4a9bd'));
  return s;
}
// open stalls with a striped roof
function market() {
  const s = new Plan('market');
  for (const [x, z, c] of [
    [-37, 23, RED],
    [-29, 23, MUSTARD],
    [-34, 31, MINT],
  ] as [number, number, string][]) {
    for (const u of [0, 4]) {
      for (const v of [0, 3]) {
        s.fill(x + u, 0, z + v, 1, 4, 1, WOOD);
      }
    }
    s.fill(x, 4, z, 5, 1, 4, (i) => (i % 2 ? CREAM : c));
    s.fill(x + 1, 0, z + 3, 3, 1, 1, (i) => PLANK[i]);
  }
  return s;
}
function outskirts() {
  const s = new Plan('outskirts'),
    stone = (x, y, z) => ['#a89a9c', '#968a94', '#b5a79f'][(x * 3 + y * 5 + z + 900) % 3],
    leaf = (x, y, z) => WEED[(x + y + z + 900) % 3];
  const row = (x, z, w, d, c, high = 2) => {
    for (let i = 0; i < w; i++) {
      for (let k = 0; k < d; k++) {
        for (let y = 0; y < high; y++) {
          if (!y || hash(37, (x + i) * 17 + z + k) < 0.7) {
            s.set(x + i, y, z + k, c(x + i, y, z + k));
          }
        }
      }
    }
  };
  // round the churchyard, hedges in the park, and something to hide behind on the way
  for (const q of [
    [-24, 21, 1, 4],
    [-21, 26, 1, 4],
    [-6, 26, 1, 4],
    [17, 24, 1, 4],
    [-24, -29, 4, 1],
    [-33, 1, 4, 1],
  ]) {
    row(...(q as [number, number, number, number]), stone);
  }
  for (const q of [
    [25, -13, 1, 5],
    [28, -16, 5, 1],
    [28, 5, 5, 1],
    [35, -10, 1, 4],
  ]) {
    row(...(q as [number, number, number, number]), leaf, 1);
  }
  // the camp: a container and what was in it
  can(s, -33, 0, -35, '#4f8a64', '#3f6f55', true);
  for (let x = -32; x < -28; x++) {
    for (const y of [0, 1]) {
      s.del(x, y, -34);
    }
  }
  crateStack(s, -27, -34);
  crateStack(s, 15, -27);
  wreck(s, -31, 7, 0, 1);
  wreck(s, -8, 30, 2);
  wreck(s, 30, 21, 3, 1);
  // on the way round the edge
  wreck(s, 42, -33, 1);
  wreck(s, -44, 3, 4);
  wreck(s, -33, 39, 5, 1);
  wreck(s, 26, 39, 0, 1);
  wreck(s, -8, -42, 3, 1);
  wreck(s, 42, 24, 2);
  tidy(s);
  return s;
}

// ---------- the sky and what lives in it: mist, crows
const M4 = new Matrix4(),
  Q = new Quaternion(),
  E = new Euler(),
  P = V(),
  S = V();
const put = (mesh, i, x, y, z, ry, rz = 0, s = 1) =>
  mesh.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, rz, 'YXZ')), S.set(s, s, s)));
function air(m, r) {
  const soft = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  m.own.push(soft);
  // mist: round patches that fade to nothing at their rim
  const disc = new CircleGeometry(1, 16),
    n = disc.attributes.position.count,
    c = [];
  for (let i = 0; i < n; i++) {
    c.push(0.86, 0.92, 0.74, i ? 0 : 0.34);
  }
  disc.setAttribute('color', new Float32BufferAttribute(c, 4));
  disc.rotateX(-Math.PI / 2);
  const mist = new InstancedMesh(disc, soft, 56),
    banks = Array.from({ length: 56 }, (_, i) => ({
      x: r() * 130,
      z: r() * 116,
      y: 0.25 + i * 0.015,
      s: 4 + r() * 5,
      v: 0.25 + r() * 0.5,
    }));
  mist.frustumCulled = false;
  mist.renderOrder = 3;
  const crow = thing('extra_crow_body', '', false),
    wing = thing('extra_crow_wing', '', false);
  const crows = new InstancedMesh(crow.geometry, crow.material, 8),
    wings = new InstancedMesh(wing.geometry, wing.material, 16);
  crows.frustumCulled = wings.frustumCulled = false;
  const birds = Array.from({ length: 8 }, (_, i) => ({
    r: 7 + r() * 13,
    y: 15 + r() * 7,
    a: i * 2.4,
    v: (i % 3 ? 1 : -1) * (0.22 + r() * 0.16),
    x: i < 5 ? 0 : -15,
    z: i < 5 ? -4 : 12,
  }));
  m.root.add(mist, crows, wings);
  return (t) => {
    // they stay round the camera, one that leaves comes back on the other side
    const c = G.cam.position,
      near = (v, at, w) => at + ((((v - at) % w) + w * 1.5) % w) - w / 2;
    banks.forEach((q, i) =>
      put(mist, i, near(q.x + t * q.v, c.x, 130), q.y, near(q.z, c.z, 116) + Math.sin(t * 0.11 + i) * 2, 0, 0, q.s),
    );
    birds.forEach((q, i) => {
      const a = q.a + t * q.v,
        d = Math.sign(q.v),
        x = q.x + Math.cos(a) * q.r,
        z = q.z + Math.sin(a) * q.r,
        y = q.y + Math.sin(t * 0.7 + i),
        yaw = d > 0 ? Math.PI - a : -a,
        flap = Math.sin(t * 7 + i * 2) * Math.max(0.1, Math.sin(t * 0.8 + i));
      put(crows, i, x, y - 0.4, z, yaw + Math.PI, 0, 1.5);
      put(wings, i * 2, x, y, z, yaw + Math.PI, flap, 1.6);
      put(wings, i * 2 + 1, x, y, z, yaw, -flap, 1.6);
    });
    mist.instanceMatrix.needsUpdate = crows.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  };
}
// the fog of this map, and no white clouds in a dusk sky
function dusk() {
  const f = G.scene.fog,
    e = G.world?.env;
  if (f && G.mode != 'horror') {
    [(f as THREE.Fog).near, (f as THREE.Fog).far] = G.world?.map?.haze || FOG;
  }
  if (e) {
    e.clouds.visible = false;
  }
}
// ---------- what stands around the blocks further out. One batch for each side, so that what is behind you is not drawn
function ring(m, { g, post, hang, group, neon, odd, glow, edge }) {
  const r = rng(31),
    [bn, be, bs, bw] = Array.from({ length: 4 }, () => new Batch()),
    side = (x, z) => {
      if (Math.abs(x) > Math.abs(z)) {
        if (x > 0) {
          return be;
        }
        return bw;
      }
      if (z > 0) {
        return bs;
      }
      return bn;
    };
  // tar, tiles and grass
  flat(g, ROAD, 25, 14, 3, -30, 0.022);
  flat(g, '#9a8f9c', 7, 27, -22.5, -10.5, 0.021);
  flat(g, '#9a8f9c', 16, 15, 28, 29, 0.021);
  flat(g, '#8c8296', 19, 12, 7.5, 30, 0.023);
  for (const [x, z, q] of [
    [31, -4, 6.6],
    [29, -11, 4.6],
    [33, 4, 4.4],
    [-29, -33, 5],
  ]) {
    disc(g, x > 0 ? '#75805a' : '#6d7558', q, x, z, 0.0185 + q * 0.0002, 12);
  }
  for (let i = 0; i < 6; i++) {
    flat(g, PAINT, 0.14, 5.6, -9.5 + i * 4, -28.4, 0.045);
  }
  for (let i = 0; i < 5; i++) {
    flat(g, PAINT, 0.14, 3.6, 28 + i * 2, 21.8, 0.045);
  }
  for (let i = 0; i < 4; i++) {
    flat(g, LINE, 2, 0.3, 1.4 + i * 3, 31.5, 0.045);
  }
  // a path of slabs through the park
  for (let i = 0; i < 13; i++) {
    flat(g, '#a99da6', 1.1, 0.8, 26.6 + Math.sin(i * 0.7) * 0.8, -17 + i * 1.9, 0.05, r() * 0.5);
  }
  for (const [x, z, q] of [
    [5, -27, 1],
    [-22, -5, 0.9],
    [30, 23, 0.8],
    [8, 31, 1.2],
    [26, -23, 1],
  ]) {
    disc(g, '#7a5f9e', q * 1.08, x, z, 0.054, 11);
    disc(g, '#241c36', q * 0.9, x, z, 0.062, 11);
  }
  // green things, but not inside the houses
  const inside = (x, z) =>
    m.plans.some(
      (s) => s.o.w && x > s.o.x0 - 0.5 && x < s.o.x0 + s.o.w + 0.5 && z > s.o.z0 - 0.5 && z < s.o.z0 + s.o.d + 0.5,
    ) ||
    (x > -0.5 && x < 12.5 && z > 27.5 && z < 35.5);
  for (let i = 0; i < 170; i++) {
    const x = r() * 86 - 43,
      z = r() * 86 - 43;
    if (Math.max(Math.abs(x), Math.abs(z)) > 24.5 && Math.abs(x + 15) > 4 && Math.abs(z - 15.5) > 4 && !inside(x, z)) {
      weed(side(x, z), x, z, r, 0.8 + r() * 0.7);
    }
  }
  for (const [x, z, s, c] of [
    [-36.6, -35, 1.5, LIME],
    [35.6, 8.2, 1.4, '#c86ad0'],
    [-36.4, 36.4, 1.6, RED],
    [36.4, 36.4, 1.3, LIME],
    [-3, 37, 1.2, '#c86ad0'],
  ] as [number, number, number, string][]) {
    shroom(side(x, z), x, z, s, c);
  }
  for (const [x, z, h] of [
    [-36.8, 5, 7],
    [-22, 36.6, 7.5],
    [36.4, -14, 8],
    [26.4, -15, 6],
    [35.6, 6, 6.5],
    [-20.4, -36, 7],
    [16.6, 21.4, 6],
    [18, -22, 6.5],
  ]) {
    snag(side(x, z), x, z, h, r);
    post(x, z, h * 0.06, h * 0.6);
  }
  // what is left of a fence all round, with the roads open
  for (let u = -edge; u <= edge - 4; u += 4) {
    for (const [x, z, turn] of [
      [u, -edge - 0.6, 0],
      [u, edge + 0.6, 0],
      [-edge - 0.6, u, 1],
      [edge + 0.6, u, 1],
    ] as [any, any, number][]) {
      if (Math.abs(turn ? z - 15.5 : x + 15) < 5) {
        continue;
      }
      const b = side(x, z),
        tip = (r() - 0.5) * 0.3;
      b.beam(WOOD, 0.1, [x, 0, z], [x + tip, 1.5, z + tip], 0, 5);
      if (r() < 0.75) {
        b.box(
          PLANK[(u / 4) & 1],
          turn ? 0.07 : 3.9,
          0.18,
          turn ? 3.9 : 0.07,
          x + (turn ? 0 : 1.95),
          0.95,
          z + (turn ? 1.95 : 0),
          0,
          turn ? [(r() - 0.5) * 0.2, 0, 0] : [0, 0, (r() - 0.5) * 0.2],
        );
      }
    }
  }

  // ---------- neon: the arcade on its mast, and what the drive-in still shows
  bw.beam(IRON, 0.16, [-22.6, 0, 9], [-22.6, 9.6, 9], 0.05, 7);
  post(-22.6, 9, 0.22, 9);
  const sign = group(
    -22.3,
    8.4,
    9,
    ...neon(
      3.1,
      1.05,
      (on, off) => {
        word(on, off, 'ARCADE', 0, 0, 0.29, PINK, 3);
        frame(on, BANANA, 2.9, 0.9);
      },
      11,
    ),
  );
  sign.rotation.set(0, Math.PI / 2, 0);
  m.root.add(sign);
  const show = new Batch(),
    sun = Array.from({ length: 17 }, (_, i) => [Math.cos(i * 0.3927) * 1.8, Math.sin(i * 0.3927) * 1.8]);
  tube(show, PINK, sun, 0.09, 0.1);
  word(show, show, 'SOON', 0, 0, 0.2, SKYBLUE);
  const film = odd(show.mesh(glow), 14);
  film.position.set(-0.5, 5.5, -33.95);
  hang(group(0, 0, 0, film), [
    [-3, 5, -35],
    [1, 5, -35],
    [-1, 7, -35],
  ]);
  m.labels.push(
    { t: 'ARCADE', c: LIME, x: -25.96, y: 4.5, z: -14, w: 4, ry: Math.PI / 2 },
    { t: 'DRIVE IN', c: BANANA, x: -0.5, y: 2.5, z: -22.96, w: 3.4 },
    { t: 'PARKING', c: CREAM, x: 21.96, y: 4.5, z: -30.5, w: 5, ry: -Math.PI / 2 },
    { t: 'MART', c: LIME, x: 30.4, y: 4.5, z: 24.96, w: 5, ry: Math.PI },
    { t: 'CAR WASH', c: CREAM, x: 6, y: 4.5, z: 27.96, w: 6, ry: Math.PI },
  );

  // ---------- small things. The strips in the car wash go with their blocks
  const strips = new Batch();
  for (const x of [1, 6, 11]) {
    for (let i = 0; i < 5; i++) {
      strips.box(WRECKS[((i + x) | 0) % 6], 0.08, 1.5 + (i % 2) * 0.3, 0.7, x, 3.2, 29.6 + i * 0.95, 0, [
        0,
        0,
        (r() - 0.5) * 0.3,
      ]);
    }
  }
  hang(strips.mesh(mats.decor), [
    [1, 4, 31],
    [6, 4, 31],
    [10, 4, 31],
  ]);
  const braces = new Batch();
  for (const [a, c] of [
    [
      [29.5, -5.5],
      [33.5, -5.5],
    ],
    [
      [33.5, -5.5],
      [33.5, -1.5],
    ],
    [
      [33.5, -1.5],
      [29.5, -1.5],
    ],
    [
      [29.5, -1.5],
      [29.5, -5.5],
    ],
  ]) {
    braces.beam(IRON, 0.06, [a[0], 3, a[1]], [c[0], 6.6, c[1]], 0.02, 5);
    braces.beam(IRON, 0.06, [c[0], 3, c[1]], [a[0], 6.6, a[1]], 0.02, 5);
  }
  hang(braces.mesh(mats.decor, true), [
    [29, 6, -6],
    [33, 6, -6],
    [29, 6, -2],
    [33, 6, -2],
  ]);
  // swings, and two benches
  be.thing('extra_swing_frame', 31, 0, -12.7);
  post(31, -15, 0.5, 2.6);
  post(31, -10.4, 0.5, 2.6);
  for (const [z, d] of [
    [-13.6, 0.5],
    [-11.8, 0],
  ]) {
    const o = thing('extra_swing_seat');
    o.position.set(31, 3, z);
    o.rotation.order = 'ZYX';
    o.rotation.set(0, Math.PI / 2, Math.atan2(d, 2.3));
    o.scale.setScalar(0.63);
    m.root.add(o);
  }
  for (const [x, z] of [
    [29.6, 2.4],
    [33, 8.6],
  ]) {
    be.thing('shared_bench', x, 0, z, Math.PI, 0.86);
    post(x - 0.6, z, 0.35, 0.7);
    post(x + 0.6, z, 0.35, 0.7);
  }
  // the fire in the camp still burns
  const fire = new Batch();
  bw.thing('extra_fire_logs', -22, 0, -33.6, 0, 1.05);
  fire.thing('extra_flame', -22, 0.15, -33.6, 0, 1.15);
  m.root.add(odd(fire.mesh(glow), 21));
  post(-22, -33.6, 0.7, 0.5);
  for (const b of [bn, be, bs, bw]) {
    m.root.add(b.mesh(mats.decor, true));
  }
}
// mostly on, now and then it stutters
const lit = (t, seed) =>
  Math.sin(t * 1.3 + seed) + Math.sin(t * 0.47 + seed * 3) < 1.15 || Math.sin(t * 37 + seed) * Math.sin(t * 23) > 0.1;

export const match = () => build(44, []);
export const zombie = () => build(92, ROUND);
// edge: half of the side, list: the areas round the middle
function build(edge, list) {
  const m = newMap('stop', edge, edge, WAIT),
    { AREAS, BARS } = plot(MIDDLE, list),
    r = rng(13),
    g = new Batch(),
    b = new Batch(),
    glow = new MeshBasicMaterial({ vertexColors: true }),
    shine = new MeshBasicMaterial({
      color: '#ffb861',
      transparent: true,
      opacity: 0.13,
      blending: AdditiveBlending,
      depthWrite: false,
    });
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, own: [glow, shine] });
  const house = diner(),
    roof = canopy(),
    shop = garage(),
    boarded = boards(house, -7, -12, 14, 9);
  m.plans = [
    house,
    roof,
    shop,
    bus(),
    lowWalls(),
    arcade(),
    bridges(),
    drivein(),
    parking(),
    tower(),
    mart(),
    wash(),
    market(),
    outskirts(),
    ...AREAS.slice(1).flatMap((a) => a.plans()),
  ];
  for (const s of m.plans) {
    tidy(s);
  }
  makeAreas(AREAS, BARS).setup(m);
  const post = (x, z, rad, h, y?) => m.posts.push({ x, z, r: rad, h, y });
  const flicker = [],
    loose = [];
  const odd = (mesh, seed) => {
    flicker.push({ mesh, seed });
    return mesh;
  };
  // what hangs on blocks goes when they go
  const hang = (obj, hold) => {
    loose.push({ obj, on: true, want: true, still: 1, hold });
    m.root.add(obj);
    return obj;
  };
  const group = (x, y, z, ...kids) => {
    const o = new Group();
    o.position.set(x, y, z);
    for (const k of kids) {
      o.add(k);
    }
    return o;
  };

  // ---------- ground
  earth(g, r);
  roads(g, r);
  flat(g, '#9a8f9c', 22, 15, 0, 4.5, 0.02);
  flat(g, '#a99da6', 12, 10, -0.5, 6, 0.025);
  flat(g, '#8c8296', 10, 8, 17, -10, 0.022);
  for (let i = -5; i < 6; i += 2) {
    flat(g, '#8a8090', 0.08, 15, i * 2, 4.5, 0.027);
  }
  // oil: dark pools with a rainbow edge
  for (const [x, z, q] of [
    [-3.4, 7.6, 1.1],
    [3.2, 3.6, 0.8],
    [1, 9.2, 0.5],
    [15.5, -8.5, 1.5],
    [12.8, -11.4, 0.7],
    [9.2, 5, 0.8],
    [-14, -1, 1],
  ]) {
    disc(g, '#7a5f9e', q * 1.08, x, z, 0.054, 12);
    disc(g, '#3f6a70', q * 0.96, x + q * 0.06, z, 0.058, 12);
    disc(g, '#241c36', q * 0.82, x, z, 0.062, 12);
    for (let i = 0; i < 3; i++) {
      disc(g, '#241c36', q * 0.18, x + Math.cos(i * 2.3 + x) * q * 1.3, z + Math.sin(i * 2.3 + x) * q * 1.3, 0.063, 7);
    }
  }
  // green things push up through the tar
  for (let i = 0; i < 150; i++) {
    const x = r() * 47 - 23.5,
      z = r() * 47 - 23.5;
    if (Math.abs(x) > 10 || z < -14 || z > 12) {
      weed(b, x, z, r, 0.7 + r() * 0.7);
    }
  }
  for (const [x, z] of [
    [-17.9, -6],
    [-12.2, 7.5],
    [-13, 17.6],
    [2.5, 13],
    [-6, 18],
    [18, 12.8],
    [-16, -15],
  ]) {
    weed(b, x, z, r, 1.1);
  }
  for (const [x, z, s, c] of [
    [-16.8, -11, 1.3, '#c86ad0'],
    [-12.4, 2.4, 1, RED],
    [-7, 13.2, 0.9, LIME],
    [6.5, 18, 1.2, '#c86ad0'],
    [-19.6, 17.8, 1.4, RED],
    [22, -6, 1.5, LIME],
    [-22, -22, 1.6, '#c86ad0'],
    [2, -22.4, 1.1, RED],
    [-11, -22, 1.4, LIME],
    [22.3, 22, 1.3, RED],
    [9.6, -12.4, 0.9, LIME],
  ] as [number, number, number, string][]) {
    shroom(b, x, z, s, c);
  }

  // ---------- two islands for the pumps, which are props
  for (const x of [-3, 2]) {
    b.box('#c9bfc4', 2.2, 0.16, 3.4, x, 0.08, 5.5, 0.04);
  }

  // ---------- neon. The letters are tubes, their boards hang a little crooked
  const neon = (w, h, draw, seed) => {
    const back = new Batch(),
      on = new Batch(),
      off = new Batch();
    back.box('#2a2040', w * 2, h * 2, 0.22, 0, 0, 0, 0.07);
    draw(on, off, back);
    const o = [back.mesh(mats.decor, true), on.mesh(glow)];
    if (off.p.length) {
      o.push(odd(off.mesh(glow), seed));
    }
    return o;
  };
  // DINER on its roof edge, with a banana
  const dinerSign = group(
    -1.3,
    11.9,
    -2.9,
    ...neon(
      4.9,
      1.25,
      (on, off, back) => {
        for (const x of [-3, 3]) {
          back.beam(IRON, 0.12, [x, -1.9, -0.1], [x, -1, -0.1], 0.03, 6);
        }
        word(on, off, 'DINER', -1.45, 0, 0.25, PINK, 2);
        frame(on, SKYBLUE, 4.7, 1.05);
        const moon = (k, drop) =>
          Array.from({ length: 9 }, (_, i) => {
            const a = -2.75 + i * 0.3;
            return [3.25 + Math.cos(a) * k, 0.62 + Math.sin(a) * k - drop];
          });
        const out = moon(1.25, 0),
          inn = moon(1.1, -0.5);
        tube(on, BANANA, [...out, ...inn.reverse(), out[0]], 0.09, 0.18);
        tube(on, LIME, [out[8], [out[8][0] + 0.12, out[8][1] + 0.28]], 0.09, 0.18);
      },
      1,
    ),
  );
  dinerSign.rotation.z = -0.05;
  hang(dinerSign, [
    [-4, 9, -4],
    [3, 9, -4],
  ]);
  // GAS over the pumps, hanging by one end
  const gas = group(
    -0.8,
    6.9,
    11.12,
    ...neon(
      2.3,
      0.85,
      (on, off) => {
        word(on, off, 'GAS', 0, 0, 0.24, LIME, 1);
        frame(on, BANANA, 2.1, 0.68);
      },
      4,
    ),
  );
  gas.rotation.z = 0.11;
  hang(gas, [
    [-3, 5, 10],
    [1, 5, 10],
  ]);
  const trim = new Batch(),
    half = new Batch();
  for (const [a, c] of [
    [
      [-7.04, 0.96],
      [7.04, 0.96],
    ],
    [
      [-7.04, 11.04],
      [7.04, 11.04],
    ],
  ]) {
    trim.beam(PINK, 0.07, [a[0], 5.5, a[1]], [c[0], 5.5, c[1]], 0, 5);
  }
  half.beam(SKYBLUE, 0.07, [-7.04, 5.5, 0.96], [-7.04, 5.5, 11.04], 0, 5);
  hang(trim.mesh(glow), [
    [-6, 5, 10],
    [0, 5, 1],
    [5, 5, 10],
  ]);
  hang(odd(half.mesh(glow), 9), [
    [-7, 5, 3],
    [-7, 5, 8],
  ]);
  // the striped awning over the front doors, torn
  const awn = new Batch();
  for (let i = 0; i < 12; i++) {
    if (i != 8) {
      awn.box(i % 2 ? CREAM : RED, 1, 0.1, 1.5, -6.5 + i, 4.25 - (i == 7 ? 0.18 : 0), -2.35, 0.03, [
        0.3,
        0,
        i == 7 ? -0.3 : 0,
      ]);
    }
  }
  hang(awn.mesh(mats.decor, true), [
    [-6, 4, -4],
    [-1, 4, -4],
    [4, 4, -4],
  ]);
  // planks nailed across the boarded windows, every side on its own
  boarded.forEach((cells, n) => {
    if (!cells.length) {
      return;
    }
    const w = new Batch(),
      face = [
        [0, 0.53, 0],
        [0, -0.53, 0],
        [0.53, 0, Math.PI / 2],
        [-0.53, 0, Math.PI / 2],
      ][n];
    for (const q of cells) {
      for (let k = 0; k < 2; k++) {
        const h = hash(23 + k, q.x * 31 + q.y * 7 + q.z);
        w.box(
          PLANK[(q.y + k) % 3],
          1.15,
          0.22,
          0.08,
          q.x + 0.5 + face[0],
          q.y + 0.25 + k * 0.45,
          q.z + 0.5 + face[1],
          0,
          [0, face[2], (h - 0.5) * 0.55],
        );
      }
    }
    hang(
      w.mesh(mats.decor, true),
      cells.map((q) => [q.x, q.y, q.z]),
    );
  });
  // on the diner roof: a fan, a vent and an aerial
  const top = new Batch();
  top.box(STEEL, 1.6, 0.9, 1.6, -4, 10.45, -6, 0.06);
  top.cyl(INK, 0.55, 0.55, 0.08, -4, 10.92, -6, 0, 12);
  top.cyl(RUST[0], 0.3, 0.3, 1.3, 4, 10.65, -9, 0.05, 9);
  top.cyl(IRON, 0.52, 0.34, 0.3, 4, 11.4, -9, 0.04, 9);
  top.beam(IRON, 0.05, [1, 10, -10.6], [1.3, 13.4, -10.6], 0.02, 5);
  for (let i = 0; i < 3; i++) {
    top.beam(IRON, 0.03, [0.6, 12.3 + i * 0.4, -10.6], [1.9, 12.3 + i * 0.4, -10.6], 0, 4);
  }
  hang(top.mesh(mats.decor, true), [
    [-4, 9, -6],
    [4, 9, -9],
    [1, 9, -11],
  ]);
  // painted words on the walls
  m.labels.push(
    { t: 'EATS', c: CREAM, x: -7.04, y: 4.5, z: -7.5, w: 4, ry: -Math.PI / 2 },
    { t: 'OPEN LATE', c: LIME, x: -2, y: 4.5, z: -12.04, w: 7, ry: Math.PI },
    { t: 'GARAGE', c: BANANA, x: 11.96, y: 4.5, z: -9.5, w: 6, ry: -Math.PI / 2 },
    { t: 'TYRES', c: CREAM, x: 16, y: 4.5, z: -4.96, w: 4 },
    { t: 'NO EXIT', c: '#ff6a5a', x: 15, y: 3.5, z: 12.96, w: 4, ry: Math.PI },
  );

  // ---------- the wheels of the bus, the inside of it
  for (const x of [11.6, 17.4]) {
    for (const y of [0.9, 2.9]) {
      b.thing('shared_wheel', x, y, 18.2, Math.PI / 2, 1.06);
      if (y < 2) {
        post(x, 18.25, 0.6, 1.75);
      }
    }
  }
  b.beam(RUST[0], 0.14, [12.5, 2.2, 18.15], [19.4, 2.5, 18.2], 0.04, 7);
  b.beam(IRON, 0.18, [11.6, 0.9, 18.1], [11.6, 2.9, 18.1], 0.04, 6);
  b.beam(IRON, 0.18, [17.4, 0.9, 18.1], [17.4, 2.9, 18.1], 0.04, 6);
  for (const x of [10.05, 19.95]) {
    for (const z of [13.5, 17.5]) {
      b.cyl('#fff0b0', 0.24, 0.24, 0.12, x, 0.6, z, 0.04, 9, [0, 0, Math.PI / 2]);
    }
    b.box(STEEL, 0.18, 0.24, 4.9, x, 3.86, 15.5, 0.04);
  }

  // ---------- the garage: a lift, shelves, a tool wall
  for (const z of [-12.4, -8.6]) {
    b.box(MUSTARD, 0.24, 2.7, 0.24, 18.4, 1.35, z, 0.04);
    post(18.4, z, 0.2, 2.7);
  }
  b.box(IRON, 0.16, 0.16, 3.8, 18.4, 2.75, -10.5, 0.03);
  for (let i = 0; i < 4; i++) {
    b.box(STEEL, 0.1, 0.7 + (i % 2) * 0.3, 0.14, 20.94, 2.3, -11.6 + i * 0.6, 0.02);
    b.box(RED, 0.14, 0.22, 0.34, 20.92, 2.75 + (i % 2) * 0.16, -11.6 + i * 0.6, 0.02);
  }

  // ---------- one tyre that rolled off. The stacks are props
  b.thing('shared_wheel', 9.2, 0.72, -6.2, [0, 2.2, 0.35], 0.92);

  // ---------- the water tank on its legs
  const TX = 13,
    TZ = -19;
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    b.beam(WOOD, 0.2, [TX + u * 1.9, 0, TZ + v * 1.9], [TX + u * 1.4, 5.7, TZ + v * 1.4], 0.05, 7);
    post(TX + u * 1.8, TZ + v * 1.8, 0.24, 2.8);
    post(TX + u * 1.55, TZ + v * 1.55, 0.24, 5.6, 2.8);
    b.beam(IRON, 0.06, [TX + u * 1.85, 0.6, TZ + v * 1.85], [TX - v * 1.55, 4.2, TZ + u * 1.55], 0.02, 5);
  }
  b.thing('extra_watertank', TX, 5.6, TZ, Math.atan2(-TX, -TZ), 0.9);
  post(TX, TZ, 2.4, 8.5, 5.6);
  b.beam(RUST[0], 0.14, [TX - 2.2, 6, TZ + 1], [TX - 2.9, 3.4, TZ + 1.3], 0.04, 7);

  // ---------- the sign tower, leaning
  const TW = [-8, 21.6],
    lean = 1.5,
    H = 15;
  for (const s of [-1, 1]) {
    b.beam(IRON, 0.2, [TW[0] + s * 1.1, 0, TW[1]], [TW[0] + s * 0.8 + lean, H, TW[1]], 0.05, 8);
    post(TW[0] + s * 1.06, TW[1], 0.24, 5);
  }
  for (let i = 0; i < 5; i++) {
    const y = 1 + i * 2,
      x = TW[0] + (lean * y) / H,
      w = 1.1 - (0.3 * y) / H,
      e = i % 2 ? 1 : -1;
    b.beam(IRON, 0.07, [x - e * w, y, TW[1]], [x + e * w, y + 2, TW[1]], 0.02, 5);
  }
  const big = group(
    TW[0] + lean * 0.86,
    12.9,
    TW[1] - 0.34,
    ...neon(
      3.1,
      2.3,
      (on, off) => {
        word(on, off, 'LAST', 0, 1.05, 0.27, BANANA, 3);
        word(on, off, 'STOP', 0, -0.95, 0.34, PINK, 0);
        frame(on, SKYBLUE, 2.9, 2.1);
      },
      2,
    ),
  );
  big.rotation.set(0, Math.PI, 0.1);
  // and a board on a chain that swings
  const eat = group(TW[0] + 2.6, 9.4, TW[1] - 0.2),
    under = group(
      0,
      -1.3,
      0,
      ...neon(
        1.5,
        0.65,
        (on, off, back) => {
          word(on, off, 'EAT', 0, 0, 0.2, LIME);
          for (const x of [-1, 1]) {
            back.beam(STEEL, 0.035, [x, 0.6, 0], [x * 0.9, 1.3 + x * 0.12, 0], 0, 4);
          }
        },
        6,
      ),
    );
  // turned to the middle, its chains with it
  under.rotation.set(0, Math.PI, -0.08);
  eat.add(under);
  b.beam(IRON, 0.1, [TW[0] + 0.9, 9.4, TW[1]], [TW[0] + 3.8, 9.4, TW[1] - 0.2], 0.03, 6);
  m.root.add(big, eat);

  // ---------- street lamps with their pools of light
  const pools = new Batch(),
    bulbs = new Batch();
  let lamps = 0;
  // a: where the arm points, bad: it flickers
  const lamp = (x, z, a, bad, o = b) => {
    const ex = x + Math.cos(a) * 1.5,
      ez = z + Math.sin(a) * 1.5,
      i = lamps++ % 24;
    o.cyl(IRON, 0.11, 0.17, 5.6, x, 2.8, z, 0.04, 8);
    o.beam(IRON, 0.09, [x, 5.5, z], [x + Math.cos(a) * 0.5, 6.1, z + Math.sin(a) * 0.5], 0.03, 6);
    o.beam(IRON, 0.09, [x + Math.cos(a) * 0.5, 6.1, z + Math.sin(a) * 0.5], [ex, 6, ez], 0.03, 6);
    o.cyl('#3d3458', 0.16, 0.48, 0.34, ex, 5.85, ez, 0.05, 9);
    post(x, z, 0.18, 5.6);
    const bulb = bad ? new Batch() : bulbs,
      pool = bad ? new Batch() : pools;
    bulb.ball(LAMP, 0.24, ex, 5.66, ez, 0, 0.7, 9);
    if (!bad) {
      (m.glow ||= []).push([ex, 5.66, ez]);
    } // they glow in bad weather
    disc(pool, '#fff', 2.7, ex, ez, 0.09 + i * 0.002, 20);
    disc(pool, '#fff', 1.5, ex, ez, 0.101 + i * 0.002, 16);
    if (bad) {
      const k = bulb.mesh(glow);
      k.add(pool.mesh(shine));
      m.root.add(odd(k, i * 5));
    }
  };
  for (const l of [
    [-10.6, 11, -2.4, 0],
    [-19.6, 20, -0.6, 0],
    [10.6, 11.4, 2.2, 1],
    [10.4, -15.4, -2.7, 0],
    [-10.4, -13.4, 2.9, 1],
    [-24.6, -15, 0.5, 0],
    [-23.6, 3.4, 1, 0],
    [-19.6, 23.4, 2.6, 1],
    [14.6, 26.4, 3.1, 0],
    [21, 21, 0.8, 0],
    [27, -18, 1.2, 0],
    [26.6, 3.4, -0.9, 0],
    [1.6, -22.6, -1.8, 0],
    [-22, -32, 2.6, 0],
    [-40, -36, 0.9, 0],
    [40, -40, 2.4, 0],
    [40.6, 33, 3.6, 1],
    [-22, 40, 1, 0],
  ]) {
    lamp(...(l as [number, number, number, number]));
  }

  // ---------- telegraph poles with wires, off into the distance
  const wires = new Batch(),
    crow = (x, y, z) => b.thing('extra_crow_body', x, y, z, x * 5 + z, 0.85);
  let was = null;
  for (let i = 0, z = -40; z <= 44; z += 12, i++) {
    const x = -10.4,
      tilt = i % 3 == 1 ? 0.35 : -0.08,
      top = [x + tilt, 8, z];
    b.beam(WOOD, 0.17, [x, -0.2, z], top, 0.05, 7);
    b.box(WOOD, 2, 0.16, 0.16, top[0], 7.6, z, 0.04);
    for (const s of [-0.85, 0.85]) {
      b.cyl('#9fe8d0', 0.08, 0.1, 0.2, top[0] + s, 7.8, z, 0.02, 6);
      if (was) {
        wires.rope(INK, 0.025, [was[0] + s, 7.9, was[2]], [top[0] + s, 7.9, z], 0.9, 5);
      }
    }
    post(x, z, 0.2, 7.6);
    if (Math.abs(z) < 24) {
      crow(top[0] + 0.35, 7.68, z);
    }
    was = top;
  }
  m.root.add(wires.mesh(mats.decor));
  crow(-3, 11, -4);
  crow(16.5, 6, -6);

  const stone = (b, x, z, yaw, tall, tip) => {
    b.thing(
      'shared_grave' + (1 + (Math.floor(Math.abs(x * 3 + z)) % 3)),
      x,
      0,
      z,
      [0, yaw, tip * 0.5],
      Math.min(1.15, 0.55 + tall * 0.36),
      '#a4a2b4',
    );
    post(x, z, 0.45, tall);
  };
  ring(m, { g, post, hang, group, neon, odd, glow, edge });
  walls(m, glow, AREAS, BARS);
  const area = furnish(m, AREAS, { far: 66, glow, tools: { post, hang, group, neon, odd, lamp, stone } });
  m.root.add(bulbs.mesh(glow), pools.mesh(shine));

  // ---------- the gates: graves, holes, gaps in the wall and the bus
  for (const { p, yaw, k } of m.gates) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      at = (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v];
    if (k == 'grave') {
      // churned earth to climb out of, crooked stones behind it
      disc(g, '#4a3848', 1.6, p.x, p.z, 0.058, 11);
      disc(g, '#2c2036', 0.9, p.x, p.z, 0.064, 9);
      for (let i = 0; i < 7; i++) {
        const [x, z] = at(Math.cos(i * 0.9) * 1.4, Math.sin(i * 0.9) * 1.4);
        b.ball('#6d5460', 0.22 + (i % 3) * 0.08, x, 0.04, z, 0.03, 0.7, 6);
      }
      for (const [u, v, tall, tip] of [
        [-1.7, 0.8, 1.5, 0.16],
        [1.6, 1, 1.1, -0.24],
      ]) {
        stone(b, ...(at(u, v) as [number, number]), yaw, tall, tip);
      }
    } else if (k == 'hole') {
      disc(g, '#5a4450', 2, p.x, p.z, 0.058, 10);
      disc(g, '#150e22', 1.45, p.x, p.z, 0.07, 10);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698,
          x = p.x + Math.cos(a) * 1.75,
          z = p.z + Math.sin(a) * 1.75;
        b.box(i % 2 ? ROAD : '#77616a', 0.7, 0.16, 0.45, x, 0.1, z, 0.035, [0.3 * Math.sin(a), -a, 0.35]);
      }
    } else if (k == 'gap') {
      // what is left of the fence that stood here
      for (const u of [-2.2, 2.2]) {
        const [x, z] = at(u, 0.8);
        b.beam(WOOD, 0.13, [x, 0, z], [x + u * 0.08, 1.8, z], 0.04, 6);
        post(x, z, 0.18, 1.6);
        const [x2, z2] = at(u * 0.45, 0.4);
        b.box(PLANK[1], 1.8, 0.1, 0.24, x2, 0.09, z2, 0.03, yaw + u);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const [x, z] = at((i - 1.5) * 0.8, 0.9 - (i % 2) * 0.5);
        b.box(i % 2 ? MUSTARD : STEEL, 0.5, 0.08, 0.3, x, 0.06, z, 0.02, i * 1.3);
      }
    }
  }
  for (const [x, z, h] of [
    [-22, -20, 8],
    [-22, 2, 6.5],
    [22.4, 7.6, 7],
    [22, -9, 5.5],
    [17, 22, 6],
  ]) {
    snag(b, x, z, h, r);
    post(x, z, h * 0.06, h * 0.6);
  }

  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  beyond(m, r, edge);
  const move = air(m, r);
  m.after = () => {
    for (const s of loose) {
      s.hold = s.hold.map((h) => blockAt(m, ...(h as [number, number, number]))).filter((i) => i >= 0);
      m.signs.push(s);
    }
  };
  m.tick = (t) => {
    if (G.mode != 'zombie') {
      m.areas.openAll();
    }
    dusk();
    move(t);
    area(t);
    for (const q of flicker) {
      q.mesh.visible = lit(t, q.seed);
    }
    eat.rotation.z = Math.sin(t * 1.4) * 0.07;
  };

  m.hold = spot(0, 0, -0.5, Math.PI);
  Object.assign(m.spots, { buggy: spot(-27, 0, 15, Math.PI / 2), banana: V(-0.5, 0, 5.5) });
  // pumps that blow up, tyres to bounce on, and more that reacts
  m.props = [
    { k: 'barrel', x: 13.6, z: -6.6 },
    { k: 'barrel', x: -28.2, z: 1 },
    { k: 'barrel', x: 30, z: -27.6 },
    { k: 'barrel', x: 21.2, z: 25.4 },
    { k: 'barrel', x: -27.8, z: 27.8 },
    { k: 'cone', x: -6.4, z: 22.4 },
    { k: 'gas', x: 7, z: -12.8 },
    { k: 'gas', x: -20, z: -29.8 },
    { k: 'gas', x: 12.4, z: 19.4 },
    { k: 'glass', x: 1.2, z: -12.4 },
    { k: 'hydrant', x: -19.2, z: 26.6 },
    { k: 'hydrant', x: -20.6, z: -1 },
    { k: 'pump', x: -3, z: 5.5 },
    { k: 'pump', x: 2, z: 5.5 },
    { k: 'tire', x: 10.8, z: -3.9 },
    { k: 'tire', x: -19.6, z: 11 },
    { k: 'tire', x: 10.5, z: 10.4 },
    { k: 'tire', x: -9, z: 8.2 },
    { k: 'tire', x: 20.6, z: -15.2 },
    { k: 'tire', x: -9.2, z: -16.9 },
    { k: 'tire', x: 20.8, z: 10.6 },
    { k: 'tire', x: -24.2, z: 4.2 },
    { k: 'tire', x: 33.4, z: -25 },
    { k: 'tire', x: 19.4, z: 29 },
    { k: 'trash', x: 11, z: -10.8 },
    { k: 'trash', x: -9.8, z: 21 },
    { k: 'vend', x: -5.6, z: -13 },
    { k: 'vend', x: 11.2, z: -16.6 },
    { k: 'vend', x: -27, z: -18 },
    ...AREAS.slice(1).flatMap((a) => a.props || []),
  ];
  return m;
}

// the 1v1 arena with the dusk of this place
export function duel() {
  return arena({
    kind: 'duel',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    tick: dusk,
    skin: {
      wall: [MINT, '#d9783f'],
      shield: [RED, '#4f8a9a'],
      pane: ['#c9616f', '#6f63a8'],
      tower: [MUSTARD, '#5f9a80'],
      low: ['#b57d52', '#8d93a8'],
      glass: [GLASS, '#9dffcf'],
    },
    mid: [IRON, MUSTARD, '#e0a23c'],
    tiles: ['#9a8f9c', '#8a7a8e', '#7f7490', INK, PAINT],
    ground: (m, g) => earth(g, rng(3), 120),
    out(m, b, twice) {
      const r = rng(9);
      twice((s) => {
        for (const [x, z, h] of [
          [20, 12, 11],
          [-22, 2, 13],
          [21, -9, 9],
          [-9, 26, 12],
          [7, 29, 9],
          [26, 25, 10],
        ]) {
          snag(b, x * s, z * s, h, r);
        }
      });
    },
  });
}
