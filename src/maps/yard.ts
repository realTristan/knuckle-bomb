// The training yard.
import { V } from '../core.ts';
import {
  Plan,
  Batch,
  rise,
  planter,
  crateStack,
  container,
  palm,
  pad,
  land,
  stripe,
  newMap,
  spot,
  hash,
  mats,
  YEL,
  CREAM,
  PINK,
  CYAN,
} from '../world/build.ts';

export const SCULPTS = ['zombieride'];
export function practice() {
  const m = newMap('yard', 30, 42, 4);
  // two high floors and a flat roof. Doors north, east and west, wide ramps up
  const tower = new Plan('tower'),
    X = -26,
    Z = -8,
    W = 12;
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < W; z++) {
        const ex = x == 0 || x == W - 1,
          ez = z == 0 || z == W - 1,
          c = ex ? z : x,
          slab = y % 6 == 5;
        if (!slab && !ex && !ez) {
          continue;
        }
        const glass = !slab && !(ex && ez) && (y % 6 == 2 || y % 6 == 3) && c % 3;
        if (!(glass && y > 5)) {
          let colour;
          if (glass) {
            colour = '#3b2b66';
          } else if (slab && (ex || ez)) {
            colour = CREAM;
          } else if (slab) {
            colour = '#b9aec2';
          } else {
            colour = '#ffb52e';
          }
          tower.set(X + x, y, Z + z, colour, {
            glass: glass ? 1 : 0,
          });
        }
      }
    }
  }
  const door = (x, y, z, w, d) => {
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < w; i++) {
        for (let k = 0; k < d; k++) {
          tower.del(x + i, y + j, z + k);
        }
      }
    }
  };
  door(X + 3, 0, Z, 5, 1);
  door(X, 0, Z + 4, 1, 5);
  door(X + W - 1, 0, Z + 4, 1, 5);
  door(X + 3, 6, Z + W - 1, 5, 1);
  // outside to the first floor, inside from there to the roof
  rise(tower, -20, 0, 4, 6, 4, 'w', 1, (i) => stripe(i), 9);
  tower.fill(-23, 0, 4, 3, 6, 4, '#8d7f99');
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 4; k++) {
      tower.del(-19 + k, 11, -5 + i);
    }
  }
  rise(tower, -19, 6, -5, 6, 4, 'n', 1, (i) => stripe(i), 0);
  const wall = new Plan('wall', { hard: 1 });
  const C = ['#ee2f78', '#ff8a1e', '#ffcb1f', '#35c46a', '#2f6df6', '#7c3df0'];
  wall.fill(-26, 0, -32, 12, 14, 2, (i, j) => (hash(i, j * 7) < 0.16 ? CREAM : C[Math.floor(j / 2.4) % 6]));
  wall.fill(-26, 0, -35, 4, 6, 3, '#8d7f99');
  wall.fill(-22, 0, -35, 4, 10, 3, '#a497b0');
  const track = new Plan('track', { hard: 1 });
  track.ramp(18, 10, 6, 5, 'n', 3, (i) => stripe(i));
  track.fill(18, 0, 6, 5, 2, 4, (i, j, k) => ((i + k) % 2 ? CREAM : CYAN));
  track.ramp(18, -13, 4, 5, 's', 2, (i) => stripe(i));
  track.ramp(18, -32, 6, 5, 'n', 2, (i) => stripe(i));
  track.fill(18, 0, -35, 5, 3, 3, CYAN);
  // a jump line from block to block, higher every time, from the tower to the climbing wall
  const jump = new Plan('jump', { hard: 1 });
  [
    [-15, -13, 3],
    [-22, -17, 5],
    [-15, -21, 8],
    [-22, -25, 11],
  ].forEach(([x, z, h], i) => {
    jump.fill(x, 0, z, 3, h - 1, 3, '#8d7f99');
    jump.fill(x, h - 1, z, 3, 1, 3, (a, _, c) => ((a + c) % 2 ? CREAM : C[i]));
  });
  const props = new Plan('props');
  // what stands around keeps to the edges
  crateStack(props, -30, 17);
  planter(props, -30, 9, 1, 4);
  container(props, -30, -21, '#2f6df6', '#4a82f8');
  container(props, 8, -42, '#ff8a1e', '#ffa047');
  for (let i = 0; i < 4; i++) {
    props.set(-3 + i, 0, -28, stripe(i));
  }
  m.plans = [tower, wall, track, jump, props];

  const b = new Batch(),
    g = new Batch();
  land(g, 36, 48);
  const flat = (c, w, d, x, z, y) => g.box(c, w, 0.04, d, x, y - 0.02, z, 0);
  flat(CREAM, 60, 84, 0, 0, 0.03);
  flat('#7fd8f0', 16, 82, 0, 0, 0.045);
  flat('#4d4463', 10, 78, 20.5, 0, 0.045);
  flat('#ffd968', 14, 14, -20, -1, 0.045);
  flat('#ffb3d0', 14, 24, -20, -25, 0.045);
  for (let i = -9; i < 10; i++) {
    flat(CREAM, 0.3, 1.8, 24.8, i * 4, 0.06);
  }
  for (let i = 1; i < 7; i++) {
    flat(CREAM, 16, 0.35, 0, 33 - i * 10, 0.06);
    m.labels.push({ t: i + '0', x: -4.6, y: 0.075, z: 33 - i * 10 + 1.5, w: 7, flat: 1 });
  }
  flat(YEL, 16, 0.6, 0, 30.5, 0.06);
  // low fence all round
  for (let i = -30; i < 30; i += 2) {
    for (const z of [-42.6, 42.6]) {
      b.box((i / 2) & 1 ? PINK : CREAM, 2, 1, 0.5, i + 1, 0.5, z, 0.05);
    }
  }
  for (let i = -42; i < 42; i += 2) {
    for (const x of [-30.6, 30.6]) {
      b.box((i / 2) & 1 ? PINK : CREAM, 0.5, 1, 2, x, 0.5, i + 1, 0.05);
    }
  }
  for (const [x, z, h, l] of [
    [-29.4, 40.5, 6, 1],
    [29.4, 40.5, 7, 3],
    [29.4, -40.5, 6, 4],
    [-8, -41.5, 7, 5],
    [-29.6, 26, 5.6, 2],
  ]) {
    palm(b, m, x, z, h, l);
  }
  for (const [x, z] of [
    [-12, 14],
    [-9, -29],
    [13, 7],
  ]) {
    pad(b, m, x, 0, z);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  m.labels.push(
    { t: 'BREAK', c: '#ffe27a', x: -13.96, y: 8.5, z: -2, w: 5, ry: Math.PI / 2 },
    { t: 'CLIMB', c: '#ffe27a', x: -20, y: 12.4, z: -29.96, w: 6 },
  );
  m.spawns = [spot(0, 0, 35, 0), spot(-4, 0, 37, 0), spot(4, 0, 37, 0), spot(-15, 0, 23, 0)];
  m.crates = [V(-11, 0, 31), V(11, 0, 31), V(-22, 12, -2), V(-20, 14, -31.5), V(20.5, 2, 8), V(0, 0, -37)];
  m.spots = {
    buggy: spot(18, 0, 30, 0),
    buggy2: spot(18, 0, 36, 0),
    tank: spot(23.5, 0, 30.5, 0),
    chopper: spot(-20, 0, 33, 0),
    banana: V(0, 0, 25),
    dummies: [V(-3, 0, 20), V(3, 0, 8), V(-4, 0, -16), V(4.5, 0, -31), V(-22, 6, -2)],
    rails: [
      { a: V(-6.5, 0, -4), b: V(6.5, 0, -4) },
      { a: V(-6.5, 0, -23), b: V(6.5, 0, -23) },
    ],
    power: [
      V(-20.5, 5, -15.5),
      V(-13.5, 3, -11.5),
      V(-20, 14, -31.5),
      V(20.5, 2, 8),
      V(20.5, 3, -33.5),
      V(-4, 0, 30),
      V(12, 0, 0),
      V(-14, 0, 9),
    ],
  };
  // one of each thing that reacts, in a row to try them
  m.props = [
    { k: 'pump', x: 9, z: -25 },
    { k: 'gas', x: 9, z: -19.9 },
    { k: 'barrel', x: 9, z: -14.9 },
    { k: 'tire', x: 9, z: -9.6 },
    { k: 'hydrant', x: 9, z: -4.4 },
    { k: 'vend', x: 9, z: 0.7 },
    { k: 'trash', x: 9, z: 5.9 },
    { k: 'cone', x: 9, z: 10.8 },
    { k: 'ball', x: 9, z: 15.8 },
    { k: 'glass', x: 9, z: 20.8 },
    { k: 'bell', x: 9, z: 25.5 },
  ];
  return m;
}
