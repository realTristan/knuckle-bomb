// Last Stop: a lonely petrol station and diner at a crossroads, late dusk. Made for the mode Zombies.
// The diner with its roof and the pumps are in the middle, what is left of the road trade stands around them,
// then comes a ring of other places: an arcade, a drive-in, a parking deck, a park, a shop, a car wash and a market.
// Four more areas lie outside of that behind walls and open later: areas.js. Everything also works in a normal match.
import { AdditiveBlending, BufferGeometry, CircleGeometry, ConeGeometry, DoubleSide, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, TorusGeometry } from 'three';
import { G, V, rng } from '../core.js';
import { Plan, Batch, building, crateStack, rise, tidy, newMap, spot, hash, mats, blockAt, INK, CREAM, WAIT, can, umbrella } from '../world/build.js';
import { arena } from '../world/duel.js';
import { AREAS, BARS, setup, openAll } from './areas.js';
export { AREAS, openArea, closeAll, isOpen, areaAt } from './areas.js';

// sick green above, orange where the sun went
const SKY = ['#33604f', '#f29455', '#ffc48a', 2.2], HEMI = ['#d2f0bc', '#75567c', 1.55], FOG = [30, 140];
const DIRT = '#8a7260', PATCH = ['#93785f', '#7f6a5c', '#8c8a55', '#75805a'], ROAD = '#564a64', PAINT = '#f4e4c0', LINE = '#ffc23d';
const STEEL = '#8d93a8', IRON = '#514868', RUST = ['#b5653f', '#9a5236'], PLANK = ['#b57d52', '#96603f', '#a8704a'], WOOD = '#7a5645', DEAD = '#5c4660';
const RED = '#e0525f', MINT = '#79c4ae', MUSTARD = '#efb743', GLASS = '#ffd98a', WEED = ['#8fa24f', '#6f9458', '#b0a257'];
const PINK = '#ff4f9a', LIME = '#a6ff5c', SKYBLUE = '#5ff2ff', BANANA = '#ffe23d', LAMP = '#ffd27a';
const plank = (x, y, z) => PLANK[(x + y * 2 + z + 300) % 3];

// ---------- neon letters, strokes on a grid 2 wide and 4 high
const FONT = {
  C: ['23 14 03 01 10 21'], V: ['04 10 24'], W: ['04 00 12 20 24'], 1: ['03 14 10'], 2: ['03 14 23 22 00 20'], 3: ['04 24 12 22 20 00'], 6: ['24 04 00 20 22 02'], 9: ['22 02 04 24 20 00'],
  A: ['00 03 14 23 20', '02 22'], D: ['00 04 14 23 21 10 00'], E: ['20 00 04 24', '02 12'], G: ['23 14 03 01 10 20 22 12'], I: ['10 14', '00 20', '04 24'],
  L: ['04 00 20'], M: ['00 04 12 24 20'], N: ['00 04 20 24'], O: ['01 03 14 23 21 10 01'], P: ['00 04 24 22 02'], R: ['00 04 14 23 12 02', '12 20'], S: ['24 04 02 22 20 00'], T: ['04 24', '14 10'],
};
// a tube along points in the plane of a sign
const tube = (b, c, P, r = .08, z = 0) => { for (let i = 1; i < P.length; i++) b.beam(c, r, [P[i - 1][0], P[i - 1][1], z], [P[i][0], P[i][1], z], 0, 6); };
// a word around x, y. The letter at `odd` goes into its own batch, to flicker
function word(b, odd, text, x, y, u, c, dud = -1) {
  const wide = (text.length * 3 - 1) * u;
  [...text].forEach((ch, i) => { for (const s of FONT[ch] || []) tube(i == dud ? odd : b, c, s.split(' ').map(q => [x - wide / 2 + (i * 3 + +q[0]) * u, y + (+q[1] - 2) * u]), u * .24, .16); });
}
const frame = (b, c, w, h, y = 0, r = .07) => tube(b, c, [[-w, y - h], [w, y - h], [w, y + h], [-w, y + h], [-w, y - h]], r, .16);

// ---------- flat ground: the earth as far as the fog, and the two roads
const flat = (g, c, w, d, x, z, y, turn = 0) => g.box(c, w, .04, d, x, y - .02, z, 0, turn);
const disc = (g, c, r, x, z, y, seg = 10) => g.cyl(c, r, r, .02, x, y - .01, z, 0, seg);
function earth(g, r, n = 160) {
  flat(g, DIRT, 640, 640, 0, 0, 0);
  for (let i = 0; i < n; i++) disc(g, PATCH[i % 4], 1.2 + r() * 3.2, r() * 104 - 52, r() * 104 - 52, .004 + i * .00007, 9);
  const o = rng(29);
  for (let i = 0; i < 90; i++) { const a = i * 2.39996, d = 46 + o() * 48; disc(g, PATCH[i % 4], 1.6 + o() * 3.4, Math.cos(a) * d, Math.sin(a) * d, .0155 + i * .00004, 8); }
}
function roads(g, r) {
  flat(g, ROAD, 320, 7, 0, 15.5, .03); flat(g, ROAD, 7, 320, -15, 0, .032);
  for (let u = -96; u < 96; u += 3.4) {
    if (Math.abs(u + 15) > 4.5) for (const s of [-.22, .22]) flat(g, LINE, 2.1, .18, u, 15.5 + s, .046);
    if (Math.abs(u - 15.5) > 4.5) for (const s of [-.22, .22]) flat(g, LINE, .18, 2.1, -15 + s, u, .047);
  }
  // white edges, broken where the roads meet
  for (const [a, b] of [[-100, -18.7], [-11.3, 100]]) for (const s of [-3, 3]) flat(g, PAINT, b - a, .16, (a + b) / 2, 15.5 + s, .044);
  for (const [a, b] of [[-100, 11.8], [19.2, 100]]) for (const s of [-3, 3]) flat(g, PAINT, .16, b - a, -15 + s, (a + b) / 2, .045);
  for (let i = 0; i < 5; i++) flat(g, PAINT, .6, 2.4, -17.5 + i * 1.25, 10.3, .048);
  // cracks that wander, and holes in the tar
  for (let i = 0; i < 44; i++) {
    let x = i % 2 ? -18 + r() * 6 : r() * 64 - 32, z = i % 2 ? r() * 64 - 32 : 12.6 + r() * 5.8, a = r() * 6.3;
    for (let k = 0; k < 4; k++) { const l = .5 + r() * .7, q = a + (r() - .5) * 1.7; flat(g, '#2e2440', l, .09 - k * .016, x + Math.cos(q) * l / 2, z - Math.sin(q) * l / 2, .052 + k * .0005, q); x += Math.cos(q) * l; z -= Math.sin(q) * l; }
  }
  for (const [x, z, q] of [[-13.5, -9, 1], [-16.5, 7, .7], [4, 17, .9], [-4, 13.8, .6], [-15.5, 17, 1.2]]) { disc(g, '#6d6078', q * 1.25, x, z, .05, 9); disc(g, '#342a46', q, x + .1, z, .056, 7); }
}
function weed(b, x, z, r, s = 1) {
  for (let i = 0; i < 5; i++) { const a = i * 1.256 + r(), h = (.35 + r() * .4) * s; b.add(new ConeGeometry(.07 * s, h, 4), WEED[i % 3], b.at(x + Math.cos(a) * .18 * s, h * .42, z + Math.sin(a) * .18 * s, Math.sin(a) * .45, 0, -Math.cos(a) * .45)); }
}
function shroom(b, x, z, s, c) {
  for (const [dx, dz, q] of [[0, 0, 1], [.36, .14, .62], [-.18, .32, .45]]) { b.cyl(CREAM, .07 * s * q, .11 * s * q, .5 * s * q, x + dx * s, .25 * s * q, z + dz * s, .02, 6); b.ball(c, .27 * s * q, x + dx * s, .52 * s * q, z + dz * s, .035, .6, 8); }
}
// a tree that has given up
function snag(b, x, z, h, r, ink = .06) {
  const tip = [x + (r() - .5) * h * .25, h, z + (r() - .5) * h * .25];
  b.beam(DEAD, h * .055, [x, -.2, z], tip, ink, 6);
  for (let i = 0; i < 4; i++) {
    const t = .35 + i * .17, a = r() * 6.3, l = h * (.36 - i * .05), o = [x + (tip[0] - x) * t, h * t, z + (tip[2] - z) * t], e = [o[0] + Math.cos(a) * l, o[1] + l * .7, o[2] + Math.sin(a) * l];
    b.beam(DEAD, h * .022, o, e, ink * .7, 5); b.beam(DEAD, h * .012, e, [e[0] + Math.cos(a + 1) * l * .4, e[1] + l * .45, e[2] + Math.sin(a + 1) * l * .4], 0, 4);
  }
}
// dead hills, trees and a low sun beyond the edge, so that the world does not stop
function beyond(m, r) {
  const b = new Batch(), h = new Batch(), glow = new Batch();
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + r() * .1, d = 128 + r() * 34, q = 18 + r() * 20; h.ball(['#5c4a63', '#665566', '#4f4a5c'][i % 3], q, Math.cos(a) * d, -q * .12, Math.sin(a) * d, 0, .34 + r() * .18, 12); }
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, d = 64 + r() * 44, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.max(Math.abs(x), Math.abs(z)) > 63 && Math.abs(x + 15) > 6 && Math.abs(z - 15.5) > 6) snag(b, x, z, 4 + r() * 5, r, d < 72 ? .07 : 0);
  }
  glow.cyl('#ffb45a', 17, 17, 1, -120, 13, -190, 0, 32, [Math.PI / 2, -.56, 0]);
  for (const [x, y, z, w] of [[-60, 46, -190, 26], [40, 60, -180, 18], [170, 38, 40, 22], [-180, 52, 60, 24]]) for (const [u, v, q] of [[0, 0, 1], [.8, -.1, .7], [-.9, -.16, .6]]) glow.ball('#7d8a58', w * q, x + u * w, y + v * w, z, 0, .14, 10);
  const sky = new MeshBasicMaterial({ vertexColors: true, fog: false });
  (m.own ||= []).push(sky);
  m.root.add(h.mesh(mats.ground), b.mesh(mats.decor), glow.mesh(sky));
}

// ---------- the blocks
// boards in a few windows. Gives back the boarded cells of each side, for the crooked planks on top
function boards(s, x0, z0, w, d) {
  const sides = [[], [], [], []];
  for (const q of s.cells.values()) {
    if (!q.glass) continue;
    const n = q.z == z0 + d - 1 ? 0 : q.z == z0 ? 1 : q.x == x0 + w - 1 ? 2 : 3, along = n < 2 ? q.x - x0 : q.z - z0;
    if (hash(21, n * 97 + (along / 3 | 0) * 13 + (q.y / 5 | 0) * 5 + 2) > .55) continue;
    q.c = plank(q.x, q.y, q.z); q.glass = 0;
    sides[n].push(q);
  }
  return sides;
}
function diner() {
  const s = building('diner', -7, -12, 14, 9, 10, MINT, GLASS, { band: RED, floor: '#c9a98a', open: [['s', 2, 3], ['s', 9, 3], ['n', 9, 3], ['w', 3, 3], ['e', 3, 3], ['e', 2, 2, 1], ['s', 5, 4, 1], ['n', 9, 3, 1], ['w', 3, 3, 1], ['s', 6, 2, 2], ['w', 4, 2, 2], ['n', 10, 2, 2], ['e', 6, 2, 2]] });
  // the counter and two booths
  s.fill(-2, 0, -8, 4, 1, 1, i => i % 2 ? RED : CREAM);
  for (const [x, z] of [[-6, -5], [5, -11]]) s.set(x, 0, z, RED);
  // the stairs up from outside
  rise(s, 7, 0, -10, 5, 2, 'w', 1, i => PLANK[i % 3]);
  return s;
}
function canopy() {
  const s = new Plan('pumproof');
  for (const x of [-6, 5]) for (const z of [2, 9]) s.fill(x, 0, z, 1, 5, 1, (i, j) => j % 2 ? CREAM : RED);
  s.fill(-7, 5, 1, 14, 1, 10, (i, j, k) => i == 0 || i == 13 || k == 0 || k == 9 ? RED : (i + k) % 5 ? CREAM : '#d9cbb8');
  rise(s, 7, 0, 4, 6, 2, 'w', 1, i => i % 2 ? STEEL : '#a4a9bd');
  return s;
}
function garage() {
  const s = building('garage', 12, -14, 10, 9, 5, '#d9783f', '#9fe8d0', { band: IRON, floor: STEEL, open: [['w', 2, 5], ['s', 5, 3], ['s', 2, 3, 1], ['w', 3, 3, 1]] });
  s.fill(19, 0, -9, 2, 1, 3, RED);
  for (const z of [-10, -9]) s.set(20, 1, z, IRON);
  return s;
}
// lies on its side: the underside looks south, the roof looks at the middle, the windows at the sky
function bus() {
  const s = new Plan('bus', { hard: 1 }), X = 10;
  for (let i = 0; i < 10; i++) {
    const x = X + i;
    for (let y = 0; y < 3; y++) {
      // a way out through the roof, so that nobody is trapped in the middle
      if (i < 4 || i > 5) s.set(x, y, 13, y == 1 ? CREAM : MUSTARD);
      s.set(x, y, 17, i % 4 == 2 ? '#3c3450' : IRON);
    }
    for (let z = 13; z < 18; z++) {
      const pane = z > 13 && z < 17 && i % 3;
      if (!(i == 7 && z > 13 && z < 17)) s.set(x, 3, z, pane ? '#3b4a66' : z == 15 ? RED : MUSTARD, { glass: pane ? 1 : 0 });
    }
  }
  return s;
}
function lowWalls() {
  const s = new Plan('walls'), stone = (x, y, z) => ['#a89a9c', '#968a94', '#b5a79f'][(x * 3 + y * 5 + z + 900) % 3];
  for (const [x, z, w, d] of [[-9, -19, 6, 1], [0, -19, 4, 1], [19, -2, 1, 3], [19, 5, 1, 5], [-8, 19, 5, 1], [3, 19, 5, 1], [-20, -4, 1, 7], [-20, -13, 1, 3], [-21, 5, 1, 5], [18, -17, 4, 1]])
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let y = 0; y < 2; y++) if (!y || hash(31, (x + i) * 17 + z + k) < .7) s.set(x + i, y, z + k, stone(x + i, y, z + k));
  // a dumpster, crates and a car that will not start again
  s.fill(-5, 0, -16, 4, 2, 2, (i, j) => j ? '#4f8a64' : '#3f6f55');
  crateStack(s, -10, -11); crateStack(s, 8, 20); crateStack(s, 15, 4);
  s.fill(8, 0, -2, 2, 1, 5, SKYBLUE); s.fill(8, 1, -1, 2, 1, 2, '#3b4a66', { glass: 1 });
  tidy(s);
  return s;
}

// ---------- the blocks further out. Doors sit on multiples of 3: that is where bots and zombies look for a way (bots/nav.js)
const WRECKS = [SKYBLUE, '#d9783f', '#8f7fb8', MINT, MUSTARD, '#c9616f'];
// a car that stays here, 2 by 5. across: it stands along x
function wreck(s, x, z, c, across, y = 0) {
  const [w, d] = across ? [5, 2] : [2, 5];
  s.fill(x, y, z, w, 1, d, WRECKS[c]);
  s.fill(x + (across ? 1 : 0), y + 1, z + (across ? 0 : 1), across ? 2 : w, 1, across ? d : 2, '#3b4a66', { glass: 1 });
}
// a low house without a parapet: its roof is easy to get on and off
function house(name, x, z, w, d, paint, glass, o) {
  const s = building(name, x, z, w, d, 5, paint, glass, o);
  for (const q of [...s.cells.values()]) if (q.y == 5) s.del(q.x, 5, q.z);
  return s;
}
function arcade() {
  const s = house('arcade', -34, -24, 8, 17, '#8f7fb8', SKYBLUE, { band: PINK, floor: '#6f6488', open: [['e', 5, 2], ['e', 11, 2], ['w', 8, 2], ['w', 14, 2], ['s', 3, 2]] });
  // a wall inside with a way through, and a few machines
  for (const x of [-33, -32, -29, -28]) s.fill(x, 0, -17, 1, 4, 1, '#c9a0a8');
  for (const z of [-19, -18, -14, -13]) s.fill(-33, 0, z, 1, 2, 1, (i, j) => j ? '#3b4a66' : WRECKS[z & 3]);
  // to the roof from the yard, and from there over the road
  rise(s, -26, 0, -9, 5, 2, 'w', 1, i => PLANK[i % 3]);
  return s;
}
// a footbridge over each road, without rails to jump off anywhere
function bridges() {
  const s = new Plan('bridges'), deck = (at, side) => side != 1 ? (at & 1 ? RED : CREAM) : '#8a7a8e';
  s.fill(-26, 4, -23, 14, 1, 3, (i, j, k) => deck(i, k));
  for (const x of [-20, -14]) s.fill(x, 0, -22, 1, 4, 1, STEEL);
  rise(s, -12, 0, -23, 5, 3, 'w', 1, i => PLANK[i % 3]);
  s.fill(24, 4, 11, 3, 1, 14, (i, j, k) => deck(k, i));
  for (const z of [12, 20]) s.fill(25, 0, z, 1, 4, 1, STEEL);
  rise(s, 24, 0, 6, 5, 3, 's', 1, i => PLANK[i % 3]);
  return s;
}
// the screen of the drive-in, its ticket booth and a row that never drove home
function drivein() {
  const s = new Plan('drivein');
  for (const x of [-8, -1, 6]) s.fill(x, 0, -35, 1, 3, 1, IRON);
  s.fill(-8, 3, -35, 15, 5, 1, (i, j) => i == 0 || i == 14 || j == 0 || j == 4 ? RED : '#e9dfd2');
  s.fill(-2, 0, -25, 3, 2, 2, (i, j) => j ? CREAM : MUSTARD); s.fill(-2, 2, -25, 3, 1, 2, RED);
  wreck(s, -8, -31, 5); wreck(s, 4, -31, 3); wreck(s, -8, -25, 1, 1); wreck(s, 9, -26, 4, 1);
  return s;
}
// only the posts of a frame reach the ground, so that it is open all round
function bare(s, x, z, w, d) {
  for (const q of [...s.cells.values()]) if (!q.y && (q.x == x || q.x == x + w - 1 || q.z == z || q.z == z + d - 1) && !s.cells.has(q.x + ',1,' + q.z)) s.del(q.x, 0, q.z);
}
function parking() {
  const x = 22, z = -35, s = house('parking', x, z, 12, 9, STEEL, GLASS, { frame: 1, band: '#a4a9bd', floor: '#8a7a8e' });
  bare(s, x, z, 12, 9);
  rise(s, 31, 0, -26, 5, 2, 'n', 1, i => i % 2 ? STEEL : '#a4a9bd');
  wreck(s, 31, -33, 0); wreck(s, 26, -30, 5, 1, 5);
  return s;
}
// the tank in the park, with a round to stand on
function tower() {
  const s = new Plan('tower');
  for (const x of [29, 33]) for (const z of [-6, -2]) s.fill(x, 0, z, 1, 7, 1, (i, j) => j % 3 ? IRON : RUST[0]);
  s.fill(28, 7, -7, 7, 1, 7, (i, j, k) => PLANK[(i + k * 2) % 3]);
  s.fill(30, 8, -5, 3, 4, 3, (i, j, k) => i == 1 && k == 1 && j < 3 ? '' : j == 3 ? RUST[1] : j == 1 ? IRON : '#b7795a');
  return s;
}
function mart() {
  const s = house('mart', 22, 25, 12, 9, MUSTARD, '#9fe8d0', { flip: true, band: RED, floor: '#a99da6', open: [['n', 7, 2], ['w', 4, 2], ['e', 4, 2], ['s', 10, 2], ['n', 1, 2]] });
  s.fill(26, 0, 28, 5, 1, 1, i => WRECKS[i * 2 % 6]);
  return s;
}
// a tunnel to drive through, open at both ends
function wash() {
  const s = new Plan('wash'), c = '#5fa9c4';
  for (const [z, gaps] of [[28, [2, 3, 5, 6]], [34, [8, 9]]]) for (let i = 0; i < 12; i++) if (!gaps.includes(i)) s.fill(i, 0, z, 1, 4, 1, (a, j) => j == 1 ? CREAM : c);
  s.fill(0, 4, 28, 12, 1, 7, (i, j, k) => i == 0 || i == 11 || k == 0 || k == 6 ? CREAM : i % 4 ? c : '#4f8fa8');
  rise(s, 10, 0, 23, 5, 2, 's', 1, i => i % 2 ? STEEL : '#a4a9bd');
  return s;
}
function chapel() {
  const s = house('chapel', -9, 51, 9, 9, '#b7adc9', '#ff9fd0', { flip: true, band: '#6f6488', floor: '#8f84a4', open: [['e', 2, 2], ['n', 2, 2], ['w', 2, 2]] });
  // the belfry
  for (const x of [-4, -1]) for (const z of [51, 54]) s.fill(x, 5, z, 1, 4, 1, '#b7adc9');
  s.fill(-4, 9, 51, 4, 1, 4, '#6f6488');
  // two crypts
  for (const x of [-34, 24]) { s.fill(x, 0, 57, 4, 3, 3, (i, j, k) => j == 2 ? '#6f6488' : i == 1 && !k ? '#3c3450' : '#a89a9c'); s.fill(x + 1, 3, 57, 2, 1, 3, '#6f6488'); }
  return s;
}
function motel() {
  const s = house('motel', -60, -42, 8, 20, '#d98a9f', GLASS, { flip: true, band: CREAM, floor: '#b98f86', open: [['e', 2, 2], ['e', 11, 2], ['n', 2, 2]] });
  for (const x of [-59, -56, -55, -54]) s.fill(x, 0, -35, 1, 4, 1, '#c9a0a8');
  for (const z of [-38, -32]) s.fill(-59, 0, z, 2, 1, 1, i => i ? SKYBLUE : CREAM);
  return s;
}
function office() {
  const s = house('office', -60, 0, 8, 10, MINT, GLASS, { band: CREAM, floor: '#c9a98a', open: [['e', 5, 2], ['s', 2, 2]] });
  s.fill(-55, 0, 7, 1, 1, 2, RED);
  wreck(s, -52, 30, 4); wreck(s, -58, 21, 0, 1); wreck(s, -48, 21, 5); crateStack(s, -59, 33); s.fill(-46, 0, 6, 1, 2, 2, '#9fd4e8');
  return s;
}
// cars pressed flat and piled up, and a roof on posts
function junk() {
  const x = 13, z = -60, s = house('junk', x, z, 12, 9, RUST[0], GLASS, { frame: 1, band: RUST[1], floor: '#77616a' });
  bare(s, x, z, 12, 9);
  rise(s, 25, 0, -56, 5, 2, 'w', 1, i => i % 2 ? STEEL : RUST[0]);
  for (const [u, v, c] of [[-37, -55, 0], [-27, -56, 2], [-9, -59, 4], [1, -56, 1], [37, -59, 3], [43, -55, 5]]) { s.fill(u, 0, v, 5, 1, 2, WRECKS[c]); s.fill(u, 1, v, 5, 1, 2, WRECKS[(c + 2) % 6]); s.fill(u + 1, 2, v, 3, 1, 2, WRECKS[(c + 3) % 6]); }
  can(s, -36, 0, -51, RUST[0], RUST[1], true); can(s, 53, 0, -60, '#4f8a64', '#3f6f55', true);
  wreck(s, -22, -51, 1, 1); wreck(s, 6, -51, 0); wreck(s, 31, -52, 4, 1);
  return s;
}
function plant() {
  const s = house('plant', 50, -6, 10, 12, '#9aa3b8', '#a6ff5c', { band: '#6d7690', floor: '#8b93a8', open: [['w', 5, 2], ['s', 6, 2]] });
  s.fill(57, 0, -2, 2, 2, 2, (i, j) => j ? MUSTARD : IRON);
  // transformers in the yard
  for (const [x, z] of [[52, 22], [52, 29], [52, 36], [50, 47]]) s.fill(x, 0, z, 3, 2, 2, (i, j) => j ? STEEL : '#6d7690');
  for (const [x, z] of [[46, -9], [46, 24], [57, 52]]) s.fill(x, 0, z, 1, 1, 3, MUSTARD);
  return s;
}
// open stalls with a striped roof
function market() {
  const s = new Plan('market');
  for (const [x, z, c] of [[-37, 23, RED], [-29, 23, MUSTARD], [-34, 31, MINT]]) {
    for (const u of [0, 4]) for (const v of [0, 3]) s.fill(x + u, 0, z + v, 1, 4, 1, WOOD);
    s.fill(x, 4, z, 5, 1, 4, i => i % 2 ? CREAM : c); s.fill(x + 1, 0, z + 3, 3, 1, 1, i => PLANK[i]);
  }
  return s;
}
function outskirts() {
  const s = new Plan('outskirts'), stone = (x, y, z) => ['#a89a9c', '#968a94', '#b5a79f'][(x * 3 + y * 5 + z + 900) % 3], leaf = (x, y, z) => WEED[(x + y + z + 900) % 3];
  const row = (x, z, w, d, c, high = 2) => { for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let y = 0; y < high; y++) if (!y || hash(37, (x + i) * 17 + z + k) < .7) s.set(x + i, y, z + k, c(x + i, y, z + k)); };
  // round the churchyard, hedges in the park, and something to hide behind on the way
  for (const q of [[-24, 21, 1, 4], [-21, 26, 1, 4], [-6, 26, 1, 4], [17, 24, 1, 4], [-24, -29, 4, 1], [-33, 1, 4, 1]]) row(...q, stone);
  for (const q of [[25, -13, 1, 5], [28, -16, 5, 1], [28, 5, 5, 1], [35, -10, 1, 4]]) row(...q, leaf, 1);
  // the camp: a container and what was in it
  can(s, -33, 0, -35, '#4f8a64', '#3f6f55', true);
  for (let x = -32; x < -28; x++) for (const y of [0, 1]) s.del(x, y, -34);
  crateStack(s, -27, -34); crateStack(s, 15, -27);
  wreck(s, -31, 7, 0, 1); wreck(s, -8, 30, 2); wreck(s, 30, 21, 3, 1);
  // on the way round the edge
  wreck(s, 42, -33, 1); wreck(s, -44, 3, 4); wreck(s, -33, 39, 5, 1); wreck(s, 26, 39, 0, 1); wreck(s, -8, -42, 3, 1); wreck(s, 42, 24, 2);
  tidy(s);
  return s;
}

// ---------- the sky and what lives in it: mist, crows
const M4 = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = V(), S = V();
const put = (mesh, i, x, y, z, ry, rz = 0, s = 1) => mesh.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, rz, 'YXZ')), S.set(s, s, s)));
function air(m, r) {
  const soft = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), black = new MeshBasicMaterial({ color: '#241a34', side: DoubleSide });
  m.own.push(soft, black);
  // mist: round patches that fade to nothing at their rim
  const disc = new CircleGeometry(1, 16), n = disc.attributes.position.count, c = [];
  for (let i = 0; i < n; i++) c.push(.86, .92, .74, i ? 0 : .34);
  disc.setAttribute('color', new Float32BufferAttribute(c, 4)); disc.rotateX(-Math.PI / 2);
  const mist = new InstancedMesh(disc, soft, 56), banks = Array.from({ length: 56 }, (_, i) => ({ x: r() * 130, z: r() * 116 - 58, y: .25 + i * .015, s: 4 + r() * 5, v: .25 + r() * .5 }));
  mist.frustumCulled = false; mist.renderOrder = 3;
  const body = new Batch().ball('#fff', .24, 0, 0, 0, 0, .8, 8).ball('#fff', .15, 0, .1, -.24, 0, 1, 7).add(new ConeGeometry(.07, .24, 5), '#fff', new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, .08, -.45)).box('#fff', .18, .04, .34, 0, .02, .34, 0).mesh(black).geometry;
  const wing = new BufferGeometry(); wing.setAttribute('position', new Float32BufferAttribute([0, 0, -.16, .85, 0, .08, 0, 0, .2], 3));
  const crows = new InstancedMesh(body, black, 8), wings = new InstancedMesh(wing, black, 16);
  crows.frustumCulled = wings.frustumCulled = false;
  const birds = Array.from({ length: 8 }, (_, i) => ({ r: 7 + r() * 13, y: 15 + r() * 7, a: i * 2.4, v: (i % 3 ? 1 : -1) * (.22 + r() * .16), x: i < 5 ? 0 : -15, z: i < 5 ? -4 : 12 }));
  m.root.add(mist, crows, wings);
  return t => {
    banks.forEach((q, i) => put(mist, i, (q.x + t * q.v) % 130 - 65, q.y, q.z + Math.sin(t * .11 + i) * 2, 0, 0, q.s));
    birds.forEach((q, i) => {
      const a = q.a + t * q.v, d = Math.sign(q.v), x = q.x + Math.cos(a) * q.r, z = q.z + Math.sin(a) * q.r, y = q.y + Math.sin(t * .7 + i), yaw = d > 0 ? Math.PI - a : -a, flap = Math.sin(t * 7 + i * 2) * Math.max(.1, Math.sin(t * .8 + i));
      put(crows, i, x, y, z, yaw);
      put(wings, i * 2, x, y, z, yaw, flap); put(wings, i * 2 + 1, x, y, z, yaw + Math.PI, -flap);
    });
    mist.instanceMatrix.needsUpdate = crows.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  };
}
// the fog of this map, and no white clouds in a dusk sky
function dusk() {
  const f = G.scene.fog, e = G.world?.env;
  if (f && G.mode != 'horror') { f.near = FOG[0]; f.far = FOG[1]; }
  if (e) e.clouds.visible = false;
}
// ---------- what stands around the blocks further out. One batch for each side, so that what is behind you is not drawn
function ring(m, { g, post, hang, group, neon, odd, glow, stone }) {
  const r = rng(31), [bn, be, bs, bw] = Array.from({ length: 4 }, () => new Batch()), side = (x, z) => Math.abs(x) > Math.abs(z) ? x > 0 ? be : bw : z > 0 ? bs : bn;
  // tar, tiles and grass
  flat(g, ROAD, 25, 14, 3, -30, .022); flat(g, '#9a8f9c', 7, 27, -22.5, -10.5, .021); flat(g, '#9a8f9c', 16, 15, 28, 29, .021); flat(g, '#8c8296', 19, 12, 7.5, 30, .023);
  for (const [x, z, q] of [[31, -4, 6.6], [29, -11, 4.6], [33, 4, 4.4], [-29, -33, 5]]) disc(g, x > 0 ? '#75805a' : '#6d7558', q, x, z, .0185 + q * .0002, 12);
  for (let i = 0; i < 6; i++) flat(g, PAINT, .14, 5.6, -9.5 + i * 4, -28.4, .045);
  for (let i = 0; i < 5; i++) flat(g, PAINT, .14, 3.6, 28 + i * 2, 21.8, .045);
  for (let i = 0; i < 4; i++) flat(g, LINE, 2, .3, 1.4 + i * 3, 31.5, .045);
  // a path of slabs through the park
  for (let i = 0; i < 13; i++) flat(g, '#a99da6', 1.1, .8, 26.6 + Math.sin(i * .7) * .8, -17 + i * 1.9, .05, r() * .5);
  for (const [x, z, q] of [[5, -27, 1], [-22, -5, .9], [30, 23, .8], [8, 31, 1.2], [26, -23, 1]]) { disc(g, '#7a5f9e', q * 1.08, x, z, .054, 11); disc(g, '#241c36', q * .9, x, z, .062, 11); }
  // green things, but not inside the houses
  const inside = (x, z) => m.plans.some(s => s.o.w && x > s.o.x0 - .5 && x < s.o.x0 + s.o.w + .5 && z > s.o.z0 - .5 && z < s.o.z0 + s.o.d + .5) || x > -.5 && x < 12.5 && z > 27.5 && z < 35.5;
  for (let i = 0; i < 170; i++) { const x = r() * 86 - 43, z = r() * 86 - 43; if (Math.max(Math.abs(x), Math.abs(z)) > 24.5 && Math.abs(x + 15) > 4 && Math.abs(z - 15.5) > 4 && !inside(x, z)) weed(side(x, z), x, z, r, .8 + r() * .7); }
  for (const [x, z, s, c] of [[-36.6, -35, 1.5, LIME], [35.6, 8.2, 1.4, '#c86ad0'], [-36.4, 36.4, 1.6, RED], [36.4, 36.4, 1.3, LIME], [-3, 37, 1.2, '#c86ad0']]) shroom(side(x, z), x, z, s, c);
  for (const [x, z, h] of [[-36.8, 5, 7], [-22, 36.6, 7.5], [36.4, -14, 8], [26.4, -15, 6], [35.6, 6, 6.5], [-20.4, -36, 7], [16.6, 21.4, 6], [18, -22, 6.5]]) { snag(side(x, z), x, z, h, r, .07); post(x, z, h * .06, h * .6); }
  // what is left of a fence all round, with the roads open
  for (let u = -60; u <= 56; u += 4) for (const [x, z, turn] of [[u, -60.6, 0], [u, 60.6, 0], [-60.6, u, 1], [60.6, u, 1]]) {
    if (Math.abs(turn ? z - 15.5 : x + 15) < 5) continue;
    const b = side(x, z), tip = (r() - .5) * .3;
    b.beam(WOOD, .1, [x, 0, z], [x + tip, 1.5, z + tip], 0, 5);
    if (r() < .75) b.box(PLANK[u / 4 & 1], turn ? .07 : 3.9, .18, turn ? 3.9 : .07, x + (turn ? 0 : 1.95), .95, z + (turn ? 1.95 : 0), 0, turn ? [(r() - .5) * .2, 0, 0] : [0, 0, (r() - .5) * .2]);
  }

  // ---------- neon: the arcade on its mast, and what the drive-in still shows
  bw.beam(IRON, .16, [-22.6, 0, 9], [-22.6, 9.6, 9], .05, 7); post(-22.6, 9, .22, 9);
  const sign = group(-22.3, 8.4, 9, ...neon(3.1, 1.05, (on, off) => { word(on, off, 'ARCADE', 0, 0, .29, PINK, 3); frame(on, BANANA, 2.9, .9); }, 11));
  sign.rotation.set(0, Math.PI / 2, 0); m.root.add(sign);
  const show = new Batch(), sun = Array.from({ length: 17 }, (_, i) => [Math.cos(i * .3927) * 1.8, Math.sin(i * .3927) * 1.8]);
  tube(show, PINK, sun, .09, .1); word(show, show, 'SOON', 0, 0, .2, SKYBLUE);
  const film = odd(show.mesh(glow), 14); film.position.set(-.5, 5.5, -33.95);
  hang(group(0, 0, 0, film), [[-3, 5, -35], [1, 5, -35], [-1, 7, -35]]);
  m.labels.push({ t: 'ARCADE', c: LIME, x: -25.96, y: 4.5, z: -14, w: 4, ry: Math.PI / 2 }, { t: 'DRIVE IN', c: BANANA, x: -.5, y: 2.5, z: -22.96, w: 3.4 }, { t: 'PARKING', c: CREAM, x: 21.96, y: 4.5, z: -30.5, w: 5, ry: -Math.PI / 2 },
    { t: 'MART', c: LIME, x: 30.4, y: 4.5, z: 24.96, w: 5, ry: Math.PI }, { t: 'CAR WASH', c: CREAM, x: 6, y: 4.5, z: 27.96, w: 6, ry: Math.PI });

  // ---------- small things. The strips in the car wash go with their blocks
  const strips = new Batch();
  for (const x of [1, 6, 11]) for (let i = 0; i < 5; i++) strips.box(WRECKS[(i + x | 0) % 6], .08, 1.5 + i % 2 * .3, .7, x, 3.2, 29.6 + i * .95, 0, [0, 0, (r() - .5) * .3]);
  hang(strips.mesh(mats.decor), [[1, 4, 31], [6, 4, 31], [10, 4, 31]]);
  const braces = new Batch();
  for (const [a, c] of [[[29.5, -5.5], [33.5, -5.5]], [[33.5, -5.5], [33.5, -1.5]], [[33.5, -1.5], [29.5, -1.5]], [[29.5, -1.5], [29.5, -5.5]]]) { braces.beam(IRON, .06, [a[0], 3, a[1]], [c[0], 6.6, c[1]], .02, 5); braces.beam(IRON, .06, [c[0], 3, c[1]], [a[0], 6.6, a[1]], .02, 5); }
  hang(braces.mesh(mats.decor, true), [[29, 6, -6], [33, 6, -6], [29, 6, -2], [33, 6, -2]]);
  // swings, and two benches
  for (const z of [-15, -10.4]) for (const s of [-1, 1]) be.beam(RED, .1, [31 + s, 0, z], [31, 3, z], .03, 6);
  be.beam(RED, .1, [31, 3, -15], [31, 3, -10.4], .03, 6); post(31, -15, .5, 2.6); post(31, -10.4, .5, 2.6);
  for (const [z, d] of [[-13.6, .5], [-11.8, 0]]) { for (const s of [-.35, .35]) be.beam(STEEL, .03, [31, 3, z + s], [31 + d, .7 + d * .2, z + s], 0, 4); be.box(PLANK[0], .4, .08, .9, 31 + d, .66 + d * .2, z, .03); }
  for (const [x, z] of [[29.6, 2.4], [33, 8.6]]) { be.box(PLANK[0], 2, .12, .6, x, .55, z, .04); be.box(PLANK[2], 2, .5, .1, x, 1, z + .3, .04); for (const s of [-.8, .8]) be.box(IRON, .12, .5, .5, x + s, .27, z, 0); post(x - .6, z, .35, .7); post(x + .6, z, .35, .7); }
  // the fire in the camp still burns
  const fire = new Batch();
  for (let i = 0; i < 6; i++) { const a = i * 1.047; bw.ball('#77616a', .24, -22 + Math.cos(a) * .8, .1, -33.6 + Math.sin(a) * .8, .03, .7, 6); }
  for (const a of [.3, 1.4, 2.5]) bw.beam(WOOD, .1, [-22 - Math.cos(a) * .6, .14, -33.6 - Math.sin(a) * .6], [-22 + Math.cos(a) * .6, .24, -33.6 + Math.sin(a) * .6], .02, 5);
  fire.add(new ConeGeometry(.42, 1.1, 6), '#ff8a3c', fire.at(-22, .7, -33.6)); fire.add(new ConeGeometry(.26, .8, 6), '#ffe08a', fire.at(-21.9, .62, -33.32));
  m.root.add(odd(fire.mesh(glow), 21)); post(-22, -33.6, .7, .5);
  // old tyres
  const tyre = new TorusGeometry(.5, .24, 6, 11).rotateX(Math.PI / 2);
  for (const [x, z, n] of [[19.4, 29, 3], [-22.6, 5, 2], [34.6, -24, 3]]) { for (let i = 0; i < n; i++) side(x, z).add(tyre.clone(), i % 2 ? '#352b4a' : '#40355a', bw.at(x + (r() - .5) * .18, .24 + i * .46, z + (r() - .5) * .18), .045); post(x, z, .72, n * .46); }
  tyre.dispose();
  for (const b of [bn, be, bs, bw]) m.root.add(b.mesh(mats.decor, true));
}
// ---------- the four areas behind the walls: one batch each, and a group for every wall
function outer(m, { g, post, hang, glow, stone }) {
  const r = rng(43), [motel, junk, grave, plant] = Array.from({ length: 4 }, () => new Batch()), lights = new Batch();
  flat(g, '#b58f8a', 15, 62, -52.5, -19, .021); flat(g, '#a9857f', 15, 24, -52.5, 31.5, .021);
  flat(g, '#6b5750', 103, 15, 7.5, -52.5, .0205); flat(g, '#5f6650', 103, 15, -7.5, 52.5, .0205); flat(g, '#989eae', 15, 103, 52.5, 7.5, .021);

  // ---------- motel: a pool that is still blue, sunshades, doors with a light over them
  flat(g, '#e9dfd2', 9, 13, -52, -9.5, .03); flat(g, '#4fb8d0', 6.6, 10.6, -52, -9.5, .05); flat(g, '#7fd6e2', 4.4, 1, -52.4, -11, .055); flat(g, '#7fd6e2', 3, .7, -51, -7.6, .055);
  for (const s of [-1, 1]) { motel.box(CREAM, .4, .18, 11.4, -52 + s * 3.5, .09, -9.5, .03); motel.box(CREAM, 7.4, .18, .4, -52, .09, -9.5 + s * 5.5, .03); }
  motel.box(SKYBLUE, .9, .12, 2.6, -52, .7, -15.2, .04); motel.box(STEEL, .7, .6, .4, -52, .32, -16, .02);
  umbrella(motel, m, -47.4, -13, PINK); umbrella(motel, m, -58, -7, MUSTARD); umbrella(motel, m, -50, 41, MINT);
  for (const z of [-39, -30]) { motel.box(RED, .1, .5, 2.6, -51.6, 4.2, z, .03); lights.ball(LAMP, .2, -51.6, 3.75, z + 1.2, 0, 1, 7); }
  lights.box(PINK, .1, .12, 20, -51.9, 5.05, -32, 0); lights.box(SKYBLUE, .1, .12, 10, -51.9, 5.05, 5, 0);
  for (let i = 0; i < 5; i++) flat(g, PAINT, 4.4, .14, -49, 26 + i * 3, .045);

  // ---------- junkyard: a crane with its magnet, heaps of scrap, old tyres
  junk.box(MUSTARD, 2.6, 1.6, 3, -2.4, 1, -50, .07); junk.box(IRON, 3, .8, 3.6, -2.4, .4, -50, .05); junk.box('#3b4a66', 1, .9, 2.4, -1.6, 2.2, -50, .05); post(-2.4, -50, 1.7, 2.4);
  junk.beam(MUSTARD, .24, [-2.6, 1.8, -50], [-8, 10, -54], .06, 6); junk.beam(IRON, .05, [-8, 10, -54], [-8, 5.4, -54], 0, 5); junk.cyl(IRON, .9, .9, .5, -8, 5.2, -54, .05, 12); junk.box(WRECKS[3], 2.4, .8, 1.4, -8, 4.5, -54, .05, .4);
  for (let i = 0; i < 46; i++) {
    const at = i % 4, x = [-20, 33, 11, -42][at] + (r() - .5) * 3, z = [-58.4, -56.6, -47.4, -49][at] + (r() - .5) * 2;
    junk.box([RUST[0], RUST[1], STEEL, WRECKS[i % 6]][i % 4], .5 + r() * .9, .14 + r() * .4, .4 + r() * .7, x, .15 + r() * .5, z, .035, [r() - .5, r() * 3, r() - .5]);
  }
  const tyre = new TorusGeometry(.5, .24, 6, 11).rotateX(Math.PI / 2);
  for (const [x, z, n] of [[-43, -58.6, 4], [-31, -58.8, 3], [11.6, -58.8, 4], [34.6, -47, 2], [56.5, -47, 3]]) { for (let i = 0; i < n; i++) junk.add(tyre.clone(), i % 2 ? '#352b4a' : '#40355a', junk.at(x + (r() - .5) * .18, .24 + i * .46, z + (r() - .5) * .18), .045); post(x, z, .72, n * .46); }
  tyre.dispose();
  for (let i = 0; i < 12; i++) disc(g, i % 2 ? '#4a3a44' : '#8a5a44', .7 + r() * 1.4, r() * 98 - 42, -59 + r() * 13, .052 + i * .0006, 9);

  // ---------- graveyard: rows of stones, candles, dead trees, and the chapel bell
  for (const x of [-55, -51.5, -43, -39.5, -26, -22.5, 4.5, 8, 17, 20.5, 35.5, 39]) for (const z of [52.6, 58.2]) {
    if (r() < .25) continue;
    stone(grave, x + r() * .5, z, r() * .3 - .15, .9 + r() * .7, r() * .4 - .2);
    flat(g, '#4a3848', 1.1, 1.9, x + .2, z - 1.3, .054);
    if (r() < .45) { grave.cyl(CREAM, .07, .08, .3, x + .7, .15, z - .5, .02, 6); lights.ball('#ffb45a', .09, x + .7, .38, z - .5, 0, 1.6, 6); }
  }
  for (const [x, z, h] of [[-59, 58.6, 8], [-46, 47.4, 7], [-19.5, 58.5, 8], [11.5, 47.6, 7.5], [29.6, 58.6, 8.5], [43, 47, 6.5]]) { snag(grave, x, z, h, r, .07); post(x, z, h * .06, h * .6); }
  const bell = new Batch();
  bell.cyl(MUSTARD, .3, .75, 1, -2, 7.5, 53, .05, 12); bell.ball(RUST[1], .2, -2, 6.95, 53, .03, 1, 7); bell.beam(IRON, .06, [-2, 8, 53], [-2, 9, 53], 0, 5);
  bell.add(new ConeGeometry(2.6, 2.4, 4, 1).rotateY(Math.PI / 4), '#5c4a63', bell.at(-2, 11.2, 53), .07);
  hang(bell.mesh(mats.decor, true), [[-2, 9, 52], [-3, 9, 53]]);

  // ---------- power plant: two cooling towers, pipes, pylons, something green that leaks
  for (const z of [-34, -23]) {
    plant.cyl('#b4b9c8', 2.9, 3.9, 9, 53, 4.5, z, .1, 18); plant.cyl('#c3c7d4', 3.3, 2.9, 5, 53, 11.5, z, .1, 18); plant.cyl(RED, 3.36, 3.24, 1.1, 53, 13.2, z, 0, 18); plant.cyl('#3c3450', 2.9, 2.9, .1, 53, 14.02, z, 0, 18);
    post(53, z, 3.7, 14);
  }
  for (const [y, c] of [[1.2, RUST[0]], [2, MUSTARD]]) plant.beam(c, .28, [58.6, y, -34], [58.6, y, -6], .05, 8);
  for (const [x, z] of [[52, 22], [52, 29], [52, 36], [50, 47]]) for (const u of [.5, 1.5, 2.5]) { plant.cyl('#9fe8d0', .22, .3, 1, x + u, 2.5, z + 1, .03, 8); lights.ball(SKYBLUE, .2, x + u, 3.1, z + 1, 0, 1, 7); }
  let was = null;
  for (const z of [20, 33, 51]) {
    for (const u of [-1, 1]) for (const v of [-1, 1]) plant.beam(STEEL, .11, [57.4 + u, 0, z + v], [57.4, 11, z], .03, 5);
    plant.box(STEEL, 3.4, .16, .16, 57.4, 9.4, z, .03); post(57.4, z, 1, 6);
    if (was) for (const u of [-1.5, 1.5]) plant.rope(INK, .03, [57.4 + u, 9.3, was], [57.4 + u, 9.3, z], 1, 5);
    was = z;
  }
  for (const [x, z, q] of [[48, -36, 1.4], [49, -28, .8], [47.6, 30, 1.2], [55, 42, 1.5]]) { disc(g, '#4f9a3a', q * 1.1, x, z, .055, 10); disc(lights, '#7ee04a', q * .9, x, z, .066, 10); }
  for (let i = 0; i < 6; i++) flat(g, i % 2 ? '#2c2440' : LINE, 1, .9, 45.6 + i, -7.2, .05);
  lights.box(LIME, .12, .12, 12, 49.9, 5.05, 0, 0);

  for (let i = 0; i < 70; i++) { const long = r() * 102 - 43, q = 46 + r() * 13, [b, x, z] = [[motel, -q, -long], [junk, long, -q], [grave, -long, q]][i % 3]; if (Math.abs(x + 15) > 4 && Math.abs(z - 15.5) > 4 && !m.plans.some(s => s.o.w && x > s.o.x0 - .5 && x < s.o.x0 + s.o.w + .5 && z > s.o.z0 - .5 && z < s.o.z0 + s.o.d + .5)) weed(b, x, z, r, .8 + r() * .8); }
  for (const b of [motel, junk, grave, plant]) m.root.add(b.mesh(mats.decor, true));
  m.root.add(lights.mesh(glow));

  // ---------- the walls, and what is in the gates while they are closed
  const veil = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  m.own.push(veil);
  const skins = [0, ['#e8cfc4', '#d98a9f'], [RUST[0], '#8d7f88', RUST[1], '#7d6a72'], ['#9a8fa6', '#8d8399'], ['#9aa3b8', '#8d96ab']];
  for (const w of BARS) {
    const A = AREAS[w.b], side = w.a ? 1 : -Math.sign(w.at), ry = w.axis == 'x' ? (side > 0 ? 0 : Math.PI) : side * Math.PI / 2, mid = (w.from + w.to) / 2, wall = new Batch(), shut = new Batch(), on = new Batch();
    const turn = w.axis == 'x' ? Math.cos(ry) : -Math.sin(ry), at = u => (u - mid) * turn, set = o => { o.position.set(w.axis == 'x' ? mid : w.at + .5, 0, w.axis == 'x' ? w.at + .5 : mid); o.rotation.y = ry; return o; };
    let u = w.from, n = 0;
    for (const s of [...w.doors, w.to]) {
      for (; u < s; n++) {
        const l = Math.min(w.b == 2 ? 2.5 : 4, s - u), x = at(u + l / 2), c = skins[w.b];
        wall.box(c[n % c.length], l - .06, 3, .8, x, 1.5, 0, .05, w.b == 2 ? [0, 0, (hash(51, n) - .5) * .05] : 0);
        if (w.b == 1) wall.box(CREAM, l, .16, .96, x, 3.02, 0, .03);
        else if (w.b == 3) for (let i = 0; i < 3; i++) wall.add(new ConeGeometry(.1, .7, 4), IRON, wall.at(x + (i - 1) * l / 3, 3.3, 0));
        else if (w.b == 4) wall.box(n % 2 ? LINE : '#2c2440', l - .06, .4, .86, x, 2.3, 0, 0);
        u += l;
      }
      if (s == w.to) break;
      const x = at(s + 2.5);
      for (const q of [-1, 1]) wall.box(IRON, .5, 5, 1, x + q * 2.74, 2.5, 0, .06);
      wall.box('#2a2040', 6, 1.3, .5, x, 5, 0, .07);
      u = s + 5;
      // closed: sheets, crossed beams, and the wave that opens it in lights
      for (let i = 0; i < 4; i++) shut.box(i % 2 ? RUST[1] : '#8d7f88', 1.2, 3.9 + i % 2 * .3, .2, x - 1.86 + i * 1.24, 2, 0, .05, [0, 0, (i - 1.5) * .02]);
      for (const q of [-1, 1]) for (const f of [-.3, .3]) shut.beam(PLANK[q + 1], .15, [x - q * 2.4, .5, f], [x + q * 2.4, 3.9, f], .04, 5);
      word(on, on, 'WAVE ' + Math.max(A.wave, AREAS[w.a].wave), x, 1.9, .2, LIME);
      if (!w.a) {
        const z = w.axis == 'x' ? w.at + .5 + side * .3 : s + 2.5, X = w.axis == 'x' ? s + 2.5 : w.at + .5 + side * .3;
        m.labels.push({ t: A.name.toUpperCase(), c: [0, PINK, MUSTARD, CREAM, LIME][w.b], x: X, y: 5, z, w: 5, ry });
      }
    }
    // a green haze over a closed wall, where nobody gets over it
    const q = (w.to - w.from) / 2, air = new BufferGeometry(), low = [.1, .2, .07], none = [0, 0, 0];
    air.setAttribute('position', new Float32BufferAttribute([-q, 3, 0, q, 3, 0, q, 11, 0, -q, 11, 0], 3)); air.setAttribute('color', new Float32BufferAttribute([...low, ...low, ...none, ...none], 3)); air.setIndex([0, 1, 2, 0, 2, 3]);
    w.shut = set(new Group()); w.shut.visible = false;
    for (const o of [shut.mesh(mats.decor), on.mesh(glow), new Mesh(air, veil)]) w.shut.add(o);
    m.root.add(w.shut, set(wall.mesh(mats.decor, true)));
  }
}
// mostly on, now and then it stutters
const lit = (t, seed) => Math.sin(t * 1.3 + seed) + Math.sin(t * .47 + seed * 3) < 1.15 || Math.sin(t * 37 + seed) * Math.sin(t * 23) > .1;

export function match() {
  const m = newMap('stop', 60, 60, WAIT), r = rng(13), g = new Batch(), b = new Batch(), glow = new MeshBasicMaterial({ vertexColors: true }), shine = new MeshBasicMaterial({ color: '#ffb861', transparent: true, opacity: .13, blending: AdditiveBlending, depthWrite: false });
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, own: [glow, shine] });
  const house = diner(), roof = canopy(), shop = garage(), boarded = boards(house, -7, -12, 14, 9);
  m.plans = [house, roof, shop, bus(), lowWalls(), arcade(), bridges(), drivein(), parking(), tower(), mart(), wash(), market(), outskirts(), motel(), office(), junk(), chapel(), plant()];
  setup(m);
  const post = (x, z, rad, h, y) => m.posts.push({ x, z, r: rad, h, y });
  const flicker = [], loose = [];
  const odd = (mesh, seed) => { flicker.push({ mesh, seed }); return mesh; };
  // what hangs on blocks goes when they go
  const hang = (obj, hold) => { loose.push({ obj, on: true, want: true, still: 1, hold }); m.root.add(obj); return obj; };
  const group = (x, y, z, ...kids) => { const o = new Group(); o.position.set(x, y, z); for (const k of kids) o.add(k); return o; };

  // ---------- ground
  earth(g, r); roads(g, r);
  flat(g, '#9a8f9c', 22, 15, 0, 4.5, .02); flat(g, '#a99da6', 12, 10, -.5, 6, .025); flat(g, '#8c8296', 10, 8, 17, -10, .022);
  for (let i = -5; i < 6; i += 2) flat(g, '#8a8090', .08, 15, i * 2, 4.5, .027);
  // oil: dark pools with a rainbow edge
  for (const [x, z, q] of [[-3.4, 7.6, 1.1], [3.2, 3.6, .8], [1, 9.2, .5], [15.5, -8.5, 1.5], [12.8, -11.4, .7], [9.2, 5, .8], [-14, -1, 1]]) {
    disc(g, '#7a5f9e', q * 1.08, x, z, .054, 12); disc(g, '#3f6a70', q * .96, x + q * .06, z, .058, 12); disc(g, '#241c36', q * .82, x, z, .062, 12);
    for (let i = 0; i < 3; i++) disc(g, '#241c36', q * .18, x + Math.cos(i * 2.3 + x) * q * 1.3, z + Math.sin(i * 2.3 + x) * q * 1.3, .063, 7);
  }
  // green things push up through the tar
  for (let i = 0; i < 150; i++) { const x = r() * 47 - 23.5, z = r() * 47 - 23.5; if (Math.abs(x) > 10 || z < -14 || z > 12) weed(b, x, z, r, .7 + r() * .7); }
  for (const [x, z] of [[-17.9, -6], [-12.2, 7.5], [-13, 17.6], [2.5, 13], [-6, 18], [18, 12.8], [-16, -15]]) weed(b, x, z, r, 1.1);
  for (const [x, z, s, c] of [[-16.8, -11, 1.3, '#c86ad0'], [-12.4, 2.4, 1, RED], [-7, 13.2, .9, LIME], [6.5, 18, 1.2, '#c86ad0'], [-19.6, 17.8, 1.4, RED], [22, -6, 1.5, LIME], [-22, -22, 1.6, '#c86ad0'], [2, -22.4, 1.1, RED], [-11, -22, 1.4, LIME], [22.3, 22, 1.3, RED], [9.6, -12.4, .9, LIME]]) shroom(b, x, z, s, c);

  // ---------- pumps with their hoses, on two islands
  for (const [x, c] of [[-3, RED], [2, MUSTARD]]) {
    b.box('#c9bfc4', 2.2, .16, 3.4, x, .08, 5.5, .04);
    b.box(c, .9, 1.9, .65, x, 1.1, 5.5, .06); b.box(CREAM, 1, .5, .75, x, 2.3, 5.5, .05); b.ball(CREAM, .36, x, 2.95, 5.5, .05, 1, 10); b.cyl(c, .1, .1, .3, x, 2.6, 5.5, .03, 7);
    for (const s of [-1, 1]) {
      b.box('#2f3e5c', .56, .4, .05, x, 1.65, 5.5 + s * .34, 0); for (let i = 0; i < 3; i++) b.box(LIME, .1, .16, .06, x - .17 + i * .17, 1.65, 5.5 + s * .345, 0);
      // the hose: out of the side, a loop down to the ground, up into the nozzle
      const a = [x + s * .48, 1.9, 5.5], mid = [x + s * 1.1, .22, 5.9], e = [x + s * .55, 1.25, 5.35];
      b.rope(INK, .06, a, mid, .35, 6).rope(INK, .06, mid, e, -.1, 6); b.box(STEEL, .14, .34, .22, e[0], e[1] + .1, e[2], .03); b.beam(STEEL, .04, [e[0], e[1] + .25, e[2]], [e[0] - s * .1, e[1] + .42, e[2] - .18], .02, 5);
    }
    post(x, 5.5, .55, 2.5);
  }

  // ---------- neon. The letters are tubes, their boards hang a little crooked
  const neon = (w, h, draw, seed) => {
    const back = new Batch(), on = new Batch(), off = new Batch();
    back.box('#2a2040', w * 2, h * 2, .22, 0, 0, 0, .07);
    draw(on, off, back);
    const o = [back.mesh(mats.decor, true), on.mesh(glow)];
    if (off.p.length) o.push(odd(off.mesh(glow), seed));
    return o;
  };
  // DINER on its roof edge, with a banana
  const dinerSign = group(-1.3, 11.9, -2.9, ...neon(4.9, 1.25, (on, off, back) => {
    for (const x of [-3, 3]) back.beam(IRON, .12, [x, -1.9, -.1], [x, -1, -.1], .03, 6);
    word(on, off, 'DINER', -1.45, 0, .25, PINK, 2); frame(on, SKYBLUE, 4.7, 1.05);
    const moon = (k, drop) => Array.from({ length: 9 }, (_, i) => { const a = -2.75 + i * .3; return [3.25 + Math.cos(a) * k, .62 + Math.sin(a) * k - drop]; });
    const out = moon(1.25, 0), inn = moon(1.1, -.5);
    tube(on, BANANA, [...out, ...inn.reverse(), out[0]], .09, .18); tube(on, LIME, [out[8], [out[8][0] + .12, out[8][1] + .28]], .09, .18);
  }, 1));
  dinerSign.rotation.z = -.05; hang(dinerSign, [[-4, 9, -4], [3, 9, -4]]);
  // GAS over the pumps, hanging by one end
  const gas = group(-.8, 6.9, 11.12, ...neon(2.3, .85, (on, off) => { word(on, off, 'GAS', 0, 0, .24, LIME, 1); frame(on, BANANA, 2.1, .68); }, 4));
  gas.rotation.z = .11; hang(gas, [[-3, 5, 10], [1, 5, 10]]);
  const trim = new Batch(), half = new Batch();
  for (const [a, c] of [[[-7.04, .96], [7.04, .96]], [[-7.04, 11.04], [7.04, 11.04]]]) trim.beam(PINK, .07, [a[0], 5.5, a[1]], [c[0], 5.5, c[1]], 0, 5);
  half.beam(SKYBLUE, .07, [-7.04, 5.5, .96], [-7.04, 5.5, 11.04], 0, 5);
  hang(trim.mesh(glow), [[-6, 5, 10], [0, 5, 1], [5, 5, 10]]); hang(odd(half.mesh(glow), 9), [[-7, 5, 3], [-7, 5, 8]]);
  // the striped awning over the front doors, torn
  const awn = new Batch();
  for (let i = 0; i < 12; i++) if (i != 8) awn.box(i % 2 ? CREAM : RED, 1, .1, 1.5, -6.5 + i, 4.25 - (i == 7 ? .18 : 0), -2.35, .03, [.3, 0, i == 7 ? -.3 : 0]);
  hang(awn.mesh(mats.decor, true), [[-6, 4, -4], [-1, 4, -4], [4, 4, -4]]);
  // planks nailed across the boarded windows, every side on its own
  boarded.forEach((cells, n) => {
    if (!cells.length) return;
    const w = new Batch(), face = [[0, .53, 0], [0, -.53, 0], [.53, 0, Math.PI / 2], [-.53, 0, Math.PI / 2]][n];
    for (const q of cells) for (let k = 0; k < 2; k++) {
      const h = hash(23 + k, q.x * 31 + q.y * 7 + q.z);
      w.box(PLANK[(q.y + k) % 3], 1.15, .22, .08, q.x + .5 + face[0], q.y + .25 + k * .45, q.z + .5 + face[1], 0, [0, face[2], (h - .5) * .55]);
    }
    hang(w.mesh(mats.decor, true), cells.map(q => [q.x, q.y, q.z]));
  });
  // on the diner roof: a fan, a vent and an aerial
  const top = new Batch();
  top.box(STEEL, 1.6, .9, 1.6, -4, 10.45, -6, .06); top.cyl(INK, .55, .55, .08, -4, 10.92, -6, 0, 12); top.cyl(RUST[0], .3, .3, 1.3, 4, 10.65, -9, .05, 9); top.cyl(IRON, .52, .34, .3, 4, 11.4, -9, .04, 9);
  top.beam(IRON, .05, [1, 10, -10.6], [1.3, 13.4, -10.6], .02, 5); for (let i = 0; i < 3; i++) top.beam(IRON, .03, [.6, 12.3 + i * .4, -10.6], [1.9, 12.3 + i * .4, -10.6], 0, 4);
  hang(top.mesh(mats.decor, true), [[-4, 9, -6], [4, 9, -9], [1, 9, -11]]);
  // painted words on the walls
  m.labels.push({ t: 'EATS', c: CREAM, x: -7.04, y: 4.5, z: -7.5, w: 4, ry: -Math.PI / 2 }, { t: 'OPEN LATE', c: LIME, x: -2, y: 4.5, z: -12.04, w: 7, ry: Math.PI },
    { t: 'GARAGE', c: BANANA, x: 11.96, y: 4.5, z: -9.5, w: 6, ry: -Math.PI / 2 }, { t: 'TYRES', c: CREAM, x: 16, y: 4.5, z: -4.96, w: 4 }, { t: 'NO EXIT', c: '#ff6a5a', x: 15, y: 3.5, z: 12.96, w: 4, ry: Math.PI });

  // ---------- the wheels of the bus, the inside of it
  for (const x of [11.6, 17.4]) for (const y of [.9, 2.9]) { b.cyl('#2c2344', .85, .85, .45, x, y, 18.2, .06, 14, [Math.PI / 2, 0, 0]); b.cyl(CREAM, .36, .36, .52, x, y, 18.2, .03, 9, [Math.PI / 2, 0, 0]); if (y < 2) post(x, 18.25, .6, 1.75); }
  b.beam(RUST[0], .14, [12.5, 2.2, 18.15], [19.4, 2.5, 18.2], .04, 7); b.beam(IRON, .18, [11.6, .9, 18.1], [11.6, 2.9, 18.1], .04, 6); b.beam(IRON, .18, [17.4, .9, 18.1], [17.4, 2.9, 18.1], .04, 6);
  for (const x of [10.05, 19.95]) { for (const z of [13.5, 17.5]) b.cyl('#fff0b0', .24, .24, .12, x, .6, z, .04, 9, [0, 0, Math.PI / 2]); b.box(STEEL, .18, .24, 4.9, x, 3.86, 15.5, .04); }

  // ---------- the garage: a lift, shelves, a tool wall
  for (const z of [-12.4, -8.6]) { b.box(MUSTARD, .24, 2.7, .24, 18.4, 1.35, z, .04); post(18.4, z, .2, 2.7); }
  b.box(IRON, .16, .16, 3.8, 18.4, 2.75, -10.5, .03);
  for (let i = 0; i < 4; i++) { b.box(STEEL, .1, .7 + i % 2 * .3, .14, 20.94, 2.3, -11.6 + i * .6, .02); b.box(RED, .14, .22, .34, 20.92, 2.75 + i % 2 * .16, -11.6 + i * .6, .02); }

  // ---------- stacks of old tyres
  const tyre = new TorusGeometry(.5, .24, 7, 14).rotateX(Math.PI / 2);
  for (const [x, z, n] of [[10.4, -4.4, 4], [11.2, -3.2, 2], [-8.8, 8.6, 3], [20.6, -15.4, 5], [-19.6, 11, 3], [10.5, 10.4, 2], [-9.2, -15.5, 4], [20.4, 10.8, 3]]) {
    for (let i = 0; i < n; i++) b.add(tyre.clone(), i % 2 ? '#352b4a' : '#40355a', b.at(x + (hash(41, i + n * 9) - .5) * .18, .24 + i * .46, z + (hash(42, i + n * 9) - .5) * .18), .045);
    post(x, z, .72, n * .46);
  }
  b.add(tyre, '#352b4a', b.at(9.2, .5, -6.2, 1.2, .6), .045);

  // ---------- the water tank on its legs
  const TX = 13, TZ = -19;
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.beam(WOOD, .2, [TX + u * 1.9, 0, TZ + v * 1.9], [TX + u * 1.4, 5.7, TZ + v * 1.4], .05, 7); post(TX + u * 1.8, TZ + v * 1.8, .24, 2.8); post(TX + u * 1.55, TZ + v * 1.55, .24, 5.6, 2.8);
    b.beam(IRON, .06, [TX + u * 1.85, .6, TZ + v * 1.85], [TX - v * 1.55, 4.2, TZ + u * 1.55], .02, 5);
  }
  b.cyl('#b7795a', 2.4, 2.4, 2.8, TX, 7, TZ, .09, 18); for (const y of [5.9, 7, 8.1]) b.cyl(IRON, 2.46, 2.46, .14, TX, y, TZ, 0, 18); b.cyl(RUST[1], 2.3, 2.45, .16, TX, 8.44, TZ, .05, 18);
  post(TX, TZ, 2.4, 8.5, 5.6);
  b.beam(RUST[0], .14, [TX - 2.2, 6, TZ + 1], [TX - 2.9, 3.4, TZ + 1.3], .04, 7);

  // ---------- the sign tower, leaning
  const TW = [-8, 21.6], lean = 1.5, H = 15;
  for (const s of [-1, 1]) { b.beam(IRON, .2, [TW[0] + s * 1.1, 0, TW[1]], [TW[0] + s * .8 + lean, H, TW[1]], .05, 8); post(TW[0] + s * 1.06, TW[1], .24, 5); }
  for (let i = 0; i < 5; i++) { const y = 1 + i * 2, x = TW[0] + lean * y / H, w = 1.1 - .3 * y / H, e = i % 2 ? 1 : -1; b.beam(IRON, .07, [x - e * w, y, TW[1]], [x + e * w, y + 2, TW[1]], .02, 5); }
  const big = group(TW[0] + lean * .86, 12.9, TW[1] - .34, ...neon(3.1, 2.3, (on, off) => { word(on, off, 'LAST', 0, 1.05, .27, BANANA, 3); word(on, off, 'STOP', 0, -.95, .34, PINK, 0); frame(on, SKYBLUE, 2.9, 2.1); }, 2));
  big.rotation.set(0, Math.PI, .1);
  // and a board on a chain that swings
  const eat = group(TW[0] + 2.6, 9.4, TW[1] - .2), under = group(0, -1.3, 0, ...neon(1.5, .65, (on, off, back) => {
    word(on, off, 'EAT', 0, 0, .2, LIME);
    for (const x of [-1, 1]) back.beam(STEEL, .035, [x, .6, 0], [x * .9, 1.3 + x * .12, 0], 0, 4);
  }, 6));
  // turned to the middle, its chains with it
  under.rotation.set(0, Math.PI, -.08); eat.add(under);
  b.beam(IRON, .1, [TW[0] + .9, 9.4, TW[1]], [TW[0] + 3.8, 9.4, TW[1] - .2], .03, 6);
  m.root.add(big, eat);

  // ---------- street lamps with their pools of light
  const pools = new Batch(), bulbs = new Batch();
  [[-10.6, 11, -2.4, 0], [-19.6, 20, -.6, 0], [10.6, 11.4, 2.2, 1], [10.4, -15.4, -2.7, 0], [-10.4, -13.4, 2.9, 1],
    [-24.6, -15, .5, 0], [-23.6, 3.4, 1, 0], [-19.6, 23.4, 2.6, 1], [14.6, 26.4, 3.1, 0], [21, 21, .8, 0], [27, -18, 1.2, 0], [26.6, 3.4, -.9, 0], [1.6, -22.6, -1.8, 0], [-22, -32, 2.6, 0], [-40, -36, .9, 0], [40, -40, 2.4, 0], [40.6, 33, 3.6, 1], [-22, 40, 1, 0],
    [-49, -44, 2.6, 0], [-50.6, 11, .4, 0], [-50, 36, 2.2, 1], [-28.6, -48, -.8, 1], [10, -49, -2.2, 0], [40, -52.4, 2.2, 0], [-38, 53.6, -.6, 1], [3, 49, 2, 0], [36, 55, -2.3, 0], [47, -12, .8, 0], [48, 19.6, 1, 0], [56, 45, -2.4, 1]].forEach(([x, z, a, bad], i) => {
    const ex = x + Math.cos(a) * 1.5, ez = z + Math.sin(a) * 1.5;
    b.cyl(IRON, .11, .17, 5.6, x, 2.8, z, .04, 8); b.beam(IRON, .09, [x, 5.5, z], [x + Math.cos(a) * .5, 6.1, z + Math.sin(a) * .5], .03, 6); b.beam(IRON, .09, [x + Math.cos(a) * .5, 6.1, z + Math.sin(a) * .5], [ex, 6, ez], .03, 6);
    b.cyl('#3d3458', .16, .48, .34, ex, 5.85, ez, .05, 9);
    post(x, z, .18, 5.6);
    const bulb = bad ? new Batch() : bulbs, pool = bad ? new Batch() : pools;
    bulb.ball(LAMP, .24, ex, 5.66, ez, 0, .7, 9);
    disc(pool, '#fff', 2.7, ex, ez, .09 + i * .002, 20); disc(pool, '#fff', 1.5, ex, ez, .101 + i * .002, 16);
    if (bad) { const o = bulb.mesh(glow); o.add(pool.mesh(shine)); m.root.add(odd(o, i * 5)); }
  });
  m.root.add(bulbs.mesh(glow), pools.mesh(shine));

  // ---------- telegraph poles with wires, off into the distance
  const wires = new Batch(), crow = (x, y, z) => { b.ball(INK, .2, x, y + .18, z, 0, .85, 7); b.ball(INK, .12, x, y + .4, z + .14, 0, 1, 6); b.box(MUSTARD, .06, .05, .18, x, y + .4, z + .28, 0); };
  let was = null;
  for (let i = 0, z = -76; z <= 68; z += 12, i++) {
    const x = -10.4, tilt = i % 3 == 1 ? .35 : -.08, top = [x + tilt, 8, z];
    b.beam(WOOD, .17, [x, -.2, z], top, .05, 7); b.box(WOOD, 2, .16, .16, top[0], 7.6, z, .04);
    for (const s of [-.85, .85]) { b.cyl('#9fe8d0', .08, .1, .2, top[0] + s, 7.8, z, .02, 6); if (was) wires.rope(INK, .025, [was[0] + s, 7.9, was[2]], [top[0] + s, 7.9, z], .9, 5); }
    if (Math.abs(z) < 59) post(x, z, .2, 7.6);
    if (Math.abs(z) < 24) crow(top[0] + .35, 7.68, z);
    was = top;
  }
  m.root.add(wires.mesh(mats.decor));
  crow(-3, 11, -4); crow(16.5, 6, -6);

  const stone = (b, x, z, yaw, tall, tip) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    b.box('#a4a2b4', 1, tall, .3, x, tall / 2, z, .06, [0, yaw, tip]); b.cyl('#a4a2b4', .5, .5, .3, x - c * Math.sin(tip) * tall / 2, tall * .98, z + s * Math.sin(tip) * tall / 2, .06, 12, [Math.PI / 2, 0, -yaw]);
    post(x, z, .45, tall);
  };
  ring(m, { g, post, hang, group, neon, odd, glow, stone });
  outer(m, { g, post, hang, glow, stone });

  // ---------- the gates: graves, holes, gaps in the wall and the bus
  for (const { p, yaw, k } of m.gates) {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v];
    if (k == 'grave') {
      // churned earth to climb out of, crooked stones behind it
      disc(g, '#4a3848', 1.6, p.x, p.z, .058, 11); disc(g, '#2c2036', .9, p.x, p.z, .064, 9);
      for (let i = 0; i < 7; i++) { const [x, z] = at(Math.cos(i * .9) * 1.4, Math.sin(i * .9) * 1.4); b.ball('#6d5460', .22 + i % 3 * .08, x, .04, z, .03, .7, 6); }
      for (const [u, v, tall, tip] of [[-1.7, .8, 1.5, .16], [1.6, 1, 1.1, -.24]]) stone(b, ...at(u, v), yaw, tall, tip);
    } else if (k == 'hole') {
      disc(g, '#5a4450', 2, p.x, p.z, .058, 10); disc(g, '#150e22', 1.45, p.x, p.z, .07, 10);
      for (let i = 0; i < 9; i++) { const a = i * .698, x = p.x + Math.cos(a) * 1.75, z = p.z + Math.sin(a) * 1.75; b.box(i % 2 ? ROAD : '#77616a', .7, .16, .45, x, .1, z, .035, [.3 * Math.sin(a), -a, .35]); }
    } else if (k == 'gap') {
      // what is left of the fence that stood here
      for (const u of [-2.2, 2.2]) { const [x, z] = at(u, .8); b.beam(WOOD, .13, [x, 0, z], [x + u * .08, 1.8, z], .04, 6); post(x, z, .18, 1.6); const [x2, z2] = at(u * .45, .4); b.box(PLANK[1], 1.8, .1, .24, x2, .09, z2, .03, yaw + u); }
    } else for (let i = 0; i < 4; i++) { const [x, z] = at((i - 1.5) * .8, .9 - i % 2 * .5); b.box(i % 2 ? MUSTARD : STEEL, .5, .08, .3, x, .06, z, .02, i * 1.3); }
  }
  for (const [x, z, h] of [[-22, -20, 8], [-22, 2, 6.5], [22.4, 7.6, 7], [22, -9, 5.5], [17, 22, 6]]) { snag(b, x, z, h, r, .07); post(x, z, h * .06, h * .6); }

  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  beyond(m, r);
  const move = air(m, r);
  m.after = () => { for (const s of loose) { s.hold = s.hold.map(h => blockAt(m, ...h)).filter(i => i >= 0); m.signs.push(s); } };
  m.tick = t => {
    // only Zombies has closed gates
    if (G.mode != 'zombie') openAll();
    dusk(); move(t);
    for (const q of flicker) q.mesh.visible = lit(t, q.seed);
    eat.rotation.z = Math.sin(t * 1.4) * .07;
  };

  m.hold = spot(0, 0, -.5, Math.PI);
  Object.assign(m.spots, { buggy: spot(-15, 0, 3, 0), banana: V(-.5, 0, 5.5) });
  return m;
}

// the 1v1 arena with the dusk of this place
export function duel() {
  return arena({
    kind: 'duel', sky: SKY, hemi: HEMI, sea: null, tick: dusk,
    skin: { wall: [MINT, '#d9783f'], shield: [RED, '#4f8a9a'], pane: ['#c9616f', '#6f63a8'], tower: [MUSTARD, '#5f9a80'], low: ['#b57d52', '#8d93a8'], glass: [GLASS, '#9dffcf'] },
    mid: [IRON, MUSTARD, '#e0a23c'], tiles: ['#9a8f9c', '#8a7a8e', '#7f7490', INK, PAINT],
    ground: (m, g) => earth(g, rng(3), 120),
    out(m, b, twice) { const r = rng(9); twice(s => { for (const [x, z, h] of [[20, 12, 11], [-22, 2, 13], [21, -9, 9], [-9, 26, 12], [7, 29, 9], [26, 25, 10]]) snag(b, x * s, z * s, h, r); }); },
  });
}
