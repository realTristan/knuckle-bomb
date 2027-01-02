// The motel: two floors of rooms in an L round a dry pool, reception, a laundry and the neon on its mast.
import { Group, TorusGeometry } from 'three';
import { Plan, Batch, rise, tidy, hash, mats, INK, CREAM } from '../../world/build.js';
import { IRON, STEEL, RED, PINK, LIME, SKYBLUE, BANANA, LAMP, PAINT, FONT, word, tube, frame, flat, disc, wreck } from './kit.js';

// coral walls, teal doors, plum roofs, cream
const CORAL = '#e4907c', CORAL2 = '#d67e72', TEAL = '#2f9497', TEAL2 = '#5fc0bb', PLUM = '#6d466c', TILE = '#f3e3c8';
// darker below, so that the two floors read from far off
const coral = (x, y) => y < 4 ? CORAL2 : CORAL;

const cut = (s, x, y, z, w, h, d) => { for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) s.del(x + i, y + j, z + k); };
// pieces are gone from the top of a ruined wall
const ruin = (s, x, y, z, w, d) => { for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) if (hash(9, ((x + i + 99) / 5 | 0) * 13 + ((z + k + 99) / 5 | 0)) < .75) s.del(x + i, y, z + k); };
// an opening in a wall that runs along z (at x) or along x (at z), with a teal lintel
function door(s, axis, at, from, wide, y, high) {
  for (let u = from - 1; u <= from + wide; u++) for (let j = y; j <= y + high; j++) {
    const x = axis == 'z' ? at : u, z = axis == 'z' ? u : at;
    if (u >= from && u < from + wide && j < y + high) s.del(x, j, z);
    else if (j == y + high && s.cells.has(x + ',' + j + ',' + z)) s.set(x, j, z, TEAL);
  }
}
const pane = (s, axis, at, from, wide, y) => {
  for (let u = from; u < from + wide; u++) for (let j = y; j < y + 2; j++) s.set(axis == 'z' ? at : u, j, axis == 'z' ? u : at, '#ffd98a', { glass: 1 });
};

// rooms of the west wing: where the front doors and the windows are, and the walls between
const DOORS = [-25, -16, -7, -1], PANES = [-21, -12, -4], SPLITS = [-30, -19, -9];

function wings() {
  const s = new Plan('motel');
  // ---------- the west wing
  for (const x of [-92, -87]) s.fill(x, 0, -36, 1, 9, 42, (i, j, k) => j == 4 ? TILE : coral(x, j));
  for (const z of [-36, 5]) s.fill(-91, 0, z, 4, 9, 1, (i, j) => j == 4 ? TILE : coral(i, j));
  for (const z of SPLITS) s.fill(-91, 0, z, 4, 7, 1, TILE);
  s.fill(-91, 4, -35, 4, 1, 40, (i, j, k) => (i + k) & 1 ? '#b98f86' : '#c79d92');
  ruin(s, -92, 8, -29, 1, 34); ruin(s, -87, 8, -29, 1, 34);
  for (const z of DOORS) { door(s, 'z', -87, z, 3, 0, 4); door(s, 'z', -87, z, 2, 5, 3); }
  for (const z of PANES) { pane(s, 'z', -87, z, 2, 1); pane(s, 'z', -87, z, 2, 6); }
  for (const z of [-26, -15, -4]) pane(s, 'z', -92, z, 2, 6);
  // from room to room, where somebody went through the wall
  for (const z of SPLITS) { cut(s, -91, 0, z, 2, 3, 1); cut(s, -91, 5, z, 2, 3, 1); }
  door(s, 'x', 5, -91, 2, 0, 4); door(s, 'x', -36, -91, 3, 0, 4);
  // a stretch of the back wall that gave up, and a hole with boards and all
  cut(s, -92, 5, -18, 1, 4, 8); cut(s, -92, 7, -29, 1, 2, 9); cut(s, -92, 7, -9, 1, 2, 14);
  cut(s, -92, 0, -2, 1, 3, 3); cut(s, -92, 3, -1, 1, 1, 1);
  // ---------- the north wing, with a way through under it
  for (const z of [-36, -31]) s.fill(-86, 0, z, 19, 9, 1, (i, j) => j == 4 ? TILE : coral(i, j));
  for (const x of [-83, -77]) s.fill(x, 0, -35, 1, 8, 4, TILE);
  s.fill(-68, 0, -35, 1, 9, 4, (i, j, k) => j == 4 ? TILE : coral(-68, j));
  s.fill(-86, 4, -35, 18, 1, 4, (i, j, k) => (i + k) & 1 ? '#b98f86' : '#c79d92');
  ruin(s, -76, 8, -36, 8, 1); ruin(s, -76, 8, -31, 8, 1);
  for (const z of [-36, -31]) { door(s, 'x', z, -82, 5, 0, 4); pane(s, 'x', z, -81, 3, 6); }
  door(s, 'x', -31, -74, 3, 0, 4); door(s, 'x', -31, -73, 2, 5, 3); door(s, 'x', -36, -74, 3, 0, 4);
  pane(s, 'x', -31, -71, 2, 1); pane(s, 'x', -31, -71, 2, 6);
  cut(s, -76, 5, -36, 7, 3, 1); cut(s, -91, 5, 5, 4, 4, 1);
  cut(s, -87, 0, -34, 1, 3, 2); cut(s, -87, 5, -34, 1, 3, 2); cut(s, -83, 5, -34, 1, 3, 2); cut(s, -77, 5, -34, 1, 3, 2);
  // ---------- the gallery, a stair at each end
  const deck = (i, j, k) => (i + k) % 4 ? '#8f6a86' : '#9d7892';
  s.fill(-86, 4, -30, 2, 1, 35, deck); s.fill(-84, 4, -30, 16, 1, 2, deck);
  for (const z of [-22, -13, -3, 4]) s.fill(-85, 0, z, 1, 4, 1, TEAL);
  for (const x of [-84, -77, -69]) s.fill(x, 0, -29, 1, 4, 1, TEAL);
  const step = i => i % 2 ? TILE : '#d9c3ac';
  rise(s, -86, 0, 6, 5, 2, 'n', 1, step);
  rise(s, -67, 0, -30, 5, 2, 'w', 1, step);
  // ---------- the corner has its roof still: the place to hold, up from the gallery
  s.fill(-92, 9, -36, 11, 1, 6, (i, j, k) => (i + k * 2) % 3 ? PLUM : '#7d547a');
  s.fill(-92, 10, -36, 11, 1, 1, PLUM);
  cut(s, -88, 10, -36, 2, 1, 1);
  rise(s, -81, 5, -30, 5, 1, 'w', 1, step);
  tidy(s);
  return s;
}
function yard() {
  const s = new Plan('motelyard');
  // ---------- the pool: a deck a step up, ramps to it, and one out of the shallow end
  s.fill(-75, 0, -20, 12, 1, 23, (i, j, k) => (i + k) & 1 ? CREAM : '#e8d5bd');
  cut(s, -73, 0, -19, 8, 1, 20);
  const tile = i => i % 2 ? TEAL2 : '#77cfc6';
  rise(s, -77, 0, -11, 2, 4, 'e', 2, tile); rise(s, -63, 0, -11, 2, 4, 'w', 2, tile); rise(s, -71, 0, 3, 2, 4, 'n', 2, tile);
  rise(s, -73, 0, -1, 2, 8, 's', 2, tile);
  // what ended up in it
  wreck(s, -72, -18, 0);
  s.fill(-67, 0, -9, 2, 2, 1, RED); s.fill(-67, 0, -8, 1, 1, 1, STEEL); s.fill(-71, 0, -6, 3, 1, 1, PLUM);
  // ---------- reception, its roof up a ramp from the road side
  for (const x of [-55, -46]) s.fill(x, 0, -16, 1, 4, 18, (i, j, k) => coral(x, j));
  for (const z of [-16, 1]) s.fill(-54, 0, z, 8, 4, 1, (i, j) => coral(i, j));
  s.fill(-55, 4, -16, 10, 1, 18, (i, j, k) => i == 0 || i == 9 || k == 0 || k == 17 ? TILE : PLUM);
  door(s, 'z', -55, -9, 4, 0, 4); door(s, 'x', -16, -52, 3, 0, 4); door(s, 'x', 1, -53, 3, 0, 4);
  pane(s, 'z', -55, -14, 3, 1); pane(s, 'z', -55, -3, 3, 1);
  s.fill(-50, 0, -12, 1, 1, 7, (i, j, k) => k % 3 ? TEAL : TEAL2);
  rise(s, -49, 0, 2, 5, 2, 'n', 1, i => i % 2 ? TILE : '#d9c3ac');
  // ---------- the laundry, and across the way the ice and soda corner. A plank walk joins their roofs
  for (const x of [-92, -85]) s.fill(x, 0, 26, 1, 4, 11, (i, j, k) => coral(x, j));
  for (const z of [26, 36]) s.fill(-91, 0, z, 6, 4, 1, (i, j) => coral(i, j));
  s.fill(-92, 4, 26, 8, 1, 11, (i, j, k) => i == 0 || i == 7 || k == 0 || k == 10 ? TILE : PLUM);
  door(s, 'z', -85, 27, 3, 0, 4); door(s, 'x', 26, -90, 3, 0, 4); door(s, 'x', 36, -90, 2, 0, 4); pane(s, 'z', -85, 32, 3, 1);
  for (const x of [-75, -65]) for (const z of [26, 33]) s.fill(x, 0, z, 1, 4, 1, TEAL);
  s.fill(-75, 4, 26, 11, 1, 8, (i, j, k) => i == 0 || i == 10 || k == 0 || k == 7 ? TILE : i % 3 ? TEAL : TEAL2);
  s.fill(-84, 4, 29, 9, 1, 2, (i, j, k) => (i + k) % 3 ? '#b57d52' : '#96603f');
  rise(s, -72, 0, 21, 5, 2, 's', 1, i => i % 2 ? TILE : '#d9c3ac');
  // ---------- the trailer of the man who never checked out
  s.fill(-53, 0, 30, 7, 4, 4, (i, j, k) => i > 0 && i < 6 && k > 0 && k < 3 && j < 3 ? '' : j == 1 ? TEAL : j == 3 ? STEEL : CREAM);
  door(s, 'x', 30, -52, 3, 0, 3); door(s, 'z', -53, 31, 2, 0, 3); pane(s, 'x', 30, -48, 2, 1);
  pane(s, 'x', 33, -52, 2, 1); pane(s, 'x', 33, -49, 2, 1);
  tidy(s);
  return s;
}

// ---------- everything that does not break
function dress({ b, g, lights, glow, root, post, hang, group, odd, lamp }) {
  // ground: paving round the pool, carpet in the rooms, tar where cars stood
  flat(g, '#b48a84', 22, 40, -74, -8.5, .022); flat(g, '#a97f7c', 30, 5, -76, -40.5, .024);
  flat(g, '#6a5a72', 15, 14, -53, 28, .022); flat(g, '#b48a84', 11, 26, -50.5, -7, .026);
  flat(g, '#b48a84', 30, 17, -74, 30, .02);
  for (const z of [22, 26, 30]) flat(g, PAINT, 4.4, .14, -49, z - 2, .046);
  for (const [z, d, c] of [[-33, 6, '#8d5a78'], [-24.5, 11, '#5f7f8a'], [-14, 10, '#8d5a78'], [-2, 14, '#5f7f8a']]) flat(g, c, 4, d - 1.4, -89, z, .032);
  flat(g, '#c9a4a0', 7, 14, -50.5, -7, .034);
  // the bottom of the pool, its lanes, the drain
  flat(g, '#67bfc0', 8, 20, -69, -9, .032);
  for (const x of [-71.5, -69, -66.5]) flat(g, '#2f7f8a', .22, 15, x, -10, .038);
  for (const [x, z, q] of [[-67.5, -13, 1.6], [-71, -3, 1.2], [-69.5, -17, 1]]) disc(g, '#7f9a4c', q, x, z, .044 + q * .002, 11);
  disc(g, '#241c36', 1.15, -69.5, -10, .052, 14); disc(g, '#4d8f5a', .8, -69.5, -10, .058, 12);
  for (let i = -2; i <= 2; i++) b.box(STEEL, .16, .06, 2.2 - Math.abs(i) * .35, -69.5 + i * .42, .09, -10, .02);

  // cyan light round the water that is not there
  const rim = new Batch();
  for (const [x, z, w, d] of [[-69, -19.05, 8, .12], [-73.05, -9, .12, 20], [-64.95, -9, .12, 20]]) rim.box(SKYBLUE, w, .1, d, x, 1.05, z, 0);
  hang(rim.mesh(glow), [[-70, 0, -20], [-74, 0, -9], [-64, 0, -9]]);

  // diving board, ladder, a flamingo that came down hard, and the guest who still waits for water
  b.box(STEEL, 1.2, .7, .5, -68, 1.35, -20.2, .04); b.box(CREAM, 1, .14, 3.8, -68, 1.76, -18.8, .05, [.05, 0, 0]);
  for (const s of [-.4, .4]) { b.beam(STEEL, .07, [-65.2, 0, -3 + s], [-65.2, 1.9, -3 + s], .03, 6); }
  for (const y of [.4, .9]) b.beam(STEEL, .05, [-65.2, y, -3.4], [-65.2, y, -2.6], .02, 5);
  const ring = [-67.2, .42, -3.4];
  b.add(new TorusGeometry(1.15, .42, 8, 18).rotateX(Math.PI / 2), '#ff7fb0', b.at(...ring, .12, 0, .1), .05);
  b.beam('#ff7fb0', .26, [-67.2, .6, -4.5], [-67.2, 2, -4.8], .05, 8); b.beam('#ff7fb0', .24, [-67.2, 2, -4.8], [-67.3, 2.7, -4.2], .05, 8);
  b.ball('#ff7fb0', .42, -67.3, 2.8, -4.1, .05, .9, 10); b.cyl(INK, .04, .18, .6, -67.3, 2.62, -3.55, .03, 7, [2, 0, 0]);
  for (const s of [-.25, .25]) b.ball(INK, .07, -67.3 + s, 2.95, -3.82, 0, 1, 6);
  post(-67.2, -3.4, 1.3, .9);
  deckchair(b, -71.6, -10.5);
  // beach ball colours on the coping, a towel
  b.box(RED, 1.1, .06, 2, -74, 1.04, 0, .03, .3); b.box(CREAM, .3, .07, 2, -74, 1.05, 0, 0, .3);

  // ---------- the rooms: beds, baths with something in them, doors off their hinges
  for (const [z, c] of [[-21.5, TEAL], [-12, PLUM], [2.6, RED]]) bed(b, -89.6, z, c);
  bed(b, -71, -33.9, TEAL, Math.PI / 2);
  for (const [z, c, y] of [[-23, PLUM, 5], [-13, TEAL, 5], [1, PLUM, 5]]) { const q = new Batch(); bed(q, -89.6, z, c, 0, y); hang(q.mesh(mats.decor, true), [[-90, 4, z - 1], [-90, 4, z + 1]]); }
  for (const [x, z] of [[-90.3, -34], [-90.3, -27.6], [-90.3, -17]]) tub(b, x, z);
  for (const [x, z, yaw, tip] of [[-85.9, -23.6, 0, .24], [-85.9, -2.6, .1, .3], [-84.6, -13.5, 1.2, 1.52]]) {
    const y = tip > 1 ? .12 : 1.65;
    b.box(TEAL, .14, 3.3, 2, x, y, z, .05, [0, yaw, tip]);
    if (tip < 1) b.ball(BANANA, .13, x + .45, 1.4, z + .6, .03, 1, 7);
  }
  // a television that left by the window
  b.box(IRON, 1.3, 1, 1.1, -83, .5, -1.4, .06, [0, .5, .3]); b.box('#9fe8d0', .1, .7, .8, -82.4, .55, -1.7, 0, [0, .5, .3]);
  for (let i = 0; i < 7; i++) b.box('#ffd98a', .3, .04, .18, -84.6 + i * .33, .06, -.6 - (i % 3) * .7, 0, i);

  // gallery rails with washing on them
  const rail = (axis, at, from, to, hold, towel) => {
    const q = new Batch(), P = u => axis == 'z' ? [at, u] : [u, at];
    for (let u = from; u <= to; u += (to - from) / 4) q.beam(CREAM, .06, [P(u)[0], 5, P(u)[1]], [P(u)[0], 6.1, P(u)[1]], .02, 5);
    q.beam(CREAM, .09, [P(from)[0], 6.1, P(from)[1]], [P(to)[0], 6.1, P(to)[1]], .03, 6);
    if (towel) { const [x, z] = P(from + (to - from) * .4); q.box(towel, axis == 'z' ? .2 : 1.2, 1.2, axis == 'z' ? 1.2 : .2, x, 5.6, z, .04); }
    hang(q.mesh(mats.decor, true), hold);
  };
  rail('z', -84.1, -22, -13, [[-85, 4, -21], [-85, 4, -14]], TEAL2); rail('z', -84.1, -10, 5, [[-85, 4, -9], [-85, 4, 3]], BANANA);
  rail('x', -28.1, -76, -68, [[-75, 4, -29], [-69, 4, -29]], RED);
  // bulbs under the gallery
  const string = (axis, at, from, to, hold) => {
    const q = new Batch();
    for (let u = from, i = 0; u <= to; u += 2.2, i++) q.ball([LAMP, PINK, LAMP, SKYBLUE][i % 4], .17, axis == 'z' ? at : u, 3.72 - (i % 2) * .16, axis == 'z' ? u : at, 0, 1.2, 7);
    hang(q.mesh(glow), hold);
  };
  string('z', -84.2, -27, -11, [[-85, 4, -25], [-85, 4, -13]]); string('z', -84.2, -9, 4, [[-85, 4, -7], [-85, 4, 3]]); string('x', -28.2, -82, -69, [[-81, 4, -29], [-70, 4, -29]]);

  // on the corner roof: a bath somebody carried up, an aerial, a crooked letter
  tub(b, -87, -33, 10);
  b.beam(IRON, .07, [-91, 10, -31.5], [-90.6, 15, -31.5], .03, 5); for (let i = 0; i < 3; i++) b.beam(IRON, .04, [-91.6, 13.4 + i * .5, -31.5], [-89.8, 13.4 + i * .5, -31.5], .02, 4);

  // ---------- reception: a bell, keys on the wall, the banner over the door
  b.cyl(BANANA, .18, .26, .2, -49.5, 1.12, -8, .03, 10); b.ball(BANANA, .07, -49.5, 1.28, -8, 0, 1, 6);
  b.box(PLUM, .2, 1.8, 3.4, -46.2, 2.2, -8.5, .04);
  for (let i = 0; i < 10; i++) if (i != 3 && i != 7) b.box(BANANA, .08, .36, .16, -46.4, 2.7 - (i / 5 | 0) * .8, -9.8 + (i % 5) * .65, .02);
  luggage(b, -57.4, -11, .4); luggage(b, -58.2, -2.6, 1.9);
  for (const [x, z, c] of [[-56.6, -5, RED], [-59, -.4, TEAL], [-60.5, 2.4, BANANA]]) b.box(c, .8, .05, .5, x, .07, z, .02, x);
  const open = new Batch();
  word(open, open, 'OPEN', 0, 0, .26, LIME); frame(open, PINK, 1.8, .75);
  const card = new Batch(); card.box(PLUM, 3.8, 1.7, .16, 0, 0, 0, .06);
  const o = group(-55.15, 5.9, -7, open.mesh(glow), card.mesh(mats.decor, true)); o.rotation.y = -Math.PI / 2;
  hang(o, [[-55, 4, -8], [-55, 4, -6]]);
  const trim = new Batch();
  trim.box(PINK, .12, .14, 18, -55.08, 4.85, -7, 0); trim.box(SKYBLUE, 10, .14, .12, -50, 4.85, 2.08, 0); trim.box(SKYBLUE, 10, .14, .12, -50, 4.85, -16.08, 0);
  hang(trim.mesh(glow), [[-55, 4, -14], [-55, 4, -2], [-47, 4, -16]]);

  // ---------- laundry: drums, one still turning, and a sock pile
  for (const z of [28.6, 31, 33.4]) {
    b.box(CREAM, 1.4, 1.8, 1.8, -90.3, .9, z, .05); b.cyl(IRON, .6, .6, .12, -89.56, .85, z, .04, 14, [0, 0, Math.PI / 2]); b.cyl('#9fe8d0', .42, .42, .14, -89.52, .85, z, 0, 12, [0, 0, Math.PI / 2]);
    b.box(RED, .06, .16, .3, -89.57, 1.62, z + .5, 0);
  }
  post(-90.3, 29.8, .75, 1.8); post(-90.3, 32.2, .75, 1.8);
  for (let i = 0; i < 14; i++) b.ball([CREAM, RED, TEAL2, PLUM, BANANA][i % 5], .28, -87.6 + hash(3, i) * 1.4, .15 + (i % 3) * .14, 33.6 + hash(4, i) * 1.6, .03, .6, 7);

  // ---------- the ice machine, burst, with somebody's legs in it
  b.box(CREAM, 2.8, 2.2, 1.8, -72.4, 1.1, 31.6, .07); b.box(TEAL, 3, .5, 2, -72.4, 2.45, 31.6, .06); b.box(IRON, 1.8, .8, .1, -72.4, 1.2, 30.68, .03);
  const ice = new Batch(); word(ice, ice, 'ICE', 0, 0, .2, SKYBLUE);
  const sign = group(-72.4, 2.1, 30.4, ice.mesh(glow)); sign.rotation.y = Math.PI; root.add(sign);
  for (const s of [-.45, .45]) { b.beam('#4a5a90', .22, [-72.4 + s * .6, 2.6, 31.6], [-72.4 + s, 3.9, 31.5], .05, 7); b.box(RED, .34, .24, .62, -72.4 + s, 4, 31.35, .04); }
  for (let i = 0; i < 16; i++) b.box('#c8f4ff', .34, .34, .34, -73.8 + hash(6, i) * 3, .17 + (i > 11 ? .3 : 0), 29.4 + hash(7, i) * 1.4, .025, i * 1.3);
  post(-73.2, 31.6, 1, 2.6); post(-71.6, 31.6, 1, 2.6);

  const board = new Batch();
  board.box(PLUM, 8.6, 1.9, .3, -69.5, 6.1, 26.3, .07);
  const a = new Batch(); word(a, a, 'ICE', 1.9, 0, .28, SKYBLUE); word(a, a, 'COLD', -1.7, 0, .28, PINK);
  const cs = group(-69.5, 6.1, 26.3, a.mesh(glow)); cs.rotation.y = Math.PI;
  hang(board.mesh(mats.decor, true), [[-73, 4, 26], [-66, 4, 26]]); hang(cs, [[-73, 4, 26], [-66, 4, 26]]);

  // ---------- the trailer: a wheel, a stove pipe, deck lights
  for (const z of [29.8, 34.2]) b.cyl('#2c2344', .6, .6, .4, -47.6, .6, z, .05, 12, [Math.PI / 2, 0, 0]);
  b.beam(STEEL, .18, [-47.5, 4, 33], [-47.5, 5.4, 33], .04, 7);
  const fairy = new Batch();
  for (let i = 0; i < 8; i++) fairy.ball([RED, BANANA, LIME, SKYBLUE][i % 4], .14, -52.6 + i * .85, 3.5 - Math.sin(i / 7 * Math.PI) * .3, 29.7, 0, 1.3, 6);
  hang(fairy.mesh(glow), [[-53, 3, 30], [-47, 3, 30]]);

  // ---------- the mast: MOTEL down, VACANCY across, and an arrow that points at the desk
  const MX = -53.5, MZ = 8.4;
  for (const u of [-1, 1]) post(MX + Math.cos(FACE) * u, MZ - Math.sin(FACE) * u, .34, 12);
  const turn = o => { const q = group(MX, 0, MZ, o); q.rotation.y = FACE; root.add(q); };
  const back = new Batch();
  for (const u of [-1, 1]) back.beam(IRON, .26, [u, 0, 0], [u * .8, 22, 0], .06, 8);
  for (let i = 0; i < 4; i++) back.beam(IRON, .09, [i % 2 ? .9 : -.9, 1 + i * 2.2, 0], [i % 2 ? -.9 : .9, 3.2 + i * 2.2, 0], .02, 5);
  back.box(PLUM, 3.4, 9.6, .7, 0, 17.4, 0, .12); back.box(PLUM, 7.6, 2.4, .7, 0, 11, 0, .12);
  back.ball(BANANA, .8, 0, 23, 0, .06, 1, 10);
  turn(back.mesh(mats.decor, true));
  // both faces the same, one letter of each gone bad
  for (const [i, ry] of [0, Math.PI].entries()) {
    const face = new Batch(), flick = new Batch();
    [...'MOTEL'].forEach((ch, n) => letter(n == 3 ? flick : face, ch, 0, 21 - n * 1.8, .38, PINK, .17));
    frame(face, SKYBLUE, 1.5, 4.65, 17.4, .11);
    [...'VACANCY'].forEach((ch, n) => letter(face, ch, (n - 3) * 1, 11, .34, LIME, .12));
    frame(face, BANANA, 3.65, 1.05, 11, .09);
    for (const o of [face.mesh(glow), odd(flick.mesh(glow), 31 + i)]) { o.position.z = .3; const p = group(0, 0, 0, o); p.rotation.y = ry; turn(p); }
  }
  // the arrow: down from the top, round under the board, and at reception. Its bulbs run
  const path = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * Math.PI; path.push([-2.4 - Math.sin(a) * 2.4 + t * t * 3.4, 21.5 - t * 13.6]); }
  const tip = path[26];
  const shaft = new Batch();
  tube(shaft, '#ff6a4a', path, .24, 0);
  tube(shaft, '#ff6a4a', [[tip[0] - 1.5, tip[1] + .1], tip, [tip[0] - .35, tip[1] + 1.6]], .24, 0);
  turn(shaft.mesh(glow));
  const chase = [0, 1, 2].map(k => {
    const q = new Batch();
    for (let i = k; i < path.length; i += 3) for (const z of [-.3, .3]) q.ball(BANANA, .2, path[i][0], path[i][1], z, 0, 1, 7);
    const o = q.mesh(glow); turn(o); return o;
  });

  // ---------- two lamps
  lamp(-55.6, 22.5, 2.6, 0); lamp(-86, 11, -.2, 1);

  return t => { const k = Math.floor(t * 6) % 3; for (let i = 0; i < 3; i++) chase[i].visible = i != k; };
}
// a letter of the mast, thick enough to read from the gates. The kit has no Y
function letter(b, ch, x, y, u, c, r) {
  for (const s of ch == 'Y' ? ['04 12 24', '12 10'] : FONT[ch]) tube(b, c, s.split(' ').map(q => [x + (+q[0] - 1) * u, y + (+q[1] - 2) * u]), r, .16);
}
// the way the mast looks: at the gate by the road and up the plot
const FACE = 1.05;

function bed(b, x, z, c, yaw = 0, y = 0) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw), at = (u, v) => [x + cos * u + sin * v, z - sin * u + cos * v];
  const part = (col, w, h, d, u, py, v, ink = .04) => { const [px, pz] = at(u, v); b.box(col, w, h, d, px, y + py, pz, ink, yaw); };
  part('#7a5645', 2.4, .4, 1.7, 0, .25, 0); part(CREAM, 2.3, .22, 1.6, 0, .56, 0); part(c, 1.5, .16, 1.72, .38, .72, 0);
  part('#fff', .55, .24, 1.2, -.82, .76, 0, .03); part('#7a5645', .2, 1.3, 1.8, -1.25, .65, 0);
}
// a bath with green in it and a hand
function tub(b, x, z, y = 0) {
  b.box(CREAM, 1.3, .7, 2.4, x, y + .45, z, .06); b.box('#8fd45a', 1.05, .1, 2.15, x, y + .81, z, 0);
  for (const [u, v, r] of [[.2, -.5, .22], [-.25, .1, .16], [.1, .55, .12]]) b.ball('#b4f070', r, x + u, y + .87, z + v, .02, .7, 7);
  b.beam('#9fc27a', .13, [x, y + .8, z + .2], [x + .15, y + 1.55, z + .3], .04, 6); b.ball('#9fc27a', .2, x + .16, y + 1.68, z + .3, .04, 1.2, 7);
  for (const s of [-1, 1]) b.ball(STEEL, .16, x, y + .12, z + s * .9, 0, 1, 6);
}
// bones in sunglasses with a drink
function deckchair(b, x, z) {
  const bone = '#efe6d2';
  b.box(TEAL, 2.3, .14, 1, x, .5, z, .04); b.box(TEAL, .14, 1.3, 1, x - 1.25, 1, z, .04, [0, 0, .45]);
  for (const u of [-.9, .9]) for (const v of [-.42, .42]) b.beam(CREAM, .07, [x + u, 0, z + v], [x + u, .5, z + v], .02, 5);
  for (const v of [-.22, .22]) { b.beam(bone, .09, [x - .2, .68, z + v], [x + .95, .72, z + v], .03, 6); b.ball(bone, .14, x + 1.08, .75, z + v, .03, 1, 7); }
  b.beam(bone, .13, [x - .3, .7, z], [x - .95, 1.25, z], .04, 6);
  for (let i = 0; i < 3; i++) b.box(bone, .12, .1, .7, x - .45 - i * .18, .86 + i * .15, z, .02, [0, 0, -.7]);
  b.ball(bone, .34, x - 1.08, 1.6, z, .04, 1, 10); b.box(INK, .14, .16, .56, x - .8, 1.66, z, 0);
  b.cyl(PINK, .2, .14, .42, x + .05, 1.16, z + .42, .03, 9); b.beam(BANANA, .03, [x + .05, 1.3, z + .42], [x + .3, 1.75, z + .42], 0, 4);
  b.beam(bone, .07, [x - .75, 1.2, z + .35], [x, 1.05, z + .45], .03, 5);
}
function luggage(b, x, z, yaw) {
  b.box('#a8663c', 1.2, .8, .5, x, .42, z, .05, yaw); b.box(BANANA, .5, .14, .14, x, .9, z, .03, yaw);
  b.box(TEAL, .9, .5, .4, x + .2, 1.16, z + .1, .04, yaw + .6);
}

// breeze blocks: teal scallops along the top of the wall round the plot
function top(b, x, l) {
  b.box(TILE, l, .18, .96, x, 3.05, 0, .03);
  for (let u = .5; u < l - .2; u += 1) b.cyl(TEAL, .46, .46, .36, x - l / 2 + u, 3.14, 0, .04, 10, [Math.PI / 2, 0, 0]);
}

export default {
  at: 'w', name: 'Motel', wave: 2, sign: PINK, skin: [CORAL, CORAL2], top, kinds: ['porter', 'sleeper'],
  spawns: [[-89.5, -33, 'gap'], [-89.5, -24.5, 'gap'], [-89, -13, 'gap'], [-69.5, -10, 'hole'], [-88.5, 28.5, 'gap'], [-71, -32.5, 'gap'], [-50, 25, 'grave']],
  crates: [[-85, -33, 10], [-51, -8, 5], [-71, -2], [-88, 31, 5], [-90, 3.5], [-50, 31.5]],
  power: [[-89, -13, 5], [-73, -29, 5], [-69, -7], [-69, 7], [-52, -2], [-70, 29, 5], [-70, 10.5]],
  players: [[-72, 6], [-66, -25], [-58, -12], [-68, 22]],
  props: [
    { k: 'vend', x: -69, z: 32 }, { k: 'vend', x: -67.2, z: 32 }, { k: 'barrel', x: -66.5, z: -17 }, { k: 'barrel', x: -87, z: 34 }, { k: 'gas', x: -47.5, z: 24 },
    { k: 'ball', x: -68, z: -14 }, { k: 'trash', x: -66, z: 30 }, { k: 'tire', x: -72, z: -6.5 }, { k: 'glass', x: -52, z: -12 }, { k: 'cone', x: -63, z: 10 },
    { k: 'trash', x: -57.5, z: -14 }, { k: 'barrel', x: -90, z: -40 }, { k: 'hydrant', x: -87, z: 10 },
  ],
  plans: () => [wings(), yard()],
  dress,
};
