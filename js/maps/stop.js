// Last Stop: a lonely petrol station and diner at a crossroads, late dusk. Made for the mode Zombies.
// The diner with its roof and the pumps are in the middle, what is left of the road trade stands around them,
// and at the edge are the places where zombies come out (gates, see README.md). Everything also works in a normal match.
import { AdditiveBlending, BufferGeometry, CircleGeometry, ConeGeometry, DoubleSide, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, TorusGeometry } from 'three';
import { G, V, rng } from '../core.js';
import { Plan, Batch, building, crateStack, rise, tidy, newMap, spot, hash, mats, blockAt, INK, CREAM, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

// sick green above, orange where the sun went
const SKY = ['#33604f', '#f29455', '#ffc48a', 2.2], HEMI = ['#d2f0bc', '#75567c', 1.55], FOG = [34, 165];
const DIRT = '#8a7260', PATCH = ['#93785f', '#7f6a5c', '#8c8a55', '#75805a'], ROAD = '#564a64', PAINT = '#f4e4c0', LINE = '#ffc23d';
const STEEL = '#8d93a8', IRON = '#514868', RUST = ['#b5653f', '#9a5236'], PLANK = ['#b57d52', '#96603f', '#a8704a'], WOOD = '#7a5645', DEAD = '#5c4660';
const RED = '#e0525f', MINT = '#79c4ae', MUSTARD = '#efb743', GLASS = '#ffd98a', WEED = ['#8fa24f', '#6f9458', '#b0a257'];
const PINK = '#ff4f9a', LIME = '#a6ff5c', SKYBLUE = '#5ff2ff', BANANA = '#ffe23d', LAMP = '#ffd27a';
const plank = (x, y, z) => PLANK[(x + y * 2 + z + 300) % 3];

// ---------- neon letters, strokes on a grid 2 wide and 4 high
const FONT = {
  A: ['00 03 14 23 20', '02 22'], D: ['00 04 14 23 21 10 00'], E: ['20 00 04 24', '02 12'], G: ['23 14 03 01 10 20 22 12'], I: ['10 14', '00 20', '04 24'],
  L: ['04 00 20'], N: ['00 04 20 24'], O: ['01 03 14 23 21 10 01'], P: ['00 04 24 22 02'], R: ['00 04 14 23 12 02', '12 20'], S: ['24 04 02 22 20 00'], T: ['04 24', '14 10'],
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
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + r() * .1, d = 105 + r() * 45, q = 18 + r() * 20; h.ball(['#5c4a63', '#665566', '#4f4a5c'][i % 3], q, Math.cos(a) * d, -q * .12, Math.sin(a) * d, 0, .34 + r() * .18, 12); }
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, d = 33 + r() * 52, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.max(Math.abs(x), Math.abs(z)) > 28 && Math.abs(x + 15) > 6 && Math.abs(z - 15.5) > 6) snag(b, x, z, 4 + r() * 5, r, d < 50 ? .07 : 0);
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
  const mist = new InstancedMesh(disc, soft, 26), banks = Array.from({ length: 26 }, (_, i) => ({ x: r() * 64, z: r() * 52 - 26, y: .25 + i * .03, s: 3 + r() * 4, v: .25 + r() * .5 }));
  mist.frustumCulled = false; mist.renderOrder = 3;
  const body = new Batch().ball('#fff', .24, 0, 0, 0, 0, .8, 8).ball('#fff', .15, 0, .1, -.24, 0, 1, 7).add(new ConeGeometry(.07, .24, 5), '#fff', new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, .08, -.45)).box('#fff', .18, .04, .34, 0, .02, .34, 0).mesh(black).geometry;
  const wing = new BufferGeometry(); wing.setAttribute('position', new Float32BufferAttribute([0, 0, -.16, .85, 0, .08, 0, 0, .2], 3));
  const crows = new InstancedMesh(body, black, 8), wings = new InstancedMesh(wing, black, 16);
  crows.frustumCulled = wings.frustumCulled = false;
  const birds = Array.from({ length: 8 }, (_, i) => ({ r: 7 + r() * 13, y: 15 + r() * 7, a: i * 2.4, v: (i % 3 ? 1 : -1) * (.22 + r() * .16), x: i < 5 ? 0 : -15, z: i < 5 ? -4 : 12 }));
  m.root.add(mist, crows, wings);
  return t => {
    banks.forEach((q, i) => put(mist, i, (q.x + t * q.v) % 64 - 32, q.y, q.z + Math.sin(t * .11 + i) * 2, 0, 0, q.s));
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
// mostly on, now and then it stutters
const lit = (t, seed) => Math.sin(t * 1.3 + seed) + Math.sin(t * .47 + seed * 3) < 1.15 || Math.sin(t * 37 + seed) * Math.sin(t * 23) > .1;

export function match() {
  const m = newMap('stop', 24, 24, WAIT), r = rng(13), g = new Batch(), b = new Batch(), glow = new MeshBasicMaterial({ vertexColors: true }), shine = new MeshBasicMaterial({ color: '#ffb861', transparent: true, opacity: .13, blending: AdditiveBlending, depthWrite: false });
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, own: [glow, shine] });
  const house = diner(), roof = canopy(), shop = garage(), boarded = boards(house, -7, -12, 14, 9);
  m.plans = [house, roof, shop, bus(), lowWalls()];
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
  [[-10.6, 11, -2.4, 0], [-19.6, 20, -.6, 0], [10.6, 11.4, 2.2, 1], [10.4, -15.4, -2.7, 0], [-10.4, -13.4, 2.9, 1]].forEach(([x, z, a, bad], i) => {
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
    if (Math.abs(z) < 24) { post(x, z, .2, 7.6); crow(top[0] + .35, 7.68, z); }
    was = top;
  }
  m.root.add(wires.mesh(mats.decor));
  crow(-3, 11, -4); crow(16.5, 6, -6);

  // ---------- the gates: graves, holes, gaps in the wall and the bus
  m.gates = [[-4, -21.6, 'grave'], [6, -21.6, 'grave'], [21.5, -20.5, 'hole'], [21.8, 2, 'gap'], [22, 15.5, 'bus'], [0, 21.8, 'gap'], [-21.6, 21.6, 'hole'], [-21.8, 15.5, 'gap'], [-21.8, -9, 'grave']]
    .map(([x, z, k]) => { const p = spot(x, 0, z); return { p, yaw: p.yaw, k }; });
  for (const { p, yaw, k } of m.gates) {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v];
    if (k == 'grave') {
      // churned earth to climb out of, crooked stones behind it
      disc(g, '#4a3848', 1.6, p.x, p.z, .058, 11); disc(g, '#2c2036', .9, p.x, p.z, .064, 9);
      for (let i = 0; i < 7; i++) { const [x, z] = at(Math.cos(i * .9) * 1.4, Math.sin(i * .9) * 1.4); b.ball('#6d5460', .22 + i % 3 * .08, x, .04, z, .03, .7, 6); }
      for (const [u, v, tall, tip] of [[-1.7, .8, 1.5, .16], [1.6, 1, 1.1, -.24]]) {
        const [x, z] = at(u, v);
        b.box('#a4a2b4', 1, tall, .3, x, tall / 2, z, .06, [0, yaw, tip]); b.cyl('#a4a2b4', .5, .5, .3, x - c * Math.sin(tip) * tall / 2, tall * .98, z + s * Math.sin(tip) * tall / 2, .06, 12, [Math.PI / 2, 0, -yaw]);
        post(x, z, .45, tall);
      }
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
    dusk(); move(t);
    for (const q of flicker) q.mesh.visible = lit(t, q.seed);
    eat.rotation.z = Math.sin(t * 1.4) * .07;
  };

  m.hold = spot(0, 0, -.5, Math.PI);
  m.spawns = [[-21.5, -16], [-14, -21], [1, -16], [9, -14], [19, -20], [21, -2], [16, 8], [18, 21], [1, 21], [-14.5, 22], [-22, 8.5], [-22, -1]].map(p => spot(p[0], 0, p[1]));
  m.crates = [[-9.5, 0, 0], [9, 0, -7], [0, 0, 13], [-15, 0, -8], [16, 0, 1], [3, 0, -17], [17, 5, -8], [-3, 10, -8], [-4, 6, 6], [-15, 0, 15.5], [4, 0, 21.5]].map(p => V(...p));
  m.spots = { buggy: spot(-15, 0, 3, 0), banana: V(-.5, 0, 5.5),
    power: [[-3, 10, -6], [-5, 5, -8], [3, 6, 8], [18, 5, -11], [12, 4, 15.5], [-9, 0, -13], [1, 0, -6], [16.7, 0, -10.3], [15, 0, 15.5], [-20.5, 0, -15], [-6, 0, 16], [-18.5, 0, 5], [6.5, 0, 12]].map(p => V(...p)) };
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
