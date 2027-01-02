// Volcano lab: a secret base in a crater. Labs, towers, catwalks and a crown round the drill in the middle.
// By the clock of the match the lava comes up in two steps, takes the lower floors for a while and sinks again.
import * as THREE from 'three';
import { G, V, rng } from '../core.ts';
import {
  Plan,
  Batch,
  building,
  rise,
  pad,
  newMap,
  fix,
  spot,
  mats,
  INK,
  YEL,
  CREAM,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { dress } from './dress.ts';
import { arena } from '../world/duel.ts';

export const SCULPTS = ['studiolab', 'zpower', 'mapsa'];

const SKY = ['#3a1440', '#ff8a5c', '#ffb080', 2.4],
  HEMI = ['#ffe6d8', '#a85a62', 1.75];
const ROCK = ['#5a3b55', '#6a4660', '#4d3249'],
  STEEL = ['#8b97b8', '#99a5c5'],
  GREEN = '#7dffb0',
  ORANGE = '#ff7a3d';
const grate = (i, j, k) => ((i + k) & 1 ? STEEL[0] : STEEL[1]);
const walk = (i, j, k) => ((i + k) % 4 == 0 ? YEL : STEEL[(i + k) & 1]);

// ---------- the lava, by the clock of the match: [second, height], over and over ----------
const CYCLE = 80,
  DRY = -0.4,
  LOW = 1.5,
  HIGH = 6.5,
  WARNS = [
    [30, 35],
    [47, 52],
  ];
const TIDE = [
  [0, DRY],
  [35, DRY],
  [39, LOW],
  [52, LOW],
  [58, HIGH],
  [68, HIGH],
  [76, DRY],
  [CYCLE, DRY],
];
function level(t) {
  const s = ((t % CYCLE) + CYCLE) % CYCLE;
  let i = 1;
  while (TIDE[i][0] < s) {
    i++;
  }
  const [a, y] = TIDE[i - 1],
    [e, z] = TIDE[i];
  return y + ((z - y) * (s - a)) / (e - a || 1);
}
// the pit round the drill always burns
const pit = (x, y, z) => y < 0.6 && Math.abs(x) < 5 && Math.abs(z) < 5;

// one quarter of something, also turned and mirrored into the others. signs: pairs of [sx, sz]
const HALVES = [
    [1, 1],
    [-1, -1],
  ],
  QUARTERS = [...HALVES, [-1, 1], [1, -1]];
function copy(to, from, signs, swap = {}) {
  for (const [sx, sz] of signs) {
    for (const q of from.cells.values()) {
      to.set(sx > 0 ? q.x : -1 - q.x, q.y, sz > 0 ? q.z : -1 - q.z, (sx < 0 && swap[q.c]) || q.c, {
        glass: q.glass,
        a: q.a,
        bx: q.bx * sx,
        bz: q.bz * sz,
      });
    }
  }
  return to;
}
const slab = (s, x0, x1, y, z0, z1, c = walk) => s.fill(x0, y, z0, x1 - x0, 1, z1 - z0, c);

// the vats of goo, at the foot of the crater. One side: the other is the same turned round
const TANKS = [
  [-30, -24],
  [-30, 22],
];

// ---------- things that never break ----------
// a steel leg from y0 up to h. The blocks that lie round it hold on to it
function leg(m, b, legs, x, z, h, y0 = 0) {
  fix(m, x, y0, z, 1, h - y0, 1);
  legs.push([x, z, y0, h]);
  for (let y = y0; y < h; y++) {
    b.thing('mapsa_strut', x + 0.5, y, z + 0.5);
  }
  for (let y = y0 + 1; y < h; y += 3) {
    b.thing('mapsa_strut_band', x + 0.5, y, z + 0.5);
  }
}
function drill(m, b) {
  fix(m, -1, 0, -1, 2, 14, 2);
  b.thing('studiolab_drill', 0, 0, 0).thing('studiolab_drillhead', 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.785;
    b.beam(INK, 0.18, [Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.5], [Math.cos(a) * 1.5, 13.6, Math.sin(a) * 1.5], 0);
  }
  // the rim of the pit
  for (let i = -5; i < 5; i++) {
    for (const [x, z, w, d] of [
      [i + 0.5, 5.15, 1, 0.3],
      [i + 0.5, -5.15, 1, 0.3],
      [5.15, i + 0.5, 0.3, 1],
      [-5.15, i + 0.5, 0.3, 1],
    ]) {
      b.box(i & 1 ? INK : YEL, w, 0.28, d, x, 0.14, z, 0);
    }
  }
}
function pipe(b, c, r, a, e) {
  b.beam(c, r, a, e, 0.05, 10);
  const d = [0, 1, 2].map((i) => e[i] - a[i]),
    // the collar looks along the pipe
    turn: [number, number, number] = d[1] ? [Math.PI / 2, 0, 0] : [0, d[0] ? Math.PI / 2 : 0, 0];
  for (const p of [a, e]) {
    b.thing('zpower_flange', p[0], p[1], p[2], turn, r * 2.7, c);
  }
}
// the crater round it all: only to look at. clear: [x, z] of what stands at its foot, where the rock draws back
function crater(b, R, clear = []) {
  const r = rng(52),
    room = (x, z, most) => Math.max(1, Math.min(most, ...clear.map(([u, w]) => Math.hypot(x - u, z - w) - 2.2)));
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283,
      d = R + 6 + r() * 5,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      H = 14 + r() * 16;
    b.cyl(ROCK[i % 3], room(x, z, 1.5 + r() * 3), room(x, z, 8 + r() * 4), H, x, H / 2 - 2, z, 0.2, 7);
    if (i % 3 == 0) {
      const wide = 0.5 + r() * 0.4; // a stream of lava down the side, not where the rock drew back
      if (room(x, z, 9) > 8) {
        b.beam('#ff9a2e', wide, [x * 0.93, H * 0.6, z * 0.93], [x * 0.82, 0, z * 0.82], 0, 5);
      }
    }
    const u = Math.cos(a + 0.1) * (d - 4),
      w = Math.sin(a + 0.1) * (d - 4);
    b.thing('shared_rock1', u, -0.6, w, r() * 6.283, room(u, w, 3 + r() * 3), ROCK[(i + 1) % 3]);
  }
}
function pool(m, x, z, w, d, y) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), G.world.env.lava.material);
  o.rotation.x = -Math.PI / 2;
  o.position.set(x, y, z);
  m.root.add(o);
  return o;
}

export function match() {
  const m = newMap('volcano', 32, 32, WAIT),
    b = new Batch(),
    g = new Batch(),
    legs = [];
  // dusk: how much more light from all round the weather's night leaves, as half of it is under a roof
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, without: ['lava'], dusk: 1.8 });
  m.hazard = (x, y, z, t) =>
    pit(x, y, z) || (t !== undefined && G.mode != 'menu' && y < level(t) - 0.2) ? 'magma' : '';
  // for the bots: how high they have to be, now or in a moment
  m.flood = () => {
    const h = Math.max(level(G.time), level(G.time + 6));
    return h > 0 ? h : 0;
  };

  // ---------- level one: a ring walk round the pit, at 5
  const ring = new Plan('ring'),
    half = new Plan('');
  slab(half, -15, 15, 4, -15, -9);
  slab(half, -15, -9, 4, -9, 9);
  copy(ring, half, HALVES);

  // ---------- the labs, west and east: two floors and the roof at 10
  const glass = '#8ff0ff',
    lab = building('', -28, -7, 10, 14, 10, '#e4e9f5', glass, {
      floor: '#aab6d4',
      band: '#7c3df0',
      open: [
        ['e', 5, 4],
        ['w', 5, 4],
        ['s', 4, 3],
        ['e', 6, 2, 1],
      ],
    });
  // tanks with something green in them, benches and screens
  lab.fill(-27, 0, 2, 2, 3, 2, (i, j) => (j == 2 ? '#647493' : GREEN), { glass: 1 });
  lab.fill(-22, 0, -4, 1, 1, 3, '#647493');
  lab.fill(-27, 5, -3, 2, 2, 2, GREEN, { glass: 1 });
  lab.fill(-21, 5, 2, 1, 1, 2, '#2c3560');
  lab.set(-21, 6, 2, CYAN, { glass: 1 });
  const labW = copy(new Plan('labW'), lab, [[1, 1]]),
    labE = copy(new Plan('labE'), lab, [[-1, -1]], { '#7c3df0': ORANGE });
  // the way over from the ring
  const halfWay = new Plan('');
  slab(halfWay, -18, -15, 4, -1, 1);
  const ways = copy(new Plan('ways'), halfWay, HALVES);

  // ---------- four towers in the corners, floors at 5 and 10, ramps inside
  const tower = new Plan('');
  slab(tower, 20, 28, 9, 20, 28);
  slab(tower, 20, 28, 4, 26, 28);
  slab(tower, 26, 28, 4, 21, 26);
  for (let x = 26; x < 28; x++) {
    for (let z = 22; z < 26; z++) {
      tower.del(x, 9, z);
    }
  }
  rise(tower, 20, 0, 21, 5, 2, 's', 1, () => ORANGE, 5);
  rise(tower, 26, 5, 21, 5, 2, 'n', 1, () => ORANGE, 0);
  const towers = QUARTERS.map((q, i) => copy(new Plan('tower' + i), tower, [q]));
  for (const [sx, sz] of QUARTERS) {
    for (const [x, z] of [
      [20, 20],
      [27, 20],
      [20, 27],
      [27, 27],
    ]) {
      leg(m, b, legs, sx > 0 ? x : -1 - x, sz > 0 ? z : -1 - z, 9);
    }
  }

  // ---------- level two, at 10: the middle, two platforms and catwalks all round
  const deck = new Plan(''),
    inner = new Plan(''),
    outer = new Plan('');
  slab(deck, -5, 5, 9, -22, -14, grate);
  // in to the middle from the labs and the platforms, out to the towers from both
  slab(inner, -18, -5, 9, -1, 1);
  slab(inner, -1, 1, 9, -14, -5);
  slab(outer, -24, -22, 9, 7, 20);
  slab(outer, 5, 20, 9, -22, -20);
  const decks = copy(new Plan('decks'), deck, HALVES),
    cats = copy(copy(new Plan('catwalks'), inner, HALVES), outer, QUARTERS);
  const middle = new Plan('middle');
  slab(middle, -5, 5, 9, -5, 5, grate);
  for (const [sx, sz] of HALVES) {
    for (const [x, z] of [
      [-5, -22],
      [4, -22],
      [-5, -15],
      [4, -15],
    ]) {
      leg(m, b, legs, sx > 0 ? x : -1 - x, sz > 0 ? z : -1 - z, 9);
    }
  }

  // ---------- level three: a crown round the top of the drill, at 15, and a ramp up to it
  const crown = new Plan('crown');
  slab(crown, -4, 3, 14, -4, 4, (i, j, k) => ((i + k) % 2 ? YEL : STEEL[0]));
  rise(crown, 3, 10, -4, 5, 2, 's', 1, () => ORANGE, 0);

  // ---------- from the floor to the ring, and from the ring to level two
  const up = new Plan('');
  rise(up, 7, 0, -20, 5, 3, 's', 1, () => ORANGE, 5);
  rise(up, -13, 5, 1, 5, 2, 'n', 1, () => ORANGE, 0);
  const ramps = copy(new Plan('ramps'), up, HALVES);

  // cover on the floor: rock heaps and drums
  const rocks = new Plan(''),
    heap = (x, z) =>
      rocks.fill(x, 0, z, 3, 2, 3, (i, j, k) => (j && (i == 2 || k == 0) ? null : ROCK[(i + j * 2 + k) % 3]));
  heap(-18, -27);
  heap(-3, -28);
  heap(-28, -14);
  heap(-19, 12);
  heap(-9, 24);
  rocks.fill(-17, 0, -5, 2, 2, 2, (i, j) => (j ? YEL : '#d9604f'));
  rocks.fill(-4, 0, -12, 3, 1, 1, '#647493');
  const cover = copy(new Plan('rocks'), rocks, HALVES);

  m.plans = [ring, labW, labE, ways, ...towers, decks, cats, middle, crown, ramps, cover];
  for (const s of [1, -1]) {
    for (const [x, z] of [
      [-12, -12],
      [-12, 0],
      [-12, 11],
      [0, -12],
    ]) {
      leg(m, b, legs, s > 0 ? x : -1 - x, s > 0 ? z : -1 - z, 4);
    }
  }
  // under the long catwalks
  for (const [sx, sz] of QUARTERS) {
    for (const [x, z] of [
      [-24, 13],
      [12, -21],
    ]) {
      leg(m, b, legs, sx > 0 ? x : -1 - x, sz > 0 ? z : -1 - z, 9);
    }
  }
  drill(m, b);
  m.posts.push({ x: 0, z: 0, r: 0.9, y: 15, h: 17 }); // the tip of the drill stands out of the crown
  for (const x of [-1, 0]) {
    for (const z of [-1, 0]) {
      legs.push([x, z, 0, 14]);
    }
  }
  // no block may sit where a leg is, or it would take its place
  for (const p of m.plans) {
    for (const [x, z, y0, h] of legs) {
      for (let y = y0; y < h; y++) {
        p.del(x, y, z);
      }
    }
  }

  // ---------- pads, pipes, the ground
  for (const s of [1, -1]) {
    pad(b, m, s * -16, 0, s * -14, 25);
    pad(b, m, 0, 0, s * -24, 25);
  }
  for (const s of [1, -1]) {
    pipe(b, '#23a99b', 0.35, [s * -14.4, 3.6, -14.4], [s * -14.4, 3.6, 14.4]);
    pipe(b, ORANGE, 0.28, [-14.4, 3.2, s * -14.4], [14.4, 3.2, s * -14.4]);
    pipe(b, '#23a99b', 0.8, [s * 33.5, 3, -30], [s * 33.5, 3, 30]);
    pipe(b, '#647493', 0.6, [-30, 5.5, s * 33.5], [30, 5.5, s * 33.5]);
    for (const e of [-20, 0, 20]) {
      pipe(b, '#23a99b', 0.8, [s * 33.5, 3, e], [s * 33.5, 22, e]);
      b.thing('zpower_flange', s * 33.5, 9, e, [Math.PI / 2, 0, 0], 2, YEL);
    }
    for (const [x, z] of TANKS) {
      b.thing('studiolab_vat', s * x, 0, s * z, Math.atan2(-s * x, -s * z));
      m.posts.push({ x: s * x, z: s * z, r: 1.4, h: 4.6 });
    }
  }
  crater(b, 34, [...TANKS, ...TANKS.map(([x, z]) => [-x, -z])]);
  g.box('#5a3b55', 220, 0.1, 220, 0, -0.07, 0, 0);
  const r = rng(8);
  for (let i = 0; i < 90; i++) {
    const x = r() * 62 - 31,
      z = r() * 62 - 31;
    if (Math.max(Math.abs(x), Math.abs(z)) > 6) {
      g.cyl(ROCK[i % 3], 0.4 + r() * 1.6, 0.4 + r() * 1.6, 0.02, x, 0.0 + (i % 5) * 0.002, z, 0, 7);
    }
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // ---------- the lava itself, and the lamps that warn of it
  pool(m, 0, 0, 10, 10, 0.08);
  const sea = pool(m, 0, 0, 80, 80, DRY);
  sea.visible = false;
  const glow = new THREE.MeshBasicMaterial({ color: '#b8404e' }),
    lamps = new Batch(),
    cages = new Batch();
  const LAMPS = [
    [-18.4, 11.4, -6.6, 0.5],
    [4.4, 11.4, -19, 0.6],
    [-27.5, 11.4, -27.5, 0.55],
    [-27.5, 11.4, 27.5, 0.55],
  ];
  for (const [x, y, z, r] of [
    ...[1, -1].flatMap((s) => LAMPS.map(([x, y, z, r]) => [s * x, y, s * z, r])),
    [0, 17.4, 0, 0.45],
  ]) {
    const yaw = Math.atan2(-x, -z);
    if (y < 17) {
      cages.thing('studiolab_post', x, 10, z, yaw);
    } // bolted to the roof or deck under it. The last one sits on the drill
    cages.thing('studiolab_cage', x, y, z, yaw, r / 0.5);
    lamps.thing('studiolab_dome', x, y, z, 0, r / 0.5);
  }
  m.root.add(cages.mesh(mats.decor, true));
  m.root.add(lamps.mesh(glow));
  (m.own ||= []).push(glow);

  let told = -1,
    was = true;
  m.tick = (t) => {
    if (G.world?.map !== m) {
      return;
    }
    const live = G.mode != 'menu' && G.phase == 'play',
      s = live ? G.time % CYCLE : 0,
      y = live ? level(G.time) : DRY;
    sea.visible = y > 0;
    sea.position.y = y + Math.sin(t * 1.4) * 0.04;
    const w = live ? WARNS.findIndex(([a, e]) => s >= a && s < e) : -1;
    let colour;
    if (w >= 0 && Math.sin(t * 14) > 0) {
      colour = '#ff3b3b';
    } else if (y > 0) {
      colour = '#ff9a2e';
    } else {
      colour = '#b8404e';
    }
    glow.color.set(colour);
    const key = w < 0 ? -1 : Math.floor(G.time / CYCLE) * 2 + w;
    // banners are hidden while out, so say it again on coming back
    const alive = !!G.players.get(G.me)?.alive;
    if (alive && !was) {
      told = -1;
    }
    was = alive;
    if (key >= 0 && key != told) {
      G.ui?.banner?.(w ? 'Lava still rising' : 'Lava rising', 'Get higher');
      G.audio?.play?.('siren', { own: true, vol: 0.8 });
    }
    told = key;
  };

  m.labels.push(
    { t: 'LAB 7', c: CYAN, x: -17.96, y: 8.6, z: -4.5, w: 4, ry: Math.PI / 2 },
    { t: 'NO DIPPING', c: ORANGE, x: 17.96, y: 3.6, z: 4.5, w: 4, ry: -Math.PI / 2 },
  );
  const both = (L) =>
    L.flatMap(([x, y, z]) => [
      [x, y, z],
      [-x, y, -z],
    ]);
  m.spawns = both([
    [-13, 0, -22],
    [-13, 0, 6],
    [-21, 0, 14],
    [-12, 5, -4],
    [-23, 5, 2],
    [-23, 10, 0],
    [-24, 10, -24],
  ]).map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = both([
    [-11, 0, -26],
    [-23, 10, -3],
    [0, 10, -15],
    [-24, 10, 24],
    [-12, 5, 12],
  ]).map((p) => V(...p));
  m.spots = {
    banana: V(-2.5, 15, 0),
    power: both([
      [-2.5, 15, -2.5],
      [-8, 0, -8],
      [-23, 0, -3],
      [24, 5, 27],
      [0, 5, -10.5],
      [-14, 10, 0],
    ]).map((p) => V(...p)),
  };
  m.props = [
    { k: 'barrel', x: -19.5, z: -12 },
    { k: 'barrel', x: 19.5, z: 12 },
    { k: 'gas', x: -6.5, z: 20 },
    { k: 'gas', x: 6.5, z: -20 },
    { k: 'barrel', x: -11, y: 5, z: -13 },
    { k: 'barrel', x: 11, y: 5, z: 13 },
  ];
  dress(m, ['panel', 'hazard', 'lamp'], { max: 30, gap: 7, ceil: 5 });
  return m;
}

// ---------- one against one: a testing hall in the crater, with two little pools that stay where they are ----------
const POOL = (x, y, z) => {
  const a = x < 0 ? x : -x,
    e = x < 0 ? z : -z;
  return y < 0.6 && a > -15 && a < -11 && e > -3 && e < 3;
};
export const duel = () =>
  arena({
    kind: 'volcano1v1',
    sky: SKY,
    hemi: HEMI,
    sea: null,
    land: [24, 29],
    skin: {
      wall: ['#7c3df0', ORANGE],
      shield: ['#5a2fc0', '#d9604f'],
      pane: ['#8ff0ff', '#ffd45a'],
      tower: ['#99a5c5', '#b0885f'],
      low: ['#d9604f', '#23a99b'],
      glass: [GREEN, '#ffe27a'],
    },
    mid: ['#647493', '#99a5c5', '#8b97b8'],
    tiles: ['#6a4660', '#7a5270', '#5a3b55', INK, '#8b97b8'],
    ground: (m, g) => g.box('#5a3b55', 220, 0.1, 220, 0, -0.16, 0, 0),
    cover(both, hole, capped, S) {
      both(-3, 0, 9, 4, 2, 1, capped(S.low, 1));
      both(5, 0, 9, 2, 5, 2, capped(S.tower, 4));
      // a glass tank and a lab wall on one side, a catwalk with a way up on the other
      both(-10, 0, 7, 2, 3, 2, S.glass, { glass: 1 });
      both(-9, 0, 12, 5, 4, 1, capped(S.pane, 3));
      hole(-8, 1, 12, 3, 2, 1);
      both(9, 3, 2, 3, 1, 10, CREAM);
      both(9, 0, 2, 1, 3, 1, S.tower);
      both(9, 0, 11, 1, 3, 1, S.tower);
      for (let i = 0; i < 4; i++) {
        both(12 + (3 - i), i, 5, 1, 1, 2, S.low[0], { a: 0.5, bx: -1 });
      }
      for (let i = 1; i < 4; i++) {
        both(12 + (3 - i), 0, 5, 1, i, 2, S.low);
      }
      both(5, 0, 5, 3, 2, 1, capped(S.low, 1));
      both(-10, 0, 16, 2, 2, 2, capped(S.low, 1));
    },
    out(m, b) {
      m.hazard = (x, y, z) => (POOL(x, y, z) ? 'magma' : '');
      for (const s of [1, -1]) {
        pool(m, s * -13, 0, 4, 6, 0.08);
        for (const e of [-3.1, 3.1]) {
          b.box(YEL, 4.4, 0.24, 0.24, s * -13, 0.12, e, 0);
        }
        for (const e of [-15.1, -10.9]) {
          b.box(YEL, 0.24, 0.24, 6.4, s * e, 0.12, 0, 0);
        }
        pipe(b, '#23a99b', 0.8, [s * 18, 11.5, -22], [s * 18, 11.5, 22]);
        pipe(b, '#23a99b', 0.8, [s * 18, 0, s * 8], [s * 18, 11.5, s * 8]);
      }
      crater(b, 30);
    },
  });
