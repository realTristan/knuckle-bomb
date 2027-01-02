// Deep Line: a big station far under the ground, the second map of Zombies. The great hall in the middle with a through
// line, a clock tower, a gallery and two shops. Four more areas open later: ticket hall, platforms with a line of their
// own, old tunnels (half of them under water) and the depot. Trains: subway.train.js. Also works in a normal match.
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry } from 'three';
import { G, V, rng } from '../core.js';
import { Plan, Batch, building, crateStack, rise, pad, fix, newMap, spot, mats, INK, CREAM, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';
import { makeAreas } from './areas.js';
import { LINES, at, trains } from './subway.train.js';

const SKY = ['#120e22', '#2c2346', '#ffd9a0', 1.5], HEMI = ['#ffe9c8', '#5f5680', 1.75], FOG = [10, 72], LID = 12;
const FLOOR = '#6f6787', TILE = '#7d7596', GROUT = '#5b5374', BED = '#332b48', RAIL = '#c3c8dc', SLEEPER = '#6a4a42';
const TEAL = '#3f9c98', MUSTARD = '#efb743', RED = '#e0525f', STEEL = '#8d93a8', IRON = '#514868', CONCRETE = ['#a39aae', '#968da3'], PLANK = ['#b57d52', '#96603f', '#a8704a'];
const GLASS = '#ffd98a', LINE = '#ffc23d', LAMP = '#ffd27a', SKYBLUE = '#5ff2ff', LIME = '#a6ff5c', PINK = '#ff4f9a';

// the walls between the areas, as in areas.js. Both lines and their tunnel mouths stay clear of the gates
const BARS = [
  { a: 0, b: 1, axis: 'z', at: -45, from: -44, to: 44, doors: [-26, 13] },
  { a: 0, b: 2, axis: 'x', at: -45, from: -44, to: 44, doors: [-18, 13] },
  { a: 0, b: 3, axis: 'x', at: 44, from: -44, to: 44, doors: [-18, 16] },
  { a: 0, b: 4, axis: 'z', at: 44, from: -44, to: 44, doors: [-20, 13] },
  { a: 1, b: 2, axis: 'z', at: -45, from: -60, to: -44, doors: [-50] },
  { a: 2, b: 4, axis: 'x', at: -45, from: 44, to: 60, doors: [50] },
  { a: 3, b: 1, axis: 'x', at: 44, from: -60, to: -44, doors: [-55] },
  { a: 4, b: 3, axis: 'z', at: 44, from: 44, to: 60, doors: [50] },
];
const AREAS = [
  { id: 0, name: 'Great hall', wave: 1, box: [-44, -44, 44, 44],
    spawns: [[-8, -42, 'gap'], [7, -42, 'hole'], [37, -38, 'grave'], [41, 2, 'gap'], [40, 36, 'hole'], [8, 41, 'gap'], [-10, 41, 'hole'], [-38, 38, 'grave'], [-41, 2, 'gap'], [-39, -38, 'grave'], [22, -29, 'hole'], [-22, -29, 'hole']],
    crates: [[-10, -4], [10, -4], [0, 6], [-26, 14], [26, 14], [-12, -28], [14, -27], [-36, 2], [36, 2], [10, 38], [-24, 36], [24, 36], [-10, -38, 5], [10, -38, 5], [-1, -10, 5]],
    power: [[0, -12, 5], [-20, -38, 5], [20, -38, 5], [-1.5, 26, 5], [-35, -8, 5], [35, -8, 5], [-15, 0], [16, 0], [-28, -16], [28, -16], [-8, 18], [8, 18], [-28, 34], [28, 34], [0, -30]],
    players: [[-12, -4], [12, -4], [-12, 10], [12, 10], [0, -24], [-28, -2], [28, -2], [-30, -18], [30, -18], [-30, 36], [30, 36], [-8, 37], [8, 37], [-38, 18], [38, 20], [0, 8]] },
  { id: 1, name: 'Ticket hall', wave: 3, box: [-60, -60, -44, 44],
    spawns: [[-57, -50, 'gap'], [-49, -57, 'hole'], [-57, -12, 'grave'], [-57, 24, 'gap'], [-55, 40, 'hole']], crates: [[-49, -40], [-56, 8], [-49, 30]],
    power: [[-56, -30], [-49, -16], [-56, 16], [-49, 36], [-56, -56]], players: [[-49, -48], [-49, 38]] },
  { id: 2, name: 'Platforms', wave: 6, box: [-44, -60, 60, -44],
    spawns: [[-38, -58, 'gap'], [53, -58, 'hole'], [-8, -47, 'grave'], [24, -47, 'hole'], [55, -47, 'gap']], crates: [[0, -58, 1], [20, -47], [44, -58, 1]],
    power: [[-20, -58, 1], [10, -50.5, 1], [30, -58, 1], [54, -49], [-36, -49]], players: [[-24, -47], [36, -47]] },
  { id: 3, name: 'Old tunnels', wave: 9, box: [-60, 44, 44, 60],
    spawns: [[-56, 57, 'grave'], [-33, 47, 'hole'], [-22, 57, 'gap'], [8, 56, 'gap'], [36, 56, 'hole']], crates: [[-46, 52], [-22, 48], [10, 48], [30, 52]],
    power: [[-57, 48], [-33, 56], [-14, 56], [20, 57], [40, 48]], players: [[-43, 47], [28, 47]] },
  { id: 4, name: 'Depot', wave: 12, box: [44, -44, 60, 60],
    spawns: [[57, -40, 'gap'], [47, -8, 'hole'], [57, 20, 'hole'], [47, 44, 'grave'], [57, 56, 'gap']], crates: [[47, -26], [57, 0], [47, 32], [53, 52]],
    power: [[53, -30, 4], [57, 10], [53, 0, 4], [47, 57], [57, -27]], players: [[48, -42], [48, 55]] },
];
const areas = makeAreas(AREAS, BARS, { wall: 4 });

// ---------- blocks ----------
const flat = (g, c, w, d, x, z, y, turn = 0) => g.box(c, w, .04, d, x, y - .02, z, 0, turn);
// the two lines have a platform on each side, one block up, with a slope at both ends
function platforms() {
  const s = new Plan('platforms', { hard: 1 }), top = i => (i % 3 ? CONCRETE[0] : CONCRETE[1]);
  for (const [z, d, x0, x1] of [[21, 2, -34, 34], [29, 2, -34, 34], [-60, 4, -30, 48], [-52, 3, -30, 48]]) {
    s.fill(x0, 0, z, x1 - x0, 1, d, i => top(i));
    rise(s, x0 - 3, 0, z, 3, d, 'e', 3, top);
    rise(s, x1, 0, z, 3, d, 'w', 3, top);
  }
  return s;
}
const PILLARS = [[-20, -22], [18, -22], [-20, 4], [18, 4], [-36, -26], [34, -26]];
function pillars() {
  const s = new Plan('pillars', { hard: 1 });
  for (const [x, z] of PILLARS) s.fill(x, 0, z, 2, LID, 2, (i, j) => j == 0 || j == LID - 1 ? IRON : j == 3 ? TEAL : j % 2 ? CREAM : '#e4d8c6');
  return s;
}
// the clock in the middle, with stairs to its roof
function tower() {
  const s = new Plan('tower');
  s.fill(-3, 0, -15, 6, 5, 6, (i, j, k) => j == 4 ? IRON : j == 2 && (i % 5 || k % 5) ? GLASS : TEAL);
  rise(s, 3, 0, -13, 5, 2, 'w', 1, i => PLANK[i % 3]);
  return s;
}
function gallery() {
  const s = new Plan('gallery');
  s.fill(-28, 4, -40, 56, 1, 4, (i, j, k) => k == 3 ? RED : (i + k) % 2 ? CREAM : MUSTARD);
  for (const x of [-26, -12, 11, 25]) s.fill(x, 0, -37, 1, 4, 1, STEEL);
  rise(s, 28, 0, -40, 5, 4, 'w', 1, i => PLANK[i % 3]);
  rise(s, -33, 0, -40, 5, 4, 'e', 1, i => PLANK[i % 3]);
  return s;
}
// over the line in the great hall
function footbridge() {
  const s = new Plan('footbridge');
  s.fill(-3, 4, 17, 3, 1, 18, (i, j, k) => (i + k) % 2 ? RED : CREAM);
  for (const x of [-3, -1]) for (const z of [18, 33]) s.fill(x, 0, z, 1, 4, 1, STEEL);
  rise(s, -3, 0, 12, 5, 3, 's', 1, i => PLANK[i % 3]);
  rise(s, -3, 0, 35, 5, 3, 'n', 1, i => PLANK[i % 3]);
  return s;
}
// a shop with a flat roof, easy to get on and off
function shop(name, x, paint, glass, door) {
  const s = building(name, x, -12, 10, 9, 5, paint, glass, { band: CREAM, floor: '#a99da6', open: [[door, 3, 3], ['s', 3, 3]] });
  for (const q of [...s.cells.values()]) if (q.y == 5) s.del(q.x, 5, q.z);
  s.fill(x + 4, 0, -7, 3, 1, 1, i => i % 2 ? CREAM : RED);
  return s;
}
function cover() {
  const s = new Plan('cover');
  for (const [x, z] of [[-14, -2], [12, -2], [-34, 14], [28, 18], [-18, 38], [14, -31]]) crateStack(s, x, z);
  // information stands and the barrier before the stairs down
  for (const [x, z, w, d] of [[-9, -20, 5, 1], [4, -20, 5, 1], [-24, -6, 1, 5], [23, -6, 1, 5], [-24, 32, 5, 1], [18, 32, 5, 1], [-6, 6, 1, 3], [5, 6, 1, 3]]) s.fill(x, 0, z, w, 1, d, (i, j, k) => (i + k) % 2 ? MUSTARD : IRON);
  return s;
}
function tickets() {
  const s = new Plan('tickets');
  for (const z of [-38, -24, -6]) {
    s.fill(-58, 0, z, 3, 1, 4, TEAL);
    for (const x of [-58, -56]) for (const v of [0, 3]) s.fill(x, 1, z + v, 1, 2, 1, IRON);
    s.fill(-58, 3, z, 3, 1, 4, (i, j, k) => k % 3 ? CREAM : RED);
  }
  for (let z = -14; z <= 10; z += 4) s.fill(-52, 0, z, 1, 1, 2, (i, j, k) => k ? STEEL : RED);
  s.fill(-59, 0, 30, 2, 2, 7, (i, j, k) => k % 2 ? TEAL : STEEL);
  crateStack(s, -54, -30);
  return s;
}
function tunnels() {
  const s = new Plan('tunnels', { hard: 1 }), brick = (i, j, k) => ['#8a5a52', '#9a675a', '#7d504d'][(i + j * 2 + k) % 3];
  for (const [x, z] of [[-38, 45], [-28, 50], [-8, 45]]) s.fill(x, 0, z, 1, 4, 10, brick);
  return s;
}
// what floats about in the flooded part
function flood() {
  const s = new Plan('flood');
  for (const [x, z] of [[2, 52], [14, 50], [25, 52]]) { s.fill(x, 0, z, 2, 1, 2, (i, j, k) => PLANK[(i + k) % 3]); s.set(x, 1, z, PLANK[1]); }
  return s;
}
// parked trains to run through, containers, and the way up
function depot() {
  const s = new Plan('depot');
  for (const [z, c] of [[-36, RED], [-6, TEAL], [26, MUSTARD]]) {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 12; k++) {
      const side = i == 0 || i == 3, end = k == 0 || k == 11;
      for (let y = 0; y < 3; y++) {
        if (!side && !end || i == 0 && k > 4 && k < 8 || end && !side) continue;
        const pane = side && y == 1 && k % 3;
        s.set(51 + i, y, z + k, pane ? GLASS : y == 0 ? IRON : c, { glass: pane ? 1 : 0 });
      }
      s.set(51 + i, 3, z + k, side ? CREAM : STEEL);
    }
  }
  rise(s, 47, 0, -33, 4, 2, 'e', 1, i => i % 2 ? STEEL : '#a4a9bd');
  rise(s, 47, 0, -2, 4, 2, 'e', 1, i => i % 2 ? STEEL : '#a4a9bd');
  for (const [z, c] of [[-22, '#4f8a64'], [44, '#d9783f']]) s.fill(56, 0, z, 3, 3, 5, (i, j, k) => k % 2 ? c : IRON);
  return s;
}

// ---------- what never breaks and what is only looked at ----------
function ground(g, r) {
  flat(g, FLOOR, 132, 132, 0, 0, 0);
  for (let x = -60; x < 60; x += 4) for (let z = -60; z < 60; z += 4) if ((x + z) / 4 & 1) flat(g, r() < .14 ? GROUT : TILE, 3.9, 3.9, x + 2, z + 2, .012);
  for (const L of LINES) {
    const a = L.x0 - 1, b = L.x1 + 1, mid = (a + b) / 2;
    flat(g, BED, b - a, 4, mid, L.z, .03);
    for (let x = a + .6; x < b; x += 1.25) flat(g, SLEEPER, .45, 3, x, L.z, .06);
    for (const v of [-.9, .9]) g.box(RAIL, b - a, .1, .16, mid, .08, L.z + v, 0);
  }
  // the yellow lines that say where to wait
  for (const [z, x0, x1] of [[22.75, -34, 34], [29.25, -34, 34], [-56.25, -30, 48], [-51.75, -30, 48]]) flat(g, LINE, x1 - x0, .3, (x0 + x1) / 2, z, 1.012);
  // arrows on the floor from the middle to the gates
  for (const [x, z, a] of [[-34, -23, Math.PI / 2], [-34, 16, Math.PI / 2], [-15.5, -34, 0], [15.5, -34, 0], [34, -17, -Math.PI / 2], [34, 16, -Math.PI / 2], [-15.5, 34, Math.PI], [19, 34, Math.PI]]) {
    for (let i = 0; i < 3; i++) for (const v of [-1, 1]) flat(g, LINE, 1.3, .28, x - Math.sin(a) * i * 1.1 + Math.cos(a) * v * .45, z - Math.cos(a) * i * 1.1 - Math.sin(a) * v * .45, .02, a - v * .7);
  }
}
// where zombies come out: a broken grate with its bars bent up
function holes(b, r) {
  for (const A of AREAS) for (const [x, z] of A.spawns) {
    b.cyl(INK, 1.15, 1.15, .03, x, .03, z, 0, 10);
    for (let i = 0; i < 7; i++) { const a = i * .9 + r(), d = 1.1 + r() * .25; b.box(i % 2 ? CONCRETE[1] : TILE, .5, .16, .35, x + Math.cos(a) * d, .08, z + Math.sin(a) * d, .03, [r() * .5 - .25, a, r() * .5 - .25]); }
    for (const v of [-.5, .15]) b.beam(IRON, .06, [x + v, .06, z - .9], [x + v + .25, .45 + r() * .3, z - .15], .02, 5);
  }
}
// the walls of the whole station, up to the ceiling, with posters
function shell(m, r) {
  for (const [ax, q] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
    const b = new Batch(), put = (c, w, h, u, y, out, ink = 0) => b.box(c, ax ? w : .4, h, ax ? .4 : w, ax ? u : q * (60.25 + out), y, ax ? q * (60.25 + out) : u, ink);
    for (let u = -57, i = 0; u <= 57; u += 6, i++) {
      put(i % 2 ? '#d9cfc0' : '#e8dfcf', 6, 3.4, u, 1.7, 0); put(TEAL, 6, .6, u, 3.7, -.04); put('#4a4168', 6, 8.6, u, 8.3, 0);
      put(IRON, .5, LID + .6, u + 3, LID / 2, -.12, .05);
      if (i % 3 == 1) { put(INK, 2.8, 2, u, 2, -.12); put([RED, MUSTARD, SKYBLUE, PINK][r() * 4 | 0], 2.5, 1.7, u, 2, -.16); put(CREAM, 1.2, .35, u - .3, 2.3, -.2); put(INK, .8, .8, u + .5, 1.65, -.2); }
    }
    m.root.add(b.mesh(mats.decor));
  }
}
// the ceiling looks down only, so a camera above the station sees in
function ceiling(m, glow) {
  const dark = new MeshBasicMaterial({ color: '#221b38' }), b = new Batch(), lamps = new Batch();
  m.own.push(dark);
  const top = new Mesh(new PlaneGeometry(122, 122).rotateX(Math.PI / 2), dark);
  top.position.y = LID + .8;
  for (let z = -48; z <= 48; z += 16) b.box(IRON, 121, .5, .7, 0, LID + .5, z, .05);
  for (let x = -52; x <= 52; x += 13) for (const z of [-48, -32, -16, 0, 16, 32, 48]) {
    if (Math.abs(x) < 4 && z == -16) continue;
    b.beam(INK, .04, [x, LID + .4, z], [x, 9, z], 0, 4); b.cyl(TEAL, .25, .9, .5, x, 8.8, z, .05, 10);
    lamps.cyl(LAMP, .72, .72, .08, x, 8.52, z, 0, 10);
  }
  m.root.add(top, b.mesh(mats.decor), lamps.mesh(glow));
}
// seven strokes for the number of the wave on a shutter
const SEGS = { 1: 'bc', 2: 'abged', 3: 'abgcd', 6: 'afgedc', 9: 'abcdfg' };
const SEG = { a: [0, .7, .6, .18], g: [0, 0, .6, .18], d: [0, -.7, .6, .18], f: [-.3, .35, .18, .7], b: [.3, .35, .18, .7], e: [-.3, -.35, .18, .7], c: [.3, -.35, .18, .7] };
function digits(b, n, x, y) {
  const t = String(n);
  [...t].forEach((ch, i) => { for (const k of SEGS[ch] || '') { const [u, v, w, h] = SEG[k]; b.box(LIME, w, h, .1, x + (i - (t.length - 1) / 2) * 1.05 + u, y + v, .18, 0); } });
}
// the tiled walls between the areas, with a lintel over every gate and a shutter in it while it is closed
function walls(m, glow) {
  const red = new MeshBasicMaterial({ color: '#ff5a6e', transparent: true, opacity: .16, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  m.own.push(red);
  for (const w of BARS) {
    const A = AREAS[w.b], side = w.a ? 1 : -Math.sign(w.at), ry = w.axis == 'x' ? (side > 0 ? 0 : Math.PI) : side * Math.PI / 2, mid = (w.from + w.to) / 2;
    const wall = new Batch(), shut = new Batch(), on = new Batch();
    const turn = w.axis == 'x' ? Math.cos(ry) : -Math.sin(ry), along = u => (u - mid) * turn, set = o => { o.position.set(w.axis == 'x' ? mid : w.at + .5, 0, w.axis == 'x' ? w.at + .5 : mid); o.rotation.y = ry; return o; };
    let u = w.from, n = 0;
    for (const s of [...w.doors, w.to]) {
      for (; u < s; n++) {
        const l = Math.min(4, s - u), x = along(u + l / 2);
        wall.box(n % 2 ? '#d9cfc0' : '#e8dfcf', l - .05, 3.3, .82, x, 1.65, 0, .05); wall.box(TEAL, l, .45, .9, x, 3.55, 0, .03); wall.box(IRON, l, .22, 1, x, 3.9, 0, .04);
        wall.box(GROUT, l - .05, .12, .86, x, 1.1, 0, 0); wall.box(GROUT, l - .05, .12, .86, x, 2.2, 0, 0);
        u += l;
      }
      if (s == w.to) break;
      const x = along(s + 2.5);
      for (const q of [-1, 1]) wall.box(IRON, .5, 5.4, 1.1, x + q * 2.74, 2.7, 0, .06);
      wall.box('#2a2040', 6, 1.2, .7, x, 5.4, 0, .07);
      u = s + 5;
      // a roller shutter, a lock and the wave that opens it
      for (let i = 0; i < 8; i++) shut.box(i % 2 ? STEEL : '#7d8398', 4.98, .6, .2, x, .3 + i * .6, 0, .03);
      shut.box(LINE, 4.98, .3, .24, x, .45, 0, 0);
      shut.box(MUSTARD, 1.1, .8, .14, x, 3.4, .18, .04); for (const q of [-.35, .35]) shut.box(STEEL, .16, .5, .12, x + q, 4, .18, .02); shut.box(STEEL, .86, .16, .12, x, 4.28, .18, .02);
      digits(on, Math.max(A.wave, AREAS[w.a].wave), x, 1.9);
      if (!w.a) {
        const z = w.axis == 'x' ? w.at + .5 + side * .42 : s + 2.5, X = w.axis == 'x' ? s + 2.5 : w.at + .5 + side * .42;
        m.labels.push({ t: A.name.toUpperCase(), c: [0, SKYBLUE, CREAM, LIME, MUSTARD][w.b], x: X, y: 5.4, z, w: 5, ry });
      }
    }
    // a red haze over a closed wall
    const haze = new Mesh(new PlaneGeometry(w.to - w.from, 3), red);
    haze.position.y = 5.5;
    w.shut = set(new Group()); w.shut.visible = false;
    for (const o of [shut.mesh(mats.decor), on.mesh(glow), haze]) w.shut.add(o);
    m.root.add(w.shut, set(wall.mesh(mats.decor, true)));
  }
}
// small things of each place
function things(m, b, lights, r) {
  const post = (x, z, rad, h, y) => m.posts.push({ x, z, r: rad, h, y });
  // four faces on the clock tower
  for (const [x, z, ry] of [[0, -15.06, Math.PI], [0, -8.94, 0], [-3.06, -12, -Math.PI / 2], [3.06, -12, Math.PI / 2]]) {
    const c = Math.cos(ry), s = Math.sin(ry), flatX = Math.abs(c) > .5;
    b.cyl(CREAM, 1.3, 1.3, .12, x, 3.6, z, .06, 18, flatX ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]);
    b.box(INK, flatX ? .14 : .08, .9, flatX ? .08 : .14, x + s * .1, 3.95, z + c * .1, 0);
    b.box(INK, flatX ? .6 : .08, .14, flatX ? .08 : .6, x + s * .1 + c * .26, 3.6, z + c * .1 - s * .26, 0);
  }
  // capitals of the pillars
  for (const [x, z] of PILLARS) b.box(IRON, 3, 1, 3, x + 1, LID + .3, z + 1, .05);
  // benches
  const bench = (x, z) => { b.box(PLANK[0], 2.4, .14, .7, x, .55, z, .04); b.box(PLANK[2], 2.4, .55, .12, x, 1, z + .36, .04); for (const s of [-1, 1]) b.box(IRON, .14, .5, .6, x + s, .27, z, 0); for (const s of [-.7, .7]) post(x + s, z, .4, .7); };
  for (const [x, z] of [[-15, 17], [12, 17], [-15, 34], [12, 34], [-30, -30], [30, -31], [-49, 20]]) bench(x, z);
  // departure boards on chains
  for (const [x, y, z] of [[-13, 7.4, 16], [13, 7.4, 16], [0, 7.4, -30], [6, 6.6, -47], [-52, 7, -2]]) {
    b.box(INK, 5, 1.7, .4, x, y, z, .07);
    for (const s of [-2, 2]) b.beam(IRON, .05, [x + s, y + .8, z], [x + s, LID + .6, z], 0, 4);
    for (let i = 0; i < 3; i++) for (let k = 0, u = -2.2; u < 1.9; k++) { const w = .3 + r() * .8; for (const v of [-.22, .22]) lights.box(k % 3 == 2 ? LIME : LINE, w, .16, .02, x + u + w / 2, y + .45 - i * .45, z + v, 0); u += w + .25; }
  }
  // ticket hall: a sign over every booth
  for (const z of [-36, -22, -4]) { b.box(INK, .2, .7, 2.6, -55, 4.55, z, .04); lights.box(SKYBLUE, .06, .25, 2, -54.86, 4.55, z, 0); }
  // platforms: a map of the lines and a few signals
  for (const [x, c] of [[-38, LIME], [12, RED], [52, LIME]]) { b.cyl(IRON, .12, .12, 3.4, x, 1.7, -45.8, .04, 7); b.box(INK, .6, 1.2, .5, x, 3.7, -45.8, .05); lights.ball(c, .2, x, 3.95, -46.1, 0, 1, 8); post(x, -45.8, .2, 3.4); }
  // tunnels: pipes with wheels, cables
  for (const [x, z0, z1] of [[-36.75, 45.5, 54.5], [-26.75, 50.5, 59.5], [-6.75, 45.5, 54.5]]) {
    for (const [y, c] of [[1.3, '#b5653f'], [2.4, MUSTARD], [3.2, INK]]) b.beam(c, y > 3 ? .08 : .22, [x, y, z0], [x, y, z1], .04, 8);
    b.cyl(RED, .45, .45, .12, x + .3, 1.3, (z0 + z1) / 2, .04, 10, [0, 0, Math.PI / 2]);
  }
  for (let i = 0; i < 40; i++) { const x = -58 + r() * 52, z = 45.5 + r() * 13.5; b.box(i % 2 ? IRON : SLEEPER, .3 + r() * .6, .08 + r() * .2, .2 + r() * .4, x, .08, z, .02, [0, r() * 3, 0]); }
  // depot: rails under the parked trains, a crane over them, cabinets
  for (const x of [52, 54]) { b.box(RAIL, .16, .08, 100, x, .05, 8, 0); }
  for (const x of [46.5, 58.5]) { b.beam(MUSTARD, .24, [x, 0, 16], [x, 8, 16], .06, 7); post(x, 16, .3, 8); }
  b.box(MUSTARD, 13, .7, .7, 52.5, 8.3, 16, .07); b.beam(IRON, .06, [52, 8, 16], [52, 5.4, 16], 0, 5); b.box(IRON, 1.4, .8, 1.2, 52, 5, 16, .06);
  for (const z of [-40, 12, 40]) { b.box(STEEL, .8, 2.2, 1.6, 59.4, 1.1, z, .06); b.box(LINE, .06, .5, .5, 58.98, 1.6, z, .02); post(59.4, z, .7, 2.2); }
}

// the fog of this map, and no white clouds under the ground
function gloom() {
  const f = G.scene.fog, e = G.world?.env;
  if (f && G.mode != 'horror') [f.near, f.far] = G.world?.map?.haze || FOG;
  if (e) e.clouds.visible = false;
}

export function match() {
  const m = newMap('subway', 60, 60, WAIT), r = rng(71), g = new Batch(), b = new Batch(), lights = new Batch(), glow = new MeshBasicMaterial({ vertexColors: true });
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, stars: true, roof: LID, own: [glow] });
  m.plans = [platforms(), pillars(), tower(), gallery(), footbridge(), shop('news', -40, MUSTARD, '#9fe8d0', 'e'), shop('cafe', 30, RED, GLASS, 'w'), cover(), tickets(), tunnels(), flood(), depot()];
  areas.setup(m);
  ground(g, r); holes(b, r);
  things(m, b, lights, r);
  walls(m, glow);
  shell(m, r);
  ceiling(m, glow);
  // the posts of the tunnel mouths are solid
  for (const L of LINES) for (const x of [L.x0 - 1, L.x1 - 1]) for (const z of [L.z - 3, L.z + 2]) fix(m, x, 0, z, 2, 4, 1);
  const run = trains(m, glow);
  for (const [x, z] of [[-27, -12], [27, -12], [-31, 37], [24, -33]]) pad(b, m, x, 0, z, 20);

  // ---------- the flooded tunnel: a sheet of water with rings on it
  const water = new MeshBasicMaterial({ color: '#2fb6a8', transparent: true, opacity: .5, depthWrite: false }), foam = new MeshBasicMaterial({ color: '#c9fff2', transparent: true, opacity: .45, depthWrite: false });
  m.own.push(water, foam);
  const sheet = new Mesh(new PlaneGeometry(48, 15).rotateX(-Math.PI / 2), water);
  sheet.position.set(20, .3, 52.5);
  const ring = new RingGeometry(.8, 1, 18).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 12 }, () => { const o = new Mesh(ring, foam); o.position.set(-2 + r() * 43, .32, 46.5 + r() * 12); m.root.add(o); return o; });
  m.root.add(sheet);
  // ---------- sparks at the cabinets of the depot
  const zap = new Batch();
  for (const z of [-40, 12, 40]) for (let i = 0; i < 4; i++) zap.beam(SKYBLUE, .04, [58.9, 2.4, z], [58.4 - r() * .5, 2 + r() * 1.4, z + r() * 1.6 - .8], 0, 4);
  const sparks = zap.mesh(glow);
  m.root.add(sparks);

  m.labels.push({ t: 'DEEP LINE', c: MUSTARD, x: 0, y: 4.5, z: -35.96, w: 7 }, { t: 'NEWS', c: CREAM, x: -29.96, y: 4.5, z: -7.5, w: 4, ry: Math.PI / 2 }, { t: 'CAFE', c: CREAM, x: 29.96, y: 4.5, z: -7.5, w: 4, ry: -Math.PI / 2 },
    { t: 'TICKETS', c: SKYBLUE, x: -59.9, y: 5.5, z: -14, w: 7, ry: Math.PI / 2 }, { t: 'KEEP BACK', c: '#ff6a5a', x: 0, y: 5.5, z: -59.9, w: 8 });
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true), lights.mesh(glow));

  m.hold = spot(0, 0, 1);
  m.spots.banana = V(1.5, 5, -12);
  m.trains = { at };
  m.hazard = (x, y, z, t) => (t !== undefined && at(x, y, z, t) ? 'train' : '');
  m.tick = t => {
    gloom(); run();
    for (let i = 0; i < rings.length; i++) { const k = (t * .4 + i * .37) % 1; rings[i].scale.setScalar(.1 + k * 1.3); rings[i].visible = k < .9; }
    sheet.position.y = .3 + Math.sin(t * 1.4) * .03;
    sparks.visible = Math.sin(t * 2.3) + Math.sin(t * .7) > .6 && Math.sin(t * 41) > 0;
  };
  m.props = [
    ...[['gas', -15, -19], ['gas', 15, -19], ['gas', -27, 16], ['gas', 26, -2], ['barrel', -12, 14], ['barrel', 12, 14], ['barrel', -30, -34], ['barrel', 31, -34], ['barrel', -40, 15], ['barrel', 40, 15],
      ['trash', -6, -6], ['trash', 8, -7], ['trash', -34, 34], ['cone', 2, 18], ['cone', -6, 34], ['tire', -24, 39], ['tire', -21.5, 39], ['tire', 24, 39], ['tire', 7, -31], ['tire', -8, -31], ['ball', 4, 38], ['ball', 20, 12], ['hydrant', -34, -18], ['hydrant', 34, 10],
      ['trash', -47, -34], ['gas', -56, -46], ['barrel', -48, 2], ['barrel', -57, -18], ['tire', -52, 34], ['tire', -49.5, 34], ['cone', -49, 12],
      ['barrel', -40, -47], ['barrel', 40, -47], ['gas', 4, -47], ['trash', 18, -46],
      ['barrel', 0, 48], ['barrel', 20, 47], ['gas', -20, 55], ['ball', 18, 57], ['tire', 38, 47], ['cone', -44, 56],
      ['gas', 48, -37], ['gas', 58, 7], ['barrel', 48, 10], ['barrel', 47, 24], ['barrel', 50, 41], ['tire', 47, 20]].map(([k, x, z]) => ({ k, x, y: 0, z })),
    { k: 'vend', x: -43, y: 0, z: -33, yaw: Math.PI / 2 }, { k: 'vend', x: 43, y: 0, z: -33, yaw: -Math.PI / 2 }, { k: 'vend', x: -59, y: 0, z: 4, yaw: Math.PI / 2 }, { k: 'vend', x: -59, y: 0, z: 20, yaw: Math.PI / 2 },
    { k: 'bell', x: 0, y: 5, z: -14 },
  ];
  return m;
}

// the 1v1 arena in the colours of the line
export function duel() {
  return arena({
    kind: 'duel', sky: SKY, hemi: HEMI, sea: null, tick: gloom,
    skin: { wall: ['#e8dfcf', TEAL], shield: [RED, TEAL], pane: ['#c9616f', '#3f7f8f'], tower: [MUSTARD, STEEL], low: [CONCRETE[0], '#8a5a52'], glass: [GLASS, '#9dffcf'] },
    mid: [IRON, MUSTARD, LINE], tiles: [TILE, FLOOR, GROUT, INK, CREAM],
    out(m, b, twice) { twice(s => { for (const [x, z] of [[20, 10], [-22, 2], [21, -12], [-8, 27], [9, 29]]) { b.box('#e4d8c6', 2, 12, 2, x * s, 6, z * s, .07); b.box(TEAL, 2.1, .6, 2.1, x * s, 3.4, z * s, 0); b.box(IRON, 2.8, .5, 2.8, x * s, 11.8, z * s, .05); } }); },
    ground(m, g) { flat(g, FLOOR, 120, 120, 0, 0, 0); for (const z of [-25, 25]) { flat(g, BED, 120, 4, 0, z, .03); for (const v of [-.9, .9]) g.box(RAIL, 120, .1, .16, 0, .08, z + v, 0); } },
  });
}
