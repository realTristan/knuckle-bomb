// Hospital: three floors, the front torn open where the rescue helicopter flew into it. Bone white, theatre teal and red
import { TorusGeometry } from 'three';
import { Plan, Batch, rise, tidy, mats, INK, CREAM } from '../../world/build.js';
import { STEEL, IRON, frame, word, tube, flat, disc, weed } from './kit.js';

const WHITE = '#fff1ee', TEAL = '#46a6a6', DEEP = '#2f6f73', BLOOD = '#d8404f', DARK = '#33405c', PANE = '#5f79ab', BONE = '#f1e7cf', SHEET = '#dcefe9';
const TAR = '#565b74', TILE = '#b9d6cc', NEON = '#ff4256', TUBE = '#dffff4';
// the walls of the house: x0..x1, z0..z1 are their outer cells. A floor every 5, the roof is walked on at 15
const X0 = 66, X1 = 85, Z0 = 66, Z1 = 81;

const cut = (s, x, y, z, w, h, d) => { for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) s.del(x + i, y + j, z + k); };
const floorIn = (i, j, k) => (i + k & 1 ? '#a9c9c2' : '#c3dcd4');

function house() {
  const s = new Plan('hospital');
  for (let y = 0; y <= 15; y++) for (let z = Z0; z <= Z1; z++) for (let x = X0; x <= X1; x++) {
    const ex = x == X0 || x == X1, ez = z == Z0 || z == Z1;
    if (!ex && !ez) continue;
    const c = ex ? z - Z0 : x - X0, end = ex && ez;
    const glass = !end && y < 15 && (y % 5 == 1 || y % 5 == 2) && (c % 4 == 1 || c % 4 == 2);
    s.set(x, y, z, y == 15 ? WHITE : glass ? PANE : y % 5 == 4 ? TEAL : WHITE, { glass: glass ? 1 : 0 });
  }
  for (const y of [4, 9, 14]) s.fill(X0 + 1, y, Z0 + 1, X1 - X0 - 1, 1, Z1 - Z0 - 1, y == 14 ? (i, j, k) => (i + k & 1 ? '#8f98ac' : '#98a1b4') : floorIn);
  // the red cross on the west side, in the wall itself
  for (const [z, y, d, h] of [[71, 10, 6, 2], [73, 8, 2, 6]]) s.fill(X0, y, z, 1, h, d, BLOOD);

  // ---------- ground floor: lobby in front, stairs and the theatre behind
  s.fill(X0 + 1, 0, 74, X1 - X0 - 1, 4, 1, (i, j) => (j == 1 ? TEAL : WHITE));
  s.fill(76, 0, 75, 1, 4, 6, (i, j) => (j == 1 ? TEAL : WHITE));
  cut(s, 70, 0, 74, 5, 4, 1); cut(s, 80, 0, 74, 4, 4, 1); cut(s, 76, 0, 75, 1, 4, 3);
  cut(s, 72, 0, Z0, 8, 4, 1);            // the front doors
  cut(s, X0, 0, 69, 1, 4, 5);            // ambulances unload here
  cut(s, X1, 0, 69, 1, 4, 4);
  cut(s, 73, 0, Z1, 3, 4, 1);
  // doors to the fire escape
  cut(s, 74, 5, Z1, 3, 3, 1); cut(s, 82, 10, Z1, 3, 3, 1);
  // the stairs and their holes
  for (const [x, y, dir] of [[69, 0, 'e'], [78, 5, 'w'], [69, 10, 'e']]) {
    cut(s, x, y + 4, 78, 5, 1, 3);
    rise(s, x, y, 78, 5, 3, dir, 1, i => (i % 2 ? '#7e8aa6' : '#95a1bb'));
  }
  // the parapet is open where one comes up
  cut(s, 82, 15, Z1, 3, 1, 1); cut(s, X1, 15, 72, 1, 1, 3);

  // ---------- torn open: lowest and highest block gone in each column of the front
  const torn = { 70: [11, 13], 71: [7, 15], 72: [5, 15], 73: [5, 15], 74: [5, 15], 75: [6, 15], 76: [5, 15], 77: [5, 15], 78: [5, 15], 79: [7, 15], 80: [11, 15], 81: [14, 15] };
  for (const x in torn) { const [lo, hi] = torn[x]; cut(s, +x, lo, Z0, 1, hi - lo + 1, 1); }
  cut(s, 73, 9, 67, 5, 1, 1); cut(s, 74, 9, 68, 2, 1, 1);
  cut(s, 71, 14, 67, 5, 1, 4); cut(s, 72, 14, 71, 3, 1, 1); cut(s, 76, 14, 67, 3, 1, 2);

  // ---------- the fire escape at the back: up to both wards
  const iron = i => (i % 2 ? STEEL : '#a4a9bd');
  rise(s, 68, 0, 82, 5, 2, 'e', 1, iron); s.fill(73, 4, 82, 4, 1, 2, iron);
  rise(s, 77, 5, 82, 5, 2, 'e', 1, iron); s.fill(82, 9, 82, 3, 1, 2, iron);
  for (const x of [76, 84]) s.fill(x, 0, 83, 1, x < 80 ? 4 : 9, 1, STEEL);

  // ---------- the porch the ambulances drive under
  s.fill(71, 4, 63, 11, 1, 3, (i, j, k) => (k == 0 || i == 0 || i == 10 ? BLOOD : WHITE));
  for (const x of [71, 81]) s.fill(x, 0, 63, 1, 4, 1, (i, j) => (j == 3 ? BLOOD : STEEL));
  tidy(s);
  return s;
}

// two ambulances and the truck that takes away those who did not make it
function cars() {
  const s = new Plan('hospital cars'), body = (i, j) => (j == 1 ? BLOOD : WHITE);
  // along x, the cab to the west
  s.fill(56, 0, 68, 4, 3, 3, body); s.fill(54, 0, 68, 2, 2, 3, WHITE); s.fill(54, 1, 68, 1, 1, 3, DARK, { glass: 1 });
  // along z, the cab to the north
  s.fill(68, 0, 53, 3, 3, 4, body); s.fill(68, 0, 51, 3, 2, 2, WHITE); s.fill(68, 1, 51, 3, 1, 1, DARK, { glass: 1 });
  // the truck: its back is open
  s.fill(51, 0, 82, 2, 3, 4, (i, j) => (j == 2 ? WHITE : DEEP));
  s.fill(51, 1, 82, 1, 1, 4, DARK, { glass: 1 });
  s.fill(53, 0, 82, 5, 1, 4, IRON);
  for (const z of [82, 85]) s.fill(53, 1, z, 5, 1, 1, DEEP);
  return s;
}

// ---------- small things, all drawn around their own feet
function wheels(b, x, y, z, r, across) {
  b.add(new TorusGeometry(r, r * .16, 5, 12), INK, b.at(x, y + r, z, 0, across ? Math.PI / 2 : 0), .02);
  b.beam(STEEL, .025, [x, y + .08, z], [x, y + r * 2 - .08, z], 0, 4);
}
function wheelchair(b, x, y, z) {
  for (const q of [-.42, .42]) wheels(b, x, y, z + q, .42, false);
  b.box(DARK, .7, .12, .7, x, y + .62, z, .03); b.box(DARK, .12, .75, .7, x - .38, y + 1.04, z, .03);
  for (const q of [-.3, .3]) { b.beam(STEEL, .03, [x + .35, y + .62, z + q], [x + .55, y + .12, z + q], 0, 4); b.beam(STEEL, .03, [x - .4, y + 1.35, z + q], [x - .7, y + 1.4, z + q], 0, 4); }
}
function drip(b, x, y, z, c) {
  b.cyl(IRON, .3, .34, .1, x, y + .05, z, 0, 8); b.beam(STEEL, .035, [x, y, z], [x, y + 2.3, z], .02, 5);
  b.beam(STEEL, .025, [x - .28, y + 2.25, z], [x + .28, y + 2.25, z], 0, 4);
  b.box(c, .24, .36, .1, x + .24, y + 1.95, z, .025); b.beam(c, .012, [x + .24, y + 1.8, z], [x + .5, y + .9, z + .15], 0, 3);
}
// d: which way the feet point along x. who: somebody is still in it
function bed(b, x, y, z, d, who) {
  b.box(STEEL, 2.5, .14, 1.2, x, y + .55, z, .035);
  for (const u of [-1.15, 1.15]) for (const v of [-.5, .5]) b.box(IRON, .1, .5, .1, x + u, y + .25, z + v, 0);
  b.box(STEEL, .1, .85, 1.2, x - d * 1.28, y + .9, z, .03);
  b.box(SHEET, 2.4, .2, 1.12, x, y + .72, z, .03); b.box(CREAM, .45, .16, .8, x - d * .9, y + .9, z, .025);
  b.box(who ? TEAL : DEEP, 1.4, who ? .22 : .1, 1.18, x + d * .45, y + .87, z, .03);
  if (!who) return;
  b.ball('#a8c98a', .26, x - d * .8, y + 1.1, z, .03, 1, 9);
  b.ball(TEAL, .45, x + d * .15, y + .9, z, 0, .55, 9);
  for (const v of [-.2, .2]) b.ball('#a8c98a', .15, x + d * 1.25, y + 1, z + v, .025, 1.2, 7);
}
// a privacy curtain on its rail, along x
function curtain(b, x, y, z, w, torn) {
  b.beam(STEEL, .035, [x, y + 2.7, z], [x + w, y + 2.7, z], 0, 5);
  const n = Math.round(w / .36);
  for (let i = 0; i < n; i++) if (!torn || i < n - 2) b.box(i % 2 ? TEAL : '#63bdae', w / n + .03, 2.25 - (torn && i == n - 3 ? .7 : 0), .08, x + (i + .5) * w / n, y + 1.54 + (torn && i == n - 3 ? .35 : 0), z + (i % 2 ? .08 : -.08), 0);
  for (const u of [0, w]) b.beam(STEEL, .04, [x + u, y, z], [x + u, y + 2.72, z], .02, 5);
}
function skeleton(b, x, z) {
  b.ball(BONE, .27, x, 1.72, z, .035, 1.05, 10);
  for (const u of [-.09, .09]) b.ball(INK, .065, x + u, 1.75, z - .23, 0, 1, 6);
  b.box(INK, .16, .03, .04, x, 1.58, z - .24, 0);
  b.beam(BONE, .05, [x, .78, z], [x, 1.45, z], .02, 5);
  for (let i = 0; i < 3; i++) b.box(BONE, .5 - i * .06, .07, .22, x, 1.32 - i * .15, z, .02);
  for (const u of [-1, 1]) {
    b.beam(BONE, .045, [x + u * .28, 1.4, z], [x + u * .34, 1, z - .12], .02, 4); b.beam(BONE, .035, [x + u * .34, 1, z - .12], [x + u * .1, .98, z - .42], .02, 4);
    b.beam(BONE, .06, [x + u * .16, .72, z], [x + u * .2, .74, z - .55], .02, 4); b.beam(BONE, .045, [x + u * .2, .74, z - .55], [x + u * .22, .06, z - .6], .02, 4);
  }
  b.box(CREAM, .24, .16, .02, x, 1.08, z - .45, .015, [-.4, 0, .1]);
}
const seat = (b, x, z) => { b.box(BLOOD, .8, .12, .7, x, .62, z, .03); b.box(BLOOD, .8, .7, .12, x, 1.05, z + .38, .03); for (const u of [-.32, .32]) b.box(IRON, .08, .56, .6, x + u, .28, z, 0); };
// somebody zipped up, lying along x with the head to the west
function bag(b, x, y, z, c = '#4a5568') {
  const lie = [0, 0, Math.PI / 2];
  b.ball(c, .3, x - .78, y + .3, z, .04, .95, 10);
  b.cyl(c, .4, .36, .75, x - .25, y + .34, z, .04, 10, lie); b.cyl(c, .36, .22, .8, x + .5, y + .3, z, .04, 10, lie);
  b.ball(c, .22, x + .92, y + .36, z, .04, 1.25, 8);
  b.box(CREAM, 1.4, .03, .05, x - .05, y + .73, z, 0, [0, 0, -.045]); b.box('#ffcb1f', .22, .16, .03, x + 1.05, y + .45, z + .22, .015, [.3, 0, .25]);
}

export default {
  at: 'se', name: 'Hospital', wave: 16, sign: NEON, skin: ['#dbe6df', '#c2d8d1'], kinds: ['nurse', 'surgeon', 'patient'],
  // a heartbeat runs along the top of the wall, every third stretch has given up
  top(b, x, l, n) {
    b.box(TEAL, l, .16, .96, x, 3.02, 0, .03);
    const a = x - l / 2, beat = n % 3 != 2 && l > 2.5 ? [[-.9, 0], [-.6, .25], [-.35, 0], [-.15, -.3], [.1, 1.15], [.35, -.35], [.55, 0], [.85, .3], [1.1, 0]] : [];
    tube(b, BLOOD, [[a, 3.5], ...beat.map(([u, v]) => [x + u, 3.5 + v]), [a + l, 3.5]], .07);
    b.beam(IRON, .05, [a + .2, 3.1, 0], [a + .2, 3.5, 0], 0, 4);
  },
  spawns: [[70, 47, 'hole'], [88.5, 52, 'gap'], [89, 74, 'gap'], [88, 88, 'hole'], [68, 88.5, 'hole'], [47.5, 90, 'gap'], [49.5, 68.5, 'bus']],
  crates: [[83.5, 69.5, 15], [73, 69.5, 10], [69.5, 55.5, 3], [47.5, 85.5], [89, 85]],
  power: [[69, 69.5], [83, 76.5], [72.5, 73, 5], [80.5, 72.5, 10], [84, 78.5, 15], [50, 53], [61, 89.5], [89, 62]],
  players: [[55, 55], [75, 56], [54, 76], [76, 88]],
  props: [
    { k: 'gas', x: 62, z: 71.8 }, { k: 'gas', x: 72.2, z: 53 }, { k: 'gas', x: 83.8, z: 79.8 }, { k: 'vend', x: 83.7, z: 67.9 },
    { k: 'barrel', x: 87.2, z: 81 }, { k: 'barrel', x: 61, z: 86 }, { k: 'cone', x: 66.5, z: 55 }, { k: 'cone', x: 72.6, z: 58.4 }, { k: 'cone', x: 62, z: 66 },
    { k: 'trash', x: 64.8, z: 75.6 }, { k: 'hydrant', x: 86.5, z: 47.5 }, { k: 'glass', x: 75, z: 69 },
  ],
  plans() { return [house(), cars()]; },
  dress({ b, g, lights, glow, root, r, post, hang, group, neon, odd, lamp }) {
    const made = (draw, mat = mats.decor) => { const k = new Batch(); draw(k); return k.mesh(mat, mat == mats.decor); };
    // words in lights on a dark board, looking to ry
    const board = (x, y, z, ry, text, u, c) => {
      const back = new Batch().box(DARK, u * (text.length * 3 - 1) + .5, u * 6, .16, 0, 0, 0, .04), letters = new Batch();
      word(letters, letters, text, 0, 0, u, c);
      const o = group(x, y, z, back.mesh(mats.decor), letters.mesh(glow));
      o.rotation.y = ry; root.add(o);
    };
    // what stands on the blocks of the house, and goes with them
    const on = (hold, draw, mat) => hang(made(draw, mat), hold);

    // ---------- the ground
    flat(g, TAR, 43, 17.6, 69.5, 54.4, .026); flat(g, TAR, 18, 30, 56.5, 78, .03);
    flat(g, TILE, 20, 3, 76, 64.6, .036);
    // where the ambulances stop, hatched red, and the way in
    for (const [x, z, w, d] of [[57.5, 65.6, 10, .22], [57.5, 73.4, 10, .22], [52.6, 69.5, .22, 7.6]]) flat(g, CREAM, w, d, x, z, .044);
    for (let i = 0; i < 7; i++) flat(g, BLOOD, .35, 2.4, 53.8 + i * 1.35, 72, .05, .7);
    for (const [w, d] of [[5.4, 1.8], [1.8, 5.4]]) flat(g, CREAM, w + .5, d + .5, 58.5, 58, w > d ? .056 : .061);
    flat(g, BLOOD, 5.4, 1.8, 58.5, 58, .066); flat(g, BLOOD, 1.8, 5.4, 58.5, 58, .071);
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) flat(g, '#ffc23d', 1.6, .35, 75.5 + q * .58, 51 + i * 3, .044 + (q > 0 ? .005 : 0), q * .7);
    // the floor inside
    flat(g, TILE, 18, 14, 76, 74, .03);
    for (let x = 0; x < 18; x += 2) for (let z = 0; z < 14; z += 2) if ((x + z) % 4 == 0) flat(g, '#e4efe6', 2, 2, 68 + x, 68 + z, .036);
    for (let i = 0; i < 26; i++) weed(b, 46 + r() * 45, i % 2 ? 90.6 + r() : 45.8 + r(), r, .9);
    for (const [x, z, q] of [[62.5, 63, 1], [78, 60.5, .6], [66.8, 71.8, .8], [81, 76.4, 1.1], [59.8, 85, .7]]) { disc(g, '#8e2f42', q, x, z, .078, 9); for (let i = 0; i < 4; i++) disc(g, '#8e2f42', q * .22, x + Math.cos(i * 1.9 + x) * q * 1.4, z + Math.sin(i * 1.9 + x) * q * 1.4, .083 + i * .004, 7); }

    // ---------- the red cross on the roof, turned so that all four gates see it
    const cross = new Batch(), lit = new Batch(), half = new Batch(), C = 6.2;
    for (const u of [-1.7, 1.7]) cross.beam(IRON, .18, [u, 0, 0], [u * .5, C - 1, 0], .05, 6);
    cross.beam(IRON, .08, [-1.4, 1, 0], [1, 3.6, 0], .02, 5); cross.beam(IRON, .08, [1.4, 1, 0], [-1, 3.6, 0], .02, 5);
    cross.box(CREAM, 7, 2.6, .34, 0, C, 0, .09); cross.box(CREAM, 2.6, 7, .3, 0, C, 0, .09);
    const arm = [[-3.2, -1], [-1, -1], [-1, -3.2], [1, -3.2], [1, -1], [3.2, -1], [3.2, 1], [1, 1], [1, 3.2], [-1, 3.2], [-1, 1], [-3.2, 1], [-3.2, -1]].map(([x, y]) => [x, y + C]);
    for (const s of [-1, 1]) {
      lit.box(NEON, 5.8, 1.4, .06, 0, C, s * .2, 0); for (const v of [-1, 1]) lit.box(NEON, 1.4, 2.2, .06, 0, C + v * 1.8, s * .2, 0);
      tube(half, '#ffd9d0', arm, .09, s * .3);
    }
    const mast = group(68.4, 15, 68.4, cross.mesh(mats.decor, true), lit.mesh(glow), odd(half.mesh(glow), 5));
    mast.rotation.y = -Math.PI * .75;
    hang(mast, [[66, 14, 66], [67, 14, 68], [68, 14, 67], [69, 14, 69]]);

    // ---------- ER over the porch
    const er = group(76.5, 6, 62.9, ...neon(2, 1.15, (a, off) => { word(a, off, 'ER', 0, 0, .44, NEON, 1); frame(a, TUBE, 1.75, .98); }, 12));
    er.rotation.y = Math.PI; hang(er, [[74, 4, 63], [79, 4, 63]]);
    on([[72, 4, 64], [80, 4, 64]], k => { for (let x = 72.5; x < 81; x += 2) k.ball('#fff2c0', .17, x, 3.9, 64.5, 0, .6, 7); }, glow);

    // ---------- the helicopter that did it. Its tail still sticks out of the top ward, the rotor still turns
    on([[75, 9, 70], [76, 9, 70], [74, 9, 71]], k => {
      // the cabin, on its side in the ward
      k.ball(WHITE, 1.5, 76, 11.35, 70.8, .08, .78, 16); k.ball(DARK, 1.05, 74.95, 11.55, 70.35, .05, .8, 12);
      k.box(BLOOD, 1.1, .36, .1, 76.35, 11.5, 69.36, .02); k.box(BLOOD, .36, 1.1, .1, 76.35, 11.5, 69.34, .02);
      // the skids it should have landed on
      for (const z of [69.8, 71.8]) { k.beam(IRON, .09, [74.4, 10.1, z], [77.4, 10.1, z], .03, 6); for (const x of [75.2, 76.6]) k.beam(IRON, .06, [x, 10.1, z], [x, 10.7, 70.8], .02, 5); }
      k.beam(BLOOD, .45, [76.4, 11.6, 70], [78.6, 13, 63.4], .06, 9); k.beam(CREAM, .47, [77.5, 12.25, 66.8], [77.9, 12.5, 65.6], .02, 9);
      k.box(WHITE, .16, 1.7, .9, 78.6, 13.6, 63.4, .05, [-.15, -.3, 0]); k.box(WHITE, 1.8, .12, .6, 78.2, 12.7, 64.6, .04, [0, -.3, .1]);
      k.cyl(IRON, .22, .22, .7, 75.8, 12.6, 70.8, .03, 8); k.box(IRON, 3.2, .08, .3, 74.6, 12.98, 70.4, .03, [0, .35, .1]);
    });
    const rotor = group(78.9, 13.2, 63.3, made(k => { for (const a of [0, Math.PI / 2]) { k.box(IRON, .1, 3.6, .3, 0, 0, 0, .04, [a, 0, 0]); for (const q of [-1.6, 1.6]) k.box(BLOOD, .12, .45, .32, 0, Math.cos(a) * q, Math.sin(a) * q, 0, [a, 0, 0]); } k.ball(CREAM, .24, .08, 0, 0, .02, 1, 7); }));
    hang(rotor, [[75, 9, 70], [76, 9, 70]]);
    // one main blade came down in the yard and stuck there
    b.beam(IRON, .22, [84.4, -.2, 58], [82.6, 6.4, 56.4], .05, 5); b.beam(CREAM, .24, [82.9, 5.4, 56.65], [82.6, 6.4, 56.4], .02, 5); post(84.2, 57.8, .45, 2.5);
    // and what it knocked out of the wall
    for (let i = 0; i < 26; i++) { const x = 70 + r() * 13, z = 58.6 + r() * 3.6, s = .15 + r() * .35; b.box(i % 3 ? WHITE : TEAL, s * 1.6, s, s, x, s * .4, z, .03, [r() * .5, r() * 6, r() * .5]); }

    // ---------- the helipad
    on([[75, 14, 72], [82, 14, 72], [82, 14, 78], [77, 14, 78]], k => {
      k.cyl('#ffc23d', 4.9, 4.9, .03, 79.5, 15.015, 74, 0, 32); k.cyl(DARK, 4.45, 4.45, .03, 79.5, 15.025, 74, 0, 32);
      for (const u of [-1.35, 1.35]) k.box(CREAM, .7, .03, 4.2, 79.5 + u, 15.045, 74, 0);
      k.box(CREAM, 2, .03, .7, 79.5, 15.046, 74, 0);
    });
    on([[75, 14, 72], [82, 14, 78]], k => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26; k.ball(i % 2 ? '#a6ff5c' : '#ffd27a', .16, 79.5 + Math.cos(a) * 4.7, 15.14, 74 + Math.sin(a) * 4.7, 0, .8, 6); } }, glow);
    on([[84, 15, 81], [85, 14, 80]], k => {
      k.beam(IRON, .09, [85.4, 15, 81.4], [85.4, 18.6, 81.4], .03, 6);
      for (let i = 0; i < 4; i++) k.cyl(i % 2 ? CREAM : BLOOD, .42 - i * .07, .35 - i * .07, .55, 85.4 - .35 - i * .55, 18.5 - i * .1, 81.4, .03, 9, [0, 0, Math.PI / 2 - .18]);
    });

    // ---------- the lobby: the queue that never moved
    for (let i = 0; i < 3; i++) { const x = 76.6 + i * 1.05; seat(b, x, 72.9); post(x, 73, .5, 1.3); }
    skeleton(b, 77.65, 72.8);
    board(77.7, 3.2, 73.82, Math.PI, '002', .18, '#a6ff5c');
    b.box(TEAL, 3.2, 1.15, .9, 69.6, .58, 72.2, .06); b.box(CREAM, 3.5, .14, 1.15, 69.6, 1.22, 72.2, .04); for (const x of [68.6, 69.6, 70.6]) post(x, 72.2, .6, 1.3);
    b.box(DARK, .8, .55, .1, 69, 1.62, 72.4, .03); lights.box('#7dffd0', .68, .43, .02, 69, 1.62, 72.34, 0); b.ball('#ffc23d', .17, 70.5, 1.42, 72, .025, .7, 8);
    drip(b, 79.7, 0, 73.2, '#a6ff5c');

    // ---------- the theatre: table, lamp, and the picture that explains the patient
    const T = [80.5, 77.4];
    b.cyl(IRON, .3, .45, .8, T[0], .4, T[1], .04, 10); b.box(STEEL, 2.8, .18, 1.2, T[0], .88, T[1], .04); post(T[0] - .7, T[1], .6, 1.3); post(T[0] + .7, T[1], .6, 1.3);
    b.box(TEAL, 2.2, .3, 1.24, T[0] + .2, 1.1, T[1], .04); b.ball('#a8c98a', .3, T[0] - 1.15, 1.28, T[1], .035, 1, 10); b.ball(TEAL, .52, T[0] + .15, 1.2, T[1], .03, .7, 10);
    b.box(STEEL, .9, .08, .7, 78.5, 1.05, 79.6, .03); b.beam(STEEL, .05, [78.5, 0, 79.6], [78.5, 1, 79.6], .02, 5);
    b.beam(STEEL, .04, [78.2, 1.12, 79.4], [78.9, 1.14, 79.7], .015, 5); b.box('#ff8a3c', .5, .14, .18, 78.5, 1.16, 79.85, .02);
    drip(b, 82.7, 0, 78.6, NEON);
    on([[80, 4, 77], [81, 4, 77]], k => { k.beam(IRON, .08, [T[0], 4, T[1]], [T[0], 3.4, T[1]], .02, 5); k.cyl(CREAM, .35, 1.05, .35, T[0], 3.25, T[1], .05, 14); });
    on([[80, 4, 77], [81, 4, 77]], k => { for (let i = 0; i < 5; i++) { const a = i * 1.256; k.ball('#fffbe0', .2, T[0] + (i ? Math.cos(a) * .6 : 0), 3.07, T[1] + (i ? Math.sin(a) * .6 : 0), 0, .4, 8); } }, glow);
    // x-ray on the east wall: ribs, and a banana
    b.box(DARK, .1, 1.9, 2.4, 84.93, 2, 78, .04); lights.box('#bfe9ff', .04, 1.65, 2.15, 84.87, 2, 78, 0);
    b.beam(DEEP, .05, [84.83, 1.3, 78], [84.83, 2.5, 78], 0, 5); b.ball(DEEP, .22, 84.84, 2.62, 78, 0, 1, 8);
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) b.beam(DEEP, .035, [84.82, 2.3 - i * .24, 78], [84.82, 2.18 - i * .24, 78 + q * .62], 0, 4);
    for (let i = 0; i < 5; i++) b.beam('#ffcb1f', .09, [84.78, 1.5 - Math.sin(i / 5 * 3.14) * .25, 77.6 + i * .16], [84.78, 1.5 - Math.sin((i + 1) / 5 * 3.14) * .25, 77.6 + (i + 1) * .16], .015, 6);

    // ---------- the two wards. Beds along the side walls, curtains between
    for (const [y, x, d, zs] of [[5, 68.4, 1, [69, 72.5]], [5, 83.6, -1, [69, 72.5, 76]], [10, 83.6, -1, [69, 72.5, 76]], [10, 68.4, 1, [76]]]) {
      const hold = zs.flatMap(z => [[Math.floor(x), y - 1, Math.floor(z)], [Math.floor(x + d), y - 1, Math.floor(z)]]);
      on(hold, k => zs.forEach((z, i) => {
        bed(k, x, y, z, d, (i + y) % 2 == 0);
        curtain(k, d > 0 ? x - 1.3 : x - 1.1, y, z + 1.6, 2.4, i == 1);
        drip(k, x - d * .9, y, z - 1, i % 2 ? '#ff6fa8' : '#a6ff5c');
      }));
    }
    on([[79, 4, 70]], k => wheelchair(k, 79.5, 5, 70.5));
    on([[80, 9, 75]], k => { bed(k, 80, 10, 74.6, 1, false); wheelchair(k, 77.6, 10, 75.4); });
    // strip lights under every ceiling
    for (const y of [3.88, 8.88, 13.88]) for (const x of [69, 82]) on([[x, y | 0, 69], [x, y | 0, 73]], k => { for (const z of [69.5, 73]) k.box(TUBE, .2, .08, 1.8, x + .5, y, z, 0); }, glow);
    // rails of the fire escape
    on([[73, 4, 83], [76, 4, 83], [82, 9, 83], [84, 9, 83]], k => {
      for (const [a, c] of [[[68, 1], [73, 6]], [[73, 6], [77, 6]], [[77, 6], [82, 11]], [[82, 11], [85, 11]]]) { k.beam(BLOOD, .06, [a[0], a[1], 83.9], [c[0], c[1], 83.9], .02, 5); k.beam(IRON, .05, [a[0], a[1] - 1, 83.9], [a[0], a[1], 83.9], 0, 4); }
    });

    // ---------- the ambulances: wheels, crosses, open doors, lights that never stop
    const ambulance = (x, z, ry, hold) => {
      const body = new Batch(), red = new Batch(), blue = new Batch();
      for (const u of [-2.1, 1.9]) for (const v of [-1.55, 1.55]) { body.cyl('#2c2344', .62, .62, .36, u, .6, v, .05, 12, [Math.PI / 2, 0, 0]); body.cyl(CREAM, .26, .26, .42, u, .6, v, .02, 8, [Math.PI / 2, 0, 0]); }
      for (const v of [-1.53, 1.53]) { body.box(CREAM, 1.5, 1.2, .04, 1, 1.9, v, 0); body.box(BLOOD, 1.05, .34, .04, 1, 1.9, v * 1.02, 0); body.box(BLOOD, .34, 1.05, .04, 1, 1.9, v * 1.03, 0); }
      for (const v of [-1, 1]) { body.ball('#fff0b0', .22, -3.03, .7, v, .03, 1, 8); body.box(WHITE, 1.3, 2.4, .12, 3.55, 1.65, v * 2, .04, [0, -v * .6, 0]); body.box(DARK, .6, .6, .14, 3.55, 2.1, v * 2, 0, [0, -v * .6, 0]); }
      body.box(STEEL, .25, .35, 3.1, -3.1, .3, 0, .03); body.box(IRON, .5, .16, 2.2, -2, 2.1, 0, .03);
      red.box(NEON, .42, .3, .9, -2, 2.34, -.55, 0); blue.box('#4fb6ff', .42, .3, .9, -2, 2.34, .55, 0);
      const a = red.mesh(glow), c = blue.mesh(glow), o = group(x, 0, z, body.mesh(mats.decor, true), a, c);
      o.rotation.y = ry; hang(o, hold);
      return [a, c];
    };
    const blink = [ambulance(57, 69.5, 0, [[55, 0, 69], [58, 0, 69]]), ambulance(69.5, 54, -Math.PI / 2, [[69, 0, 52], [69, 0, 55]])];
    // a gurney that never made it in
    bed(b, 63.2, 0, 60.6, 1, false); post(62.5, 60.6, .6, 1.2); post(63.9, 60.6, .6, 1.2);

    // ---------- the truck and its load
    for (const x of [52, 56.5]) for (const z of [81.85, 86.15]) { b.cyl('#2c2344', .68, .68, .4, x, .68, z, .05, 12, [Math.PI / 2, 0, 0]); b.cyl(CREAM, .28, .28, .46, x, .68, z, .02, 8, [Math.PI / 2, 0, 0]); }
    on([[54, 0, 83], [56, 0, 84]], k => { for (const [x, y, z] of [[54, 1, 83.4], [54, 1, 84.6], [54.1, 1.62, 84], [56.1, 1, 84.65]]) bag(k, x, y, z); k.box(DARK, .08, 1, 3.6, 50.96, 1.2, 84, .02); });
    // not everybody in there agrees: it turns on its feet and the head comes up
    const up = group(57.4, 1, 83.35, made(k => bag(k, -1.12, 0, 0, '#5d6b80')));
    hang(up, [[54, 0, 83], [56, 0, 83]]);
    for (const [x, z, a] of [[59.6, 83.2, .4], [58.9, 87, -.2]]) { const k = group(x, 0, z, made(q => bag(q, 0, 0, 0))); k.rotation.y = a; root.add(k); post(x, z, .55, .7); }
    board(55.5, 3.5, 86.15, 0, 'COLD', .17, '#5ff2ff'); board(55.5, 3.5, 85.85, Math.PI, 'COLD', .17, '#5ff2ff');
    for (const u of [-1.4, 1.4]) b.beam(IRON, .06, [55.5 + u, 1.9, 85.9], [55.5 + u, 3, 85.9], .02, 5);

    // a wheelchair that goes for a roll on its own
    const roller = group(75.5, 0, 59.6, made(k => wheelchair(k, 0, 0, 0)));
    root.add(roller);
    // a stand with nobody on it
    drip(b, 65, 0, 60.4, '#a6ff5c'); post(65, 60.4, .25, 2.4);

    for (const [x, z, a, bad] of [[52, 51.5, .8, 0], [63.5, 51, 1.2, 1], [89, 66, Math.PI, 0], [49, 73.5, .2, 0], [80, 90, -1.6, 1]]) lamp(x, z, a, bad, b);

    return t => {
      rotor.children[0].rotation.x = t * 2.2;
      const x = Math.sin(t * .31);
      roller.position.x = 75.5 + x * 4.2; roller.rotation.y = x * .25;
      up.rotation.z = -Math.max(0, Math.sin(t * .55) - .75) * 3.2;
      const red = (t * 3 | 0) % 2 == 0;
      for (const [a, c] of blink) { a.visible = red; c.visible = !red; }
    };
  },
};
