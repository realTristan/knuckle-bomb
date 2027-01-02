// Graveyard: the ruined chapel with its bell tower, the mausoleum with a bridge from its roof to the tower,
// a headless angel, crooked stones, open graves and far too many candles
import { AdditiveBlending, CircleGeometry, ConeGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { Plan, Batch, building, rise, mats, hash, YEL, INK } from '../../world/build.js';
import { IRON, WOOD, word, flat, disc, snag, weed } from './kit.js';

// moonstone, moss, violet slate and candle light
const STONE = ['#a2a6c4', '#8a8eb0', '#b6b9d2'], TRIM = '#d9d4e4', SLATE = '#54467e', MOSS = '#5f8a6c', FLAG = '#6e6a8c';
const GLASS = '#c58cff', AMBER = '#ffb347', WAX = '#f3e8cc', DIRT = '#5a4452', PIT = '#1b1028', BONE = '#efe6cf', BRONZE = '#c89445';
// calm walls: one stone, a stray lighter one, and moss only at the foot
const stones = (x, y, z) => { const h = hash(5, x * 31 + y * 7 + z); return y == 0 ? h < .35 ? MOSS : STONE[1] : STONE[h < .1 ? 2 : 0]; };

const paint = (s, x, y, z, c) => { const q = s.cells.get(x + ',' + y + ',' + z); if (q && !q.glass) q.c = c; };

// ---------- the chapel: the tower over its porch, the nave without a roof, the bridge over the road
function chapel() {
  const s = building('graveyard_chapel', -9, 65, 9, 9, 15, STONE[0], GLASS, { band: TRIM, floor: FLAG, open: [['w', 3, 3], ['e', 3, 3], ['s', 3, 3], ['w', 3, 3, 1]] });
  for (const q of [...s.cells.values()]) {
    if (q.y == 15) s.del(q.x, q.y, q.z);
    else if (q.c == YEL || q.c == '#ffd968') q.c = '#c9c2da';
    else if (q.c == STONE[0]) q.c = stones(q.x, q.y, q.z);
  }
  // the first and last flights run the other way: their foot is then where bots look for a way up
  for (const y of [0, 10]) {
    for (let x = -8; x <= -3; x++) for (const z of [66, 67]) { for (let j = 0; j < 4; j++) s.del(x, y + j, z); if (x < -3) s.del(x, y + 4, z); else s.set(x, y + 4, z, FLAG); }
    rise(s, -8, y, 66, 5, 2, 'w', 1, i => i % 2 ? '#c9c2da' : TRIM);
  }
  // pale corner stones, and buttresses that lean on the west face
  for (let y = 0; y < 15; y += 2) for (const [x, z] of [[-9, 65], [-1, 65], [-9, 73], [-1, 73]]) paint(s, x, y, z, TRIM);
  for (const z of [65, 73]) { s.fill(-10, 0, z, 1, 7, 1, (i, j) => j ? STONE[0] : STONE[1]); s.set(-10, 7, z, TRIM, { a: .5, bx: 1 }); }
  // the great door to the north, shut for good, in a pointed stone frame
  for (let x = -7; x <= -3; x++) for (let y = 0; y < 6; y++) {
    const u = Math.abs(x + 5), top = 5 - u;
    if (y <= top) s.set(x, y, 65, y == top || u == 2 ? TRIM : u ? WOOD : '#5e3f3a');
  }
  // the belfry, and a steep slate roof on it
  for (const x of [-9, -1]) for (const z of [65, 73]) s.fill(x, 15, z, 1, 4, 1, TRIM);
  for (let n = 0, y = 19; n < 5; n++) {
    const w = 9 - n * 2, x0 = -9 + n, z0 = 65 + n;
    if (n) { s.fill(x0, y, z0, w, 1, w, SLATE); y++; }
    for (let i = 0; i < w; i++) for (let k = 0; k < w; k++) {
      const slope = i == 0 ? { a: .5, bx: 1 } : i == w - 1 ? { a: .5, bx: -1 } : k == 0 ? { a: .5, bz: 1 } : k == w - 1 ? { a: .5, bz: -1 } : {};
      s.set(x0 + i, y, z0 + k, w == 1 ? TRIM : SLATE, slope);
    }
    y++;
  }
  // a piece of the south face fell out long ago
  for (const [x, y] of [[-6, 11], [-5, 11], [-5, 12], [-4, 11], [-4, 12], [-4, 13], [-3, 12]]) s.del(x, y, 73);

  // the nave: what is left of its walls, tall windows, a door on each side
  const high = { 64: [8, 8, 7, 7, 6, 6, 5, 5, 6, 6, 6, 4, 3], 75: [9, 7, 6, 6, 5, 5, 6, 7, 6, 4, 3, 3, 2] };
  for (const z of [64, 75]) for (let x = 0; x < 13; x++) {
    const h = high[z][x], door = x >= 5 && x <= 7, win = x == 2 || x == 3 || x == 9 || x == 10;
    for (let y = 0; y < h; y++) if (!(door && y < 4) && !(win && y >= 1 && y < (x == 2 || x == 10 ? 4 : 5))) s.set(x, y, z, stones(x, y, z));
  }
  for (const x of [0, 4, 11]) for (const z of [63, 76]) { s.fill(x, 0, z, 1, 3, 1, STONE[1]); s.set(x, 3, z, TRIM, { a: .5, bz: z < 70 ? 1 : -1 }); }
  // the east gable, its arch and the rose window
  for (let z = 64; z <= 75; z++) {
    const h = 7 + Math.min(z - 64, 75 - z) - (z == 66 || z == 67 ? 2 : 0);
    for (let y = 0; y < h; y++) if (!(z >= 68 && z <= 71 && y < 5)) s.set(13, y, z, stones(13, y, z));
    s.set(13, h, z, TRIM);
  }
  for (const [z, y] of [[69, 7], [70, 7], [68, 8], [71, 8], [69, 9], [70, 9]]) s.set(13, y, z, GLASS, { glass: 1 });
  for (const z of [69, 70]) s.set(13, 8, z, AMBER, { glass: 1 });
  for (const z of [68, 71]) { s.set(13, 4, z, TRIM); paint(s, 13, 5, z, TRIM); }
  // an altar, and two pews somebody threw about
  s.fill(9, 0, 65, 3, 1, 1, TRIM);
  s.fill(1, 0, 65, 3, 1, 1, WOOD); s.fill(1, 0, 73, 1, 1, 2, WOOD);

  // the bridge from the mausoleum roof to the tower, on two pairs of legs beside the road
  s.fill(-24, 4, 68, 15, 1, 3, (i, j, k) => k == 1 ? FLAG : i % 2 ? TRIM : STONE[2]);
  for (const x of [-20, -11]) for (const z of [68, 70]) s.fill(x, 0, z, 1, 4, 1, (i, j) => j ? STONE[1] : MOSS);
  for (const [x, z] of [[-19, 68], [-19, 70], [-12, 68], [-12, 70]]) s.set(x, 3, z, STONE[1]);
  return s;
}

// ---------- the mausoleum: the crypt below, a ramp to its roof
function tomb() {
  const s = new Plan('graveyard_tomb');
  for (let x = -35; x <= -25; x++) for (let z = 64; z <= 74; z++) {
    const ex = x == -35 || x == -25, ez = z == 64 || z == 74, corner = ex && ez;
    s.set(x, 4, z, ex || ez ? TRIM : SLATE);
    if (!ex && !ez) continue;
    const door = ez ? x >= -31 && x <= -29 : x == -25 && z >= 68 && z <= 70;
    for (let y = 0; y < 4; y++) if (!(door && y < 3)) s.set(x, y, z, corner || y == 3 ? TRIM : stones(x, y, z));
  }
  // a gable over both fronts
  for (const z of [64, 74]) { s.fill(-33, 5, z, 7, 1, 1, STONE[2]); s.fill(-31, 6, z, 3, 1, 1, TRIM); }
  rise(s, -37, 0, 70, 5, 2, 'n', 1, i => i % 2 ? STONE[2] : TRIM);
  s.fill(-37, 4, 67, 2, 1, 3, STONE[2]); s.fill(-37, 0, 67, 1, 4, 1, STONE[1]);
  // the one who has the best place
  s.fill(-31, 0, 68, 2, 1, 3, (i, j, k) => k == 1 ? SLATE : TRIM);
  return s;
}

export default {
  at: 's', name: 'Graveyard', wave: 8, sign: '#c3a6ff', skin: ['#8e90b4', '#767a9f'], kinds: ['digger', 'ghost'],
  // churchyard wall: iron spikes, and a candle somebody left on every third stretch
  top(b, x, l, n) {
    b.box(TRIM, l, .18, 1, x, 3.06, 0, .03); b.box(IRON, l, .08, .08, x, 3.5, 0, 0);
    for (let i = 0; i < l * 2; i++) { const u = x - l / 2 + .25 + i * .5; b.box(IRON, .07, .6, .07, u, 3.43, 0, 0); b.add(new ConeGeometry(.1, .26, 4), IRON, b.at(u, 3.86, 0)); }
    if (n % 3 == 1) { b.cyl(WAX, .11, .14, .5, x, 3.4, .36, .02, 6); b.ball(AMBER, .09, x, 3.75, .36, 0, 1.7, 5); }
  },
  spawns: [[-39, 50, 'grave'], [-5, 49, 'hole'], [36, 50, 'grave'], [31, 70, 'grave'], [-29, 87, 'hole'], [5, 87, 'grave'], [33, 88, 'gap']],
  crates: [[-33, 66, 5], [-4.5, 69.5, 10], [-27.5, 72, 0], [10, 69.5, 0], [41, 70, 0], [-24, 87, 0]],
  power: [[-32.5, 70, 0], [-28, 69, 5], [-4.5, 69.5, 5], [-15.5, 69.5, 5], [-7, 69, 15], [3, 69.5, 0], [7, 55, 0], [27, 79, 0]],
  players: [[-6, 58], [10, 58], [22, 70], [-22, 79], [2, 80]],
  props: [
    { k: 'bell', x: -4.5, y: 15, z: 69.5 },
    { k: 'barrel', x: -21.5, z: 65 }, { k: 'barrel', x: 23, z: 66 }, { k: 'gas', x: -41.5, z: 70 }, { k: 'gas', x: 16.5, z: 74 },
    { k: 'glass', x: -30.5, y: 1, z: 68.5 }, { k: 'glass', x: 9.5, y: 1, z: 65.5 }, { k: 'glass', x: 25, y: 0, z: 72.5 },
    { k: 'trash', x: -22.5, z: 75 }, { k: 'trash', x: 17, z: 65 }, { k: 'tire', x: 37, z: 66 },
  ],
  plans() { return [chapel(), tomb()]; },

  dress({ b, g, lights, glow, root, r, m, post, hang, odd, lamp }) {
    const soft = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false });
    const wisp = new MeshBasicMaterial({ color: '#9fffd8', transparent: true, opacity: .55, depthWrite: false }), black = new MeshBasicMaterial({ color: INK });
    m.own.push(soft, wisp, black);
    const halos = new Batch();
    let halo = 0;
    // the warm patch a bunch of candles throws on the floor
    const warm = (x, z, rad, y = 0) => {
      const c = new CircleGeometry(rad, 14), n = c.attributes.position.count, col = [];
      for (let i = 0; i < n; i++) col.push(...i ? [0, 0, 0] : [.5, .27, .08]);
      c.rotateX(-Math.PI / 2);
      const P = c.attributes.position, s = halos.p.length / 3;
      for (let i = 0; i < n; i++) { halos.p.push(P.getX(i) + x, y + .09 + (halo % 23) * .0045, P.getZ(i) + z); halos.n.push(0, 1, 0); halos.c.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); }
      for (const v of c.index.array) halos.i.push(s + v);
      halo++;
    };
    const candle = (x, z, y = 0, wax = b, fire = lights) => {
      const h = .16 + r() * .42;
      wax.cyl(WAX, .06, .075, h, x, y + h / 2, z, 0, 5);
      fire.ball(r() < .3 ? '#ffe08a' : AMBER, .065, x, y + h + .09, z, 0, 1.7, 5);
    };
    // n of them between two circles
    const ring = (x, z, n, inner, outer, y = 0, wax = b, fire = lights) => {
      for (let i = 0; i < n; i++) { const a = i * 2.39996 + r(), d = inner + (outer - inner) * Math.sqrt(r()); candle(x + Math.cos(a) * d, z + Math.sin(a) * d, y, wax, fire); }
    };

    // ---------- ground: sour grass, flag paths from the gates, the floors
    flat(g, '#566654', 88, 47, 0, 68.5, .021);
    for (let i = 0; i < 46; i++) { const x = r() * 80 - 40, z = 49 + r() * 39; disc(g, ['#4d5c52', '#657558', '#5f5a62'][i % 3], 1.4 + r() * 2.4, x, z, .022 + i * .00006, 9); }
    const slab = (x, z, w, d, i) => flat(g, ['#77748f', '#6c6985', '#7f7c98'][i % 3], w * .8, d * .82, x, z, .027 + (i % 5) * .0009, (r() - .5) * .16);
    // from the north gate to the arch of the east gable, and along both walks
    for (let i = 0, z = 46; z < 61; z += 1.5, i++) slab(18.5 + (r() - .5) * .5, z, 3.2, 1.2, i);
    for (let i = 0, x = -10; x < 41; x += 2.1, i++) { slab(x, 59.5 + (r() - .5) * .6, 1.4, 2.6, i); slab(x, 79.5 + (r() - .5) * .6, 1.4, 2.6, i + 1); }
    for (let i = 0, x = -41; x < -20; x += 2.1, i++) { slab(x, 59.5 + (r() - .5) * .6, 1.4, 2.6, i); slab(x, 79.5 + (r() - .5) * .6, 1.4, 2.6, i + 2); }
    for (let i = 0, z = 61.5; z < 64; z += 1.4, i++) { slab(6.5, z, 2.8, 1.1, i); slab(-29.5, z, 2.8, 1.1, i + 1); }
    flat(g, '#5b5678', 14, 12, 6.5, 70, .033); flat(g, '#514c6e', 11, 11, -29.5, 69.5, .034); flat(g, '#5b5678', 9, 9, -4.5, 69.5, .035);
    for (let x = 1; x < 13; x += 2) for (let z = 66; z < 75; z += 2) flat(g, '#7b7899', 1.8, 1.8, x + (z % 4) / 4, z, .037 + (x % 4) * .0004);
    // the red carpet, half of it eaten
    flat(g, '#8c3354', 9.5, 2.2, 6, 69.9, .042); flat(g, '#c89445', 9.5, .14, 6, 68.9, .047); flat(g, '#c89445', 9.5, .14, 6, 70.9, .048);
    for (let i = 0; i < 70; i++) { const x = r() * 84 - 42, z = r() < .5 ? 46 + r() * 8 : 84 + r() * 7; if (Math.abs(x + 15) > 4) weed(b, x, z, r, .7 + r() * .6); }

    // ---------- stones: four shapes, none of them straight
    const grave = (x, z, kind, yaw = 0, k = 1) => {
      const tip = (r() - .5) * .3, c = r() < .2 ? '#7f9a86' : STONE[Math.floor(r() * 3)], tall = (.9 + r() * .7) * k, sin = Math.sin(tip), cy = Math.cos(yaw), sy = Math.sin(yaw);
      // a point up the leaning stone
      const at = h => [x - cy * sin * h, Math.cos(tip) * h, z + sy * sin * h];
      const part = (w, h, d, u) => { const [px, py, pz] = at(u); b.box(c, w, h, d, px, py, pz, .045, [0, yaw, tip]); };
      if (kind == 0) { part(.85, tall, .26, tall / 2); b.cyl(c, .425, .425, .26, ...at(tall), .045, 10, [Math.PI / 2, 0, -yaw]); }
      else if (kind == 1) { part(.28, tall * 1.25, .24, tall * .62); part(.95, .28, .22, tall * .88); }
      else if (kind == 2) { part(.62, tall * 1.2, .42, tall * .6); const [px, py, pz] = at(tall * 1.2 + .2); b.add(new ConeGeometry(.46, .42, 4).rotateY(Math.PI / 4), TRIM, b.at(px, py, pz, 0, yaw, tip)); }
      else { part(1, tall * .55, .28, tall * .27); b.box(c, .8, .2, .55, x + cy * .3 + sy * .7, .1, z - sy * .3 + cy * .7, .035, [0, yaw + .7, 0]); }
      part(1.05, .2, .46, .06);
      post(x, z, .42, tall);
    };
    // a plot of them: the mound before each, and now and then a candle or three
    const plot = (x0, x1, z, dx, face) => {
      for (let x = x0; x <= x1; x += dx) {
        if (r() < .12) continue;
        const px = x + (r() - .5) * .9, pz = z + (r() - .5) * .8;
        grave(px, pz, Math.floor(r() * 4), (r() - .5) * .45);
        flat(g, r() < .5 ? '#5c4a56' : '#4f5a48', 1.1, 1.9, px, pz + face * 1.25, .044 + r() * .008, (r() - .5) * .2);
        if (r() < .5) ring(px, pz + face * .55, 1 + Math.floor(r() * 4), 0, .45);
      }
    };
    plot(-34, -24, 47.5, 3.4, 1); plot(-34, -22, 52, 3.4, 1);
    plot(-1, 13, 46.8, 3.5, 1); plot(25, 33, 46.8, 3.4, 1); plot(40, 43, 47, 3, 1); plot(25, 42, 53, 3.4, -1);
    plot(-42, -34, 86.5, 3.6, 1); plot(-24, -22, 89.5, 3, -1); plot(-8, 1, 86.5, 3.2, 1); plot(10, 27, 86.5, 3.4, 1); plot(-7, 14, 90, 3.4, -1); plot(38, 42, 87, 3.4, 1);
    plot(25, 37, 65.5, 4, 1); plot(25, 37, 75, 4, -1);

    // ---------- the fresh graves: pits with planks, heaps, the digger's things
    const heap = (x, z, s) => { b.ball(DIRT, 1.1 * s, x, 0, z, .05, .55, 9); b.ball('#6b5060', .7 * s, x + .6 * s, 0, z + .4 * s, .04, .7, 8); };
    const pit = (x, z, yaw) => {
      flat(g, '#6b5060', 2, 3.2, x, z, .06, yaw); flat(g, PIT, 1.4, 2.6, x, z, .068, yaw);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const u of [-.86, .86]) b.box(WOOD, .24, .12, 2.9, x + c * u, .08, z - s * u, .03, yaw);
      heap(x + c * 2, z - s * 2, .85);
      post(x + c * 2.1, z - s * 2.1, .8, .6);
    };
    pit(27.5, 69.5, .12); pit(36, 72, -.3); pit(-38, 89, 1.5); pit(20, 89.5, 1.65);
    // an open coffin leaning on its heap, its tenant sitting beside it with a mug
    b.box(WOOD, 1, .3, 2.3, 33.6, .5, 74.3, .05, [0, .5, .5]); b.box('#8c3354', .7, .06, 1.9, 33.5, .68, 74.3, 0, [0, .5, .5]);
    const skeleton = (x, z, yaw) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v];
      for (const u of [-.22, .22]) { b.beam(BONE, .08, at(u, .5, 0), at(u, .55, .75), .03, 5); b.beam(BONE, .07, at(u, .55, .75), at(u * 1.3, .08, 1.05), .03, 5); b.box(BONE, .18, .12, .32, ...at(u * 1.3, .07, 1.17), .025, yaw); }
      b.beam(BONE, .09, at(0, .5, 0), at(0, 1.3, -.08), .03, 5);
      for (let i = 0; i < 3; i++) b.box(BONE, .6 - i * .06, .08, .34, ...at(0, 1.18 - i * .19, -.04), .03, yaw);
      b.ball(BONE, .3, ...at(0, 1.68, -.05), .04, 1, 9);
      for (const u of [-.11, .11]) b.ball(INK, .07, ...at(u, 1.72, .22), 0, 1.2, 6);
      b.beam(BONE, .06, at(-.32, 1.2, 0), at(-.5, .35, .15), .025, 5); b.beam(BONE, .06, at(.32, 1.2, 0), at(.55, .9, .45), .025, 5); b.beam(BONE, .06, at(.55, .9, .45), at(.25, 1.2, .6), .025, 5);
      b.cyl('#ee2f78', .16, .14, .3, ...at(.22, 1.3, .65), .03, 8);
    };
    b.box(STONE[1], 1.1, .5, .8, 34.9, .25, 75.9, .05); skeleton(34.9, 75.7, Math.PI - .4); post(34.9, 75.6, .7, 1.4);
    // shovel stuck in a heap, a barrow, a lantern
    const shovel = (x, z, lean) => { b.beam(WOOD, .06, [x, .3, z], [x + lean, 1.9, z], .03, 5); b.box(WOOD, .34, .09, .09, x + lean, 1.92, z, .02); b.box(IRON, .4, .55, .07, x - lean * .1, .4, z, .03, [0, 0, -lean * .6]); };
    shovel(29.7, 69.2, .45); shovel(-38.6, 87.4, -.3);
    b.box('#5f8a6c', 1.4, .55, .9, 23.5, .75, 73.6, .05, [0, .3, .1]); b.ball(DIRT, .5, 23.5, 1, 73.6, .03, .6, 7); b.cyl(INK, .36, .36, .18, 24.4, .36, 73.9, .03, 10, [Math.PI / 2, -.3, 0]);
    for (const v of [-.35, .35]) b.beam(WOOD, .06, [24.1, .6, 73.8 + v], [22.2, .75, 73.2 + v], .02, 5);
    post(23.4, 73.6, .7, 1.1);
    const lantern = (x, y, z) => { b.box(IRON, .34, .08, .34, x, y + .04, z, .02); b.cyl(IRON, .02, .26, .2, x, y + .55, z, .02, 4); lights.box(AMBER, .22, .34, .22, x, y + .26, z, 0); warm(x, z, 1.8, y); };
    lantern(29, 0, 71.6); lantern(-37, 0, 88);

    // ---------- the iron fence, in pieces
    const fence = (x0, x1, z) => {
      for (let x = x0, i = 0; x <= x1 + .01; x += .5, i++) {
        const end = i % 6 == 0, h = end ? 2 : 1.6 + (hash(9, i + z * 7) < .12 ? -.5 : 0), lean = hash(10, i + z * 3) < .08 ? .2 : 0;
        b.box(IRON, end ? .14 : .07, h, end ? .14 : .07, x, h / 2, z, 0, [0, 0, lean]);
        b.add(new ConeGeometry(end ? .14 : .09, .26, 4), end ? TRIM : IRON, b.at(x - Math.sin(lean) * h / 2, h + .1, z, 0, 0, lean));
        if (i % 2 == 0) post(x, z, .3, 1.6);
      }
      for (const y of [.35, 1.35]) b.box(IRON, x1 - x0, .09, .09, (x0 + x1) / 2, y, z, .02);
    };
    fence(-36, -31, 55); fence(-26, -22, 55); fence(25, 31, 55.4); fence(35, 38.5, 55.4);
    fence(-37, -33, 83.6); fence(-25, -21.5, 83.6); fence(-7, -2, 83.8); fence(9, 14, 83.8); fence(22, 28, 83.8); fence(35, 40, 83.8);

    // ---------- the angel who lost her head
    const AX = 3, AZ = 51.5;
    disc(g, '#8a87a6', 3.3, AX, AZ, .055, 20); disc(g, '#6e6a8c', 2.7, AX, AZ, .062, 20);
    b.box(STONE[1], 3, .6, 3, AX, .3, AZ, .07); b.box(TRIM, 2.3, .3, 2.3, AX, .75, AZ, .05); b.box(STONE[0], 1.8, 1.6, 1.8, AX, 1.7, AZ, .06); b.box(TRIM, 2.2, .3, 2.2, AX, 2.65, AZ, .05);
    post(AX, AZ, 1.6, 2.8); post(AX, AZ, .8, 4.4, 2.8);
    b.cyl(TRIM, .5, 1.05, 2.5, AX, 4.05, AZ, .07, 12); b.cyl(TRIM, .62, .5, 1.1, AX, 5.85, AZ, .06, 12); b.ball(TRIM, .66, AX, 6.35, AZ, .05, .55, 10);
    b.cyl(STONE[1], .19, .22, .36, AX, 6.8, AZ, .04, 8); b.ball(PIT, .15, AX, 6.99, AZ, 0, .35, 7);
    for (const s of [-1, 1]) {
      // arms held to pray
      b.beam(TRIM, .17, [AX + s * .6, 6.1, AZ], [AX + s * .6, 5.2, AZ - .45], .04, 7); b.beam(TRIM, .14, [AX + s * .6, 5.2, AZ - .45], [AX + s * .08, 5.6, AZ - .75], .04, 7);
      // a wing: a bone along the top and feathers hanging from it
      const top = [[.35, 5.9], [1.4, 7.7], [2.5, 8.3], [3.4, 7.7]];
      for (let i = 1; i < top.length; i++) b.beam(TRIM, .2 - i * .03, [AX + s * top[i - 1][0], top[i - 1][1], AZ + .5], [AX + s * top[i][0], top[i][1], AZ + .5], .05, 7);
      // long ones below, a row of short ones over their roots
      const feather = (u, y, l, w, turn, v, c) => b.add(new SphereGeometry(1, 8, 6).scale(w, l / 2, .09), c, b.at(AX + s * u + s * Math.sin(turn) * l / 2, y - Math.cos(turn) * l / 2, AZ + v, 0, 0, s * turn), .035);
      [[.6, 6.3, 1.5], [1, 6.9, 2.2], [1.45, 7.5, 2.7], [1.95, 7.95, 3], [2.5, 8.2, 3], [3, 8.05, 2.7], [3.35, 7.75, 2.2]].forEach(([u, y, l], i) => feather(u, y, l, .27, .05 + i * i * .021, .5 + i % 2 * .05, i % 2 ? STONE[2] : TRIM));
      [[.7, 6.4], [1.15, 7.2], [1.7, 7.8], [2.3, 8.2], [2.9, 8.15]].forEach(([u, y], i) => { for (const v of [.4, .62]) feather(u, y, 1.15, .3, .2 + i * .1, v, TRIM); });
    }
    b.cyl(INK, .02, .02, .1, AX, 5.6, AZ - .8, 0, 4); b.ball('#e0525f', .16, AX, 5.68, AZ - .8, .02, 1, 7);
    // her head, where it came down, and who mourns it
    b.ball(TRIM, .52, 6.4, .45, 53.3, .06, 1.05, 12); b.ball(STONE[1], .54, 6.48, .58, 53.22, .03, .75, 10);
    for (const u of [-.17, .17]) b.ball(INK, .07, 6.35 + u, .5, 53.78, 0, .35, 6);
    post(6.4, 53.3, .55, .9);
    ring(6.4, 53.4, 14, .75, 1.25); warm(6.4, 53.4, 2.2);
    ring(AX, AZ, 70, 1.75, 3); warm(AX, AZ, 5.2);
    for (const u of [-1.2, -.7, .7, 1.2]) for (const v of [-1.2, 1.2]) candle(AX + u, AZ + v, .9);
    for (const u of [-.9, -.45, 0, .45, .9]) candle(AX + u, AZ - 1, 2.8);

    // ---------- inside the chapel: the big bell that came down, and who stood under it
    const bx = 9.6, bz = 72.4;
    // lying on its side: u runs from the mouth to the crown
    const bell = (top, bot, h, u, c = BRONZE) => b.cyl(c, top, bot, h, bx + u, 1.4, bz, .06, 16, [0, 0, -Math.PI / 2]);
    bell(1.25, 1.5, .5, -.8, '#a8743a'); bell(1.05, 1.25, .8, -.15); bell(.85, 1.05, .8, .65); bell(.5, .85, .35, 1.2); bell(.25, .25, .4, 1.55, '#a8743a');
    bell(1.58, 1.58, .16, -1.08, '#e0b060'); bell(1.3, 1.3, .02, -1.17, '#33200f');
    for (const s of [-.35, .35]) { b.beam('#4f6a8a', .2, [bx - 1.2, .55, bz + s], [bx - 2.5, .2, bz + s * 1.6], .04, 7); b.box('#7a4a36', .3, .6, .36, bx - 2.72, .3, bz + s * 1.75, .045, [0, 0, .2]); }
    for (const s of [-1, 1]) post(bx + s * .7, bz, 1.3, 2.8);
    ring(10.5, 66.6, 22, .1, 1.4); warm(10.5, 66.5, 3);
    const altar = new Batch(), flames = new Batch();
    for (let i = 0; i < 12; i++) candle(9.15 + i * .24, 65.35 + (i % 3) * .22, 1, altar, flames);
    hang(altar.mesh(mats.decor), [[9, 0, 65], [11, 0, 65]]); hang(flames.mesh(glow), [[9, 0, 65], [11, 0, 65]]);
    ring(1.3, 69, 9, .1, .5); ring(-7, 72, 11, .1, .7); warm(-7, 72, 1.8);
    // the iron on the great door, and what people leave in front of it
    const iron = new Batch();
    for (const y of [.8, 2.6]) for (const u of [-1, 1]) { iron.box(INK, 1.15, .16, .08, -4.5 + u * .85, y, 64.94, .02); for (let i = 0; i < 3; i++) iron.box(BRONZE, .09, .09, .06, -4.5 + u * (.45 + i * .4), y, 64.88, 0); }
    for (const x of [-4.8, -4.2]) { iron.cyl(BRONZE, .2, .2, .06, x, 1.8, 64.93, .025, 10, [Math.PI / 2, 0, 0]); iron.cyl(INK, .11, .11, .08, x, 1.8, 64.92, 0, 8, [Math.PI / 2, 0, 0]); }
    hang(iron.mesh(mats.decor), [[-6, 1, 65], [-4, 1, 65]]);
    for (const x of [-6.6, -2.4]) { ring(x, 64.4, 8, 0, .4); warm(x, 64.3, 1.8); }
    // candles up in the tower, for whoever rings
    const up = new Batch(), upf = new Batch();
    for (const [x, z] of [[-7.4, 72.4], [-1.9, 72.4], [-7.4, 66.6]]) ring(x, z, 6, 0, .4, 15, up, upf);
    hang(up.mesh(mats.decor), [[-7, 14, 72], [-2, 14, 72]]); hang(upf.mesh(glow), [[-7, 14, 72], [-2, 14, 72]]);
    // two coils of rope down from the bell beam
    const rig = new Batch();
    rig.beam(WOOD, .16, [-8, 18.5, 69.5], [-1, 18.5, 69.5], .05, 6); rig.rope(WAX, .04, [-4.5, 18.4, 69.5], [-4.5, 16, 69.5], 0, 3); rig.rope(WAX, .035, [-2.5, 18.4, 69.5], [-.5, 13, 72], 1.4, 8);
    hang(rig.mesh(mats.decor, true), [[-9, 18, 68], [-1, 18, 70]]);

    // ---------- the clock, stopped at twelve, and the cross on the roof
    const clock = (x, y, z, yaw, hold) => {
      const c = new Batch(), face = new Batch();
      c.cyl(SLATE, 1.75, 1.75, .18, 0, 0, 0, .07, 20, [Math.PI / 2, 0, 0]);
      face.cyl('#ffe9b0', 1.45, 1.45, .08, 0, 0, .1, 0, 20, [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 12; i++) c.box(INK, .1, .26, .06, Math.sin(i * .5236) * 1.18, Math.cos(i * .5236) * 1.18, .17, 0, [0, 0, -i * .5236]);
      c.box(INK, .15, .95, .06, 0, .4, .2, 0); c.box(INK, .13, .7, .06, .08, .28, .24, 0, [0, 0, -.25]); c.cyl(INK, .14, .14, .12, 0, 0, .24, 0, 8, [Math.PI / 2, 0, 0]);
      const o = new Group();
      o.position.set(x, y, z); o.rotation.y = yaw; o.add(c.mesh(mats.decor, true), face.mesh(glow));
      hang(o, hold);
    };
    clock(-4.5, 12.4, 64.9, Math.PI, [[-7, 12, 65], [-5, 14, 65], [-2, 12, 65]]);
    clock(-9.1, 12.4, 69.5, -Math.PI / 2, [[-9, 12, 66], [-9, 14, 70], [-9, 12, 72]]);
    const cross = new Batch();
    cross.box(BRONZE, .26, 2.8, .26, -4.5, 29.3, 69.5, .06); cross.box(BRONZE, 1.6, .26, .26, -4.5, 29.9, 69.5, .06, [0, 0, .22]); cross.ball(BRONZE, .3, -4.5, 28.1, 69.5, .05, 1, 8);
    hang(cross.mesh(mats.decor, true), [[-5, 27, 69]]);
    // ivy up the corners and along the nave
    const ivy = (x, y, z, n, along, hold) => {
      const v = new Batch();
      for (let i = 0; i < n; i++) v.ball(i % 3 ? MOSS : '#4d7358', .2 + r() * .22, x + (along == 'x' ? r() * 1.8 - .9 : 0), y - i * .34 - r() * .2, z + (along == 'z' ? r() * 1.8 - .9 : 0), .03, .8, 6);
      hang(v.mesh(mats.decor, true), hold);
    };
    ivy(-7.6, 8.6, 64.95, 14, 'x', [[-8, 4, 65], [-8, 8, 65]]); ivy(-9.05, 13, 72, 12, 'z', [[-9, 9, 73], [-9, 12, 73]]);
    ivy(1, 7.6, 63.95, 10, 'x', [[0, 4, 64], [1, 6, 64]]); ivy(14.05, 8, 66, 13, 'z', [[13, 3, 65], [13, 6, 66]]);

    // ---------- the mausoleum: columns at its doors, urns, R.I.P. and the crypt
    for (const [z, d] of [[63.55, -1], [74.45, 1]]) for (const x of [-32, -28]) {
      b.box(TRIM, .9, .24, .9, x, .12, z, .04); b.cyl(TRIM, .28, .34, 2.8, x, 1.64, z, .05, 10); b.box(TRIM, .86, .28, .86, x, 3.18, z, .04);
      post(x, z, .4, 3.2);
      ring(x + .2, z + d * .85, 7, 0, .45);
    }
    warm(-30, 62.6, 2.8); warm(-30, 75.6, 2.8);
    const rip = new Batch(), ripf = new Batch(), sign = new Group();
    word(ripf, ripf, 'RIP', 0, 0, .19, '#ffd76a');
    rip.box('#2a2040', 2.1, .92, .16, 0, 0, 0, .05);
    sign.position.set(-29.5, 4.05, 63.84); sign.rotation.y = Math.PI;
    sign.add(rip.mesh(mats.decor, true), odd(ripf.mesh(glow), 31));
    hang(sign, [[-31, 3, 64], [-29, 3, 64], [-30, 4, 64]]);
    const urns = new Batch(), urnf = new Batch();
    for (const x of [-34.5, -24.5]) for (const z of [64.5, 74.5]) { urns.cyl(SLATE, .4, .2, .7, x, 5.35, z, .05, 8); urnf.add(new ConeGeometry(.26, .7, 6), '#8dffc8', urnf.at(x, 6.05, z)); urnf.add(new ConeGeometry(.15, .45, 6), '#e4fff0', urnf.at(x + .08, 5.95, z - .12)); }
    for (let i = 0; i < 11; i++) { candle(-33.6 + i * .25, 73.1 - r() * .3, 5, urns, urnf); candle(-33.9 + r() * .4, 66.5 + i * .33, 5, urns, urnf); }
    hang(urns.mesh(mats.decor, true), [[-35, 4, 64], [-25, 4, 74]]); hang(urnf.mesh(glow), [[-35, 4, 64], [-25, 4, 74]]);
    for (const [x, z] of [[-33.4, 65.6], [-26.6, 65.6], [-33.4, 72.4], [-26.6, 72.4]]) { ring(x, z, 10, 0, .6); warm(x, z, 2); }
    // skulls in the corner, as they are in a crypt
    for (const [x, y, z] of [[-33.4, .2, 66.8], [-33.5, .2, 67.4], [-33.3, .2, 68], [-33.45, .55, 67.1], [-33.4, .55, 67.7], [-33.5, .9, 67.4]]) { b.ball(BONE, .24, x, y, z, .035, 1, 8); b.box(BONE, .2, .14, .24, x + .1, y - .18, z, .025); for (const v of [-.08, .08]) b.ball(INK, .055, x + .2, y + .03, z + v, 0, 1.2, 5); }

    // ---------- dead trees and their crows
    const crow = (x, y, z, yaw = r() * 6.3) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      b.ball(INK, .24, x, y + .22, z, 0, .85, 7); b.ball(INK, .15, x + s * .2, y + .46, z + c * .2, 0, 1, 6);
      b.beam('#ffcb1f', .04, [x + s * .3, y + .46, z + c * .3], [x + s * .5, y + .42, z + c * .5], 0, 4); b.beam(INK, .07, [x - s * .15, y + .22, z - c * .15], [x - s * .55, y + .3, z - c * .55], 0, 4);
    };
    for (const [x, z, h] of [[-41.5, 54, 9], [-20.6, 49, 7], [-9, 53, 8.5], [41.5, 53.5, 9], [22.8, 49.5, 7], [-20.8, 86, 8], [-42, 90, 7], [18, 86, 9.5], [41.5, 90, 8], [40.5, 74, 7.5]]) { snag(b, x, z, h, r, .07); post(x, z, h * .06, h * .6); }
    // a sawn branch for them to sit on
    for (const [x, z, y] of [[-9, 53, 5], [18, 86, 5.6], [-41.5, 54, 5.2]]) { b.beam('#5c4660', .14, [x, y - .8, z], [x + 2, y, z], .04, 6); crow(x + 1.9, y, z, 1.4); crow(x + 1.2, y - .36, z, -1.2); }
    crow(-22, 5, 68.4, 3); crow(-13, 5, 70.4, .3); crow(AX + 3.4, 7.85, AZ + .5, -1.4); crow(1, 8, 64.5, 3); crow(-30.5, 7, 64.5, 2.6); crow(-36, 2.2, 55, 2);

    // ---------- lamps along the road
    for (const l of [[-19.8, 54, 0, 0], [-10.4, 60, Math.PI, 1], [-19.8, 81, 0, 0], [-10.4, 87, Math.PI, 0], [23.4, 63.6, -1.57, 0]]) lamp(...l, b);

    // ---------- what moves: crows round the spire, and lights that should not be there
    const body = new Batch().ball('#fff', .3, 0, 0, 0, 0, .7, 7).ball('#fff', .18, 0, .08, .32, 0, 1, 6).mesh(black).geometry;
    const wing = new Batch().box('#fff', 1, .05, .36, .55, 0, 0, 0).mesh(black).geometry;
    const birds = Array.from({ length: 6 }, (_, i) => {
      const o = new Group(), l = new Mesh(wing, black), q = new Mesh(wing, black);
      q.scale.x = -1;
      o.add(new Mesh(body, black), l, q);
      root.add(o);
      return { o, l, q, a: i * 1.9, r: 6.5 + i % 3 * 2.2, y: 22 + i * 1.3, v: .32 + i % 2 * .12 };
    });
    const puff = new Batch().ball('#fff', .2, 0, 0, 0, 0, 1, 8).ball('#fff', .12, .08, -.27, 0, 0, 1, 7).ball('#fff', .07, -.02, -.46, 0, 0, 1, 6).ball('#fff', .04, -.1, -.6, 0, 0, 1, 5).mesh(wisp).geometry;
    const souls = [[29, 70], [36, 72], [-29, 49], [6, 88], [-38, 86], [9, 68]].map(([x, z], i) => { const o = new Mesh(puff, wisp); root.add(o); return { o, x, z, a: i * 2.1 }; });

    const flicker = halos.mesh(soft);
    flicker.geometry.setAttribute('color', new Float32BufferAttribute(halos.c, 3));
    root.add(flicker);
    return t => {
      // candle light never holds still
      soft.opacity = .85 + Math.sin(t * 9) * .08 + Math.sin(t * 23) * .06;
      for (const q of birds) {
        const a = q.a + t * q.v, flap = Math.sin(t * 8 + q.a) * .7;
        q.o.position.set(-4.5 + Math.cos(a) * q.r, q.y + Math.sin(t * .8 + q.a), 69.5 + Math.sin(a) * q.r);
        q.o.rotation.y = -a;
        q.l.rotation.z = flap; q.q.rotation.z = -flap;
      }
      for (const q of souls) q.o.position.set(q.x + Math.sin(t * .4 + q.a) * 1.6, 1.7 + Math.sin(t * 1.3 + q.a) * .35, q.z + Math.cos(t * .31 + q.a) * 1.4);
    };
  },
};
