// The inflatables a map can put on its water. x, z: the middle, a whole number. y: how high you stand on it, a whole number too,
// best a little under one metre above the surface. turn: quarter turns. Drawn and thrown about by soft.js
import { TorusGeometry } from 'three';
import { soft } from './soft.ts';

const YEL = '#ffcb1f',
  PINK = '#ff5f9e',
  CYAN = '#35d0f2',
  RED = '#ff4f45',
  WHITE = '#ffffff',
  BLUE = '#2f7df6',
  GREEN = '#4ad46e',
  INK = '#1c1230',
  NAVY = '#2b2a63';
const oval = (rx, rz) => (x, z) => (x / rx) ** 2 + (z / rz) ** 2 < 1;
const block = (x, z, w, d, top, down = 1) => {
  const L = [];
  for (let i = 0; i < w; i++) {
    for (let k = 0; k < d; k++) {
      L.push([x + i, z + k, top, down]);
    }
  }
  return L;
};

// a stepping pad, like a big sweet
export const pad = (m, x, z, tint = WHITE, y = 5) =>
  soft(m, {
    kind: 'pad',
    x,
    z,
    y,
    tint,
    r: 2,
    k: 0.55,
    wide: 4,
    deep: 4,
    hit: oval(1.95, 1.95),
    draw(v) {
      v.raft('#ffffff', 2.05, 0.95, 2.05, 0.97, 0.12, '#d9d4e8');
      v.ring('#e6e0f2', 1.45, 0.07, 0, 1, 0, 0.6, 0, 6.2832, 0, 26);
      v.ring('#c9c2dd', 0.62, 0.05, 0, 1.02, 0, 0.6, 0, 6.2832, 0, 18);
      v.valve(1.2, 0.99, -0.5, null);
      for (const a of [0, Math.PI]) {
        v.handle(NAVY, Math.cos(a) * 2.06, 0.5, Math.sin(a) * 2.06, a + Math.PI / 2, 1);
      }
    },
  });

// a doughnut with icing and sprinkles. The hole is a real one
export const donut = (m, x, z, y = 5) =>
  soft(m, {
    kind: 'donut',
    x,
    z,
    y,
    r: 3,
    k: 0.6,
    wide: 7,
    deep: 7,
    hit: (a, b) => {
      const d = Math.hypot(a, b);
      return d > 1.3 && d < 3.25;
    },
    draw(v) {
      v.ring('#e9a65b', 2.25, 1.05, 0, -0.08, 0, 0.95);
      v.ring('#c97f3c', 2.25, 1.07, 0, -0.12, 0, 0.5, 0, 6.2832, 0);
      // the icing runs down a bit here and there
      const g = 40;
      for (let i = 0; i < g; i++) {
        const a = (i / g) * 6.283,
          q = 0.8 + 0.13 * Math.sin(a * 5) + 0.08 * Math.sin(a * 8 + 1);
        v.ring(PINK, 2.25, q, 0, 1.02 - q * 0.8, 0, 0.8, a, 6.283 / g + 0.02, 0.03, 30);
      }
      for (let i = 0; i < 34; i++) {
        const a = i * 2.4,
          r = 2.25 + Math.sin(i * 7.1) * 0.55,
          h = 1.03 - Math.abs(r - 2.25) ** 2 * 0.55;
        v.box([YEL, CYAN, WHITE, GREEN][i % 4], 0.34, 0.09, 0.11, Math.cos(a) * r, h, Math.sin(a) * r, 0, [
          0,
          i * 1.7,
          0,
        ]);
      }
      v.valve(0, -0.05, 3.34, -Math.PI / 2);
    },
  });

// a real trampoline in a fat ring: always throws you, and high
export const tramp = (m, x, z, up = 25, y = 5) =>
  soft(m, {
    kind: 'tramp',
    x,
    z,
    y,
    r: 2.5,
    up,
    k: 0.5,
    wide: 8,
    deep: 8,
    hit: oval(3.6, 3.6),
    draw(v) {
      v.hoop([YEL, BLUE, YEL, BLUE, YEL, BLUE, YEL, BLUE], 3.05, 0.82, 0, 0.18, 0, 0.95);
      v.cyl(NAVY, 2.5, 2.5, 0.08, 0, 0.78, 0, 0, 30);
      v.cyl(CYAN, 1.5, 1.5, 0.03, 0, 0.835, 0, 0, 26);
      v.cyl(WHITE, 0.85, 0.85, 0.03, 0, 0.85, 0, 0, 22);
      v.cyl(RED, 0.35, 0.35, 0.03, 0, 0.865, 0, 0, 14);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        v.beam(
          WHITE,
          0.05,
          [Math.cos(a) * 2.2, 0.83, Math.sin(a) * 2.2],
          [Math.cos(a) * 2.75, 0.78, Math.sin(a) * 2.75],
          0,
          4,
        );
      }
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785;
        v.handle(RED, Math.cos(a) * 3.72, 0.5, Math.sin(a) * 3.72, a + 1.57);
      }
      v.valve(3.8, -0.1, 0, 0);
    },
  });

// the big pillow: five fat tubes, and two places that shoot you into the sky
export function pillow(m, x, z, turn = 0, up = 32, y = 5) {
  const s = soft(m, {
    kind: 'pillow',
    x,
    z,
    y,
    turn,
    r: 5,
    k: 0.8,
    most: 17,
    cells: block(-5, -3, 10, 6, y),
    draw(v) {
      for (let i = 0; i < 5; i++) {
        v.tube(i % 2 ? WHITE : RED, 1.06, [i * 2 - 4, -0.08, -2.1], [i * 2 - 4, -0.08, 2.1], 0.05, 14);
      }
      for (const q of [-2.6, 2.6]) {
        v.cyl(NAVY, 1.75, 1.75, 0.14, q, 0.95, 0, 0.03, 26);
        v.cyl(YEL, 1.35, 1.35, 0.05, q, 1.05, 0, 0, 24);
        v.cyl(NAVY, 0.75, 0.75, 0.05, q, 1.07, 0, 0, 3);
      }
      for (const a of [-1, 1]) {
        for (const q of [-3, 0, 3]) {
          v.handle(NAVY, q, 0.4, a * 3.1, 0);
        }
      }
    },
  });
  const c = turn % 2 ? 0 : 2.6,
    d = turn % 2 ? 2.6 : 0;
  for (const e of [1, -1]) {
    soft(m, { kind: 'jump', x: x + c * e, z: z + d * e, y, r: 1.75, up, k: 0.8 });
  }
  return s;
}

/** Draws the inflatable flamingo. */
export const flamingo = (m, x, z, turn = 0, y = 5) =>
  soft(m, {
    kind: 'flamingo',
    x,
    z,
    y,
    turn,
    r: 4.5,
    k: 0.55,
    cells: [
      ...block(-4, -3, 8, 6, y),
      ...block(-5, -2, 1, 4, y),
      ...block(4, -2, 1, 4, y),
      ...block(3, -1, 2, 2, y + 8, 8),
      ...block(5, -1, 1, 2, y + 8, 2),
      ...block(-2, -4, 3, 1, y + 2, 3),
      ...block(-2, 3, 3, 1, y + 2, 3),
    ],
    draw(v) {
      const P = '#ff6fa8',
        D = '#f0478b',
        L = '#ffa3c7';
      v.raft(P, 5, 1.6, 3.9, 0.98, -0.1, D);
      for (const r of [0.72, 0.45]) {
        v.add(
          new TorusGeometry(1, 0.025, 4, 36).rotateX(Math.PI / 2).scale(5 * r, 1.6, 3.5 * r),
          L,
          v.at(-0.3, 1.02, 0),
          0,
        );
      }
      v.bend(
        P,
        [
          [3.1, 0, 0, 1.15],
          [4.5, 2, 0, 0.95],
          [4.4, 4.2, 0, 0.78],
          [3.4, 6, 0, 0.7],
          [3.3, 7.6, 0, 0.78],
          [4.3, 8.3, 0, 0.95],
        ],
        12,
      );
      v.egg(P, 4.5, 8.05, 0, 1.3, 1.1, 1.05);
      v.bend(
        ['#fff2f6', '#fff2f6', INK],
        [
          [5.3, 8.15, 0, 0.62],
          [6.3, 8, 0, 0.55],
          [6.75, 7.2, 0, 0.42],
          [6.6, 6.5, 0, 0.1],
        ],
        9,
      );
      v.eyes(4.85, 8.45, 0.86, 0.36, 1);
      for (const s of [1, -1]) {
        v.egg(D, -0.6, 1.5, s * 3.45, 2.5, 1.55, 0.62, 0.05);
        v.egg(P, -0.2, 1.75, s * 3.75, 1.9, 1.1, 0.5, 0.04);
        v.egg(L, 0.3, 1.95, s * 3.98, 1.1, 0.62, 0.4, 0.03);
      }
      for (let i = -1; i < 2; i++) {
        v.tube(i ? D : P, 0.5, [-4.1, 0.5, i * 0.8], [-5.6, 1.9 + (i ? 0 : 0.5), i * 1.2], 0.05);
      }
      v.valve(-3.4, 0.7, 2.4, null);
      v.handle(WHITE, 1.4, 1, 0, 1.57);
      v.handle(WHITE, -1.4, 1, 0, 1.57);
    },
  });

/** Draws the inflatable duck. */
export const duck = (m, x, z, turn = 0, y = 5) =>
  soft(m, {
    kind: 'duck',
    x,
    z,
    y,
    turn,
    r: 4,
    k: 0.55,
    cells: [
      ...block(-4, -2, 8, 4, y),
      ...block(-3, -3, 6, 1, y),
      ...block(-3, 2, 6, 1, y),
      ...block(0, -2, 4, 4, y + 4, 4),
      ...block(-3, -4, 3, 1, y + 1, 2),
      ...block(-3, 3, 3, 1, y + 1, 2),
    ],
    draw(v) {
      const Y = '#ffd023',
        D = '#f5a800';
      v.raft(Y, 4.4, 1.6, 3.5, 0.98, -0.1, D);
      v.egg(Y, 2, 1.7, 0, 1.7, 1.5, 1.6);
      v.egg(Y, 2, 3.2, 0, 2.05, 1.86, 1.95, 0.06, 0, 20);
      // the bill: two halves, a little open, as if it had just said something
      v.egg('#ff7a1e', 4.15, 2.95, 0, 1.05, 0.3, 1, 0.05);
      v.egg('#e65a12', 3.95, 2.55, 0, 0.85, 0.25, 0.8, 0.05);
      v.egg('#d9304f', 3.7, 2.74, 0, 0.8, 0.1, 0.7, 0);
      v.eyes(3, 3.85, 1.52, 0.42);
      for (const s of [1, -1]) {
        v.egg(D, -1.3, 0.95, s * 3.35, 2, 1.1, 0.6, 0.05);
        v.egg(Y, -1.1, 1.1, s * 3.6, 1.45, 0.72, 0.5, 0.04);
        v.egg('#ffb0a0', 2.9, 2.95, s * 1.72, 0.35, 0.24, 0.2, 0);
      }
      v.bend(
        D,
        [
          [-3.6, 0.3, 0, 1],
          [-4.6, 1.2, 0, 0.7],
          [-5, 2.2, 0, 0.2],
        ],
        10,
      );
      for (const a of [-0.35, 0, 0.35]) {
        v.tube(Y, 0.14, [1.7, 4.9, a * 0.3], [1.3 - Math.abs(a), 5.7, a * 2], 0.035, 6);
      }
      v.valve(-2.8, 0.88, 0, null);
      v.handle(WHITE, -1, 1, 1.2);
      v.handle(WHITE, -1, 1, -1.2);
    },
  });

// the climbing iceberg: four steps of two metres, holds on every side, a penguin's flag on top
export const iceberg = (m, x, z, y = 5) =>
  soft(m, {
    kind: 'iceberg',
    x,
    z,
    y,
    r: 5,
    k: 0.45,
    still: true,
    cells: [
      ...block(-5, -5, 10, 10, y),
      ...block(-4, -4, 8, 8, y + 2, 2),
      ...block(-3, -3, 6, 6, y + 4, 2),
      ...block(-2, -2, 4, 4, y + 6, 2),
    ],
    draw(v) {
      ['#8fdcff', '#c4efff', '#e4f8ff', '#ffffff'].forEach((c, i) => {
        const w = 10 - i * 2,
          h = i ? 2.06 : 1.9,
          top = 1 + i * 2;
        v.cushion(c, w + 0.1, h, w + 0.1, 0, top - h / 2 - 0.06, 0, { r: 0.55, puff: 0.08, seg: 8 });
        if (i) {
          for (let k = 0; k < 4; k++) {
            for (const e of [-1, 1]) {
              // holds: coloured knobs in two rows
              const a = k * 1.5708,
                o = e * w * 0.24,
                d = w / 2 + 0.06,
                px = Math.cos(a) * d - Math.sin(a) * o,
                pz = Math.sin(a) * d + Math.cos(a) * o;
              v.egg(
                [RED, YEL, GREEN, '#a35cf0'][(k + i) % 4],
                px,
                top - 1.25 + e * 0.3,
                pz,
                0.3,
                0.24,
                0.3,
                0.035,
                0,
                8,
              );
            }
          }
        }
      });
      for (const [a, b] of [
        [4.6, 4.6],
        [-4.6, 4.6],
        [4.6, -4.6],
        [-4.6, -4.6],
      ]) {
        v.handle(NAVY, a, 0.6, b, a * b > 0 ? 0.785 : -0.785);
      }
      v.egg('#ffffff', 1.1, 7.15, -1.1, 0.9, 0.6, 0.9);
      v.beam(NAVY, 0.07, [-1.2, 7, -1.2], [-1.2, 10.4, -1.2]);
      v.box(RED, 1.7, 1, 0.07, -0.35, 9.8, -1.2, 0.04);
      v.egg(YEL, -1.2, 10.5, -1.2, 0.16, 0.16, 0.16, 0.03, 0, 8);
      v.valve(5.05, 0, 1.5, 0);
    },
  });

// the classic that is pulled behind a boat
export const banana = (m, x, z, turn = 0, y = 5) =>
  soft(m, {
    kind: 'bananaboat',
    x,
    z,
    y,
    turn,
    r: 5,
    k: 0.6,
    cells: [
      ...block(-5, -1, 10, 2, y),
      ...block(-7, -1, 2, 2, y + 1, 2),
      ...block(5, -1, 2, 2, y + 1, 2),
      ...block(-4, -2, 8, 1, y, 1),
      ...block(-4, 1, 8, 1, y, 1),
    ],
    draw(v) {
      v.bend(
        ['#5f3c1c', YEL, YEL, YEL, YEL, YEL, YEL, YEL, '#5f3c1c'],
        [
          [-7.5, 2.1, 0, 0.2],
          [-6.3, 1, 0, 0.85],
          [-3.5, 0.1, 0, 1.05],
          [0, -0.12, 0, 1.15],
          [3.5, 0.1, 0, 1.05],
          [6.3, 1, 0, 0.85],
          [7.5, 2.1, 0, 0.25],
        ],
        12,
      );
      for (const s of [1, -1]) {
        v.tube('#ff8a1e', 0.72, [-3.6, 0.25, s * 1.5], [3.6, 0.25, s * 1.5]);
      }
      for (let i = -2; i < 3; i++) {
        v.handle(NAVY, i * 1.7, 0.95, 0, 1.57);
        if (i) {
          v.box('#e0a800', 0.9, 0.05, 0.08, i * 2.3, 1.02, 0, 0);
        }
      }
      v.eyes(6, 1.5, 0.72, 0.26);
      v.valve(0, 0.9, 1.5, null);
    },
  });

// a fat post that stands up in the water, to hide behind
export const tower = (m, x, z, y = 9) =>
  soft(m, {
    kind: 'tower',
    x,
    z,
    y,
    r: 1.5,
    k: 0.5,
    cells: block(-1, -1, 2, 2, y, y - 4),
    draw(v) {
      const low = 5 - y;
      v.bend(
        [RED, WHITE, RED, WHITE, RED],
        [
          [0, low - 1, 0, 1.15],
          [0, low + 0.8, 0, 1.08],
          [0, -1.2, 0, 1.06],
          [0, 0.1, 0, 0.9],
        ],
        14,
      );
      v.egg(YEL, 0, 0.25, 0, 1, 0.72, 1);
      v.ring(NAVY, 1.14, 0.09, 0, low + 0.5, 0, 1, 0, 6.2832, 0, 18);
      for (const a of [0, 1.57, 3.14, 4.71]) {
        v.handle(NAVY, Math.cos(a) * 1.08, low + 1.9, Math.sin(a) * 1.08, a + 1.57, 1);
      }
      v.valve(0.3, 0.92, 0, null);
    },
  });

// a beam to balance on
export const log = (m, x, z, turn = 0, y = 5) =>
  soft(m, {
    kind: 'log',
    x,
    z,
    y,
    turn,
    r: 4,
    k: 0.4,
    cells: block(-4, -1, 8, 2, y),
    draw(v) {
      for (let i = 0; i < 4; i++) {
        v.tube([GREEN, YEL][i % 2], 1.04, [i * 2 - 3.6, -0.05, 0], [i * 2 - 2.4, -0.05, 0], 0.05, 12);
      }
      for (const s of [-1, 1]) {
        v.tube(WHITE, 0.5, [s * 2.4, -0.15, -1.5], [s * 2.4, -0.15, 1.5]);
      }
      v.valve(4.5, 0.1, 0, 0);
    },
  });

// eighteen metres of trouble: a wall, posts to run round, a step up with a gap, an arch at each end
export const course = (m, x, z, turn = 0, y = 5) =>
  soft(m, {
    kind: 'course',
    x,
    z,
    y,
    turn,
    r: 9,
    k: 0.5,
    still: true,
    cells: [
      ...block(-9, -2, 18, 4, y),
      ...block(-6, -2, 1, 4, y + 2, 2),
      ...block(-3, -2, 1, 1, y + 4, 4),
      ...block(-1, 1, 1, 1, y + 4, 4),
      ...block(1, -1, 1, 1, y + 4, 4),
      ...block(3, -2, 1, 4, y + 1, 1),
      ...block(4, -2, 1, 4, y + 2, 2),
      ...block(6, -2, 1, 4, y + 2, 2),
      ...block(7, -2, 1, 4, y + 1, 1),
      ...block(-9, -3, 1, 1, y + 4, 5),
      ...block(-9, 2, 1, 1, y + 4, 5),
      ...block(8, -3, 1, 1, y + 4, 5),
      ...block(8, 2, 1, 1, y + 4, 5),
    ],
    draw(v) {
      for (let i = 0; i < 9; i++) {
        v.tube([CYAN, WHITE][i % 2], 1.05, [i * 2 - 8, -0.06, -1.1], [i * 2 - 8, -0.06, 1.1], 0.05, 12);
      }
      for (const s of [1, -1]) {
        v.tube(BLUE, 0.42, [-8.4, 0.1, s * 2.15], [8.4, 0.1, s * 2.15]);
      }
      v.cushion(RED, 1.1, 2.3, 4, -5.5, 1.85, 0, { r: 0.4 });
      for (const k of [-1, 1]) {
        v.egg(YEL, -5.5, 3, k, 0.3, 0.12, 0.3, 0, 0, 8);
      }
      for (const [a, b, c] of [
        [-2.5, -1.5, YEL],
        [-0.5, 1.5, GREEN],
        [1.5, -0.5, '#a35cf0'],
      ]) {
        v.tube(c, 0.55, [a, 1.1, b], [a, 4.4, b]);
        v.ring(WHITE, 0.5, 0.1, a, 2.4, b, 1, 0, 6.2832, 0, 14);
        v.ring(WHITE, 0.5, 0.1, a, 3.6, b, 1, 0, 6.2832, 0, 14);
      }
      v.cushion('#ff8a1e', 2, 2.1, 4, 4, 1.85, 0, { r: 0.7 });
      v.cushion('#ff8a1e', 2, 2.1, 4, 7, 1.85, 0, { r: 0.7 });
      for (const a of [-8.5, 8.5]) {
        const c = a < 0 ? [YEL, RED, YEL, RED, YEL] : [INK, WHITE, INK, WHITE, INK];
        v.bend(
          c,
          [
            [a, 0, -2.6, 0.55],
            [a, 3.4, -2.6, 0.55],
            [a, 5.3, -1.5, 0.55],
            [a, 5.9, 0, 0.55],
            [a, 5.3, 1.5, 0.55],
            [a, 3.4, 2.6, 0.55],
            [a, 0, 2.6, 0.55],
          ],
          10,
        );
      }
      v.valve(-9.1, 0, 0.6, Math.PI);
    },
  });

// A tower on four fat legs with stairs on one side and a slide of fourteen metres down to the water (towards plus z).
// The chute is a hard Plan with sloped tops, the map hides its blocks. x, z: the middle of the platform, eight metres over the pads
export function slide(m, plan, x, z, y = 12) {
  const chute = [];
  for (let k = 0; k < 14; k++) {
    const h = y - k / 2 - 0.25,
      j = Math.ceil(h) - 1;
    for (let i = -2; i < 2; i++) {
      plan.set(x + i, j, z + 3 + k, CYAN, { a: h - j, bz: -0.5 });
      chute.push([i, 3 + k]);
    }
  }
  soft(m, { kind: 'chute', x, z, y, cells: chute, open: true, flow: [0, 30], k: 0 });
  const rails = [];
  for (let k = 0; k < 14; k++) {
    for (const i of [-3, 2]) {
      rails.push([i, 3 + k, Math.ceil(y - k / 2) + 1, 2]);
    }
  }
  return soft(m, {
    kind: 'slide',
    x,
    z,
    y,
    r: 9,
    k: 0.4,
    still: true,
    cells: [
      ...block(-4, -3, 8, 6, y, 2),
      ...block(-4, -3, 2, 2, y - 2, y - 2),
      ...block(2, -3, 2, 2, y - 2, y - 2),
      ...block(-4, 1, 2, 2, y - 2, y - 2),
      ...block(2, 1, 2, 2, y - 2, y - 2),
      ...Array.from({ length: 8 }, (_, i) => block(-12 + i, -2, 1, 4, y - 7 + i, 1)).flat(),
      ...rails,
    ].reverse(),
    draw(v) {
      const low = 1 - y;
      for (const a of [-3, 3]) {
        for (const b of [-2, 2]) {
          v.bend(
            [RED, WHITE, RED, WHITE],
            [
              [a, low + 0.2, b, 1.1],
              [a, low + 3, b, 1.02],
              [a, low + 6, b, 1.02],
              [a, -0.8, b, 1.02],
            ],
            12,
          );
          v.ring(NAVY, 1.05, 0.1, a, low + 4.1, b, 1, 0, 6.2832, 0, 18);
        }
      }
      for (let i = 0; i < 4; i++) {
        v.tube([YEL, WHITE][i % 2], 1.04, [i * 2 - 3, -0.04, -2], [i * 2 - 3, -0.04, 2], 0.05, 12);
      }
      // the back wall of the platform is an arch you see from everywhere
      v.bend(
        [RED, YEL, GREEN, CYAN, '#a35cf0', PINK],
        [
          [-3.6, 0.8, -2.6, 0.55],
          [-3.5, 3.2, -2.6, 0.6],
          [-2, 4.9, -2.6, 0.65],
          [0, 5.4, -2.6, 0.7],
          [2, 4.9, -2.6, 0.65],
          [3.5, 3.2, -2.6, 0.6],
          [3.6, 0.8, -2.6, 0.55],
        ],
        12,
      );
      for (let i = 0; i < 8; i++) {
        v.cushion(i % 2 ? WHITE : BLUE, 1.15, 1, 4.1, i - 11.5, i - 6.5, 0, { r: 0.3, puff: 0.06, seg: 3 });
      }
      for (const s of [1, -1]) {
        v.tube(YEL, 0.42, [-11.6, -6.9, s * 2.3], [-4.4, 0.3, s * 2.3]);
      }
      // three lanes going down between two fat sides, with a hump at the end
      for (let i = 0; i < 3; i++) {
        v.bend(
          [CYAN, '#8ae9ff', CYAN, '#8ae9ff', CYAN],
          [
            [i * 1.3 - 1.3, 0.28, 2.6, 0.78],
            [i * 1.3 - 1.3, 0.02, 4, 0.78],
            [i * 1.3 - 1.3, -3.2, 10, 0.78],
            [i * 1.3 - 1.3, -6.15, 16, 0.78],
            [i * 1.3 - 1.3, -6.5, 17, 0.78],
          ],
          10,
        );
      }
      for (const s of [1, -1]) {
        v.bend(
          [PINK, YEL, PINK, YEL, PINK, YEL],
          [
            [s * 2.5, 0.9, 2.9, 0.6],
            [s * 2.5, 0.6, 4, 0.62],
            [s * 2.5, -2.5, 10, 0.62],
            [s * 2.5, -5.3, 16, 0.62],
            [s * 2.5, -5.7, 17, 0.55],
          ],
          10,
        );
      }
      for (const a of [-3, 3]) {
        v.tube(NAVY, 0.13, [a, low + 1.4, 2.95], [a, low + 8, 2.95], 0.02, 6);
      }
      v.valve(4.05, 0, 1, 0);
    },
  });
}
