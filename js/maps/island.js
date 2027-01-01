// The lair: a volcano with a hall inside, a rocket in its silo, a laser that turns on the roof, jungle and lava all round.
import { MeshBasicMaterial } from 'three';
import { G, V, rng } from '../core.js';
import { Plan, Batch, building, crateStack, rise, can, palm, pad, land, tidy, stripe, newMap, fix, spot, hash, mats, INK, YEL, CREAM, PINK, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

const SKY = ['#3b2f8f', '#ff9d6e', '#ffd9a0', 2.9], HEMI = ['#ffe0d0', '#8a5a7a', 1.35];
const ROCK = ['#5b4a7a', '#67558a', '#524270'], rock = (x, y, z) => ROCK[(x * 7 + y * 3 + z * 5 + 999) % 3];
const LEAF = ['#2f9e57', '#3bb567', '#268a4b'], STEEL = ['#8d93b8', '#9ba1c6'], steel = (i, j, k) => STEEL[(i + k) & 1];
const WOOD = (i, j, k) => (i + k) % 2 ? '#b9713f' : '#a8623a';
// the lava river: from the mouth of the volcano to the south beach, as [z, x in the middle, half its width]
const river = z => z < 4 || z > 44 ? null : [Math.sin(Math.max(0, z - 13) * .19) * 5, 2.1 + (z > 34 ? (z - 34) * .16 : 0)];
const inRiver = (x, z) => { const r = river(z); return r && Math.abs(x - r[0]) < r[1]; };

function volcano(P, m, b) {
  const s = new Plan('volcano'), H = 21, r0 = y => 15.5 - y * .52;
  for (let y = 0; y <= H; y++) for (let x = -17; x <= 17; x++) for (let z = -17; z <= 17; z++) {
    const a = Math.atan2(z, x), d = Math.hypot(x, z), out = r0(y) + Math.sin(a * 5 + y * .35) * .7 + Math.sin(a * 11) * .35, inn = y < 12 ? Math.max(out - 2.3, 0) : y == 12 ? 0 : 2.9;
    if (d > out || d < inn) continue;
    // a shell as far down as the hall, rings of glowing cracks further up
    const edge = d > out - 1.25;
    if (y > 13 && !edge && d > 4.1) continue;
    s.set(x, y, z, y > H - 2 ? '#ff7a2f' : y == H - 2 ? '#c8402f' : hash(5, Math.round(a * 9) * 31 + (y >> 1)) < .07 && edge ? '#ff8a3c' : rock(x, y, z));
  }
  // ways in: south over the river, west, east, and one high up in the north
  const gate = (x, y, z, w, h, d) => { for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) s.del(x + i, y + j, z + k); };
  gate(-4, 0, 9, 9, 6, 8); gate(-17, 0, -3, 8, 5, 6); gate(9, 0, -3, 8, 5, 6); gate(-2, 7, -17, 5, 4, 8);
  // stone teeth over the big gate
  for (const x of [-4, -2, 0, 2, 4]) { s.set(x, 5, 12, CREAM); if (x % 4 == 0) s.set(x, 4, 12, CREAM); }
  // the control floor inside, a ring around the lava in the middle
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const d = Math.hypot(x, z); if (d < 9.6 && d > 5.4 && !(z > 4 && Math.abs(x) < 4)) s.set(x, 6, z, steel(x, 0, z)); }
  rise(s, -11, 0, 4, 6, 2, 'e', 1, () => '#ff8a1e'); gate(-8, 6, 4, 3, 1, 2); rise(s, 6, 0, -6, 6, 2, 'w', 1, () => '#ff8a1e'); gate(6, 6, -6, 3, 1, 2);
  s.fill(-8, 7, -2, 1, 2, 4, (i, j) => j ? '#4be1ff' : '#3a2a55'); s.fill(8, 7, -1, 1, 2, 4, (i, j) => j ? '#ff5a8c' : '#3a2a55');
  // a path around the outside up to the crater
  for (let i = 0; i < 74; i++) {
    const a = 2.3 + i * .105, y = Math.min(20, 2 + Math.floor(i * .25)), r = r0(y) + 1.2;
    for (let q = -2.4; q < 2.6; q += .6) { const x = Math.round(Math.cos(a) * (r + q)), z = Math.round(Math.sin(a) * (r + q)); if (!s.cells.has(x + ',' + y + ',' + z) && !(y < 7 && z > 6 && Math.abs(x) < 6)) s.set(x, y, z, i % 9 < 2 ? '#8b7bb0' : '#75659c'); }
  }
  tidy(s); P.push(s);
  // the smoke
  m.smoke = [];
  for (let i = 0; i < 5; i++) { const c = new Batch(); c.ball(i % 2 ? '#fff6e6' : '#e8d8ea', 1.5 + i * .35, 0, 0, 0, .09, .85); const o = c.mesh(mats.decor); m.root.add(o); m.smoke.push(o); }
}

// the big one. The gantry and the silo break, the rocket stands on a pad that does not
function silo(P, m, b) {
  const s = new Plan('silo'), X = 30, Z = -28;
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) {
    const d = Math.hypot(x, z);
    if (d < 8.6) for (let y = 0; y < (d > 7.5 ? 6 : d > 3.6 ? 1 : 0); y++) s.set(X + x, y, Z + z, y == 5 ? stripe(Math.round(Math.atan2(z, x) * 4) + 20) : y == 2 ? '#ff5a8c' : steel(x, y, z));
  }
  for (const [x, z, w, d] of [[-9, -2, 4, 4], [-2, 6, 4, 4]]) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let y = 1; y < 5; y++) s.del(X + x + i, y, Z + z + k);
  // three floors of scaffolding next to it, with arms to the rocket
  for (const [x, z] of [[5, -6], [5, -2], [9, -6], [9, -2]]) s.fill(X + x - 1, 1, Z + z, 1, 20, 1, (i, j) => j % 5 == 4 ? YEL : '#d9304f');
  for (const y of [6, 11, 16, 21]) { s.fill(X + 4, y, Z - 6, 5, 1, 5, (i, j, k) => y < 21 && i > 2 && k < 2 ? null : steel(i, j, k)); if (y > 6) s.fill(X + 2, y, Z - 1 - (y > 11 ? 0 : 1), 3, 1, 1, YEL); }
  P.push(s);
  fix(m, X - 2, 0, Z - 2, 5, 1, 5); fix(m, X - 1, 1, Z - 1, 3, 20, 3);
  b.cyl('#3a2a55', 3.4, 3.7, 1, X + .5, .5, Z + .5, .06, 20);
  for (const [y, h, r, q, c] of [[2, 2, 1.5, 1.9, '#8d93b8'], [8, 10, 1.9, 1.5, '#fff6e6'], [14, 2, 1.95, 1.9, PINK], [17, 4, 1.5, 1.95, '#fff6e6'], [20.6, 3.2, .15, 1.5, PINK]]) b.cyl(c, r, q, h, X + .5, y, Z + .5, .07, 18);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785, c = Math.cos(a), t = Math.sin(a); b.box(PINK, .3, 4.6, 2.2, X + .5 + c * 2.3, 3.8, Z + .5 + t * 2.3, .06, Math.PI / 2 - a); }
  // a round window with a worried banana in it
  b.cyl(INK, .95, .95, .3, X + .5, 15, Z + 2.5, 0, 18, [Math.PI / 2, 0, 0]); b.cyl('#8ff0ff', .75, .75, .34, X + .5, 15, Z + 2.52, 0, 18, [Math.PI / 2, 0, 0]); b.ball(YEL, .36, X + .5, 15, Z + 2.66, .03, 1.5);
}

export function match() {
  const m = newMap('island', 44, 44, WAIT), P = [], b = new Batch(), g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [47, 47] });
  m.hazard = (x, y, z) => y < .6 && (inRiver(x, z) || Math.hypot(x, z) < 4.6) ? 'magma' : '';
  volcano(P, m, b);
  silo(P, m, b);

  // ---------- the base: a bunker with the laser on top, north west
  const base = building('base', -38, -38, 13, 12, 10, '#6a5acb', '#ffb02e', { floor: '#8d93b8', band: '#3a2a55', open: [['s', 4, 4], ['e', 4, 4], ['e', 4, 3, 1], ['s', 2, 2, 1], ['s', 9, 2, 1]] });
  base.fill(-36, 0, -33, 1, 3, 4, (i, j) => j == 1 ? '#4be1ff' : '#3a2a55'); base.fill(-31, 0, -35, 3, 2, 1, (i, j) => j ? '#ff5a8c' : '#3a2a55');
  P.push(base);
  fix(m, -33, 10, -33, 3, 3, 3); b.cyl('#3a2a55', 1.9, 2.3, 3, -31.5, 11.5, -31.5, .08, 14); b.cyl(YEL, 2.1, 2.1, .4, -31.5, 12.7, -31.5, .04, 14);
  const gun = new Batch();
  gun.ball('#8d93b8', 1.9, 0, 0, 0, .08); gun.cyl('#8d93b8', .9, 1.3, 5, 0, .4, 3, .07, 14, [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) gun.cyl(i % 2 ? '#3a2a55' : PINK, 1.45 - i * .12, 1.45 - i * .12, .35, 0, .4, 1.9 + i * 1.05, .05, 14, [Math.PI / 2, 0, 0]);
  gun.cyl('#ff5a8c', .55, .55, .4, 0, .4, 5.7, .03, 12, [Math.PI / 2, 0, 0]); gun.box('#3a2a55', .7, 1.6, 2, 0, 1.9, -.6, .06); gun.box(YEL, 3.4, .5, .9, 0, 0, -1.6, .05);
  const laser = gun.mesh(mats.decor, false); laser.position.set(-31.5, 14.6, -31.5); m.root.add(laser);
  const fire = new MeshBasicMaterial({ vertexColors: true }); m.own = [fire];
  const ray = new Batch(); ray.cyl('#ff5a8c', .22, .22, 70, 0, 0, 35, 0, 8, [Math.PI / 2, 0, 0]); ray.cyl('#ffffff', .09, .09, 70.2, 0, 0, 35, 0, 6, [Math.PI / 2, 0, 0]);
  const beam = ray.mesh(fire); beam.position.set(0, .4, 6); laser.add(beam);

  // ---------- the village on poles, south west, bridges from tree to tree
  const tree = new Plan('huts'), TR = [[-31, 9, 8], [-19, 20, 10], [-33, 29, 7], [-17, 35, 6]];
  for (const [x, z, h] of TR) {
    fix(m, x, 0, z, 2, h + 9, 2);
    b.cyl('#7a4a30', .95, 1.5, h + 9, x + 1, (h + 9) / 2, z + 1, .08, 10); m.posts.push({ x: x + 1, z: z + 1, r: 1.25, h: 3 });
    for (let i = 0; i < 5; i++) { const a = i * 1.256 + x, q = i ? 2.3 : 0; b.ball(LEAF[i % 3], i ? 2.5 : 3.1, x + 1 + Math.cos(a) * q, h + 9 + (i ? 0 : 1.2), z + 1 + Math.sin(a) * q, .09, .75, 10); }
    tree.fill(x - 3, h, z - 3, 8, 1, 8, (i, j, k) => (i == 3 || i == 4) && (k == 3 || k == 4) ? null : WOOD(i, j, k));
    for (let i = 0; i < 8; i++) for (const k of [0, 7]) if (i < 2 || i > 5) { tree.set(x - 3 + i, h + 1, z - 3 + k, '#ffd968'); tree.set(x - 3 + k, h + 1, z - 3 + i, '#ffd968'); }
    for (const [i, k] of [[0, 0], [7, 0], [0, 7], [7, 7]]) tree.fill(x - 3 + i, h + 2, z - 3 + k, 1, 2, 1, '#8d5a3a');
    tree.fill(x - 4, h + 4, z - 4, 10, 1, 10, (i, j, k) => (i > 3 && i < 6 && k > 3 && k < 6) ? null : Math.max(Math.abs(i - 4.5), Math.abs(k - 4.5)) % 2 > 1 ? '#e0b45a' : '#cf9f45');
  }
  // steps up around the thick trunks
  for (const [x, z, h] of TR) for (let i = 1; i < h; i += 2) { const a = i * .8 + x; tree.fill(Math.round(x + .5 + Math.cos(a) * 2.2), i, Math.round(z + .5 + Math.sin(a) * 2.2), 2, 1, 2, '#c98a52'); fix(m, x, i, z, 2, 1, 2); }
  // and a beam from every step to the trunk
  for (const [x, z, h] of TR) for (let i = 1; i < h; i += 2) {
    const a = i * .8 + x, X = Math.round(x + .5 + Math.cos(a) * 2.2), Z = Math.round(z + .5 + Math.sin(a) * 2.2);
    for (let u = X; u != x; u += Math.sign(x - u)) tree.set(u, i, Z, '#c98a52');
    for (let v = Z; v != z; v += Math.sign(z - v)) tree.set(x, i, v, '#c98a52');
  }
  P.push(tree);
  const rope = new Plan('bridges');
  const span = (x0, y0, z0, x1, y1, z1, wide = 2) => {
    let was = null;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = Math.round(x0 + (x1 - x0) * t), z = Math.round(z0 + (z1 - z0) * t), y = Math.round(y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * Math.min(1.4, n * .07));
      const row = (x, y, z) => { for (let q = 0; q < wide; q++) rope.set(x + (ax ? 0 : q), y, z + (ax ? q : 0), i % 2 ? '#d9a866' : '#b9713f'); };
      // one plank more wherever it turns or climbs, so that it hangs together
      if (was && was[0] != y) row(x, was[0], z);
      if (was && was[1] != (ax ? z : x)) ax ? row(x, y, was[1]) : row(was[1], y, z);
      row(x, y, z); was = [y, ax ? z : x];
    }
    for (const q of [0, wide]) { const o = ax ? [0, q] : [q, 0]; b.rope('#ffd968', .07, [x0 + o[0], y0 + 2.2, z0 + o[1]], [x1 + o[0], y1 + 2.2, z1 + o[1]], Math.min(1.4, n * .07)); }
  };
  span(-26, 8, 13, -22, 10, 18); span(-28, 7, 28, -21, 10, 23); span(-28, 7, 31, -21, 6, 36); span(-14, 10, 21, -3, 9, 21); span(-12, 6, 36, 6, 6, 34);
  for (const [x, z, h] of [[-3, 20, 9], [6, 33, 6]]) { rope.fill(x, h, z, 4, 1, 4, WOOD); for (const [i, k] of [[0, 0], [3, 0], [0, 3], [3, 3]]) rope.fill(x + i, 0, z + k, 1, h, 1, '#8d5a3a'); }
  span(1, 9, 21, 16, 8, 24);
  // from the laser roof to the volcano, and on to the rocket
  span(-25, 10, -32, -11, 9, -16, 3); span(-1, 6, -16, -1, 7, -24, 3); span(2, 7, -25, 22, 6, -30, 2);
  rope.fill(-4, 7, -28, 6, 1, 5, steel); for (const [i, k] of [[0, 0], [5, 0], [0, 4], [5, 4]]) rope.fill(-4 + i, 0, -28 + k, 1, 7, 1, '#d9304f');
  P.push(rope);

  // ---------- the temple of bad ideas: the boss's pool house, south east, with a shark tank
  const villa = building('villa', 20, 20, 12, 11, 10, '#f4efe2', '#ffb02e', { floor: '#d6c8ea', band: PINK, open: [['w', 4, 3], ['n', 4, 4], ['s', 4, 4], ['w', 4, 3, 1], ['e', 4, 3, 1], ['n', 2, 2, 1]] });
  villa.fill(23, 10, 24, 6, 1, 5, (i, j, k) => i % 5 && k % 4 ? '#37d3f5' : CREAM);
  villa.fill(15, 8, 22, 5, 1, 5, steel); for (const [x, z] of [[15, 22], [15, 26]]) villa.fill(x, 0, z, 1, 8, 1, PINK);
  P.push(villa);
  const dock = new Plan('dock');
  // the sub in its harbour, east
  for (let u = -7; u <= 7; u++) for (let v = -2; v <= 2; v++) for (let y = 0; y < 4; y++) { const d = (u / 7.6) ** 2 + (v / 2.7) ** 2 + ((y - 1) / 2.8) ** 2; if (d < 1) dock.set(37 + v, y, 4 + u, y == 1 ? CREAM : '#ffcb1f'); }
  dock.fill(36, 4, 3, 3, 2, 3, (i, j) => j ? '#ff8a1e' : '#ffcb1f'); dock.set(37, 6, 4, '#8d93b8'); dock.set(37, 7, 4, '#8d93b8'); dock.set(37, 7, 5, '#4be1ff');
  for (const z of [-2, 2, 6, 9]) { dock.set(35, 2, z, '#8ff0ff'); dock.set(39, 2, z, '#8ff0ff'); }
  rise(dock, 31, 0, 3, 4, 3, 'e', 1, WOOD);
  P.push(dock);

  // ---------- jungle: trees to hide behind, old stones, crates
  const bush = new Plan('jungle');
  for (const [x, z, h] of [[18, 10, 6], [24, 14, 5], [-22, -12, 6], [-17, -24, 5], [13, -21, 6], [21, -12, 5], [-39, -12, 6], [10, 40, 5], [34, 38, 6], [-39, 40, 5], [-8, 28, 5], [-27, -5, 5], [9, -38, 6], [-14, -39, 5]]) {
    bush.fill(x, 0, z, 1, h, 1, (i, j) => j % 2 ? '#8d5a3a' : '#7a4a30');
    for (let i = -2; i < 3; i++) for (let k = -2; k < 3; k++) for (let j = 0; j < 3; j++) if (i * i + k * k + (j - .5) ** 2 * 2 < 6.2) bush.set(x + i, h + j, z + k, LEAF[(i * 3 + k + j + 30) % 3]);
  }
  for (const [x, z, w, d] of [[11, 17, 1, 3], [-9, 24, 3, 1], [-14, 15, 3, 1], [9, 28, 1, 3], [-25, 2, 1, 4], [24, -4, 1, 4], [20, 2, 3, 1], [-22, -22, 1, 3], [14, -32, 3, 1], [-40, 0, 1, 4], [40, 16, 1, 4], [14, 14, 2, 1], [-7, 40, 3, 1], [41, -12, 1, 4]]) bush.fill(x, 0, z, w, 2, d, (i, j, k) => j && (i + k) % 3 == 1 ? null : j ? LEAF[(i + k) % 3] : '#8b84a0');
  for (const [x, z] of [[-34, -21], [18, -38], [38, 28], [-25, 41], [26, 9], [-41, 18], [16, 36], [-8, -35]]) crateStack(bush, x, z);
  can(bush, 20, 0, -20, '#6a5acb', '#7a6adb', 1); can(bush, -38, 0, -18, '#ff8a1e', '#ffa047'); can(bush, 36, 0, -14, '#35c46a', '#52d883');
  P.push(bush);
  m.plans = P;

  // ---------- ground
  land(g, ...m.land);
  const flat = (c, w, d, x, z, y, r = 0) => g.box(c, w, .04, d, x, y - .02, z, 0, r);
  // the jungle floor, patches of it, and the paths
  for (const [x, z, r] of [[-25, 22, 17], [-20, -14, 13], [22, -14, 13], [16, 12, 12], [27, 32, 12], [-12, 36, 9], [-32, -4, 11], [10, -34, 11], [33, -2, 10]]) g.cyl('#7ccf6a', r, r, .04, x, .03, z, 0, 9);
  for (const [x, z, r] of [[-28, 14, 8], [-14, -20, 7], [20, 8, 6], [30, 36, 6]]) g.cyl('#68bd58', r, r, .04, x, .045, z, 0, 8);
  g.cyl('#4a3c66', 17.6, 17.6, .04, 0, .06, 0, 0, 26); g.cyl('#5b4a7a', 16.4, 16.4, .04, 0, .07, 0, 0, 26);
  flat('#e6c48f', 11, 4, -22, 0, .065); flat('#e6c48f', 15, 4, 24, 1, .065); flat('#e6c48f', 4, 12, -32, -20, .065); flat('#e6c48f', 4, 18, 19, -12, .063, .5);
  flat('#4d4463', 15, 15, -31.5, -32, .055); flat('#4d4463', 19, 19, 30.5, -27.5, .055); flat('#f1e4f7', 15, 14, 26, 25.5, .06);
  // lava glows, so the sun does not colour it
  const hot = new Batch();
  hot.cyl('#ff5a1f', 4.7, 4.7, .1, 0, .1, 0, 0, 28); hot.cyl('#ffb02e', 3.1, 3.1, .1, 0, .13, 0, 0, 20);
  for (let z = 4; z < 50; z += 1) {
    const r = river(Math.min(z, 44)), w = r[1] + .15, x = r[0];
    if (z > 4.5) g.box('#3a2f4f', w * 2 + 1.5, .1, 1.3, x, .05, z + .5, 0);
    hot.box('#ff5a1f', w * 2, .12, 1.06, x, .1, z + .5, 0); hot.box('#ffb02e', w * .9, .12, 1.06, x + Math.sin(z * .8) * .5, .12, z + .5, 0);
  }
  hot.cyl('#ff5a1f', 3.2, 3.2, .3, 0, 20.4, 0, 0, 20); hot.cyl('#ffb02e', 2.1, 2.1, .3, 0, 20.5, 0, 0, 16);
  fix(m, -3, 18, -3, 7, 2, 7);
  const r = rng(4), lumps = [];
  for (let i = 0; i < 9; i++) { const c = new Batch(); c.cyl(i % 2 ? '#3a2f4f' : '#ffd968', .45, .6, .2, 0, 0, 0, .04, 7); const o = c.mesh(mats.decor); m.root.add(o); lumps.push([o, i / 9, (r() - .5) * 1.6]); }

  for (const [x, z, h, l] of [[-43, -43, 7, 1], [43, -40, 6, 4], [42, 42, 7, 0], [-43, 30, 6, 2], [43, 24, 6.4, 3], [-6, 43, 6, 5], [20, 43, 6.5, 1], [3, -42, 6.6, 2], [-42, -6, 6, 4], [14, 5, 6, 0]]) palm(b, m, x, z, h, l);
  for (const [x, z] of [[-12, 20], [14, 20], [-20, -18], [15, -25], [-40, 24], [38, -6]]) pad(b, m, x, 0, z, 29);
  pad(b, m, -33, 0, -23.5, 27);
  for (const [x, z] of [[-23.5, -24], [20.5, -17], [18.5, 17.5], [-7.5, 15.5], [7.5, 15.5], [-18, 5], [18, -5]]) { b.cyl('#7a4a30', .1, .14, 2.8, x, 1.4, z, .03, 7); b.cyl('#3a2f4f', .34, .2, .5, x, 3, z, .04, 8); b.ball('#ffb02e', .32, x, 3.5, z, .05, 1.4); m.posts.push({ x, z, r: .14, h: 3.2 }); }
  // a face cut into the mountain, over the gate: two eyes that glow
  for (const s of [1, -1]) { b.box('#ffb02e', 2.6, 1.5, .8, s * 3.3, 8.6, 11.6, .1, [-.4, 0, s * .32]); b.box('#c8402f', .7, 1.2, .5, s * 3, 8.5, 12, 0, [-.4, 0, 0]); }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true), hot.mesh(fire));

  // once in a while the laser fires over everybody's head. The same moment on every page
  m.tick = t => {
    const c = G.time % 24, on = c > 20 && c < 22.5;
    laser.rotation.y = .75 + Math.sin(t * .22) * .9; laser.rotation.x = -.06;
    beam.visible = on; beam.scale.set(1 + Math.sin(t * 40) * .25, 1 + Math.sin(t * 40) * .25, 1);
    m.smoke.forEach((o, i) => { const k = (t * .1 + i / 5) % 1; o.position.set(Math.sin(i * 2 + t * .2) * k * 5, 21 + k * 17, Math.cos(i * 3) * k * 4); o.scale.setScalar(.35 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.15 * (k > .9 ? 10 - k * 10 : 1) + .001); });
    for (const [o, k, dx] of lumps) { const z = 5 + ((t * .035 + k) % 1) * 38, q = river(z); o.position.set((q ? q[0] : 0) + dx, .2 + Math.sin(t * 2 + k * 9) * .05, z); o.rotation.y = t * .3 + k * 6; }
  };

  m.labels.push({ t: 'KEEP OUT', c: '#ff8ac0', x: -31.5, y: 4.6, z: -25.96, w: 6 }, { t: 'BOSS ONLY', c: YEL, x: -24.96, y: 9.4, z: -32, w: 7, ry: Math.PI / 2 }, { t: 'SPA', c: '#7deaff', x: 19.96, y: 4.6, z: 25.5, w: 4, ry: -Math.PI / 2 });
  m.spawns = [[-41, 0, -41], [-22, 0, -37], [8, 0, -41], [41, 0, -40], [41, 0, -18], [42, 0, 16], [40, 0, 40], [12, 0, 34], [-12, 0, 41], [-40, 0, 36], [-41, 0, 7], [-41, 0, -23], [23, 0, 4], [-14, 0, 28]].map(p => spot(...p));
  m.crates = [[-25, 0, -17], [-35.5, 10, -29], [33, 1, -23.5], [25.5, 10, 22.6], [-1, 8, -25.5], [23, 0, -7], [-27, 0, -9], [9.5, 0, 24], [-36, 0, 41], [33, 0, 14], [3, 0, 41.5]].map(p => V(...p));
  m.spots = { banana: V(0, 7, -7.5), buggy: spot(-20, 0, 1, Math.PI / 2), buggy2: spot(30, 0, 1, Math.PI / 2), tank: spot(16, 0, -16, 2.4), chopper: spot(-33, 0, -1, 0),
    power: [[36, 22, -31.5], [36, 12, -31.5], [-28.2, 10, -35], [0, 20, 0], [-31, 9, 6.6], [-18, 11, 17.6], [-32, 8, 26.8], [0, 10, 23.5], [17.5, 9, 24.5], [37.5, 4, 1.6], [6, 7, 5.5], [28.5, 1, -23.5], [-38, 0, 12], [22, 0, -33]].map(p => V(...p)) };
  return m;
}

export const duel = () => arena({
  kind: 'island1v1', sky: SKY, hemi: HEMI,
  skin: { wall: ['#8a5cb0', '#4f9e6a'], shield: ['#d9304f', '#6a5acb'], pane: ['#ff8a1e', '#2f9e57'], tower: ['#67558a', '#3b8f6a'], low: ['#8b84a0', '#9c95b0'], glass: ['#ffb02e', '#8ff0ff'] },
  mid: ['#67558a', '#ff8a3c', '#ffb02e'], tiles: ['#d8b98a', '#e0a884', '#a8c98a', '#3a2f4f', '#ff8a3c'],
  cover(both, hole, capped, S) {
    // stone heads and pipes
    both(-14, 0, 9, 5, 5, 2, (i, j) => j == 4 ? CREAM : j == 3 && i % 2 ? YEL : j == 1 && i > 0 && i < 4 ? INK : S.tower);
    both(-3, 0, 9, 4, 2, 1, capped(S.low, 1)); both(5, 0, 8, 2, 5, 2, capped(S.tower, 4)); both(9, 0, 11, 3, 2, 1, capped(S.low, 1));
    both(11, 0, 2, 1, 4, 8, capped(S.pane, 3)); hole(11, 1, 5, 1, 2, 2); both(6, 0, 5, 3, 2, 1, S.low);
    both(-15, 0, 0, 4, 2, 1, capped(S.low, 1)); both(-12, 0, 4, 1, 3, 2, capped(S.pane, 2)); both(-10, 0, 15, 2, 2, 2, capped(S.low, 1));
  },
  out(m, b, twice) {
    const none = { posts: [] };
    for (const [x, z, h, a] of [[-20, 11, 12.5, 1], [20.5, 3, 13.5, 4]]) { palm(b, none, x, z, h, a); palm(b, none, -x, -z, h, a + Math.PI); }
    twice(s => {
      // the mountain behind each end
      for (let i = 0; i < 7; i++) b.cyl(ROCK[i % 3], 11 - i * 1.45 - 1.4, 11 - i * 1.45, 3, s * 4, i * 3, s * 34, .1, 9);
      b.cyl('#ff5a1f', 1.9, 1.9, .5, s * 4, 20, s * 34, 0, 12); b.ball('#fff6e6', 2, s * 5, 24, s * 34, .1, .8); b.ball('#e8d8ea', 2.7, s * 7.5, 28, s * 34.5, .1, .8);
      for (let i = 0; i < 3; i++) b.box(i % 2 ? '#ffb02e' : '#ff5a1f', 1.3, 5.6, .6, s * 4 + (i - 1) * 2.4, 15.5 - i, s * 29.4 - s * (i * .5), .05, [s * -.5, 0, 0]);
    });
  },
});
