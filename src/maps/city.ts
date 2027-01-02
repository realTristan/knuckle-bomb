// The city on its little island: where it all began, and the picture behind the menu.
import * as THREE from 'three';
import { G, V } from '../core.ts';
import {
  Plan,
  Batch,
  thing,
  building,
  planter,
  crateStack,
  container,
  palm,
  umbrella,
  pad,
  land,
  stripe,
  newMap,
  fix,
  spot,
  blockAt,
  mats,
  YEL,
  CREAM,
  PINK,
  CYAN,
  WAIT,
} from '../world/build.ts';
import { dress } from './dress.ts';
import { herd } from './herd.ts';
import { cells } from './cover.ts';
import { disc, where } from '../world/shapes.ts';

export const SCULPTS = ['landmarks', 'extra', 'mapthingsb'];

export { duel } from '../world/duel.ts';
// like building(), with ground doors 5 m high and stairs 4 m wide
function roomy(name, x0, z0, w, d, h, paint, glass, o) {
  const p = building(name, x0, z0, w, d, h, paint, glass, o);
  for (const [side, off, wide, fl = 0] of o.open) {
    for (let i = 0; i < wide; i++) {
      let x;
      if (side == 'w') {
        x = 0;
      } else if (side == 'e') {
        x = w - 1;
      } else {
        x = off + i;
      }
      let z;
      if (side == 'n') {
        z = 0;
      } else if (side == 's') {
        z = d - 1;
      } else {
        z = off + i;
      }

      p.del(x0 + x, fl * 5 + (fl ? 3 : 4), z0 + z);
    }
  }
  // the two rows of each flight, copied once more
  for (let f = 0; f < h / 5; f++) {
    const south = (f % 2 == 1) != !!o.flip,
      x1 = x0 + (f % 2 ? w - 7 : 2);
    for (let x = x1; x < x1 + 5; x++) {
      for (let y = f * 5; y < f * 5 + 5; y++) {
        for (const r of [3, 4]) {
          const at = (r) => z0 + (south ? d - 1 - r : r),
            q = p.cells.get(x + ',' + y + ',' + at(2));
          if (q) {
            p.set(x, y, at(r), q.c, { a: q.a, bx: q.bx, bz: q.bz });
          } else {
            p.del(x, y, at(r));
          }
        }
      }
    }
  }
  return p;
}

// two hoops, a pointed hat and a face for the water tank
function watertank(m) {
  const bits = [
    {
      n: 'tankface',
      at: [-19.5 + 1.82, 12, -19.5 + 1.82],
      yaw: Math.PI / 4,
      hold: [
        [-18, 11, -19],
        [-19, 12, -18],
      ],
    },
  ] as any[];
  [
    [0, 0],
    [0, -3],
    [-3, -3],
    [-3, 0],
  ].forEach(([a, b], i) => {
    // the quarter towards +x and +z first, then round
    const at = [-19.5, 10, -19.5],
      yaw = (i * Math.PI) / 2;
    bits.push({ n: 'tankhoop', at, yaw, hold: cells([a ? -22 : -19, 10, b ? -22 : -19, 2, 1, 1]) });
    bits.push({ n: 'tankhat', at, yaw, hold: cells([a ? -21 : -20, 14, b ? -21 : -20, 2, 1, 2]) });
  });
  herd(m, bits);
}

// the monke on the roof of the arcade: the pixels it is built of, blown round, with a face on both sides
function roofmonke(m) {
  const at = [-31.5, 16, -36.5],
    part = (n, c0, c1, r0, r1) => {
      const hold = [];
      for (let j = r0; j < r1; j++) {
        for (let i = c0; i < c1; i++) {
          hold.push([-37 + i, 23 - j, -37]);
        }
      }
      return { n, at, hold };
    };
  herd(m, [
    part('monke0', 0, 6, 0, 4),
    part('monke1', 6, 11, 0, 4),
    part('monke2', 0, 6, 4, 8),
    part('monke3', 6, 11, 4, 8),
    { n: 'monkeeyes', at, hold: cells([-36, 18, -37, 9, 4, 1]) },
  ]);
}

export function match() {
  const m = newMap('city', 48, 48, WAIT),
    P = [];
  const bank = roomy('bank', -5, -5, 10, 10, 25, '#ffb52e', '#3b2b66', {
    open: [
      ['s', 3, 4],
      ['e', 3, 4],
      ['w', 3, 4],
      ['e', 3, 4, 1],
      ['w', 3, 4, 1],
      ['w', 3, 4, 2],
      ['e', 3, 4, 3],
      ['w', 3, 4, 4],
      ['e', 3, 4, 4],
    ],
  });
  bank.fill(-3, 25, 0, 1, 2, 1, '#8d93a8');
  const arcade = roomy('arcade', -38, -38, 13, 10, 15, '#f5547f', CYAN, {
    open: [
      ['s', 4, 5],
      ['e', 3, 4],
      ['w', 4, 4],
      ['w', 3, 4, 1],
      ['e', 3, 4, 1],
      ['w', 3, 4, 2],
    ],
  });
  // game machines, all against the back wall
  for (const x of [-37, -36, -29, -28]) {
    arcade.set(x, 0, -30, '#7c3df0');
    arcade.set(x, 1, -30, CYAN, { glass: 1 });
  }
  // a monkey made of pixels on the roof
  [
    '00111111100',
    '01111111110',
    '11100100111',
    '11100100111',
    '01111111110',
    '00110001100',
    '00111111100',
    '00011111000',
  ].forEach((r, j) => {
    for (let i = 0; i < 11; i++) {
      if (r[i] == '1') {
        arcade.set(-37 + i, 16 + 7 - j, -37, j % 2 ? '#35e07a' : '#4cf08c');
      }
    }
  });
  roofmonke(m);
  arcade.fill(-36, 15, -37, 1, 2, 1, '#8d93a8');
  arcade.fill(-28, 15, -37, 1, 2, 1, '#8d93a8');
  arcade.fill(-34, 15, -37, 1, 1, 1, '#8d93a8');
  arcade.fill(-33, 15, -37, 5, 1, 1, '#8d93a8');
  for (let k = -34; k < -30; k++) {
    arcade.del(-26, 15, k);
  }
  const hotel = roomy('hotel', 24, -38, 13, 13, 20, '#ffe9c9', '#2f9fd0', {
    open: [
      ['s', 4, 5],
      ['w', 4, 4],
      ['e', 5, 4, 1],
      ['w', 5, 4, 1],
      ['e', 5, 4, 2],
      ['s', 4, 4, 2],
      ['w', 4, 4, 3],
      ['e', 5, 4, 3],
    ],
  });
  hotel.fill(28, 19, -34, 5, 1, 5, '#37d3f5', { glass: 1 });
  for (const [i, k] of [
    [27, -35],
    [33, -35],
    [27, -29],
    [35, -28],
  ]) {
    hotel.set(i, 20, k, PINK);
  }
  const garage = roomy('garage', -38, 24, 13, 10, 10, '#ff7f3d', '#3b2b66', {
    flip: 1,
    open: [
      ['n', 4, 5],
      ['e', 3, 4],
      ['w', 3, 4],
      ['e', 3, 4, 1],
      ['w', 3, 4, 1],
    ],
  });
  for (let i = 0; i < 5; i++) {
    for (const q of [0, 4]) {
      garage.set(-34 + q, 9, 27 + Math.min(i, 3), CREAM);
    }
  }
  const site = roomy('site', 25, 25, 10, 10, 20, '#23a99b', CYAN, {
    frame: 1,
    floor: '#d9a866',
    band: '#23a99b',
    open: [
      ['n', 1, 8],
      ['s', 1, 8],
      ['w', 1, 8],
      ['e', 1, 8],
    ],
  });
  for (const [x, z] of [
    [31, 28],
    [32, 28],
    [32, 29],
    [31, 29],
    [33, 29],
  ]) {
    site.del(x, 19, z);
  }
  for (let i = 26; i < 34; i++) {
    if (i % 4) {
      site.del(i, 20, 25);
    }
    if (i % 3) {
      site.del(i, 20, 34);
    }
    site.del(25, 20, i);
  }
  const arch = roomy('arch', -38, -5, 10, 10, 15, '#8c5cf0', '#ffe27a', {
    open: [
      ['w', 3, 5],
      ['e', 3, 5],
      ['e', 3, 4, 1],
      ['w', 3, 4, 1],
      ['e', 3, 4, 2],
      ['w', 3, 4, 2],
    ],
  });
  const diner = roomy('diner', 29, -16, 10, 9, 5, '#35b7d8', '#fff3b0', {
    open: [
      ['w', 4, 4],
      ['s', 5, 4],
      ['e', 3, 4],
    ],
  });
  diner.set(36, 0, -15, CREAM);
  diner.set(37, 0, -15, PINK);
  const bridge = new Plan('bridge');
  bridge.fill(-25, 14, -34, 49, 1, 3, (i) => (i % 2 ? '#a86d46' : '#c08050'));
  for (const x of [-12, 11]) {
    bridge.fill(x, 0, -33, 1, 14, 1, (i, j) => (j % 3 ? '#8d5a3a' : YEL));
  }

  // between the bank and the corners: things to climb on, high enough to run under
  // the tank on the platform is round, the platform and legs are as they were
  const tank = new Plan('tower', {
    shape: where(
      (x, y, z) => y > 10.5 && y < 14.5 && Math.abs(x + 19.5) < 3 && Math.abs(z + 19.5) < 3,
      disc(-19.5, -19.5, 2.55),
    ),
    smooth: (x, y) => y > 9,
  });
  for (const x of [-23, -17]) {
    for (const z of [-23, -17]) {
      tank.fill(x, 0, z, 1, 9, 1, (i, j) => (j % 4 ? '#8d93a8' : '#6d7390'));
    }
  }
  tank.fill(-24, 9, -24, 9, 1, 9, '#8d5a3a');
  tank.fill(-22, 10, -22, 5, 4, 5, (i, j, k) => {
    if (i % 4 == 0 && k % 4 == 0) {
      return null;
    }
    if (j == 2) {
      return CREAM;
    }
    if (j == 3) {
      return '#d9304f';
    }
    return '#f5547f';
  });
  tank.fill(-21, 14, -21, 3, 1, 3, '#d9304f');
  watertank(m);
  const board = new Plan('board');
  for (const x of [14, 20, 26]) {
    board.fill(x, 0, 18, 1, 5, 1, '#8d93a8');
  }
  board.fill(14, 5, 18, 13, 5, 1, (i, j) =>
    i == 0 || i == 12 || j == 0 || j == 4 ? CREAM : ['#7c3df0', '#8c50f4'][(i + j) % 2],
  );
  board.fill(14, 5, 19, 13, 1, 1, '#8d5a3a');
  const yard = new Plan('yard');
  const can = (x, y, z, c, d, long?) =>
    yard.fill(x, y, z, long ? 6 : 3, 3, long ? 3 : 6, (i, j, k) => ((long ? i : k) % 2 ? c : d));
  can(15, 0, -22, '#2f6df6', '#4a82f8');
  can(18, 0, -22, '#ff8a1e', '#ffa047');
  can(15, 3, -21, '#35c46a', '#52d883', 1);
  const kiosk = new Plan('kiosk');
  kiosk.fill(-23, 0, 15, 6, 1, 4, CREAM);
  for (const x of [-23, -18]) {
    for (const z of [15, 18]) {
      kiosk.fill(x, 1, z, 1, 4, 1, '#d9a866');
    }
  }
  kiosk.fill(-23, 1, 18, 6, 4, 1, '#ffb52e');
  kiosk.fill(-24, 5, 14, 8, 1, 6, (i) => (i % 2 ? '#ee2f78' : CREAM));

  const street = new Plan('street');
  for (const [x, z, w, d] of [
    [-38, -28, 3, 1],
    [-38, 23, 3, 1],
    [24, -25, 3, 1],
    [34, -25, 3, 1],
    [25, 24, 3, 1],
    [-48, -29, 1, 4],
    [47, 17, 1, 4],
  ]) {
    planter(street, x, z, w, d);
  }
  for (const [x, z] of [
    [9, -48],
    [-15, 46],
    [45, -22],
    [-48, -16],
    [31, 46],
    [-48, 40],
    [36, -48],
  ]) {
    crateStack(street, x, z);
  }
  container(street, -48, 8, '#ff8a1e', '#ffa047');
  container(street, 45, -35, '#2f6df6', '#4a82f8');
  street.fill(-22, 0, -48, 6, 3, 3, (i) => (i % 2 ? '#23a99b' : '#3fc0b2'));
  // low walls on the beach
  for (const [x, z] of [
    [-34, 47],
    [22, -48],
  ]) {
    street.fill(x, 0, z, 6, 2, 1, (i, j) => (j ? CREAM : '#e0a86a'));
  }
  // the bus
  street.fill(-11, 0, 19, 3, 3, 8, (i, j, _k) => (j == 2 ? CREAM : PINK));
  for (let k = 0; k < 8; k++) {
    for (let i = 0; i < 3; i++) {
      if ((i != 1 || k == 0 || k == 7) && (k % 7 == 0 || k % 2)) {
        street.set(-11 + i, 1, 19 + k, '#3b2b66', { glass: 1 });
      }
    }
  }
  P.push(bank, arcade, hotel, garage, site, arch, diner, bridge, tank, board, yard, kiosk, street);

  // crane, standing on its own feet so it survives everything
  const MX = 37,
    MZ = 11,
    JY = 32;
  fix(m, MX, 0, MZ, 2, JY, 2);
  fix(m, 0, JY, MZ, 44, 1, 1);
  const FZ = 34;
  fix(m, -3, 0, FZ - 3, 6, 1, 6);
  fix(m, -4, 0, FZ - 2, 8, 1, 4);
  fix(m, -2, 0, FZ - 4, 4, 1, 8);
  fix(m, -1, 1, FZ - 1, 2, 3, 2);
  m.plans = P;

  const b = new Batch(),
    g = new Batch();
  land(g, 53, 53);
  const flat = (c, w, d, x, z, y) => g.box(c, w, 0.04, d, x, y - 0.02, z, 0);
  const road = '#4d4463';
  flat(road, 94, 7, 0, 0, 0.03);
  flat(road, 7, 94, 0, 0, 0.035);
  // the loop round the outside
  for (const q of [-1, 1]) {
    flat(road, 94, 6, 0, q * 43.5, 0.038);
    flat(road, 6, 81, q * 43.5, 0, 0.04);
  }
  for (const [x, z, w, d] of [
    [-31.5, -33, 17, 14],
    [30.5, -31.5, 17, 17],
    [-31.5, 29, 17, 14],
    [30, 30, 14, 14],
    [34, -11.5, 14, 13],
  ]) {
    flat('#f8e8d2', w, d, x, z, 0.045);
  }
  for (let i = -9; i < 10; i++) {
    if (Math.abs(i) < 4) {
      continue;
    }
    flat(CREAM, 1.9, 0.32, i * 4, 0, 0.05);
    flat(CREAM, 0.32, 1.9, 0, i * 4, 0.05);
  }
  for (let i = -10; i < 11; i++) {
    for (const q of [-1, 1]) {
      flat(CREAM, 1.9, 0.32, i * 4, q * 43.5, 0.055);
      if (Math.abs(i) < 10) {
        flat(CREAM, 0.32, 1.9, q * 43.5, i * 4, 0.055);
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    flat(CREAM, 0.65, 2.4, -2.9 + i * 1.16, 14.6, 0.055);
    flat(CREAM, 0.65, 2.4, -2.9 + i * 1.16, -14.6, 0.055);
    flat(CREAM, 2.4, 0.65, 14.6, -2.9 + i * 1.16, 0.055);
    flat(CREAM, 2.4, 0.65, -14.6, -2.9 + i * 1.16, 0.055);
  }
  g.cyl('#e9cfae', 12.5, 12.5, 0.04, 0, 0.045, 0, 0, 56);
  g.cyl(CREAM, 12, 12, 0.04, 0, 0.06, 0, 0, 56);
  g.cyl('#ffe7b8', 9.4, 9.4, 0.04, 0, 0.075, 0, 0, 56);
  g.cyl('#e9cfae', 8.5, 8.5, 0.04, 0, 0.05, FZ, 0, 48);
  g.cyl(CREAM, 8, 8, 0.04, 0, 0.065, FZ, 0, 48);

  for (const [x, z, h, l] of [
    [-46.6, -24, 6.5, 1],
    [-46.6, 32, 7, 2],
    [-9, -46.6, 6, 3],
    [17, -46.6, 7, 5],
    [46.6, -42, 6, 4],
    [46.6, -3, 6.5, 2],
    [46.6, 12, 7.2, 1],
    [46.6, 31, 6, 3],
    [38, 46.6, 7, 0],
    [4, 46.6, 6, 4],
    [-26, 46.6, 6.6, 5],
    [-40, 46.6, 6.8, 1],
    [46.6, 46.6, 6, 2],
  ]) {
    palm(b, m, x, z, h, l);
  }
  for (const [x, z, c] of [
    [45.5, -12, PINK],
    [-46.8, 20, '#35c46a'],
  ]) {
    umbrella(b, m, x, z, c);
  }
  for (const [x, z] of [
    [9, 9],
    [-9, -9],
    [24, -5],
    [-43.5, 28],
    [-43.5, -40],
    [17, 38],
    [42, 23],
  ]) {
    pad(b, m, x, 0, z);
  }
  pad(b, m, -19, 0, 33, 30);
  pad(b, m, 15, 0, -27, 30);
  // fountain
  b.thing('extra_basin', 0, 0, FZ, 0, 1.3, '#fff0d8');
  b.cyl('#4be1ff', 3.66, 3.66, 0.04, 0, 0.9, FZ, 0, 28);
  b.thing('landmarks_statue', 0, 0, FZ, Math.PI);
  // crane
  // the booth is the top two metres of the mast
  for (let y = 0; y < JY - 2; y += 2) {
    b.thing('landmarks_mast', MX + 1, y, MZ + 1, y % 4 ? Math.PI / 2 : 0, 1, stripe(y / 2));
  }
  for (let x = 0; x < 22; x++) {
    b.thing('landmarks_jib', x * 2, JY, MZ + 0.5, 0, 1, stripe(x));
  }
  b.thing('landmarks_cab', MX + 1, JY - 2, MZ + 1, -Math.PI / 2);
  b.thing('landmarks_weights', 42.4, JY, MZ + 0.5);
  b.thing('landmarks_foot', MX + 1, 0, MZ + 1);
  // helipad lights and lamp posts
  for (const [x, z] of [
    [-4, 14],
    [14, 4],
    [-15, 4],
    [4, -16],
    [22, -4],
    [4, 23],
  ]) {
    const a = Math.atan2(-x, -z);
    b.thing('common_lamp', x, 0, z, a);
    m.posts.push({ x, z, r: 0.12, h: 4.4 });
    (m.glow ||= []).push([x + Math.sin(a) * 0.72, 4.45, z + Math.cos(a) * 0.72]);
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  // the wrecking ball swings about the hook, and looks at the middle of town
  const wreck = thing('landmarks_wreck');
  wreck.position.y = -10.4;
  wreck.rotation.y = -Math.PI / 2;
  m.ball = new THREE.Group().add(thing('landmarks_chain'), wreck);
  m.ball.position.set(7.5, JY, MZ + 0.5);
  m.root.add(m.ball);

  m.labels.push(
    { t: 'BANK', x: 0, y: 5.9, z: 5.04, w: 5 },
    { t: 'ARCADE', c: PINK, x: -31.5, y: 5.9, z: -27.96, w: 6.4 },
    { t: 'HOTEL', c: '#7deaff', x: 30.5, y: 5.9, z: -24.96, w: 6 },
    { t: 'GARAGE', c: '#ff9a3c', x: -31.5, y: 5.9, z: 23.96, w: 7, ry: Math.PI },
    { t: 'BANK', x: 5.04, y: 5.9, z: 0, w: 5, ry: Math.PI / 2 },
    { t: 'BANK', x: -5.04, y: 5.9, z: 0, w: 5, ry: -Math.PI / 2 },
    { t: 'DINER', c: '#ffe27a', x: 28.96, y: 5.6, z: -11.5, w: 5, ry: -Math.PI / 2 },
    { t: 'BANANAS', x: 20.5, y: 8, z: 17.96, w: 10, ry: Math.PI },
    { t: 'BANANAS', x: 20.5, y: 8, z: 19.04, w: 10 },
  );
  m.land = [53, 53];
  m.after = banana;
  m.spawns = [
    [-40, -45],
    [-5, -45],
    [12, -45],
    [43, -45],
    [44, -18],
    [44, 5.5],
    [38, 44],
    [6, 43],
    [-20, 44],
    [-44, 44],
    [-44, 18],
    [-44, -2],
    [-44, -11],
    [44, 40],
  ].map((p) => spot(p[0], 0, p[1]));
  m.crates = [
    [3, 25, 0.5],
    [34.5, 20, -31.5],
    [-19, 0, -27],
    [-31, 15, 1],
    [-29, 5, 31],
    [28, 20, 28],
    [0, 15, -32.5],
    [43, 0, 9],
    [0, 0, 42],
    [12, 0, 11],
    [34, 5, -10],
  ].map((p) => V(...p));
  m.spots = {
    buggy: spot(-30, 0, 18, 0),
    buggy2: spot(34, 0, -2.2, Math.PI / 2),
    tank: spot(22, 0, -43, Math.PI),
    chopper: spot(-31.5, 10, 31, -Math.PI / 2),
    banana: V(0, 0, 1),
    power: [
      [22.5, 33, 11.5],
      [-20, 15, -20],
      [0, 15, -32.5],
      [-31.5, 15, -30],
      [28, 20, 32],
      [16.5, 6, -19.5],
      [20.5, 10, 18.5],
      [-19.5, 6, 17],
      [-9.5, 3, 23],
      [0, 1, 30.5],
      [-44, 0, 24],
      [44, 0, -24],
      [-43, 0, -32],
      [30, 0, 31],
    ].map((p) => V(...p)),
  };
  // things that react, see src/world/props.ts
  m.props = [
    { k: 'ball', x: -21.6, z: 47.2 },
    { k: 'barrel', x: 16, z: -15.2 },
    { k: 'barrel', x: -12, z: 24.8 },
    { k: 'barrel', x: 37.8, z: -26 },
    { k: 'barrel', x: -39, z: -29.8 },
    { k: 'bell', x: 4.4, z: 23.6 },
    { k: 'cone', x: 25.2, z: 19.2 },
    { k: 'cone', x: 35.2, z: 24.2 },
    { k: 'gas', x: -38.8, z: 24 },
    { k: 'gas', x: 13.6, z: 19.8 },
    { k: 'glass', x: -14.6, z: -32 },
    { k: 'hydrant', x: 5.2, z: 5.8 },
    { k: 'hydrant', x: -10.8, z: -31.2 },
    { k: 'hydrant', x: 28.2, z: -6.8 },
    { k: 'trash', x: 5.4, z: -5.8 },
    { k: 'trash', x: -26, z: 23.2 },
    { k: 'trash', x: 23.2, z: -34.2 },
    { k: 'vend', x: -6, z: 5.6 },
    { k: 'vend', x: -26, z: -31.8 },
    { k: 'vend', x: 28.4, z: -11.2 },
  ];
  dress(m, ['banana', 'lamp', 'flowers', 'wanted', 'lamp', 'boom', 'panel', 'flowers'], {
    max: 40,
    gap: 7,
    ceil: 6,
    skip: ['board', 'bridge'],
  });
  return m;
}
// the big banana on the roof of the bank
function banana(m) {
  if (!G.assets?.geo?.banana) {
    return;
  }
  const o = G.assets.mesh('banana'),
    s = new THREE.Box3().setFromBufferAttribute(G.assets.geo.banana.attributes.position as any),
    z = s.getSize(V());
  o.scale.setScalar(6.5 / Math.max(z.x, z.y, z.z));
  const c = s.getCenter(V());
  const q = new THREE.Group();
  o.position.copy(c).multiplyScalar(-o.scale.x);
  q.add(o);
  q.position.set(-2.5, 28.6, 0.5);
  o.castShadow = true;
  m.root.add(q);
  m.signs.push({ hold: [blockAt(m, -2.5, 26.5, 0.5)], on: true, want: true, obj: q });
}
