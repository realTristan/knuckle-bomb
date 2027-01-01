// Out at sea: a pirate galleon between a cargo ship, a trawler and a yacht, tied together by docks and planks. Sharks below.
import { V } from '../core.js';
import { Plan, Batch, building, crateStack, can, rise, hull, foam, pad, stripe, newMap, fix, spot, hash, mats, INK, YEL, CREAM, PINK, CYAN, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

const SKY = ['#0f7fd6', '#c8f1ff', '#fff3d6', 3.1], HEMI = ['#e6fbff', '#3f8fb8', 1.4], SEA = .32;
const WOOD = ['#a8623a', '#b9713f', '#9c5833'], plank = (i, k) => WOOD[(i * 3 + (k >> 2) + 300) % 3], pier = (i, j, k) => (i + k) % 2 ? '#d9a866' : '#cc9a58';

// what only looks: things that bob
function floaters(m, list) {
  const all = list.map(([kind, x, z], i) => {
    const b = new Batch();
    if (kind == 'buoy') { b.cyl('#ff5a3c', .9, 1.1, .8, 0, .1, 0, .06, 12); b.cyl(CREAM, .5, .9, .9, 0, .9, 0, .06, 12); b.cyl('#ff5a3c', .16, .5, 1, 0, 1.8, 0, .05, 10); b.ball('#fff3b0', .3, 0, 2.5, 0); }
    if (kind == 'barrel') { b.cyl('#a8623a', .62, .62, 1.5, 0, .1, 0, .05, 12, [Math.PI / 2, 0, 0]); for (const z of [-.45, .45]) b.cyl(INK, .66, .66, .14, 0, .1, z, 0, 12, [Math.PI / 2, 0, 0]); }
    if (kind == 'fin') { b.box('#4f7fb5', .14, 1.1, .9, 0, .2, 0, .06, [-.5, 0, 0]); b.box('#4f7fb5', .12, .7, .5, 0, 0, -1.9, .06, [-.4, 0, 0]); }
    const o = b.mesh(mats.decor); m.root.add(o);
    return { o, kind, x, z, i };
  });
  return t => {
    for (const { o, kind, x, z, i } of all) {
      const a = t * .8 + i * 2;
      // a fin goes its rounds
      if (kind == 'fin') { const r = 5 + i % 3, q = t * .45 * (i % 2 ? 1 : -1) + i; o.position.set(x + Math.cos(q) * r, SEA + Math.sin(a) * .06, z + Math.sin(q) * r); o.rotation.y = -q + (i % 2 ? 0 : Math.PI); continue; }
      o.position.set(x, SEA + Math.sin(a) * .14, z); o.rotation.set(Math.sin(a * .9) * .12, i, Math.cos(a) * .14);
    }
  };
}

// nothing left above the water here
const gap = (s, x, z, w, l) => { for (let i = 0; i < w; i++) for (let k = 0; k < l; k++) for (let y = 0; y < 6; y++) s.del(x + i, y, z + k); };

function galleon(P, m, b) {
  const s = new Plan('galleon'), h = hull(s, {
    x: -1, z: 1, len: 41, wide: 11, along: 'x', deck: 4, rail: 6, top: '#7a3f28',
    shape: t => t > .5 ? Math.sqrt(Math.max(0, 1 - ((t - .5) / .54) ** 2)) : t < -.8 ? .8 : 1,
    side: y => y == 0 ? '#5a2d22' : y == 2 ? YEL : y == 3 ? '#a8623a' : '#8a4a30', planks: plank,
  });
  // the captain's cabin with the poop deck on top, and a raised bow
  for (let u = -20; u <= -12; u++) {
    const w = h.half(u);
    for (let v = -w; v <= w; v++) {
      const edge = Math.abs(v) == w || u == -20 || u == -12;
      if (edge) for (let y = 5; y < 8; y++) h.put(u, y, v, y == 6 && (u == -20 ? v % 2 : u % 2) && u != -12 ? '#ffe27a' : '#8a4a30', y == 6 && u != -12 ? { glass: 1 } : {});
      h.put(u, 8, v, edge ? '#7a3f28' : plank(u + 40, v + 20));
      if (edge && u != -12) h.put(u, 9, v, (u + v) % 2 ? YEL : '#7a3f28');
    }
  }
  h.cut(-12, 5, -1, 1, 3, 3); h.cut(-20, 5, -1, 1, 3, 3);
  rise(s, -13 + 1, 5, 2, 4, 2, 'w', 1, () => '#c98a52'); // up to the poop, along the south rail
  h.fill(10, 5, -3, 6, 2, 7, (i, j, k) => j ? plank(i, k) : '#8a4a30');
  rise(s, 7, 5, 0, 2, 3, 'e', 1, () => '#c98a52', 0);
  // holes to the gun deck: one in the deck with stairs, doors at the water, gun ports
  h.cut(-3, 4, -3, 6, 1, 2);
  rise(s, -4, 1, -2, 4, 2, 'e', 1, () => '#c98a52');
  for (const u of [-7, 4]) for (const v of [-5, 5]) h.cut(u, 1, v, 3, 3, 1);
  for (const u of [-14, -11, 0, 9]) for (const v of [-5, 5]) h.del(u, 2, v);
  for (const u of [-10, 8]) for (const v of [-3, 3]) h.fill(u, 1, v, 2, 1, 1, INK);
  for (const [u, v] of [[-16, -3], [-16, 3], [12, 0]]) h.fill(u, 1, v, 2, 2, 1, (i, j) => j ? '#ffcb1f' : '#8d5a3a');
  // cover on deck
  h.fill(-9, 5, -3, 2, 2, 2, '#d9a866'); h.fill(5, 5, 2, 2, 2, 2, '#c98a52'); h.fill(-5, 5, 2, 1, 1, 3, INK);
  // the bowsprit, a plank to walk
  for (let i = 0; i < 6; i++) h.put(19 + i, 5, 0, i % 2 ? '#8a4a30' : YEL);
  h.fill(-1, 4, -9, 1, 1, 4, '#d9a866');
  // masts never break. Nests, yards and sails hang on them and do
  for (const [u, top, wide] of [[-9, 24, 4], [5, 28, 5]]) {
    const x = -1 + u, z = 1;
    fix(m, x, 5, z, 1, top - 5, 1);
    b.cyl('#8a4a30', .3, .55, top - 5, x + .5, 5 + (top - 5) / 2, z + .5, .06, 10);
    for (const y of [10, top - 6]) b.cyl(INK, .6, .6, .4, x + .5, y, z + .5, 0, 10);
    s.fill(x - 2, top - 4, z - 2, 5, 1, 5, (i, j, k) => i == 2 && k == 2 ? null : plank(i, k));
    for (let i = -2; i < 3; i++) for (const q of [-2, 2]) if (i % 2 == 0 && i) s.set(x + i, top - 3, z + q, '#7a3f28');
    s.fill(x + 1, top - 7, z - wide, 1, 1, wide * 2 + 1, '#7a3f28');
    // a grin with an eye patch on the big sail
    const face = ['.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..'];
    for (let j = 0; j < 7; j++) for (let k = -wide + 1; k < wide; k++) s.set(x + 1, top - 8 - j, z + k, wide == 5 && face[j][k + 4] == '#' ? '#3a2a55' : j % 3 == 2 ? '#ff6f61' : CREAM, { glass: 1 });
  }
  P.push(s);
}

export function match() {
  const m = newMap('sea', 44, 44, WAIT), P = [], b = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: SEA, land: [.1, .1] });
  m.hazard = (x, y, z) => y < .5 ? 'shark' : '';
  galleon(P, m, b);

  // ---------- the cargo ship, north
  const cargo = new Plan('cargo'), c = hull(cargo, {
    x: -2, z: -33, len: 73, wide: 13, along: 'x', deck: 4, rail: 7, top: CREAM,
    shape: t => t > .8 ? 1 - (t - .8) * 3.6 : 1, side: y => y == 0 ? '#b8303f' : y == 1 ? CREAM : '#2b5f9e', planks: (u, v) => (u + v) % 2 ? '#7f93a8' : '#8b9fb3',
  });
  for (const u of [-20, -2, 16]) c.cut(u, 1, 6, 3, 3, 1);
  for (const x of [-22, 14]) { rise(cargo, x, 1, -33, 4, 2, 'e', 1, stripe); c.cut(x + 2, 4, 0, 5, 1, 2); }
  for (const [u, v] of [[-12, -3], [6, 2], [22, -3]]) c.fill(u, 1, v, 3, 2, 3, '#d9a866');
  P.push(cargo);
  const stacks = new Plan('stacks'), box = (...a) => can(stacks, ...a);
  const R = ['#e8433f', '#f2605a'], B = ['#2f6df6', '#4a82f8'], O = ['#ff8a1e', '#ffa047'], G = ['#35c46a', '#52d883'], W = ['#f4efe2', '#dfe6ee'], T = ['#23a99b', '#3fc0b2'];
  box(-17, 5, -38, ...R, 1); box(-17, 8, -38, ...B, 1); box(-10, 5, -38, ...O, 1); box(-17, 5, -30, ...T, 1); box(-9, 5, -32, ...B); box(-9, 8, -32, ...W);
  box(3, 5, -38, ...G, 1); box(3, 8, -38, ...R, 1); box(3, 11, -38, ...O, 1); box(10, 5, -38, ...W, 1); box(5, 5, -31, ...O, 1); box(12, 5, -31, ...B, 1); box(12, 8, -31, ...R, 1);
  box(20, 5, -36, ...T); box(24, 5, -34, ...R); box(20, 8, -36, ...G);
  P.push(stacks);
  // the bridge house is a real building. Its ground floor sits in the hull
  const house = building('house', -37, -38, 10, 11, 15, '#f6efe2', '#3b6a94', { floor: '#9fb0c2', band: '#e8433f', open: [['e', 4, 3, 0], ['e', 4, 3, 1], ['e', 4, 3, 2], ['s', 3, 3, 1], ['n', 3, 3, 1], ['w', 4, 2, 2]] });
  house.fill(-34, 15, -35, 3, 4, 4, (i, j) => j == 2 ? CREAM : '#e8433f');
  for (let x = -37; x < -27; x++) for (let z = -38; z < -27; z++) for (let y = 0; y < 5; y++) cargo.del(x, y, z);
  P.push(house);
  // the gantry crane goes over everything
  const CX = -1, JY = 24;
  for (const z of [-39, -28]) { fix(m, CX, 5, z, 2, JY - 5, 1); for (let y = 5; y < JY; y += 2) b.box(stripe(y >> 1), 1.9, 2, .9, CX + 1, y + 1, z + .5, .06); }
  fix(m, CX, JY, -42, 2, 1, 40);
  for (let i = 0; i < 20; i++) b.box(stripe(i), 1.9, .9, 2, CX + 1, JY + .5, -41 + i * 2, .05);
  b.box(CYAN, 2.4, 2, 2.4, CX + 1, JY + 2, -36, .07); fix(m, CX, JY + 1, -37, 2, 2, 2);
  const load = new Plan('load');
  can(load, CX - 2, 16, -11, '#ffcb1f', '#ffd968', 1); load.fill(CX, 19, -10, 1, 5, 1, '#3a2f5c');
  P.push(load);

  // ---------- the trawler, south west
  const fish = new Plan('trawler'), f = hull(fish, {
    x: -32, z: 22, len: 35, wide: 11, along: 'z', deck: 4, rail: 5, top: '#ffcb1f',
    shape: t => t > .45 ? Math.sqrt(Math.max(0, 1 - ((t - .45) / .6) ** 2)) : 1, side: y => y == 0 ? '#1d3f4f' : y == 3 ? CREAM : '#1f9c8e', planks: plank,
  });
  f.cut(-7, 1, 5, 3, 3, 1); f.cut(5, 1, 5, 3, 3, 1); f.cut(-17, 1, -1, 1, 3, 3);
  rise(fish, -33, 1, 11, 2, 4, 's', 1, () => '#c98a52'); f.cut(-9, 4, -1, 5, 1, 2);
  f.fill(2, 5, -3, 7, 5, 7, (i, j, k) => { const e = i == 0 || i == 6 || k == 0 || k == 6; return j == 4 ? '#e8433f' : !e ? null : j == 2 && i % 3 && k % 3 ? '#7fd8f0' : CREAM; });
  f.cut(2, 5, -1, 1, 3, 3); f.cut(8, 5, -1, 1, 3, 3); f.fill(4, 10, -1, 2, 3, 2, (i, j) => j == 1 ? CREAM : '#e8433f');
  f.fill(-15, 5, -3, 3, 2, 3, '#4fa3e0'); f.fill(-14, 5, 2, 2, 2, 2, '#ff8a1e');
  P.push(fish);
  // its boom with the net, and the big catch in it
  fix(m, -32, 5, 15, 1, 14, 1); b.cyl('#ffcb1f', .25, .45, 14, -31.5, 12, 15.5, .06, 10);
  fix(m, -32, 18, 4, 1, 1, 11); b.box('#ffcb1f', .6, .6, 12, -31.5, 18.5, 9.8, .05);
  const net = new Batch(); net.beam(INK, .05, [0, 0, 0], [0, -4, 0]); net.ball('#4fa3e0', 1.7, 0, -5.4, 0, .07, 1.1); net.ball(CREAM, .42, .8, -4.9, 1.2, .04); net.ball(INK, .2, 1, -4.9, 1.55, 0); net.ball(CREAM, .42, -.8, -4.9, 1.2, .04); net.ball(INK, .2, -1, -4.9, 1.55, 0);
  net.box('#2f7fc0', .2, 1.3, 1, 0, -7.2, -.4, .05, [.5, 0, 0]); net.box('#1c1230', 1.1, .14, .2, 0, -5.9, 1.55, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; net.beam(CREAM, .05, [0, -3.6, 0], [Math.cos(a) * 1.9, -5.4, Math.sin(a) * 1.9], 0, 4); net.beam(CREAM, .05, [Math.cos(a) * 1.9, -5.4, Math.sin(a) * 1.9], [0, -7.3, 0], 0, 4); }
  m.ball = net.mesh(mats.decor); m.ball.position.set(-31.5, 18.2, 5); m.root.add(m.ball);

  // ---------- the yacht, south east
  const yacht = new Plan('yacht'), y = hull(yacht, {
    x: 30, z: 20, len: 41, wide: 13, along: 'z', deck: 4, rail: 4, top: CREAM,
    shape: t => t > .3 ? Math.sqrt(Math.max(0, 1 - ((t - .3) / .74) ** 2)) : 1, side: q => q == 0 ? '#3b2b66' : q == 1 ? PINK : '#ffffff', planks: (u, v) => v % 2 ? '#e0b070' : '#d6a462',
  });
  y.cut(-20, 1, -2, 1, 3, 5); y.cut(-8, 1, -6, 3, 3, 1); y.cut(6, 1, -6, 3, 3, 1);
  rise(yacht, 31, 1, 2, 2, 4, 's', 1, () => CREAM); y.cut(-16, 4, 1, 5, 1, 2);
  // the saloon, glass all round, with a sun deck and the helipad on top
  y.fill(-11, 5, -5, 19, 4, 11, (i, j, k) => { const e = i == 0 || i == 18 || k == 0 || k == 10; return j == 3 ? (e ? PINK : i > 4 && i < 12 && k > 1 && k < 9 ? (k == 3 || k == 7 || i == 8 && k > 3 && k < 7 ? YEL : '#3b2b66') : '#f4f7ff') : !e ? null : j == 0 || i % 5 == 0 && (k == 0 || k == 10) || (k % 5 == 0 && i % 18 == 0) ? '#ffffff' : '#54c8ee'; });
  for (let q = -10; q < 8; q++) for (const v of [-5, 5]) for (const j of [6, 7]) if ((q + 11) % 5) y.put(q, j, v, '#54c8ee', { glass: 1 });
  y.cut(-11, 5, -2, 1, 3, 5); y.cut(7, 5, -1, 1, 3, 3); y.cut(0, 5, -5, 3, 3, 1); y.cut(-6, 5, 5, 3, 3, 1);
  rise(yacht, 33, 5, 11, 2, 4, 's', 1, () => CREAM); y.cut(-7, 8, 3, 4, 1, 2);
  for (const v of [-3, 2]) y.fill(-9, 9, v, 3, 1, 1, (i) => i ? CYAN : '#ffffff');
  y.fill(9, 5, -2, 4, 1, 5, (i, j, k) => i % 3 && k % 4 ? '#37d3f5' : '#ffffff');
  P.push(yacht);

  // ---------- lighthouse rock, north east, and a small wreck, south
  const rock = new Plan('rock', {});
  for (let x = -8; x < 9; x++) for (let z = -7; z < 8; z++) {
    const r = Math.hypot(x / 8, z / 7), top = Math.round((1 - r) * 5.5 + hash(3, x * 31 + z) * 1.1);
    if (r < 1.02 && x < 7) for (let j = 0; j < Math.max(1, Math.min(4, top)); j++) rock.set(34 + x, j, -12 + z, j == Math.min(4, top) - 1 && j > 1 ? '#6fbf5a' : ['#8b84a0', '#9c95b0', '#7d7692'][(x * 7 + z * 5 + j + 99) % 3]);
  }
  P.push(rock);
  for (let j = 0; j < 8; j++) b.cyl(j % 2 ? CREAM : '#e8433f', 1.75 - j * .07, 1.82 - j * .07, 2, 34.5, 4 + j * 2 + 1, -11.5, .07, 18);
  b.cyl(INK, 2.6, 2.2, .5, 34.5, 20.2, -11.5, .06, 18); b.cyl('#ffe27a', 1, 1, 1.8, 34.5, 21.4, -11.5, .06, 12); b.cyl('#e8433f', .1, 1.6, 1.3, 34.5, 23, -11.5, .07, 14);
  m.posts.push({ x: 34.5, z: -11.5, r: 1.75, h: 20 }); fix(m, 33, 20, -13, 3, 1, 3); fix(m, 34, 21, -12, 1, 2, 1);
  const gallery = new Plan('gallery');
  gallery.fill(31, 12, -15, 7, 1, 7, (i, j, k) => i > 1 && i < 5 && k > 1 && k < 5 ? null : pier(i, j, k)); fix(m, 33, 12, -13, 3, 1, 3);
  P.push(gallery);

  // ---------- docks: wide enough to fight on, from ship to ship
  const dock = new Plan('docks'), d = (x, z, w, l) => dock.fill(x, 0, z, w, 1, l, pier);
  d(-27, -26, 52, 4); d(-24, -22, 4, 18); d(21, -22, 4, 22); d(-27, 7, 4, 30); d(-26, 7, 48, 4); d(20, 0, 4, 38); d(-23, 30, 43, 4); d(-4, 11, 4, 19); d(25, -14, 5, 4); d(-39, -25, 12, 4); d(-41, -21, 4, 25); d(-37, -2, 14, 4);
  d(-9, -14, 15, 8); d(6, -11, 15, 4);
  // ways through for the boats, short enough to jump
  for (const [x, z, w, l] of [[-19, 30, 5, 4], [14, 30, 5, 4], [-4, 13, 4, 5], [21, -21, 4, 5], [-24, -20, 4, 4], [-41, -15, 4, 4]]) gap(dock, x, z, w, l);
  rise(dock, -27, 0, -22, 1, 1, 'e', 1, () => YEL);
  // gangways up to the decks
  rise(dock, -14, 0, -27, 1, 1, 'e', 1, () => YEL);
  for (const [x, z, dir, wide, len] of [[9, -24, 'e', 2, 8], [-13, 8, 'w', 2, 8]]) rise(dock, x, 1, z, len, wide, dir, 2, i => stripe(i), 3);
  dock.fill(17, 0, -26, 4, 5, 4, pier); dock.fill(-16, 0, 7, 3, 5, 3, pier);
  for (const [x, z] of [[-22, 31], [10, 30], [-8, -12], [3, -9], [-40, -18], [21, -6], [-25, 30], [21, 33]]) crateStack({ fill: (x, y, z, ...a) => dock.fill(x, y + 1, z, ...a), set: (x, y, z, ...a) => dock.set(x, y + 1, z, ...a) }, x, z);
  for (const [x, z, w, l] of [[-20, -23, 4, 1], [8, -23, 1, 2], [-24, -12, 2, 1], [-10, 8, 1, 2], [6, 9, 1, 2], [14, 7, 1, 2], [20, 14, 2, 1], [-9, 31, 1, 3], [3, 31, 1, 2], [-2, 20, 2, 1], [-39, -8, 2, 1], [-31, -1, 1, 2]]) dock.fill(x, 1, z, w, 2, l, (i, j) => j ? CREAM : '#2f9fd0');
  // the bar at the south dock, and a loose raft of barrels in every corner
  dock.fill(-7, 0, 34, 12, 1, 7, pier); dock.fill(-6, 1, 39, 10, 3, 1, (i, j) => j == 1 && i % 3 ? null : '#ffb52e'); for (const x of [-6, 3]) dock.fill(x, 1, 35, 1, 4, 1, '#8d5a3a');
  dock.fill(-7, 5, 34, 12, 1, 7, i => i % 2 ? PINK : CREAM); dock.fill(-3, 1, 37, 5, 1, 1, '#d9a866'); dock.fill(3, 1, 39, 1, 4, 1, '#8d5a3a'); dock.fill(-6, 4, 39, 10, 1, 1, '#ffb52e');
  d(-40, 36, 3, 5); d(12, 39, 7, 2); d(37, -28, 4, 6); d(37, -5, 3, 4); d(8, 18, 6, 5); d(-18, 17, 6, 5); d(-12, 12, 3, 5); d(11, 11, 3, 7);
  P.push(dock);
  m.plans = P;

  for (const [x, z] of [[-6, -12.5], [-15, 19.5], [11, 20.5], [-38.5, 39.2], [39, -25]]) pad(b, m, x, 1, z, 30);
  pad(b, m, -38.5, 1, -23, 27);
  // lamps on the docks, ropes between ships
  for (const [x, z] of [[-23.5, -22.5], [24.5, -14.5], [-23.5, 33.5], [20.5, 30.5], [-40.5, 2.5], [-3.5, 29.5]]) { b.cyl(INK, .09, .12, 3.6, x, 2.8, z, 0, 7); b.ball('#fff3b0', .34, x, 4.8, z); m.posts.push({ x, z, r: .12, h: 4.6 }); }
  for (const [a, e, q] of [[[-9.5, 20, 1.5], [-31.5, 19, 15.5], 3], [[4.5, 24, 1.5], [34.5, 20, -11.5], 4], [[4.5, 24, 1.5], [30, 13, 12], 3], [[-9.5, 20, 1.5], [-.5, 24.5, -28], 3]]) {
    b.rope('#d9a866', .07, a, e, q);
    for (let i = 1; i < 12; i++) { const t = i / 12; b.box([PINK, YEL, CYAN, '#35c46a'][i % 4], .06, .9, .7, a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * q - .5, a[2] + (e[2] - a[2]) * t, 0, [0, 0, i % 2 * .3]); }
  }
  m.root.add(b.mesh(mats.decor, true));
  const ring = foam(m, SEA + .08);
  const bob = floaters(m, [['buoy', 18, -13], ['buoy', -12, -6], ['barrel', 14, 26], ['barrel', -18, 24], ['buoy', 37, 38], ['barrel', 36, 1], ['fin', 8, 24], ['fin', -14, 14], ['fin', 12, -16], ['fin', -33, -12], ['barrel', -13, 38]]);
  m.tick = t => { ring.material.opacity = .55 + Math.sin(t * 1.6) * .3; bob(t); };

  m.labels.push({ t: 'BANANA LINE', c: YEL, x: -2, y: 2.6, z: -25.96, w: 9 }, { t: 'FISH', c: CYAN, x: -25.96, y: 2.6, z: 22, w: 4, ry: Math.PI / 2 }, { t: 'JUICE', c: '#ff8ac0', x: -1, y: 5.4, z: 33.96, w: 5, ry: Math.PI });
  m.spawns = [[-22, 1, -6], [23, 1, -9], [-38.5, 1, -3], [-28, 1, .5], [-25, 1, 24], [-14, 1, 32], [8, 1, 32], [21, 1, 22], [-25.5, 5, -31.5], [30, 5, -33], [38.5, 1, -3], [-2, 1, 24], [5, 1, -24.5], [-38.5, 1, 36.9]].map(p => spot(...p));
  m.crates = [[16, 5, 1.5], [-14, 9, 1], [1, 5, -33], [-4.5, 5, -33], [-32, 5, 35], [30.5, 9, 24], [-3, 1, -8], [38.3, 1, -4], [-26, 1, -23.5], [6, 1, 32], [-31.5, 10, 29.2]].map(p => V(...p));
  m.spots = { banana: V(0, 5, 3.5), chopper: spot(30.5, 9, 22, Math.PI), boat: spot(3, 0, 13.5, 0), boat2: spot(-1, 0, -16.3, Math.PI / 2), boat3: spot(42, 0, -2, 0),
    power: [[2.8, 25, 1.5], [-11.2, 21, 1.5], [0, 25, -4], [-31.5, 19, 5], [32, 13, -14.5], [22, 6, 1.5], [1.6, 19, -9.5], [-29.5, 15, -29.5], [13, 11, -29.5], [31, 5, 35], [-3, 1, 26], [38.5, 1, -27], [-22.5, 1, -16], [5, 1, 2.8]].map(p => V(...p)) };
  // rounds on the water, for the bots
  m.lanes = [
    [[-16.5, 33], [-16.5, 25], [-8, 24], [-7.5, 15.5], [-2, 15.5], [3.5, 16], [5, 26], [16.5, 27], [16.5, 37], [8, 38], [7.5, 42.4], [-10, 42.4], [-12, 38], [-16.5, 37]],
    [[16, -18.5], [0, -18.5], [-17, -18.5], [-22.5, -18.2], [-32, -17.5], [-33, -13], [-42.5, -13], [-42.5, -41.7], [0, -41.7], [36, -41.7], [39, -36], [35, -27], [28, -20], [22.5, -18.5]],
    [[42.4, -41.7], [42.4, 42.5], [-42.5, 42.5], [-42.5, -41.7]],
  ];
  return m;
}

export const duel = () => arena({
  kind: 'sea1v1', sky: SKY, hemi: HEMI, sea: -.5, land: [.1, .1],
  skin: { wall: ['#c5643e', '#2b6f9e'], shield: ['#e8433f', '#23a99b'], pane: ['#ff8a1e', '#2f6df6'], tower: ['#b9713f', '#3f8fb0'], low: ['#d9a866', '#6fc7c0'], glass: ['#ffe27a', '#8ff0ff'] },
  mid: ['#8a4a30', '#b9713f', '#a8623a'], tiles: ['#c98a52', '#b9713f', '#a7794f', INK, '#e8b878'],
  ground(m, g) { g.box('#5a2d22', 34.6, 3, 44.6, 0, -1.55, 0, .08); g.box(YEL, 35, .5, 45, 0, -.3, 0, .05); },
  cover(both, hole, capped, S) {
    // barrels, cannons and a mast instead of walls
    both(-14, 0, 8, 4, 3, 2, (i, j) => j == 1 ? INK : j ? S.pane : S.low); both(-9, 0, 9, 1, 5, 1, capped(S.tower, 4));
    both(5, 0, 8, 2, 3, 2, (i, j) => j % 2 ? INK : S.low); both(8, 0, 8, 2, 2, 2, (i, j) => j ? INK : S.low);
    both(11, 0, 1, 1, 5, 3, capped(S.tower, 4)); both(11, 0, 6, 1, 5, 3, capped(S.tower, 4)); both(11, 3, 4, 1, 2, 2, S.glass, { glass: 1 });
    both(-3, 0, 9, 4, 2, 1, capped(S.low, 1)); both(-11, 0, 16, 3, 2, 1, INK);
    both(-15, 0, 0, 4, 2, 1, capped(S.low, 1)); both(-12, 0, 4, 1, 3, 2, capped(S.pane, 2));
  },
  out(m, b, twice) {
    twice((s, a) => {
      // a mast with a sail at each end, rigging down to the corners
      const z = s * 23; b.cyl('#8a4a30', .35, .6, 24, 0, 10, z, .07, 10); b.beam('#7a3f28', .3, [-9, 19, z], [9, 19, z]); b.beam('#7a3f28', .25, [-7, 12, z], [7, 12, z]);
      for (let i = 0; i < 6; i++) b.box(i % 2 ? (s > 0 ? '#ff6f61' : '#4fa3e0') : CREAM, 14.5 - Math.abs(i - 2.5), 1.15, .25, 0, 18.3 - i * 1.13, z - s * .5 - Math.sin((i + .5) / 6 * Math.PI) * s * .9, .04);
      for (const x of [-16.5, 16.5]) b.rope('#d9a866', .07, [0, 21, z], [x, 10, s * 15], 1);
      b.cyl(INK, .8, .8, .5, 0, 21, z, 0, 12); b.box(s > 0 ? PINK : CYAN, .1, 1.3, 2.4, 0, 22.4, z + 1.2, .05);
    });
  },
});
