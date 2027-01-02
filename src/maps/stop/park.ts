// Amusement park: a ferris wheel nobody rides, a coaster that never stops, a haunted house to run through,
// dead bumper cars, a shooting gallery and a carousel. Something ran out of the ticket gate and did not come back.
import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Group,
  Matrix4,
  OctahedronGeometry,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { Plan, Batch, building, rise, mats, CREAM, INK } from '../../world/build.ts';
import { IRON, STEEL, flat, disc, word, frame, skeleton } from './kit.ts';

// candy red, sea green, cream and banana, and a night purple for the haunted house
const CANDY = '#ff4d6d',
  SEA = '#17a398',
  GOLD = '#ffd23f',
  NIGHT = '#4b3573',
  DUSK = '#6a4c93',
  SLIME = '#b8ff6a',
  BONE = '#eadfca';
const GAY = [CANDY, GOLD, SEA, CREAM];

// ---------- the haunted house: two floors and a roof, a way in on every side, and a turret over its mouth
function haunted() {
  const s = building('scream', 63, 23, 13, 15, 10, NIGHT, SLIME, {
    band: BONE,
    floor: '#7b5a6e',
    open: [
      ['n', 8, 3],
      ['s', 2, 3],
      ['w', 6, 3],
      ['e', 6, 3],
      ['e', 10, 2],
      ['n', 1, 2, 1],
      ['s', 3, 3, 1],
      ['w', 6, 3, 1],
      ['e', 5, 3, 1],
    ],
  });
  // the crooked way through, downstairs and up
  for (const [x, z, w, d, y] of [
    [67, 28, 1, 5, 0],
    [70, 31, 4, 1, 0],
    [68, 30, 5, 1, 5],
    [68, 26, 1, 4, 5],
  ]) {
    s.fill(x, y, z, w, 4, d, (i, j) => (j == 3 ? BONE : DUSK));
  }
  for (let y = 10; y < 15; y++) {
    for (let x = 73; x < 76; x++) {
      for (let z = 23; z < 26; z++) {
        if (x == 74 && z == 24) {
          continue;
        }
        if (y == 12 && (x == 74 || z == 24)) {
          s.set(x, y, z, SLIME, { glass: 1 });
        } else {
          s.set(x, y, z, y == 14 ? BONE : NIGHT);
        }
      }
    }
  }
  // the fire stairs behind, past the upstairs door to the roof. Bots only find their way up in the open
  rise(s, 64, 0, 38, 10, 2, 'e', 1, (i) => (i % 2 ? BONE : DUSK));
  for (let x = 72; x < 76; x++) {
    s.del(x, 10, 37);
  }
  return s;
}
// ---------- everything else that breaks
function rides() {
  const s = new Plan('rides'),
    candy = (i, j) => (j % 2 ? CREAM : CANDY);
  // the station of the coaster, open underneath
  for (const x of [45, 48]) {
    for (const z of [-36, -29]) {
      s.fill(x, 0, z, 1, 4, 1, candy);
    }
  }
  s.fill(45, 4, -36, 4, 1, 8, (i, j, k) => ((i + k) % 2 ? '#b57d52' : '#a8704a'));
  rise(s, 46, 0, -28, 5, 2, 'n', 1, (i) => (i % 2 ? GOLD : CREAM));
  // the roof over the bumper cars, the best place to hold
  for (const x of [65, 75]) {
    for (const z of [-37, -30, -24]) {
      s.fill(x, 0, z, 1, 5, 1, candy);
    }
  }
  s.fill(65, 5, -37, 11, 1, 14, (i, j, k) => {
    if (i == 0 || i == 10 || k == 0 || k == 13) {
      return SEA;
    }
    if ((i + k) % 4 < 2) {
      return CREAM;
    }
    return CANDY;
  });
  rise(s, 63, 0, -30, 6, 2, 'n', 1, (i) => (i % 2 ? GOLD : CREAM));
  // the shooting gallery: counter, back wall, ends with a door, a roof
  s.fill(85, 0, 24, 1, 1, 11, (i, j, k) => (k % 2 ? CREAM : SEA));
  s.fill(90, 0, 23, 1, 5, 13, (i, j, _k) => (j == 4 ? GOLD : SEA));
  for (const z of [23, 35]) {
    s.fill(85, 0, z, 1, 5, 1, candy);
    s.fill(89, 0, z, 1, 5, 1, SEA);
    s.fill(86, 4, z, 3, 1, 1, SEA);
  }
  s.fill(85, 5, 23, 6, 1, 13, (i, j, k) => ((k + 1) % 2 ? CANDY : CREAM));
  rise(s, 87, 0, 36, 6, 2, 'n', 1, (i) => (i % 2 ? GOLD : CREAM));
  // the hot dog counter by the road
  s.fill(47, 0, 3, 1, 1, 5, (i, j, k) => (k % 2 ? CREAM : CANDY));
  s.fill(48, 0, 3, 3, 1, 1, SEA);
  s.fill(48, 0, 7, 3, 1, 1, SEA);
  s.fill(51, 0, 3, 1, 3, 1, candy);
  s.fill(51, 0, 7, 1, 3, 1, candy);
  return s;
}

// ---------- the coaster. A closed run over the north half: [x, height, z]
const RUN = [
  [50.5, 6, -27],
  [50.5, 6.2, -34],
  [51.5, 9, -39.5],
  [56, 14, -41.5],
  [62, 13, -41.5],
  [68, 8, -41],
  [74, 12.5, -41],
  [82, 10, -40],
  [85.5, 8.5, -34],
  [82, 7.5, -28.5],
  [76, 10.5, -23],
  [70, 12, -21],
  [62, 8.5, -21.5],
  [56, 10, -23],
  [52, 6.5, -23.5],
];
const SUPPORTS = [
  [50.5, -31],
  [50.5, -38],
  [55, -41.5],
  [64, -41.4],
  [71, -41],
  [75.5, -40.8],
  [84.8, -37],
  [84, -30.5],
  [75.5, -22.6],
  [65, -21],
  [54, -23.4],
];

function coaster(b, post) {
  const curve = new CatmullRomCurve3(
      RUN.map((p) => new Vector3(...p)),
      true,
      'centripetal',
    ),
    N = 84,
    P = curve.getSpacedPoints(N).slice(0, N);
  const side = P.map((p, i) => {
    const t = P[(i + 1) % N].clone().sub(P[(i + N - 1) % N]);
    return new Vector3(-t.z, 0, t.x).normalize().multiplyScalar(0.55);
  });
  const at = (i, s, down = 0) => [P[i].x + side[i].x * s, P[i].y - down, P[i].z + side[i].z * s];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    for (const s of [-1, 1]) {
      b.beam(CANDY, 0.1, at(i, s), at(j, s), 0, 5);
    }
    b.beam(SEA, 0.17, at(i, 0, 0.5), at(j, 0, 0.5), 0.03, 5);
    b.beam(CREAM, 0.07, at(i, -1.15, 0.06), at(i, 1.15, 0.06), 0, 4);
    if (i % 2 == 0) {
      for (const s of [-1, 1]) {
        b.beam(SEA, 0.05, at(i, 0, 0.5), at(i, s, 0.08), 0, 4);
      }
    }
  }
  for (const [x, z] of SUPPORTS) {
    const p = P.reduce((a, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(a.x - x, a.z - z) ? q : a)),
      h = p.y - 0.6;
    b.beam(CREAM, 0.2, [x, 0, z], [x, h, z], 0.05, 7);
    b.cyl(INK, 0.42, 0.5, 0.3, x, 0.15, z, 0, 8);
    b.beam(CREAM, 0.08, [x, h * 0.55, z], [p.x, h, p.z], 0, 4);
    post(x, z, 0.28, h);
  }
  // when every sample is reached: slow on top, fast below
  const Q = [],
    T = [0],
    M = new Matrix4(),
    UP = new Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const a = P[i],
      e = P[(i + 1) % N];
    Q.push(new Quaternion().setFromRotationMatrix(M.lookAt(e, P[(i + N - 1) % N], UP)));
    T.push(T[i] + a.distanceTo(e) / Math.sqrt(16 + 14 * (15 - a.y)));
  }
  const train = [0, 1, 2].map((n) => {
    const car = new Batch(),
      c = [GOLD, CANDY, SEA][n];
    car.thing('extra_coaster_car', 0, 0.36, 0, 0, 0.55, c);
    if (n == 0) {
      car.thing('extra_coaster_face', 0, 0.36, 0, 0, 0.55);
    }
    // one rider is still on board, what there is of him
    if (n == 1) {
      skeleton(car, 0, 0.58, -0.2, 0, {
        size: 0.75,
        legs: [
          [1.57, 0.05],
          [1.57, 0.05],
        ],
        arms: [
          [2.7, 0.45],
          [2.7, 0.45],
        ],
      });
    }
    return car.mesh(mats.decor, true);
  });
  const all = T[N];
  return {
    train,
    tick(t) {
      for (let n = 0; n < 3; n++) {
        const u = (((t - n * 0.16) % all) + all) % all;
        let lo = 0,
          hi = N;
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (T[mid] > u) {
            hi = mid;
          } else {
            lo = mid;
          }
        }
        const f = (u - T[lo]) / (T[lo + 1] - T[lo]),
          car = train[n];
        car.position.lerpVectors(P[lo], P[(lo + 1) % N], f);
        car.position.y += Math.sin(t * 43 + n * 2) * 0.025;
        car.quaternion.slerpQuaternions(Q[lo], Q[(lo + 1) % N], f);
      }
    },
  };
}

// ---------- the wheel: 24 m, its face to the middle
const WX = 87,
  WY = 16.6,
  WZ = -16,
  R = 12,
  CABS = 10;
function wheel(b, glow, post) {
  const rim = new Batch(),
    bulbs = new Batch(),
    at = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r],
    lamp = new OctahedronGeometry(0.2);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283,
      e = ((i + 1) / 30) * 6.283;
    for (const x of [-1.1, 1.1]) {
      rim.beam(CREAM, 0.16, at(a, R, x), at(e, R, x), 0.05, 5);
      if (i % 3 == 0) {
        rim.beam(SEA, 0.09, at(a, 1, x * 0.7), at(a, R, x), 0.03, 5);
      }
      rim.beam(SEA, 0.07, at(a, R * 0.62, x * 0.85), at(e, R * 0.62, x * 0.85), 0, 4);
    }
    bulbs.add(lamp.clone(), GAY[i % 3], bulbs.at(-1.34, Math.sin(a) * R, Math.cos(a) * R));
    if (i % 3 == 0) {
      for (let k = 1; k < 5; k++) {
        bulbs.add(lamp.clone(), k % 2 ? GOLD : CANDY, bulbs.at(-1.2, Math.sin(a) * k * 2.3, Math.cos(a) * k * 2.3));
      }
    }
  }
  lamp.dispose();
  for (let i = 0; i < CABS; i++) {
    rim.beam(CREAM, 0.1, at((i / CABS) * 6.283, R, -1.1), at((i / CABS) * 6.283, R, 1.1), 0, 5);
  }
  rim.cyl(CANDY, 1.3, 1.3, 2.2, 0, 0, 0, 0.09, 14, [0, 0, Math.PI / 2]);
  rim.cyl(GOLD, 0.6, 0.6, 2.7, 0, 0, 0, 0.05, 10, [0, 0, Math.PI / 2]);

  const spin = new Group(),
    turn = new Group(),
    hold = new Group();
  spin.position.set(WX, WY, WZ);
  turn.add(rim.mesh(mats.decor, true), bulbs.mesh(glow));
  spin.add(turn, hold);
  const cabs = Array.from({ length: CABS }, (_, i) => {
    const c = new Batch(),
      col = [CANDY, GOLD, SEA][i % 3];
    c.cyl(col, 1.05, 0.8, 1, 0, -1.45, 0, 0.07, 10);
    c.cyl(CREAM, 1.12, 1.12, 0.16, 0, -0.95, 0, 0.03, 10);
    c.cyl(col, 0.06, 1.15, 0.5, 0, -0.15, 0, 0.05, 10);
    for (const z of [-0.75, 0.75]) {
      c.beam(IRON, 0.05, [0, -0.35, z], [0, -0.95, z], 0, 4);
    }
    // somebody's balloon went for a ride, and one cab is not empty
    if (i == 3) {
      c.beam(CREAM, 0.02, [0.6, -0.9, 0.3], [0.9, 0.4, 0.5], 0, 3);
      c.thing('extra_balloon', 0.9, 0.37, 0.5, -1.57, 0.42, CANDY);
    }
    if (i == 7) {
      c.thing('extra_skel_skull', -0.2, -1, 0, -Math.PI / 2, 1.5);
    }
    const o = c.mesh(mats.decor, true);
    hold.add(o);
    return o;
  });
  // two A frames carry it
  for (const x of [-2.3, 2.3]) {
    for (const z of [-6.5, 6.5]) {
      b.beam(SEA, 0.34, [WX + x, 0, WZ + z], [WX + x * 0.75, WY, WZ], 0.07, 8);
      b.box(INK, 1.1, 0.5, 1.1, WX + x, 0.25, WZ + z, 0);
      post(WX + x, WZ + z, 0.6, 2);
      post(WX + x * 0.96, WZ + z * 0.82, 0.35, 2.6, 1.6);
    }
    b.beam(CREAM, 0.14, [WX + x * 0.87, WY * 0.5, WZ - 3.25], [WX + x * 0.87, WY * 0.5, WZ + 3.25], 0.03, 6);
  }
  b.beam(IRON, 0.3, [WX - 1.9, WY, WZ], [WX + 1.9, WY, WZ], 0.05, 8);
  return {
    spin,
    tick(t) {
      const a = t * 0.07;
      turn.rotation.x = -a;
      for (let i = 0; i < CABS; i++) {
        const q = (i / CABS) * 6.283 + a;
        cabs[i].position.set(0, Math.sin(q) * R, Math.cos(q) * R);
        cabs[i].rotation.x = Math.sin(t * 0.9 + i * 2) * 0.06;
      }
    },
  };
}

export default {
  at: 'e',
  name: 'Amusement park',
  wave: 12,
  sign: CANDY,
  skin: [SEA, CREAM],
  kinds: ['mascot', 'skater'],
  // a little coaster runs along the top of the wall, up and down
  top(b, x, l) {
    const y = (u) => 3.16 + 0.5 * (1 + Math.sin(u * 0.785));
    for (let i = 0; i < 3; i++) {
      const u = x - l / 2 + (i * l) / 3,
        w = u + l / 3;
      b.beam(CANDY, 0.11, [u, y(u), 0], [w, y(w), 0], 0.03, 5);
    }
    b.beam(CREAM, 0.07, [x, 3, 0], [x, y(x), 0], 0, 4);
    b.box(GOLD, l - 0.06, 0.14, 0.96, x, 3.04, 0, 0);
  },
  spawns: [
    [47.5, -5, 'gap'],
    [88.5, 5, 'hole'],
    [87.5, -39, 'grave'],
    [48, -41, 'gap'],
    [70.5, 42.5, 'grave'],
    [48, 40.5, 'hole'],
  ],
  crates: [
    [70.5, -31, 6],
    [70.5, 27, 5],
    [46.5, -33],
    [88, 29],
    [74.5, 6],
    [54, -8],
  ],
  power: [
    [68.5, -27, 6],
    [46.5, -31, 5],
    [72, 29, 10],
    [68, 1.2],
    [56, 24],
    [87, -16],
    [74.5, 40],
    [80.5, -6],
  ],
  players: [
    [59.5, -9],
    [73.5, 8],
    [80, -11],
    [59.5, 30],
  ],
  props: [
    { k: 'barrel', x: 85, z: 8.5 },
    { k: 'barrel', x: 66, z: 42.5 },
    { k: 'gas', x: 49, z: 9.5 },
    { k: 'gas', x: 86.5, z: -1 },
    { k: 'ball', x: 73, z: -34 },
    { k: 'ball', x: 64.5, z: 2.5 },
    { k: 'tire', x: 67, z: -34.5 },
    { k: 'tire', x: 84, z: 20.8 },
    { k: 'bell', x: 55.4, z: 30 },
    { k: 'vend', x: 62.6, z: 40.5 },
    { k: 'trash', x: 53, z: 9 },
    { k: 'glass', x: 86.5, z: 26 },
  ],
  plans: () => [haunted(), rides()],

  dress({ b, g, lights, glow, root, post, hang, group, neon, odd, lamp }) {
    const bulb = new OctahedronGeometry(0.16),
      chase = [new Batch(), new Batch()];
    let lit = 0;
    const light = (x, y, z, to = chase[lit & 1], c = GAY[lit % 3]) => {
      lit++;
      to.add(bulb.clone(), c, to.at(x, y, z));
    };
    const string = (a, e, sag, n, to?) => {
      b.rope(INK, 0.025, a, e, sag, 6);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        light(
          a[0] + (e[0] - a[0]) * t,
          a[1] + (e[1] - a[1]) * t - Math.sin(t * Math.PI) * sag - 0.18,
          a[2] + (e[2] - a[2]) * t,
          to,
        );
      }
    };
    const signAt = (x, y, z, ry, ...n) => {
      const o = group(x, y, z, ...neon(...n));
      o.rotation.y = ry;
      return o;
    };
    const cone = (to, c, r, h, x, y, z, seg = 8, ink = 0.07, turn = 0) =>
      to.add(new ConeGeometry(r, h, seg), c, to.at(x, y, z, 0, turn, 0), ink);

    // ---------- ground: a midway of pale boards with confetti, darker pitches under the rides
    flat(g, '#a8899c', 34, 21, 68, -3.5, 0.024);
    flat(g, '#a8899c', 7, 23.5, 59.5, -29.5, 0.029);
    flat(g, '#a8899c', 7, 23, 79.5, -30, 0.029);
    flat(g, '#a8899c', 6.4, 22, 59.5, 30.5, 0.029);
    flat(g, '#a8899c', 6.4, 22, 79.5, 30.5, 0.029);
    flat(g, '#b59aa8', 44, 7, 66, -17.5, 0.034);
    for (let i = 0; i < 70; i++) {
      const u = (i * 0.618) % 1,
        v = (i * 0.367) % 1;
      flat(g, GAY[i % 4], 0.34, 0.16, 52 + u * 32, -20 + v * 29, 0.04, i * 1.9);
    }
    for (let i = 0; i < 16; i++) {
      g.add(
        new CircleGeometry(9.3, 3, (i / 16) * 6.283, 6.283 / 16).rotateX(-Math.PI / 2),
        i % 2 ? '#e8cfae' : '#b8607c',
        g.at(68, 0.029, -2),
      );
    }
    g.add(new RingGeometry(9.3, 9.9, 48).rotateX(-Math.PI / 2), SEA, g.at(68, 0.029, -2));
    // bumper floor: steel plates in a red frame
    flat(g, CANDY, 12.2, 15.2, 70.5, -30, 0.039);
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 6; k++) {
        flat(g, (i + k) % 2 ? '#8d93a8' : '#79809a', 2.2, 2.3, 66 + i * 2.25, -36 + k * 2.4, 0.046);
      }
    }

    // ---------- the ticket gate, just inside from the middle
    for (const z of [-21.6, -13.4]) {
      b.box(SEA, 1.4, 5.4, 1.2, 53, 2.7, z, 0.09);
      b.box(CREAM, 1.6, 0.3, 1.4, 53, 5.5, z, 0.05);
      b.box(GOLD, 1.5, 0.25, 1.3, 53, 1.2, z, 0.03);
      b.ball(CANDY, 0.65, 53, 6.25, z, 0.07, 1, 10);
      cone(b, GOLD, 0.22, 0.8, 53, 7.2, z, 6, 0.03);
      b.box(INK, 0.1, 1, 0.7, 52.28, 2.4, z, 0);
      post(53, z, 0.65, 5.4);
    }
    const arch = [];
    for (let i = 0; i <= 10; i++) {
      arch.push([53, 5.6 + Math.sin((i / 10) * Math.PI) * 2.6, -21.6 + i * 0.82]);
    }
    for (let i = 0; i < 10; i++) {
      b.beam(CANDY, 0.22, arch[i], arch[i + 1], 0.05, 6);
      light(52.7, arch[i][1] + 0.05, arch[i][2]);
    }
    root.add(
      signAt(
        53,
        6.55,
        -17.5,
        -Math.PI / 2,
        3.1,
        0.7,
        (on, off) => {
          word(on, off, 'ADMIT ONE', 0, 0, 0.2, GOLD);
          frame(on, CANDY, 3, 0.58);
        },
        31,
      ),
    );
    // a turnstile somebody went through at speed
    b.cyl(STEEL, 0.22, 0.28, 1.1, 53, 0.55, -20.2, 0.04, 8);
    b.beam(STEEL, 0.07, [53, 1, -20.2], [52, 0.25, -18.9], 0.02, 5);
    b.beam(STEEL, 0.07, [53, 1, -20.2], [53.9, 1.25, -19.2], 0.02, 5);
    for (let i = 0; i < 16; i++) {
      flat(
        g,
        i % 3 ? GOLD : CREAM,
        0.5,
        0.24,
        53.5 + i * 0.55 + Math.sin(i * 2.1) * 0.6,
        -17 + Math.cos(i * 1.7) * 2.2,
        0.052 + i * 0.0002,
        i * 2.3,
      );
    }

    // ---------- the wheel and the coaster
    const big = wheel(b, glow, post),
      ride = coaster(b, post);
    root.add(big.spin, ...ride.train);
    // what runs it, and the cable
    b.box(GOLD, 2.4, 1.4, 1.6, 86, 0.7, -2.6, 0.08);
    b.box(IRON, 2.6, 0.2, 1.8, 86, 1.5, -2.6, 0.04);
    b.cyl(IRON, 0.18, 0.18, 1.1, 86.8, 2.1, -2.6, 0.03, 7);
    post(85.3, -2.6, 0.8, 1.5);
    post(86.7, -2.6, 0.8, 1.5);
    for (const [a, c] of [
      [
        [86, -3.4],
        [84.6, -6],
      ],
      [
        [84.6, -6],
        [86.2, -9.4],
      ],
      [
        [86.2, -9.4],
        [84.9, -10],
      ],
    ]) {
      b.beam(INK, 0.09, [a[0], 0.09, a[1]], [c[0], 0.09, c[1]], 0, 5);
    }
    // a car that did not make the turn, nose first in the ground
    b.thing('extra_coaster_car', 89.2, 0.8, 2, [0.9, 0.4, 0.25], 0.55, CANDY);
    post(89.2, 1.8, 0.7, 1.4);
    for (const [x, z] of [
      [88, 0.2],
      [90.2, 3.8],
      [86.8, 2.4],
    ]) {
      b.thing('shared_wheel', x, 0.08, z, [0, x, Math.PI / 2], 0.3);
    }
    for (const s of [-0.55, 0.55]) {
      b.beam(CANDY, 0.1, [89.6 + s, 4.4, -2.5], [89.6 + s, 3.3, -0.2], 0.03, 5);
      b.beam(CANDY, 0.1, [89.6 + s, 3.3, -0.2], [89.4 + s * 1.4, 1.8, 0.6], 0.03, 5);
    }
    b.beam(CREAM, 0.2, [89.6, 0, -2.5], [89.6, 4.2, -2.5], 0.05, 7);
    post(89.6, -2.5, 0.25, 4);

    // ---------- the bumper cars, where they stopped
    const car = (x, z, yaw, c, flip?) => {
      // its parts are turned and set down together, into the batch of everything else
      const M = new Matrix4()
        .makeRotationFromEuler(new Euler(0, yaw, flip ? 2.6 : 0, 'YXZ'))
        .setPosition(x, flip ? 1.25 : 0, z);
      const put = (geo, col, y, u, ink = 0.05) => b.add(geo, col, M.clone().multiply(b.at(0, y, u)), ink);
      put(new TorusGeometry(0.82, 0.2, 6, 14).rotateX(Math.PI / 2).scale(0.92, 1, 1.15), INK, 0.36, 0, 0);
      put(new CylinderGeometry(0.72, 0.82, 0.55, 12), c, 0.6, 0, 0.06);
      put(new SphereGeometry(0.52, 10, 6).scale(1, 0.6, 1), c, 0.82, 0.5);
      put(new BoxGeometry(0.7, 0.1, 0.6), INK, 0.9, -0.18, 0);
      put(new BoxGeometry(0.8, 0.6, 0.18), CREAM, 1.12, -0.55);
      for (const u of [-0.36, 0.36]) {
        b.add(new SphereGeometry(0.14, 6, 4), CREAM, M.clone().multiply(b.at(u, 0.88, 0.82)));
      }
      put(new CylinderGeometry(0.05, 0.05, 3.8, 4), IRON, 2.7, -0.65, 0);
      post(x, z, 0.85, 1.2);
    };
    car(68.2, -26.6, 0.7, CANDY);
    car(72.6, -27, 2.6, SEA);
    car(73, -31, -1.2, GOLD);
    car(68, -31.5, -2.4, SEA);
    car(72, -35.2, 0.2, CANDY, true);
    // the roof edge: a striped skirt, bulbs and the name
    const skirt = new Batch(),
      edge = new Batch();
    for (let i = 0; i < 11; i++) {
      for (const z of [-37.05, -22.95]) {
        cone(skirt, i % 2 ? CANDY : CREAM, 0.55, 0.7, 65.5 + i, 4.7, z, 4, 0, Math.PI / 4);
        light(65.5 + i, 6.12, z, edge);
      }
    }
    for (let i = 0; i < 13; i++) {
      for (const x of [64.95, 76.05]) {
        cone(skirt, i % 2 ? CANDY : CREAM, 0.55, 0.7, x, 4.7, -36 + i, 4, 0, Math.PI / 4);
        light(x, 6.12, -36 + i, edge);
      }
    }
    hang(skirt.mesh(mats.decor), [
      [70, 5, -24],
      [70, 5, -37],
      [65, 5, -30],
      [75, 5, -30],
    ]);
    hang(edge.mesh(glow), [
      [70, 5, -24],
      [70, 5, -37],
      [65, 5, -30],
      [75, 5, -30],
    ]);
    hang(
      signAt(
        70.5,
        9.7,
        -23.2,
        0,
        3.2,
        0.85,
        (on, off) => {
          word(on, off, 'DODGEMS', 0, 0, 0.25, SLIME);
          frame(on, CANDY, 3.05, 0.7);
        },
        33,
      ),
      [
        [68, 5, -24],
        [73, 5, -24],
      ],
    );
    const stilts = new Batch();
    for (const x of [68.5, 72.5]) {
      stilts.beam(IRON, 0.09, [x, 6, -23.3], [x, 9, -23.3], 0.03, 5);
    }
    hang(stilts.mesh(mats.decor), [
      [68, 5, -24],
      [72, 5, -24],
    ]);

    // ---------- the station: a striped canopy and its lever
    const top = new Batch();
    for (const z of [-35.8, -28.4]) {
      for (const x of [45.2, 48.6]) {
        top.beam(CREAM, 0.09, [x, 5, z], [x, 8, z], 0.03, 6);
      }
    }
    for (let i = 0; i < 8; i++) {
      top.box(i % 2 ? CREAM : CANDY, 4.2, 0.2, 1.05, 46.9, 8.15, -35.8 + i * 1.06, 0.04, [0, 0, -0.08]);
    }
    top.beam(IRON, 0.07, [48.4, 5, -30], [48.9, 6.1, -30], 0.02, 5);
    top.ball(CANDY, 0.17, 48.9, 6.1, -30, 0.03, 1, 7);
    hang(top.mesh(mats.decor, true), [
      [45, 4, -36],
      [48, 4, -29],
    ]);
    hang(
      signAt(
        48.7,
        9,
        -32.2,
        Math.PI / 2,
        1.6,
        0.65,
        (on, off) => {
          word(on, off, 'RIDE', 0, 0, 0.26, GOLD);
        },
        35,
      ),
      [
        [45, 4, -36],
        [45, 4, -29],
      ],
    );

    // ---------- the duck pond: they still go round
    disc(g, '#2c6f86', 4.6, 68, -2, 0.058, 22);
    disc(g, '#3f93a8', 3.5, 68, -2, 0.063, 20);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.283;
      b.box(
        i % 2 ? CREAM : SEA,
        1.36,
        0.34,
        0.5,
        68 + Math.cos(a) * 4.7,
        0.17,
        -2 + Math.sin(a) * 4.7,
        0.05,
        -a + Math.PI / 2,
      );
    }
    b.cyl(CREAM, 0.5, 0.7, 1.2, 68, 0.6, -2, 0.06, 10);
    b.cyl(SEA, 1.3, 0.3, 0.3, 68, 1.3, -2, 0.05, 12);
    post(68, -2, 0.75, 1.4);
    const ducks = new Batch();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283,
        x = Math.cos(a) * 2.8,
        z = Math.sin(a) * 2.8,
        fx = -Math.sin(a),
        fz = Math.cos(a);
      ducks.thing('extra_duck', x, 0.064, z, Math.atan2(fx, fz), 0.8, i == 4 ? CANDY : '');
    }
    // the big one on the spout
    b.thing('extra_duck', 68, 1.44, -2, -Math.PI / 2, 1.55);
    const pool = ducks.mesh(mats.decor, true);
    pool.position.set(68, 0, -2);
    root.add(pool);

    // ---------- the hot dog stand: a sausage you can see from the gate
    const dog = new Batch();
    for (const s of [-0.62, 0.62]) {
      dog.beam('#d99a52', 0.55, [49 + s, 4.25, 3.4], [49 + s, 4.25, 7.6], 0.07, 10);
      for (const z of [3.4, 7.6]) {
        dog.ball('#d99a52', 0.55, 49 + s, 4.25, z, 0.06, 1, 10);
      }
    }
    dog.beam('#b5452f', 0.48, [49, 4.75, 2.8], [49, 4.75, 8.2], 0.07, 10);
    for (const z of [2.8, 8.2]) {
      dog.ball('#b5452f', 0.48, 49, 4.75, z, 0.06, 1, 10);
    }
    for (let i = 0; i < 10; i++) {
      dog.beam(
        GOLD,
        0.11,
        [48.75 + (i % 2) * 0.5, 5.24, 3.2 + i * 0.46],
        [48.75 + ((i + 1) % 2) * 0.5, 5.24, 3.66 + i * 0.46],
        0,
        5,
      );
    }
    for (let i = 0; i < 6; i++) {
      dog.box(i % 2 ? CREAM : CANDY, 5, 0.18, 0.9, 49.2, 3.2, 3.25 + i * 0.9, 0.04);
    }
    hang(dog.mesh(mats.decor, true), [
      [51, 2, 3],
      [51, 2, 7],
    ]);
    for (const z of [3.5, 7.5]) {
      b.beam(STEEL, 0.1, [47.3, 0, z], [47.3, 3.1, z], 0.03, 6);
      post(47.3, z, 0.14, 3.1);
    }
    hang(
      signAt(
        51.75,
        2.55,
        5.5,
        Math.PI / 2,
        1.7,
        0.5,
        (on, off) => {
          word(on, off, 'DOGS', 0, 0, 0.18, CANDY);
        },
        37,
      ),
      [
        [51, 2, 3],
        [51, 2, 7],
      ],
    );

    // ---------- the balloon man left his cart
    const bunch = new Batch();
    b.box(SEA, 2, 0.9, 1.2, 50, 0.95, -8.5, 0.07);
    b.box(CREAM, 2.2, 0.14, 1.4, 50, 1.46, -8.5, 0.04);
    post(49.5, -8.5, 0.65, 1.5);
    post(50.5, -8.5, 0.65, 1.5);
    for (const x of [49.2, 50.8]) {
      b.thing('shared_wheel', x, 0.45, -7.85, Math.PI / 2, 0.56);
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.35 + (i % 3) * 0.42,
        x = Math.cos(a) * r,
        y = 2.3 + (i % 4) * 0.55 + (i < 3 ? 1 : 0),
        z = Math.sin(a) * r;
      bunch.beam(CREAM, 0.015, [0, 0, 0], [x, y - 0.1, z], 0, 3);
      bunch.thing('extra_balloon', x, y - 0.14, z, Math.atan2(x, z), 0.57, GAY[i % 3]);
    }
    const balloons = bunch.mesh(mats.decor, true);
    balloons.position.set(50.4, 1.5, -8.5);
    root.add(balloons);
    // three got away and one bit the dust
    for (const [x, y, z, c] of [
      [66.6, 4.5, -36, CANDY],
      [67.5, 4.55, -35.4, GOLD],
      [74, 4.5, -25.5, SEA],
    ] as [number, number, number, string][]) {
      b.thing('extra_balloon', x, y - 0.5, z, x * 2, 0.5, c);
      b.beam(CREAM, 0.015, [x, y - 0.4, z], [x + 0.2, y - 1.7, z], 0, 3);
    }

    // ---------- the high striker, its bell high over the south west
    b.box(CANDY, 2.2, 0.5, 2.2, 55, 0.25, 33.5, 0.07);
    b.box(CREAM, 0.7, 9, 0.3, 55, 4.9, 33.5, 0.07);
    post(55, 33.5, 0.6, 9);
    for (let i = 0; i < 8; i++) {
      b.box(GAY[i % 3], 0.5, 0.5, 0.12, 55, 1.4 + i, 33.28, 0.02);
    }
    b.ball(GOLD, 0.75, 55, 9.9, 33.5, 0.08, 0.85, 12);
    b.box(IRON, 0.6, 0.25, 0.45, 55, 1.6, 33.1, 0.03);
    b.beam('#b57d52', 0.09, [54, 0.3, 31.6], [55.6, 0.65, 32.4], 0.03, 6);
    b.box(IRON, 0.75, 0.45, 0.45, 53.9, 0.4, 31.55, 0.05, 0.45);
    for (let i = 0; i < 8; i++) {
      light(55.44, 1.4 + i, 33.3);
    }

    // ---------- the carousel: horses that grin, one pole bent
    const CX = 49.8,
      CZ = 27;
    b.cyl(SEA, 4.2, 4.4, 0.24, CX, 0.12, CZ, 0.06, 20);
    b.cyl(CREAM, 3.7, 3.7, 0.06, CX, 0.27, CZ, 0, 20);
    b.cyl(CREAM, 0.55, 0.65, 5, CX, 2.5, CZ, 0.07, 12);
    post(CX, CZ, 0.7, 5);
    for (let i = 0; i < 12; i++) {
      b.add(
        new ConeGeometry(4.6, 2, 2, 1, true, (i / 12) * 6.283, 6.283 / 12),
        i % 2 ? CANDY : CREAM,
        b.at(CX, 6, CZ),
        0,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      cone(b, i % 2 ? GOLD : SEA, 0.45, 0.6, CX + Math.sin(a) * 4.4, 4.75, CZ + Math.cos(a) * 4.4, 4, 0, a);
      light(CX + Math.sin(a) * 4.6, 5.15, CZ + Math.cos(a) * 4.6);
    }
    b.ball(GOLD, 0.4, CX, 7.2, CZ, 0.05, 1, 9);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.5,
        x = CX + Math.sin(a) * 3,
        z = CZ + Math.cos(a) * 3,
        dx = Math.cos(a),
        dz = -Math.sin(a),
        bent = i == 2 ? 0.16 : 0;
      // every other one is up, on a longer pole
      const lift = (i % 2) * 0.35;
      if (lift) {
        b.beam('#ffd968', 0.06, [x, 0.25, z], [x, 0.45 + lift, z], 0.02, 6);
      }
      b.thing('extra_carousel_mount', x, lift, z, [0, Math.atan2(dx, dz), bent], 0.8, [GOLD, '', CANDY, SEA, ''][i]);
      post(x, z, 0.35, 2);
    }

    // ---------- the shooting gallery: tin skulls on a rail, and prizes nobody won
    const rows: any[] = [new Batch(), new Batch()];
    rows.forEach((row, n) => {
      for (let i = 0; i < 5; i++) {
        const z = i * 1.8 - 3.6,
          y = 1.6 + n * 1.3;
        row.thing('extra_skel_skull', 0, y - 0.42, z, -Math.PI / 2, 1.9);
        row.beam(IRON, 0.04, [0, y - 0.4, z], [0, y - 0.65, z], 0, 4);
      }
      const o = row.mesh(mats.decor, true);
      o.position.set(89.4 - n * 0.5, 0, 29.5);
      root.add(o);
      rows[n] = o;
    });
    for (const y of [0.9, 2.2]) {
      b.box(IRON, 0.16, 0.14, 11, 89.6 - Number(y > 1) * 0.5, y, 29.5, 0.03);
    }
    const prize = new Batch();
    for (const [z, c] of [
      [25.6, '#b07040'],
      [29.5, CANDY],
      [33.4, SEA],
    ] as [number, string][]) {
      prize.ball(c, 0.5, 85.5, 3.7, z, 0.05, 1, 9);
      prize.ball(c, 0.36, 85.5, 4.3, z, 0.04, 1, 8);
      prize.ball(CREAM, 0.2, 85.2, 4.2, z, 0.02, 0.8, 7);
      for (const u of [-0.34, 0.34]) {
        prize.ball(c, 0.16, 85.5, 4.5, z + u, 0.03, 1, 6);
      }
      for (const u of [-0.11, 0.11]) {
        prize.ball(INK, 0.06, 85.18, 4.4, z + u, 0, 1, 4);
      }
    }
    hang(prize.mesh(mats.decor, true), [
      [85, 5, 25],
      [85, 5, 29],
      [85, 5, 33],
    ]);
    const front = new Batch();
    for (let i = 0; i < 13; i++) {
      cone(front, i % 2 ? CREAM : CANDY, 0.55, 0.8, 84.95, 4.75, 23.5 + i, 4, 0, Math.PI / 4);
      light(84.75, 5.2, 23.5 + i, front, GOLD);
    }
    hang(front.mesh(mats.decor), [
      [85, 5, 24],
      [85, 5, 29],
      [85, 5, 34],
    ]);
    hang(
      signAt(
        85,
        7.1,
        29.5,
        -Math.PI / 2,
        2.4,
        1,
        (on, off) => {
          word(on, off, 'WIN', 0, 0, 0.36, GOLD);
          frame(on, CANDY, 2.2, 0.85);
        },
        39,
      ),
      [
        [85, 5, 27],
        [85, 5, 32],
      ],
    );

    // ---------- the haunted house wears a face
    const face = new Batch(),
      eyes = new Batch();
    for (const x of [66.4, 72.6]) {
      const lean = x < 70 ? -1 : 1,
        oval = (to, c, r, y, z) =>
          to.add(
            new CylinderGeometry(r, r, 0.12, 16).rotateX(Math.PI / 2).scale(1.25, 0.72, 1),
            c,
            to.at(x, y, z, 0, 0, lean * 0.2),
            0,
          );
      oval(face, INK, 1.25, 7.3, 22.92);
      oval(eyes, GOLD, 1, 7.3, 22.83);
      oval(eyes, '#ff5a2a', 0.55, 7.2, 22.76);
      eyes.box(INK, 0.2, 0.75, 0.06, x - lean * 0.15, 7.2, 22.68, 0);
      face.box(NIGHT, 3.5, 0.6, 0.5, x, 8.05, 22.62, 0.07, [0, 0, lean * 0.33]);
    }
    for (let i = 0; i < 6; i++) {
      face.add(
        new ConeGeometry(0.28, i % 2 ? 0.7 : 1.15, 5),
        CREAM,
        face.at(71.25 + i * 0.5, 4.1 - (i % 2 ? 0.35 : 0.57), 22.75, Math.PI, 0, 0),
        0.04,
      );
    }
    face.box(CANDY, 3.5, 0.3, 0.3, 72.5, 4.25, 22.8, 0.06);
    hang(face.mesh(mats.decor, true), [
      [66, 7, 23],
      [72, 7, 23],
      [70, 4, 23],
    ]);
    hang(odd(eyes.mesh(glow), 41), [
      [66, 7, 23],
      [72, 7, 23],
    ]);
    flat(g, '#c93a5c', 2.4, 3.4, 72.5, 20.9, 0.061);
    disc(g, '#c93a5c', 1.2, 72.5, 19.9, 0.066, 12);
    flat(g, '#8f2440', 0.16, 3, 72.5, 20.9, 0.071);
    const inn = signAt(
      68,
      11.9,
      23.3,
      Math.PI,
      3.9,
      0.85,
      (on, off, back) => {
        word(on, off, 'SCREAM INN', 0, 0, 0.25, SLIME, 9);
        frame(on, '#b06bff', 3.75, 0.7);
        for (const x of [-2.6, 2.6]) {
          back.beam(IRON, 0.1, [x, -2, 0], [x, -0.8, 0], 0.03, 6);
        }
      },
      43,
    );
    inn.rotation.z = 0.05;
    hang(inn, [
      [65, 10, 23],
      [71, 10, 23],
    ]);
    // the witch hat on the turret, and what flies round it
    const hat = new Batch();
    cone(hat, DUSK, 2.5, 4.6, 74.5, 17.3, 24.5, 4, 0.1, Math.PI / 4);
    hat.box(BONE, 3.5, 0.25, 3.5, 74.5, 15.1, 24.5, 0.06);
    hat.beam(IRON, 0.06, [74.5, 19.4, 24.5], [74.8, 21, 24.5], 0.02, 5);
    hat.box(INK, 1.1, 0.3, 0.08, 74.9, 20.6, 24.5, 0, [0, 0.5, 0.15]);
    hang(hat.mesh(mats.decor, true), [
      [73, 14, 23],
      [75, 14, 25],
      [75, 14, 23],
    ]);
    const wings = new Batch();
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047,
        r = 2.8 + (i % 3) * 0.7,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        y = (i % 2) * 1.3;
      wings.ball(INK, 0.18, x, y, z, 0, 1, 6);
      for (const s of [-1, 1]) {
        wings.box('#2a1c40', 0.7, 0.04, 0.3, x + Math.cos(a) * s * 0.42, y + 0.15, z + Math.sin(a) * s * 0.42, 0, [
          0,
          -a,
          s * 0.45,
        ]);
      }
    }
    const bats = wings.mesh(mats.decor);
    bats.position.set(74.5, 17, 24.5);
    root.add(bats);
    // inside: old boards, family who watch you pass, a coffin somebody left open
    flat(g, '#6b4a5e', 11, 13, 69.5, 30.5, 0.029);
    for (let i = 0; i < 7; i++) {
      flat(g, '#57394e', 11, 0.12, 69.5, 25 + i * 1.8, 0.035);
    }
    flat(g, CANDY, 1.8, 7, 72.5, 27.5, 0.041);
    const art = new Batch(),
      stare = new Batch();
    // turn: the way one looks at it from, as on a wall that faces it
    const portrait = (x, y, z, turn) => {
      const dx = Math.sin(turn),
        dz = Math.cos(turn),
        s = 0.82;
      art.thing('extra_frame', x, y, z, turn, s, GOLD).thing('extra_portrait', x, y, z, turn, s);
      for (const u of [-0.17, 0.17]) {
        stare.box(
          SLIME,
          0.07,
          0.07,
          0.03,
          x + dz * u * s + dx * 0.35 * s,
          y + 0.12 * s,
          z - dx * u * s + dz * 0.35 * s,
          0,
          turn,
        );
      }
    };
    portrait(68, 2.2, 29.5, Math.PI / 2);
    portrait(71.5, 2.2, 31, Math.PI);
    portrait(70.5, 7.2, 31, 0);
    portrait(69, 7.2, 28, Math.PI / 2);
    hang(art.mesh(mats.decor), [
      [67, 2, 29],
      [71, 2, 31],
      [70, 7, 30],
      [68, 7, 28],
    ]);
    hang(stare.mesh(glow), [
      [67, 2, 29],
      [71, 2, 31],
      [70, 7, 30],
      [68, 7, 28],
    ]);
    const paint = new Batch();
    word(paint, paint, 'NO ESCAPE', 0, 0, 0.14, '#ff3b53');
    const said = paint.mesh(glow);
    said.position.set(72, 2.4, 31.87);
    hang(said, [
      [70, 2, 31],
      [72, 2, 31],
    ]);
    b.box('#7a4a30', 0.7, 2.6, 1.3, 74.6, 1.3, 27, 0.07);
    b.box(INK, 0.1, 2.2, 0.95, 74.25, 1.3, 27, 0);
    post(74.6, 27, 0.55, 2.6);
    skeleton(b, 74.08, 0.95, 27, -Math.PI / 2, {
      arms: [
        [0, 0.15],
        [0.6, 0.1],
      ],
    });
    b.box('#7a4a30', 0.16, 2.5, 1.2, 73.6, 1.15, 28.5, 0.06, [0, 0.5, -0.25]);
    for (const [x, z, sx, sz] of [
      [64, 24, 1, 1],
      [75, 37, -1, -1],
      [64, 37, 1, -1],
      [75, 24, -1, 1],
    ]) {
      for (const y of [3.9, 8.9]) {
        for (let i = 0; i < 3; i++) {
          b.beam(CREAM, 0.012, [x, y, z], [x + sx * (0.4 + i * 0.5), y - 0.2, z + sz * (1.4 - i * 0.5)], 0, 3);
        }
        b.beam(CREAM, 0.012, [x + sx * 0.25, y - 0.1, z + sz * 0.9], [x + sx * 0.9, y - 0.1, z + sz * 0.25], 0, 3);
      }
    }

    // pumpkins at the doors, webs, and candles upstairs
    for (const [x, z, s] of [
      [70.2, 22.4, 0.6],
      [74.8, 22.3, 0.42],
      [62.4, 28.2, 0.5],
      [76.6, 33.4, 0.55],
      [62.5, 38.4, 0.45],
    ]) {
      b.ball('#ff8a3c', s, x, s * 0.75, z, 0.05, 0.8, 10);
      b.cyl('#3f7a45', 0.07, 0.1, 0.25, x, s * 1.5, z, 0.02, 5);
      for (const u of [-0.3, 0.3]) {
        lights.box(GOLD, s * 0.24, s * 0.2, 0.06, x + u * s, s * 0.9, z - s * 0.96, 0);
      }
      lights.box(GOLD, s * 0.8, s * 0.14, 0.06, x, s * 0.52, z - s * 0.96, 0);
    }
    const wax = new Batch();
    for (const [x, z] of [
      [64.4, 24.4],
      [74.4, 36.4],
      [64.4, 36.4],
    ]) {
      b.thing('extra_candle', x, 0, z, 0, 1.5);
      wax.thing('extra_candle', x, 5, z, 0, 1.5);
    }
    hang(wax.mesh(mats.decor), [
      [64, 4, 24],
      [74, 4, 36],
      [64, 4, 36],
    ]);
    // somebody in a sheet never left
    b.cyl(CREAM, 0.42, 0.85, 1.7, 63.5, 0.85, 42, 0.06, 10);
    b.ball(CREAM, 0.46, 63.5, 1.85, 42, 0.06, 1, 10);
    for (const u of [-0.16, 0.16]) {
      b.ball(INK, 0.1, 63.5 + u, 1.95, 42.42, 0, 1.3, 6);
    }
    post(63.5, 42, 0.6, 2.2);

    // ---------- bulbs on strings over the midway, and lamps
    const mast = (x, z, h = 7.6) => {
      b.beam(CREAM, 0.13, [x, 0, z], [x, h, z], 0.04, 7);
      b.ball(CANDY, 0.24, x, h + 0.15, z, 0.04, 1, 7);
      post(x, z, 0.18, h);
    };
    for (const [x, z] of [
      [55.6, -12],
      [64, 9.5],
      [75.4, -12],
      [83.4, 9.5],
      [55.6, 9.5],
    ]) {
      mast(x, z);
    }
    string([55.6, 7.5, -12], [64, 7.5, 9.5], 1.2, 16);
    string([64, 7.5, 9.5], [75.4, 7.5, -12], 1.4, 18);
    string([75.4, 7.5, -12], [83.4, 7.5, 9.5], 1.2, 16);
    string([55.6, 7.5, 9.5], [55.6, 7.5, -12], 1.3, 14);
    for (const l of [
      [45.9, -11, 0, 0],
      [84, 38.5, 2.6, 1],
      [56, 38.6, -2.2, 0],
      [84, -41, 2.3, 0],
    ]) {
      lamp(...l, b);
    }

    bulb.dispose();
    const halves = chase.map((c) => c.mesh(glow));
    root.add(...halves);
    return (t) => {
      big.tick(t);
      ride.tick(t);
      const k = (t * 1.6) % 1 < 0.5;
      halves[0].visible = k || t % 7 > 2;
      halves[1].visible = !k || t % 7 > 2;
      pool.rotation.y = -t * 0.22;
      pool.position.y = Math.sin(t * 2.2) * 0.04;
      balloons.rotation.set(Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.3) * 0.3, Math.sin(t * 1.1) * 0.07);
      rows[0].position.z = 29.5 + Math.sin(t * 0.9) * 1.4;
      rows[1].position.z = 29.5 - Math.sin(t * 1.25) * 1.4;
      bats.rotation.y = t * 0.9;
      bats.position.y = 17 + Math.sin(t * 1.7) * 0.5;
    };
  },
};
