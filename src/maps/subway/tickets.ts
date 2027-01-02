// Ticket hall: booths, the turnstiles, the ticket office with a roof to hold and the lockers
import { Plan, crateStack, rise } from '../../world/build.ts';
import { house, tiles, bench, board, plank, CREAM, TEAL, MUSTARD, RED, STEEL, IRON, SKYBLUE } from './kit.ts';

const BOOTHS = [-36, -18, 4];
export default {
  at: 'w',
  name: 'Ticket hall',
  wave: 2,
  sign: SKYBLUE,
  skin: ['#d9cfc0', '#e8dfcf'],
  kinds: ['porter', 'sleeper'],
  spawns: [
    [-88, -36, 'hole'],
    [-88, 10, 'gap'],
    [-87, 38, 'grave'],
    [-70, -41, 'gap'],
    [-70, 38, 'hole'],
    [-52, 36, 'grave'],
  ],
  crates: [
    [-52, -38],
    [-64, -26],
    [-85, -10, 5],
    [-68, 6.5, 4],
    [-80, 38],
  ],
  power: [
    [-87, -6, 5],
    [-77, -28],
    [-62, 8],
    [-50, -4],
    [-68, -33.5, 4],
    [-82, 14],
    [-62, 36],
  ],
  players: [
    [-62, -28],
    [-62, 14],
    [-78, 38],
    [-50, 4],
  ],
  props: [
    ['gas', -60, -40],
    ['barrel', -50, -14],
    ['barrel', -83, 16],
    ['trash', -74, -22],
    ['trash', -55, 38],
    ['tire', -76, 34],
    ['tire', -73.5, 34],
    ['cone', -52, 20],
  ]
    .map(([k, x, z]) => ({ k, x, z }))
    .concat([4, -30].map((z) => ({ k: 'vend', x: -91, z, yaw: Math.PI / 2 }))),
  plans() {
    const s = new Plan('tickets');
    for (const z of BOOTHS) {
      s.fill(-70, 0, z, 4, 1, 5, TEAL);
      for (const x of [-70, -67]) {
        for (const v of [0, 4]) {
          s.fill(x, 1, z + v, 1, 2, 1, IRON);
        }
      }
      s.fill(-70, 3, z, 4, 1, 5, (i, j, k) => (k % 3 ? CREAM : RED));
    }
    for (const z of [-16, -12, -8, 2, 6, 10]) {
      s.fill(-56, 0, z, 1, 1, 2, (i, j, k) => (k ? STEEL : RED));
    }
    crateStack(s, -66, -30);
    crateStack(s, -60, 34);
    const office = house('office', -90, -16, 10, 12, MUSTARD, '#9fe8d0', {
      band: RED,
      floor: '#a99da6',
      open: [
        ['e', 1, 3],
        ['s', 3, 3],
        ['n', 3, 3],
      ],
    });
    rise(office, -80, 0, -9, 5, 2, 'w', 1, plank);
    office.fill(-86, 0, 33, 7, 2, 2, (i, j) => ((i + j) % 2 ? TEAL : STEEL));
    s.o.booths = BOOTHS;
    return [s, office];
  },
  dress({ a, m, b, g, lights, r, post, lamp }) {
    tiles(g, a.box, r);
    // a sign over every booth
    for (const z of BOOTHS) {
      b.thing('zcore_boothsign', -67.5, 4.55, z + 2.5, Math.PI / 2);
      lights.box(SKYBLUE, 0.06, 0.25, 2, -67.36, 4.55, z + 2.5, 0);
    }
    board(b, lights, -61, 7, -2, r);
    for (const [x, z] of [
      [-60, 19],
      [-82, 19],
      [-76, -40],
    ]) {
      bench(b, post, x, z);
    }
    for (const [x, z, q] of [
      [-76, -20, 0],
      [-76, 14, 0],
      [-52, -30, 1.57],
      [-62, 40, 0],
    ]) {
      lamp(x, z, q, x == -52, b);
    }
    m.labels.push({ t: 'TICKETS', c: SKYBLUE, x: -91.9, y: 5.5, z: -14, w: 7, ry: Math.PI / 2 });
  },
};
