// Creaky mansion: a big old house on a hill at night, made for the mode Horror. A cellar you walk into from the walled garden,
// hall, library, kitchen and ballroom over it, bedrooms and a gallery, and the attic under the roof. Bookcases and a fireplace turn
// when somebody pushes them, boards creak, and in a hunt the lights go out room by room. Everything here also works in a normal match.
//
// The grid: walls stand on cells 3k+1, so the places bots walk by (every 3 m) are never inside one. Floors are at 0, 5, 10 and 15.
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Points, PointsMaterial, SphereGeometry, BoxGeometry, CylinderGeometry } from 'three';
import { G, V, rng } from '../core.js';
import { Plan, Batch, rise, pad, land, tidy, newMap, spot, hash, fix, cellAt, HALF, STATIC, mats, INK, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

const SKY = ['#141a48', '#4b4580', '#c3d2ff', 1.5], HEMI = ['#c3c8ff', '#6a5072', 1.9];
const LAND = ['#3c5350', '#364a4a', '#2f3e44', '#28343c'];
const STONE = ['#8d93ad', '#7f86a3', '#9aa0b8'], BOARD = ['#9c6a48', '#8b5c40', '#ab7852'], DARK = '#5a3a44', TRIM = '#d8cbb8';
const SIDING = ['#6a4f7a', '#61477a', '#73587f'], PAPER = [['#5d6378', '#525870'], ['#3f8a7c', '#377a6e'], ['#a85a68', '#98505e'], ['#8a6f4e', '#7c6244']];
const ROOF = ['#3d3560', '#352e55', '#463c6c'], WOOD = '#7a4c3a', GOLD = '#d9a83c', IRON = '#3b3050', SHEET = '#d6d2e4';
const BOOKS = ['#c0504a', '#3f8a7c', '#d9a83c', '#5a6fb0', '#9b6fd0', '#d6d2e4'];
const stone = (x, y, z) => STONE[(x * 5 + y * 3 + z * 7 + 900) % 3], plank = (x, y, z) => BOARD[(z + (x + 90 >> 2) * 2 + 300) % 3];
const box = (s, x, y, z, w, h, d, c, o) => s.fill(x, y, z, w, h, d, typeof c == 'function' ? (i, j, k) => c(x + i, y + j, z + k) : c, o);
const cut = (s, x, y, z, w, h, d) => { for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) s.del(x + i, y + j, z + k); };

// outer walls are the cells x -17 and 16, z -20 and 4
function skin(x, y, z) {
  if (y < 4) return stone(x, y, z);
  if (y % 5 == 4) return TRIM;
  if ((x == -17 || x == 16) && (z == -20 || z == 4)) return DARK;
  return SIDING[(y + (x + z + 90 >> 3)) % 3];
}
const paper = (x, y, z) => y < 5 ? stone(x, y, z) : y % 5 == 0 ? DARK : PAPER[(y / 5 | 0) % 4][(x + z + 100) & 1];

// ---------- the house itself: it never breaks. Returns the plan
function shell() {
  const s = new Plan('house', { hard: 1 });
  for (let y = 0; y < 19; y++) for (let x = -17; x <= 16; x++) for (let z = -20; z <= 4; z++) if (x == -17 || x == 16 || z == -20 || z == 4) s.set(x, y, z, skin(x, y, z));
  for (const y of [4, 9, 14]) box(s, -16, y, -19, 32, 1, 23, plank);
  // windows, warm and cold
  for (const y of [5, 10]) {
    const c = (x, z) => hash(3, x * 7 + z + y * 31 + 999) < .45 ? '#ffd98a' : '#6f8fd0';
    for (const x of [-14, -13, -8, -7, 7, 8, 12, 13]) for (const z of [-20, 4]) for (let j = 1; j < 3; j++) s.set(x, y + j, z, c(x, z), { glass: 1 });
    for (const z of [-17, -16, -2, -1]) for (const x of [-17, 16]) for (let j = 1; j < 3; j++) s.set(x, y + j, z, c(x, z), { glass: 1 });
  }
  for (const x of [-9, -8, 8, 9]) for (const z of [-20, 4]) s.set(x, 16, z, '#ffd98a', { glass: 1 });
  // doors: the front one over the cellar one, out of the kitchen, out of the ballroom
  cut(s, -2, 5, 4, 4, 4, 1); cut(s, -2, 0, 4, 4, 4, 1);
  cut(s, -17, 5, -14, 1, 4, 4); cut(s, 16, 5, -8, 1, 4, 4);
  cut(s, -17, 0, -5, 1, 4, 4); cut(s, 16, 0, -14, 1, 4, 4); cut(s, 7, 0, -20, 4, 4, 1);

  // the ballroom is two floors high, with a gallery round it
  cut(s, 8, 9, -16, 5, 1, 17);
  // stairs, and the holes they come up through: the grand one, to the attic from the landing, out of the cellar to the
  // kitchen and to the ballroom, up to the gallery, and from the front bedroom to the attic
  const step = i => i & 1 ? '#b0495a' : '#c25566', wood = i => BOARD[i & 1];
  for (const [x, y, z, w, d] of [[-2, 9, -7, 4, 5], [-2, 14, -17, 4, 5], [-14, 4, -19, 5, 4], [12, 4, -3, 4, 5], [-14, 14, 0, 5, 4]]) cut(s, x, y, z, w, 1, d);
  rise(s, -2, 5, -7, 5, 4, 'n', 1, step);
  rise(s, -2, 10, -17, 5, 4, 'n', 1, step);
  rise(s, -14, 0, -19, 5, 4, 'w', 1, wood);
  rise(s, 12, 0, -3, 5, 4, 's', 1, wood);
  rise(s, 9, 5, -16, 5, 4, 'n', 1, step);
  rise(s, -14, 10, 0, 5, 4, 'w', 1, wood);
  // a hole in the attic floor over the gallery, to drop through
  cut(s, 13, 14, -10, 2, 1, 3);

  // the porch with stairs at both sides, the landing outside the kitchen, the balcony of the ballroom
  box(s, -6, 4, 5, 12, 1, 4, plank); box(s, -6, 9, 5, 12, 1, 4, (x, y, z) => ROOF[(x + z + 90) % 3]);
  for (const x of [-6, 5]) { box(s, x, 0, 8, 1, 4, 1, stone); box(s, x, 5, 8, 1, 4, 1, TRIM); }
  rise(s, 6, 0, 5, 5, 4, 'w', 1, wood, 9); rise(s, -11, 0, 5, 5, 4, 'e', 1, wood, 9);
  box(s, -21, 4, -14, 4, 1, 4, plank); box(s, -21, 0, -14, 1, 4, 1, stone); box(s, -21, 0, -11, 1, 4, 1, stone);
  rise(s, -21, 0, -10, 5, 4, 'n', 1, wood, 9);
  box(s, 17, 4, -9, 3, 1, 6, plank); box(s, 19, 0, -9, 1, 4, 1, stone); box(s, 19, 0, -4, 1, 4, 1, stone);

  // the roof, its gables and the chimneys
  for (let z = -21; z <= 5; z++) {
    const h = 18 + Math.min(z + 21, 5 - z, 6);
    for (let x = -18; x <= 17; x++) s.set(x, h, z, ROOF[(x + z * 2 + 300) % 3]);
    for (const x of [-17, 16]) for (let y = 19; y < h; y++) if (z >= -20 && z <= 4) s.set(x, y, z, skin(x, y, z));
  }
  for (const [x, z] of [[-13, -14], [11, -5]]) box(s, x, 20, z, 2, 8, 2, stone);
  return s;
}

// ---------- walls inside: the saw goes through them, and they grow back
function inner() {
  const a = new Plan('walls west'), b = new Plan('walls east');
  for (const y of [0, 5, 10]) for (const [s, x] of [[a, -5], [b, 4]]) {
    box(s, x, y, -19, 1, 4, 23, paper);
    cut(s, x, y, -2, 1, 4, 4); cut(s, x, y, -17, 1, 4, 4);
  }
  for (const y of [5, 10]) { box(a, -16, y, -8, 11, 4, 1, paper); cut(a, -16, y, -8, 4, 4, 1); }
  for (const [along, at, wall, y] of SECRETS) for (const s of [a, b]) cut(s, along == 'x' ? at : wall, y, along == 'x' ? wall : at, along == 'x' ? 3 : 1, 4, along == 'x' ? 1 : 3);
  return [a, b];
}
// what is stacked about in the attic and the cellar
function stacks() {
  const s = new Plan('attic'), r = new Plan('racks'), crate = (x, y, z) => (x + y + z) & 1 ? '#c6823c' : '#b07236';
  for (const [x, z] of [[-8, -14], [7, -3], [-2, 0], [11, -15], [-11, -8], [1, -8]]) { box(s, x, 15, z, 2, 1, 2, crate); s.set(x, 16, z, crate(x, 16, z)); }
  // wine racks
  for (const [x, z] of [[-11, -14], [-11, -5], [10, -12], [-2, -11], [1, -5]]) box(r, x, 0, z, 1, 3, 3, (i, y, k) => y == 1 && k & 1 ? '#3f8a5c' : y & 1 ? '#6d4434' : WOOD);
  return [s, r];
}
// ---------- the garden: its wall, the hedges, a shed and a glass house
const HEDGE = [[-23, 13, 16, 1], [8, 13, 15, 1], [-29, 19, 12, 1], [-11, 19, 6, 1], [5, 19, 6, 1], [17, 19, 12, 1], [-20, 25, 13, 1], [7, 25, 13, 1], [-23, 20, 1, 5], [22, 20, 1, 5], [-14, 14, 1, 5], [13, 14, 1, 5]];
function garden() {
  const w = new Plan('garden wall'), h = new Plan('hedges'), o = new Plan('outhouses');
  const wc = (x, y, z) => y == 3 ? TRIM : stone(x, y, z);
  box(w, -32, 0, -32, 64, 4, 1, wc); box(w, -32, 0, 31, 64, 4, 1, wc); box(w, -32, 0, -31, 1, 4, 62, wc); box(w, 31, 0, -31, 1, 4, 62, wc);
  for (const c of [-18, 0, 18]) for (const z of [-32, 31]) cut(w, c - 2, 0, z, 4, 4, 1);
  for (const c of [-12, 12]) for (const x of [-32, 31]) cut(w, x, 0, c - 2, 1, 4, 4);
  for (const [x, z, a, b] of HEDGE) box(h, x, 0, z, a, 3, b, (i, y, k) => ['#3f755f', '#4f8a6c', '#386655'][(i * 3 + y * 5 + k * 7 + 900) % 3]);
  // the shed, open at two corners
  box(o, -29, 0, -29, 7, 4, 7, (x, y, z) => x == -29 || x == -23 || z == -29 || z == -23 ? BOARD[(x + z + 90) % 3] : null);
  box(o, -29, 4, -29, 7, 1, 7, (x, y, z) => ROOF[(x + 90) % 3]);
  cut(o, -23, 0, -28, 1, 4, 3); cut(o, -28, 0, -23, 3, 4, 1);
  // the glass house
  for (let x = 22; x <= 28; x++) for (let z = 0; z <= 8; z++) {
    const e = x == 22 || x == 28 || z == 0 || z == 8, corner = (x == 22 || x == 28) && (z == 0 || z == 8 || z == 4);
    if (e) for (let y = 0; y < 4; y++) o.set(x, y, z, corner || y == 0 ? TRIM : '#8fd8c8', { glass: corner || y == 0 ? 0 : 1 });
    if (e || x == 25 || z == 4) o.set(x, 4, z, TRIM);
  }
  cut(o, 22, 0, 1, 1, 4, 3); cut(o, 28, 0, 5, 1, 4, 3); cut(o, 24, 0, 0, 3, 4, 1);
  tidy(o);
  return [w, h, o];
}

// ---------- small made things
// draws in the frame of one thing: x to its right, z out of its front
function frame(b, x, y, z, ry = 0) {
  const M = new Matrix4().makeRotationY(ry).setPosition(x, y, z), at = (px, py, pz, rx = 0, qy = 0, rz = 0) => M.clone().multiply(b.at(px, py, pz, rx, qy, rz));
  return {
    box: (c, w, h, d, px, py, pz, ink = .045, rz = 0) => b.add(new BoxGeometry(w, h, d), c, at(px, py, pz, 0, 0, rz), ink),
    cyl: (c, top, bot, h, px, py, pz, ink = .045, seg = 10, rx = 0, rz = 0) => b.add(new CylinderGeometry(top, bot, h, seg), c, at(px, py, pz, rx, 0, rz), ink),
    ball: (c, r, px, py, pz, ink = .04, sy = 1, seg = 10) => b.add(new SphereGeometry(r, seg, Math.ceil(seg * .6)).scale(1, sy, 1), c, at(px, py, pz), ink),
  };
}
// books on shelves, on the face at z
function shelves(f, w, h, z, seed, x0 = 0) {
  const r = rng(seed);
  for (let y = .12; y < h - .5; y += .82) {
    f.box(DARK, w - .16, .1, .14, x0, y, z, 0);
    for (let x = -w / 2 + .14; x < w / 2 - .25;) { const a = .12 + r() * .14, t = .42 + r() * .24; if (r() < .9) f.box(BOOKS[r() * BOOKS.length | 0], a, t, .12, x0 + x + a / 2, y + .05 + t / 2, z, .02, r() < .07 ? .22 : 0); x += a + .02; }
  }
}
// something solid the size of its cells, facing ry
function bookcase(b, m, x, y, z, w, h, d, ry) {
  fix(m, x, y, z, w, h, d);
  const side = Math.abs(Math.sin(ry)) > .5, long = side ? d : w, deep = side ? w : d, f = frame(b, x + w / 2, y, z + d / 2, ry);
  f.box(WOOD, long, h, deep - .16, 0, h / 2, 0, .06); f.box(DARK, long + .1, .2, deep, 0, h, 0);
  shelves(f, long, h, deep / 2 - .04, x * 13 + z + 500); shelves(f, long, h, -deep / 2 + .04, x + z * 7 + 900);
}
function table(b, m, x, y, z, w, d, cloth = TRIM) {
  fix(m, x, y, z, w, 1, d);
  const f = frame(b, x + w / 2, y, z + d / 2);
  f.box(WOOD, w, .18, d, 0, .92, 0); f.box(cloth, w - .2, .05, d - .3, 0, 1.02, 0, .02);
  for (const i of [-1, 1]) for (const k of [-1, 1]) f.cyl(DARK, .1, .14, .85, i * (w / 2 - .2), .43, k * (d / 2 - .2));
  f.box(DARK, w - .3, .35, d - .3, 0, .65, 0);
  for (let i = 0; i < 3; i++) f.cyl(i == 1 ? GOLD : SHEET, .18 - i % 2 * .1, .2, .1 + (i % 2) * .4, (i - 1) * w * .28, 1.12 + (i % 2) * .15, 0, .03);
}
function bed(b, m, x, y, z, w, d, c, ry) {
  fix(m, x, y, z, w, 1, d);
  const side = Math.abs(Math.sin(ry)) > .5, long = side ? w : d, wide = side ? d : w, f = frame(b, x + w / 2, y, z + d / 2, ry);
  f.box(WOOD, wide, .5, long, 0, .3, 0, .05); f.box(c, wide - .1, .45, long - .2, 0, .76, .06, .05); f.box(SHEET, wide - .4, .25, .7, 0, 1.08, -long / 2 + .55);
  f.box(DARK, wide + .1, 1.7, .18, 0, .85, -long / 2 + .06); f.ball(GOLD, .16, -wide / 2, 1.75, -long / 2 + .06); f.ball(GOLD, .16, wide / 2, 1.75, -long / 2 + .06);
}
function barrel(b, m, x, y, z) {
  b.cyl(WOOD, .55, .55, 1.4, x, y + .7, z, .05, 12); b.cyl('#96603f', .66, .66, .5, x, y + .7, z, .03, 12);
  for (const h of [.25, 1.15]) b.cyl(IRON, .62, .62, .1, x, y + h, z, .02, 12);
  m.posts.push({ x, z, r: .66, h: y + 1.4, y });
}
// places to hide in, made to stand inside: nothing of them is solid
function wardrobe(b, x, y, z, ry) {
  const f = frame(b, x, y, z, ry);
  f.box(DARK, 2.1, 3.3, .14, 0, 1.65, -.72); for (const s of [-1, 1]) { f.box(WOOD, .14, 3.3, 1.4, s * 1.05, 1.65, -.05); f.box(WOOD, .62, 3, .1, s * 1.18, 1.6, .9, .04, 0); f.ball(GOLD, .08, s * .95, 1.6, .98); }
  f.box(WOOD, 2.4, .25, 1.7, 0, 3.4, -.05); for (let i = -1; i < 2; i++) f.box(BOOKS[(i + 4) % 5], .42, 1.5, .1, i * .55, 2.25, -.5, .03);
}
function curtain(b, x, y, z, ry, c = '#8f3550') {
  const f = frame(b, x, y, z, ry);
  f.cyl(GOLD, .07, .07, 2.8, 0, 3.6, 0, .03, 8, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) { const u = -1.2 + i * .3, open = Math.abs(u) < .35; f.cyl(i & 1 ? c : '#7c2c46', .13, .22, open ? 1 : 3.5, u, open ? 3.05 : 1.78, .62 + (i & 1) * .14, .035, 7); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.cyl('#7c2c46', .14, .2, 3.5, s * 1.3, 1.78, .45 - i * .34, .03, 7);
}
function sheeted(b, x, y, z, a) {
  const f = frame(b, x, y, z, a);
  for (const [px, w, h] of [[-.9, .8, 2.4], [.9, 1, 1.8]]) { f.cyl(SHEET, w * .4, w * .75, h, px, h / 2, -.7, .06, 9); f.ball(SHEET, w * .42, px, h, -.7, .05, .8); }
  f.box(SHEET, 1.4, 1.2, .8, 0, .6, -1);
}
function bush(b, x, z, a) {
  for (let i = 0; i < 20; i++) { const q = a + i * 2.4, d = 1.05 + i % 3 * .18, h = .5 + (i * 7 % 5) * .42; b.ball(['#4f8a6c', '#3f755f', '#62a07c', '#386655'][i % 4], .42 + i % 2 * .1, x + Math.cos(q) * d, h, z + Math.sin(q) * d, .06, 1.2, 6); }
}
// a dead tree: trunk and crooked arms
function tree(b, m, x, z, a, s = 1, base = 0) {
  b.cyl('#6d5470', .2 * s, .5 * s, 5 * s, x, base + 2.5 * s, z, .07, 8);
  for (let i = 0; i < 5; i++) {
    const q = a + i * 2.4, y = base + (2.4 + i * .65) * s, l = (2.2 - i * .22) * s, e = [x + Math.cos(q) * l, y + l * .5, z + Math.sin(q) * l];
    b.beam('#62496a', .13 * s, [x, y, z], e, .05, 6); b.beam('#62496a', .06 * s, e, [e[0] + Math.cos(q + .9) * l * .55, e[1] + l * .55, e[2] + Math.sin(q + .9) * l * .55], .03, 5);
  }
  m?.posts.push({ x, z, r: .45 * s, h: 4.5 * s });
}
// one batch as a thing of its own that can move
function loose(m, draw, x, y, z, mat) { const b = new Batch(); draw(b); const o = b.mesh(mat || mats.decor, !mat); o.position.set(x, y, z); m.root.add(o); return o; }

// ---------- secret passages. Shut, their cells are solid like a wall. Whoever pushes against one finds that it turns.
// [along, first cell along, the wall cell, floor, what it is]
const SECRETS = [['x', -10, -8, 5, 'books'], ['z', -10, 4, 5, 'fire'], ['x', -10, -8, 10, 'books'], ['z', -10, 4, 0, 'wine']];
function secrets(m) {
  return SECRETS.map(([along, at, wall, y, kind]) => {
    const ax = along == 'x', cx = ax ? at + 1.5 : wall + .5, cz = ax ? wall + .5 : at + 1.5, b = new Batch(), f = frame(b, 1.5, 0, 0);
    if (kind == 'fire') {
      f.box(STONE[1], 3, 4, .6, 0, 2, 0, .06);
      for (const s of [-1, 1]) { f.box('#231a36', 1.9, 1.7, .1, 0, 1, s * .31, 0); f.box(TRIM, 2.7, .3, .3, 0, 2.15, s * .42); for (const u of [-1.1, 1.1]) f.box(STONE[2], .35, 2, .25, u, 1, s * .4); for (let i = 0; i < 4; i++) { f.cyl(WOOD, .1, .1, .6, -.6 + i * .4, .3, s * .38, .02, 6, 0, Math.PI / 2 - .4 + i * .25); f.ball('#ff8a1e', .09, -.5 + i * .33, .45, s * .4, .02); } f.cyl(GOLD, .1, .16, .5, -.9, 2.55, s * .4); f.cyl(GOLD, .16, .1, .4, .9, 2.5, s * .4); }
    } else {
      f.box(WOOD, 3, 4, .6, 0, 2, 0, .06);
      for (const s of [-1, 1]) if (kind == 'books') shelves(f, 3, 4, s * .34, wall * 7 + y + s + 100); else for (let i = 0; i < 12; i++) f.cyl(i % 5 ? '#3f8a5c' : '#c0504a', .2, .2, .16, -1 + i % 4 * .66, .6 + (i / 4 | 0) * 1.1, s * .32, .03, 9, Math.PI / 2);
    }
    const o = b.mesh(mats.decor, true); o.geometry.computeBoundingSphere(); o.position.set(ax ? at : cx, y, ax ? cz : at); m.root.add(o);
    // a thin light under it gives it away
    const glint = new MeshBasicMaterial({ color: '#ffd27a' }), strip = new Mesh(new BoxGeometry(2.4, .05, .7), glint);
    // not in Horror, where they are for those who know
    strip.position.set(1.5, .04, 0); o.add(strip); m.own.push(glint);
    const q = { o, strip, ax, at, wall, y, cx, cz, base: ax ? 0 : -Math.PI / 2, a: 0, side: 1, shut: false, wait: 0, p: V(cx, y + 2, cz) };
    seal(m, q, true);
    return q;
  });
}
function seal(m, q, shut) {
  if (q.shut == shut) return;
  q.shut = shut;
  const v = shut ? STATIC : 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const c = cellAt((q.ax ? q.at + i : q.wall) + HALF, q.y + j, (q.ax ? q.wall : q.at + i) + HALF);
    // a block that somebody has put in the doorway is theirs
    if (!m.grid[c] || m.grid[c] == STATIC) m.grid[c] = v;
  }
}
// how far off the face of it the nearest body is. Everybody sees where everybody is, so every page opens the same ones
function pushed(q) {
  let best = 9;
  for (const p of G.players.values()) {
    if (!p.alive || Math.abs(p.p.y - q.y) > 2.5) continue;
    const along = Math.abs(q.ax ? p.p.x - q.cx : p.p.z - q.cz), off = (q.ax ? p.p.z - q.cz : p.p.x - q.cx), d = Math.abs(off) - .5;
    if (along > 1.8 || d >= best) continue;
    best = d;
    if (!q.a || q.a < .05) q.side = (q.ax ? off > 0 : off < 0) ? 1 : -1;
  }
  return best;
}

// ---------- portraits. The eyes follow whoever looks. [x, y, z, facing], all on walls that never break
const H = Math.PI / 2;
const FACES = [[0, 7.2, -19, 0], [0, 12.4, -19, 0], [-16, 7.4, 1.2, H], [-16, 12.2, -10, H], [16, 7.2, -12.5, -H], [16, 12.2, -12.5, -H], [16, 12.2, 1.5, -H], [0, 12.2, 4, Math.PI], [-10.5, 7.4, 4, Math.PI], [10.5, 7.4, 4, Math.PI], [-10.5, 7.2, -19, 0], [16, 7.2, 1.5, -H]];
function portraits(m, b) {
  FACES.forEach(([x, y, z, a], i) => {
    const f = frame(b, x, y, z, a);
    f.box(GOLD, 1.5, 1.8, .16, 0, 0, .08, .05); f.box(['#3f4a6c', '#6c3f4e', '#3f6c58'][i % 3], 1.24, 1.54, .05, 0, 0, .17, 0);
    f.ball(['#8a5a3a', '#b98e6a', '#6d4a5c'][i % 3], .46, 0, .06, .16, .02, 1.1); f.ball('#e8c39a', .3, 0, -.08, .34, .02, 1.05);
    for (const s of [-1, 1]) f.ball('#fff6e6', .13, s * .17, .12, .52, .015);
    f.box(DARK, .5, .4, .1, 0, -.6, .2, .02); f.ball(INK, .06, 0, -.22, .64, 0, .6);
  });
  const mat = new MeshBasicMaterial({ color: '#150c26' }), eyes = new InstancedMesh(new SphereGeometry(.06, 8, 6), mat, FACES.length * 2), M = new Matrix4();
  eyes.frustumCulled = false; m.root.add(eyes); m.own.push(mat);
  return () => {
    const c = G.cam.position;
    FACES.forEach(([x, y, z, a], i) => {
      const nx = Math.sin(a), nz = Math.cos(a), dx = c.x - x, dy = c.y - y, dz = c.z - z, l = Math.hypot(dx, dy, dz) || 1, u = (dx * nz - dz * nx) / l * .07, v = dy / l * .06;
      for (let s = 0; s < 2; s++) { const w = (s ? .17 : -.17) + u; eyes.setMatrixAt(i * 2 + s, M.makeTranslation(x + nz * w + nx * .65, y + .12 + v, z - nx * w + nz * .65)); }
    });
    eyes.instanceMatrix.needsUpdate = true;
  };
}

// ---------- the lamps, one to a room. [x, y, z, colour, fire]
const LAMPS = [
  [0, 8.2, 0, '#ffc45c'], [-10.5, 8.2, -2, '#ffe08a'], [-9, 8.2, -13, '#fff0b0'], [10, 12, -8, '#ffd98a'], [-9, 13.2, -3, '#ff9ec0'], [-9, 13.2, -13, '#9dffcf'], [0, 13.2, -10, '#ffc45c'],
  [-8, 17.8, -6, '#c8b0ff'], [9, 17.8, -10, '#9dd0ff'], [-9, 3.2, -9, '#7dffc8'], [10, 3.2, -6, '#ffb45c'], [0, 8.2, 6.5, '#ffc45c'], [22, 3.6, -15, '#9dffcf'],
  [-14.6, 6, -2.5, '#ff9a3c', 'fire'],
];
function lamps(m, b) {
  const mat = new MeshBasicMaterial({ vertexColors: true });
  m.own.push(mat);
  return LAMPS.map(([x, y, z, c, k], i) => {
    if (i == 12) { b.cyl(IRON, .1, .16, 4, x, 2, z, .04, 8); b.cyl(IRON, .4, .2, .15, x, 4.1, z); m.posts.push({ x, z, r: .22, h: 4 }); }
    else if (!k) {
      // the chain, and the shade. The ballroom has its chandelier
      const top = y < 4 ? 4 : y < 9 ? 9 : y < 14 ? 14 : 24;
      if (i != 3) { b.beam(IRON, .03, [x, top, z], [x, y + .3, z], 0, 4); b.cyl(IRON, .12, .45, .3, x, y + .24, z, .035, 10); }
    }
    const bulb = i == 3 || k ? null : loose(m, q => q.ball(c, .18, 0, 0, 0, 0, 1.2, 8), x, y, z, mat);
    const p = V(x, y, z); p.c = c; if (k) p.k = k;
    return { p, y, bulb, i, fire: !!k };
  });
}
// in a hunt the rooms go dark one after the other, in an order that comes from the seed of the round, so no page has to tell another.
// js/horror/look.js draws nothing for a lamp that is far away, so a dead one is put out of sight
function outages(list) {
  const rooms = list.filter(l => !l.fire), order = rooms.map((_, i) => i);
  let seed = null;
  return t => {
    const D = G.horror?.on ? G.horror.s : null, hunt = D?.phase == 'hunt';
    if (hunt && D.seed !== seed) { seed = D.seed; const r = rng(seed + 31); rooms.forEach((_, i) => { order[i] = i; }); for (let i = order.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0, q = order[i]; order[i] = order[j]; order[j] = q; } }
    for (let k = 0; k < order.length; k++) {
      const l = rooms[order[k]], left = hunt ? 14 + k * 8 - (G.time - D.at) : 99, out = left <= 0 || left < 1.2 && Math.sin(t * 38) > 0;
      if (left <= 0 && !l.dead && hunt) G.audio?.play?.('horror_dark', { p: V(l.p.x, l.y, l.p.z), vol: .6 });
      l.dead = left <= 0;
      l.p.y = out ? l.y - 900 : l.y;
      if (l.bulb) l.bulb.visible = !out;
    }
  };
}

// boards that give away who walks on them
const BOARDS = [[0, 5, 2], [-3, 5, -11], [3, 10, -10], [-7, 5, -3], [-12, 5, -8.8], [-8, 5, -13], [6.5, 5, -12], [12, 5, -8], [-7, 10, -1], [-12, 10, -12], [0, 10, -1], [14, 10, -2], [6, 10, -13], [-4, 15, -6], [4, 15, -14], [9, 15, 0], [-12, 15, -13], [2, 5, 6.5]];
function creaks(b) {
  for (const [x, y, z] of BOARDS) for (let i = 0; i < 3; i++) b.box(i & 1 ? '#6d4434' : '#7a4c3a', 1.5, .03, .3, x, y + .02, z + (i - 1) * .36, .015, (x + z) % 2 * .06);
  const last = BOARDS.map(() => -9);
  return t => {
    for (const p of G.players.values()) {
      if (!p.alive || Math.hypot(p.v.x, p.v.z) < 3) continue;
      for (let i = 0; i < BOARDS.length; i++) {
        const q = BOARDS[i];
        if (Math.abs(p.p.x - q[0]) > .9 || Math.abs(p.p.z - q[2]) > .8 || Math.abs(p.p.y - q[1]) > .4 || t - last[i] < 1.6) continue;
        last[i] = t; G.audio?.play?.('creak', { p: p.p });
      }
    }
  };
}

// ---------- what moves, and what gives you a start. Only looks
function life(m) {
  const t0 = { chand: 0, books: 0, ghost: 0, chair: 0, knights: 0, pans: 0, eyes: 0, bats: 0 };
  const glow = new MeshBasicMaterial({ vertexColors: true });
  m.own.push(glow);
  const chand = loose(m, b => {
    b.beam(IRON, .06, [0, 0, 0], [0, -1.5, 0], .03, 5); b.ball(GOLD, .35, 0, -1.7, 0, .05, 1.3);
    for (let i = 0; i < 8; i++) { const a = i * .785, x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5; b.rope(GOLD, .07, [0, -1.6, 0], [x, -1.9, z], .35, 4); b.cyl(GOLD, .18, .08, .14, x, -1.88, z, .03, 8); b.cyl(SHEET, .06, .06, .35, x, -1.65, z, .02, 6); b.ball('#ffe27a', .09, x, -1.38, z, 0, 1.6, 6); b.ball('#bfe8ff', .08, x * .7, -2.35, z * .7, .02, 1.8, 5); }
  }, 10, 14, -8);
  // the grandfather clock in the hall
  const c = new Batch(), cf = frame(c, -3.6, 5, -11.5, H);
  cf.box(DARK, 1, 3.4, .55, 0, 1.7, 0, .06); cf.box(WOOD, 1.2, .35, .7, 0, 3.5, 0); cf.box('#231a36', .6, 1.5, .05, 0, 1.3, .29, 0); cf.cyl(SHEET, .36, .36, .08, 0, 2.7, .3, .03, 16, H); cf.box(INK, .05, .28, .03, 0, 2.82, .36, 0); cf.box(INK, .2, .05, .03, .08, 2.7, .36, 0);
  m.root.add(c.mesh(mats.decor, true)); m.posts.push({ x: -3.6, z: -11.5, r: .42, h: 8.5, y: 5 });
  const pend = loose(m, b => { b.beam(GOLD, .025, [0, 0, 0], [0, -1.05, 0], 0, 4); b.ball(GOLD, .14, 0, -1.12, 0, .025); }, -3.27, 7.1, -11.5);
  // two suits of armour. Their heads turn while nobody looks
  const knights = [-3.3, 3.3].map(x => {
    const b = new Batch(), f = frame(b, x, 5, 2.9, Math.PI);
    f.cyl(IRON, .55, .6, .2, 0, .1, 0); for (const s of [-1, 1]) { f.cyl(STONE[2], .14, .16, 1.1, s * .2, .75, 0); f.cyl(STONE[0], .11, .11, 1, s * .52, 1.75, 0); } f.cyl(STONE[2], .45, .3, .95, 0, 1.75, 0); f.box(GOLD, .1, .7, .06, 0, 1.8, .42); f.cyl(WOOD, .06, .06, 2.8, -.68, 1.6, .15, .03, 6); f.cyl(STONE[2], .01, .25, .5, -.68, 3.2, .15);
    m.root.add(b.mesh(mats.decor, true)); m.posts.push({ x, z: 2.9, r: .45, h: 7.6, y: 5 });
    return loose(m, q => { q.ball(STONE[2], .3, 0, 0, 0, .04, 1.15); q.box(INK, .36, .07, .1, 0, .03, .27, 0); q.cyl('#c0504a', .03, .16, .45, 0, .45, -.05, .03, 7); }, x, 7.55, 2.9);
  });
  knights.forEach(k => { k.rotation.y = Math.PI; });
  // rocking chairs
  const chair = (x, y, z, a) => { const o = loose(m, b => { for (const s of [-.45, .45]) { b.rope(WOOD, .07, [s, .3, -.8], [s, .3, .8], .25, 5); b.beam(WOOD, .06, [s, .15, -.4], [s, 1.9, -.65], .03, 5); b.beam(WOOD, .06, [s, .15, .4], [s, 1.1, .4], .03, 5); b.beam(WOOD, .06, [s, 1.1, .4], [s, 1.1, -.55], .03, 5); } b.box(DARK, 1, .14, .9, 0, .7, 0); b.box(DARK, 1, .7, .12, 0, 1.45, -.6, .04, [-.15, 0, 0]); }, x, y, z); o.rotation.order = 'YXZ'; o.rotation.y = a; return o; };
  const chairs = [chair(-9, 10, -11, .6), chair(3, 15, -3, -2)];
  // books that jump out of the shelf, pans over the range, a shape under a sheet, eyes in the cellar, bats by the graves
  const books = Array.from({ length: 6 }, (_, i) => { const o = loose(m, b => b.box(BOOKS[i], .5, .12, .36, 0, 0, 0, .03), -11.5, 7, -3.5); o.visible = false; return o; });
  const pans = [0, 1, 2, 3].map(i => loose(m, b => { b.beam(IRON, .02, [0, 0, 0], [0, -.5, 0], 0, 3); b.cyl(i & 1 ? '#b5653f' : STONE[0], .32, .26, .16, 0, -.8, 0, .04, 10, [0, 0, H]); }, -6.4, 8.6, -12 + i * .8));
  const ghost = loose(m, b => { b.cyl(SHEET, .35, .85, 2.2, 0, 1.1, 0, .06, 12); b.ball(SHEET, .45, 0, 2.2, 0, .05); for (const s of [-1, 1]) { b.ball(INK, .09, s * .17, 2.25, .41, 0, 1.4); b.beam(SHEET, .15, [s * .4, 1.6, 0], [s * 1, 1.9, .3], .04, 7); } }, 7, 15, -10);
  const eyes = loose(m, b => { for (const s of [-1, 1]) { b.ball('#ff5a3c', .11, s * .2, 0, 0, 0, .7); b.ball(INK, .04, s * .2, 0, .1, 0, 1.6); } }, -15.5, 1.8, -12, glow);
  const bats = Array.from({ length: 7 }, () => { const o = loose(m, b => { b.ball(IRON, .16, 0, 0, 0, .03); for (const s of [-1, 1]) { b.box(IRON, .5, .04, .26, s * .34, .04, 0, .03, [0, 0, s * .25]); b.ball('#fff27a', .03, s * .06, .05, .14, 0); } }, 24, 2, -23); o.visible = false; return o; });
  ghost.visible = eyes.visible = false;

  const fright = (x, y, z, r, k, key, secs) => ({ p: V(x, y, z), r, k, go: () => { t0[key] = secs; } });
  m.frights = [
    fright(-9.5, 5, -3, 5, 'whisper', 'books', 2), fright(7, 15, -10, 6, 'branch', 'ghost', 4), fright(-9, 10, -11, 5, 'whisper', 'chair', 5), fright(10, 5, -8, 6, 'bats', 'chand', 6),
    fright(0, 5, 1, 4.5, 'branch', 'knights', 2.5), fright(-9, 5, -11.5, 4.5, 'branch', 'pans', 4), fright(-13, 0, -12, 6, 'whisper', 'eyes', 3.5), fright(24, 0, -23, 8, 'owl', 'bats', 4),
  ];
  const dir = V();
  let turned = 0, at = Math.PI;
  return (t, dt) => {
    for (const k in t0) if (t0[k] > 0) t0[k] -= dt;
    const wild = Math.max(0, t0.chand) / 6;
    chand.rotation.set(Math.sin(t * .9) * .03 + Math.sin(t * 3.1) * .3 * wild, 0, Math.cos(t * .7) * .03 + Math.cos(t * 2.6) * .22 * wild);
    pend.rotation.x = Math.sin(t * 3.14) * .24;
    // which way the heads look changes only while the camera is turned away
    const c = G.cam.position, dx = -c.x, dz = 2.9 - c.z, l = Math.hypot(dx, dz) || 1;
    G.cam.getWorldDirection(dir);
    turned = (dx * dir.x + dz * dir.z) / l < .15 ? turned + dt : 0;
    if (turned > 1.5) { turned = -5; at = Math.random() < .6 ? null : Math.PI + Math.random() - .5; }
    for (const k of knights) {
      if (t0.knights > 0) k.rotation.y += dt * 14;
      else if (turned < 0) k.rotation.y = at ?? Math.atan2(c.x - k.position.x, c.z - k.position.z);
    }
    chairs.forEach((o, i) => { const fast = i == 0 && t0.chair > 0; o.rotation.x = Math.sin(t * (fast ? 7 : 1.6 + i * .3)) * (fast ? .3 : .09); });
    pans.forEach((o, i) => { o.rotation.x = Math.sin(t * (t0.pans > 0 ? 8 : 1.3) + i * 1.7) * (t0.pans > 0 ? .7 : .04); });
    books.forEach((o, i) => {
      const k = 2 - t0.books - i * .12;
      o.visible = t0.books > 0 && k > 0;
      if (o.visible) { o.position.set(-12 + i * .18 + k * (1.2 + i * .3), Math.max(5.1, 7.4 + k * 2 - k * k * 5), -4.5 + i * .35); o.rotation.set(k * (5 + i), k * 3, i); }
    });
    ghost.visible = t0.ghost > 0;
    if (ghost.visible) { const up = Math.min(1, (4 - t0.ghost) * 2, t0.ghost * 2); ghost.scale.set(1, Math.max(.05, up), 1); ghost.rotation.set(0, Math.atan2(c.x - 7, c.z + 10), Math.sin(t * 11) * .06); }
    eyes.visible = t0.eyes > 0 && t0.eyes % 1.2 > .14;
    if (eyes.visible) eyes.lookAt(c);
    bats.forEach((o, i) => {
      o.visible = t0.bats > 0;
      if (!o.visible) return;
      const k = 4 - t0.bats, a = i * .9 + k * (2 + i % 3 * .4);
      o.position.set(24 + Math.cos(a) * (1 + k), 1.5 + k * 1.6 + i % 3 * .4, -23 + Math.sin(a) * (1 + k));
      o.rotation.y = -a; o.scale.set(1 + Math.sin(t * 22 + i) * .35, 1, 1);
    });
  };
}

// ---------- outside: the moon, stars, the hill going down, and a village far below
function beyond(m) {
  const glow = new MeshBasicMaterial({ vertexColors: true, fog: false }), dots = new PointsMaterial({ color: '#cfdcff', size: 1.8, sizeAttenuation: false, fog: false });
  m.own.push(glow, dots);
  const r = rng(17), p = [];
  for (let i = 0; i < 380; i++) { const a = r() * 6.283, h = .12 + r() * .88, q = Math.sqrt(1 - h * h); p.push(Math.cos(a) * q * 330, h * 330, Math.sin(a) * q * 330); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3));
  const stars = new Points(g, dots); stars.frustumCulled = false;
  const b = new Batch();
  b.cyl('#ffefb8', 24, 24, 1, 0, 0, 0, 0, 44, [H, 0, 0]);
  for (const [x, y, q] of [[-9, 7, 5], [7, 11, 3], [9, -6, 6], [-6, -11, 3.5]]) b.cyl('#e5cf8e', q, q, .4, x, y, .6, 0, 18, [H, 0, 0]);
  const moon = b.mesh(glow); moon.position.set(-90, 120, -220); moon.lookAt(0, 0, 0);
  const l = new Batch();
  for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = 95 + r() * 60; l.box(i % 4 ? '#ffd98a' : '#ff9a3c', .8, .8, .8, Math.cos(a) * d, -19 - r() * 2, Math.sin(a) * d, 0); }
  m.root.add(stars, moon, l.mesh(glow));
}

const SPAWNS = [[-27, 0, 27], [-9, 0, 28], [9, 0, 28], [27, 0, 27], [27, 0, 15], [27, 0, -8], [27, 0, -16], [14, 0, -28], [0, 0, -28], [-15, 0, -28], [-28, 0, -17], [-28, 0, 0], [-27, 0, 16], [18, 0, 8]];
const CRATES = [[0, 0, 12], [-18, 0, 22], [18, 0, 22], [-26, 0, -7], [22, 0, -4], [0, 0, -25], [-18, 0, -25], [14, 0, -23], [-10, 0, 27], [10, 0, 16]];
const POWER = [[-4, 5, 6.5], [18, 5, -6], [-12, 5, -9.5], [10, 5, 1], [2.8, 10, -18], [-7, 10, 2], [9, 15, -18], [-12, 15, -15], [12, 0, -9], [-13, 0, -2], [0, 0, 27], [25, 0, -27]];
const THINGS = [[-10, 5, -5], [-8, 5, -15], [2.8, 5, -15], [9, 5, -1], [14.5, 5, -10], [-9, 10, -5], [-10, 10, -15], [-3, 10, -10], [14, 10, -5], [6, 10, -18], [-3, 15, -12], [10, 15, -5], [-8, 0, -8], [9, 0, -15], [-26, 0, 23], [22, 0, -12], [3, 5, 6.5]];
const PADS = [[-22, 4, 27], [23, 12, 27]];
const BUSH = [[-27, 22], [26, 22], [-17, 16], [17, 28], [-25.7, 6.4], [-12, -27], [19, -27], [26.3, -28.8]];

export function match() {
  const m = newMap('mansion', 36, 36, WAIT), g = new Batch(), b = new Batch(), r = rng(41);
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, stars: true, without: ['lava'], own: [] });
  m.night = { top: '#070b1e', low: '#231d44', fog: [3, 34], sun: ['#a9c0ff', .8], hemi: ['#8a86e6', '#2c2038', .55], moon: [-40, 62, -35] };
  m.plans = [shell(), ...inner(), ...stacks(), ...garden()];

  // ---------- ground: the garden, paths, flags under the house, the hill
  land(g, 36, 36, LAND);
  g.cyl('#2c3a42', 52, 88, 19, 0, -11.9, 0, 0, 30);
  for (let x = -16; x < 16; x += 2) for (let z = -19; z < 3; z += 2) g.box(STONE[(x + z * 3 + 400) % 6 >> 1], 1.94, .02, 1.94, x + 1, .02, z + 1, 0);
  for (let z = 9; z < 36; z += 1.3) g.cyl(['#8a7568', '#7f6b62', '#94806f'][z * 10 % 3 | 0], 1.7, 1.7, .02, (r() - .5) * .6, .03 + r() * .01, z, 0, 8);
  for (let i = 0; i < 80; i++) { const q = .8 + r() * 2.4; g.cyl(['#48705f', '#375450', '#52604f'][i % 3], q, q, .02, r() * 70 - 35, .008 + i * .0002, r() * 70 - 35, 0, 8); }

  // ---------- library
  const fl = 5, lib = frame(b, -16, fl, -2.5, H);
  fix(m, -16, fl, -4, 1, 2, 3); lib.box(STONE[1], 3, 2, 1, 0, 1, .5, .06); lib.box('#231a36', 1.8, 1.3, .05, 0, .7, 1.02, 0); lib.box(TRIM, 3.4, .25, 1.3, 0, 2.1, .6); lib.box(STONE[0], 1.8, 2, .6, 0, 3, .3);
  for (const s of [-.5, 0, .5]) { lib.ball('#ff8a1e', .22, s, .35, 1.05, .02, 1.7, 7); lib.cyl(WOOD, .1, .1, .8, s, .15, 1.15, .02, 6, 0, H); }
  bookcase(b, m, -13, fl, -5, 1, 3, 3, H); bookcase(b, m, -8, fl, -1, 1, 3, 3, -H);
  table(b, m, -12, fl, 1, 2, 1, '#3f8a7c');
  // ---------- kitchen
  table(b, m, -13, fl, -13, 3, 2);
  const range = frame(b, -5.5, fl, -10.5, -H);
  fix(m, -6, fl, -12, 1, 2, 3); range.box(IRON, 3, 1.5, 1, 0, .75, 0, .06); range.box(STONE[2], 3.1, .16, 1.1, 0, 1.58, 0); range.box(STONE[1], 2.4, .5, .9, 0, 1.9, -.05); for (const u of [-.8, .8]) { range.box('#ff8a1e', .7, .45, .05, u, .65, .52, .03); range.cyl(STONE[0], .36, .3, .42, u, 2.35, -.05); }
  // ---------- ballroom: the piano, columns under the gallery, a dance floor
  fix(m, 6, fl, -5, 2, 1, 2);
  const pi = frame(b, 7, fl, -4, H);
  pi.box('#241a38', 2, .5, 2, 0, 1.05, 0, .06); pi.box(SHEET, 1.7, .1, .35, 0, 1.12, 1.08, .02); for (let i = 0; i < 7; i++) pi.box(INK, .09, .05, .2, -.65 + i * .22, 1.19, 1.02, 0); for (const u of [-.8, .8]) for (const v of [-.8, .8]) pi.cyl('#241a38', .09, .13, .8, u, .4, v); pi.box('#241a38', 1.9, .1, 1.5, -.1, 1.8, -.25, .04, .3);
  g.cyl('#c9a36a', 4.6, 4.6, .02, 10.5, fl + .01, -7, 0, 24); g.cyl('#a85a68', 3.4, 3.4, .02, 10.5, fl + .025, -7, 0, 24);
  // rails round the gallery
  const rail = (x0, z0, x1, z1, y) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / .9)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; b.cyl(TRIM, .05, .08, .9, x, y + .45, z, .02, 6); } b.beam(WOOD, .09, [x0, y + .95, z0], [x1, y + .95, z1], .03, 6); };
  rail(7.9, -15.5, 7.9, .9, 10); rail(13.1, -15.5, 13.1, .9, 10); rail(8, 1.1, 13, 1.1, 10);
  rail(-6, 8.9, 6, 8.9, 5); rail(-20.9, -13.9, -20.9, -10, 5); rail(19.9, -8.9, 19.9, -3.1, 5);
  // ---------- rugs
  const rug = (x, y, z, w, d, c) => { g.box(GOLD, w, .02, d, x, y + .012, z, 0); g.box(c, w - .4, .02, d - .4, x, y + .025, z, 0); };
  rug(0, 5, 1, 3, 5, '#a8445a'); rug(0, 5, -13.5, 3, 7, '#a8445a'); rug(-10, 5, -2.5, 5, 4, '#3f6c8a'); rug(0, 10, 1, 4, 4, '#5a4a80'); rug(-9, 10, -3, 5, 3.4, '#a8445a'); rug(-9, 10, -13, 4, 5, '#3f8a7c'); rug(0, 15, -8, 5, 4, '#7c6244');
  // ---------- bedrooms
  bed(b, m, -15, 10, -6, 3, 2, '#a85a88', H); bed(b, m, -16, 10, -13, 3, 2, '#4a9f8a', H);
  table(b, m, -12, 10, -7, 1, 1, '#a85a88');
  // a rocking horse
  const hf = frame(b, -11, 10, -18, .5);
  hf.box('#c6823c', 1.2, .55, .45, 0, .9, 0); hf.box('#c6823c', .35, .8, .35, .6, 1.3, 0, .045, -.5); hf.box('#c6823c', .6, .35, .32, .95, 1.65, 0); hf.box('#c0504a', .6, .12, .5, -.05, 1.22, 0); for (const s of [-.25, .25]) { for (const u of [-.4, .4]) hf.box(WOOD, .12, .6, .1, u, .4, s, .03); hf.box('#c0504a', 1.8, .12, .1, 0, .08, s, .03); }
  // ---------- attic: beams, trunks, an old mirror
  for (const x of [-11, -2, 4, 10]) for (const z of [-17, 1]) { b.box(WOOD, .3, 4, .3, x + .5, 17, z + .5, .04); m.posts.push({ x: x + .5, z: z + .5, r: .2, h: 19, y: 15 }); }
  for (const [x, z, a] of [[-7, 1, .3], [13, -2, 1.7], [5, -17, -.4]]) { const f = frame(b, x, 15, z, a); f.box('#8f4a5a', 1.6, .8, .9, 0, .4, 0); f.cyl('#a85a68', .45, .45, 1.6, 0, .8, 0, .045, 10, 0, H); for (const u of [-.5, .5]) f.box(GOLD, .1, 1.3, .96, u, .62, 0, .02); m.posts.push({ x, z, r: .7, h: 16.1, y: 15 }); }
  // ---------- cellar
  for (const [x, z] of [[-15.2, -12], [-15.2, -10.6], [-15.2, -9.2], [14.5, -6.5], [14.5, -5], [-8, -18], [-6.6, -18], [2.6, -14], [8, 1.5]]) barrel(b, m, x, 0, z);
  for (const [x, z] of [[-11, -11], [10, -5], [-2, -2], [1, -14], [10, -17]]) { fix(m, x, 0, z, 1, 4, 1); b.box(STONE[1], 1, 4, 1, x + .5, 2, z + .5, .05); b.box(STONE[2], 1.3, .3, 1.3, x + .5, 3.85, z + .5); b.box(STONE[2], 1.3, .3, 1.3, x + .5, .15, z + .5); }
  for (let i = 0; i < 26; i++) b.ball('#2c2344', .18 + r() * .22, -14.5 + r() * 2.2, .1 + r() * .3, -3 + r() * 1.6, .03, .8, 6);
  // cobwebs in the corners
  for (const y of [3.9, 8.9, 13.9, 17.9]) for (const [x, z, sx, sz] of [[-15.95, -18.95, 1, 1], [15.95, -18.95, -1, 1], [-15.95, 3.95, 1, -1], [15.95, 3.95, -1, -1]]) {
    const at = (i, d) => [x + sx * Math.cos(i / 3 * H) * d, y - d * .3, z + sz * Math.sin(i / 3 * H) * d];
    for (let i = 0; i < 4; i++) b.beam(SHEET, .008, [x, y, z], at(i, 1.3), 0, 3);
    for (const d of [.45, .85, 1.2]) for (let i = 0; i < 3; i++) b.beam(SHEET, .006, at(i, d), at(i + 1, d), 0, 3);
  }

  // ---------- places to hide
  // one climbs into these with the use key. yaw: the way out
  const hides = [], hide = (x, y, z, k, yaw, rad = 1.2) => hides.push({ p: V(x, y, z), r: rad, k, yaw });
  for (const [x, y, z, a] of [[-14.6, 5, -6, 0], [-7, 5, -17.9, 0], [-14.6, 5, -9.6, H], [-7, 10, -5.9, 0], [-7, 10, -17.9, 0], [6.3, 10, 2.5, H], [-15, 15, -1.5, H]]) { wardrobe(b, x, y, z, a); hide(x, y, z, 'wardrobe', a); }
  for (const [x, y, z, a] of [[-14.6, 5, 3, Math.PI], [6.6, 5, 2.9, Math.PI], [14.6, 5, -17.9, 0], [6.6, 5, -17.9, 0], [-3, 10, 2.9, Math.PI], [2.9, 10, 2.9, Math.PI], [14.6, 10, -17.9, 0], [-14.6, 10, -2, H], [-14.6, 10, -17.9, 0]]) { curtain(b, x, y, z, a); hide(x, y, z, 'closet', a); }
  for (const [x, y, z, a] of [[-14, 15, -17.5, 0], [14, 15, 2.5, Math.PI], [2.8, 15, -17.8, 0], [14, 15, -17.5, 0], [-15, 0, 2.6, Math.PI], [14.5, 0, -18, 0]]) { sheeted(b, x, y, z, a); hide(x, y, z, 'closet', a, 1.3); }
  // behind the two stairs, under the two out of the cellar, and in the shed
  for (const [x, z] of [[0, -7.9], [11, -17]]) { wardrobe(b, x, 5, z, Math.PI); hide(x, 5, z, 'wardrobe', Math.PI); }
  hide(-14.5, 0, -17.5, 'closet', -H); hide(14, 0, 1.7, 'closet', 0); hide(-26.5, 0, -26.5, 'shed', 0, 2);
  for (const [x, z] of BUSH) { bush(b, x, z, x); hide(x, 0, z, 'bush', undefined, 1.3); }
  m.hides = hides;

  // ---------- the garden: a fountain, a gazebo, graves, dead trees, lamp posts by the gate
  b.cyl(STONE[2], 2.4, 2.6, .8, 0, .4, 19, .07, 16); b.cyl('#2f5f8c', 2.1, 2.1, .05, 0, .83, 19, 0, 16); b.cyl(STONE[0], .35, .55, 2.2, 0, 1.9, 19, .05, 10); b.cyl(STONE[1], 1.1, .5, .4, 0, 3, 19, .05, 12); b.ball(STONE[2], .4, 0, 3.6, 19, .05);
  m.posts.push({ x: 0, z: 19, r: 2.5, h: .8 }, { x: 0, z: 19, r: .5, h: 3.9 });
  for (let i = 0; i < 6; i++) { const a = i * 1.047, x = -24 + Math.cos(a) * 3, z = 8 + Math.sin(a) * 3; b.cyl(TRIM, .18, .22, 3.6, x, 1.8, z, .04, 8); m.posts.push({ x, z, r: .22, h: 3.6 }); }
  b.cyl(ROOF[2], .2, 3.7, 1.8, -24, 4.5, 8, .08, 6); b.ball(GOLD, .3, -24, 5.5, 8);
  for (let i = 0; i < 14; i++) {
    const x = 19.5 + i % 5 * 2.2, z = -28 + (i / 5 | 0) * 3.4 + (i % 2) * .4, f = frame(b, x, 0, z, (hash(3, i) - .5) * .6);
    if (Math.abs(x - 24) < 1 && Math.abs(z + 23) < 2) continue;
    f.box(STONE[i % 3], 1, 1.1, .3, 0, .6, 0, .05, (hash(5, i) - .5) * .35); if (i % 3) f.cyl(STONE[i % 3], .5, .5, .3, 0, 1.15, 0, .05, 12, H); else f.box(STONE[2], 1.3, .22, .4, 0, 1.2, 0); f.box(GOLD, .5, .1, .06, 0, .8, .18, .02, -.35);
    m.posts.push({ x, z, r: .5, h: 1.4 });
  }
  for (const [x, z, a, s] of [[-29, 27, 1, 1.2], [29, 26, 2, 1], [29, -20, 4, 1.3], [-22, -18, 0, 1], [8, -27, 3, 1.1], [-8, -26, 5, .9], [-29, -6, 2, 1.1], [24, 16, 0, 1], [-18, 29, 4, .9], [29, -29, 1, 1]]) tree(b, m, x, z, a, s);
  for (const [x, z, a, s] of [[-40, 30, 1, 1.4], [-43, 2, 2, 1.6], [-39, -34, 3, 1.3], [-8, -43, 4, 1.5], [24, -41, 5, 1.4], [42, -12, 0, 1.6], [40, 24, 1, 1.3], [14, 42, 2, 1.5]]) tree(b, null, x, z, a, s, -2.2);
  for (const x of [-2.6, 2.6]) { b.box(STONE[2], 1, 5, 1, x, 2.5, 31.5, .06); b.ball('#ffd98a', .45, x, 5.4, 31.5, .06); }
  // the turret on the roof
  b.cyl(SIDING[0], 2.4, 2.4, 5, -14, 24, 1, .09, 10); b.cyl(ROOF[0], .15, 3.1, 5.5, -14, 29.2, 1, .09, 10); for (const a of [0, 1.57, 3.14, 4.71]) b.box('#ffd98a', .8, 1.4, .8, -14 + Math.sin(a) * 2.1, 24.6, 1 + Math.cos(a) * 2.1, .06);

  for (const [x, z, h] of PADS) pad(b, m, x, 0, z, h);
  const look = portraits(m, b), creak = creaks(b), move = life(m), lights = lamps(m, b), dark = outages(lights), doors = secrets(m);
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  beyond(m);

  m.lamps = lights.map(l => l.p);
  // bots find their way with every passage open, and push through when they get there
  m.whole = f => { const was = doors.map(q => q.shut); for (const q of doors) seal(m, q, false); try { return f(); } finally { doors.forEach((q, i) => seal(m, q, was[i])); } };
  m.tick = (t, dt) => {
    for (const q of doors) {
      q.strip.visible = G.mode == 'match';
      const d = pushed(q);
      // it opens for a push and stays so while somebody is near
      if (d < 1.05) { if (q.wait <= 0) G.audio?.play?.('creak', { p: q.p }); q.wait = 1; } else if (q.wait > 0) q.wait = d < 2.2 ? 1 : q.wait - dt;
      seal(m, q, q.wait <= 0);
      q.a += ((q.wait > 0 ? 1 : 0) - q.a) * Math.min(1, dt * 6);
      if (q.a < .002) q.a = 0;
      q.o.rotation.y = q.base + q.side * q.a * 1.65;
    }
    look(); creak(t); move(t, dt); dark(t);
  };
  m.spawns = SPAWNS.map(p => spot(...p)); m.crates = CRATES.map(p => V(...p)); m.things = THINGS.map(p => V(...p));
  m.spots = { banana: V(0, 0, 13), power: POWER.map(p => V(...p)) };
  // what the runners can work on
  m.jobs = [['gen', -15, 0, -7, H], ['valve', -15.2, 5, -18, H], ['fuse', 15.2, 5, -15.5, -H], ['bell', 0, 10, -18.3, 0], ['wires', -15.2, 15, -9, H], ['valve', 15, 0, -8, -H]].map(([k, x, y, z, yaw]) => ({ p: V(x, y, z), k, yaw }));
  m.lairs = [V(0, 5, -11), V(9, 5, -8), V(-9, 0, -7), V(-8, 15, -9)];
  return m;
}

// ---------- a 1v1 in the yard behind the house
export const duel = () => arena({
  kind: 'mansion1v1', sky: SKY, hemi: ['#c3c8ff', '#6a5072', 1.8], sea: null, stars: true,
  skin: { wall: ['#6a4f7a', '#4f6a7a'], shield: ['#c0504a', '#3f8a7c'], pane: ['#9c6a48', '#7f86a3'], tower: ['#73587f', '#587a80'], low: ['#ab7852', '#9aa0b8'], glass: ['#ffd98a', '#9dffcf'] },
  mid: ['#5a4a80', '#d9a83c', '#b0495a'], tiles: ['#6d6878', '#7c6a70', '#646c84', INK, '#8a7568'],
  ground: (m, g) => land(g, 25, 30, LAND),
  out(m, b, twice) {
    twice(s => {
      // a wing of the house over the wall, and dead trees
      b.box(SIDING[1], 14, 16, 5, 0, 8, s * 27, .09); b.cyl(ROOF[1], .2, 10.4, 7, 0, 19.4, s * 27, .1, 4, [0, Math.PI / 4, 0]);
      for (const x of [-4.5, 0, 4.5]) for (const y of [8, 13]) b.box('#ffd98a', 1.4, 2.2, .2, x * s, y, s * 24.4, .07);
      for (const [x, z, a] of [[-20, 10, 1], [20, -4, 3], [-19, -18, 5]]) tree(b, null, x * s, z * s, a, 1.8);
    });
  },
});
