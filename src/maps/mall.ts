// Mega mall: two floors round an atrium with a fountain, escalators that carry, a glass roof,
// and four shops whose shutters go up and down by the clock of the match, each with its own gun lying in it.
import {
  Group,
  InstancedMesh,
  BoxGeometry,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Matrix4,
  Quaternion,
  Vector3,
  Euler,
} from 'three';
import { G, V, WEAPONS } from '../core.ts';
import {
  Plan,
  Batch,
  rise,
  palm,
  pad,
  land,
  newMap,
  spot,
  mats,
  INK,
  YEL,
  CREAM,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { dress } from './dress.ts';
import { arena } from '../world/duel.ts';
import { car, covering } from './cover.ts';
import * as covers from './mapcovers.ts';

export const SCULPTS = ['extra', 'fun', 'blocks', 'mapthings'];

const SKY = ['#2f86e0', '#ffe0c4', '#fff4dc', 3],
  HEMI = ['#f4f8ff', '#b79ac0', 1.6];
const WALL = ['#f2b9a0', '#eaa98e'],
  FLOOR = ['#f4eee2', '#d9cdea'],
  STEEL = '#8d93b8';
const checker = (a, b) => (i, j, k) => (((i + k) >> 1) & 1 ? b : a);

// ---------- the shops. Written for the north west one, sx and sz turn it into the others
const SHOPS = [
  { n: 'TOYS', w: 'bubble', c: '#ff6fa8', sx: -1, sz: -1 },
  { n: 'SPORTS', w: 'glove', c: '#3aa0ff', sx: 1, sz: -1 },
  { n: 'ARCADE', w: 'disco', c: '#7c3df0', sx: -1, sz: 1 },
  { n: 'BURGERS', w: 'flame', c: '#ff8a1e', sx: 1, sz: 1 },
];
const EVERY = 40,
  OPEN = 27,
  MOVE = 1.6;
const late = (i) => i * 5; // all are up when a match starts
const round = (i, t) => Math.floor((t + late(i)) / EVERY);
// how far shutter i is down at time t, 0 to 1
const down = (i, t) => {
  const u = (t + late(i)) % EVERY;
  return u < OPEN
    ? Math.min(1, Math.max(0, 1 - u / MOVE)) * (t + late(i) >= EVERY ? 1 : 0)
    : Math.min(1, (u - OPEN) / MOVE);
};

// who has been served, by G.time. The host says it, every page keeps it
const taken = [null, null, null, null];
const stocked = (i) => taken[i] === null || round(i, taken[i]) != round(i, G.time);
const forget = () => taken.fill(null);
G.on('started', forget);
G.on('shopgun', (d, from) => {
  if (G.world.map?.kind != 'mall' || (from !== G.me && from !== G.net?.hostId) || !SHOPS[d.i]) {
    return;
  }
  const was = stocked(d.i),
    p = d.id && G.players.get(d.id);
  taken[d.i] = G.time;
  if (!p || !was) {
    return;
  }
  const s = SHOPS[d.i],
    at = V(s.sx * 21, 1.4, s.sz * 16);
  G.fx?.confetti?.(at, 16);
  G.audio?.play?.('crate', { p: at });
  if (G.mine(p) && !G.variant?.weapon) {
    G.weapons?.give?.(p, s.w);
  }
});

// ---------- escalators: both carry towards the north, the west one up, the east one down
const RUN = 3.2;
const ESC = [
  { x0: -11, x1: -7, z0: -9, z1: 3, h: (z) => (3 - z) / 2 },
  { x0: 7, x1: 11, z0: -3, z1: 9, h: (z) => (z + 3) / 2 },
];
function carry(p, dt) {
  if (!p.ground || !p.alive) {
    return false;
  }
  for (const e of ESC) {
    const { x, y, z } = p.p;
    if (x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1 && Math.abs(y - e.h(z)) < 0.9) {
      p.p.z -= RUN * dt;
    }
  }
  return false;
}

function shell(P) {
  const s = new Plan('shell');
  for (let y = 0; y < 12; y++) {
    for (let x = -28; x < 28; x++) {
      for (let z = -22; z < 22; z++) {
        const ex = x == -28 || x == 27,
          ez = z == -22 || z == 21;
        if (!ex && !ez) {
          continue;
        }
        const c = ex ? z + 22 : x + 28,
          mid = ex ? z >= -4 && z < 4 : x >= -4 && x < 4;
        // the four ways in, and the two upstairs onto the balconies
        if (mid && (y < 4 || (ex && y > 5 && y < 10))) {
          continue;
        }
        // back doors of the shops
        if (ez && y < 4 && ((x >= -23 && x < -18) || (x >= 18 && x < 23))) {
          continue;
        }
        const glass = !(ex && ez) && (y == 2 || y == 3 || y == 8 || y == 9) && c % 5 > 1;
        let colour;
        if (glass) {
          colour = '#8fe3ff';
        } else if (y == 0 || y == 5 || y == 11) {
          colour = CREAM;
        } else {
          colour = WALL[(c >> 2) & 1];
        }
        s.set(x, y, z, colour, {
          glass: glass ? 1 : 0,
        });
      }
    }
  }
  P.push(s);
}

function upstairs(P) {
  const s = new Plan('upstairs');
  for (let x = -27; x < 27; x++) {
    for (let z = -21; z < 21; z++) {
      if (!(x >= -12 && x < 12 && z >= -9 && z < 9)) {
        s.set(x, 5, z, checker(FLOOR[0], FLOOR[1])(x + 40, 0, z + 40));
      }
    }
  }
  for (const x of [-13, 12]) {
    for (const z of [-10, 9]) {
      s.fill(x, 0, z, 1, 5, 1, PINK);
    }
  }
  // a low rail round the hole, open where the escalators arrive
  for (let x = -13; x <= 12; x++) {
    if (!(x >= -11 && x < -7)) {
      s.set(x, 6, -10, x & 1 ? YEL : CREAM);
    }
    if (!(x >= 7 && x < 11)) {
      s.set(x, 6, 9, x & 1 ? YEL : CREAM);
    }
  }
  for (let z = -9; z < 9; z++) {
    for (const x of [-13, 12]) {
      s.set(x, 6, z, z & 1 ? YEL : CREAM);
    }
  }
  P.push(s);

  // the glass roof over the atrium, on the roof round it
  const roof = new Plan('roof'),
    glass = new Plan('skylight');
  for (let x = -28; x < 28; x++) {
    for (let z = -22; z < 22; z++) {
      if (x >= -12 && x < 12 && z >= -9 && z < 9) {
        if ((x + 12) % 8 == 0 || z == 0) {
          roof.set(x, 12, z, CREAM);
        } else {
          glass.set(x, 12, z, '#c4f1ff', { glass: 1 });
        }
      } else {
        // from below a ceiling of beams and coloured fields, not one grey one
        const beam = (x + 603) % 6 == 0 || (z + 603) % 6 == 0,
          field = ['#b79be8', '#8fc9e8', '#f2a3bd', '#f5cf8a'][
            (Math.floor((x + 603) / 6) + Math.floor((z + 603) / 6) * 2) % 4
          ];
        let colour2;
        if (x == -28 || x == 27 || z == -22 || z == 21) {
          colour2 = PINK;
        } else if (beam) {
          colour2 = CREAM;
        } else {
          colour2 = field;
        }
        roof.set(x, 12, z, colour2);
      }
    }
  }
  P.push(roof, glass);
}

function escalators(P, m, b) {
  const s = new Plan('escalators', { hard: 1 });
  rise(s, -11, 0, -9, 12, 4, 'n', 2, (i) => (i == 0 || i == 3 ? YEL : STEEL));
  rise(s, 7, 0, -3, 12, 4, 's', 2, (i) => (i == 0 || i == 3 ? YEL : STEEL));
  P.push(s);
  // their sides, turned the way each one climbs
  for (const e of ESC) {
    for (const x of [e.x0 + 0.1, e.x1 - 0.1]) {
      b.thing('fun_escalator', x, 0, (e.z0 + e.z1) / 2, e.h(e.z0) > e.h(e.z1) ? Math.PI : 0);
    }
  }
  // the moving edges of the steps
  const o = new InstancedMesh(new BoxGeometry(3.4, 0.06, 0.22), new MeshBasicMaterial({ color: CREAM }), 24);
  o.frustumCulled = false;
  m.root.add(o);
  m.own.push(o.material);
  return o;
}

function shop(P, m, b, s, i, wares: covers.Ware[]) {
  const p = new Plan(s.n.toLowerCase()),
    X = (x) => (s.sx < 0 ? x : -1 - x),
    Z = (z) => (s.sz < 0 ? z : -1 - z);
  const put = (x, y, z, c, o?) => p.set(X(x), y, Z(z), c, o);
  for (let x = -27; x <= -15; x++) {
    for (let y = 0; y < 5; y++) {
      if (!(x >= -25 && x < -17 && y < 4)) {
        let choice;
        if (y == 4) {
          choice = s.c;
        } else if (x & 1) {
          choice = CREAM;
        } else {
          choice = s.c;
        }
        put(x, y, -11, choice);
      }
    }
  }
  for (let z = -21; z < -11; z++) {
    for (let y = 0; y < 5; y++) {
      const g = y > 0 && y < 4 && z > -18 && z < -13;
      let choice2;
      if (g) {
        choice2 = '#8fe3ff';
      } else if (y) {
        choice2 = CREAM;
      } else {
        choice2 = s.c;
      }
      put(-15, y, z, choice2, { glass: g ? 1 : 0 });
    }
  }
  const box = (x, y, z, w, h, d, c) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let n = 0; n < w; n++) {
          put(x + n, y + j, z + k, typeof c === 'function' ? c(n, j, k) : c);
        }
      }
    }
  };
  const TOY = ['#ff5a8c', '#ffcb1f', '#3fd06a', '#3aa0ff'];
  if (i == 0) {
    box(-27, 0, -20, 2, 3, 3, (n, j, k) => TOY[(n + j * 2 + k) & 3]);
    box(-27, 0, -15, 2, 2, 2, (n, j, k) => TOY[(n + j + k + 2) & 3]);
    box(-18, 0, -21, 3, 1, 2, (n) => TOY[n]);
  }
  if (i == 1) {
    box(-27, 0, -20, 1, 3, 6, (n, j, k) => {
      if (j == 1) {
        if (k & 1) {
          return '#ffffff';
        }
        return '#ff8a1e';
      }
      return STEEL;
    });
    box(-18, 0, -21, 3, 2, 1, (n, j) => (j ? '#ffffff' : '#d9304f'));
  }
  if (i == 2) {
    for (const z of [-20, -17, -14]) {
      box(-27, 0, z, 2, 2, 1, INK);
      box(-27, 2, z, 2, 1, 1, TOY[(z + 40) % 4]);
    }
  }
  if (i == 3) {
    box(-27, 0, -20, 2, 1, 7, (n, j, k) => (k & 1 ? '#d9304f' : CREAM));
    box(-18, 0, -21, 3, 2, 2, (n, j) => (j ? '#ffb02e' : STEEL));
  }
  P.push(p);
  // the machines and the food of the shop get their shapes (match(), mapcovers.ts)
  const ware = (name, x, z, w, y, high, d, tint = '', stands = 0) => {
    const x0 = Math.min(X(x), X(x + w - 1)),
      z0 = Math.min(Z(z), Z(z + d - 1)),
      hold = [];
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < high; j++) {
        for (let k = 0; k < d; k++) {
          hold.push([x0 + i, y + j, z0 + k]);
        }
      }
    }
    // what stands on the counter looks into the shop, the rest to its front
    const side = s.sx < 0 ? Math.PI / 2 : -Math.PI / 2,
      front = s.sz < 0 ? 0 : Math.PI,
      yaw = stands ? side : front;
    wares.push({ name, x: x0 + w / 2, y: stands, z: z0 + d / 2, yaw, tint, hold });
  };
  if (i == 2) {
    for (const z of [-20, -17, -14]) {
      ware('cabinet', -27, z, 2, 0, 3, 1, TOY[(z + 40) % 4]);
    }
  }
  if (i == 3) {
    ware('grill', -18, -21, 3, 0, 1, 2);
    ware('burger', -18, -21, 3, 1, 1, 2);
    ware('fries', -27, -19, 2, 0, 1, 1, '', 1);
    ware('soda', -27, -17, 2, 0, 1, 1, '', 1);
    ware('slider', -27, -15, 2, 0, 1, 1, '', 1);
  }
  const x = s.sx * 21,
    z = s.sz * 16;
  b.thing('match_plate', x, 0, z, 0, 1.4, s.c);
  m.labels.push({ t: s.n, c: YEL, x: s.sx * 21, y: 4.6, z: s.sz * 9.96, w: 6, ry: s.sz > 0 ? Math.PI : 0 });

  // the shutter: posts for bodies and shots, slats to look at
  const posts = [];
  for (let n = -25; n < -17; n++) {
    posts.push({ x: X(n) + 0.5, z: Z(-11) + 0.5, r: 0.55, h: 4, y: 99 });
  }
  m.posts.push(...posts);
  const c = new Batch();
  for (let k = 0; k < 8; k++) {
    c.box(k % 2 ? '#aab2d0' : STEEL, 8, 0.48, 0.22, 0, -0.25 - k * 0.5, 0, 0.03);
  }
  c.box(YEL, 8.1, 0.2, 0.3, 0, -3.95, 0, 0.03);
  const o = c.mesh(mats.decor);
  o.position.set(s.sx * 21, 4, Z(-11) + 0.5);
  m.root.add(o);
  return { posts, o, gun: null, was: 0 };
}

function court(P) {
  const s = new Plan('court');
  for (const [x, z] of [
    [-9, -16],
    [-2, -16],
    [5, -16],
    [-9, 14],
    [-2, 14],
    [5, 14],
  ]) {
    s.fill(x + 1, 6, z + 1, 1, 1, 1, STEEL);
    s.fill(x, 7, z, 3, 1, 3, (i, j, k) => ((i + k) & 1 ? PINK : CREAM));
  }
  for (const [x, z, c] of [
    [-26, -20, '#ff8a1e'],
    [20, -20, '#3fd06a'],
    [-26, 18, '#3aa0ff'],
    [20, 18, '#d9304f'],
  ] as [number, number, string][]) {
    s.fill(x, 6, z, 6, 2, 2, (i, j) => (j ? CREAM : c));
    s.fill(x, 8, z, 1, 2, 1, STEEL);
    s.fill(x + 5, 8, z, 1, 2, 1, STEEL);
    s.fill(x, 10, z, 6, 1, 2, (i) => (i & 1 ? CREAM : c));
  }
  P.push(s);
}

function outside(P, m, b, g) {
  const s = new Plan('balconies');
  for (const [bx, rx, rz, dir] of [
    [-33, -33, 5, 'n'],
    [28, 29, -17, 's'],
  ] as [number, number, number, string][]) {
    s.fill(bx, 5, -5, 5, 1, 10, checker(CREAM, '#c9bfe0'));
    for (const z of [-5, 4]) {
      s.fill(bx < 0 ? -33 : 32, 0, z, 1, 5, 1, PINK);
    }
    rise(s, rx, 0, rz, 12, 4, dir, 2, (i) => (i == 0 || i == 3 ? YEL : '#c9bfe0'));
  }
  P.push(s);
  const cars = new Plan('cars');
  for (const [x, z, c] of [
    [-40, -14, '#ff5a8c'],
    [-40, 24, '#3aa0ff'],
    [37, -22, '#3fd06a'],
    [37, 10, '#ffcb1f'],
    [-17, -33, '#7c3df0'],
    [13, 30, '#ff8a1e'],
  ] as [number, number, string][]) {
    (cars.o.cars ||= []).push({ x, y: 0, z, c });
    cars.fill(x, 0, z, 3, 1, 5, (i, j, k) => (i != 1 && (k == 0 || k == 4) ? INK : c));
    cars.fill(x, 1, z + 1, 3, 1, 3, (i, j, k) => (k == 1 ? '#8fe3ff' : c));
    for (let i = -1; i < 4; i += 2) {
      g.box(CREAM, 0.18, 0.03, 5, x + i + 0.5, 0.05, z + 2.5, 0);
    }
  }
  P.push(cars);
  for (const [x, z, a] of [
    [-10, -29, 1],
    [10, -29, 2],
    [-10, 29, 3],
    [10, 29, 4],
    [-36, -4, 5],
    [36, 4, 0],
  ]) {
    palm(b, m, x, z, 7, a);
  }
  // the big sign over the front doors
  m.labels.push(
    { t: 'MEGA MALL', c: CYAN, x: 0, y: 8.5, z: 22.04, w: 16 },
    { t: 'MEGA MALL', c: CYAN, x: 0, y: 8.5, z: -22.04, w: 16, ry: Math.PI },
  );
}

function fountain(m, b) {
  b.thing('extra_basin', 0, 0, 0, 0, 1, CREAM);
  b.cyl('#4fd6f0', 2.84, 2.84, 0.06, 0, 0.68, 0, 0, 28);
  b.thing('fun_statue', 0, 0, 0);
  m.posts.push({ x: 0, z: 0, r: 3.1, h: 0.8 }, { x: 0, z: 0, r: 0.75, h: 4.6 });
  const o = new InstancedMesh(
    new IcosahedronGeometry(0.11, 0).scale(1, 1.5, 1),
    new MeshBasicMaterial({ color: '#bff3ff' }),
    48,
  );
  o.frustumCulled = false;
  m.root.add(o);
  m.own.push(o.material);
  return o;
}

export function match() {
  const m = newMap('mall', 42, 38, WAIT),
    P = [],
    b = new Batch(),
    g = new Batch();
  Object.assign(m, { sky: SKY, hemi: HEMI, land: [46, 42], own: [], carry });
  shell(P);
  upstairs(P);
  court(P);
  const steps = escalators(P, m, b);
  const wares: covers.Ware[] = [],
    shops = SHOPS.map((s, i) => shop(P, m, b, s, i, wares));
  outside(P, m, b, g);
  const drops = fountain(m, b);
  m.plans = P;
  m.labels.push(
    { t: 'FOOD COURT', c: PINK, x: 0, y: 10, z: -20.96, w: 10 },
    { t: 'FOOD COURT', c: PINK, x: 0, y: 10, z: 20.96, w: 10, ry: Math.PI },
  );

  land(g, 46, 42, ['#9d93b4', '#f2e2c8', '#e3bd92', '#d9ae82']);
  g.box(FLOOR[0], 54, 0.04, 42, 0, 0.02, 0, 0);
  for (let x = -27; x < 27; x += 3) {
    for (let z = -21; z < 21; z += 3) {
      if (((x + z + 99) / 3) % 2 >= 1) {
        g.box(FLOOR[1], 3, 0.02, 3, x + 1.5, 0.045, z + 1.5, 0);
      }
    }
  }
  // the ways in, painted on
  for (const [x, z, w, d] of [
    [0, -31, 7, 16],
    [0, 31, 7, 16],
  ]) {
    g.box('#f4d9a6', w, 0.03, d, x, 0.04, z, 0);
  }
  for (const [x, z, up] of [
    [-23, -30, 26],
    [23, 30, 26],
    [0, -6, 22],
  ]) {
    pad(b, m, x, 0, z, up);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));

  // glass one can see through, and lets the sun in
  m.after = () => {
    const q = m.builds.find((q) => q.name == 'skylight'),
      pane = new MeshLambertMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
    pane.onBeforeCompile = mats.block.onBeforeCompile;
    q.mesh.material = pane;
    q.mesh.castShadow = false;
    m.own.push(pane);
  };
  // the cars in the lot get the shape of cars
  const hang = covering(m);
  for (const plan of m.plans) {
    for (const q of plan.o.cars || []) {
      car(hang, q, 3, 3);
    }
  }
  covers.wares(hang, wares);

  const mat = new Matrix4(),
    turn = new Quaternion(),
    tilt = [
      new Quaternion().setFromEuler(new Euler(0.4636, 0, 0)),
      new Quaternion().setFromEuler(new Euler(-0.4636, 0, 0)),
    ],
    at = new Vector3(),
    one = new Vector3(1, 1, 1);
  let last = 0,
    sent = 0;
  // what a stall is for, and when it has a gun again
  m.near = (p) => {
    const i =
      G.variant?.weapon || p.p.y > 4
        ? -1
        : SHOPS.findIndex((s) => Math.hypot(p.p.x - s.sx * 21, p.p.z - s.sz * 16) < 7);
    if (i < 0) {
      return null;
    }
    const s = SHOPS[i],
      name = s.n[0] + s.n.slice(1).toLowerCase() + ' stall: ';
    return {
      text:
        name +
        (stocked(i)
          ? 'free ' + (WEAPONS[s.w]?.n || 'gun').toLowerCase()
          : 'restocks in ' + Math.max(1, Math.ceil((round(i, taken[i]) + 1) * EVERY - late(i) - G.time))),
      key: '',
    };
  };
  m.tick = (t) => {
    const play = G.mode != 'menu',
      now = play ? G.time : t;
    if (play && now < last - 5) {
      forget();
    }
    last = now;
    for (let i = 0; i < 24; i++) {
      const e = ESC[i < 12 ? 0 : 1],
        z = e.z0 + (((((i % 12) - now * RUN) % 12) + 12) % 12);
      steps.setMatrixAt(i, mat.compose(at.set((e.x0 + e.x1) / 2, e.h(z) + 0.04, z), tilt[i < 12 ? 0 : 1], one));
    }
    steps.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 48; i++) {
      const u = (t * 0.9 + (i / 48) * 7) % 1,
        a = i * 0.7854,
        r = 0.4 + u * 2;
      drops.setMatrixAt(i, mat.compose(at.set(Math.cos(a) * r, 4.4 + u * 2.4 - u * u * 6, Math.sin(a) * r), turn, one));
    }
    drops.instanceMatrix.needsUpdate = true;
    const game = (G.mode == 'match' || G.mode == 'zombie') && G.phase == 'play';
    shops.forEach((q, i) => {
      const d = down(i, now);
      let y;
      if (d <= 0) {
        y = 99;
      } else if (d > 0.98) {
        y = 0;
      } else {
        y = 3.95 * (1 - d);
      }

      for (const p of q.posts) {
        p.y = y;
      }
      q.o.scale.y = Math.max(0.08, d);
      if (d > 0 && q.was == 0 && play) {
        G.audio?.play?.('clank', { p: q.o.position, vol: 0.7, pitch: 0.7 });
      }
      q.was = d;
      // built when the guns are here, and only once
      if (!q.gun && G.assets?.gun) {
        q.gun = new Group();
        const gun = G.assets.gun(SHOPS[i].w);
        gun.scale.setScalar(1.5);
        q.gun.add(gun);
        q.gun.position.set(SHOPS[i].sx * 21, 1.3, SHOPS[i].sz * 16);
        m.root.add(q.gun);
      }
      if (!q.gun) {
        return;
      }
      q.gun.visible = !play || stocked(i);
      q.gun.rotation.y = t * 1.4 + i;
      q.gun.position.y = 1.3 + Math.sin(t * 2.4 + i) * 0.16;
      if (!game || !G.isHost || G.net?.settling || !stocked(i)) {
        return;
      }
      for (const p of G.players.values()) {
        if (
          !p.alive ||
          p.dummy ||
          G.vehicles?.of?.(p.id) ||
          G.zombies?.isDown(p) ||
          p.p.y > 1.8 ||
          Math.hypot(p.p.x - SHOPS[i].sx * 21, p.p.z - SHOPS[i].sz * 16) > 1.6
        ) {
          continue;
        }
        G.send('shopgun', { i, id: p.id });
        break;
      }
    });
    // for those who came later: what is gone, every few seconds
    if (game && G.isHost && G.online && Math.abs(now - sent) > 6) {
      sent = now;
      for (let i = 0; i < 4; i++) {
        if (!stocked(i)) {
          G.send('shopgun', { i, id: null });
        }
      }
    }
  };

  m.spawns = [
    [-22, 0, 0],
    [22, 0, 0],
    [0, 0, -17],
    [0, 0, 17],
    [-36, 0, -30],
    [36, 0, 30],
    [36, 0, -32],
    [-36, 0, 32],
    [-22, 6, -8],
    [22, 6, 8],
    [-16, 0, 28],
    [16, 0, -28],
    [-9, 0, -15],
    [9, 0, 15],
  ].map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = [
    [-20, 13, -15],
    [20, 13, 15],
    [20, 13, -15],
    [-20, 13, 15],
    [0, 0, -31],
    [0, 0, 31],
    [-36, 0, 22],
    [36, 0, -10],
    [-22, 0, -28],
    [22, 0, 28],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-24, 0, 31, 1.57),
    buggy2: spot(24, 0, -31, -1.57),
    chopper: spot(-36, 0, -24, 0),
    banana: V(0.3, 8, -13.6),
    power: [
      [0, 0, -14],
      [0, 0, 14],
      [-18, 0, 0],
      [18, 0, 0],
      [0, 0, 6],
      [-20, 6, 0],
      [20, 6, 0],
      [0, 6, -11],
      [0, 6, 11],
      [0, 13, -15],
      [0, 13, 15],
      [-30, 6, 0],
      [30, 6, 0],
    ].map((p) => V(...p)),
  };
  m.props = [
    { k: 'vend', x: -13.6, z: -20 },
    { k: 'vend', x: 13.6, z: 20 },
    { k: 'vend', x: -26, y: 6, z: 8 },
    { k: 'vend', x: 26, y: 6, z: -8 },
    { k: 'trash', x: -5, z: 12 },
    { k: 'trash', x: 5, z: -12 },
    { k: 'ball', x: 18, z: -14 },
    { k: 'ball', x: 24, z: -19 },
    { k: 'glass', x: -16, y: 6, z: -14 },
    { k: 'cone', x: -6, z: 26 },
    { k: 'cone', x: 6, z: -26 },
    { k: 'hydrant', x: 32, z: 24 },
  ];
  dress(m, ['banana', 'flowers', 'wanted', 'boom', 'panel'], { max: 36, gap: 7, ceil: 6, skip: ['cars', 'court'] });
  return m;
}

export const duel = () =>
  arena({
    kind: 'mall1v1',
    sky: SKY,
    hemi: HEMI,
    skin: {
      wall: ['#eaa98e', '#b9a6e0'],
      shield: ['#ff6fa8', '#3aa0ff'],
      pane: ['#8fe3ff', '#a9ecff'],
      tower: ['#7c3df0', '#ff8a1e'],
      low: ['#fff6e6', '#f4eee2'],
      glass: ['#c4f1ff', '#dff8ff'],
    },
    mid: ['#8d93b8', '#ee2f78', '#fff6e6'],
    tiles: ['#f4eee2', '#f1d9ee', '#d9e8fb', '#3a2f4f', '#ffe7b8'],
  });
