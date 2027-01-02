// Colours, neon letters and small things every part of Last Stop is made of
import { ConeGeometry } from 'three';
import { Plan, building, hash, CREAM } from '../../world/build.js';

export const DIRT = '#8a7260', PATCH = ['#93785f', '#7f6a5c', '#8c8a55', '#75805a'], ROAD = '#564a64', PAINT = '#f4e4c0', LINE = '#ffc23d';
export const STEEL = '#8d93a8', IRON = '#514868', RUST = ['#b5653f', '#9a5236'], PLANK = ['#b57d52', '#96603f', '#a8704a'], WOOD = '#7a5645', DEAD = '#5c4660';
export const RED = '#e0525f', MINT = '#79c4ae', MUSTARD = '#efb743', GLASS = '#ffd98a', WEED = ['#8fa24f', '#6f9458', '#b0a257'];
export const PINK = '#ff4f9a', LIME = '#a6ff5c', SKYBLUE = '#5ff2ff', BANANA = '#ffe23d', LAMP = '#ffd27a';
export const plank = (x, y, z) => PLANK[(x + y * 2 + z + 300) % 3];

// ---------- neon letters, strokes on a grid 2 wide and 4 high
export const FONT = {
  C: ['23 14 03 01 10 21'], V: ['04 10 24'], W: ['04 00 12 20 24'], 1: ['03 14 10'], 2: ['03 14 23 22 00 20'], 0: ['00 04 24 20 00'], 3: ['04 24 12 22 20 00'], 4: ['04 02 22', '24 20'], 5: ['24 04 02 22 20 00'], 7: ['04 24 10'], 8: ['00 04 24 20 00', '02 22'], 6: ['24 04 00 20 22 02'], 9: ['22 02 04 24 20 00'],
  A: ['00 03 14 23 20', '02 22'], D: ['00 04 14 23 21 10 00'], E: ['20 00 04 24', '02 12'], G: ['23 14 03 01 10 20 22 12'], I: ['10 14', '00 20', '04 24'],
  L: ['04 00 20'], M: ['00 04 12 24 20'], N: ['00 04 20 24'], O: ['01 03 14 23 21 10 01'], P: ['00 04 24 22 02'], R: ['00 04 14 23 12 02', '12 20'], S: ['24 04 02 22 20 00'], T: ['04 24', '14 10'],
};
// a tube along points in the plane of a sign
export const tube = (b, c, P, r = .08, z = 0) => { for (let i = 1; i < P.length; i++) b.beam(c, r, [P[i - 1][0], P[i - 1][1], z], [P[i][0], P[i][1], z], 0, 6); };
// a word around x, y. The letter at `odd` goes into its own batch, to flicker
export function word(b, odd, text, x, y, u, c, dud = -1) {
  const wide = (text.length * 3 - 1) * u;
  [...text].forEach((ch, i) => { for (const s of FONT[ch] || []) tube(i == dud ? odd : b, c, s.split(' ').map(q => [x - wide / 2 + (i * 3 + +q[0]) * u, y + (+q[1] - 2) * u]), u * .24, .16); });
}
export const frame = (b, c, w, h, y = 0, r = .07) => tube(b, c, [[-w, y - h], [w, y - h], [w, y + h], [-w, y + h], [-w, y - h]], r, .16);

// ---------- flat ground: the earth as far as the fog, and the two roads
export const flat = (g, c, w, d, x, z, y, turn = 0) => g.box(c, w, .04, d, x, y - .02, z, 0, turn);
export const disc = (g, c, r, x, z, y, seg = 10) => g.cyl(c, r, r, .02, x, y - .01, z, 0, seg);

export function weed(b, x, z, r, s = 1) {
  for (let i = 0; i < 5; i++) { const a = i * 1.256 + r(), h = (.35 + r() * .4) * s; b.add(new ConeGeometry(.07 * s, h, 4), WEED[i % 3], b.at(x + Math.cos(a) * .18 * s, h * .42, z + Math.sin(a) * .18 * s, Math.sin(a) * .45, 0, -Math.cos(a) * .45)); }
}
export function shroom(b, x, z, s, c) {
  for (const [dx, dz, q] of [[0, 0, 1], [.36, .14, .62], [-.18, .32, .45]]) { b.cyl(CREAM, .07 * s * q, .11 * s * q, .5 * s * q, x + dx * s, .25 * s * q, z + dz * s, .02, 6); b.ball(c, .27 * s * q, x + dx * s, .52 * s * q, z + dz * s, .035, .6, 8); }
}
// a tree that has given up
export function snag(b, x, z, h, r, ink = .06) {
  const tip = [x + (r() - .5) * h * .25, h, z + (r() - .5) * h * .25];
  b.beam(DEAD, h * .055, [x, -.2, z], tip, ink, 6);
  for (let i = 0; i < 4; i++) {
    const t = .35 + i * .17, a = r() * 6.3, l = h * (.36 - i * .05), o = [x + (tip[0] - x) * t, h * t, z + (tip[2] - z) * t], e = [o[0] + Math.cos(a) * l, o[1] + l * .7, o[2] + Math.sin(a) * l];
    b.beam(DEAD, h * .022, o, e, ink * .7, 5); b.beam(DEAD, h * .012, e, [e[0] + Math.cos(a + 1) * l * .4, e[1] + l * .45, e[2] + Math.sin(a + 1) * l * .4], 0, 4);
  }
}
export const WRECKS = [SKYBLUE, '#d9783f', '#8f7fb8', MINT, MUSTARD, '#c9616f'];
// a car that stays here, 2 by 5. across: it stands along x
export function wreck(s, x, z, c, across, y = 0) {
  const [w, d] = across ? [5, 2] : [2, 5];
  s.fill(x, y, z, w, 1, d, WRECKS[c]);
  s.fill(x + (across ? 1 : 0), y + 1, z + (across ? 0 : 1), across ? 2 : w, 1, across ? d : 2, '#3b4a66', { glass: 1 });
}
// a low house without a parapet: its roof is easy to get on and off
export function house(name, x, z, w, d, paint, glass, o) {
  const s = building(name, x, z, w, d, 5, paint, glass, o);
  for (const q of [...s.cells.values()]) if (q.y == 5) s.del(q.x, 5, q.z);
  return s;
}
// only the posts of a frame reach the ground, so that it is open all round
export function bare(s, x, z, w, d) {
  for (const q of [...s.cells.values()]) if (!q.y && (q.x == x || q.x == x + w - 1 || q.z == z || q.z == z + d - 1) && !s.cells.has(q.x + ',1,' + q.z)) s.del(q.x, 0, q.z);
}
