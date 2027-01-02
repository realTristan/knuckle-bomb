// Depot: parked trains to run through and climb on, containers, a crane and cabinets that spark.
// The rail car of the way out leaves on line 0 and is watched from 53, 34: nothing tall around there
import { Plan, crateStack, rise, Batch } from '../../world/build.ts';
import { tiles, flat, steel, CREAM, TEAL, MUSTARD, RED, STEEL, IRON, RAIL, BED, GLASS, LINE, SKYBLUE } from './kit.ts';

// x, z, colour of the parked cars, 4 by 12
const CARS = [
  [64, -36, RED],
  [78, -12, TEAL],
  [64, -8, MUSTARD],
  [70, 32, RED],
] as [number, number, string][];
export default {
  at: 'e',
  name: 'Depot',
  wave: 8,
  sign: MUSTARD,
  skin: ['#8d93a8', '#7d8398'],
  kinds: ['sparky', 'glow'],
  spawns: [
    [88, -38, 'gap'],
    [54, -30, 'hole'],
    [88, 18, 'hole'],
    [50, 38, 'grave'],
    [89, 38, 'gap'],
    [72, -20, 'hole'],
  ],
  crates: [
    [56, -20],
    [88, -4],
    [76, -28],
    [65.5, -30, 4],
    [79.5, -6, 4],
  ],
  power: [
    [65.5, -27, 4],
    [79.5, -2, 4],
    [60, 12],
    [84, 16],
    [52, -6],
    [72, -40],
    [82, 38],
  ],
  players: [
    [52, -34],
    [52, 4],
    [62, 38],
    [84, -38],
  ],
  props: (
    [
      ['gas', 52, -40],
      ['gas', 86, 12],
      ['barrel', 56, 10],
      ['barrel', 76, 18],
      ['barrel', 86, 40],
      ['tire', 60, 18],
      ['tire', 72, -2],
      ['cone', 56, -4],
    ] as [string, number, number][]
  ).map(([k, x, z]) => ({ k, x, z })),
  plans() {
    const s = new Plan('depot');
    for (const [x, z, c] of CARS) {
      for (let i = 0; i < 4; i++) {
        for (let k = 0; k < 12; k++) {
          const side = i == 0 || i == 3,
            end = k == 0 || k == 11;
          for (let y = 0; y < 3; y++) {
            if ((!side && !end) || (i == 0 && k > 4 && k < 8) || (end && !side)) {
              continue;
            }
            const pane = side && y == 1 && k % 3;
            let colour2;
            if (pane) {
              colour2 = GLASS;
            } else if (y == 0) {
              colour2 = IRON;
            } else {
              colour2 = c;
            }
            s.set(x + i, y, z + k, colour2, { glass: pane ? 1 : 0 });
          }
          s.set(x + i, 3, z + k, side ? CREAM : STEEL);
        }
      }
    }
    for (const [x, z] of [
      [64, -33],
      [78, -9],
      [64, -2],
    ]) {
      rise(s, x - 4, 0, z, 4, 2, 'e', 1, steel);
    }
    const yard = new Plan('yard');
    for (const [x, z, c] of [
      [86, -30, '#4f8a64'],
      [86, 4, '#d9783f'],
      [54, -14, '#4f8a64'],
    ] as [number, number, string][]) {
      yard.fill(x, 0, z, 3, 3, 5, (i, j, k) => (k % 2 ? c : IRON));
    }
    crateStack(yard, 74, -40);
    crateStack(yard, 84, -14);
    crateStack(yard, 58, 4);
    return [s, yard];
  },
  dress({ a, root, b, g, glow, r, post, lamp }) {
    tiles(g, a.box, r);
    // rails under the parked cars, not across line 0
    for (const [x0, z0] of CARS) {
      for (const x of [x0 + 1, x0 + 3]) {
        const [from, to] = z0 > 30 ? [30, 44] : [-44, 18];
        flat(g, BED, 0.5, to - from, x, (from + to) / 2, 0.02);
        b.box(RAIL, 0.16, 0.08, to - from, x, 0.05, (from + to) / 2, 0);
      }
    }
    // the crane over them
    for (const x of [60, 85]) {
      b.beam(MUSTARD, 0.24, [x, 0, 16], [x, 8, 16], 0.06, 7);
      post(x, 16, 0.3, 8);
    }
    b.box(MUSTARD, 26, 0.7, 0.7, 72.5, 8.3, 16, 0.07);
    b.beam(IRON, 0.06, [70, 8, 16], [70, 5.4, 16], 0, 5);
    b.box(IRON, 1.4, 0.8, 1.2, 70, 5, 16, 0.06);
    const zap = new Batch();
    for (const z of [-40, -6, 38]) {
      b.box(STEEL, 0.8, 2.2, 1.6, 91.3, 1.1, z, 0.06);
      b.box(LINE, 0.06, 0.5, 0.5, 90.88, 1.6, z, 0.02);
      post(91.3, z, 0.7, 2.2);
      for (let i = 0; i < 4; i++) {
        zap.beam(SKYBLUE, 0.04, [90.8, 2.4, z], [90.3 - r() * 0.5, 2 + r() * 1.4, z + r() * 1.6 - 0.8], 0, 4);
      }
    }
    const sparks = zap.mesh(glow);
    root.add(sparks);
    for (const [x, z] of [
      [54, -24],
      [58, 16],
      [74, 8],
      [84, -24],
    ]) {
      lamp(x, z, 0, x == 74, b);
    }
    return (t) => {
      sparks.visible = Math.sin(t * 2.3) + Math.sin(t * 0.7) > 0.6 && Math.sin(t * 41) > 0;
    };
  },
};
