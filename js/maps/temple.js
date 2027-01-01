// An old temple deep in the jungle: a pyramid to climb and to go into, a river with crocodiles, spikes, and a stone head that spits boulders.
import { Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { G, V, rng } from '../core.js';
import { Plan, Batch, building, crateStack, rise, pad, land, tidy, newMap, fix, spot, hash, mats, INK, YEL, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

const SKY = ['#1b8a86', '#ffe9b0', '#fff0c0', 3.1], HEMI = ['#efffdc', '#5f7d4a', 1.45], LAND = ['#5f9e4c', '#7fb35a', '#8d7a4e', '#5b6f4a'];
const OLD = ['#b9a983', '#c6b78f', '#ab9c78'], MOSS = ['#6f9a52', '#7daa5b'], JADE = '#2fb58f', GOLD = ['#ffcb1f', '#ffb81a'], RED = '#c8452f', LEAF = ['#2f8f4a', '#3ba556', '#237a40'];
const stone = (x, y, z) => { const h = hash(6, x * 73 + y * 31 + z * 997 + 90000); return h < .14 ? MOSS[h < .07 ? 0 : 1] : OLD[(x * 5 + y * 3 + z * 7 + 900) % 3]; };
const gold = (i, j, k) => GOLD[(i + j + k) & 1];

// the river in the east, from north to south
const river = z => 28.5 + Math.sin(z * .11) * 3, WIDE = 3.6;
const inRiver = (x, z) => Math.abs(x - river(z)) < WIDE;
// spikes: fields of 3 blocks that leave a way past them. They come out for a second and a bit, one after the other
const SPIKES = [[-13, -1, 4, 3], [10, -1, 4, 3], [-1, -13, 3, 4], [-1, 10, 3, 4], [-38, 9, 3, 5], [14, -24, 5, 3]], ROUND = 3.6;
const spikeUp = (i, t) => { const s = (t + i * .9) % ROUND; return s < 1.9 ? 0 : s < 2.4 ? .15 : s < 2.5 ? .15 + (s - 2.4) * 8.5 : s < 3.4 ? 1 : (ROUND - s) * 5; };
// the boulder: out of the mouth, down the lane, into the hole at its end. Then the next one
const LANE = -21, FROM = -35, TO = 39, EVERY = 11, ROLL = 6.2, BIG = 2.1;
const boulder = t => { const s = t % EVERY; return s < ROLL ? FROM + (TO - FROM) * (s / ROLL) : null; };

function pyramid(P, m, b) {
  const s = new Plan('pyramid'), top = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)); return d > 15 ? -1 : d <= 5 ? 17 : Math.floor((15.9 - d) / 2) * 3 + 2; };
  for (let x = -15; x <= 15; x++) for (let z = -15; z <= 15; z++) for (let y = 0, h = top(x, z); y <= h; y++) {
    let skin = y == h;
    for (let a = -1; a < 2 && !skin; a++) for (let c = -1; c < 2 && !skin; c++) skin = y + 1 > top(x + a, z + c);
    if (skin) s.set(x, y, z, y % 3 == 2 && Math.max(Math.abs(x), Math.abs(z)) % 2 && (x + z) % 4 == 0 ? RED : y % 3 == 1 && hash(9, x * 31 + y * 7 + z * 131) < .05 ? JADE : stone(x, y, z));
  }
  const cut = (x, y, z, w, h, d) => { for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) s.del(x + i, y + j, z + k); };
  for (const q of [-15, 11]) { cut(q, 0, -3, 5, 5, 7); cut(-3, 0, q, 7, 5, 5); }
  // upstairs: a gallery round the idol, and a hole in the roof over it
  for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const d = Math.max(Math.abs(x), Math.abs(z)); if (d > 4) s.set(x, 8, z, d == 5 ? '#8a7c5e' : stone(x, 8, z)); }
  for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) s.fill(x, 0, z, 1, 17, 1, (i, j) => j % 4 == 1 ? RED : stone(x, j, z));
  rise(s, -13, 0, 6, 9, 2, 'e', 1, (i, q) => OLD[(i + q) % 3]); rise(s, 5, 0, -7, 9, 2, 'w', 1, (i, q) => OLD[(i + q) % 3]); cut(-9, 8, 6, 4, 1, 2); cut(6, 8, -7, 4, 1, 2);
  for (const z of [-9, 9]) cut(-1, 9, z - 1, 3, 3, 3); for (const x of [-9, 9]) cut(x - 1, 9, -1, 3, 3, 3);
  cut(-2, 17, -2, 5, 1, 5);
  // the idol: a fat golden monkey that holds a banana
  s.fill(-3, 0, -3, 7, 1, 7, (i, j, k) => (i + k) % 2 ? '#8a7c5e' : '#9a8c6c'); s.fill(-2, 1, -2, 5, 1, 5, RED);
  s.fill(-2, 2, -1, 5, 4, 3, gold); s.fill(-1, 3, 2, 3, 2, 1, '#ffe27a'); s.fill(-2, 6, -1, 5, 4, 4, gold); s.fill(-1, 6, 3, 3, 2, 1, '#ffe27a'); s.fill(-3, 7, 0, 7, 2, 1, gold);
  for (const x of [-1, 1]) { s.set(x, 8, 2, INK); s.set(x, 8, 3, '#ff3b2f'); } s.fill(-3, 2, 1, 1, 1, 3, gold); s.fill(3, 3, 1, 1, 1, 3, gold); for (let j = 0; j < 4; j++) s.set(3, 4 + j, j == 0 || j == 3 ? 4 : 3, '#fff29a'); s.set(3, 4, 3, '#fff29a'); s.set(3, 6, 4, '#fff29a');
  // stairs up two sides, with snakes for a rail
  for (const q of [1, -1]) {
    rise(s, -2, 0, q > 0 ? 5 : -22, 18, 5, q > 0 ? 'n' : 's', 1, (i, k) => k == 0 || k == 4 ? JADE : OLD[i % 3]);
    for (const x of [-3, 3]) { for (let i = 0; i < 18; i++) { const z = q * (22 - i); s.set(x, i, z, i % 4 < 2 ? JADE : '#24977a'); if (i) s.set(x, i - 1, z, '#24977a'); if (i) s.set(x, i, z + q, i % 4 < 2 ? JADE : '#24977a'); } s.fill(x, 0, q > 0 ? 22 : -24, 1, 3, 3, JADE); s.set(x, 2, q * 24, YEL); s.set(x, 1, q * 25, RED); }
  }
  // the shrine on top
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) s.fill(x, 18, z, 1, 5, 1, (i, j) => j == 2 ? RED : stone(x, j, z));
  s.fill(-5, 23, -5, 11, 1, 11, (i, j, k) => i > 3 && i < 7 && k > 3 && k < 7 ? null : (i + k) % 2 ? RED : stone(i, 23, k)); s.fill(-4, 24, -4, 9, 1, 9, (i, j, k) => i == 0 || i == 8 || k == 0 || k == 8 ? stone(i, 24, k) : null);
  for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) s.fill(x, 24, z, 1, 2, 1, gold);
  tidy(s); P.push(s);
}

// the head that spits boulders
function head(P) {
  const s = new Plan('head'), X = LANE, Z = -42;
  s.fill(X - 7, 0, Z, 14, 15, 8, (i, j, k) => {
    const e = (i == 0 || i == 13) + (j == 14) + (k == 0 || k == 7);
    if (i > 3 && i < 10 && j < 6 && k > 2 || e > 1 && hash(1, i * 7 + j * 31 + k) < .5) return null;
    return i > 1 && i < 12 && j < 13 && k > 0 && k < 6 && !(i > 2 && i < 11 && j < 7) ? null : stone(X + i, j, Z + k);
  });
  // brow, eyes that glow, nose, teeth, ears and a crown
  s.fill(X - 6, 12, Z + 8, 12, 2, 1, (i, j) => stone(i, j, 3)); for (const x of [-5, 2]) { s.fill(X + x, 9, Z + 7, 3, 3, 1, INK); s.fill(X + x + 1, 10, Z + 8, 1, 1, 1, '#ffb02e'); }
  s.fill(X - 1, 7, Z + 8, 2, 5, 2, (i, j, k) => j > 2 && k ? null : stone(i, j, k)); for (const x of [-3, -1, 0, 2]) s.fill(X + x, 5, Z + 7, 1, 1, 1, '#fff6e6');
  s.fill(X - 9, 5, Z + 2, 2, 6, 3, (i, j) => j == 0 ? gold(i, j, 0) : stone(i, j, 1)); s.fill(X + 7, 5, Z + 2, 2, 6, 3, (i, j) => j == 0 ? gold(i, j, 0) : stone(i, j, 1));
  s.fill(X - 7, 15, Z + 1, 14, 1, 6, gold); for (let i = 0; i < 14; i += 3) s.fill(X - 7 + i, 16, Z + 3, 2, 2 + (i == 6 ? 2 : 0), 2, i % 2 ? JADE : RED);
  tidy(s); P.push(s);
}

// a giant tree with vines
function tree(b, m, x, z, h, a) {
  b.cyl('#6f4a34', .9, 1.7, h, x, h / 2, z, .08, 9);
  for (let i = 0; i < 4; i++) { const q = a + i * 1.57; b.beam('#6f4a34', .35, [x + Math.cos(q) * 2.6, -.1, z + Math.sin(q) * 2.6], [x + Math.cos(q) * .8, 3, z + Math.sin(q) * .8], .05, 6); }
  for (let i = 0; i < 6; i++) { const q = a + i * 1.256, r = i ? 3 : 0, y = h + (i ? i % 2 * .8 : 1.8); b.ball(LEAF[i % 3], i ? 2.9 : 3.7, x + Math.cos(q) * r, y, z + Math.sin(q) * r, .1, .6, 10); if (i) b.beam('#3ba556', .09, [x + Math.cos(q) * 4.4, y - .6, z + Math.sin(q) * 4.4], [x + Math.cos(q) * 4.5, y - 3 - i % 3 * 1.5, z + Math.sin(q) * 4.5], .03, 5); }
  m.posts.push({ x, z, r: 1.35, h: h - 1 });
}

export function match() {
  const m = newMap('temple', 44, 44, WAIT), P = [], b = new Batch(), g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [47, 47], without: ['lava'] });
  // without a time it is the bots who ask where not to walk
  m.hazard = (x, y, z, t) => {
    if (y < .6 && inRiver(x, z)) return 'croc';
    if (y < 1) for (let i = 0; i < SPIKES.length; i++) { const q = SPIKES[i]; if (x > q[0] && x < q[0] + q[2] && z > q[1] && z < q[1] + q[3]) return t === undefined || spikeUp(i, t) > .5 ? 'spike' : ''; }
    if (t !== undefined && y < BIG * 2 && Math.abs(x - LANE) < BIG) { const r = boulder(t); if (r !== null && Math.abs(z - r) < BIG) return 'boulder'; }
    return '';
  };
  pyramid(P, m, b);
  head(P);

  // ---------- the old water line, north: arches to run on, one of them broken
  const aq = new Plan('arches');
  for (let x = -12; x < 42; x++) for (let z = -37; z < -33; z++) {
    const u = ((x + 12) % 9 + 9) % 9, edge = z == -37 || z == -34, arch = u < 2 ? 0 : 9 - Math.abs(u - 5) * .9 - (Math.abs(u - 5) > 2 ? 2 : 0);
    if (x > 15 && x < 22 && hash(2, x * 3 + z) < .96 - (Math.abs(x - 18.5) - 2) * .5) continue;
    for (let y = 0; y < 11; y++) if (y >= arch && (y > 9 ? edge && x % 3 : true) && !(y > 2 && y < 8 && u < 2 && !edge)) aq.set(x, y, z, y == 9 && !edge ? '#4fc3b0' : stone(x, y, z));
  }
  rise(aq, -22 + 10, 0, -32, 10, 3, 'e', 1, i => OLD[i % 3]); aq.fill(-3, 9, -33, 4, 1, 4, (i, j, k) => stone(i, 9, k)); aq.fill(0, 0, -30, 1, 9, 1, RED); aq.fill(-3, 0, -30, 1, 9, 1, RED);
  tidy(aq); P.push(aq);

  // ---------- two watch towers and the ball court
  const t1 = building('tower', 33, -16, 10, 11, 15, '#b9a983', '#3f5a48', { floor: '#8a7c5e', band: '#6f9a52', open: [['w', 4, 3], ['s', 3, 4], ['n', 3, 4], ['w', 4, 3, 1], ['w', 2, 2, 2], ['s', 5, 3, 2]] });
  for (let x = 0; x < 10; x++) for (let z = 0; z < 11; z++) { const h = 15 - Math.max(0, Math.round((x - 3) * .7 + (z - 5) * .6 + hash(3, x * 11 + z) * 2)); for (let y = h + 1; y < 16; y++) t1.del(33 + x, y, -16 + z); }
  tidy(t1); P.push(t1);
  const t2 = building('gatehouse', -43, -24, 11, 11, 10, '#ab9c78', '#3f5a48', { floor: '#8a7c5e', band: RED, open: [['e', 4, 4], ['s', 4, 4], ['e', 2, 3, 1], ['s', 6, 3, 1], ['n', 4, 3]] });
  t2.fill(-43, 11, -24, 2, 2, 2, gold); t2.fill(-34, 11, -15, 2, 2, 2, gold); P.push(t2);
  const court = new Plan('court');
  for (const x of [-43, -29]) court.fill(x, 0, 2, 3, 8, 20, (i, j, k) => j > 5 && (k + 1) % 5 > 2 ? null : j == 5 ? RED : stone(x + i, j, k));
  for (const [x, z] of [[-40, 11], [-30, 11]]) for (let y = -1; y < 2; y++) for (let k = -1; k < 2; k++) if (y || k) court.set(x, 5 + y, z + k, gold(0, y + 1, k + 1));
  rise(court, -43, 0, 22, 8, 3, 'n', 1, i => OLD[i % 3]); rise(court, -29, 0, -6, 8, 3, 's', 1, i => OLD[i % 3]);
  for (const k of [6, 12, 18]) for (let j = 0; j < 3; j++) { court.del(-29, j, 2 + k - 3); court.del(-28, j, 2 + k - 3); court.del(-27, j, 2 + k - 3); court.del(-29, j, k); court.del(-28, j, k); court.del(-27, j, k); }
  tidy(court); P.push(court);

  // ---------- the stone serpent, south east: in and out of the ground, over the river
  const snake = new Plan('serpent');
  for (let u = 0; u <= 150; u++) {
    const t = u / 150, x = 4 + t * 34, z = 33 + Math.sin(t * 7) * 4, y = Math.abs(Math.sin(t * Math.PI * 2.5 + .25)) * 8 + t * 2, c = Math.floor(u / 6) % 3 ? JADE : Math.floor(u / 6) % 2 ? YEL : '#24977a';
    for (let i = -2; i < 2; i++) for (let j = -3; j < 1; j++) for (let k = -2; k < 2; k++) if (Math.abs(i + .5) + Math.abs(j + 1.5) + Math.abs(k + .5) < 3.2) snake.set(Math.round(x) + i, Math.round(y) + j, Math.round(z) + k, j == -3 ? '#e9d9a0' : c);
  }
  snake.fill(36, 7, 33, 6, 5, 7, (i, j, k) => (i == 0 || i == 5) && (j == 0 || j == 4) || j == 1 && k > 3 ? null : j == 0 ? '#e9d9a0' : JADE); for (const x of [36, 41]) snake.fill(x, 10, 38, 1, 1, 1, '#ff3b2f'); for (const x of [37, 40]) snake.set(x, 8, 39, '#fff6e6');
  snake.fill(38, 8, 38, 2, 1, 5, RED); snake.fill(37, 0, 34, 4, 7, 3, (i, j, k) => stone(i, j, k));
  for (let i = -2; i < 3; i++) snake.fill(39 + i, 12, 32, 1, 4 - Math.abs(i), 2, i % 2 ? RED : YEL);
  tidy(snake); P.push(snake);

  // ---------- bridges over the river, and planks from the towers to the pyramid
  const br = new Plan('bridges');
  for (const z of [-27, -2, 20]) { const c = Math.round(river(z + 1.5)); rise(br, c - 8, 0, z, 3, 3, 'e', 1, () => OLD[1]); br.fill(c - 5, 2, z, 11, 1, 3, (i, j, k) => stone(i, 2, k)); rise(br, c + 6, 0, z, 3, 3, 'w', 1, () => OLD[1]); for (const x of [-5, 5]) br.fill(c + x, 0, z, 1, 2, 3, (i, j, k) => stone(x + 9, j, k)); for (const x of [-4, 0, 4]) for (const k of [0, 2]) if (hash(5, x + k + z + 60) < .7) br.set(c + x, 3, z + k, stone(x + 9, 3, k)); }
  const plank = (x0, y0, z0, x1, y1) => { let w = y0; for (let x = x0, n = x1 - x0; x <= x1; x++) { const t = (x - x0) / n, y = Math.round(y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 1.4); for (let k = 0; k < 2; k++) { br.set(x, y, z0 + k, x % 2 ? '#a8623a' : '#b9713f'); if (w != y) br.set(x, w, z0 + k, '#8d5a3a'); } w = y; } for (const k of [0, 2]) b.rope('#3ba556', .08, [x0, y0 + 2.2, z0 + k], [x1 + 1, y1 + 2.2, z0 + k], 1.4); };
  plank(12, 8, -10, 32, 9); plank(-32, 9, -18, -12, 9); br.fill(-12, 9, -18, 3, 1, 6, (i, j, k) => stone(i, 9, k)); br.fill(-12, 0, -18, 1, 9, 1, RED); br.fill(-10, 0, -18, 1, 9, 1, RED);
  plank(-26, 7, 13, -12, 6);
  tidy(br); P.push(br);

  // ---------- fallen stones, pillars, a dig that somebody left
  const old = new Plan('stones');
  for (const [x, z, h] of [[-16, 20, 5], [-16, 27, 3], [-10, 31, 6], [16, 19, 4], [19, 12, 6], [17, -18, 5], [-17, -24, 3], [20, 4, 3], [-36, 30, 7], [-30, 36, 4], [38, 8, 5], [36, -26, 4], [39, 20, 6], [22, -42, 3], [6, 41, 4]]) { old.fill(x, 0, z, 2, h, 2, (i, j, k) => j == h - 1 ? MOSS[i] : stone(x + i, j, z + k)); if (h > 4) old.fill(x - 1, h - 1, z - 1, 4, 1, 4, (i, j, k) => stone(x + i, 9, z + k)); }
  for (const [x, z, w, d] of [[-14, 24, 1, 6], [8, 27, 6, 1], [-34, 27, 7, 1], [16, -12, 1, 6], [36, 14, 6, 1], [-8, -28, 6, 1], [13, 23, 5, 2], [-13, 37, 7, 2], [34, -38, 1, 5]]) old.fill(x, 0, z, w, 3, d, (i, j, k) => j == 2 && (i + k) % 3 == 1 ? null : stone(x + i, j, z + k));
  for (const [x, z] of [[-27, 29], [-4, 38], [20, -32], [40, 27], [-40, -33], [16, 38]]) crateStack(old, x, z);
  for (let i = 0; i < 4; i++) { const w = 11 - i * 2; old.fill(-40 + i, i, -43 + i + 0, w, 1, Math.max(2, 8 - i * 2), (a, j, c) => a % (w - 1) && c ? '#c98a52' : '#a8623a'); }
  P.push(old);
  m.plans = P;

  // ---------- trees wherever there is room, grass, the river
  const r = rng(21), full = new Set(); for (const p of P) for (const q of p.cells.values()) if (q.y < 12) full.add(q.x + ',' + q.z);
  const room = (x, z, q) => { if (x > 29 && z > 25 || Math.abs(x - LANE) < 4 + q || Math.abs(x - river(z)) < WIDE + 1.4 + q || Math.max(Math.abs(x), Math.abs(z)) < 17) return false; for (let u = -q; u <= q; u++) for (let v = -q; v <= q; v++) if (full.has(Math.floor(x + u) + ',' + Math.floor(z + v))) return false; return !m.posts.some(p => Math.hypot(p.x - x, p.z - z) < 8); };
  for (const [x, z, h] of [[-15, -32, 15], [-9, 24, 13], [-36, 38, 16], [20, 27, 14], [41, -32, 15], [19, -8, 13], [41, 2, 14], [-33, -4, 13], [13, 42, 13]]) if (room(x, z, 1)) tree(b, m, x + .5, z + .5, h, x);
  for (let i = 0, n = 0; i < 300 && n < 9; i++) { const x = Math.floor(r() * 82 - 41), z = Math.floor(r() * 82 - 41); if (room(x, z, 1)) { tree(b, m, x + .5, z + .5, 9 + r() * 6, x); n++; } }
  // vines between the trees and the temple
  for (const [p, q] of [[[-4, 23, -4], [-15, 13, -32]], [[4, 23, 4], [20, 13, 27]], [[-4, 23, 4], [-9, 12, 24]], [[4, 23, -4], [19, 12, -8]]]) b.rope('#3ba556', .11, p, q, 3, 10);
  land(g, 47, 47, LAND);
  for (let i = 0; i < 46; i++) { const x = r() * 84 - 42, z = r() * 84 - 42; g.cyl(['#6bab54', '#558f44', '#74b35c'][i % 3], 1.5 + r() * 3.5, 1.5 + r() * 3.5, .02, x, .012 + i * .0004, z, 0, 9); }
  for (let x = -22; x <= 22; x += 2) for (let z = -26; z <= 26; z += 2) if (hash(7, x * 90 + z) < .62) g.box(hash(8, x * 90 + z) < .5 ? '#a89a76' : '#9a8c6a', 1.86, .05, 1.86, x, .03, z, 0);
  for (let z = FROM; z < TO; z += 2) { g.box('#7d6a48', 4.6, .02, 2.02, LANE, .065, z + 1, 0); for (const q of [-1, 1]) g.box('#6a5a3c', .5, .02, 1.5, LANE + q * 1.3, .08, z + 1, 0); }
  for (let z = -47; z < 47; z++) { const x = river(z + .5); g.box('#7a6a45', WIDE * 2 + 1.6, .02, 1.02, x, .07, z + .5, 0); g.box('#2f8f86', WIDE * 2, .02, 1.02, x, .085, z + .5, 0); if (z % 3 == 0) g.box('#5fc0ac', .9 + r() * 2, .02, .16, x + (r() - .5) * 4, .1, z + .5, 0); }
  g.cyl(INK, 3.1, 3.1, .03, LANE, .09, TO, 0, 24); g.cyl('#8a7c5e', 3.6, 3.6, .03, LANE, .075, TO, 0, 24);
  for (const q of SPIKES) { g.box('#5a4c38', q[2], .05, q[3], q[0] + q[2] / 2, .06, q[1] + q[3] / 2, 0); for (let i = 0; i < q[2] * 2; i++) for (let k = 0; k < q[3] * 2; k++) g.box(INK, .22, .02, .22, q[0] + .25 + i / 2, .09, q[1] + .25 + k / 2, 0); }
  for (const [x, z] of [[-4.5, 23.5], [5.5, 23.5], [-4.5, -23.5], [5.5, -23.5], [-17.5, -4.5], [-17.5, 5.5], [18, -4.5], [18, 5.5], [-15, 33], [33, 5]]) { b.cyl('#8a7c5e', .7, .45, 1.5, x, .75, z, .06, 8); b.ball('#ff8a1e', .5, x, 1.8, z, .05, 1.3, 8); b.ball('#ffe27a', .27, x, 2.1, z, 0, 1.5, 8); m.posts.push({ x, z, r: .6, h: 1.6 }); }
  for (const [x, y, z, up] of [[18, 0, -15, 28], [-16, 0, -13, 27], [-34.5, 0, 25, 27], [21, 0, 30, 27], [38, 0, -20, 27], [.5, 9.02, -7, 24]]) pad(b, m, x, y, z, up);
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // ---------- what moves: spikes, the boulder, crocodile eyes, fireflies. All by the clock of the match, so every page sees the same
  const teeth = SPIKES.map(q => { const c = new Batch(); for (let i = 0; i < q[2] * 2; i++) for (let k = 0; k < q[3] * 2; k++) c.cyl((i + k) % 2 ? '#dfe3ee' : '#c3c9d8', .01, .15, 1.15, q[0] + .25 + i / 2, -.58, q[1] + .25 + k / 2, .025, 5); const o = c.mesh(mats.decor); m.root.add(o); return o; });
  const c = new Batch(); c.ball('#9a8c6c', BIG, 0, 0, 0, .1, 1, 11); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i + .5) / 4.5, q = Math.sqrt(1 - y * y); c.ball(i % 3 ? '#7d7054' : '#6f9a52', .62, Math.cos(a) * q * 1.72, y * 1.72, Math.sin(a) * q * 1.72, 0, 1, 7); }
  const ball = c.mesh(mats.decor, true); m.root.add(ball);
  const crocs = []; for (let i = 0; i < 5; i++) { const q = new Batch(); q.box('#4f9a3f', .8, .3, 1.5, 0, .05, 0, .05); q.box('#4f9a3f', .55, .22, .9, 0, .02, 1.1, .05); for (const s of [-1, 1]) { q.ball('#fff29a', .17, s * .27, .28, .4, .03); q.box(INK, .05, .2, .06, s * .27, .3, .55, 0); } const o = q.mesh(mats.decor); m.root.add(o); crocs.push(o); }
  const p = []; for (let i = 0; i < 130; i++) p.push(r() * 84 - 42, .8 + r() * 9, r() * 84 - 42);
  const fg = new BufferGeometry(), dots = new PointsMaterial({ color: '#fff7a0', size: .2, transparent: true, opacity: .9, depthWrite: false }); fg.setAttribute('position', new Float32BufferAttribute(p, 3)); const fly = new Points(fg, dots); m.root.add(fly); m.own = [dots];
  m.tick = t => {
    const T = G.mode == 'menu' ? t : G.time;
    teeth.forEach((o, i) => { const k = spikeUp(i, T); o.visible = k > 0; o.position.y = k * 1.15; });
    const z = boulder(T); ball.visible = z !== null;
    if (ball.visible) { const s = T % EVERY, drop = Math.max(0, s - ROLL + .25) * 14; ball.position.set(LANE, BIG - drop, z); ball.rotation.x = z / BIG; }
    crocs.forEach((o, i) => { const k = (t * .03 * (1 + i % 2 * .4) + i * .2) % 1, z = k * 84 - 42; o.position.set(river(z) + Math.sin(t * .5 + i * 2) * 1.6, .06 + Math.sin(t * 1.3 + i) * .06, z); o.rotation.y = Math.atan(Math.cos(z * .11) * .33); });
    fly.position.set(Math.sin(t * .3) * 1.5, Math.sin(t * .7) * .6, Math.cos(t * .25) * 1.5); dots.opacity = .6 + Math.sin(t * 2.2) * .35;
  };
  m.labels.push({ t: 'NO BANANAS', c: YEL, x: .5, y: 6, z: 16, w: 6 }, { t: 'KEEP LEFT', c: '#ff8a5a', x: -25.9, y: 4.5, z: -6, w: 5, ry: Math.PI / 2 });
  m.spawns = [[-40, 0, 40], [-3, 0, 42], [34, 0, 42], [41, 0, 24], [22.5, 0, 9], [40, 0, -4], [40, 0, -42], [10, 0, -41], [-12, 0, -39], [-41, 0, -6], [-36, 0, 15], [-25.5, 0, 24], [8, 0, 20], [-26, 0, -12]].map(p => spot(...p));
  m.crates = [[.5, 18, 3.5], [-36.5, 10, -19], [36, 15, -13], [7, 10, -35], [-27, 6, 10], [-7, 0, 20], [20, 0, -12], [34, 0, 27], [-30, 0, 33], [37.7, 0, 16.3], [12, 0, -20]].map(p => V(...p));
  m.spots = { buggy: spot(-25.5, 0, 0, 0), buggy2: spot(20, 0, 16, 2), tank: spot(-10, 0, 27.5, 1), chopper: spot(9, 0, -27, 2), banana: V(.5, 10, .5),
    power: [[1, 25, 4.5], [5.6, 9, .5], [-8.4, 9, .5], [-9, 0, -9], [9, 0, 9], [35, 5, -10], [-41, 6, 5], [-37, 5, -18], [27, 10, -35], [-21.7, 16, -39.8], [27, 3, -.6], [29, 3, 21.5], [-36.5, 0, 6.5], [21.6, 9, 32.8]].map(p => V(...p)) };
  return m;
}

export const duel = () => arena({
  kind: 'temple1v1', sky: SKY, hemi: HEMI, land: [24, 29],
  skin: { wall: ['#b9a983', '#7daa5b'], shield: ['#c8452f', '#2fb58f'], pane: ['#c6b78f', '#ab9c78'], tower: ['#b9a983', '#a3946f'], low: ['#d3c49c', '#b9a983'], glass: ['#4fc3b0', '#8de3d0'] },
  mid: ['#8a7c5e', '#ffcb1f', '#ffb81a'], tiles: ['#a89a76', '#6f9a52', '#8fae62', RED, '#3a5b48'],
  ground: (m, g) => land(g, 24, 29, LAND),
  cover(both, hole, capped, S) {
    // broken pillars and two walls with a gate in them
    for (const [x, z, h] of [[-13, 6, 6], [-8, 12, 3], [5, 7, 5], [12, 13, 4]]) { both(x, 0, z, 2, h, 2, capped(S.tower, h - 1)); }
    both(-4, 0, 9, 6, 2, 1, capped(S.low, 1)); both(9, 0, 1, 1, 5, 6, capped(S.pane, 4)); both(9, 1, 3, 1, 2, 2, S.glass, { glass: 1 });
    both(-15, 0, 12, 5, 4, 1, capped(S.pane, 3)); hole(-13, 0, 12, 1, 3, 1); both(-15, 0, 0, 4, 2, 1, capped(S.low, 1)); both(6, 0, 16, 4, 2, 1, capped(S.low, 1));
  },
  out(m, b, twice) {
    const none = { posts: [] };
    twice(s => {
      for (const [x, z, h] of [[20, 12, 13], [-20, 4, 15], [20, -18, 14], [-11, 26, 14]]) tree(b, none, x * s, z * s, h, x);
      // a stone face that looks over the wall
      b.box('#b9a983', 10, 15, 4, 0, 6.5, s * 25, .12); b.box('#a3946f', 11, 1.6, 1.4, 0, 12, s * 22.6, .08); b.box('#a3946f', 1.8, 3.2, 1.2, 0, 9.6, s * 22.6, .08); b.box('#6f9a52', 10.6, .8, 4.6, 0, 14.3, s * 25, .08);
      for (const x of [-2.8, 2.8]) { b.box(INK, 2.4, 1.5, .3, x, 10.4, s * 22.9, 0); b.box('#ffb02e', .9, .9, .4, x, 10.3, s * 22.8, 0); }
    });
  },
});
