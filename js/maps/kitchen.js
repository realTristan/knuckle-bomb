// A giant kitchen, and you are as small as a mouse on its counter: a toaster that throws you, a tap that floods the sink,
// a blender that sucks you in, stove plates that glow in turn.
import { Mesh, CircleGeometry, PlaneGeometry, MeshBasicMaterial, DoubleSide } from 'three';
import { G, V } from '../core.js';
import { Plan, Batch, rise, pad, tidy, newMap, fix, spot, hash, mats, INK, YEL, CYAN, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

const SKY = ['#5fb7e8', '#ffe9c4', '#fff1d6', 2.9], HEMI = ['#fff8e8', '#c79a72', 1.5];
const WOOD = ['#d99a52', '#c9863f'], STEEL = ['#c3ccdf', '#d5ddec'], CHEESE = ['#ffcf3a', '#ffc222'], BREAD = '#f2d39a', CRUST = '#b56f34';
const wood = (i, j, k) => WOOD[(i + (k >> 1) + j) & 1], steel = (i, j, k) => STEEL[(i + j + k) & 1], cheese = (i, j) => CHEESE[(i + j) & 1];

// the sink, the blender, the plates: x, z
const SINK = { x0: -40, x1: -18, z0: -35, z1: -18 }, TAP = 22, RUN = 13;
const BX = -26, BZ = 25, SPIN = 18, SUCK = 11, SPIT = 16;
const PLATES = [[20, 20], [32, 20], [32, 32], [20, 32]], PR = 3.8, COOK = 5;
const hot = (i, t) => { const s = ((t - i * COOK) % (COOK * 4) + COOK * 4) % (COOK * 4); return s < 1.8 ? s / 1.8 * .45 : s < COOK ? 1 : s < COOK + 1 ? (COOK + 1 - s) * .45 : 0; };
const POP = 6;

// a cereal box: hollow, a wide way in on two sides
function cereal(P, name, x, z, w, d, h, c, c2) {
  const s = new Plan(name);
  s.fill(x, 0, z, w, h, d, (i, j, k) => {
    if (i > 0 && i < w - 1 && k > 0 && k < d - 1 && j < h - 1) return null;
    if (j < 5 && (w < d ? (i == 0 || i == w - 1) && Math.abs(k - (d - 1) / 2) < 2 : (k == 0 || k == d - 1) && Math.abs(i - (w - 1) / 2) < 2)) return null;
    const u = w < d ? k : i;
    return j == h - 1 ? c2 : j == 6 || j == 7 && u % 4 < 2 ? '#fff6e6' : j > 2 && j < 6 && u % 5 == 2 ? c2 : c;
  });
  P.push(s);
}
function mug(P, name, cx, cz, r, h, c, door) {
  const s = new Plan(name);
  for (let x = -r; x < r; x++) for (let z = -r; z < r; z++) {
    const d = Math.hypot(x + .5, z + .5);
    if (d > r + .15 || d < r - 1.1) continue;
    for (let y = 0; y < h; y++) if (!(y < 4 && (door ? Math.abs(x + .5) : Math.abs(z + .5)) < 1.6)) s.set(cx + x, y, cz + z, y == h - 1 ? '#fff6e6' : y == h - 3 ? '#ffffff' : c);
  }
  for (let y = 1; y < h - 1; y++) for (let i = 0; i < 2; i++) if (y == 1 || y == h - 2 || i) { const q = r + i; door ? s.set(cx + q, y, cz, c) : s.set(cx, y, cz + q, c); }
  tidy(s); P.push(s);
}
// a wedge to run up, full of holes
function wedge(P, name, x, z, dir) {
  const s = new Plan(name);
  s.ramp(x, z, 10, 5, dir, 2, cheese);
  for (let i = 0; i < 7; i++) { const u = x + 2 + Math.floor(hash(3, i + x + 60) * 7), v = z + (i % 2 ? 0 : 4), y = Math.floor(hash(4, i + z + 60) * 2); s.del(u, y, v); s.del(u + 1, y, v); if (i % 3 == 0) s.del(u, y + 1, v); }
  tidy(s); P.push(s);
}
function loaf(P, name, x, z, w, d) {
  const s = new Plan(name);
  s.fill(x, 0, z, w, 5, d, (i, j, k) => j == 4 && (k == 0 || k == d - 1) ? null : j > 2 || k == 0 || k == d - 1 ? (j == 4 && i % 3 == 1 ? BREAD : CRUST) : BREAD);
  P.push(s);
}
function tomato(s, x, z, r) {
  for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) for (let j = 0; j <= r * 2; j++) if (Math.hypot(i, (j - r + 1) * 1.15, k) < r + .3) s.set(x + i, j, z + k, (i + j + k) & 1 ? '#f0483a' : '#e23a30');
  s.set(x, r * 2 - 1, z, '#35a85a'); s.set(x + 1, r * 2 - 1, z, '#35a85a'); s.set(x, r * 2 - 1, z - 1, '#35a85a');
}

// push and throw only those that this page moves
const ours = p => p.alive && p.move != 'ride' && G.mine(p);
const throwUp = (p, v) => { if (p.id == G.me && G.player?.knock) G.player.knock(v.clone()); else { p.v.copy(v); p.ground = false; } p.fuel = 1; };

export function match() {
  const m = newMap('kitchen', 44, 44, WAIT), P = [], b = new Batch(), g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, land: [47, 47], minX: 33, without: ['ice'] });
  m.hazard = (x, y, z, t) => {
    if (y < .6) for (let i = 0; i < PLATES.length; i++) { const q = PLATES[i]; if (Math.hypot(x - q[0], z - q[1]) < PR) return t === undefined || hot(i, t) > .9 ? 'magma' : ''; }
    return '';
  };

  // ---------- the island in the middle: a chopping table to stand on and walk under
  const isle = new Plan('island');
  isle.fill(-8, 4, -6, 16, 1, 12, wood);
  for (const x of [-8, 6]) for (const z of [-6, 4]) isle.fill(x, 0, z, 2, 4, 2, CRUST);
  rise(isle, -18, 0, -2, 10, 4, 'e', 2, (i, q) => WOOD[q & 1]); rise(isle, 8, 0, -2, 10, 4, 'w', 2, (i, q) => WOOD[q & 1]);
  isle.fill(-2, 5, -6, 4, 2, 2, cheese); isle.fill(-2, 5, 4, 4, 2, 2, (i, j) => j ? '#f0483a' : '#35a85a');
  P.push(isle);

  // ---------- the toaster. It never breaks. In the slots you wait for the pop
  const toast = new Plan('toaster', { hard: 1 });
  toast.fill(14, 0, -32, 12, 5, 10, (i, j, k) => ((i > 1 && i < 5 || i > 6 && i < 10) && k > 1 && k < 8) && j > 1 ? null : j == 0 ? INK : j == 4 ? STEEL[1] : j == 2 && (k == 0 || k == 9) ? '#ff5a7a' : '#ef3f63');
  rise(toast, 4, 0, -29, 10, 4, 'e', 2, (i, q) => STEEL[q & 1]);
  P.push(toast);
  const slots = [[17.5, -27], [22.5, -27]].map(([x, z]) => { const q = { p: V(x, 2, z), r: 0, up: 31 }; m.pads.push(q); return q; });

  // ---------- the sink, and the shelves on two walls
  const sink = new Plan('sink', { hard: 1 });
  for (const z of [SINK.z0, SINK.z1 - 1]) sink.fill(SINK.x0, 0, z, 22, 2, 1, (i, j) => i > 8 && i < 14 ? null : steel(i, j, 0));
  sink.fill(SINK.x0, 0, SINK.z0 + 1, 1, 2, 15, steel);
  for (const z of [SINK.z0 + 1, SINK.z1 - 5]) sink.fill(SINK.x1 - 1, 0, z, 1, 2, 4, steel);
  P.push(sink);
  const shelf = new Plan('shelf');
  shelf.fill(-14, 8, -44, 24, 1, 5, wood); rise(shelf, -32, 0, -43, 18, 4, 'e', 2, (i, q) => WOOD[q & 1]);
  for (const x of [-14, -3, 8]) shelf.fill(x, 0, -44, 1, 8, 1, CRUST);
  for (const x of [-10, 2]) shelf.fill(x, 9, -44, 3, 3, 2, (i, j) => j == 2 ? '#fff6e6' : '#2fb58f');
  P.push(shelf);
  const west = new Plan('rack');
  west.fill(-44, 6, -10, 5, 1, 20, wood); rise(west, -44, 0, 10, 14, 4, 'n', 2, (i, q) => WOOD[q & 1]);
  for (const z of [-10, 0, 9]) west.fill(-44, 0, z, 1, 6, 1, CRUST);
  west.fill(-44, 7, -2, 2, 3, 3, (i, j) => j == 2 ? '#fff6e6' : '#7c3df0');
  P.push(west);

  // ---------- food and crockery
  cereal(P, 'flakes', -20, -9, 6, 10, 9, '#ff9a1f', '#7c3df0');
  cereal(P, 'pops', 19, -4, 6, 10, 9, '#2f8df6', '#ffcb1f');
  cereal(P, 'loops', -9, 30, 10, 6, 9, '#35c46a', '#ee2f78');
  mug(P, 'mug', 32, -8, 4, 6, '#ee2f78', 1); mug(P, 'cup', -31, -4, 4, 6, '#23a99b', 0); mug(P, 'jug', -4, -24, 4, 6, '#7c3df0', 1);
  wedge(P, 'cheddar', 4, 13, 'e'); wedge(P, 'edam', -16, -36, 'w');
  loaf(P, 'loaf', 28, -41, 11, 6); loaf(P, 'roll', 6, 36, 8, 5);
  const food = new Plan('food');
  tomato(food, -39, -40, 3); tomato(food, 39, 10, 2);
  for (const [x, z, n] of [[-36, 38, 3], [12, -17, 2], [-14, 40, 2], [36, -20, 3], [-38, 18, 2], [26, -14, 2]]) for (let j = 0; j < n; j++) food.fill(x, j * 2, z + j, 2, 2, 2, (i, q, k) => (i + q + k) & 1 ? '#ffffff' : '#e8eefc');
  P.push(food);
  m.plans = P;

  // ---------- giant cutlery: it does not break
  const FORK = STEEL[0];
  b.box(FORK, 10, .9, 1.7, -13, .45, -12, .07); b.box(FORK, 2, .9, 4, -7, .45, -12, .06); fix(m, -18, 0, -13, 10, 1, 2); fix(m, -8, 0, -14, 2, 1, 4);
  for (let i = 0; i < 4; i++) { b.box(FORK, 3.4, .5, .55, -4.4, .35, -13.65 + i * 1.1, .05); }
  // a knife stuck on its edge, and a spoon
  b.box(STEEL[1], 8, 2, .7, -2, 1, 17.5, .07); b.box(INK, 4, 2, 1, -8, 1, 17.5, .06); for (const x of [-9, -7.5]) b.cyl(YEL, .28, .28, 1.1, x, 1.3, 17.5, .02, 8, [Math.PI / 2, 0, 0]); fix(m, -10, 0, 17, 12, 2, 1);
  b.box(FORK, 9, .9, 1.3, 31.5, .45, 2, .07); fix(m, 27, 0, 1, 9, 1, 2); b.cyl(FORK, 2.4, 2, .9, 38, .45, 2, .07, 16); b.cyl('#8d97b4', 1.7, 1.7, .05, 38, .93, 2, 0, 16); fix(m, 36, 0, 0, 4, 1, 4);

  // ---------- the tap over the sink
  b.cyl(STEEL[0], 1, 1.4, 1, -42, .5, -26.5, .07, 14); b.cyl(STEEL[1], .7, .7, 11, -42, 6, -26.5, .07, 12); b.beam(STEEL[1], .7, [-42, 11.4, -26.5], [-31, 11.4, -26.5], .07, 12); b.cyl(STEEL[0], .9, .9, 1.4, -31, 10.6, -26.5, .06, 12);
  b.ball(STEEL[0], .9, -42, 11.6, -26.5, .06); b.cyl('#ee2f78', .35, .35, 2.6, -42, 13, -26.5, .05, 8, [Math.PI / 2, 0, 0]);
  m.posts.push({ x: -42, z: -26.5, r: 1.1, h: 12 });

  // ---------- the blender: a ring of ribs to walk between, a lid high up
  g.cyl(INK, 5.6, 5.6, .03, BX, .05, BZ, 0, 32); g.cyl('#8d97b4', 5.1, 5.1, .03, BX, .065, BZ, 0, 32); g.cyl('#b9c3da', 2, 2, .03, BX, .08, BZ, 0, 24);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, x = BX + Math.cos(a) * 5, z = BZ + Math.sin(a) * 5; b.cyl('#9fe4ff', .55, .45, 11, x, 5.5, z, .06, 10); b.cyl('#ee2f78', .8, .9, 1, x, .5, z, .06, 10); m.posts.push({ x, z, r: .6, h: 11 }); }
  for (let i = 0; i < 16; i++) { const a = i * .3927, q = a + .3927; for (const [y, r, w] of [[11, 5.2, .35], [7.5, 5, .16]]) b.beam(y > 9 ? '#ee2f78' : '#9fe4ff', w, [BX + Math.cos(a) * r, y, BZ + Math.sin(a) * r], [BX + Math.cos(q) * r, y, BZ + Math.sin(q) * r], .04, 6); }

  // ---------- the stove: black glass, four rings, fat knobs
  g.box(INK, 26, .03, 26, 26, .045, 26, 0); g.box('#2c2748', 25.2, .03, 25.2, 26, .06, 26, 0);
  for (const [x, z] of PLATES) { g.cyl('#8d97b4', PR + .35, PR + .35, .02, x, .075, z, 0, 32); g.cyl('#453d66', PR, PR, .02, x, .09, z, 0, 32); g.cyl('#2c2748', 2.2, 2.2, .02, x, .1, z, 0, 24); g.cyl('#453d66', 1, 1, .02, x, .11, z, 0, 18); }
  for (const x of [18, 24, 30, 36]) { b.cyl(STEEL[0], 1.1, 1.3, 1.6, x, .8, 41.5, .07, 14); b.box('#ee2f78', .35, .3, 1.6, x, 1.72, 41.5, .04, x); m.posts.push({ x, z: 41.5, r: 1.2, h: 1.7 }); }

  // the posts of the HOT sign
  for (const x of [23.7, 28.3]) { b.cyl(STEEL[0], .14, .18, 3.6, x, 1.8, 40.12, .03, 8); m.posts.push({ x, z: 40.12, r: .18, h: 3.6 }); }

  // ---------- the counter, and the rest of the kitchen far beyond it
  g.box('#eadfc8', 96, 1, 96, 0, -.52, 0, 0);
  for (let x = -44; x < 48; x += 8) for (let z = -44; z < 48; z += 8) if ((x + z + 88) / 8 % 2) g.box('#e2d3b6', 8, .02, 8, x, -.005, z, 0);
  g.box('#8a6a50', 96.6, .4, 96.6, 0, -1.1, 0, 0); g.box('#d99a52', 95, 20, 95, 0, -11.3, 0, 0); g.box('#b9c9e8', 200, .2, 200, 0, -22, 0, 0);
  b.box('#bfe6df', 130, 52, 2, 0, 14, -56, .1);
  for (let x = -64; x <= 64; x += 8) b.box('#a3d3cc', .25, 52, .1, x, 14, -54.9, 0);
  for (let y = 0; y <= 40; y += 8) b.box('#a3d3cc', 130, .25, .1, 0, y, -54.9, 0);
  b.box('#fff6e6', 34, 22, .6, 12, 20, -54.6, .2); b.box('#8fdcf7', 31, 19, .4, 12, 20, -54.2, 0); b.box('#fff6e6', 1, 19, .5, 12, 20, -54, 0); b.box('#fff6e6', 31, 1, .5, 12, 20, -54, 0); b.ball('#ffe27a', 2.6, 21, 25, -54.3, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.cyl('#ee2f78', 1.4, 1.7, 22, 12 + s * (18 + i * 2), 20, -53.5, .1, 8);
  b.box('#eef3fc', 16, 60, 30, 62, 8, -20, .25); b.box('#c3ccdf', .6, 22, 1.2, 53.6, 18, -9, .08); b.box('#c3ccdf', .6, 10, 1.2, 53.6, -2, -9, .08); b.box('#8d97b4', 16.2, .4, 30.2, 62, 5, -20, 0);
  for (let i = 0; i < 4; i++) b.box(['#ee2f78', '#ffcb1f', '#35c46a', '#2f8df6'][i], .4, 3, 3, 53.8, 14 + i % 2 * 7, -30 + i * 4, .08);
  for (const z of [-30, -10, 10, 30]) { b.box('#d99a52', 5, 18, 18, -57, 20, z, .15); b.box('#c9863f', .4, 15, 15, -54.4, 20, z, .05); b.ball(YEL, .8, -54, 15, z + 5, .06); }
  // jars on the counter edge
  for (const [x, z, c, h] of [[-49, 34, '#ff9a1f', 9], [-49, 22, '#35c46a', 7], [49, 30, '#ee2f78', 10], [-20, 50, '#ffcb1f', 8], [30, 50, '#7c3df0', 7]]) { b.cyl(c, 3, 3, h, x, h / 2, z, .12, 16); b.cyl('#fff6e6', 3.1, 3.1, h * .3, x, h * .45, z, 0, 16); b.cyl('#8d5a3a', 2.4, 2.4, 1.2, x, h + .6, z, .1, 16); }
  for (const [x, y, z, up] of [[-12, 0, -27, 26], [13, 0, 5, 26], [-18, 0, 12, 27], [40, 0, -34, 27], [-40, 0, 36, 24], [10, 0, -38, 27]]) pad(b, m, x, y, z, up);
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // ---------- what moves, all by the clock of the match
  m.own = [];
  const flat = (geo, c, x, y, z) => { const mat = new MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }); m.own.push(mat); const o = new Mesh(geo, mat); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); m.root.add(o); return o; };
  const glows = PLATES.map(([x, z]) => flat(new CircleGeometry(PR, 32), '#ff5a1f', x, .14, z));
  const cores = PLATES.map(([x, z]) => flat(new CircleGeometry(2.1, 24), '#ffcb1f', x, .16, z));
  const pool = flat(new PlaneGeometry(21, 15), '#4fd0f0', (SINK.x0 + SINK.x1) / 2, .1, (SINK.z0 + SINK.z1) / 2);
  const pour = new Batch(); pour.cyl('#8fe6ff', .55, .75, 10, 0, 5, 0, .04, 10); const stream = pour.mesh(mats.decor); stream.position.set(-31, 0, -26.5); m.root.add(stream);
  const streaks = []; for (let i = 0; i < 9; i++) { const o = flat(new PlaneGeometry(2.4, .25), '#ffffff', 0, .5, SINK.z0 + 2.5 + i * 1.5); streaks.push(o); }
  const bl = new Batch(); for (let i = 0; i < 4; i++) { const a = i * 1.5708, c = Math.cos(a), s = Math.sin(a); bl.box(STEEL[1], 3.6, .14, .8, c * 2.2, 0, -s * 2.2, .05, a); bl.box('#ee2f78', .8, .18, .82, c * 3.9, .01, -s * 3.9, .03, a); } bl.cyl(INK, .6, .8, .5, 0, .1, 0, .04, 12);
  const blades = bl.mesh(mats.decor); blades.position.set(BX, .22, BZ); m.root.add(blades);
  const slices = [], levers = [];
  for (const q of slots) { const t = new Batch(); t.box(CRUST, 2.6, .3, 5.4, 0, 0, 0, .06); t.box(BREAD, 2.2, .34, 5, 0, 0, 0, 0); const o = t.mesh(mats.decor); m.root.add(o); slices.push(o); const l = new Batch(); l.box(INK, 2, .5, .9, 0, 0, 0, .05); const k = l.mesh(mats.decor); k.position.set(q.p.x, 4, -21.6); m.root.add(k); levers.push(k); }
  // the slots glow as the pop comes near
  const warm = slots.map(q => flat(new CircleGeometry(1.7, 24), '#ffb02e', q.p.x, 2.08, q.p.z));
  const out = V(), spat = { n: -1 }; let popped = -1, ran = -1;
  m.tick = t => {
    const menu = G.mode == 'menu', T = menu ? t : G.time, dt = G.dt || 0;
    glows.forEach((o, i) => { const k = hot(i, T); o.visible = cores[i].visible = k > 0; o.material.opacity = k * (.8 + Math.sin(t * 14) * .08); cores[i].material.opacity = k > .9 ? .75 + Math.sin(t * 9) * .2 : 0; });
    // the toaster
    const s = T % POP, pop = Math.floor(T / POP), armed = s < .45 && T > 1;
    slots.forEach(q => q.r = armed ? 1.7 : 0);
    for (const o of warm) o.material.opacity = armed ? .9 : s > POP - 2 ? (s - POP + 2) * .3 * (1 + Math.sin(t * 16) * .4) : 0;
    slices.forEach((o, i) => { const u = s < 1.1 ? s / 1.1 : 0; o.position.set(slots[i].p.x, 2.2 + Math.sin(u * Math.PI) * 10, -27); o.rotation.z = u * Math.PI * 2 * (i ? 1 : -1); o.visible = u > 0 || s > 1.1; });
    for (const o of levers) o.position.y = s < .45 ? 4 : 4 - Math.min(1, s / POP * 1.2) * 2.6;
    if (armed && pop != popped) { popped = pop; if (!menu) G.audio?.play?.('boing', { p: slots[0].p, vol: 1, pitch: .7 }); }
    // the tap
    const w = T % TAP - RUN, level = w < 0 ? 0 : Math.min(1, w / 2, (TAP - RUN - w) / 1.5);
    stream.visible = w >= 0; stream.scale.set(1 + Math.sin(t * 20) * .1, 1, 1 + Math.cos(t * 17) * .1);
    pool.visible = level > 0; pool.material.opacity = .65 * level; pool.position.y = .1 + level * .6;
    streaks.forEach((o, i) => { const u = (t * .5 + i * .37) % 1; o.visible = level > .3; o.position.x = SINK.x0 + 2 + u * 20; o.position.y = pool.position.y + .04; o.material.opacity = level * Math.sin(u * Math.PI) * .8; });
    if (w >= 0 && Math.floor(T / TAP) != ran) { ran = Math.floor(T / TAP); if (!menu) G.audio?.play?.('splash', { p: stream.position, vol: 1, pitch: .7 }); }
    // the blender
    const q = T % SPIN, turn = Math.floor(T / SPIN), suck = q > SUCK && q < SPIT;
    blades.rotation.y += (G.raw || 0) * (suck ? 22 : q > SUCK - 1.5 && q < SUCK ? 7 : .8);
    if (menu || G.mode == 'duel') return;
    const spit = q >= SPIT && q < SPIT + .5 && spat.n != turn;
    if (spit) { spat.n = turn; G.audio?.play?.('pop', { p: blades.position, vol: 1, pitch: .5 }); G.fx?.ring?.(blades.position.clone(), 6, .4, CYAN, true); }
    for (const p of G.players.values()) {
      if (!ours(p)) continue;
      const x = p.p.x, z = p.p.z, dx = BX - x, dz = BZ - z, d = Math.hypot(dx, dz);
      if (suck && d < 14 && d > .6 && p.p.y < 9) { const v = Math.min(d, (8 - d * .35) * dt); p.p.x += dx / d * v; p.p.z += dz / d * v; }
      if (spit && d < 5 && p.p.y < 9) { const a = hash(5, turn) * 6.283 + d; throwUp(p, out.set(Math.cos(a) * 17, 20, Math.sin(a) * 17)); }
      if (level > .35 && p.p.y < 1.6 && x > SINK.x0 && x < SINK.x1 + 6 && z > SINK.z0 && z < SINK.z1) { p.p.x += 7.5 * level * dt; p.p.z += (-26.5 - z) * .25 * level * dt; }
    }
  };
  m.labels.push({ t: 'HOT', c: '#ff8a5a', x: 26, y: 3, z: 40, w: 5, ry: Math.PI }, { t: 'SNACKS', c: YEL, x: -22, y: 11, z: -54.5, w: 14 }, { t: 'NO MICE', c: CYAN, x: -30, y: 22, z: -54.5, w: 16 });
  m.spawns = [[-40, 0, 40], [-18, 0, 42], [2, 0, 42], [41, 0, 42], [42, 0, 24], [42, 0, -18], [42, 0, -43], [14, 0, -40], [-6, 0, -34], [-42, 0, -15], [-42, 0, 30], [-14, 0, 12], [12, 0, -12], [-28, 0, 8]].map(p => spot(...p));
  m.crates = [[.5, 5, .5], [15, 5, -23], [4.5, 9, -41.3], [-41.5, 7, -6], [-26, 0, 8], [12, 0, 25], [28, 0, 8], [-6, 0, -38], [0, 0, 40], [-36, 0, 14], [34, 0, -24]].map(p => V(...p));
  m.spots = { buggy: spot(-14, 0, 31, 0), buggy2: spot(14, 0, 7, 2), tank: spot(-17, 0, 8, 1), chopper: spot(7, 0, -34, 2), banana: V(.5, 5.5, 2),
    power: [[-2, 5, 2], [17.5, 2, -27], [-6, 9, -41.5], [-41.5, 7, 4], [BX, 0, BZ], [-29, 0, -26.5], [26, 0, 26], [0, 0, -2], [32, 0, -8], [22, 0, 1], [-4, 0, 33], [41, 0, 15], [-4, 0, -24]].map(p => V(...p)) };
  m.props = [
    { k: 'ball', x: -12, z: 23 }, { k: 'ball', x: 12, z: 30 }, { k: 'ball', x: 20, z: -16 }, { k: 'ball', x: -34, z: 10 },
    { k: 'barrel', x: -24, z: -13 }, { k: 'barrel', x: 13, z: -22 }, { k: 'barrel', x: 40, z: -8 }, { k: 'barrel', x: -20, z: 40 },
    { k: 'barrel', x: 20, z: 42 }, { k: 'gas', x: 38, z: -28 }, { k: 'gas', x: -36, z: 30 }, { k: 'bell', x: 2, z: 8 },
  ];
  return m;
}

export const duel = () => arena({
  kind: 'kitchen1v1', sky: SKY, hemi: HEMI, land: [24, 29],
  skin: { wall: ['#ef3f63', '#2f8df6'], shield: ['#ff9a1f', '#7c3df0'], pane: ['#ffcf3a', '#ffc222'], tower: ['#f2d39a', '#b56f34'], low: ['#ffffff', '#e8eefc'], glass: ['#9fe4ff', '#d6f6ff'] },
  mid: ['#b56f34', '#d99a52', '#c9863f'], tiles: ['#eadfc8', '#f2e2d6', '#dfe8f4', INK, '#fff1dc'],
  ground: (m, g) => { g.box('#eadfc8', 50, 1, 60, 0, -.52, 0, 0); g.box('#b9c9e8', 200, .2, 200, 0, -22, 0, 0); g.box('#d99a52', 49, 20, 59, 0, -11.3, 0, 0); m.sea = null; },
  out(m, b, twice) {
    twice(s => {
      for (const [x, z, c, h] of [[20, 8, '#ff9a1f', 13], [-21, 16, '#35c46a', 10], [11, 26, '#ee2f78', 12]]) { b.cyl(c, 2.8, 2.8, h, x * s, h / 2, z * s, .12, 16); b.cyl('#fff6e6', 2.9, 2.9, h * .3, x * s, h * .45, z * s, 0, 16); b.cyl('#8d5a3a', 2.2, 2.2, 1.2, x * s, h + .6, z * s, .1, 16); }
      b.box('#bfe6df', 30, 22, 2, 0, 10, s * 32, .12);
    });
  },
});
