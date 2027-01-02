// Bunker of a madman: a war room behind a round blast door, a rocket with a banana on it in its silo, barracks full of
// tinned bananas, a lab in the corner and an armoured supply stop on line 1. A bridge over the line joins the two roofs
import { Group, SphereGeometry, TorusGeometry } from 'three';
import { Plan, Batch, rise, crateStack, mats, INK, CREAM } from '../../world/build.js';
import { flat, disc, tiles } from './kit.js';

// olive, khaki concrete, hazard yellow, alarm red
const OLIVE = '#66753a', OLIVE2 = '#7c8a47', KHAKI = '#d8d0ac', KHAKI2 = '#b3ab8a', HAZ = '#ffc61a', ALARM = '#e03a2c';
const SAND = ['#c4ad72', '#ad965f'], DARK = '#3d4230', METAL = '#9aa0a6', SLIME = '#6dffc4', BANANA = '#ffe23d', GLASS = '#c8ffd9', FUR = '#7a4a34';
const concrete = (i, j, k) => (i + j + k) % 2 ? KHAKI : '#cbc39f';
const deck = (i, j, k) => (i + k) % 2 ? OLIVE : OLIVE2;
const hazard = i => i % 2 ? HAZ : DARK;

// ---------- blocks
// walls 4 high and a roof to stand on. gap(x, y, z) leaves a hole
function room(s, x0, z0, w, d, gap, wall) {
  for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) {
    const ex = x == x0 || x == x0 + w - 1, ez = z == z0 || z == z0 + d - 1, edge = ex || ez;
    s.set(x, 4, z, edge ? OLIVE : KHAKI2);
    if (!edge) continue;
    for (let y = 0; y < 4; y++) {
      if (gap(x, y, z)) continue;
      const slit = y == 2 && !(ex && ez) && (ex ? z : x) % 4 == 1;
      s.set(x, y, z, slit ? GLASS : y == 0 ? DARK : ex && ez ? OLIVE : wall(ex ? z : x, y), { glass: slit ? 1 : 0 });
    }
  }
}
const within = (v, a, b) => v >= a && v <= b;
function house() {
  const s = new Plan('madbunker');
  // the war room. The south door is round
  room(s, 50, -91, 16, 12, (x, y, z) => z == -80 && within(x, 54, 58) && (y < 3 || within(x, 55, 57))
    || (x == 50 || x == 65) && within(z, -87, -84) && y < 3, (u, y) => y == 3 ? KHAKI2 : (u + y) % 2 ? KHAKI : '#cbc39f');
  // the barracks
  room(s, 63, -60, 12, 9, (x, y, z) => y < 3 && (z == -60 && within(x, 69, 71) || z == -52 && within(x, 67, 70) || x == 63 && within(z, -57, -55)), u => u % 2 ? '#8b9a50' : '#a3b162');
  // cover on the two roofs
  for (const [x, z, w, d] of [[50, -91, 1, 4], [50, -83, 1, 4], [52, -80, 4, 1], [68, -60, 3, 1], [63, -55, 1, 3], [66, -52, 4, 1]]) s.fill(x, 5, z, w, 1, d, (i, j, k) => SAND[(i + k) % 2]);
  // the bridge over the line, and the ramps up to it and to the barracks
  s.fill(64, 4, -79, 2, 1, 19, deck);
  for (const z of [-75, -65]) s.fill(64, 0, z, 2, 4, 1, (i, j) => j % 2 ? DARK : OLIVE);
  rise(s, 59, 0, -79, 5, 2, 'e', 1, hazard);
  rise(s, 75, 0, -60, 5, 2, 'n', 1, hazard);
  // the gallery round the silo, over from the war room roof, and a ramp down at its other end
  s.fill(66, 4, -91, 25, 1, 3, deck);
  s.fill(88, 4, -88, 3, 1, 10, deck);
  for (const [x, z] of [[71, -89], [78, -89], [84, -89], [88, -88], [88, -82]]) s.fill(x, 0, z, 1, 4, 1, (i, j) => j % 2 ? DARK : OLIVE);
  rise(s, 88, 0, -78, 5, 3, 'n', 1, hazard);
  return s;
}
function yard() {
  const s = new Plan('madyard');
  const bags = (x, z, w, d, h = 1) => s.fill(x, 0, z, w, h, d, (i, j, k) => SAND[(i + j + k) % 2]);
  // the armoured stop: a platform on the line
  s.fill(47, 0, -67, 14, 1, 2, (i, j, k) => k ? KHAKI2 : hazard(i));
  bags(47, -65, 3, 1); bags(57, -65, 4, 1); s.fill(47, 1, -66, 1, 1, 1, SAND[0]);
  // two nests of sandbags
  bags(51, -52, 4, 1); bags(51, -51, 1, 2); bags(54, -51, 1, 1);
  bags(81, -75, 4, 1); bags(84, -74, 1, 1);
  // the lab: low walls with a wide way in on two sides
  const pane = (i, j) => j ? GLASS : OLIVE;
  for (const [z, d] of [[-63, 6], [-51, 5]]) s.fill(83, 0, z, 1, 2, d, pane, {});
  s.fill(84, 0, -63, 2, 2, 1, concrete);
  crateStack(s, 47, -75); crateStack(s, 67, -91); crateStack(s, 83, -67);
  return s;
}

// ---------- the rocket in its silo, the landmark
const RX = 74.5, RZ = -82;
function rocket(root, b, g, lights, glow, post) {
  disc(g, DARK, 5.2, RX, RZ, .022, 24);
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; flat(g, i % 2 ? HAZ : INK, 1.16, .8, RX + Math.sin(a) * 4.6, RZ + Math.cos(a) * 4.6, .03 + (i % 2) * .005, a); }
  b.cyl(DARK, 2.5, 2.8, .7, RX, .35, RZ, .08, 16);
  b.cyl(INK, .9, 1.4, .9, RX, 1.1, RZ, .05, 14);
  b.cyl(CREAM, 1.75, 1.75, 6.9, RX, 4.95, RZ, .12, 22);
  for (const [y, h, c] of [[1.75, .5, OLIVE], [4.3, .35, ALARM], [4.85, .35, ALARM], [8.25, .35, DARK]]) b.cyl(c, 1.79, 1.79, h, RX, y, RZ, 0, 22);
  b.cyl(ALARM, .45, 1.75, 1.9, RX, 9.35, RZ, .1, 22);
  b.cyl(METAL, .5, .5, .25, RX, 10.4, RZ, .04, 12);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    b.box(ALARM, 1.5, 1.7, .24, RX + c * 2.2, 2.15, RZ - s * 2.2, .07, a);
    b.box(ALARM, .8, 1.2, .24, RX + c * 2.6, 1.3, RZ - s * 2.6, .07, a);
  }
  // the warhead is a banana, held on with tape
  const bend = [[-1.1, 11.35], [-.75, 10.8], [0, 10.55], [.75, 10.8], [1.15, 11.5]];
  for (let i = 1; i < bend.length; i++) {
    const p = bend[i - 1], q = bend[i];
    b.beam(BANANA, .34, [RX + p[0], p[1], RZ], [RX + q[0], q[1], RZ], .06, 9);
    if (i > 1) b.ball(BANANA, .34, RX + p[0], p[1], RZ, 0, 1, 9);
  }
  for (const [x, y, r] of [[-1.1, 11.35, .34], [1.15, 11.5, .18]]) b.ball(FUR, r, RX + x, y, RZ, .03, 1, 8);
  b.box(METAL, .4, .95, .95, RX, 10.6, RZ, .03);
  // a porthole with the pilot, who did not volunteer
  b.cyl(METAL, .85, .85, .2, RX, 6.5, RZ + 1.7, .06, 18, [Math.PI / 2, 0, 0]);
  b.cyl('#7fd8ee', .65, .65, .06, RX, 6.5, RZ + 1.82, 0, 18, [Math.PI / 2, 0, 0]);
  b.ball(FUR, .42, RX, 6.35, RZ + 1.8, .02, 1, 10); b.ball('#e8b98a', .3, RX, 6.27, RZ + 2.05, 0, .85, 10);
  for (const s of [-1, 1]) { b.ball(CREAM, .11, RX + s * .15, 6.5, RZ + 2.28, .015, 1, 8); b.ball(INK, .05, RX + s * .15, 6.5, RZ + 2.38, 0, 1, 6); }
  post(RX, RZ, 2.6, 11.5);
  // the tower that holds it, behind
  const T = RZ - 3.7;
  for (const u of [-.8, .8]) for (const v of [-.6, .6]) b.beam(ALARM, .12, [RX + u, 0, T + v], [RX + u, 10.4, T + v], .04, 6);
  for (let y = 0, i = 0; y < 10; y += 1.7, i++) {
    b.beam(HAZ, .07, [RX - (i % 2 ? .8 : -.8), y, T + .6], [RX + (i % 2 ? .8 : -.8), y + 1.7, T + .6], .02, 5);
    b.box(ALARM, 1.85, .14, 1.45, RX, y + 1.7, T, .03);
  }
  for (const y of [3.4, 8.5]) { b.box(HAZ, .6, .3, 1.6, RX, y, T + 1.35, .05); b.box(INK, 1.2, .4, .4, RX, y, T + 2, .03); }
  post(RX, T, 1.1, 10.4);
  // fuel hose across the floor from two tanks at the back
  for (const x of [80.6, 83.2]) {
    b.cyl(OLIVE, 1, 1, 2.8, x, 1.4, -87.3, .08, 16); b.ball(OLIVE2, 1, x, 2.8, -87.3, .05, .45, 16);
    for (const y of [.7, 2.2]) b.cyl(HAZ, 1.04, 1.04, .25, x, y, -87.3, 0, 16);
    post(x, -87.3, 1, 3.2);
  }
  const hose = [[80.6, .25, -86.2], [79.6, .16, -84.6], [77.9, .16, -83.9], [76.6, .9, -83]];
  for (let i = 1; i < hose.length; i++) b.beam(INK, .16, hose[i - 1], hose[i], 0, 6);
  // cold steam at its foot
  const puff = new Batch().ball('#e9f4ee', .4, 0, 0, 0, 0, .6, 8).mesh(glow).geometry;
  const steam = [0, 1, 2, 3, 4, 5].map(() => { const o = new Batch().mesh(glow); o.geometry = puff; root.add(o); return o; });
  return t => steam.forEach((o, i) => {
    const u = (t * .45 + i / 6) % 1, a = i * 2.4;
    o.position.set(RX + Math.sin(a) * (1.4 + u * 1.9), .5 + u * .7, RZ + Math.cos(a) * (1.4 + u * 1.9));
    o.scale.setScalar(Math.sin(u * Math.PI) * .9 + .01);
  });
}
// the red button under glass, wired to the rocket. Somebody has fallen asleep beside it
function button(b, lights, post) {
  const x = 69, z = -75.6;
  b.box(DARK, 1.4, 1.1, 1.4, x, .55, z, .06); b.box(HAZ, 1.5, .14, 1.5, x, 1.17, z, .04);
  b.cyl(METAL, .5, .55, .18, x, 1.32, z, .03, 14); lights.ball(ALARM, .36, x, 1.4, z, 0, .7, 12);
  // the glass: only its edges, so that one sees the button
  for (const u of [-.6, .6]) for (const v of [-.6, .6]) b.beam(GLASS, .035, [x + u, 1.24, z + v], [x + u, 2.05, z + v], 0, 4);
  for (const v of [-.6, .6]) { b.beam(GLASS, .035, [x - .6, 2.05, z + v], [x + .6, 2.05, z + v], 0, 4); b.beam(GLASS, .035, [x + v, 2.05, z - .6], [x + v, 2.05, z + .6], 0, 4); }
  b.beam(INK, .08, [x + .7, .15, z], [71.4, .1, -78], 0, 5); b.beam(INK, .08, [71.4, .1, -78], [73, .5, -80.4], 0, 5);
  post(x, z, .75, 2.1);
}

// ---------- the round blast door, half open, and the countdown over it
const SEG = { a: [0, .55, .5, .14], g: [0, 0, .5, .14], d: [0, -.55, .5, .14], f: [-.25, .28, .14, .55], b: [.25, .28, .14, .55], e: [-.25, -.28, .14, .55], c: [.25, -.28, .14, .55] };
const NUM = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function blastDoor(b, lights, glow, hang, post) {
  const ring = new Batch();
  ring.add(new TorusGeometry(2.75, .34, 8, 28, Math.PI * 1.44), METAL, ring.at(56.5, 1.6, -78.85, 0, 0, -Math.PI * .22), .07);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * .18 + i * Math.PI * .17; ring.ball(HAZ, .16, 56.5 + Math.cos(a) * 2.75, 1.6 + Math.sin(a) * 2.75, -78.5, .02, 1, 8); }
  hang(ring.mesh(mats.decor, true), [[53, 1, -80], [56, 4, -80], [59, 1, -80]]);
  // the plate, swung out on its hinge
  const door = new Batch(), face = [Math.PI / 2, 0, 0], y = 2.45;
  door.cyl(OLIVE, 2.4, 2.4, .55, 0, y, 0, .1, 28, face);
  for (const s of [-1, 1]) {
    door.cyl(METAL, 1.9, 1.9, .1, 0, y, s * .31, .03, 28, face); door.cyl(OLIVE2, 1.55, 1.55, .1, 0, y, s * .35, 0, 28, face);
    door.add(new TorusGeometry(.75, .11, 6, 18), HAZ, door.at(0, y, s * .62), .03);
    for (let i = 0; i < 3; i++) door.box(HAZ, 1.5, .13, .12, 0, y, s * .62, .02, [0, 0, i * Math.PI / 3]);
    door.cyl(ALARM, .24, .24, .34, 0, y, s * .52, .03, 12, face);
    for (let i = 0; i < 10; i++) door.ball(DARK, .13, Math.cos(i * .628) * 2.15, y + Math.sin(i * .628) * 2.15, s * .3, 0, 1, 6);
  }
  for (const v of [1.2, 3.7]) door.box(DARK, 1, .35, .35, -2.3, v, 0, .04);
  const mesh = door.mesh(mats.decor, true), hinge = [53.9, -78.7], dx = -.34, dz = .94;
  mesh.position.set(hinge[0] + dx * 2.45, 0, hinge[1] + dz * 2.45);
  mesh.rotation.y = Math.atan2(-dz, dx);
  hang(mesh, [[53, 0, -80], [53, 1, -80]]);
  for (const u of [1, 2.6, 4]) post(hinge[0] + dx * u, hinge[1] + dz * u, .45, 4);
  // the countdown that starts again every time
  const box = new Batch().box(INK, 1.6, 1.7, .3, 61.5, 5.1, -78.95, .06);
  box.box(HAZ, 1.6, .18, .34, 61.5, 6.05, -78.95, .02);
  hang(box.mesh(mats.decor), [[61, 4, -80]]);
  const nums = NUM.map(keys => {
    const n = new Batch();
    for (const k of keys) { const [u, v, w, h] = SEG[k]; n.box('#ff5340', w, h, .06, 61.5 + u, 5.1 + v, -78.77, 0); }
    const o = n.mesh(glow), g = new Group(); g.add(o); hang(g, [[61, 4, -80]]); return o;
  });
  return t => { const now = 9 - Math.floor(t % 10); nums.forEach((o, i) => { o.visible = i == now; }); };
}

// ---------- what stands on the roofs and hangs on the back wall, to tell the two houses apart
function banana(b, x, y, z, s) {
  const p = [[-1, .5], [-.65, -.05], [0, -.3], [.65, -.05], [1, .6]];
  for (let i = 1; i < p.length; i++) b.beam(BANANA, .26 * s, [x + p[i - 1][0] * s, y + p[i - 1][1] * s, z], [x + p[i][0] * s, y + p[i][1] * s, z], .03, 7);
}
function skyline(root, b, hang, post) {
  // the dish that listens for bananas
  b.cyl(DARK, .35, .5, 1.6, 54, 5.8, -87, .05, 10); post(54, -87, .6, 1.8, 5);
  const dish = new Batch();
  dish.add(new SphereGeometry(2, 16, 5, 0, Math.PI * 2, 0, .95).rotateX(-Math.PI / 2), CREAM, dish.at(0, .6, 1.6, -.35), .06);
  dish.beam(DARK, .07, [0, .2, -.3], [0, 1.3, 1.7], .02, 5); dish.ball(ALARM, .25, 0, 1.3, 1.7, .03, 1, 8); dish.ball(METAL, .45, 0, 0, 0, .04, 1, 10);
  const turn = dish.mesh(mats.decor, true), at = new Group();
  turn.position.set(54, 6.7, -87); at.add(turn); hang(at, [[54, 4, -87]]);
  // a stove pipe and the flag of the Major over the barracks
  const s = new Batch();
  s.cyl(DARK, .28, .28, 1.8, 65.5, 5.9, -58, .04, 10); s.cyl(METAL, .5, .1, .35, 65.5, 6.95, -58, .03, 10);
  s.beam(METAL, .08, [73, 5, -58.5], [73, 8.4, -58.5], .03, 6); s.box(ALARM, 2.4, 1.5, .08, 71.75, 7.6, -58.5, .04);
  banana(s, 71.75, 7.5, -58.4, .55);
  hang(s.mesh(mats.decor, true), [[65, 4, -58], [73, 4, -59]]);
  // the Major himself, big, behind his rocket
  const x = 84.5, z = -91.9;
  b.box(ALARM, 5.6, 5.4, .1, x, 8.4, z, .08);
  for (const y of [5.65, 11.15]) b.box(HAZ, 5.9, .3, .2, x, y, z, .03);
  const dot = (c, r, u, y, o, sy = 1) => b.add(new SphereGeometry(r, 10, 6).scale(1, sy, .12), c, b.at(x + u, y, z + .1 + o * .07));
  for (const u of [-1.35, 1.35]) { dot(FUR, .55, u, 8.5, 0); dot('#e8b98a', .3, u, 8.5, 1); }
  dot(FUR, 1.45, 0, 8.4, 1); dot('#e8b98a', 1, 0, 7.95, 2, .8);
  for (const u of [-.4, .4]) { dot('#e8b98a', .45, u, 8.65, 2); dot(CREAM, .26, u, 8.65, 3); dot(INK, .12, u * .7, 8.65, 4); }
  b.beam(INK, .07, [x - .5, 7.65, z + .45], [x + .5, 7.65, z + .45], 0, 5);
  for (const q of [-1, 1]) b.beam(INK, .09, [x + q * .75, 9.15, z + .45], [x + q * .12, 8.95, z + .45], 0, 5);
  b.box(OLIVE, 2.9, .85, .3, x, 9.85, z + .35, .05); b.box(DARK, 3.2, .25, .6, x, 9.38, z + .4, .04); dot(HAZ, .28, 0, 9.9, 6);
  b.box(OLIVE, 3.6, 1.1, .16, x, 6.35, z + .2, .05); for (const u of [-1.2, -.85, -.5]) dot(HAZ, .14, u, 6.5, 3);
  return t => { turn.rotation.y = Math.sin(t * .4) * 2.2; };
}

// ---------- the war room
function warRoom(root, b, lights, glow, hang, post) {
  // the map table: sea, made up countries, pins and a toy submarine
  const x = 57.5, z = -85.3;
  b.box(DARK, 6.4, .8, 2.8, x, .4, z, .06); b.box(FUR, 7, .24, 3.4, x, .92, z, .06); b.box('#3d8fb5', 6.5, .06, 2.9, x, 1.07, z, 0);
  for (const [u, v, r] of [[-2.2, -.4, .8], [-1.5, .3, .55], [.3, -.6, .6], [.8, .1, .75], [2.4, .4, .6], [2, -.7, .35]]) b.cyl(OLIVE2, r, r, .04, x + u, 1.11 + r * .01, z + v, 0, 7);
  for (const [u, v, c] of [[-2, -.3, ALARM], [.5, -.5, ALARM], [1.1, .3, HAZ], [2.5, .3, ALARM], [-1.2, .5, HAZ]]) { b.beam(INK, .025, [x + u, 1.1, z + v], [x + u, 1.6, z + v], 0, 4); b.box(c, .34, .22, .04, x + u + .17, 1.52, z + v, 0); }
  b.ball(METAL, .22, x - .4, 1.22, z + .9, .02, .6, 10); b.box(METAL, .16, .25, .16, x - .4, 1.38, z + .9, .01);
  b.beam(ALARM, .03, [x - 2, 1.62, z - .3], [x + 2.5, 1.62, z + .3], 0, 4);
  for (const u of [-2.4, 0, 2.4]) post(x + u, z, 1.4, 1.1);
  // chairs, one lies
  for (const [u, v] of [[-2, 2.2], [1.6, -2.2]]) { b.box(ALARM, .8, .16, .8, x + u, .6, z + v, .03); b.box(ALARM, .8, .9, .14, x + u, 1.1, z + v + Math.sign(v) * .34, .03); b.cyl(INK, .1, .25, .55, x + u, .28, z + v, 0, 8); }
  b.box(ALARM, .8, .16, .8, 61.8, .2, -82.6, .03, [0, .5, 0]); b.box(ALARM, .8, .14, .9, 62.5, .12, -82.2, .03, [0, .5, 0]);
  // the wall of screens
  const frame = new Batch(), on = new Batch(), wall = -89.9, hold = [[53, 2, -91], [58, 2, -91], [62, 2, -91]];
  frame.box(DARK, 11.6, 3.5, .14, 57.5, 2.05, wall - .02, .06);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const sx = 53.4 + i * 2.75, sy = 1.2 + j * 1.65, kind = (i + j * 2) % 4;
    frame.box(INK, 2.55, 1.5, .1, sx, sy, wall + .08, 0);
    on.box(['#1d6b48', '#1e5470', '#7a2430', '#1d6b48'][kind], 2.35, 1.3, .04, sx, sy, wall + .15, 0);
    const line = (c, p, q) => on.beam(c, .035, [sx + p[0], sy + p[1], wall + .19], [sx + q[0], sy + q[1], wall + .19], 0, 4);
    if (kind == 0) { for (const r of [.25, .52]) on.add(new TorusGeometry(r, .022, 4, 18), SLIME, on.at(sx, sy, wall + .19)); line(SLIME, [-.65, 0], [.65, 0]); line(SLIME, [0, -.6], [0, .6]); }
    else if (kind == 1) { const p = [[-1, -.3], [-.6, .2], [-.2, -.1], [.2, .4], [.6, 0], [1, .35]]; for (let k = 1; k < p.length; k++) line('#6fe8ff', p[k - 1], p[k]); }
    else if (kind == 2) { line(BANANA, [-.55, .15], [-.25, -.3]); line(BANANA, [-.25, -.3], [.3, -.3]); line(BANANA, [.3, -.3], [.6, .3]); line(CREAM, [-.9, -.5], [.9, .5]); line(CREAM, [-.9, .5], [.9, -.5]); }
    else for (let k = 0; k < 6; k++) on.box(SLIME, .22, .25 + ((k * 5 + i) % 4) * .22, .02, sx - .85 + k * .34, sy - .45 + (.25 + ((k * 5 + i) % 4) * .22) / 2, wall + .18, 0);
  }
  hang(frame.mesh(mats.decor), hold); hang(on.mesh(glow), hold);
  // the sweep of the radar
  const sweep = new Batch().box(CREAM, .52, .05, .02, .26, 0, 0, 0).mesh(glow), turn = new Group();
  turn.add(sweep); const holder = new Group(); holder.add(turn); turn.position.set(53.4, 1.2, wall + .21);
  hang(holder, hold);
  // red cage lamps over the doors, and a light strip under the roof
  for (const [lx, lz, on_] of [[50.1, -85.5, [50, 3, -86]], [65.9, -85.5, [65, 3, -86]]]) hang(new Batch().ball(ALARM, .22, lx + (lx < 60 ? -.2 : .2), 3.5, lz, 0, 1, 8).mesh(glow), [on_]);
  hang(new Batch().box('#ffe7a8', 7, .08, .3, 57.5, 3.94, -85.3, 0).mesh(glow), [[54, 4, -86], [60, 4, -86]]);
  return t => { turn.rotation.z = -t * 2; };
}

// ---------- the barracks: bunks and far too many tins
function barracks(b, glow, hang, post) {
  const bunk = (x, z, c) => {
    for (const u of [-1.2, 1.2]) for (const v of [-.5, .5]) b.beam(DARK, .07, [x + u, 0, z + v], [x + u, 2.3, z + v], .02, 5);
    for (const y of [.55, 1.65]) { b.box(OLIVE, 2.5, .18, 1.1, x, y, z, .04); b.box(c, 1.5, .14, 1.02, x + .45, y + .15, z, .02); b.box(CREAM, .55, .18, .8, x - .85, y + .17, z, .02); }
    post(x, z, .75, 2.3); post(x - .8, z, .5, 2.3); post(x + .8, z, .5, 2.3);
  };
  bunk(65.4, -58.4, ALARM); bunk(65.4, -52.7, HAZ);
  // somebody under a blanket, feet out
  b.ball(ALARM, .45, 65.9, 1.9, -58.4, .03, .55, 10); b.ball(FUR, .3, 64.6, 1.98, -58.4, .03, 1, 10);
  const shelf = (x, z, w, side) => {
    const s = new Batch(), tins = new Batch();
    for (const y of [.5, 1.5, 2.5]) {
      s.box(METAL, w, .1, .6, x, y, z, .03);
      for (let u = -w / 2 + .25, k = 0; u < w / 2 - .1; u += .42, k++) {
        if ((k * 7 + y * 3 | 0) % 6 == 0) continue;
        s.cyl(METAL, .17, .17, .52, x + u, y + .31, z, 0, 8); tins.cyl(BANANA, .18, .18, .3, x + u, y + .31, z, 0, 8);
      }
    }
    for (const u of [-w / 2, w / 2]) s.box(DARK, .1, 3.1, .6, x + u, 1.55, z, .02);
    const hold = [[Math.floor(x), 1, z + side < -56 ? -60 : -52]];
    hang(s.mesh(mats.decor, true), hold); hang(tins.mesh(mats.decor), hold);
    for (let u = -w / 2 + .4; u < w / 2; u += .8) post(x + u, z, .4, 3);
  };
  shelf(72.5, -58.65, 2.6, -1); shelf(72.4, -51.3 - 1, 3, 1);
  // a tower of tins, and the one that fell
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) { const x = 72 + i * .46 + j * .23, y = .25 + j * .5; b.cyl(METAL, .21, .21, .48, x, y, -55.6, 0, 8); b.cyl(BANANA, .22, .22, .26, x, y, -55.6, 0, 8); }
  post(72.7, -55.6, .9, 1.6);
  b.cyl(METAL, .21, .21, .48, 71, .21, -54.6, .02, 8, [0, 0, Math.PI / 2]);
  hang(new Batch().ball('#ffe7a8', .22, 68.5, 3.7, -55.5, 0, 1, 8).mesh(glow), [[68, 4, -56]]);
}

// ---------- the lab: tanks with things that grew too well
function lab(root, b, g, lights, glow, post) {
  flat(g, '#57705c', 7.8, 15.6, 88.1, -54.5, .022);
  const blobs = [], bubbles = [];
  const bubble = new Batch().ball('#e6fff4', .13, 0, 0, 0, 0, 1, 8).mesh(glow).geometry;
  for (const [x, z, broken] of [[89.4, -60, 0], [89.4, -54.5, 0], [89.4, -49, 1]]) {
    b.cyl(DARK, 1.35, 1.5, .6, x, .3, z, .06, 18); b.cyl(HAZ, 1.38, 1.38, .16, x, .68, z, 0, 18);
    post(x, z, 1.4, broken ? 1.5 : 4.2);
    if (broken) {
      // it got out
      for (let i = 0; i < 9; i++) { const a = i * .7; b.box(GLASS, .34, .4 + (i * 5 % 4) * .22, .08, x + Math.cos(a) * 1.15, .95 + (i * 5 % 4) * .1, z + Math.sin(a) * 1.15, .02, -a + Math.PI / 2); }
      disc(lights, SLIME, 1.2, x - 2, z + .5, .034, 14); disc(lights, SLIME, .55, x - 3.4, z + 1, .04, 10);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) disc(g, '#2f7a5e', .18, x - 4 - i * .7, z + 1 + i * .25 + s * .22, .034, 7);
      continue;
    }
    b.cyl(DARK, 1.35, 1.2, .5, x, 4, z, .06, 18); b.cyl(METAL, .3, .3, 1.2, x, 4.8, z, .03, 8);
    // glass: ribs round a glowing back
    lights.box('#2fbf92', .12, 3, 2, x + .75, 2.25, z, 0);
    for (let i = 0; i < 5; i++) { const a = Math.PI * (.5 + i * .25); b.beam(GLASS, .05, [x + Math.cos(a) * 1.15, .7, z + Math.sin(a) * 1.15], [x + Math.cos(a) * 1.15, 3.8, z + Math.sin(a) * 1.15], 0, 4); }
    for (const y of [1.5, 3]) b.add(new TorusGeometry(1.15, .04, 4, 24).rotateX(Math.PI / 2), GLASS, b.at(x, y, z));
    const s = new Batch();
    if (z < -57) {
      // a banana of the size of a man
      const p = [[-.1, 1.4], [-.35, 2], [-.3, 2.7], [.05, 3.2]];
      for (let i = 1; i < p.length; i++) { s.beam(BANANA, .33, [0, p[i - 1][1], p[i - 1][0]], [0, p[i][1], p[i][0]], .05, 9); if (i > 1) s.ball(BANANA, .33, 0, p[i - 1][1], p[i - 1][0], 0, 1, 9); }
      s.ball(FUR, .33, 0, 1.4, -.1, .03, 1, 8); s.ball(CREAM, .13, -.33, 2.6, -.3, .02, 1, 8); s.ball(INK, .06, -.45, 2.6, -.3, 0, 1, 6);
    } else {
      s.ball(FUR, .55, 0, 2.2, 0, .04, 1.2, 12); s.ball(FUR, .42, 0, 3, 0, .04, 1, 12); s.ball('#e8b98a', .28, -.24, 2.94, 0, .02, .9, 10);
      for (const q of [-.4, .05, .42]) { s.ball(CREAM, .1, -.47, 3.08, q * .5, .015, 1, 8); s.ball(INK, .045, -.57, 3.08, q * .5, 0, 1, 6); }
      for (const q of [-1, 1]) s.beam(FUR, .13, [0, 2.5, q * .45], [-.2, 1.5, q * .8], .03, 6);
    }
    const o = s.mesh(mats.decor); o.position.set(x, 0, z); root.add(o); blobs.push(o);
    for (let i = 0; i < 3; i++) { const q = new Batch().mesh(glow); q.geometry = bubble; q.position.set(x - .8, 1, z - .6 + i * .6); root.add(q); bubbles.push(q); }
  }
  // the desk with its flasks
  b.box(METAL, 3, .14, 1, 86.7, 1, -46.2, .04); for (const u of [-1.3, 1.3]) b.box(DARK, .14, .95, .9, 86.7 + u, .48, -46.2, 0);
  for (const [u, c, r] of [[-1, SLIME, .24], [-.35, '#ff6ad5', .17], [.3, BANANA, .2], [1, SLIME, .15]]) { lights.ball(c, r, 86.7 + u, 1.07 + r, -46.2, 0, 1, 8); b.cyl(GLASS, .05, .07, .35, 86.7 + u, 1.2 + r * 2, -46.2, 0, 6); }
  for (const u of [-1, 0, 1]) post(86.7 + u, -46.2, .55, 1.1);
  return t => {
    blobs.forEach((o, i) => { o.position.y = Math.sin(t * 1.1 + i * 2) * .14; });
    bubbles.forEach((o, i) => { o.position.y = .9 + (t * .6 + i * .31) % 1 * 2.8; });
  };
}

// ---------- the armoured stop, and what lies about
function stop(root, b, lights, glow, post) {
  // a plated locker with a slot, and a roof of steel on two posts
  b.box(OLIVE, 2.4, 2.4, 1, 52, 2.2, -66.3, .08); b.box(INK, 1.4, .24, .06, 52, 2.6, -65.78, 0); b.box(HAZ, 2.45, .3, 1.05, 52, 1.5, -66.3, 0);
  for (const u of [-1, -.35, .35, 1]) for (const v of [1.15, 3.2]) b.ball(METAL, .09, 52 + u, v, -65.77, 0, 1, 6);
  for (const u of [-1, 0, 1]) post(52 + u, -66.3, .6, 2.5, 1);
  for (const x of [49.6, 56]) { b.beam(DARK, .12, [x, 1, -66.6], [x, 4.2, -66.6], .03, 6); post(x, -66.6, .15, 3.2, 1); }
  for (let i = 0; i < 7; i++) b.box(i % 2 ? OLIVE : OLIVE2, 1.02, .16, 2, 49.4 + i * 1.1, 4.25, -65.9, .04, [.08, 0, 0]);
  lights.ball('#ffe7a8', .2, 54.5, 4, -65.6, 0, 1, 8);
  // ammunition, and a warning by the line
  for (const [x, y, z, t] of [[54.6, 1.3, -66.2, .1], [55.5, 1.3, -66.3, -.2], [55, 1.9, -66.25, .35]]) { b.box(DARK, .85, .6, .6, x, y, z, .04, t); b.box(HAZ, .87, .14, .62, x, y, z, 0, t); }
  post(55, -66.2, .9, 1.2, 1);
  const beacon = new Batch().ball(ALARM, .26, 0, 0, 0, 0, 1, 8).mesh(glow).geometry;
  const lampsRed = [[49.6, 4.6, -66.6], [56, 4.6, -66.6], [65.6, 5.5, -79.6]].map(p => { const o = new Batch().mesh(glow); o.geometry = beacon; o.position.set(...p); root.add(o); return o; });
  return t => lampsRed.forEach((o, i) => { o.scale.setScalar((t * 1.6 + i * .5) % 1 < .5 ? 1 : .55); });
}

export default {
  at: 'ne', name: 'Bunker', wave: 14, sign: HAZ, skin: ['#9d9a7c', '#8d8a6d'], kinds: ['miner', 'mannequin'],
  // hazard stripes on the wall and a coil of wire along it
  top(b, x, l, n) {
    for (let i = 0, w = l / 4; i < 4; i++) b.box((i + n * 4) % 2 ? HAZ : INK, w, .45, .9, x - l / 2 + w * (i + .5), 3.55, 0, 0);
    b.box(DARK, l, .18, 1, x, 3.87, 0, .03);
    for (let u = x - l / 2 + .3; u < x + l / 2; u += .7) b.add(new TorusGeometry(.32, .03, 3, 8), METAL, b.at(u, 4.22, 0, 0, Math.PI / 2 - .35, 0));
  },
  spawns: [[48, -89, 'hole'], [86, -89.5, 'gap'], [69, -78.5, 'hole'], [89.5, -65, 'gap'], [80, -64, 'grave'], [48, -47, 'hole'], [68, -55.5, 'gap']],
  crates: [[52, -82], [86.5, -51.5], [82, -77.5], [71, -55, 5], [89.5, -82, 5], [58, -66, 1]],
  power: [[54, -86, 5], [81, -89.5, 5], [65, -70, 5], [85, -78], [52, -57], [79, -55], [68, -50], [63, -86]],
  players: [[55, -75.5], [55, -56], [71, -64], [80, -57], [68.5, -84]],
  props: [['gas', 79.5, -76], ['gas', 88, -74.5], ['barrel', 47.5, -71.5], ['barrel', 68, -87], ['barrel', 79, -49], ['barrel', 61, -62], ['trash', 49, -55], ['cone', 62, -75.5], ['cone', 78, -65.5], ['tire', 90, -45.8], ['tire', 70, -47]]
    .map(([k, x, z]) => ({ k, x, z })).concat({ k: 'bell', x: 89.5, y: 5, z: -90 }),
  plans() { return [house(), yard()]; },
  dress({ a, m, root, b, g, lights, glow, r, post, hang, lamp }) {
    // bare concrete over the purple floor of the station
    flat(g, '#8b886f', 47, 47, 68.5, -68.5, .006);
    tiles(g, a.box, r, '#7e7c65', '#6c6a56');
    // warning stripes along both sides of the line, and before the ways in
    for (const z of [-73.5, -67.5]) for (let x = 61.5; x < 90; x += 1.2) if (x < 63 || x > 67) flat(g, HAZ, .5, .9, x, z, .022, .7);
    for (const x of [54.5, 55.7, 56.9, 58.1]) flat(g, HAZ, .4, 2.2, x + .2, -74.8, .02, .6);
    const moves = [
      rocket(root, b, g, lights, glow, post), blastDoor(b, lights, glow, hang, post), warRoom(root, b, lights, glow, hang, post),
      lab(root, b, g, lights, glow, post), stop(root, b, lights, glow, post), skyline(root, b, hang, post),
    ];
    button(b, lights, post);
    for (const [x0, z0, x1, z1] of [[64.1, -77, 64.1, -61], [65.9, -79, 65.9, -61], [66, -88.1, 88, -88.1], [88.1, -88, 88.1, -79]]) {
      const rail = new Batch(), n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 3), at = u => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u];
      for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); rail.beam(HAZ, .06, [x, 5, z], [x, 6, z], .02, 5); }
      rail.beam(HAZ, .07, [x0, 6, z0], [x1, 6, z1], .02, 5);
      hang(rail.mesh(mats.decor), [.1, .5, .9].map(u => { const [x, z] = at(u); return [Math.floor(x), 4, Math.floor(z)]; }));
    }
    // striped lintels over the ways in: x, z, how wide, turned, the block that holds it
    for (const [x, z, w, turned, on] of [[70.5, -60.08, 3, 0, [70, 3, -60]], [69, -50.92, 4, 0, [69, 3, -52]], [62.92, -55.5, 3, 1, [63, 3, -56]], [49.92, -84.9, 4, 1, [50, 3, -86]], [66.08, -84.9, 4, 1, [65, 3, -86]]]) {
      const l = new Batch();
      for (let i = 0; i < w * 2; i++) { const u = -w / 2 + .25 + i * .5; l.box(i % 2 ? INK : HAZ, turned ? .14 : .5, .42, turned ? .5 : .14, x + (turned ? 0 : u), 3.24, z + (turned ? u : 0), 0); }
      hang(l.mesh(mats.decor), [on]);
    }
    barracks(b, glow, hang, post);
    // bulbs strung from the tower of the rocket to the corners of the silo
    for (const [x, y, z] of [[87.5, 7, -73.6], [65.5, 7, -90.5], [88, 7, -90.5]]) {
      b.rope(INK, .025, [RX, 10.2, RZ - 3.7], [x, y, z], 1, 10);
      if (y && z > -80) { b.beam(DARK, .1, [x, 0, z], [x, y, z], .03, 6); post(x, z, .15, y); } else b.beam(DARK, .08, [x, 5, z], [x, y, z], .02, 5);
      for (let i = 1; i < 10; i++) { const u = i / 10; lights.ball([HAZ, '#ff6a50', SLIME][i % 3], .14, RX + (x - RX) * u, 10.2 + (y - 10.2) * u - Math.sin(u * Math.PI) - .16, RZ - 3.7 + (z - RZ + 3.7) * u, 0, 1.2, 6); }
    }
    for (const [x, z, ang] of [[47.5, -53.5, 0], [81, -63, 0], [61, -48, 0], [86, -72, 1.57]]) lamp(x, z, ang, x == 61, b);
    m.labels.push({ t: 'TOP SECRET', c: '#ff5340', x: 56.5, y: 4.5, z: -78.4, w: 4.4 });
    return t => { for (const f of moves) f(t); };
  },
};
