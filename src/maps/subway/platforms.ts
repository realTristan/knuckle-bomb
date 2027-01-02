// Platforms of the second line: a platform on each side of the track, a footbridge over it and the waiting room
import { Plan, rise } from '../../world/build.ts';
import {
  house,
  tiles,
  bench,
  board,
  flat,
  plank,
  INK,
  CREAM,
  MUSTARD,
  RED,
  STEEL,
  IRON,
  CONCRETE,
  LINE,
  LIME,
  GLASS,
} from './kit.ts';

export default {
  at: 'n',
  name: 'Platforms',
  wave: 4,
  sign: CREAM,
  skin: ['#d9cfc0', '#e8dfcf'],
  kinds: ['tin', 'magnet'],
  spawns: [
    [-36, -87, 'gap'],
    [36, -87, 'hole'],
    [-30, -51, 'grave'],
    [10, -87, 'grave'],
    [-18, -87, 'hole'],
    [36, -50, 'gap'],
  ],
  crates: [
    [-26, -86],
    [22, -84],
    [-20, -75, 1],
    [29, -54, 5],
    [-1.5, -70, 5],
  ],
  power: [
    [-20, -65.5, 1],
    [12, -75, 1],
    [-36, -60],
    [30, -82],
    [-1.5, -63, 5],
    [24, -65.5, 1],
    [8, -52],
  ],
  players: [
    [-24, -53],
    [12, -53],
    [-12, -84],
    [20, -84],
  ],
  props: [
    ['barrel', -40, -55],
    ['barrel', 40, -86],
    ['gas', 4, -51],
    ['trash', 18, -50],
    ['trash', -10, -88],
    ['cone', -34, -80],
    ['tire', 16, -58],
    ['ball', -14, -56],
  ].map(([k, x, z]) => ({ k, x, z })),
  plans() {
    const s = new Plan('line two', { hard: 1 }),
      top = (i) => (i % 3 ? CONCRETE[0] : CONCRETE[1]);
    for (const [z, d] of [
      [-77, 4],
      [-67, 3],
    ]) {
      s.fill(-30, 0, z, 60, 1, d, (i) => top(i));
      rise(s, -33, 0, z, 3, d, 'e', 3, top);
      rise(s, 30, 0, z, 3, d, 'w', 3, top);
    }
    const over = house('waiting', 24, -58, 10, 8, MUSTARD, GLASS, {
      band: CREAM,
      floor: '#a99da6',
      open: [
        ['w', 2, 3],
        ['n', 3, 3],
        ['s', 3, 3],
      ],
    });
    rise(over, 34, 0, -55, 5, 2, 'w', 1, plank);
    over.fill(-3, 4, -79, 3, 1, 18, (i, j, k) => ((i + k) % 2 ? RED : CREAM));
    for (const x of [-3, -1]) {
      for (const z of [-78, -63]) {
        over.fill(x, 0, z, 1, 4, 1, STEEL);
      }
    }
    rise(over, -3, 0, -84, 5, 3, 's', 1, plank);
    rise(over, -3, 0, -61, 5, 3, 'n', 1, plank);
    return [s, over];
  },
  dress({ a, m, b, g, lights, r, post, lamp }) {
    tiles(g, a.box, r);
    for (const z of [-73.25, -66.75]) {
      flat(g, LINE, 60, 0.3, 0, z, 1.012);
    }
    // a map of the lines and a few signals
    for (const [x, c] of [
      [-30, LIME],
      [12, RED],
      [38, LIME],
    ]) {
      b.cyl(IRON, 0.12, 0.12, 3.4, x, 1.7, -90.5, 0.04, 7);
      b.box(INK, 0.6, 1.2, 0.5, x, 3.7, -90.5, 0.05);
      lights.ball(c, 0.2, x, 3.95, -90.2, 0, 1, 8);
      post(x, -90.5, 0.2, 3.4);
    }
    for (const [x, y, z] of [
      [14, 6.6, -62],
      [-16, 6.6, -80],
    ]) {
      board(b, lights, x, y, z, r);
    }
    for (const x of [-22, -10, 10, 20]) {
      bench(b, post, x, -76, 1);
    }
    for (const [x, z] of [
      [-20, -54],
      [18, -56],
      [-28, -84],
      [28, -84],
    ]) {
      lamp(x, z, 0, x == 28, b);
    }
    m.labels.push({ t: 'KEEP BACK', c: '#ff6a5a', x: 8, y: 5.5, z: -91.9, w: 8 });
  },
};
