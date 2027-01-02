// Colours, shapes and small things every part of Deep Line is made of. Neon letters and block houses as at Last Stop
export { flat, disc, word, tube, frame, house, bare } from '../stop/kit.ts';
import { flat } from '../stop/kit.ts';
import { INK, CREAM } from '../../world/build.ts';
import { need } from '../../things.ts';
need('zmall'); // the sculpted things of Deep Line (tools/things/zmall.js)

export const LID = 12; // how high the station is
export const FLOOR = '#6f6787',
  TILE = '#7d7596',
  GROUT = '#5b5374',
  BED = '#332b48',
  RAIL = '#c3c8dc',
  SLEEPER = '#6a4a42';
export const TEAL = '#3f9c98',
  MUSTARD = '#efb743',
  RED = '#e0525f',
  STEEL = '#8d93a8',
  IRON = '#514868',
  CONCRETE = ['#a39aae', '#968da3'],
  PLANK = ['#b57d52', '#96603f', '#a8704a'];
export const GLASS = '#ffd98a',
  LINE = '#ffc23d',
  LAMP = '#ffd27a',
  SKYBLUE = '#5ff2ff',
  LIME = '#a6ff5c',
  PINK = '#ff4f9a';

export const plank = (i) => PLANK[i % 3],
  steel = (i) => (i % 2 ? STEEL : '#a4a9bd');
export const brick = (i, j, k) => ['#8a5a52', '#9a675a', '#7d504d'][(i + j * 2 + k) % 3];
// a checkered floor over a box [x0, z0, x1, z1]. Rails and what is flat on it lie above (y from .03)
export function tiles(g, [x0, z0, x1, z1], r, a = TILE, b = GROUT) {
  for (let x = x0 + 2; x < x1 - 1; x += 4) {
    for (let z = z0 + 2; z < z1 - 1; z += 4) {
      if ((Math.floor(x / 4) + Math.floor(z / 4)) & 1) {
        flat(g, r() < 0.14 ? b : a, 3.9, 3.9, x, z, 0.012);
      }
    }
  }
}
export function bench(b, post, x, z, y = 0) {
  b.thing('shared_bench', x, y, z, Math.PI);
  for (const s of [-0.7, 0.7]) {
    post(x + s, z, 0.4, 0.7, y);
  }
}
// a departure board on two chains from the ceiling
export function board(b, lights, x, y, z, r) {
  b.thing('zmall_departures', x, y, z);
  const from = y + 1.05,
    n = Math.ceil((LID + 0.6 - from) / 2),
    k = (LID + 0.6 - from) / n / 2;
  for (const s of [-2, 2]) {
    for (let i = 0; i < n; i++) {
      b.thing('zmall_chain', x + s, from + i * k * 2, z, 0, k);
    }
  }
  for (let i = 0; i < 3; i++) {
    for (let k = 0, u = -2.2; u < 1.9; k++) {
      const w = 0.3 + r() * 0.8;
      for (const v of [-0.22, 0.22]) {
        lights.box(k % 3 == 2 ? LIME : LINE, w, 0.16, 0.02, x + u + w / 2, y + 0.45 - i * 0.45, z + v, 0);
      }
      u += w + 0.25;
    }
  }
}
export { INK, CREAM };
