// Power plant: two cooling towers at the back, one torn open with the leak inside, a turbine hall with a gallery and a
// crane, a control room with a pipe run over to the hall, and the transformers that should have been switched off
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, TorusGeometry, Vector3 } from 'three';
import { Plan, Batch, rise, mats, INK, CREAM } from '../../world/build.js';
import { BANANA, LIME, flat, disc, tube, word, FONT } from './kit.js';

// concrete, slate, hazard yellow, slime
const CONC = '#d3d8e4', CONC2 = '#bcc3d6', SLATE = '#4d5676', SLATE2 = '#6a7494', YELLOW = '#ffc61a', SLIME = '#7be528', GLASS = '#c9ff7a';

// ---------- the blocks
const HX = 66, HZ = -69, HW = 20, HD = 16, HH = 9;      // the turbine hall
const inside = (v, from, n) => v >= from && v < from + n;
function hall() {
  const s = new Plan('turbinehall', { x0: HX, z0: HZ, w: HW, d: HD });
  for (let x = HX; x < HX + HW; x++) for (let z = HZ; z < HZ + HD; z++) {
    const west = x == HX, east = x == HX + HW - 1, north = z == HZ, south = z == HZ + HD - 1;
    if (!(west || east || north || south)) continue;
    const u = north || south ? x - HX : z - HZ, pier = (west || east) && (north || south) || u % 5 == 4;
    for (let y = 0; y < HH; y++) {
      const door = y < 4 && (south && (inside(x, 69, 4) || inside(x, 78, 4)) || north && inside(x, 73, 5) || west && inside(z, -61, 4) || east && inside(z, -59, 4));
      // where the pipe run comes in
      if (door || west && y > 4 && y < 8 && inside(z, -68, 3)) continue;
      const pane = !pier && (y == 6 || y == 7);
      s.set(x, y, z, pane ? GLASS : y == 0 || y == HH - 1 ? SLATE : pier ? SLATE2 : y == 4 ? YELLOW : CONC, { glass: pane ? 1 : 0 });
    }
  }
  // the gallery along the north wall, and the way up
  s.fill(HX + 1, 4, HZ + 1, HW - 2, 1, 4, (i, j, k) => k == 3 ? YELLOW : SLATE2);
  rise(s, 82, 0, -64, 5, 2, 'n', 1, i => i % 2 ? SLATE : SLATE2);
  return s;
}
function control() {
  const s = new Plan('control', { x0: 45, z0: -74, w: 9, d: 9 });
  for (let x = 45; x < 54; x++) for (let z = -74; z < -65; z++) {
    const edge = x == 45 || x == 53 || z == -74 || z == -66;
    s.set(x, 4, z, edge ? YELLOW : SLATE2);
    if (!edge) continue;
    for (let y = 0; y < 4; y++) {
      if (x == 53 && inside(z, -72, 4) || z == -74 && inside(x, 48, 4)) continue;
      const pane = (y == 1 || y == 2) && (x == 53 || z == -66) && x % 4 != 1 && z % 4 != 3;
      s.set(x, y, z, pane ? GLASS : y ? CONC : SLATE, { glass: pane ? 1 : 0 });
    }
  }
  // up to the roof, and from there over to the gallery
  rise(s, 49, 0, -65, 5, 2, 'w', 1, i => i % 2 ? SLATE : SLATE2);
  s.fill(54, 4, -68, 12, 1, 3, (i, j, k) => i % 4 == 3 ? YELLOW : SLATE2);
  s.fill(59, 0, -67, 1, 4, 1, (i, j) => j % 2 ? YELLOW : SLATE);
  return s;
}

// ---------- cooling towers
const TALL_T = 21, waist = y => 5.3 * Math.hypot(1, (y - 14.5) / 14.5);
// a surface from f(u, v) -> [x, y, z], both 0 to 1. Its front is dv x du
function sheet(f, nu, nv) {
  const p = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, c = a + nu + 1;
    ix.push(a, c, a + 1, a + 1, c, c + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
// a piece of tower wall from angle a0 to a1, as high as h(a)
function shell(b, cx, cz, a0, a1, h, n, { out = CONC, inn = SLATE2, ink = .12, caps = true } = {}) {
  const at = (a, y, d = 0) => [cx + Math.cos(a) * (waist(y) - d), y, cz + Math.sin(a) * (waist(y) - d)], ang = u => a0 + (a1 - a0) * u, id = b.at(0, 0, 0);
  b.add(sheet((u, v) => at(ang(u), h(ang(u)) * v), n, 10), out, id, ink);
  b.add(sheet((u, v) => at(ang(1 - u), h(ang(1 - u)) * v, .6), n, 10), inn, id);
  b.add(sheet((u, v) => at(ang(u), h(ang(u)), .6 * v), n, 1), CONC2, id);
  if (caps) for (const [a, flip] of [[a0, 1], [a1, 0]]) b.add(sheet((u, v) => at(a, h(a) * v, .6 * (flip ? 1 - u : u)), 1, 10), SLATE, id);
}
const band = (b, c, cx, cz, y0, y1) => b.add(sheet((u, v) => { const a = u * 6.2832, y = y0 + (y1 - y0) * v, r = waist(y) + .06; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; }, 36, 2), c, b.at(0, 0, 0));
const FULL = [83, -83], TORN = [65.5, -82.5], RAD = Math.PI / 180;

function towers(b, lights, g, post) {
  const [fx, fz] = FULL, [tx, tz] = TORN;
  shell(b, fx, fz, 0, Math.PI * 2, () => TALL_T, 36, { caps: false });
  band(b, YELLOW, fx, fz, 16.4, 18); band(b, SLATE, fx, fz, 18, 18.7); band(b, YELLOW, fx, fz, 18.7, 20.3); band(b, SLATE, fx, fz, 0, 1.6);
  b.add(new TorusGeometry(waist(TALL_T) - .25, .42, 6, 36).rotateX(Math.PI / 2), SLATE, b.at(fx, TALL_T, fz), .06);
  post(fx, fz, 7.4, TALL_T);
  // a big painted 2, looking at the yard
  const two = new Batch(), a = 118 * RAD, y = 10;
  tube(two, SLATE, FONT[2][0].split(' ').map(q => [(+q[0] - 1) * 1.5, (+q[1] - 2) * 1.35]), .36, 0);
  b.add(two.mesh(mats.decor).geometry, SLATE, b.at(fx + Math.cos(a) * (waist(y) + .45), y, fz + Math.sin(a) * (waist(y) + .45), 0, Math.PI / 2 - a));

  // the torn one: high at the back, broken down to stumps beside the two holes
  const jag = (lo, hi, a0, a1) => a => { const u = (a - a0) / (a1 - a0), k = Math.round(u * 24); return lo + (hi - lo) * Math.pow(Math.sin(Math.PI * u), .7) + ((k * 7) % 5 - 2) * .5; };
  const arcs = [[165, 375, jag(4.5, 15.5, 165 * RAD, 375 * RAD), 42], [58, 95, jag(2.6, 5, 58 * RAD, 95 * RAD), 9]];
  for (const [d0, d1, h, n] of arcs) {
    const a0 = d0 * RAD, a1 = d1 * RAD;
    shell(b, tx, tz, a0, a1, h, n);
    // foot, rebar sticking out of the break
    b.add(sheet((u, v) => { const q = a0 + (a1 - a0) * u; return [tx + Math.cos(q) * (waist(1.4 * v) + .06), 1.4 * v, tz + Math.sin(q) * (waist(1.4 * v) + .06)]; }, n, 1), SLATE, b.at(0, 0, 0));
    for (let i = 1; i < n; i += 3) {
      const q = a0 + (a1 - a0) * i / n, y = h(q), r = waist(y) - .3, x = tx + Math.cos(q) * r, z = tz + Math.sin(q) * r;
      b.beam(INK, .05, [x, y - .2, z], [x + Math.cos(q + i) * .4, y + .7 + i % 2 * .5, z + Math.sin(q + i) * .4], 0, 4);
    }
    for (let q = a0 + .06; q < a1; q += .125) post(tx + Math.cos(q) * 7.15, tz + Math.sin(q) * 7.15, .5, Math.min(h(q), 6));
  }
  // the pieces that came off, by the holes
  for (const [x, z, s, t] of [[55.6, -77.4, 1, .4], [56.6, -76, .6, 1.9], [73.6, -76.4, .7, .9], [61, -86.6, .8, 2.2]]) {
    b.box(CONC2, 1.5 * s, .7 * s, 1.1 * s, x, .3 * s, z, .06, [.25, t, .2]);
    b.beam(INK, .04, [x, .4 * s, z], [x + .8 * s, 1.1 * s, z - .3], 0, 4);
    post(x, z, .6 * s, .7 * s);
  }
  flat(g, '#5b6180', 9.4, 9.4, tx, tz, .036, Math.PI / 4);
}

// storage tanks fill the corners behind the towers, where no zombie would find anybody
function tanks(b, post) {
  for (const [x, z, r, h, c] of [[74.4, -88.6, 2.9, 8, CONC2], [89.9, -89.9, 1.5, 5.5, CONC]]) {
    b.cyl(c, r, r, h, x, h / 2, z, .1, 20); b.ball(SLATE2, r, x, h, z, .08, .38, 20);
    for (const y of [.35, h * .55, h - .25]) b.cyl(y > 1 && y < h - 1 ? YELLOW : SLATE, r + .06, r + .06, .45, x, y, z, 0, 20);
    b.beam(SLATE, .12, [x, h + r * .3, z], [x, h + r * .38 + 1, z], .03, 6); b.ball(SLIME, .25, x, h + r * .38 + 1.1, z, .02, 1, 8);
    post(x, z, r, h);
  }
  // and drums of what was scooped up stop the gap between the towers
  for (const [u, v, y] of [[-.55, -.4, .65], [.55, -.4, .65], [0, .55, .65], [0, -.1, 1.9]]) {
    b.cyl(SLIME, .55, .55, 1.2, 74.4 + u, y, -82.8 + v, .06, 12);
    for (const q of [-.28, .28]) b.cyl(INK, .58, .58, .1, 74.4 + u, y + q, -82.8 + v, 0, 12);
  }
  post(74.4, -82.8, 1.2, 2.5);
}

// ---------- the leak. It stays in its basin
function leak(root, b, lights, g, glow, post) {
  const [x, z] = TORN, R = 2.7;
  b.add(new TorusGeometry(R, .34, 8, 30).rotateX(Math.PI / 2), SLATE, b.at(x, .34, z), .06);
  for (let i = 0; i < 10; i++) b.box(i % 2 ? YELLOW : INK, .8, .12, .72, x + Math.cos(i * .628) * R, .72, z + Math.sin(i * .628) * R, 0, -i * .628 + Math.PI / 2);
  disc(lights, SLIME, R - .1, x, z, .45, 28); disc(lights, '#b6ff4a', 1.5, x - .4, z + .3, .458, 16); disc(lights, '#e2ff8a', .5, x - .9, z + .8, .466, 12);
  post(x, z, R + .25, 1);
  // what is left of the man who leaned over: his hat, a boot, a three eyed fish
  b.ball(YELLOW, .42, x + 1.2, .5, z + .7, .045, .65, 12); b.cyl(YELLOW, .54, .54, .08, x + 1.2, .48, z + .7, .03, 14);
  b.box(INK, .3, .6, .34, x - 1.4, .7, z - .6, .03, [0, .5, .35]); b.box(INK, .3, .22, .6, x - 1.5, .5, z - .42, .03, [0, .5, 0]);
  b.ball('#ff9a3c', .4, x + .1, .52, z - 1.4, .04, .55, 12); b.box('#ff9a3c', .08, .4, .36, x - .36, .66, z - 1.4, .03, [0, 0, .5]);
  for (const [u, w] of [[.18, -.16], [.42, .02], [.2, .18]]) { b.ball(CREAM, .11, x + .1 + u, .68, z - 1.4 + w, .015, 1, 8); b.ball(INK, .05, x + .13 + u, .74, z - 1.38 + w, 0, 1, 6); }
  // the pipe that did it, high on the back wall
  b.beam(YELLOW, .42, [x, 5.6, z - 5.6], [x, 5.6, z - 1.8], .06, 10); b.cyl(SLATE, .56, .56, .3, x, 5.6, z - 1.8, .05, 10, [Math.PI / 2, 0, 0]); b.cyl(SLATE, .56, .56, .3, x, 5.6, z - 5.4, .05, 10, [Math.PI / 2, 0, 0]);
  const drops = new Batch().ball(SLIME, .22, 0, 0, 0, 0, 1.5, 8).mesh(glow).geometry, fall = [0, 1, 2].map(() => new Mesh(drops, glow));
  const bubble = new Batch().ball('#caff6a', .3, 0, 0, 0, 0, 1, 10).mesh(glow).geometry, boil = [[.6, .9], [-1.1, .5], [1.5, -.9], [-.5, -.4], [.2, 1.8], [-1.7, -1]].map(([u, w]) => { const o = new Mesh(bubble, glow); o.position.set(x + u, .45, z + w); return o; });
  root.add(...fall, ...boil);
  return t => {
    fall.forEach((o, i) => { const u = (t * .7 + i / 3) % 1; o.position.set(x, 5.3 - u * u * 4.8, z - 1.6); o.scale.setScalar(.5 + u * .5); });
    boil.forEach((o, i) => { const u = (t * (.35 + i * .06) + i * .37) % 1; o.scale.setScalar(u < .85 ? .2 + u : .01); });
  };
}

// ---------- the hall: the turbine, trusses of a roof that is gone, and the crane
function turbine(b, lights, post) {
  const z = -60, y = 1.75, lie = [0, 0, Math.PI / 2];
  b.box(SLATE, 10.4, .5, 3, 76, .25, z, .06);
  for (const [x, r, w, c] of [[72.6, 1.15, 2.6, CONC], [75, 1.55, 2.2, CONC2], [77.4, 1.2, 2.2, CONC]]) b.cyl(c, r, r, w, x, y, z, .08, 18, lie);
  for (const x of [71.2, 73.9, 76.1, 78.5]) b.cyl(YELLOW, 1.68, 1.68, .34, x, y, z, .05, 18, lie);
  b.box(SLATE2, 2.2, 2.3, 2.3, 79.9, 1.4, z, .09); b.cyl(INK, .7, .7, .2, 81, 1.6, z, 0, 14, lie); b.cyl(YELLOW, .2, .2, .3, 81.05, 1.6, z, 0, 8, lie);
  b.beam(YELLOW, .36, [75, 2.8, z], [75, 3.5, z], .05, 10); b.beam(YELLOW, .36, [75, 3.5, z], [75, 3.5, HZ + 1], .05, 10); b.ball(YELLOW, .42, 75, 3.5, z, .05, 1, 10);
  for (let i = 0; i < 3; i++) lights.ball(i == 1 ? '#ff5a4a' : LIME, .14, 79.3 + i * .55, 2.72, z + .6, 0, 1, 7);
  for (let x = 71.6; x < 81; x += 1.5) post(x, z, 1.5, 3);
}
function crane(m, root, hang) {
  // rails on the long walls
  for (const z of [HZ + .5, HZ + HD - .5]) {
    const rail = new Batch().box(SLATE, HW, .36, .5, HX + HW / 2, HH + .2, z, .05);
    hang(rail.mesh(mats.decor, true), [[66, 8, Math.floor(z)], [75, 8, Math.floor(z)], [85, 8, Math.floor(z)]]);
  }
  const span = HD - 1, mid = HZ + HD / 2, move = (o, ...at) => { o.position.set(...at); return o; };
  const bridge = new Batch(), car = new Batch(), hook = new Batch();
  for (const x of [-.55, .55]) bridge.box(YELLOW, .42, .7, span + .6, x, 0, 0, .06);
  for (const z of [-span / 2, span / 2]) bridge.box(SLATE, 2.2, .6, .8, 0, -.3, z, .06);
  for (let z = -span / 2 + 1.5; z < span / 2 - 1; z += 2) bridge.box(INK, .45, .72, .5, .56, 0, z, 0);
  car.box(SLATE2, 1.7, .6, 1.3, 0, .55, 0, .06); car.cyl(YELLOW, .36, .36, 1.5, 0, 1, 0, .04, 10, [0, 0, Math.PI / 2]);
  // the hook took a generator part up and nobody came back for it
  hook.beam(INK, .05, [0, 0, 0], [0, -1.3, 0], 0, 5); hook.box(YELLOW, .8, .6, .4, 0, -1.5, 0, .05); hook.add(new TorusGeometry(.34, .1, 6, 14, 4.4), SLATE, hook.at(0, -2.08, 0, 0, 0, 2.5), .03);
  for (const x of [-.8, .8]) hook.beam(INK, .03, [0, -2.4, 0], [x, -3, 0], 0, 4);
  hook.cyl(CONC2, .8, .8, 1.9, 0, -3.5, 0, .07, 14, [0, 0, Math.PI / 2]); hook.cyl(YELLOW, .9, .9, .25, 0, -3.5, 0, .04, 14, [0, 0, Math.PI / 2]);
  const all = move(new Group(), 72, HH + .8, mid), trolley = move(new Group(), 0, 0, 0), chain = hook.mesh(mats.decor, true);
  trolley.add(car.mesh(mats.decor, true), chain); all.add(bridge.mesh(mats.decor, true), trolley); root.add(all);
  return t => {
    all.position.x = 75.5 + Math.sin(t * .13) * 7;
    trolley.position.z = 3 + Math.sin(t * .21) * 2;
    chain.rotation.x = Math.sin(t * 1.3) * .03;
  };
}
function trusses(b, hang) {
  for (const x of [70.5, 75.5, 80.5]) {
    // what is left of it reaches out from the north wall and stops short of the crane
    const t = new Batch(), y = HH - .3, end = HZ + 6.2;
    for (const h of [y, y - .8]) t.beam(SLATE, .1, [x, h, HZ + 1], [x, h, end - (h == y ? 0 : 1.2)], .03, 5);
    for (let z = HZ + 1, i = 0; z < end - 2; z += 1.6, i++) t.beam(SLATE, .06, [x, y - (i % 2 ? 0 : .8), z], [x, y - (i % 2 ? .8 : 0), z + 1.6], 0, 4);
    t.beam(INK, .04, [x, y, end], [x + .3, y - 1.1, end + .2], 0, 4);
    hang(t.mesh(mats.decor, true), [[Math.floor(x), 8, HZ]]);
  }
  const rail = new Batch();
  for (let x = HX + 1; x < 82; x += 2.5) rail.beam(YELLOW, .06, [x, 5, -64.15], [x, 6.1, -64.15], .02, 5);
  rail.beam(YELLOW, .07, [HX + 1, 6.1, -64.15], [81, 6.1, -64.15], .02, 5);
  hang(rail.mesh(mats.decor), [[68, 4, -65], [74, 4, -65], [80, 4, -65]]);
}

// ---------- the control room: a wall of screens, a desk, a coffee that went cold
function controls(b, glow, hang, post) {
  const s = new Batch(), on = new Batch();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const z = -72 + i * 2.1, y = 1.55 + j * 1.25, bad = i == 1 && j == 1;
    s.box(INK, .16, 1.1, 1.85, 46.09, y, z, .04);
    on.box(bad ? '#ff4d4d' : (i + j) % 2 ? '#1f6f4a' : '#215b80', .04, .9, 1.65, 46.2, y, z, 0);
    const line = bad ? CREAM : (i + j) % 2 ? LIME : '#6fe8ff', pts = [[-.65, -.15], [-.3, .15], [-.05, -.1], [.25, .25], [.65, (i * 2 + j) % 3 * .15 - .15]];
    if (!bad) for (let k = 1; k < pts.length; k++) on.beam(line, .035, [46.25, y + pts[k - 1][1], z + pts[k - 1][0]], [46.25, y + pts[k][1], z + pts[k][0]], 0, 4);
    else { on.box(line, .03, .42, .16, 46.25, y + .12, z, 0); on.box(line, .03, .14, .16, 46.25, y - .27, z, 0); }
  }
  hang(s.mesh(mats.decor, true), [[45, 2, -72], [45, 2, -70], [45, 2, -68]]);
  hang(on.mesh(glow), [[45, 2, -72], [45, 2, -70], [45, 2, -68]]);
  b.box(SLATE2, 1.2, 1, 4.6, 47.5, .5, -69.9, .06); b.box(CONC, 1.35, .14, 4.75, 47.5, 1.07, -69.9, .04);
  for (let i = 0; i < 9; i++) b.cyl(['#ff4d4d', YELLOW, SLIME][i % 3], .11, .13, .14, 47.2 + (i % 2) * .34, 1.2, -71.8 + i * .34, .02, 8);
  b.cyl(CREAM, .15, .13, .32, 47.7, 1.3, -68.2, .025, 10); b.box('#ff8fb8', .7, .16, .7, 47.6, 1.22, -68.9, .025, .3);
  for (const [x, z] of [[47.25, -69.05], [47.7, -68.75]]) b.add(new TorusGeometry(.13, .07, 6, 10).rotateX(Math.PI / 2), '#c98a4a', b.at(x, 1.35, z));
  // the chair, pushed over in a hurry
  b.box(INK, .8, .16, .8, 49.6, .35, -68.6, .03, [0, .6, 1.4]); b.box(INK, .16, .9, .7, 50.1, .16, -68.4, .03, [0, .6, 1.4]);
  for (const z of [-71.4, -69.9, -68.4]) post(47.5, z, .75, 1.1);
}

// ---------- transformers that spit, and the pylons that take it away
function transformers(b, lights, root, glow, post) {
  const sparks = [];
  for (const [x, z] of [[47.6, -51.6], [51.6, -48.4]]) {
    b.box(INK, 3.2, .3, 2.6, x, .15, z, .03);
    b.box(SLATE2, 2.4, 1.9, 1.8, x, 1.25, z, .09); b.box(CONC2, 2.6, .24, 2, x, 2.32, z, .05);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(SLATE, .16, 1.5, .34, x - 1 + i * .4, 1.2, z + s * 1.06, .03);
    for (const u of [-.7, 0, .7]) {
      b.cyl(SLATE, .09, .09, .9, x + u, 2.9, z, .02, 6);
      for (let i = 0; i < 3; i++) b.cyl('#7fd9cb', .24 - i * .03, .28 - i * .03, .14, x + u, 2.7 + i * .24, z, .02, 10);
      b.ball(YELLOW, .15, x + u, 3.42, z, .02, 1, 8);
    }
    b.box(YELLOW, .06, .8, .8, x + 1.23, 1.35, z, .02, [Math.PI / 4, 0, 0]);
    lights.box(INK, .03, .34, .1, x + 1.28, 1.45, z, 0); lights.box(INK, .03, .1, .1, x + 1.28, 1.1, z, 0);
    post(x, z, 1.45, 2.4);
    for (let k = 0; k < 2; k++) {
      const s = new Batch(), a = [x - .7 + k * .7, 3.45, z], c = [x + k * .7, 3.45, z], P = [a];
      for (let i = 1; i < 5; i++) P.push([a[0] + (c[0] - a[0]) * i / 5, 3.5 + (i % 2 ? .55 : .15), z + (i % 2 ? .25 : -.2)]);
      P.push(c);
      for (let i = 1; i < P.length; i++) s.beam('#d6f8ff', .05, P[i - 1], P[i], 0, 4);
      const o = s.mesh(glow); sparks.push(o); root.add(o);
    }
  }
  return t => sparks.forEach((o, i) => { o.visible = Math.sin(t * 2.3 + i * 2.1) > .6 && Math.sin(t * 31 + i * 5) > -.2; });
}
function pylons(b, post) {
  const H = 15, at = [[55, -47.4], [88.6, -65.5]];
  for (const [x, z] of at) {
    for (const u of [-1, 1]) for (const v of [-1, 1]) b.beam(SLATE, .13, [x + u * 1.1, 0, z + v * 1.1], [x + u * .3, H, z + v * .3], .04, 5);
    for (let i = 0; i < 4; i++) {
      const y = i * 3.4 + .4, w = 1.1 - .8 * y / H, w2 = 1.1 - .8 * (y + 3.4) / H;
      for (const s of [-1, 1]) { b.beam(SLATE2, .06, [x - w, y, z + s * w], [x + w2, y + 3.4, z + s * w2], 0, 4); b.beam(SLATE2, .06, [x + s * w, y, z + w], [x + s * w2, y + 3.4, z - w2], 0, 4); }
    }
    for (const y of [H - 2.4, H]) { b.box(SLATE, .24, .2, 3.6, x, y, z, .04); for (const s of [-1.6, 1.6]) b.cyl('#7fd9cb', .12, .2, .4, x, y - .3, z + s, .02, 8); }
    for (const u of [-1, 1]) for (const v of [-1, 1]) post(x + u, z + v, .22, 4);
  }
  for (const s of [-1.6, 1.6]) {
    b.rope(INK, .04, [at[0][0], H - .5, at[0][1] + s], [at[1][0], H - .5, at[1][1] + s], 1.4, 10);
    b.rope(INK, .04, [at[1][0], H - .5, at[1][1] + s], [FULL[0] + s, H - 2, FULL[1] + 6.2], .8, 5);
  }
}
// pipes from the towers into the hall, high over the way between them
function pipes(b, hang, post) {
  for (const [x, z0, c] of [[68.5, -75.7, YELLOW], [71, -76.6, SLIME], [80.6, -76, CONC]]) {
    const p = new Batch();
    p.beam(c, .42, [x, 6.5, z0], [x, 6.5, HZ], .06, 10);
    for (const z of [z0 + .5, -72.5, HZ - .18]) p.cyl(SLATE, .56, .56, .32, x, 6.5, z, .04, 10, [Math.PI / 2, 0, 0]);
    hang(p.mesh(mats.decor, true), [[Math.floor(x), 6, HZ]]);
  }
  // and the two thick ones along the pipe run
  const run = new Batch();
  for (const [z, c] of [[-68.35, YELLOW], [-64.65, SLIME]]) {
    run.beam(c, .34, [54, 4.45, z], [66, 4.45, z], .05, 10);
    for (const x of [55.5, 59.5, 63.5]) run.cyl(SLATE, .45, .45, .3, x, 4.45, z, .03, 10, [0, 0, Math.PI / 2]);
  }
  hang(run.mesh(mats.decor, true), [[56, 4, -68], [62, 4, -66], [65, 4, -67]]);
}
// lamps that turn: a red dome and two blades of light
function beacons(m, root, glow, hang, b, post) {
  const veil = new MeshBasicMaterial({ color: '#ffb31a', transparent: true, opacity: .2, depthWrite: false, side: 2 });
  m.own.push(veil);
  const blade = new BufferGeometry().setFromPoints([[.2, 0, 0], [3, .35, -.6], [3, .35, .6], [-.2, 0, 0], [-3, .35, .6], [-3, .35, -.6]].map(p => new Vector3(...p)));
  const dome = new Batch().ball('#ff9a1f', .36, 0, 0, 0, 0, 1.1, 10).box(CREAM, .3, .24, .08, .26, 0, 0, 0).mesh(glow).geometry;
  const list = [[66.5, 9.75, -68.5, [66, 8, -69]], [85.5, 9.75, -53.5, [85, 8, -54]], [45.5, 6.4, -73.5, [45, 4, -74]], [57.4, 4.2, -76.4], [FULL[0], TALL_T + .9, FULL[1] + waist(TALL_T) - .25]].map(([x, y, z, on]) => {
    const o = new Group(), foot = new Batch().cyl(SLATE, .42, .48, .4, x, y - .42, z, .04, 10);
    if (y < 7) foot.beam(SLATE, .1, [x, on ? y - 1.4 : 0, z], [x, y - .5, z], .03, 6);
    if (!on && y < 7) post(x, z, .2, y);
    o.position.set(x, y, z); o.add(new Mesh(dome, glow), new Mesh(blade, veil));
    if (on) { hang(foot.mesh(mats.decor), [on]); hang(o, [on]); } else { root.add(foot.mesh(mats.decor), o); }
    return o;
  });
  return t => list.forEach((o, i) => { o.rotation.y = t * 3 + i * 1.7; });
}
function steam(m, root) {
  const air = new MeshBasicMaterial({ color: '#fbe9d6', transparent: true, opacity: .42, depthWrite: false });
  m.own.push(air);
  const puff = new Batch().ball('#fff', 1, 0, 0, 0, 0, .8, 10).mesh(air).geometry;
  const list = Array.from({ length: 12 }, () => new Mesh(puff, air));
  root.add(...list);
  return t => list.forEach((o, i) => {
    const u = (t * .07 + i / list.length) % 1;
    o.position.set(FULL[0] + Math.sin(i * 2.4) * 2 + u * u * 5, TALL_T + u * 11, FULL[1] + Math.cos(i * 2.4) * 2);
    o.scale.setScalar(Math.sin(Math.PI * Math.min(1, u * 1.1 + .04)) * (1.4 + u * 1.9));
  });
}
// louvres and a bolt on the long blank sides
function fittings(glow, hang) {
  const vent = (x, z, turn, cells) => {
    const v = new Batch();
    v.box(SLATE, 2.2, 1.6, .16, 0, 0, 0, .05);
    for (let i = 0; i < 4; i++) v.box(CONC2, 1.9, .16, .2, 0, -.54 + i * .36, .05, .02, [.5, 0, 0]);
    const o = v.mesh(mats.decor, true); o.position.set(x, 2.2, z); o.rotation.y = turn;
    hang(o, cells);
  };
  vent(75.5, -52.9, 0, [[74, 2, -54], [76, 2, -54]]); vent(83.6, -52.9, 0, [[82, 2, -54], [84, 2, -54]]);
  vent(65.9, -55.4, -Math.PI / 2, [[66, 2, -56], [66, 2, -55]]);
  const bolt = new Batch(), P = [[.5, 2.1], [-.9, -.1], [-.05, -.1], [-.5, -2.1], [.9, .35], [.05, .35], [.5, 2.1]];
  for (let i = 1; i < P.length; i++) bolt.beam(BANANA, .11, [65.86, 6.5 + P[i - 1][1], -59 + P[i - 1][0]], [65.86, 6.5 + P[i][1], -59 + P[i][0]], 0, 6);
  hang(bolt.mesh(glow), [[66, 5, -59], [66, 8, -59]]);
}
// boards: the name over the front doors, a warning at the torn tower, and the score of the safety officer
const Y = ['04 12 24', '12 10'];
function signs(b, lights, glow, hang, odd, post) {
  const name = new Batch(), on = new Batch(), off = new Batch();
  name.box(INK, 8.4, 2, .3, 75.5, 6.2, -52.82, .08);
  word(on, off, 'POWER', 75.5, 6.2, .32, BANANA, 2);
  tube(on, LIME, [[71.6, 5.4], [79.4, 5.4], [79.4, 7], [71.6, 7], [71.6, 5.4]], .06, 0);
  for (const o of [on, off]) for (let i = 2; i < o.p.length; i += 3) o.p[i] += -52.75;
  for (const x of [71.8, 79.2]) name.box(SLATE, .2, .2, .4, x, 6.2, -53, 0);
  const cells = [[72, 5, -54], [75, 5, -54], [79, 5, -54]];
  hang(name.mesh(mats.decor, true), cells); hang(on.mesh(glow), cells); hang(odd(off.mesh(glow), 5), cells);

  // DANGER on two posts by the big hole
  b.box(INK, 4.3, 1.5, .2, 56.5, 2.5, -75.4, .06);
  for (const x of [54.8, 58.2]) { b.beam(SLATE, .1, [x, 0, -75.5], [x, 2, -75.5], .03, 6); post(x, -75.5, .2, 2.2); }
  // readable from both sides
  const d = new Batch(); word(d, d, 'DANGER', 0, 0, .21, YELLOW);
  const face = d.mesh(glow).geometry;
  lights.add(face.clone(), YELLOW, lights.at(56.5, 2.5, -75.44));
  lights.add(face, YELLOW, lights.at(56.5, 2.5, -75.36, 0, Math.PI));

  // 0 DAYS, on the south wall of the control room
  const s = new Batch(), n = new Batch(), u = .17;
  s.box(CREAM, 3.6, 1.5, .14, 47, 2.5, -64.92, .05);
  const write = (b, strokes, x, c) => { for (const q of strokes) tube(b, c, q.split(' ').map(p => [x + (+p[0] - 1) * u, 2.5 + (+p[1] - 2) * u]), .055, 0); };
  write(n, FONT[0], 45.8, '#ff4d4d');
  [FONT.D, FONT.A, Y, FONT.S].forEach((f, i) => write(s, f, 46.75 + i * .55, INK));
  for (const o of [s, n]) for (let i = 2; i < o.p.length; i += 3) if (Math.abs(o.p[i]) < 1) o.p[i] -= 64.82;
  // only while the wall stands
  const wall = [[45, 3, -66], [48, 3, -66]];
  hang(s.mesh(mats.decor), wall); hang(n.mesh(glow), wall);
}

function ground(g) {
  flat(g, '#858ca3', 46.6, 46.6, 68.4, -68.4, .024);
  flat(g, '#a4abbd', 19, 15, 76, -61.5, .032);          // the hall
  flat(g, '#6d7289', 10, 11, 50, -50.6, .03);           // gravel under the transformers
  flat(g, '#a4abbd', 8, 8, 49.5, -70, .034);            // the control room
  // yellow and black where one should not stand
  for (let x = 67.4; x < 85; x += 1.4) for (const z of [-62.4, -57.6]) if (x > 70 && x < 82) flat(g, YELLOW, .7, .3, x, z, .044);
  for (let i = 0; i < 12; i++) flat(g, i % 2 ? INK : YELLOW, .8, .45, 45.9 + i * .8, -55.9, .046);
  // lanes painted on the yard
  for (let z = -73; z < -48; z += 2.6) flat(g, YELLOW, .22, 1.5, 57.2, z, .048);
  for (let x = 59; x < 90; x += 2.6) flat(g, YELLOW, 1.5, .22, x, -72.4, .052);
  // what has dripped and what has been tracked about
  for (const [x, z, q] of [[70.6, -74.2, 1.2], [72, -73.4, .5], [62.4, -73.6, .7], [61.4, -72, .35], [63, -70.4, .25], [88.4, -55, .9], [57.6, -51, .6]]) {
    disc(g, '#4d8a2a', q * 1.12, x, z, .056 + q * .004, 12); disc(g, SLIME, q, x, z, .066 + q * .004, 12);
  }
}

export default {
  at: 'ne', name: 'Power plant', wave: 14, sign: BANANA, skin: [CONC, CONC2], kinds: ['sparky', 'glow', 'miner'],
  // a cable duct on porcelain along the top of the wall
  top(b, x, l, n) {
    b.box(SLATE, l, .18, .96, x, 3.06, 0, .03);
    for (const s of [-.3, .3]) { const u = x + s * l; b.cyl('#7fd9cb', .17, .23, .3, u, 3.28, 0, .025, 8); }
    b.beam(n % 3 ? YELLOW : SLIME, .2, [x - l / 2, 3.56, 0], [x + l / 2, 3.56, 0], .035, 8);
  },
  spawns: [[65.5, -87.6, 'hole'], [47.5, -88.5, 'gap'], [89.3, -71, 'gap'], [89, -48, 'grave'], [69, -48, 'hole'], [83, -66.5, 'hole']],
  crates: [[70.4, -82.5], [69, -56], [47, -72, 5], [70, -67, 5], [89, -60], [56, -72]],
  power: [[60.5, -67, 5], [79, -66.5, 5], [50, -71.5], [60, -84], [48.8, -46.6], [64, -52], [88.5, -76], [51, -80]],
  players: [[62, -60], [63, -52], [72, -50], [54, -78]],
  props: [
    { k: 'barrel', x: 59.4, z: -88, c: '#6fbf2a' }, { k: 'barrel', x: 73, z: -72.2, c: '#6fbf2a' }, { k: 'barrel', x: 88.6, z: -57, c: '#6fbf2a' }, { k: 'barrel', x: 83, z: -55.8, c: '#6fbf2a' },
    { k: 'gas', x: 56, z: -52.6, c: '#e8a51a' }, { k: 'gas', x: 47, z: -84, c: '#e8a51a' },
    { k: 'vend', x: 52, z: -73 }, { k: 'hydrant', x: 64, z: -47 }, { k: 'trash', x: 74.5, z: -52.4 },
    { k: 'tire', x: 87, z: -73.5 }, { k: 'cone', x: 60.4, z: -74.6 }, { k: 'cone', x: 63, z: -74.4 }, { k: 'cone', x: 74, z: -75 },
  ],
  plans() { return [hall(), control()]; },
  dress({ b, g, lights, glow, root, m, post, hang, odd, lamp }) {
    ground(g);
    towers(b, lights, g, post);
    tanks(b, post);
    turbine(b, lights, post);
    trusses(b, hang);
    controls(b, glow, hang, post);
    pylons(b, post);
    pipes(b, hang, post);
    signs(b, lights, glow, hang, odd, post);
    fittings(glow, hang);
    // lamps over the transformers, by the hall and at the back of the yard
    lamp(46.6, -84, .5, 0, b); lamp(89.8, -50.5, 2.6, 1, b); lamp(74.5, -72.8, Math.PI / 2, 0, b);
    // a bulb over every door, each with the block it hangs on
    for (const [x, y, z, on] of [[71, 4.35, -52.9, [71, 4, -54]], [80, 4.35, -52.9, [80, 4, -54]], [65.9, 4.35, -59, [66, 4, -59]], [86.1, 4.35, -57, [85, 4, -57]], [54.15, 4.4, -70, [53, 4, -70]]])
      hang(new Batch().ball(BANANA, .2, x, y, z, 0, 1, 8).mesh(glow), [on]);
    // a string of them from the hall to the pylon
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, x = 66 - 11 * u, z = -54 + 6.6 * u, y = 7 - Math.sin(u * Math.PI) * 1.2;
      lights.ball([BANANA, LIME, '#6fe8ff'][i % 3], .15, x, y - .18, z, 0, 1.2, 6);
    }
    b.rope(INK, .025, [66, 7, -54], [55, 7, -47.4], 1.2, 12);
    const moves = [leak(root, b, lights, g, glow, post), crane(m, root, hang), transformers(b, lights, root, glow, post), beacons(m, root, glow, hang, b, post), steam(m, root)];
    return t => { for (const f of moves) f(t); };
  },
};
