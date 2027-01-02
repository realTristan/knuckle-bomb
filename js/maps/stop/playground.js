// Playground: everything here was built for children and came out far too big. A castle three floors high in the far
// corner, a rope bridge to its little tower, the tube slide down from that, and round the merry-go-round the swings,
// the seesaw, the sand pit with a digger that sank, and the school bus stop where nothing stops any more.
// Gates: two in the south wall (x -79.5 and -59.5), two in the east wall (z -79.5 and -59.5). The lanes run on from them.
import { ConeGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry } from 'three';
import { Plan, Batch, rise, mats, hash, CREAM, INK } from '../../world/build.js';
import { FONT, flat, disc, word, frame } from './kit.js';

const BLUE = '#4f74d9', DEEP = '#3c56a8', LEMON = '#ffd23f', GRAPE = '#9b62c9', PLUM = '#70459a', SAND = '#e3c084', NOSE = '#ff4d5e', DARK = '#332a4c';
const ROUND = [-69.5, -69.5], BIN = [-50.5, -50.5];
// the four big posts of the castle, each 2 by 2
const TURRETS = [[-90, -90], [-78, -90], [-90, -78], [-78, -78]];

// ---------- blocks
// big calm fields: blue walls with one yellow band, plain decks
const panel = (x, y) => y == 3 ? LEMON : BLUE;
const boards = () => PLUM;
const slope = () => LEMON;

// one floor of a square tower: a deck at y, a rail on it, gaps where one walks on
function deck(s, x0, z0, w, y, gaps) {
  for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + w; z++) {
    s.set(x, y, z, boards(x, y, z));
    const edge = x == x0 || z == z0 || x == x0 + w - 1 || z == z0 + w - 1;
    if (edge && !gaps.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) s.set(x, y + 1, z, BLUE);
  }
}
// ground floor walls, four high, without the doors [x0, z0, x1, z1, high]
function walls(s, x0, z0, w, doors) {
  for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + w; z++) if (x == x0 || z == z0 || x == x0 + w - 1 || z == z0 + w - 1)
    for (let y = 0; y < 4; y++) if (!doors.some(([a, b, c, d, h = 3]) => x >= a && x <= c && z >= b && z <= d && y < h)) s.set(x, y, z, panel(x, y, z));
}
const hole = (s, x, y, z, w, d) => { for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) s.del(x + i, y, z + k); };

function castle() {
  const s = new Plan('castle');
  // the keep, 14 by 14. Doors south and east where the lanes arrive, a crawl hole to the west
  walls(s, -90, -90, 14, [[-85, -77, -80, -77], [-77, -85, -77, -80], [-90, -84, -90, -82]]);
  deck(s, -90, -90, 14, 4, [[-88, -77, -86, -77]]);
  deck(s, -90, -90, 14, 9, [[-88, -77, -86, -77]]);
  deck(s, -90, -90, 14, 14, []);
  // teeth on the top
  for (let u = 0; u < 14; u++) if (u % 4 < 2) for (const [x, z] of [[-90 + u, -90], [-90 + u, -77], [-90, -90 + u], [-77, -90 + u]]) s.set(x, 16, z, LEMON);
  // stairs: north side to the first floor, west side to the second, east side to the top
  for (const [y, x, z, w, d, dir] of [[0, -86, -89, 5, 2, 'w'], [5, -89, -87, 2, 5, 's'], [10, -79, -87, 2, 5, 'n']]) {
    hole(s, x, y + 4, z, w, d);
    rise(s, x, y, z, 5, 2, dir, 1, slope);
  }
  for (const [x, z] of TURRETS) s.fill(x, 0, z, 2, 18, 2, (i, j) => j % 5 == 4 ? CREAM : GRAPE);

  // the little tower, 7 by 7
  walls(s, -91, -66, 7, [[-89, -66, -87, -66], [-89, -60, -87, -60]]);
  deck(s, -91, -66, 7, 4, [[-85, -64, -85, -61]]);
  deck(s, -91, -66, 7, 9, [[-88, -66, -86, -66], [-90, -60, -88, -60]]);
  for (const x of [-91, -85]) for (const z of [-66, -60]) s.fill(x, 0, z, 1, 13, 1, (i, j) => j % 5 == 4 ? CREAM : GRAPE);
  rise(s, -84, 0, -65, 5, 2, 's', 1, slope);
  // the rope bridge, and the slide down: a ramp that one also walks up
  s.fill(-88, 9, -76, 3, 1, 10, (i, j, k) => k & 1 ? '#c08a5c' : '#a8704a');
  rise(s, -90, 0, -59, 10, 3, 'n', 1, slope);
  return s;
}

// toy cubes with a letter on each face: [x, z, y, colour, letter]
const CUBES = [[-85, -74, 0, LEMON, 'A'], [-66, -76, 0, GRAPE, 'O'], [-52, -82, 0, BLUE, 'G'], [-55, -55, 0, LEMON, 'D']];
function yard() {
  const s = new Plan('yard');
  for (const [x, z, y, c] of CUBES) s.fill(x, y, z, 2, 2, 2, c);
  // the bus stop: a back wall with a window, two posts, a roof
  for (let x = -74; x < -66; x++) for (let y = 0; y < 4; y++) if (!(y == 2 && x > -73 && x < -68)) s.set(x, y, -46, y ? BLUE : DEEP);
  for (const x of [-74, -67]) s.fill(x, 0, -49, 1, 4, 1, GRAPE);
  s.fill(-74, 4, -49, 8, 1, 4, (i, j, k) => (i & 1 ? CREAM : LEMON));
  s.fill(-72, 0, -47, 3, 1, 1, PLUM);
  // the digger, sunk to its belly. Its arm lies on the sand: a way up
  s.fill(-59, 0, -90, 6, 1, 4, DARK);
  s.fill(-59, 1, -90, 6, 2, 4, (i, j) => j ? LEMON : '#f2b92e');
  s.fill(-55, 3, -90, 2, 2, 2, (i, j) => j ? '#3b4a66' : LEMON);
  s.fill(-55, 5, -90, 2, 1, 2, '#f2b92e');
  rise(s, -62, 0, -89, 3, 2, 'e', 1, i => i & 1 ? DARK : LEMON);
  // the rim of the sand pit, broken in places
  for (let x = -66; x < -46; x++) if (x < -64 || x > -51 && x != -49) s.set(x, 0, -83, (x & 1 ? LEMON : GRAPE));
  for (let z = -91; z < -83; z++) if (z != -87 && z != -86) for (const x of [-66, -47]) s.set(x, 0, z, (z & 1 ? LEMON : GRAPE));
  return s;
}

// ---------- scenery
// strokes of a letter as paint on the ground
function paint(g, ch, x, z, u, c, y) {
  for (const line of FONT[ch] || []) {
    const P = line.split(' ').map(q => [x + (+q[0] - 1) * u, z - (+q[1] - 2) * u]);
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], dx = b[0] - a[0], dz = b[1] - a[1];
      flat(g, c, Math.hypot(dx, dz) + u * .4, u * .45, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y + i * .0003, Math.atan2(-dz, dx));
    }
  }
}
const ring = (b, c, R, r, x, y, z, rx = 0, ry = 0, ink = .03) => b.add(new TorusGeometry(R, r, 7, 20), c, b.at(x, y, z, rx, ry), ink);
const cone = (b, c, r, h, x, y, z, ink = .04, seg = 8) => b.cyl(c, .03, r, h, x, y, z, ink, seg);

// the swing frame: pivot points along z, each swings towards the sides
const SWINGS = [-73, -69.5, -66], SX = -51, SY = 7.4;

function dress({ b, g, lights, glow, root, post, hang, group, odd, lamp }) {
  const movers = [], solid = (batch, cast = true) => batch.mesh(mats.decor, cast);

  // ---------- ground: soft rubber round the toys, sand, paint
  disc(g, DEEP, 7.2, ROUND[0], ROUND[1], .026, 36); disc(g, LEMON, 6.2, ROUND[0], ROUND[1], .032, 36); disc(g, PLUM, 5.7, ROUND[0], ROUND[1], .038, 36);
  flat(g, PLUM, 9.6, 16, -51, -69.5, .027); flat(g, GRAPE, 8.8, 15.2, -51, -69.5, .033);
  flat(g, DEEP, 13, 7.6, -70.8, -52.4, .028); flat(g, BLUE, 12.2, 6.8, -70.8, -52.4, .034);
  flat(g, SAND, 19, 8.2, -56.5, -87, .029);
  for (let i = 0; i < 26; i++) disc(g, i % 2 ? '#d4ac70' : '#edcf98', .25 + hash(5, i) * .7, -65 + hash(6, i) * 17, -90 + hash(7, i) * 5.6, .035 + i * .0002, 9);
  // hopscotch, drawn for a very long leg
  [[0, 0], [1, 0], [2, -1], [2, 1], [3, 0], [4, -1], [4, 1], [5, 0]].forEach(([u, v], i) => {
    const x = -74.5 + u * 1.75, z = -59.5 + v * .86;
    flat(g, CREAM, 1.66, 1.66, x, z, .044 + i * .0004); flat(g, [BLUE, GRAPE][i & 1], 1.38, 1.38, x, z, .05 + i * .0004);
    paint(g, '' + (i + 1), x, z, .28, CREAM, .056);
  });
  disc(g, LEMON, 1.5, -64, -59.5, .046, 20); disc(g, PLUM, 1.15, -64, -59.5, .052, 20);
  // small shoes that walked to the castle and stopped
  for (let i = 0; i < 11; i++) { const x = -80.6 - (i % 2) * .45, z = -63 - i * 1.15; disc(g, DARK, .14, x, z, .058 + i * .0002, 7); disc(g, DARK, .1, x, z - .22, .062 + i * .0002, 6); }

  // ---------- the castle: pointed hats and flags on its four posts
  TURRETS.forEach(([x, z], i) => {
    const hat = new Batch(), flag = new Batch(), cx = x + 1, cz = z + 1;
    hat.cyl(CREAM, 1.75, 1.75, .3, cx, 18.15, cz, .05, 10); cone(hat, i % 3 ? GRAPE : LEMON, 1.65, 3.6, cx, 20.1, cz, .07, 10);
    hat.beam(CREAM, .07, [cx, 21.6, cz], [cx, 23.4, cz], .02, 5); hat.ball(LEMON, .18, cx, 23.5, cz, .02, 1, 7);
    flag.add(new ConeGeometry(.55, 1.9, 3).rotateZ(-Math.PI / 2).scale(1, 1, .12).translate(1, 0, 0), i % 3 ? LEMON : NOSE, flag.at(0, 0, 0), .03);
    const f = solid(flag, false);
    f.position.set(cx, 22.8, cz);
    movers.push(t => f.rotation.y = .6 + Math.sin(t * 1.7 + i * 2) * .35);
    hang(group(0, 0, 0, solid(hat), f), [[x, 17, z], [x + 1, 17, z], [x, 17, z + 1], [x + 1, 17, z + 1]]);
  });
  // over the south door: who is not let in, and a face of round windows
  const board = new Batch(), on = new Batch(), off = new Batch();
  board.box(DARK, 7.2, 1.7, .16, -82, 7.4, -75.84, .06);
  const front = new Group(); front.position.set(-82, 7.4, -75.68);
  word(on, off, 'NO TOTS', 0, 0, .27, LEMON, 3); frame(on, NOSE, 3.4, .74);
  front.add(on.mesh(glow), odd(off.mesh(glow), 17));
  hang(group(0, 0, 0, solid(board), front), [[-85, 5, -77], [-79, 5, -77], [-82, 5, -77]]);
  const ports = new Batch();
  for (const [x, y] of [[-87.5, 2.2], [-77.2, 2.2]]) { ring(ports, LEMON, .85, .2, x, y, -75.95); ports.cyl(DARK, .72, .72, .1, x, y, -75.98, 0, 18, [Math.PI / 2, 0, 0]); }
  for (const z of [-88, -78.4]) { ring(ports, LEMON, .7, .18, -75.95, 2.2, z, 0, Math.PI / 2); ports.cyl(DARK, .6, .6, .1, -75.98, 2.2, z, 0, 18, [0, 0, Math.PI / 2]); }
  hang(solid(ports), [[-88, 2, -77], [-77, 2, -77], [-77, 2, -88]]);
  // the height chart by the door: the line is at a child, the marks go far past it
  const chart = new Batch();
  chart.box(CREAM, .7, 3.4, .1, -79.4, 1.75, -75.9, .04);
  for (let i = 1; i < 11; i++) chart.box(i == 3 ? NOSE : INK, i == 3 ? 1.1 : i % 2 ? .25 : .4, i == 3 ? .12 : .05, .14, -79.4, i * .31, -75.88, 0);
  hang(solid(chart), [[-80, 1, -77], [-79, 1, -77]]);

  // ---------- the rope bridge: posts, ropes that sag, knots
  const ropes = new Batch();
  for (const x of [-87.9, -85.1]) {
    ropes.rope('#d9b27a', .09, [x, 12.2, -76], [x, 12.2, -66], .9, 8);
    for (let i = 0; i < 6; i++) { const t = i / 5, z = -76 + t * 10; ropes.beam('#d9b27a', .04, [x, 9.9, z], [x, 12.2 - Math.sin(t * Math.PI) * .9, z], 0, 4); }
    for (const z of [-75.9, -66.1]) ropes.beam(LEMON, .14, [x, 10, z], [x, 12.5, z], .03, 6);
  }
  hang(solid(ropes, false), [[-87, 9, -73], [-87, 9, -69]]);
  // the little tower has one hat of its own
  const cap = new Batch();
  for (const x of [-91, -85]) for (const z of [-66, -60]) { cone(cap, LEMON, .75, 1.4, x + .5, 13.7, z + .5, .04, 8); cap.ball(GRAPE, .18, x + .5, 14.5, z + .5, .02, 1, 7); }
  hang(solid(cap), [[-91, 12, -66], [-85, 12, -66], [-91, 12, -60], [-85, 12, -60]]);

  // ---------- the tube round the slide: rings of tube with gaps to look out of
  const tube = new Batch(), hoops = new Batch(), lean = Math.PI / 4;
  for (let i = 0; i < 5; i++) {
    // where the ramp is at z, its surface is -49 - z high
    const z = -50.6 - i * 1.95, y = -49 - z + 1.6, c = i & 1 ? LEMON : GRAPE;
    tube.add(new CylinderGeometry(2.05, 2.05, 1.15, 16, 1, true).rotateX(Math.PI / 2), c, tube.at(-88.5, y, z, lean), 0);
    for (const s of [-.41, .41]) ring(hoops, i & 1 ? '#f2b92e' : PLUM, 2.08, .13, -88.5, y + s, z - s, lean);
  }
  hang(group(0, 0, 0, solid(tube), solid(hoops)), [[-89, 2, -52], [-89, 5, -55], [-89, 8, -58]]);

  // ---------- the merry-go-round turns, slowly, with nobody on it
  const mg = new Batch();
  mg.cyl(DARK, 5.2, 5.4, .16, 0, .14, 0, .05, 28);
  for (let i = 0; i < 8; i++) mg.add(new CylinderGeometry(5, 5, .1, 6, 1, false, i * Math.PI / 4, Math.PI / 4), [LEMON, BLUE, CREAM, GRAPE][i % 4], mg.at(0, .27, 0), 0);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a) * 4, z = Math.sin(a) * 4;
    mg.beam(CREAM, .09, [x, .3, z], [x, 1.9, z], .03, 6); mg.beam(NOSE, .1, [x, 1.9, z], [0, 2.7, 0], .03, 6);
  }
  mg.cyl(GRAPE, .45, .6, 3.4, 0, 1.9, 0, .05, 12); cone(mg, LEMON, 1.5, 1.3, 0, 4.1, 0, .06, 10); mg.ball(NOSE, .36, 0, 4.9, 0, .04, 1, 10);
  // one lost balloon still tied to a handle
  mg.beam(CREAM, .02, [4, 1.9, 0], [4.5, 4, .4], 0, 3); mg.ball(NOSE, .5, 4.5, 4.5, .4, .04, 1.2, 10);
  const merry = solid(mg);
  merry.position.set(ROUND[0], 0, ROUND[1]);
  root.add(merry);
  movers.push(t => merry.rotation.y = t * .22);
  post(ROUND[0], ROUND[1], .6, 3.6);

  // ---------- swings that creak on their own
  for (const z of [-75.2, -63.8]) for (const s of [-2.6, 2.6]) { b.beam(LEMON, .24, [SX + s, 0, z], [SX, SY + .3, z], .06, 8); post(SX + s * .88, z, .35, 2.4); }
  b.beam(GRAPE, .26, [SX, SY + .2, -75.6], [SX, SY + .2, -63.4], .06, 10);
  SWINGS.forEach((z, i) => {
    const s = new Batch(), broke = i == 2;
    for (const u of [-.8, .8]) { if (broke && u > 0) { s.beam('#cfd3e6', .05, [0, 0, u], [.3, -2.6, u], .02, 5); continue; } s.beam('#cfd3e6', .05, [0, 0, u], [0, -6.3, u], .02, 5); }
    if (broke) s.box(NOSE, .8, .18, 1.9, 0, -6.1, -.1, .04, [.75, 0, 0]);
    else s.box(i ? BLUE : NOSE, .9, .18, 1.9, 0, -6.35, 0, .04);
    // somebody left a bear
    if (!i) { s.ball('#a8704a', .42, 0, -5.85, 0, .04, 1.1, 10); s.ball('#a8704a', .3, 0, -5.25, 0, .04, 1, 10); for (const u of [-.22, .22]) { s.ball('#a8704a', .12, 0, -5, u, .02, 1, 7); s.ball(INK, .05, -.27, -5.2, u * .55, 0, 1, 5); } }
    const o = solid(s);
    o.position.set(SX, SY, z);
    root.add(o);
    movers.push(t => o.rotation.z = Math.sin(t * (broke ? 2.3 : 1.25) + i * 2.1) * (broke ? .07 : .42 - i * .12));
  });

  // ---------- the seesaw tips by itself, heavier on one end than anything one can see
  const plank = new Batch();
  plank.box(LEMON, 10, .24, 1.2, 0, 0, 0, .05);
  for (const s of [-1, 1]) { plank.box(GRAPE, 1.2, .16, 1.24, s * 4.35, .16, 0, .03); plank.beam(CREAM, .07, [s * 3.5, .1, -.4], [s * 3.5, 1, -.4], .02, 5); plank.beam(CREAM, .07, [s * 3.5, .1, .4], [s * 3.5, 1, .4], .02, 5); plank.beam(NOSE, .09, [s * 3.5, 1, -.55], [s * 3.5, 1, .55], .02, 6); }
  const see = solid(plank);
  see.position.set(-71, 1.35, -52.5);
  root.add(see);
  movers.push(t => { const q = Math.sin(t * .55); see.rotation.z = Math.sign(q) * Math.min(1, Math.abs(q) * 2.4) * .23; });
  b.cyl(DEEP, .35, 1.1, 1.25, -71, .62, -52.5, .06, 4);
  post(-71, -52.5, .75, 1.3);

  // ---------- the spring horse, nodding
  const horse = new Batch();
  horse.box(GRAPE, 2, .9, .7, 0, 1.75, 0, .06); horse.box(GRAPE, .6, 1.1, .55, .9, 2.5, 0, .05, [0, 0, -.35]); horse.box(GRAPE, .95, .55, .6, 1.4, 3.05, 0, .05, [0, 0, -.25]);
  for (const s of [-.18, .18]) { cone(horse, PLUM, .16, .45, 1.05, 3.5, s, .02, 5); horse.ball(CREAM, .13, 1.45, 3.22, s * 1.8, .02, 1, 7); horse.ball(INK, .06, 1.52, 3.22, s * 2.35, 0, 1, 5); }
  for (let i = 0; i < 4; i++) horse.box(LEMON, .3, .45, .2, .95 - i * .24, 3.15 - i * .36, 0, .03, [0, 0, .5]);
  horse.beam(LEMON, .16, [-1, 1.9, 0], [-1.7, 1.3, 0], .03, 6); horse.beam(CREAM, .08, [.55, 2.4, -.6], [.55, 2.4, .6], .02, 6);
  const h = solid(horse), spring = [-64.6, -52.5];
  h.position.set(spring[0], 0, spring[1]);
  root.add(h);
  movers.push(t => h.rotation.z = Math.sin(t * 2.6) * .07 * (1 + Math.sin(t * .4)));
  for (let i = 0; i < 5; i++) ring(b, '#cfd3e6', .42, .09, spring[0], .18 + i * .24, spring[1], Math.PI / 2 + (i & 1 ? .14 : -.14));
  post(...spring, .6, 2.2);

  // ---------- the digger: tracks, the other arm with its bucket in the sand, a lamp that still turns
  for (const z of [-90, -86]) for (let i = 0; i < 4; i++) b.cyl(INK, .6, .6, .3, -58.2 + i * 1.5, .35, z + (z < -88 ? -.16 : .16), .03, 10, [Math.PI / 2, 0, 0]);
  b.beam(LEMON, .3, [-53.2, 2.6, -87], [-50.4, 4.8, -86.4], .06, 8); b.beam(LEMON, .24, [-50.4, 4.8, -86.4], [-49, 1.2, -85.6], .06, 8);
  b.ball(DARK, .42, -50.4, 4.8, -86.4, .04, 1, 8);
  b.box('#f2b92e', 1.5, 1, 1.7, -49, .6, -85.4, .06, [0, .4, .35]);
  for (const s of [-.5, 0, .5]) cone(b, CREAM, .14, .5, -48.3, .25, -85.6 + s, .02, 4);
  post(-49, -85.4, .8, 1.2);
  // a bucket and a spade to match
  b.cyl(BLUE, 1.5, 1.05, 2, -63.6, 1, -88.6, .08, 16); ring(b, LEMON, 1.5, .11, -63.6, 2, -88.6, Math.PI / 2); ring(b, LEMON, 1.5, .08, -63.6, 2.1, -88.6, .35);
  b.cyl(SAND, .1, 1.35, .7, -63.6, 2.3, -88.6, .03, 14);
  post(-63.6, -88.6, 1.4, 2.1);
  b.beam(NOSE, .17, [-48.4, -.2, -89.6], [-49.6, 3.6, -89], .04, 8); b.beam(NOSE, .14, [-50.3, 3.4, -88.65], [-48.9, 3.9, -89.35], .04, 8);

  // ---------- letters on the toy cubes
  CUBES.forEach(([x, z, y, c, ch]) => {
    const marks = new Batch(), ink = c == LEMON ? GRAPE : CREAM;
    // one mesh for all four faces. u runs along a face, v up it
    for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const at = (u, v) => [x + 1 + dx * 1.04 + dz * u, y + 1 + v, z + 1 + dz * 1.04 - dx * u];
      for (const line of [...FONT[ch], '00 04 24 20 00']) {
        const edge = line == '00 04 24 20 00', P = line.split(' ').map(q => at((+q[0] - 1) * (edge ? .82 : .3), (+q[1] - 2) * (edge ? .41 : .3)));
        for (let i = 1; i < P.length; i++) marks.beam(ink, edge ? .06 : .09, P[i - 1], P[i], 0, 5);
      }
    }
    hang(solid(marks, false), [[x, y, z], [x + 1, y, z + 1], [x, y + 1, z + 1], [x + 1, y + 1, z]]);
  });

  // ---------- the bus stop: its sign, a timetable with nothing on it, a very big satchel
  b.beam('#cfd3e6', .12, [-65.2, 0, -48], [-65.2, 5.2, -48], .04, 8); post(-65.2, -48, .16, 5);
  b.cyl(NOSE, 1.05, 1.05, .16, -65.2, 5.9, -48, .06, 8, [Math.PI / 2, 0, 0]);
  const stop = new Batch();
  word(stop, stop, 'STOP', 0, 0, .15, CREAM);
  const text = stop.mesh(glow), back = text.clone();
  text.position.set(-65.2, 5.9, -48.09); text.rotation.y = Math.PI;
  back.position.set(-65.2, 5.9, -47.91);
  root.add(text, back);
  b.box(CREAM, .9, 1.2, .1, -65.2, 2.3, -47.86, .04); for (let i = 0; i < 4; i++) b.box(INK, .6, .05, .14, -65.2, 2.7 - i * .24, -47.85, 0);
  b.box(GRAPE, 1.6, 1.9, .9, -75.4, .95, -46.6, .07, [0, .25, .06]); b.box(PLUM, 1.65, .8, 1, -75.4, 1.65, -46.6, .05, [0, .25, .06]); for (const s of [-.4, .4]) b.box(LEMON, .22, .3, 1.08, -75.4 + s, 1.35, -46.6 - s * .25, .02, [0, .25, .06]);
  post(-75.4, -46.6, .8, 1.9);

  // ---------- the clown that eats the rubbish
  clown(b, lights, odd, glow, root, ...BIN);
  post(...BIN, 1.7, 5);

  // ---------- strings of bulbs over the lanes, and lamps
  const bulbs = [LEMON, '#ff7a9c', '#8fe8ff'];
  const string = (a, c, sag) => {
    b.rope(INK, .03, a, c, sag, 10);
    for (let i = 1; i < 12; i++) { const t = i / 12; lights.ball(bulbs[i % 3], .17, a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag - .2, a[2] + (c[2] - a[2]) * t, 0, 1.3, 6); }
  };
  const POLES = [[-75.6, -64], [-63.6, -75.4], [-63.6, -63.6], [-75.6, -55.4], [-56, -55.6]];
  for (const [x, z] of POLES) { b.cyl(PLUM, .14, .2, 6.6, x, 3.3, z, .04, 8); b.ball(LEMON, .3, x, 6.75, z, .03, 1, 8); post(x, z, .2, 6.6); }
  const top = i => [POLES[i][0], 6.5, POLES[i][1]];
  string(top(0), top(2), 1.1); string(top(1), top(2), 1.1); string(top(2), top(4), .9); string(top(0), top(3), .7); string(top(4), [SX, SY + .4, -63.5], .6);
  lamp(-55.4, -76, Math.PI, 0, b); lamp(-83.4, -52, 0, 1, b);

  return t => { for (const f of movers) f(t); };
}

// a head five metres high that looks north west, over the playground. Its mouth is the slot
function clown(b, lights, odd, glow, root, x, z) {
  const ry = -Math.PI * .75, f = [Math.sin(ry), Math.cos(ry)], side = [f[1], -f[0]];
  // u: to its left, y: up, w: out of the face
  const at = (u, y, w) => [x + side[0] * u + f[0] * w, y, z + side[1] * u + f[1] * w];
  b.cyl(GRAPE, 1.5, 1.7, 1.1, x, .55, z, .07, 18); ring(b, LEMON, 1.62, .2, x, 1.15, z, Math.PI / 2);
  b.ball(CREAM, 1.75, x, 2.9, z, .09, 1.08, 22);
  b.add(new SphereGeometry(1.15, 18, 10).scale(1, .55, .35), INK, b.at(...at(0, 2.15, 1.5), 0, ry), 0);
  b.add(new TorusGeometry(1.2, .17, 7, 20, Math.PI).rotateZ(Math.PI), NOSE, b.at(...at(0, 2.5, 1.72), -.1, ry), .03);
  for (const u of [-.6, -.2, .2, .6]) b.box(CREAM, .3, .34, .12, ...at(u, 2.42, 1.9), .02, ry);
  b.ball(NOSE, .42, ...at(0, 3.05, 1.8), .05, 1, 12);
  const eyes = new Batch();
  for (const s of [-1, 1]) {
    b.add(new SphereGeometry(.42, 12, 8).scale(1, 1.25, .4), INK, b.at(...at(s * .66, 3.65, 1.47), 0, ry), 0);
    eyes.ball(LEMON, .13, ...at(s * .62, 3.65, 1.68), 0, 1, 8);
    b.beam(BLUE, .11, at(s * .25, 4.35, 1.4), at(s * 1.1, 4.55, 1.05), .02, 6);
    for (const [u, y, r] of [[1.75, 3.5, .7], [2, 2.75, .55], [1.5, 4.2, .6]]) b.ball(s < 0 ? GRAPE : BLUE, r, ...at(s * u, y, -.2), .05, 1, 10);
  }
  cone(b, LEMON, .95, 2, x, 5.5, z, .07, 12); b.ball(NOSE, .3, x, 6.65, z, .03, 1, 8);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.ball(i % 2 ? LEMON : CREAM, .42, x + Math.cos(a) * 1.65, 1.35, z + Math.sin(a) * 1.65, .04, .75, 8); }
  root.add(odd(eyes.mesh(glow), 33));
}

export default {
  at: 'nw', name: 'Playground', wave: 6, sign: LEMON, skin: [BLUE, GRAPE], kinds: ['seesaw', 'crawler'],
  // on the wall: a row of giant crayons
  top(b, x, l, n) {
    const many = Math.max(1, Math.round(l / .8)), w = l / many;
    for (let i = 0; i < many; i++) {
      const u = x - l / 2 + w * (i + .5), c = [LEMON, NOSE, CREAM, '#63c98a'][(n * 5 + i) % 4], h = .35 + hash(11, n * 9 + i) * .55;
      b.cyl(c, w * .42, w * .42, h, u, 3 + h / 2, 0, .03, 6);
      b.cyl('#e8c79a', w * .15, w * .42, .34, u, 3.17 + h, 0, .02, 6);
      cone(b, c, w * .16, .18, u, 3.43 + h, 0, 0, 6);
    }
  },
  spawns: [[-88, -70.5, 'gap'], [-64, -86.3, 'hole'], [-49, -72, 'gap'], [-84, -53.5, 'hole'], [-52, -88, 'hole'], [-70, -79.5, 'grave'], [-64, -47.5, 'hole']],
  // on the top of the castle and inside the tube's tower, the rest where one has to go
  crates: [[-84, -83, 15], [-88, -63, 10], [-56.5, -87.5, 3], [-68.3, -47.5], [-83.5, -86]],
  power: [[-82, -82, 10], [-82.5, -80, 5], [-86.5, -71, 10], [-70.5, -64], [-54.5, -69.5], [-68, -86], [-87.5, -63]],
  players: [[-78, -66], [-66, -60], [-60, -66], [-79, -60]],
  props: [
    { k: 'ball', x: -67.5, z: -57 }, { k: 'ball', x: -55, z: -79 }, { k: 'ball', x: -74, z: -79 },
    { k: 'tire', x: -54.5, z: -63.8 }, { k: 'tire', x: -78, z: -54.5 }, { k: 'tire', x: -85.5, z: -68 },
    { k: 'gas', x: -51.5, z: -84.6 }, { k: 'barrel', x: -89.5, z: -74.5 }, { k: 'vend', x: -55.4, z: -46.6 },
    { k: 'bell', x: -74, z: -75 }, { k: 'trash', x: -66, z: -48.2 }, { k: 'hydrant', x: -47, z: -66 },
  ],
  plans: () => [castle(), yard()],
  dress,
};
