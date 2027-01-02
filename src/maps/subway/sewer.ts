// Sewer: a round settling tank with a turning arm and a duck as big as a car, a brick channel to wade through, a slime
// fall out of the south wall, pipes to run through and the hut of the people who were meant to look after it all
import { CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three';
import { Plan, Batch, rise, mats, INK, CREAM } from '../../world/build.ts';
import { house, flat, disc, word, LAMP } from './kit.ts';

// ochre brick, wet stone, rust, slime
const BRICK = ['#b8954e', '#a5813f', '#c4a25c'],
  STONE = '#e6dcb8',
  DARK = '#4d4a3a',
  RUST = '#c4622d',
  RUST2 = '#9a4a28';
const SLIME = '#3c8f2e',
  SLIME2 = '#69c23a',
  FOAM = '#c6ff7a',
  DUCK = '#ffd21f',
  WOOD = '#a8704a';
const brick = (i, j, k) => BRICK[((i * 3 + j * 5 + k * 7 + 600) % 11) % 3];

// ---------- the blocks
const TX = -77,
  TZ = 73,
  OUT = 9.2,
  IN = 8; // the settling tank
const far = (x, z) => Math.hypot(x + 0.5 - TX, z + 0.5 - TZ);

// the tank wall, the pier in its middle, the way up from the water and over to the roof of the hut
function works() {
  const s = new Plan('settling');
  for (let x = TX - 10; x < TX + 10; x++) {
    for (let z = TZ - 10; z < TZ + 10; z++) {
      const d = far(x, z),
        dx = x + 0.5 - TX,
        dz = z + 0.5 - TZ;
      // four ways in: north, west, east and south east
      const gap =
        (Math.abs(dx) < 3 && dz < 0) ||
        (dx < 0 && dz > -6.5 && dz < -2) ||
        (dx > 0 && dz > -6 && dz < -1.5) ||
        (dx > 2.5 && dz > 2.5 && Math.abs(dx - dz) < 3);
      if (d < IN || d >= OUT || gap) {
        continue;
      }
      s.set(x, 0, z, brick(x, 0, z));
      s.set(x, 1, z, STONE);
    }
  }
  s.fill(-79, 0, 71, 4, 5, 4, (i, j, k) => {
    if (j == 4) {
      if ((i + k) % 2) {
        return RUST;
      }
      return RUST2;
    }
    return brick(i, j, k);
  });
  rise(s, -84, 0, 72, 5, 2, 'e', 1, (i) => (i % 2 ? RUST : RUST2));
  s.fill(-75, 4, 72, 13, 1, 2, (i) => (i % 3 ? RUST2 : RUST));
  s.fill(-66, 0, 72, 1, 4, 1, (i, j) => (j % 2 ? STONE : DARK));
  return s;
}
const VX0 = -74,
  VLEN = 9;
function vaults() {
  const s = new Plan('channel');
  for (let i = 0; i < VLEN; i++) {
    const x = VX0 + i,
      ring = i == 0 || i == VLEN - 1 || i == 4,
      c = (y, z) => {
        if (ring) {
          if ((y + z) % 2) {
            return '#8c6a34';
          }
          return '#7d5e2e';
        }
        return brick(i, y, z);
      };
    for (const z of [51, 57]) {
      for (let y = 0; y < 4; y++) {
        // a side way out in the middle
        if (i > 2 && i < 6 && y < 3) {
          continue;
        }
        s.set(x, y, z, c(y, z));
      }
    }
    for (const z of [52, 56]) {
      s.set(x, 3, z, c(3, z));
    }
    for (let z = 52; z < 57; z++) {
      s.set(x, 4, z, c(4, z));
    }
  }
  const hut = house('hut', -62, 66, 8, 8, '#6f8f4e', '#d8ff9a', {
    band: RUST,
    floor: '#b9ab84',
    open: [
      ['w', 3, 3],
      ['e', 3, 3],
      ['s', 3, 3],
    ],
  });
  for (const q of hut.cells.values()) {
    s.cells.set(q.x + ',' + q.y + ',' + q.z, q);
  }
  return s;
}

// ---------- the floor and what flows over it
function ground(g, b, lights, r) {
  flat(g, '#8a8768', 47, 47, -68.5, 68.5, 0.016);
  for (let x = -90; x < -47; x += 4) {
    for (let z = 47; z < 91; z += 4) {
      if (((x + z) / 4) & 1) {
        flat(g, r() < 0.2 ? '#7a765a' : '#949170', 3.85, 3.85, x, z, 0.022);
      }
    }
  }
  disc(g, '#5f5b46', OUT + 1, TX, TZ, 0.03, 28);
  disc(g, '#2f3a22', IN + 0.1, TX, TZ, 0.036, 28);
  // the gutters: dark lip, slime, streaks, and a kerb of loose stones
  const runs = [
    [-81, 52, -49, 56, 0.04],
    [-79.5, 56, -75.5, 64.2, 0.068],
    [-68.5, 83.5, -58, 86.5, 0.044],
    [-73, 80.5, -68.5, 84.5, 0.074],
  ];
  const wet = (x, z) =>
    runs.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1) ||
    Math.hypot(x - TX, z - TZ) < OUT + 0.6 ||
    Math.hypot(x + 61, z - 89) < 5;
  for (const [x0, z0, x1, z1] of runs) {
    const along = x1 - x0 > z1 - z0;
    for (let u = (along ? x0 : z0) + 0.6; u < (along ? x1 : z1) - 0.4; u += 1.15) {
      for (const v of [(along ? z0 : x0) - 0.3, (along ? z1 : x1) + 0.3]) {
        const x = along ? u : v,
          z = along ? v : u;
        if (!wet(x, z)) {
          b.box(
            r() < 0.3 ? '#c9bf98' : STONE,
            along ? 0.95 : 0.42,
            0.16 + r() * 0.08,
            along ? 0.42 : 0.95,
            x,
            0.09,
            z,
            0.03,
          );
        }
      }
    }
  }
  const gutter = (x0, z0, x1, z1, y) => {
    const w = x1 - x0,
      d = z1 - z0,
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      along = w > d;
    flat(g, DARK, w + (along ? 0 : 0.8), d + (along ? 0.8 : 0), x, z, y);
    flat(lights, SLIME, w, d, x, z, y + 0.008);
    for (let u = 0.8; u < (along ? w : d) - 1.6; u += 2.8 + r()) {
      flat(
        lights,
        SLIME2,
        along ? 1.3 : 0.18,
        along ? 0.18 : 1.3,
        along ? x0 + u : x + r() * 2 - 1,
        along ? z + r() * 2 - 1 : z0 + u,
        y + 0.016,
      );
    }
  };
  for (const q of runs) {
    gutter(...(q as [number, number, number, number, number]));
  }
  disc(g, DARK, 5, -61, 89, 0.05, 18);
  disc(lights, SLIME, 4.5, -61, 89, 0.06, 18);
  disc(lights, SLIME2, 2.6, -61, 89.6, 0.068, 14);
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.3,
      d = r() * 3.6;
    disc(lights, FOAM, 0.15 + r() * 0.3, -61 + Math.cos(a) * d, 89 + Math.sin(a) * d * 0.7, 0.078 + i * 0.0005, 8);
  }
  // the drain it all goes down
  flat(g, INK, 2.8, 4.8, -48, 54, 0.09);
  for (let z = 52; z < 57; z++) {
    flat(g, '#8d93a8', 2.8, 0.28, -48, z, 0.1);
  }
  // spills
  for (const [x, z, q] of [
    [-89, 70, 1.1],
    [-66, 61.5, 0.8],
    [-52, 78, 0.6],
    [-87, 90, 1.3],
    [-50, 62, 0.5],
    [-71, 47.5, 0.7],
  ]) {
    disc(g, '#4d6a2a', q * 1.2, x, z, 0.052 + q * 0.002, 11);
    disc(g, SLIME, q * 0.85, x, z, 0.062 + q * 0.002, 11);
  }
}

// ---------- the tank: water one wades in, coping, the arm, what floats
function tank(m, root, glow, b, lights, post) {
  const water = new MeshBasicMaterial({ color: '#46b82c', transparent: true, opacity: 0.55, depthWrite: false });
  m.own.push(water);
  const face = new Mesh(new CircleGeometry(IN, 40).rotateX(-Math.PI / 2), water);
  face.position.set(TX, 0.5, TZ);
  root.add(face);
  const rings = [],
    ring = new Batch()
      .add(new TorusGeometry(1, 0.04, 4, 20).rotateX(Math.PI / 2), FOAM, new Batch().at(0, 0, 0))
      .mesh(glow).geometry;
  for (const [x, z] of [
    [-82, 68],
    [-72, 67],
    [-71, 76],
    [-81, 79.5],
    [-73.5, 80],
  ]) {
    const o = new Mesh(ring, glow);
    o.position.set(x, 0.52, z);
    root.add(o);
    rings.push(o);
  }
  // the arm and its drive on the pier, high over everybody's head
  b.cyl(DARK, 0.45, 0.6, 4.4, TX, 7.2, TZ, 0.08, 10);
  b.cyl(RUST, 1.1, 1.1, 0.7, TX, 9.5, TZ, 0.07, 14);
  for (const y of [5.4, 8]) {
    b.cyl(STONE, 0.7, 0.7, 0.25, TX, y, TZ, 0.04, 10);
  }
  post(TX, TZ, 0.6, 4.4, 5);
  const arm = new Batch(),
    lamps = new Batch(),
    L = 7.4;
  for (const z of [-0.5, 0.5]) {
    arm.beam(RUST, 0.13, [0, 9.5, z], [L, 9.5, z], 0.04, 6);
    arm.beam(RUST2, 0.09, [0, 10.5, z], [L, 9.6, z], 0.03, 5);
    arm.beam(RUST, 0.13, [0, 9.5, z], [-3, 9.5, z], 0.04, 6);
  }
  for (let x = 0.8; x < L; x += 1.3) {
    arm.beam(RUST2, 0.07, [x, 9.5, -0.5], [x, 9.5, 0.5], 0, 4);
    arm.beam(RUST2, 0.07, [x, 9.5, 0.5], [x, 10.5 - (x / L) * 0.9, 0.5], 0, 4);
  }
  arm.box(DARK, 1.6, 1.2, 1.4, -3.2, 9.4, 0, 0.07);
  arm.beam(INK, 0.12, [L, 9.5, 0], [L, 8.6, 0], 0.03, 5);
  arm.box(RUST, 0.3, 0.7, 2.4, L, 8.4, 0, 0.06);
  for (const x of [3, 5.2]) {
    arm.beam(INK, 0.06, [x, 9.4, 0], [x, 8.6, 0], 0, 4);
    arm.box(STONE, 0.2, 0.45, 1.1, x, 8.4, 0, 0.04);
  }
  lamps.ball('#ff5a4a', 0.3, 0, 11.1, 0, 0, 1, 10);
  arm.beam(DARK, 0.08, [0, 9.8, 0], [0, 10.9, 0], 0.02, 5);
  for (let x = 1.5; x < L + 0.5; x += 1.5) {
    lamps.ball(LAMP, 0.16, x, 9.25, 0.62, 0, 1, 7);
  }
  const turn = new Group();
  turn.position.set(TX, 0, TZ);
  turn.add(arm.mesh(mats.decor, true), lamps.mesh(glow));
  root.add(turn);
  // bulbs on the coping of the wall
  const wall = new Set([...works().cells.values()].filter((q) => q.y == 1).map((q) => q.x + ',' + q.z));
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * 6.2832,
      x = TX + Math.cos(a) * 8.6,
      z = TZ + Math.sin(a) * 8.6;
    if (!wall.has(Math.floor(x) + ',' + Math.floor(z))) {
      continue;
    }
    lights.ball(i % 2 ? LAMP : FOAM, 0.14, x, 2.16, z, 0, 1, 6);
  }
  const duck = duckling(root, glow);
  for (const [x, z] of [
    [-76.9, 78],
    [-74.9, 78],
  ]) {
    post(x, z, 1.5, 3.2);
  }
  // eyes that are not a duck
  const croc = new Batch(),
    eyes = new Batch();
  for (const s of [-0.4, 0.4]) {
    croc.ball('#3c7a34', 0.33, s, 0, 0, 0.04, 0.9, 9);
    eyes.ball(DUCK, 0.17, s, 0.14, -0.22, 0, 1, 8);
    eyes.box(INK, 0.05, 0.2, 0.05, s, 0.14, -0.39, 0);
  }
  croc.ball('#3c7a34', 0.25, 0, -0.12, -1.3, 0.04, 0.8, 8);
  for (let i = 0; i < 4; i++) {
    croc.add(new CylinderGeometry(0, 0.16, 0.3, 4), '#2c5a28', croc.at(0, 0.02, 0.6 + i * 0.55), 0.02);
  }
  const beast = new Group();
  beast.add(croc.mesh(mats.decor), eyes.mesh(glow));
  beast.position.set(-81.5, 0.55, 68);
  beast.rotation.y = -2.3;
  root.add(beast);
  // a raft of three doors, with a sock for a flag and the only toilet for miles
  const raft = new Batch();
  ['#c9574a', '#4d8f9a', '#d9a03e'].forEach((c, i) => {
    raft.box(c, 1.15, 0.22, 2.9, i * 1.22 - 1.22, 0, (i % 2) * 0.18, 0.05);
    for (const z of [-0.65, 0.65]) {
      raft.box(INK, 0.75, 0.02, 0.8, i * 1.22 - 1.22, 0.12, z + (i % 2) * 0.18, 0);
    }
    raft.ball(DUCK, 0.09, i * 1.22 - 0.82, 0.18, 0, 0.02, 1, 7);
  });
  raft.beam(WOOD, 0.08, [-1.4, 0, -0.9], [-1.5, 2.7, -0.9], 0.03, 6);
  raft.box('#ff4f9a', 1.1, 0.6, 0.06, -0.94, 2.35, -0.9, 0.04, [0, 0, -0.15]);
  raft.box('#ff4f9a', 0.4, 0.6, 0.07, -0.45, 1.95, -0.9, 0.04);
  raft.cyl(CREAM, 0.42, 0.3, 0.65, 1.2, 0.43, 0.4, 0.05, 12);
  raft.add(new TorusGeometry(0.34, 0.1, 6, 14).rotateX(Math.PI / 2), CREAM, raft.at(1.2, 0.79, 0.4), 0.03);
  raft.box(CREAM, 0.85, 0.75, 0.3, 1.2, 0.9, 0.85, 0.05);
  const float = raft.mesh(mats.decor, true);
  float.position.set(-71.8, 0.55, 67.8);
  float.rotation.y = 0.7;
  root.add(float);
  post(-71.8, 67.8, 1.2, 0.7);
  return (t) => {
    turn.rotation.y = -t * 0.22;
    duck.position.y = 0.25 + Math.sin(t * 1.1) * 0.09;
    duck.rotation.z = Math.sin(t * 0.8) * 0.025;
    float.position.y = 0.55 + Math.sin(t * 1.4 + 2) * 0.05;
    float.rotation.z = Math.sin(t * 0.9) * 0.03;
    beast.position.y = 0.55 + Math.max(-0.6, Math.sin(t * 0.37) * 0.5);
    rings.forEach((o, i) => {
      const u = (t * 0.35 + i * 0.21) % 1;
      o.scale.setScalar(0.2 + u * 1.1);
      o.visible = u < 0.85;
    });
  };
}
// the duck: five metres of it, in a hard hat, looking west along x
function duckling(root, glow) {
  const b = new Batch(),
    on = new Batch();
  b.thing('extra_duck', 0, 0, 0, -Math.PI / 2, 4.5);
  b.add(
    new SphereGeometry(1.02, 16, 6, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.82, 1),
    RUST,
    b.at(-1.25, 4.3, 0, 0, 0, -0.14),
    0.07,
  );
  b.cyl(RUST, 1.28, 1.28, 0.14, -1.27, 4.35, 0, 0.05, 18, [0, 0, -0.14]);
  b.cyl(DARK, 0.28, 0.28, 0.3, -2.1, 4.7, 0, 0.03, 10, [0, 0, 1.43]);
  on.cyl(FOAM, 0.2, 0.2, 0.06, -2.27, 4.72, 0, 0, 10, [0, 0, 1.43]);
  const o = new Group();
  o.add(b.mesh(mats.decor, true), on.mesh(glow));
  o.position.set(-76, 0.25, 78);
  root.add(o);
  return o;
}

// the round brick mouths of the channel
function arches(b) {
  for (const x of [VX0 - 0.3, VX0 + VLEN + 0.3]) {
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      let colour;
      if (i == 6) {
        colour = RUST;
      } else if (i % 2) {
        colour = STONE;
      } else {
        colour = '#c9bf98';
      }
      b.box(colour, 0.55, 0.62, 0.9, x, 2 + Math.sin(a) * 2.6, 54.5 - Math.cos(a) * 2.75, 0.05, [
        a - Math.PI / 2,
        0,
        0,
      ]);
    }
    for (const z of [51.75, 57.25]) {
      for (let i = 0; i < 3; i++) {
        b.box(i % 2 ? STONE : '#c9bf98', 0.55, 0.62, 0.9, x, 0.33 + i * 0.66, z, 0.05);
      }
    }
  }
}

// ---------- the big outfall on the south wall, and the slime that comes out of it
function outfall(root, b, lights, glow, post) {
  const x = -61,
    y = 7.6;
  // a brick face on the wall, up to the ceiling
  for (let j = 0; j < 12; j++) {
    for (let i = 0; i < 6; i++) {
      const u = x - 5.4 + i * 2 + (j % 2) * 0.8,
        v = j * 0.95 + 0.48;
      if (Math.hypot(u - x, v - y) < 3.2) {
        continue;
      }
      b.box(BRICK[(i * 2 + j) % 3], 1.9, 0.88, 0.8, u, v, 91.86, 0.03);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.2832;
    b.box(i % 2 ? STONE : '#d4c898', 1.15, 0.8, 0.9, x + Math.cos(a) * 2.9, y + Math.sin(a) * 2.9, 91.7, 0.06, [
      0,
      0,
      a + Math.PI / 2,
    ]);
  }
  b.cyl(INK, 2.55, 2.55, 0.2, x, y, 91.75, 0, 24, [Math.PI / 2, 0, 0]);
  b.add(new CylinderGeometry(2.4, 2.4, 1.9, 24, 1, true), RUST, b.at(x, y, 90.9, Math.PI / 2), 0.07);
  b.add(new TorusGeometry(2.4, 0.24, 7, 24), RUST2, b.at(x, y, 89.95), 0.05);
  for (let i = 0; i < 5; i++) {
    b.beam(
      DARK,
      0.12,
      [x - 1.6 + i * 0.8, y - Math.sqrt(5.6 - (i - 2) ** 2 * 0.64), 90],
      [x - 1.6 + i * 0.8, y + (i == 3 ? 0.1 : Math.sqrt(5.6 - (i - 2) ** 2 * 0.64)), 90],
      0.03,
      6,
    );
  }
  // somebody in there is looking
  for (const s of [-0.4, 0.4]) {
    lights.ball('#ff5a4a', 0.16, x + 0.7 + s, y + 0.8, 91.5, 0, 1, 8);
  }
  // the fall: a sheet that bends down from the lip into the pool
  const path = (u) => [y - 1.7 - u * u * 5.6, 90 - u * 1.5];
  for (let i = 0; i < 10; i++) {
    const [y0, z0] = path(i / 10),
      [y1, z1] = path((i + 1) / 10),
      len = Math.hypot(y1 - y0, z1 - z0),
      tilt = Math.atan2(z1 - z0, y1 - y0),
      w = 2.6 + i * 0.13;
    lights.box(SLIME, w, len + 0.06, 0.3, x, (y0 + y1) / 2, (z0 + z1) / 2, 0, [tilt, 0, 0]);
    lights.box(SLIME2, 0.5, len + 0.06, 0.36, x - w * 0.22, (y0 + y1) / 2, (z0 + z1) / 2, 0, [tilt, 0, 0]);
  }
  const drop = new Batch().ball(FOAM, 0.2, 0, 0, 0, 0, 2, 7).mesh(glow).geometry,
    fall = Array.from({ length: 9 }, () => new Mesh(drop, glow));
  const puff = new Batch().ball(FOAM, 0.55, 0, 0, 0, 0, 0.8, 9).mesh(glow).geometry,
    boil = Array.from({ length: 7 }, () => new Mesh(puff, glow));
  boil.forEach((o, i) => o.position.set(x - 1.8 + i * 0.6, 0.1, 88.5 + (i % 3) * 0.3));
  root.add(...fall, ...boil);
  post(x, 91.6, 0.8, 3);
  return (t) => {
    fall.forEach((o, i) => {
      const u = (t * 0.8 + i / fall.length) % 1,
        [py, pz] = path(u);
      o.position.set(x - 1.2 + ((i * 7) % 9) * 0.3, py, pz - 0.25);
    });
    boil.forEach((o, i) => {
      o.scale.setScalar(0.6 + Math.sin(t * 5 + i * 2.2) * 0.35);
    });
  };
}

// ---------- pipes one runs through, and the ones overhead
function tunnelPipe(b, lights, post) {
  const x0 = -56,
    x1 = -46.4,
    z = 87,
    R = 2.3,
    y = 1.75,
    len = x1 - x0,
    mid = (x0 + x1) / 2;
  // open along the bottom, so that the floor stays flat
  const skin = () => new CylinderGeometry(R, R, len, 22, 1, true, Math.PI * 1.75, Math.PI * 1.5);
  b.add(skin(), RUST, b.at(mid, y, z, 0, 0, Math.PI / 2), 0.07);
  for (const x of [x0, mid, x1]) {
    b.add(
      new TorusGeometry(R + 0.06, 0.2, 6, 24, Math.PI * 1.5).rotateZ(-Math.PI / 4),
      x == mid ? DARK : STONE,
      b.at(x, y, z, 0, Math.PI / 2),
      0.04,
    );
    for (let i = 0; i < 7; i++) {
      const a = -0.6 + i * 0.72;
      b.ball(INK, 0.13, x, y + Math.sin(a) * (R + 0.27), z + Math.cos(a) * (R + 0.27), 0, 1, 6);
    }
  }
  for (const x of [x0 + 2.4, x1 - 2.4]) {
    lights.ball(LAMP, 0.24, x, y + R - 0.3, z, 0, 1, 8);
  }
  for (let x = x0 + 0.3; x < x1; x += 0.7) {
    for (const s of [-1, 1]) {
      post(x, z + s * 2.1, 0.3, 3.2);
    }
  }
}
function overhead(b, post) {
  const wheel = (x, y, z, turn) => {
    b.add(new TorusGeometry(0.62, 0.11, 6, 16), '#e0525f', b.at(x, y, z, 0, turn), 0.04);
    for (let i = 0; i < 3; i++) {
      b.box('#e0525f', 1.2, 0.1, 0.1, x, y, z, 0, [0, turn, i * 1.047]);
    }
    b.ball(STONE, 0.16, x, y, z, 0.03, 1, 8);
  };
  // two standpipes with wheels that nobody dares to turn
  for (const [x, z, h, c] of [
    [-90.6, 78, 6, RUST],
    [-47, 70.5, 5, '#5d8a4a'],
    [-90.6, 62, 5, '#5d8a4a'],
  ] as [number, number, number, string][]) {
    const s = x < -60 ? 1 : -1;
    b.beam(c, 0.45, [x, 0, z], [x, h, z], 0.06, 10);
    b.beam(c, 0.45, [x, h, z], [x - s * 1.6, h, z], 0.06, 10);
    for (const y of [0.25, h * 0.55, h]) {
      b.cyl(DARK, 0.6, 0.6, 0.28, x, y, z, 0.04, 10);
    }
    b.beam(STONE, 0.1, [x + s * 0.3, 1.9, z], [x + s * 0.8, 1.9, z], 0.02, 5);
    wheel(x + s * 0.85, 1.9, z, Math.PI / 2);
    post(x, z, 0.55, h);
  }
  // long runs from the west wall to the outfall, above the jumping height
  for (const [y, c, z, r] of [
    [8, RUST, 90.6, 0.55],
    [9.4, '#5d8a4a', 90.9, 0.4],
  ] as [number, string, number, number][]) {
    b.beam(c, r, [-92, y, z], [-66.4, y, z], 0.06, 10);
    for (let x = -89; x < -67; x += 5.5) {
      b.cyl(DARK, r + 0.15, r + 0.15, 0.35, x, y, z, 0.03, 10, [0, 0, Math.PI / 2]);
    }
  }
  wheel(-78, 8, 89.9, 0);
}

// ---------- the small things that tell what happened
function trolleys(b, post) {
  const cart = (x, y, z, ry, tip, c) => {
    const t = new Batch(),
      P = [
        [-0.5, 0.55, -0.7],
        [0.5, 0.55, -0.7],
        [0.5, 0.55, 0.7],
        [-0.5, 0.55, 0.7],
      ],
      Q = P.map(([u, , w]) => [u * 1.25, 1.35, w * 1.25]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      t.beam(c, 0.06, P[i], P[j], 0.02, 4);
      t.beam(c, 0.08, Q[i], Q[j], 0.02, 4);
      t.beam(c, 0.05, P[i], Q[i], 0, 4);
      for (const k of [0.33, 0.66]) {
        const at = (a, e) => a.map((v, n) => v + (e[n] - v) * k);
        t.beam(c, 0.035, at(P[i], P[j]), at(Q[i], Q[j]), 0, 4);
      }
    }
    t.beam(RUST, 0.09, [-0.65, 1.45, 1.1], [0.65, 1.45, 1.1], 0.02, 5);
    for (const [u, , w] of P) {
      t.beam(c, 0.04, [u, 0.55, w], [u, 0.2, w], 0, 4);
      t.cyl(INK, 0.17, 0.17, 0.12, u, 0.18, w, 0, 8, [0, 0, Math.PI / 2]);
    }
    const g = t.mesh(mats.decor).geometry;
    b.add(g, c, b.at(x, y, z, tip, ry));
  };
  const S = '#c9cfe0';
  cart(-89, 0, 48, 0.4, 0, S);
  cart(-87, 0, 49.6, 2.1, 0, '#aab2c8');
  cart(-89.4, 0, 50.6, -1.2, 0, S);
  cart(-88.4, 1.25, 48.9, 1.3, 0.25, '#aab2c8');
  cart(-87.8, 2.5, 49.4, -0.5, -0.3, S);
  cart(-69, 0.05, 62, 2.4, 1.5, '#aab2c8');
  for (const [x, z] of [
    [-89, 48.4],
    [-87.4, 49.6],
    [-89.2, 50.4],
  ]) {
    post(x, z, 0.85, 1.6);
  }
}
function story(b, root, glow, odd, post) {
  // the miner who came to dig it free left his pick in the wall of the tank, and his lunch on the pier
  b.beam(WOOD, 0.09, [-85, 1.4, 81], [-86.5, 2.6, 82], 0.03, 6);
  b.beam(DARK, 0.12, [-85.4, 2.3, 80.2], [-84.5, 1.2, 81.4], 0.04, 5);
  b.box('#e0525f', 0.8, 0.45, 0.5, -75.7, 5.23, 74.3, 0.04, 0.4);
  b.box(INK, 0.4, 0.08, 0.1, -75.7, 5.52, 74.3, 0, 0.4);
  b.cyl(CREAM, 0.14, 0.12, 0.34, -76.6, 5.17, 74.5, 0.02, 10);
  // a fishing rod off the catwalk, and what it caught
  b.beam(WOOD, 0.06, [-70, 5.1, 73.6], [-70, 6.2, 75.6], 0.02, 5);
  b.beam(INK, 0.015, [-70, 6.2, 75.6], [-70, 2.4, 75.6], 0, 3);
  b.box(DARK, 0.34, 0.65, 0.4, -70, 2.05, 75.6, 0.04);
  b.box(DARK, 0.34, 0.28, 0.65, -70, 1.75, 75.45, 0.04);
  // a plunger, stood to attention
  b.cyl('#c23b30', 0.2, 0.55, 0.45, -55, 0.22, 61, 0.04, 12);
  b.beam(WOOD, 0.09, [-55, 0.4, 61], [-55, 1.9, 61], 0.03, 6);
  // the sign by the north way in, on two posts
  const s = new Batch(),
    on = new Batch(),
    off = new Batch(),
    x = -69.5,
    z = 63.2;
  s.box('#2a2a1e', 5.6, 1.9, 0.22, x, 3.1, z, 0.07);
  for (const u of [-2.4, 2.4]) {
    s.beam(RUST2, 0.11, [x + u, 0, z], [x + u, 2.2, z], 0.03, 6);
    post(x + u, z, 0.2, 4);
  }
  const face = (txt, c, dud) => {
    const a = new Batch(),
      d = new Batch();
    word(a, d, txt, 0, 0, 0.19, c, dud);
    return [a, d];
  };
  for (const [txt, y, c, dud] of [
    ['NO', 3.55, FOAM, -1],
    ['SWIMMING', 2.65, DUCK, 4],
  ] as [string, number, string, number][]) {
    const [a, d] = face(txt, c, dud);
    for (const [from, to] of [
      [a, on],
      [d, off],
    ]) {
      if (from.p.length) {
        const geo = from.mesh(glow).geometry;
        to.add(geo.clone(), c, to.at(x, y, z - 0.02, 0, Math.PI));
        to.add(geo, c, to.at(x, y, z + 0.02));
      }
    }
  }
  b.add(s.mesh(mats.decor).geometry, '#2a2a1e', b.at(0, 0, 0));
  root.add(on.mesh(glow), odd(off.mesh(glow), 3));
}
// what hangs on the hut: a pipe, a lamp over every door, a clock that stopped at lunch
function hutThings(glow, hang) {
  const put = (batch, cells, mat = mats.decor) => hang(batch.mesh(mat, true), cells);
  for (const [x, y, z, on] of [
    [-62.25, 3.7, 70.5, [-62, 3, 72]],
    [-53.75, 3.7, 70.5, [-55, 3, 72]],
  ] as [number, number, number, number[]][]) {
    put(new Batch().ball(LAMP, 0.24, x, y, z, 0, 1, 8), [on], glow);
  }
  const p = new Batch();
  p.beam('#5d8a4a', 0.25, [-55.5, 0, 65.6], [-55.5, 6.4, 65.6], 0.05, 8);
  p.beam('#5d8a4a', 0.25, [-55.5, 6.4, 65.6], [-55.5, 6.4, 67], 0.05, 8);
  for (const y of [1.2, 4.2]) {
    p.cyl(DARK, 0.34, 0.34, 0.2, -55.5, y, 65.6, 0.03, 8);
  }
  put(p, [
    [-56, 2, 66],
    [-56, 4, 66],
  ]);
  const s = new Batch();
  s.cyl(CREAM, 0.65, 0.65, 0.12, -60.5, 3.2, 65.9, 0.06, 16, [Math.PI / 2, 0, 0]);
  s.box(INK, 0.08, 0.5, 0.04, -60.5, 3.4, 65.8, 0);
  s.box(INK, 0.36, 0.08, 0.04, -60.35, 3.2, 65.8, 0);
  put(s, [[-61, 3, 66]]);
}

export default {
  at: 'sw',
  name: 'Sewer',
  wave: 12,
  sign: '#a6ff5c',
  skin: ['#8c8a4e', '#7b7a44'],
  kinds: ['sewage', 'miner'],
  // a fat drain pipe along the top of the wall, dripping at every joint
  top(b, x, l, n) {
    b.box(STONE, l, 0.2, 0.96, x, 3.4, 0, 0.03);
    b.beam(n % 3 ? RUST : '#5d8a4a', 0.3, [x - l / 2, 3.8, 0], [x + l / 2, 3.8, 0], 0.04, 9);
    b.cyl(DARK, 0.4, 0.4, 0.24, x - l / 2 + 0.14, 3.8, 0, 0.025, 9, [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) {
      b.box(
        SLIME2,
        0.16,
        0.5 + ((n * 7) % 3) * 0.3,
        0.06,
        x - l * 0.3 + (n % 2) * l * 0.5,
        3.05 - ((n * 7) % 3) * 0.15,
        s * 0.46,
        0,
      );
    }
  },
  spawns: [
    [-89.5, 60, 'gap'],
    [-89, 87, 'hole'],
    [-72, 89, 'grave'],
    [-49, 68.5, 'hole'],
    [-52, 48.5, 'gap'],
    [-68, 47.5, 'hole'],
  ],
  crates: [
    [-87.5, 54],
    [-66, 54],
    [-78, 72, 5],
    [-58, 72, 5],
    [-49, 87],
    [-87, 78],
  ],
  power: [
    [-76, 73.5, 5],
    [-68, 73, 5],
    [-58, 70.5],
    [-79, 67],
    [-48.5, 49],
    [-83, 87],
    [-64, 61],
  ],
  players: [
    [-66, 60],
    [-60, 51],
    [-52, 78],
    [-82, 56],
  ],
  props: [
    { k: 'barrel', x: -85, z: 58, c: '#6fbf2a' },
    { k: 'barrel', x: -65.5, z: 88, c: '#6fbf2a' },
    { k: 'barrel', x: -53.5, z: 62, c: '#6fbf2a' },
    { k: 'barrel', x: -83.5, z: 47.5, c: '#6fbf2a' },
    { k: 'gas', x: -67, z: 59.5, c: '#c4622d' },
    { k: 'gas', x: -53, z: 82, c: '#c4622d' },
    { k: 'hydrant', x: -90, z: 72 },
    { k: 'trash', x: -55.5, z: 76 },
    { k: 'tire', x: -86, z: 85 },
    { k: 'cone', x: -73.5, z: 61.5 },
    { k: 'cone', x: -57, z: 84 },
    { k: 'ball', x: -73, z: 70 },
  ],
  plans() {
    return [works(), vaults()];
  },
  dress({ b, g, lights, glow, root, m, r, post, hang, odd, lamp }) {
    ground(g, b, lights, r);
    const moves = [tank(m, root, glow, b, lights, post), outfall(root, b, lights, glow, post)];
    arches(b);
    tunnelPipe(b, lights, post);
    overhead(b, post);
    trolleys(b, post);
    story(b, root, glow, odd, post);
    hutThings(glow, hang);
    // lamps in the channel, each under its own block
    for (const x of [-72, -68]) {
      hang(
        new Batch()
          .beam(INK, 0.03, [x, 4, 54.5], [x, 3.6, 54.5], 0, 4)
          .ball(LAMP, 0.26, x, 3.4, 54.5, 0, 1, 8)
          .mesh(glow),
        [[x, 4, 54]],
      );
    }
    lamp(-90, 55.5, 0, 0, b);
    lamp(-66, 78.5, 1.4, 1, b);
    lamp(-52.5, 63.5, 0, 0, b);
    lamp(-77, 88.5, 0, 0, b);
    // bulbs from the pier to the walls
    for (const [ax, ay, az, ex, ey, ez] of [
      [-77, 9.8, 73, -92, 6, 62],
      [-77, 9.8, 73, -61, 11, 89],
    ]) {
      b.rope(INK, 0.025, [ax, ay, az], [ex, ey, ez], 1, 12);
      for (let i = 1; i < 12; i++) {
        const u = i / 12;
        lights.ball(
          [DUCK, FOAM, '#ff9a5a'][i % 3],
          0.18,
          ax + (ex - ax) * u,
          ay + (ey - ay) * u - Math.sin(u * Math.PI) - 0.2,
          az + (ez - az) * u,
          0,
          1.2,
          6,
        );
      }
    }
    return (t) => {
      for (const f of moves) {
        f(t);
      }
    };
  },
};
