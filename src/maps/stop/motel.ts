// The motel: two floors of rooms in an L round a dry pool, reception, a laundry and the neon on its mast.
import { Plan, Batch, rise, tidy, hash, mats, CREAM } from '../../world/build.ts';
import { need } from '../../things.ts';
import {
  IRON,
  STEEL,
  RED,
  PINK,
  LIME,
  SKYBLUE,
  BANANA,
  LAMP,
  PAINT,
  FONT,
  word,
  tube,
  frame,
  flat,
  disc,
  wreck,
  skeleton,
} from './kit.ts';

// coral walls, teal doors, plum roofs, cream
const CORAL = '#e4907c',
  CORAL2 = '#d67e72',
  TEAL = '#2f9497',
  TEAL2 = '#5fc0bb',
  PLUM = '#6d466c',
  TILE = '#f3e3c8';
// darker below, so that the two floors read from far off
const coral = (x, y) => (y < 4 ? CORAL2 : CORAL);

const cut = (s, x, y, z, w, h, d) => {
  for (let j = 0; j < h; j++) {
    for (let k = 0; k < d; k++) {
      for (let i = 0; i < w; i++) {
        s.del(x + i, y + j, z + k);
      }
    }
  }
};
// pieces are gone from the top of a ruined wall
const ruin = (s, x, y, z, w, d) => {
  for (let i = 0; i < w; i++) {
    for (let k = 0; k < d; k++) {
      if (hash(9, (((x + i + 99) / 5) | 0) * 13 + (((z + k + 99) / 5) | 0)) < 0.75) {
        s.del(x + i, y, z + k);
      }
    }
  }
};
// an opening in a wall that runs along z (at x) or along x (at z), with a teal lintel
function door(s, axis, at, from, wide, y, high) {
  for (let u = from - 1; u <= from + wide; u++) {
    for (let j = y; j <= y + high; j++) {
      const x = axis == 'z' ? at : u,
        z = axis == 'z' ? u : at;
      if (u >= from && u < from + wide && j < y + high) {
        s.del(x, j, z);
      } else if (j == y + high && s.cells.has(x + ',' + j + ',' + z)) {
        s.set(x, j, z, TEAL);
      }
    }
  }
}
const pane = (s, axis, at, from, wide, y) => {
  for (let u = from; u < from + wide; u++) {
    for (let j = y; j < y + 2; j++) {
      s.set(axis == 'z' ? at : u, j, axis == 'z' ? u : at, '#ffd98a', { glass: 1 });
    }
  }
};

// rooms of the west wing: where the front doors and the windows are, and the walls between
const DOORS = [-25, -16, -7, -1],
  PANES = [-21, -12, -4],
  SPLITS = [-30, -19, -9];

function wings() {
  const s = new Plan('motel');
  // ---------- the west wing
  for (const x of [-92, -87]) {
    s.fill(x, 0, -36, 1, 9, 42, (i, j, _k) => (j == 4 ? TILE : coral(x, j)));
  }
  for (const z of [-36, 5]) {
    s.fill(-91, 0, z, 4, 9, 1, (i, j) => (j == 4 ? TILE : coral(i, j)));
  }
  for (const z of SPLITS) {
    s.fill(-91, 0, z, 4, 7, 1, TILE);
  }
  s.fill(-91, 4, -35, 4, 1, 40, (i, j, k) => ((i + k) & 1 ? '#b98f86' : '#c79d92'));
  ruin(s, -92, 8, -29, 1, 34);
  ruin(s, -87, 8, -29, 1, 34);
  for (const z of DOORS) {
    door(s, 'z', -87, z, 3, 0, 4);
    door(s, 'z', -87, z, 2, 5, 3);
  }
  for (const z of PANES) {
    pane(s, 'z', -87, z, 2, 1);
    pane(s, 'z', -87, z, 2, 6);
  }
  for (const z of [-26, -15, -4]) {
    pane(s, 'z', -92, z, 2, 6);
  }
  // from room to room, where somebody went through the wall
  for (const z of SPLITS) {
    cut(s, -91, 0, z, 2, 3, 1);
    cut(s, -91, 5, z, 2, 3, 1);
  }
  door(s, 'x', 5, -91, 2, 0, 4);
  door(s, 'x', -36, -91, 3, 0, 4);
  // a stretch of the back wall that gave up, and a hole with boards and all
  cut(s, -92, 5, -18, 1, 4, 8);
  cut(s, -92, 7, -29, 1, 2, 9);
  cut(s, -92, 7, -9, 1, 2, 14);
  cut(s, -92, 0, -2, 1, 3, 3);
  cut(s, -92, 3, -1, 1, 1, 1);
  // ---------- the north wing, with a way through under it
  for (const z of [-36, -31]) {
    s.fill(-86, 0, z, 19, 9, 1, (i, j) => (j == 4 ? TILE : coral(i, j)));
  }
  for (const x of [-83, -77]) {
    s.fill(x, 0, -35, 1, 8, 4, TILE);
  }
  s.fill(-68, 0, -35, 1, 9, 4, (i, j, _k) => (j == 4 ? TILE : coral(-68, j)));
  s.fill(-86, 4, -35, 18, 1, 4, (i, j, k) => ((i + k) & 1 ? '#b98f86' : '#c79d92'));
  ruin(s, -76, 8, -36, 8, 1);
  ruin(s, -76, 8, -31, 8, 1);
  for (const z of [-36, -31]) {
    door(s, 'x', z, -82, 5, 0, 4);
    pane(s, 'x', z, -81, 3, 6);
  }
  door(s, 'x', -31, -74, 3, 0, 4);
  door(s, 'x', -31, -73, 2, 5, 3);
  door(s, 'x', -36, -74, 3, 0, 4);
  pane(s, 'x', -31, -71, 2, 1);
  pane(s, 'x', -31, -71, 2, 6);
  cut(s, -76, 5, -36, 7, 3, 1);
  cut(s, -91, 5, 5, 4, 4, 1);
  cut(s, -87, 0, -34, 1, 3, 2);
  cut(s, -87, 5, -34, 1, 3, 2);
  cut(s, -83, 5, -34, 1, 3, 2);
  cut(s, -77, 5, -34, 1, 3, 2);
  // ---------- the gallery, a stair at each end
  const deck = (i, j, k) => ((i + k) % 4 ? '#8f6a86' : '#9d7892');
  s.fill(-86, 4, -30, 2, 1, 35, deck);
  s.fill(-84, 4, -30, 16, 1, 2, deck);
  for (const z of [-22, -13, -3, 4]) {
    s.fill(-85, 0, z, 1, 4, 1, TEAL);
  }
  for (const x of [-84, -77, -69]) {
    s.fill(x, 0, -29, 1, 4, 1, TEAL);
  }
  const step = (i) => (i % 2 ? TILE : '#d9c3ac');
  rise(s, -86, 0, 6, 5, 2, 'n', 1, step);
  rise(s, -67, 0, -30, 5, 2, 'w', 1, step);
  // ---------- the corner has its roof still: the place to hold, up from the gallery
  s.fill(-92, 9, -36, 11, 1, 6, (i, j, k) => ((i + k * 2) % 3 ? PLUM : '#7d547a'));
  s.fill(-92, 10, -36, 11, 1, 1, PLUM);
  cut(s, -88, 10, -36, 2, 1, 1);
  rise(s, -81, 5, -30, 5, 1, 'w', 1, step);
  tidy(s);
  return s;
}
function yard() {
  const s = new Plan('motelyard');
  // ---------- the pool: a deck a step up, ramps to it, and one out of the shallow end
  s.fill(-75, 0, -20, 12, 1, 23, (i, j, k) => ((i + k) & 1 ? CREAM : '#e8d5bd'));
  cut(s, -73, 0, -19, 8, 1, 20);
  const tile = (i) => (i % 2 ? TEAL2 : '#77cfc6');
  rise(s, -77, 0, -11, 2, 4, 'e', 2, tile);
  rise(s, -63, 0, -11, 2, 4, 'w', 2, tile);
  rise(s, -71, 0, 3, 2, 4, 'n', 2, tile);
  rise(s, -73, 0, -1, 2, 8, 's', 2, tile);
  // what ended up in it
  wreck(s, -72, -18, 0);
  s.fill(-67, 0, -9, 2, 2, 1, RED);
  s.fill(-67, 0, -8, 1, 1, 1, STEEL);
  s.fill(-71, 0, -6, 3, 1, 1, PLUM);
  // ---------- reception, its roof up a ramp from the road side
  for (const x of [-55, -46]) {
    s.fill(x, 0, -16, 1, 4, 18, (i, j, _k) => coral(x, j));
  }
  for (const z of [-16, 1]) {
    s.fill(-54, 0, z, 8, 4, 1, (i, j) => coral(i, j));
  }
  s.fill(-55, 4, -16, 10, 1, 18, (i, j, k) => (i == 0 || i == 9 || k == 0 || k == 17 ? TILE : PLUM));
  door(s, 'z', -55, -9, 4, 0, 4);
  door(s, 'x', -16, -52, 3, 0, 4);
  door(s, 'x', 1, -53, 3, 0, 4);
  pane(s, 'z', -55, -14, 3, 1);
  pane(s, 'z', -55, -3, 3, 1);
  s.fill(-50, 0, -12, 1, 1, 7, (i, j, k) => (k % 3 ? TEAL : TEAL2));
  rise(s, -49, 0, 2, 5, 2, 'n', 1, (i) => (i % 2 ? TILE : '#d9c3ac'));
  // ---------- the laundry, and across the way the ice and soda corner. A plank walk joins their roofs
  for (const x of [-92, -85]) {
    s.fill(x, 0, 26, 1, 4, 11, (i, j, _k) => coral(x, j));
  }
  for (const z of [26, 36]) {
    s.fill(-91, 0, z, 6, 4, 1, (i, j) => coral(i, j));
  }
  s.fill(-92, 4, 26, 8, 1, 11, (i, j, k) => (i == 0 || i == 7 || k == 0 || k == 10 ? TILE : PLUM));
  door(s, 'z', -85, 27, 3, 0, 4);
  door(s, 'x', 26, -90, 3, 0, 4);
  door(s, 'x', 36, -90, 2, 0, 4);
  pane(s, 'z', -85, 32, 3, 1);
  for (const x of [-75, -65]) {
    for (const z of [26, 33]) {
      s.fill(x, 0, z, 1, 4, 1, TEAL);
    }
  }
  s.fill(-75, 4, 26, 11, 1, 8, (i, j, k) => {
    if (i == 0 || i == 10 || k == 0 || k == 7) {
      return TILE;
    }
    if (i % 3) {
      return TEAL;
    }
    return TEAL2;
  });
  s.fill(-84, 4, 29, 9, 1, 2, (i, j, k) => ((i + k) % 3 ? '#b57d52' : '#96603f'));
  rise(s, -72, 0, 21, 5, 2, 's', 1, (i) => (i % 2 ? TILE : '#d9c3ac'));
  // ---------- the trailer of the man who never checked out
  s.fill(-53, 0, 30, 7, 4, 4, (i, j, k) => {
    if (i > 0 && i < 6 && k > 0 && k < 3 && j < 3) {
      return '';
    }
    if (j == 1) {
      return TEAL;
    }
    if (j == 3) {
      return STEEL;
    }
    return CREAM;
  });
  door(s, 'x', 30, -52, 3, 0, 3);
  door(s, 'z', -53, 31, 2, 0, 3);
  pane(s, 'x', 30, -48, 2, 1);
  pane(s, 'x', 33, -52, 2, 1);
  pane(s, 'x', 33, -49, 2, 1);
  tidy(s);
  return s;
}

// ---------- everything that does not break
function dress({ b, g, glow, root, post, hang, group, odd, lamp }) {
  // ground: paving round the pool, carpet in the rooms, tar where cars stood
  flat(g, '#b48a84', 22, 40, -74, -8.5, 0.022);
  flat(g, '#a97f7c', 30, 5, -76, -40.5, 0.024);
  flat(g, '#6a5a72', 15, 14, -53, 28, 0.022);
  flat(g, '#b48a84', 11, 26, -50.5, -7, 0.026);
  flat(g, '#b48a84', 30, 17, -74, 30, 0.02);
  for (const z of [22, 26, 30]) {
    flat(g, PAINT, 4.4, 0.14, -49, z - 2, 0.046);
  }
  for (const [z, d, c] of [
    [-33, 6, '#8d5a78'],
    [-24.5, 11, '#5f7f8a'],
    [-14, 10, '#8d5a78'],
    [-2, 14, '#5f7f8a'],
  ] as [number, number, string][]) {
    flat(g, c, 4, d - 1.4, -89, z, 0.032);
  }
  flat(g, '#c9a4a0', 7, 14, -50.5, -7, 0.034);
  // the bottom of the pool, its lanes, the drain
  flat(g, '#67bfc0', 8, 20, -69, -9, 0.032);
  for (const x of [-71.5, -69, -66.5]) {
    flat(g, '#2f7f8a', 0.22, 15, x, -10, 0.038);
  }
  for (const [x, z, q] of [
    [-67.5, -13, 1.6],
    [-71, -3, 1.2],
    [-69.5, -17, 1],
  ]) {
    disc(g, '#7f9a4c', q, x, z, 0.044 + q * 0.002, 11);
  }
  disc(g, '#241c36', 1.15, -69.5, -10, 0.052, 14);
  disc(g, '#4d8f5a', 0.8, -69.5, -10, 0.058, 12);
  b.thing('zmotel_drain', -69.5, 0.045, -10, 0.3);

  // cyan light round the water that is not there
  const rim = new Batch();
  for (const [x, z, w, d] of [
    [-69, -19.05, 8, 0.12],
    [-73.05, -9, 0.12, 20],
    [-64.95, -9, 0.12, 20],
  ]) {
    rim.box(SKYBLUE, w, 0.1, d, x, 1.05, z, 0);
  }
  hang(rim.mesh(glow), [
    [-70, 0, -20],
    [-74, 0, -9],
    [-64, 0, -9],
  ]);

  // diving board, ladder, a flamingo that came down hard, and the guest who still waits for water
  b.thing('zmotel_board', -68, 1, -20.2).thing('zmotel_ladder', -65.2, 0, -3);
  b.thing('zmotel_flamingo', -67.2, 0.08, -3.4, [0.07, 0, 0.06]);
  post(-67.2, -3.4, 1.3, 0.9);
  deckchair(b, -71.6, -10.5);
  // a towel somebody left on the coping
  b.thing('zmotel_towel_deck', -74, 1.01, 0, 0.3);
  // ---------- the rooms: beds, baths with something in them, doors off their hinges
  for (const [z, c] of [
    [-21.5, TEAL],
    [-12, PLUM],
    [2.6, RED],
  ] as [number, string][]) {
    bed(b, -89.6, z, c);
  }
  bed(b, -71, -33.9, TEAL, Math.PI / 2);
  for (const [z, c, y] of [
    [-23, PLUM, 5],
    [-13, TEAL, 5],
    [1, PLUM, 5],
  ] as [number, string, number][]) {
    const q = new Batch();
    bed(q, -89.6, z, c, 0, y);
    hang(q.mesh(mats.decor, true), [
      [-90, 4, z - 1],
      [-90, 4, z + 1],
    ]);
  }
  for (const [x, z] of [
    [-90.3, -34],
    [-90.3, -27.6],
    [-90.3, -17],
  ]) {
    tub(b, x, z);
  }
  for (const [x, z, yaw, tip] of [
    [-85.9, -23.6, 0, 0.24],
    [-85.9, -2.6, 0.1, 0.3],
    [-84.6, -13.5, 1.2, 1.52],
  ]) {
    const y = tip > 1 ? 0.12 : 1.65;
    b.thing('zmotel_door', x, y, z, [0, yaw, tip]);
  }
  // a television that left by the window
  b.thing('extra_tv', -83, 0.16, -1.4, [0, 0.5 + Math.PI / 2, 0.3], 0.6);
  b.thing('zmotel_shards', -83.6, 0.05, -1.3, 0.4);

  // gallery rails with washing on them
  const rail = (axis, at, from, to, hold, ...wash) => {
    const q = new Batch(),
      P = (u) => (axis == 'z' ? [at, u] : [u, at]);
    for (let u = from; u <= to; u += (to - from) / 4) {
      q.beam(CREAM, 0.06, [P(u)[0], 5, P(u)[1]], [P(u)[0], 6.1, P(u)[1]], 0.02, 5);
    }
    q.beam(CREAM, 0.09, [P(from)[0], 6.1, P(from)[1]], [P(to)[0], 6.1, P(to)[1]], 0.03, 6);
    // the washing: [what, its colour, how far along]
    for (const [what, tint, t] of wash) {
      const [x, z] = P(from + (to - from) * t);
      q.thing(what, x, 6.1, z, axis == 'z' ? Math.PI / 2 : 0, 1, tint);
    }
    hang(q.mesh(mats.decor, true), hold);
  };
  rail(
    'z',
    -84.1,
    -22,
    -13,
    [
      [-85, 4, -21],
      [-85, 4, -14],
    ],
    ['zmotel_towel', TEAL2, 0.4],
  );
  rail(
    'z',
    -84.1,
    -10,
    5,
    [
      [-85, 4, -9],
      [-85, 4, 3],
    ],
    ['zmotel_towel', BANANA, 0.4],
    ['zmotel_pants', '', 0.63],
  );
  rail(
    'x',
    -28.1,
    -76,
    -68,
    [
      [-75, 4, -29],
      [-69, 4, -29],
    ],
    ['zmotel_towel', RED, 0.4],
    ['zmotel_pants', '', 0.66],
  );
  // bulbs under the gallery
  const string = (axis, at, from, to, hold) => {
    const q = new Batch();
    for (let u = from, i = 0; u <= to; u += 2.2, i++) {
      q.thing(
        'zmotel_bulb',
        axis == 'z' ? at : u,
        3.72 - (i % 2) * 0.16,
        axis == 'z' ? u : at,
        0,
        1.1,
        [LAMP, PINK, LAMP, SKYBLUE][i % 4],
      );
    }
    hang(q.mesh(mats.decor), hold);
  };
  string('z', -84.2, -27, -11, [
    [-85, 4, -25],
    [-85, 4, -13],
  ]);
  string('z', -84.2, -9, 4, [
    [-85, 4, -7],
    [-85, 4, 3],
  ]);
  string('x', -28.2, -82, -69, [
    [-81, 4, -29],
    [-70, 4, -29],
  ]);

  // on the corner roof: a bath somebody carried up, an aerial, a crooked letter
  tub(b, -87, -33, 10);
  b.thing('common_aerial', -90.8, 10, -31.5, 0.4, 0.65);

  // ---------- reception: a bell, keys on the wall, the banner over the door
  b.thing('zmotel_deskbell', -49.5, 1.02, -8, -Math.PI / 2);
  b.thing('zmotel_keys', -46.2, 2.2, -8.5, -Math.PI / 2);
  luggage(b, -57.4, -11, 0.4);
  luggage(b, -58.2, -2.6, 1.9);
  for (const [x, z, c] of [
    [-56.6, -5, RED],
    [-59, -0.4, TEAL],
    [-60.5, 2.4, BANANA],
  ]) {
    b.thing('zmotel_shirt', x, 0.045, z, x, 1, c);
  }
  const open = new Batch();
  word(open, open, 'OPEN', 0, 0, 0.26, LIME);
  frame(open, PINK, 1.8, 0.75);
  const card = new Batch().thing('zmotel_opensign', 0, 0, 0);
  const o = group(-55.15, 5.9, -7, open.mesh(glow), card.mesh(mats.decor, true));
  o.rotation.y = -Math.PI / 2;
  hang(o, [
    [-55, 4, -8],
    [-55, 4, -6],
  ]);
  const trim = new Batch();
  trim.box(PINK, 0.12, 0.14, 18, -55.08, 4.85, -7, 0);
  trim.box(SKYBLUE, 10, 0.14, 0.12, -50, 4.85, 2.08, 0);
  trim.box(SKYBLUE, 10, 0.14, 0.12, -50, 4.85, -16.08, 0);
  hang(trim.mesh(glow), [
    [-55, 4, -14],
    [-55, 4, -2],
    [-47, 4, -16],
  ]);

  // ---------- laundry: drums, one still turning, and a sock pile
  for (const z of [28.6, 31, 33.4]) {
    b.thing('zmotel_washer', -90.3, 0, z, Math.PI / 2, 1, z == 31 ? '#9fe8d0' : CREAM);
  }
  post(-90.3, 29.8, 0.75, 1.8);
  post(-90.3, 32.2, 0.75, 1.8);
  b.thing('zmotel_socks', -88.9, 0, 34.9, Math.PI * 0.75, 0.9);

  // ---------- the ice machine, burst, with somebody's legs in it
  b.thing('zmotel_icebox', -72.4, 0, 31.6, Math.PI);
  const ice = new Batch();
  word(ice, ice, 'ICE', 0, 0, 0.2, SKYBLUE);
  const sign = group(-72.4, 1.65, 30.72, ice.mesh(glow));
  sign.rotation.y = Math.PI;
  root.add(sign);
  b.thing('zmotel_cubes', -73.1, 0, 30.1, 0.3)
    .thing('zmotel_cubes', -71.4, 0, 29.8, 2.9, 0.85)
    .thing('zmotel_cubes', -72.5, 0, 29.4, 5, 0.6);
  post(-73.2, 31.6, 1, 2.6);
  post(-71.6, 31.6, 1, 2.6);

  const board = new Batch();
  board.thing('zmotel_coldboard', -69.5, 6.1, 26.3, Math.PI);
  const a = new Batch();
  word(a, a, 'ICE', 1.9, 0, 0.28, SKYBLUE);
  word(a, a, 'COLD', -1.7, 0, 0.28, PINK);
  const cs = group(-69.5, 6.1, 26.3, a.mesh(glow));
  cs.rotation.y = Math.PI;
  hang(board.mesh(mats.decor, true), [
    [-73, 4, 26],
    [-66, 4, 26],
  ]);
  hang(cs, [
    [-73, 4, 26],
    [-66, 4, 26],
  ]);

  // ---------- the trailer: a wheel, a stove pipe, deck lights
  for (const z of [29.8, 34.2]) {
    b.thing('shared_wheel', -47.6, 0.6, z, Math.PI / 2, 0.75);
  }
  b.thing('zmotel_stovepipe', -47.5, 4, 33);
  const fairy = new Batch();
  for (let i = 0; i < 8; i++) {
    fairy.thing(
      'zmotel_bulb',
      -52.6 + i * 0.85,
      3.5 - Math.sin((i / 7) * Math.PI) * 0.3,
      29.7,
      0,
      0.85,
      [RED, BANANA, LIME, SKYBLUE][i % 4],
    );
  }
  hang(fairy.mesh(mats.decor), [
    [-53, 3, 30],
    [-47, 3, 30],
  ]);

  // ---------- the mast: MOTEL down, VACANCY across, and an arrow that points at the desk
  const MX = -53.5,
    MZ = 8.4;
  for (const u of [-1, 1]) {
    post(MX + Math.cos(FACE) * u, MZ - Math.sin(FACE) * u, 0.34, 12);
  }
  const turn = (o) => {
    const q = group(MX, 0, MZ, o);
    q.rotation.y = FACE;
    root.add(q);
  };
  const back = new Batch();
  for (const u of [-1, 1]) {
    back.beam(IRON, 0.26, [u, 0, 0], [u * 0.8, 22, 0], 0.06, 8);
  }
  for (let i = 0; i < 4; i++) {
    back.beam(IRON, 0.09, [i % 2 ? 0.9 : -0.9, 1 + i * 2.2, 0], [i % 2 ? -0.9 : 0.9, 3.2 + i * 2.2, 0], 0.02, 5);
  }
  back.thing('zmotel_mastboard', 0, 17.4, 0).thing('zmotel_mastbar', 0, 11, 0);
  back.thing('zmotel_star', 0, 23.2, 0);
  turn(back.mesh(mats.decor, true));
  // both faces the same, one letter of each gone bad
  for (const [i, ry] of [0, Math.PI].entries()) {
    const face = new Batch(),
      flick = new Batch();
    [...'MOTEL'].forEach((ch, n) => letter(n == 3 ? flick : face, ch, 0, 21 - n * 1.8, 0.38, PINK, 0.17));
    frame(face, SKYBLUE, 1.5, 4.65, 17.4, 0.11);
    [...'VACANCY'].forEach((ch, n) => letter(face, ch, (n - 3) * 1, 11, 0.34, LIME, 0.12));
    frame(face, BANANA, 3.65, 1.05, 11, 0.09);
    for (const o of [face.mesh(glow), odd(flick.mesh(glow), 31 + i)]) {
      o.position.z = 0.3;
      const p = group(0, 0, 0, o);
      p.rotation.y = ry;
      turn(p);
    }
  }
  // the arrow: down from the top, round under the board, and at reception. Its bulbs run
  const path = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      a = t * Math.PI;
    path.push([-2.4 - Math.sin(a) * 2.4 + t * t * 3.4, 21.5 - t * 13.6]);
  }
  const tip = path[26];
  const shaft = new Batch();
  tube(shaft, '#ff6a4a', path, 0.24, 0);
  tube(shaft, '#ff6a4a', [[tip[0] - 1.5, tip[1] + 0.1], tip, [tip[0] - 0.35, tip[1] + 1.6]], 0.24, 0);
  turn(shaft.mesh(glow));
  const chase = [0, 1, 2].map((k) => {
    const q = new Batch();
    for (let i = k; i < path.length; i += 3) {
      for (const z of [-0.3, 0.3]) {
        q.ball(BANANA, 0.2, path[i][0], path[i][1], z, 0, 1, 7);
      }
    }
    const o = q.mesh(glow);
    turn(o);
    return o;
  });

  // ---------- two lamps
  lamp(-55.6, 22.5, 2.6, 0);
  lamp(-86, 11, -0.2, 1);

  return (t) => {
    const k = Math.floor(t * 6) % 3;
    for (let i = 0; i < 3; i++) {
      chase[i].visible = i != k;
    }
  };
}
// a letter of the mast, thick enough to read from the gates. The kit has no Y
function letter(b, ch, x, y, u, c, r) {
  for (const s of ch == 'Y' ? ['04 12 24', '12 10'] : FONT[ch]) {
    tube(
      b,
      c,
      s.split(' ').map((q) => [x + (+q[0] - 1) * u, y + (+q[1] - 2) * u]),
      r,
      0.16,
    );
  }
}
// the way the mast looks: at the gate by the road and up the plot
const FACE = 1.05;

// yaw 0: the head to the west
const bed = (b, x, z, c, yaw = 0, y = 0) => b.thing('shared_bed', x, y, z, yaw + Math.PI / 2, 0.72, c);
// a bath with green in it and a hand with a duck
function tub(b, x, z, y = 0) {
  b.thing('zmotel_tub', x, y, z).thing('zmotel_tubhand', x, y + 0.7, z + 0.2);
  b.thing('extra_duck', x + 0.15, y + 1.47, z + 0.36, -0.6, 0.4);
}
// bones in sunglasses with a drink
function deckchair(b, x, z) {
  b.thing('shared_lounger', x, 0, z, Math.PI / 2);
  const q = skeleton(b, x - 0.34, 0.65, z, Math.PI / 2, {
    lean: -0.95,
    legs: [
      [1.57, 0.08],
      [1.57, 0.08],
    ],
    arms: [
      [0.25, 0.35],
      [1.3, -0.15],
    ],
  });
  b.thing('zmotel_shades', ...q.at(0, 0.69, 0.19), q.tilt);
  const [u, v, w] = q.hands[0];
  b.thing('zmotel_cocktail', u, v + 0.1, w);
}
const luggage = (b, x, z, yaw) => b.thing('zmotel_suitcases', x, 0, z, yaw);

// rounded tiles along the top of the wall round the plot, and a cat that is not moving for anybody
function top(b, x, l, n) {
  for (let u = 0; u < l - 0.5; u += 2) {
    const w = Math.min(2, l - u);
    b.thing('zmotel_coping', x - l / 2 + u + w / 2, 3, 0, 0, w / 2);
  }
  if (n % 9 == 4) {
    b.thing('zmotel_wallcat', x, 3.45, 0, n);
  }
}

export default {
  at: 'w',
  name: 'Motel',
  wave: 2,
  sign: PINK,
  skin: [CORAL, CORAL2],
  top,
  kinds: ['porter', 'sleeper'],
  spawns: [
    [-89.5, -33, 'gap'],
    [-89.5, -24.5, 'gap'],
    [-89, -13, 'gap'],
    [-69.5, -10, 'hole'],
    [-88.5, 28.5, 'gap'],
    [-71, -32.5, 'gap'],
    [-50, 25, 'grave'],
  ],
  crates: [
    [-85, -33, 10],
    [-51, -8, 5],
    [-71, -2],
    [-88, 31, 5],
    [-90, 3.5],
    [-50, 31.5],
  ],
  power: [
    [-89, -13, 5],
    [-73, -29, 5],
    [-69, -7],
    [-69, 7],
    [-52, -2],
    [-70, 29, 5],
    [-70, 10.5],
  ],
  players: [
    [-72, 6],
    [-66, -25],
    [-58, -12],
    [-68, 22],
  ],
  props: [
    { k: 'vend', x: -69, z: 32 },
    { k: 'vend', x: -67.2, z: 32 },
    { k: 'barrel', x: -66.5, z: -17 },
    { k: 'barrel', x: -87, z: 34 },
    { k: 'gas', x: -47.5, z: 24 },
    { k: 'ball', x: -68, z: -14 },
    { k: 'trash', x: -66, z: 30 },
    { k: 'tire', x: -72, z: -6.5 },
    { k: 'glass', x: -52, z: -12 },
    { k: 'cone', x: -63, z: 10 },
    { k: 'trash', x: -57.5, z: -14 },
    { k: 'barrel', x: -90, z: -40 },
    { k: 'hydrant', x: -87, z: 10 },
  ],
  plans: () => {
    need('zmotel', 'extra', 'common');
    return [wings(), yard()];
  },
  dress,
};
