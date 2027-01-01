// A station in orbit: a hub, a ring round it, modules on the ring and rocks between them. Half the gravity, and a long way down.
import { MeshBasicMaterial, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { V, rng } from '../core.js';
import { Plan, Batch, rise, can, pad, stripe, newMap, fix, spot, hash, mats, INK, YEL, CREAM, PINK, CYAN, WAIT } from '../world/build.js';
import { arena } from '../world/duel.js';

const SKY = ['#0b0a2c', '#3d2a86', '#ffe9d2', 3.2], HEMI = ['#cfd6ff', '#5a46a8', 1.5], AIR = .5;
const WHITE = ['#e9edf8', '#d9dff0'], DARK = ['#4b5380', '#545d8c'], ORANGE = '#ff8a1e', Y = 4;
const tile = (x, z) => WHITE[(x + z) & 1], dark = (x, z) => DARK[(x + z) & 1];

// stars, a ringed planet and its moon. Far away, so they never move
function sky(m) {
  const r = rng(9), p = [], fire = new MeshBasicMaterial({ vertexColors: true, fog: false }), dots = new PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, fog: false });
  for (let i = 0; i < 700; i++) { const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h); p.push(Math.cos(a) * q * 360, h * 360, Math.sin(a) * q * 360); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3));
  const s = new Points(g, dots); s.frustumCulled = false;
  const b = new Batch();
  b.ball('#ff8f5a', 62, -150, -46, -230, 0, 1, 40);
  // bands of cloud and a shadow side, as rings a little wider than the ball
  for (const [h, c, w] of [[30, '#ffb27a', 7], [12, '#ffd09a', 9], [-8, '#ff7a55', 8], [-26, '#e0604f', 10]]) b.cyl(c, Math.sqrt(62.6 ** 2 - (h + w / 2) ** 2), Math.sqrt(62.6 ** 2 - (h - w / 2) ** 2), w, -150, -46 + h, -230, 0, 40);
  for (const [o, i, c] of [[104, 96, '#ffe2b0'], [94, 84, '#c99ae8'], [82, 76, '#8fd6ff']]) for (let k = 0; k < 56; k++) {
    const a = k / 56 * 6.283, d = (o + i) / 2;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    b.box(c, d * .118, .7, o - i, -150 + x, -46 + x * .42, -230 + z, 0, [0, -a + Math.PI / 2, .4 * Math.cos(a)]);
  }
  b.ball('#dfe6f7', 17, 190, 74, -150, 0, 1, 24); for (const [x, y, q] of [[-9, 6, 5], [4, 10, 3], [-4, -6, 4]]) b.ball('#b9c3dd', q, 190 + x, 74 + y, -138, 0, 1, 14);
  m.root.add(s, b.mesh(fire)); (m.own ||= []).push(fire, dots);
  return s;
}
const face = (b, x, y, z, r, c, n = 16) => b.cyl(c, r, r, .2, x, y, z, 0, n);

function rocks(P, m, list) {
  const s = new Plan('rocks');
  for (const [x, z, r, y = 2] of list) {
    fix(m, x, y, z, 1, r > 3 ? 2 : 1, 1);
    for (let i = -r - 1; i <= r + 1; i++) for (let k = -r - 1; k <= r + 1; k++) for (let j = -r; j <= 2; j++) {
      const d = Math.hypot(i, k) + hash(x, i * 31 + k) * .9, w = j < 0 ? r * (1 - (j / r) ** 2) + .4 : j == 2 ? r * .45 : r + .2;
      if (d < w && !(i == 0 && k == 0 && (j == 0 || r > 3 && j == 1))) s.set(x + i, y + j, z + k, hash(7, i * 7 + k * 13 + j * 3 + x) < .09 ? '#8ff0ff' : ['#8a7bb5', '#9b8cc6', '#7a6ba5'][(i * 5 + k * 3 + j + 300) % 3]);
    }
  }
  tidyAir(s, m); P.push(s);
}
// like tidy(), for a map without a ground: only what reaches something fixed stays
function tidyAir(s, m) {
  const see = new Set(), L = [], N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const [k, q] of s.cells) if (N6.some(([a, b, c]) => m.grid[q.x + a + 46 + 92 * (q.z + c + 46 + 92 * (q.y + b))] == 65535)) { see.add(k); L.push(q); }
  while (L.length) { const q = L.pop(); for (const [a, b, c] of N6) { const k = (q.x + a) + ',' + (q.y + b) + ',' + (q.z + c), n = s.cells.get(k); if (n && !see.has(k)) { see.add(k); L.push(n); } } }
  for (const k of [...s.cells.keys()]) if (!see.has(k)) s.cells.delete(k);
}

export function match() {
  const m = newMap('space', 44, 44, WAIT), P = [], b = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, stars: 1, air: AIR, without: ['lava', 'ice'] });
  m.hazard = (x, y, z) => y < .5 ? 'void' : '';

  // ---------- the hub: three floors round a shaft with the reactor in it
  const hub = new Plan('hub'), R = 9;
  fix(m, -1, 1, -1, 3, 19, 3);
  const out = (x, z) => Math.hypot(x, z);
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    const d = out(x, z), a = Math.round((Math.atan2(z, x) / 6.2832 + 1) * 48);
    if (d > R + .4 || Math.max(Math.abs(x), Math.abs(z)) < 2) continue;
    const edge = d > R - .6, door = Math.min(Math.abs(x), Math.abs(z)) < 3;
    for (const y of [Y, Y + 6, Y + 12]) hub.set(x, y, z, edge ? y == Y ? ORANGE : '#3aa0ff' : d < 4 ? dark(x, z) : tile(x, z));
    if (edge) for (let y = Y + 1; y < Y + 12; y++) {
      if (y == Y + 6) continue;
      const low = y < Y + 6, h = (y - Y) % 6;
      if (low && door && h < 5) continue;
      if (!low && h > 1 && h < 5) { if (a % 3) hub.set(x, y, z, '#7de3ff', { glass: 1 }); else hub.set(x, y, z, '#ffffff'); continue; }
      hub.set(x, y, z, h == 1 ? '#3aa0ff' : a % 4 ? WHITE[0] : ORANGE);
    }
    // a rail with gaps on the roof
    if (edge && a % 6 < 4) hub.set(x, Y + 13, z, a % 2 ? ORANGE : '#ffffff');
  }
  // openings upstairs, and holes in the floors to float through
  for (const [x, z, w, d] of [[-9, 4, 4, 5], [5, -9, 5, 4], [6, 5, 4, 4], [-9, -8, 4, 4]]) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let y = Y + 8; y < Y + 11; y++) hub.del(x + i, y, z + k);
  for (const [x, z, y] of [[3, 3, Y + 6], [-6, -6, Y + 6], [3, -6, Y + 12], [-6, 3, Y + 12]]) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) hub.del(x + i, y, z + k);
  for (const [x, z] of [[-6, 3], [5, 5], [-4, -7], [5, -5]]) hub.fill(x, Y + 1, z, 2, 2, 1, (i, j) => j ? CYAN : '#3a2f6c');
  for (const [x, z] of [[-5, 4], [4, -2]]) hub.fill(x, Y + 7, z, 1, 2, 2, (i, j) => j ? PINK : '#3a2f6c');
  P.push(hub);
  // the keel under it and the reactor column
  for (let i = 0; i < 5; i++) b.cyl(i % 2 ? '#545d8c' : ORANGE, 2.2 + i * 1.5, 1.6 + i * 1.2, 1, .5, -3 + i * 1.35, .5, .07, 18);
  for (let y = Y + 1; y < 20; y++) b.cyl(y % 3 ? '#8ff0ff' : '#3a2f6c', y % 3 ? 1.5 : 1.95, y % 3 ? 1.5 : 1.95, 1, .5, y + .5, .5, y % 3 ? 0 : .05, 16);
  b.cyl('#dfe6f7', .35, .5, 7, .5, 23.5, .5, .06, 10); b.ball('#ff5a5a', .5, .5, 27.3, .5);
  const dish = new Batch(); dish.cyl('#e9edf8', 3.6, .7, 1.4, 0, 0, 0, .09, 22); dish.cyl('#9fb0dc', 3.1, .5, .2, 0, .66, 0, 0, 22); dish.cyl(ORANGE, .1, .1, 2.4, 0, 1.6, 0, .03, 6); dish.ball(PINK, .32, 0, 2.9, 0);
  const d1 = dish.mesh(mats.decor, true), d2 = new Group(); d1.position.y = .6; d1.rotation.x = .9; d2.add(d1); d2.position.set(.5, 21.5, .5); m.root.add(d2);

  // ---------- the ring and four spokes. Their keel never breaks, so there is always a way
  const ring = new Plan('ring'), IN = 23, OUT = 28;
  for (let x = -OUT - 1; x <= OUT + 1; x++) for (let z = -OUT - 1; z <= OUT + 1; z++) {
    const d = out(x, z), a = Math.round((Math.atan2(z, x) / 6.2832 + 1) * 96), edge = d < IN + .9 || d > OUT - .9;
    if (d > IN && d < OUT) {
      ring.set(x, Y, z, edge ? a % 4 < 2 ? ORANGE : '#ffffff' : tile(x, z));
      // low walls, windows and a few roofed bits of tunnel
      const q = (a % 24 + 24) % 24, t = Math.floor((a % 96) / 24);
      if (edge && q > 7 && q < 17) { ring.set(x, Y + 1, z, '#3aa0ff'); if (d > OUT - .9 || q > 9 && q < 15) { ring.set(x, Y + 2, z, '#7de3ff', { glass: 1 }); ring.set(x, Y + 3, z, '#7de3ff', { glass: 1 }); ring.set(x, Y + 4, z, '#ffffff'); } }
      if (q > 8 && q < 16) ring.set(x, Y + 5, z, q % 4 ? WHITE[x & 1] : ORANGE);
    }
    if (d > 25 && d < 26.2) fix(m, x, Y - 1, z, 1, 1, 1);
  }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = R; i <= IN + 1; i++) for (let q = -2; q <= 2; q++) {
    const x = dx * i + (dz ? q : 0), z = dz * i + (dx ? q : 0), e = Math.abs(q) == 2;
    ring.set(x, Y, z, e ? i % 4 < 2 ? YEL : INK : dark(x, z)); if (q == 0) fix(m, x, Y - 1, z, 1, 1, 1);
    if (e && i % 7 > 3 && i < IN - 1) ring.set(x, Y + 1, z, '#ffffff');
  }
  P.push(ring);
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, e = (i + 1) / 48 * 6.283, q = 26; b.beam(i % 2 ? '#545d8c' : ORANGE, .5, [.5 + Math.cos(a) * q, Y - .6, .5 + Math.sin(a) * q], [.5 + Math.cos(e) * q, Y - .6, .5 + Math.sin(e) * q], .05, 7); }
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.beam('#545d8c', .5, [.5 + x * 8, Y - .6, .5 + z * 8], [.5 + x * 26, Y - .6, .5 + z * 26], .05, 7);

  // ---------- modules outside the ring. Each on a keel of its own
  const keel = (x, z, w, d) => { fix(m, x, Y - 1, z, w, 1, d); b.box('#545d8c', w + .6, 1.1, d + .6, x + w / 2, Y - .6, z + d / 2, .06); };
  // south: the hangar with a shuttle half out of the door
  const bay = new Plan('hangar');
  keel(-9, 34, 19, 2); keel(-1, 28, 3, 7);
  bay.fill(-11, Y, 28, 23, 1, 15, (i, j, k) => i == 0 || i == 22 ? stripe(k) : k > 12 && i % 4 < 2 ? YEL : dark(i, k));
  for (const x of [-11, 11]) bay.fill(x, Y + 1, 29, 1, 8, 12, (i, j, k) => k % 4 == 0 || j > 5 ? '#ffffff' : j > 0 && j < 4 ? '#7de3ff' : '#3aa0ff');
  for (let x = -11; x <= 11; x++) { const h = Y + 9 + Math.round(Math.cos(x / 11 * 1.5) * 3); for (let y = Y + 9; y <= h; y++) for (let z = 29; z < 41; z++) if (y == h || z == 29 || z == 40 || Math.abs(x) == 11) bay.set(x, y, z, (z - 29) % 4 == 0 ? ORANGE : WHITE[x & 1]); if (Math.abs(x) < 11) for (let y = Y + 6; y < Y + 9; y++) bay.set(x, y, 29, y == Y + 8 ? INK : WHITE[0]); }
  for (const x of [-10, -9, -8, 8, 9, 10]) bay.fill(x, Y + 1, 29, 1, 5, 1, '#3aa0ff');
  for (let u = 0; u < 13; u++) { const w = u < 3 ? u : u > 10 ? 2 : 3; for (let v = -w; v <= w; v++) { bay.set(v, Y + 2, 41 - u, Math.abs(v) == w ? ORANGE : '#ffffff'); if (Math.abs(v) < 3 && u > 1) bay.set(v, Y + 3, 41 - u, u < 5 ? '#7de3ff' : Math.abs(v) == 2 ? '#3aa0ff' : '#ffffff'); if (u > 8) bay.set(Math.sign(v) * (Math.abs(v) + 3), Y + 2, 41 - u, PINK); } }
  for (const [x, z] of [[-2, 31], [2, 31], [0, 38]]) bay.set(x, Y + 1, z, INK);
  bay.fill(0, Y + 4, 29, 1, 3, 4, (i, j, k) => j <= 3 - k ? PINK : null);
  can(bay, -8, Y + 1, 31, '#35c46a', '#52d883'); can(bay, 6, Y + 1, 32, '#ffcb1f', '#ffd968');
  P.push(bay);
  // east: the greenhouse, glass over a small jungle
  const green = new Plan('green');
  keel(28, -1, 7, 3); keel(34, -5, 2, 11);
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) {
    const d = out(x, z), X = 35 + x; if (d > 8.4 || X > 43) continue;
    green.set(X, Y, z, d > 7.4 ? '#35c46a' : d > 3 && d < 6 && (x + z) % 5 ? '#4fbf5a' : tile(x, z));
    const inside = (x, y, z) => x * x + z * z + y * y * .78 <= 70;
    for (let y = 1; y < 10; y++) if (inside(x, y, z) && !inside(Math.abs(x) + 1, y + 1, Math.abs(z) + 1) && !(x < -4 && Math.abs(z) < 3 && y < 5) && !(Math.abs(x) < 2 && y < 5) && d > 2.4)
      green.set(X, Y + y, z, x % 4 == 0 || z % 4 == 0 || y == 1 ? '#ffffff' : '#9dffcf', x % 4 && z % 4 && y > 1 ? { glass: 1 } : {});
  }
  for (const [x, z, h] of [[32, -4, 3], [39, 3, 4], [33, 5, 2]]) { green.fill(x, Y + 1, z, 1, h, 1, '#8d5a3a'); for (let i = -2; i < 3; i++) for (let k = -2; k < 3; k++) for (let j = 0; j < 2; j++) if (Math.abs(i) + Math.abs(k) + j < 4) green.set(x + i, Y + 1 + h + j, z + k, (i + k) % 2 ? '#ff7ad9' : '#7c5cf0'); }
  tidyAir(green, m); P.push(green);
  // west: the reactor, a big humming ball in a cage you can stand on
  const react = new Plan('reactor');
  keel(-35, -1, 7, 3); keel(-37, -5, 2, 11); fix(m, -37, Y + 1, -1, 3, 13, 3);
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = out(x, z), X = -36 + x; if (d > 8.4 || X < -43) continue; react.set(X, Y, z, d > 7.4 ? stripe(Math.round(Math.atan2(z, x) * 5) + 40) : dark(x, z)); if (d > 3.3 && d < 6.6 && !(x > 1 && Math.abs(z) < 2)) react.set(X, Y + 7, z, d > 5.6 ? YEL : tile(x, z)); }
  for (const [x, z] of [[-5, 0], [4, 4], [4, -5], [-3, 5], [-3, -6]]) react.fill(-36 + x, Y + 1, z, 1, 6, 1, (i, j) => j % 3 ? '#ff5a8c' : INK);
  for (const [x, z] of [[-36, 2], [-36, -2], [-34, 0], [-38, 0]]) react.fill(x, Y + 7, z, 1, 1, 1, '#ffffff');
  react.fill(-31, Y + 1, 5, 2, 2, 2, PINK); react.fill(-41, Y + 1, -4, 2, 2, 2, '#3aa0ff');
  P.push(react);
  const fire = new MeshBasicMaterial({ vertexColors: true }); m.own = [fire];
  const core = new Batch(); core.ball('#ff5a8c', 2.9, 0, 0, 0, .1, 1, 18); const ball = core.mesh(fire); ball.position.set(-35.5, Y + 11.5, .5); m.root.add(ball);
  m.posts.push({ x: -35.5, z: .5, r: 2.1, h: 18 });
  const hoop = [0, 1].map(i => { const q = new Batch(); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283, e = (k + 1) / 20 * 6.283; q.beam(i ? YEL : CYAN, .2, [Math.cos(a) * 4, Math.sin(a) * 4, 0], [Math.cos(e) * 4, Math.sin(e) * 4, 0], .04, 6); } const o = q.mesh(mats.decor); o.position.copy(ball.position); m.root.add(o); return o; });
  for (const y of [5.5, 7.5, 9.5]) b.cyl(y == 7.5 ? YEL : '#3a2f6c', 2, 2.1, 2, -35.5, y, .5, .06, 16);
  // north: where they sleep and eat. Two cabins with a bar between them
  const home = new Plan('home');
  keel(-13, -36, 27, 2); keel(-1, -35, 3, 8);
  home.fill(-15, Y, -42, 31, 1, 14, (i, j, k) => i == 0 || i == 30 || k == 0 ? '#3aa0ff' : tile(i, k));
  for (const x of [-15, 5]) {
    home.fill(x, Y + 1, -42, 11, 5, 10, (i, j, k) => { const e = i == 0 || i == 10 || k == 0 || k == 9; return j == 4 ? e ? ORANGE : WHITE[(i + k) & 1] : !e ? null : (k == 9 && i > 3 && i < 7 || (i == 0 || i == 10) && k > 2 && k < 6) && j < 3 ? null : j == 0 ? '#3aa0ff' : j == 2 && (i + k) % 3 ? '#ffe27a' : '#ffffff'; });
    home.fill(x + 1, Y + 1, -41, 2, 1, 3, (i, j, k) => k ? PINK : '#ffffff'); home.fill(x + 8, Y + 1, -41, 2, 2, 1, '#8c5cf0');
  }
  home.fill(-3, Y + 1, -40, 7, 1, 1, ORANGE); home.fill(-3, Y + 1, -42, 7, 4, 1, (i, j) => j == 3 ? '#3a2f6c' : j % 2 && i % 2 ? CYAN : '#8c5cf0');
  home.fill(-4, Y + 9, -39, 9, 1, 4, (i, j, k) => stripe(i)); for (const [x, z] of [[-4, -39], [4, -39], [-4, -36], [4, -36]]) home.fill(x, Y + 1, z, 1, 8, 1, '#ffffff');
  P.push(home);

  // ---------- solar wings: wide flat roofs to run on, on masts that stay
  const wing = new Plan('wings');
  for (const [x, z, s] of [[19, -19, 1], [-20, 19, -1]]) {
    fix(m, x, Y + 1, z, 1, 7, 1); b.cyl('#dfe6f7', .5, .7, 7, x + .5, Y + 4.5, z + .5, .06, 10); m.posts.push({ x: x + .5, z: z + .5, r: .7, h: Y + 8 });
    ring.fill(x - 2, Y, z - 2, 5, 1, 5, (i, j, k) => dark(i, k)); fix(m, x - 1, Y - 1, z - 1, 3, 1, 3);
    for (let u = -4; u < 20; u++) for (let v = -3; v <= 3; v++) { const X = x + s * u, Z = z - s * u + v, c = Math.abs(v) == 3 || u % 5 == 0 ? '#ffffff' : (u + v) % 2 ? '#2f5fe0' : '#3a74f5'; if (Math.abs(X) < 43 && Math.abs(Z) < 43) wing.set(X, Y + 8, Z, c); }
  }
  P.push(wing);
  // ---------- rocks to hop over in the corners
  rocks(P, m, [[36, 36, 5], [27, 31, 2, 3], [-36, -36, 5], [-28, -30, 2, 3], [-35, 33, 4], [34, -34, 4], [15, 16, 3, 3], [-15, -15, 3, 3], [-14, 15, 2, 4], [14, -14, 2, 4], [37, 20, 3, 3], [-38, -19, 3, 3], [-22, 40, 2, 4], [23, -39, 2, 4], [20, 36, 2, 4], [-21, -38, 2, 4], [41, 11, 2, 4], [-41, 13, 2, 4]]);
  // covers on the ring
  const bits = new Plan('bits');
  for (let i = 0; i < 12; i++) { const a = (i * 30 + 15) / 57.3, x = Math.round(Math.cos(a) * 25.4), z = Math.round(Math.sin(a) * 25.4); if (i % 3 == 0) can(bits, x - 1, Y + 1, z - 1, ...(i % 2 ? ['#8c5cf0', '#9d70f5'] : ['#35c46a', '#52d883']), i % 2); else bits.fill(x, Y + 1, z, 2, 2, 2, i % 3 == 1 ? (q, j) => j ? '#ffffff' : ORANGE : '#3aa0ff'); }
  P.push(bits);
  for (const [x, z] of [[0, 13], [0, -14], [13, 0], [-14, 0]]) bits.fill(x - 1, Y + 1, z, 3, 1, 1, '#ffffff');
  m.plans = P;

  // everything that lights up bounces. Little gravity, so less of a push
  for (const [x, y, z] of [[19.5, 5, 19.5], [-18.5, 5, -18.5]]) { fix(m, Math.floor(x) - 1, Y - 1, Math.floor(z) - 1, 3, 1, 3); ring.fill(Math.floor(x) - 2, Y, Math.floor(z) - 2, 5, 1, 5, (i, j, k) => tile(i, k)); pad(b, m, x, y, z, 17); }
  pad(b, m, -6.5, 5, 7, 16); pad(b, m, 12.5, 5, 36.5, 17); pad(b, m, .5, 5, -32, 17); pad(b, m, -35.5, 5, 7, 17);
  // bits that drift
  const r = rng(3), drift = [];
  for (let i = 0; i < 12; i++) { const c = new Batch(); i % 3 == 0 ? c.cyl('#ffffff', .5, .5, 1.4, 0, 0, 0, .05, 12).cyl(PINK, .52, .52, .5, 0, 0, 0, 0, 12) : i % 3 == 1 ? c.box('#9b8cc6', 1.2, .9, 1, 0, 0, 0, .06) : c.ball(YEL, .45, 0, 0, 0, .05, 1.7); const o = c.mesh(mats.decor); m.root.add(o); drift.push([o, r() * 6.283, 12 + r() * 32, 1 + r() * 20, r() * 3]); }
  m.root.add(b.mesh(mats.decor, true));
  const stars = sky(m);
  m.tick = t => {
    stars.rotation.y = t * .002;
    d2.rotation.y = t * .25;
    const k = 1 + Math.sin(t * 2.6) * .05; ball.scale.setScalar(k);
    hoop[0].rotation.set(t * .9, t * .4, 0); hoop[1].rotation.set(1.5 - t * .7, 0, t * .5);
    for (const [o, a, q, y, s] of drift) { const e = a + t * .02 * (s > 1.5 ? 1 : -1); o.position.set(Math.cos(e) * q, y + Math.sin(t * .4 + a) * .6, Math.sin(e) * q); o.rotation.set(t * .2 + s, t * .15, s); }
  };
  m.labels.push({ t: 'DOCK 7', c: YEL, x: .5, y: Y + 7.5, z: 28.96, w: 6, ry: Math.PI }, { t: 'SNACKS', c: '#8ff0ff', x: .5, y: Y + 9.5, z: -34.96, w: 6 });
  m.spawns = [[36, 5, 36], [-36, 5, -36], [-35, 5, 32.5], [11, 5, -30.5], [8.5, 5, 39], [-8, 5, 41], [0, 5, -36.5], [22.3, 5, 13.2], [-21.7, 5, 13.2], [25, 5, -8], [-21.7, 5, -12.4], [-9, 5, 24], [13, 5, -21.8], [-37.4, 6, -18.2]].map(p => spot(...p));
  m.crates = [[0, 17, 6], [-6.5, 17, -1], [25.6, 13, -24.5], [-27, 13, 26], [12.8, 5, 22.3], [25, 5, 2.5], [-25.5, 5, 2.8], [10.5, 10, -37], [-9, 10, -37], [14, 5, 17.2], [-3, 5, -31], [37.1, 6, 20.8]].map(p => V(...p));
  m.spots = { banana: V(3.6, 17, .5),
    power: [[35.5, 13, -35], [-36.5, 13, 36], [35, 13, 4], [-35.5, 12, -4.5], [.5, 14, -37.5], [0, 17, 35], [-14, 7.2, 15], [14, 7.2, -14], [41, 7, 11], [-22, 7, 40], [23, 7, -39], [3.5, 11, -4], [-3.5, 5, 6], [41, 4, 36]].map(p => V(...p)) };
  return m;
}

export const duel = () => arena({
  kind: 'space1v1', sky: SKY, hemi: HEMI, sea: null, stars: 1, air: AIR, land: [25, 30],
  skin: { wall: ['#ff8a5a', '#5f7df5'], shield: ['#ff8a1e', '#3aa0ff'], pane: ['#f5547f', '#7c5cf0'], tower: ['#dfe6f7', '#9fb0dc'], low: ['#ffc94d', '#7de3ff'], glass: ['#ffe27a', '#8ff0ff'] },
  mid: ['#8c5cf0', '#e9edf8', '#d9dff0'], tiles: ['#545d8c', '#6a6498', '#4f6aa8', CYAN, '#3a2f6c'],
  ground(m, g) { for (let i = 0; i < 4; i++) g.box(i % 2 ? '#ff8a1e' : '#dfe6f7', 36 - i * 7, 1.4, 46 - i * 8, 0, -.72 - i * 1.4, 0, .09); sky(m); },
  cover(both, hole, capped, S) {
    // floating steps, as there is time in the air
    both(-14, 0, 9, 6, 4, 1, capped(S.pane, 3)); hole(-13, 1, 9, 4, 2, 1);
    both(5, 0, 9, 2, 6, 2, capped(S.tower, 5)); both(11, 0, 3, 1, 5, 7, capped(S.tower, 4)); both(11, 1, 5, 1, 2, 3, S.glass, { glass: 1 });
    both(-3, 0, 9, 4, 2, 1, capped(S.low, 1)); both(5, 0, 5, 3, 2, 1, capped(S.low, 1)); both(-10, 0, 16, 2, 3, 2, capped(S.low, 2));
    both(-15, 0, 0, 4, 2, 1, capped(S.low, 1)); both(-12, 0, 4, 1, 4, 2, capped(S.pane, 3)); both(10, 0, 13, 2, 3, 2, capped(S.pane, 2));
  },
  out(m, b, twice) {
    twice((s) => {
      // engines at the ends, solar wings at the sides
      for (const x of [-9, 0, 9]) { b.cyl('#dfe6f7', 1.6, 2.6, 4, x, -2, s * 25, .09, 16, [s * Math.PI / 2, 0, 0]); b.cyl('#8ff0ff', 1.2, 2, .6, x, -2, s * 27.2, 0, 16, [s * Math.PI / 2, 0, 0]); }
      b.beam('#dfe6f7', .4, [s * 17, 6, 0], [s * 24, 9, 0]);
      for (let i = 0; i < 4; i++) b.box(i % 2 ? '#2f5fe0' : '#3a74f5', .4, 7, 7, s * 24, 9, -12 + i * 8, .08, [0, 0, s * -.35]);
    });
  },
});
