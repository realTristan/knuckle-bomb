// Bunker of a madman: a war room behind a round blast door, a rocket in its silo, barracks full of
// tinned bananas, a lab in the corner and an armoured supply stop on line 1. A bridge over the line joins the two roofs
import { Group, TorusGeometry } from 'three';
import { Plan, Batch, rise, crateStack, mats, thing, INK, CREAM } from '../../world/build.ts';
import { need } from '../../things.ts';
import { flat, disc, tiles } from './kit.ts';

// olive, khaki concrete, hazard yellow, alarm red
const OLIVE = '#66753a',
  OLIVE2 = '#7c8a47',
  KHAKI = '#d8d0ac',
  KHAKI2 = '#b3ab8a',
  HAZ = '#ffc61a',
  ALARM = '#e03a2c';
const SAND = ['#c4ad72', '#ad965f'],
  DARK = '#3d4230',
  METAL = '#9aa0a6',
  SLIME = '#6dffc4',
  BANANA = '#ffe23d',
  GLASS = '#c8ffd9';
// a lamp on a wall: which way its dome looks
const DOWN = [Math.PI / 2, 0, 0],
  WARM = '#ffe7a8';
const concrete = (i, j, k) => ((i + j + k) % 2 ? KHAKI : '#cbc39f');
const deck = (i, j, k) => ((i + k) % 2 ? OLIVE : OLIVE2);
const hazard = (i) => (i % 2 ? HAZ : DARK);

// ---------- blocks
// walls 4 high and a roof to stand on. gap(x, y, z) leaves a hole
function room(s, x0, z0, w, d, gap, wall) {
  for (let x = x0; x < x0 + w; x++) {
    for (let z = z0; z < z0 + d; z++) {
      const ex = x == x0 || x == x0 + w - 1,
        ez = z == z0 || z == z0 + d - 1,
        edge = ex || ez;
      s.set(x, 4, z, edge ? OLIVE : KHAKI2);
      if (!edge) {
        continue;
      }
      for (let y = 0; y < 4; y++) {
        if (gap(x, y, z)) {
          continue;
        }
        const slit = y == 2 && !(ex && ez) && (ex ? z : x) % 4 == 1;
        let colour;
        if (slit) {
          colour = GLASS;
        } else if (y == 0) {
          colour = DARK;
        } else if (ex && ez) {
          colour = OLIVE;
        } else {
          colour = wall(ex ? z : x, y);
        }
        s.set(x, y, z, colour, { glass: slit ? 1 : 0 });
      }
    }
  }
}
const within = (v, a, b) => v >= a && v <= b;
function house() {
  const s = new Plan('madbunker');
  // the war room. The south door is round
  room(
    s,
    50,
    -91,
    16,
    12,
    (x, y, z) =>
      (z == -80 && within(x, 54, 58) && (y < 3 || within(x, 55, 57))) ||
      ((x == 50 || x == 65) && within(z, -87, -84) && y < 3),
    (u, y) => {
      if (y == 3) {
        return KHAKI2;
      }
      if ((u + y) % 2) {
        return KHAKI;
      }
      return '#cbc39f';
    },
  );
  // the barracks
  room(
    s,
    63,
    -60,
    12,
    9,
    (x, y, z) =>
      y < 3 && ((z == -60 && within(x, 69, 71)) || (z == -52 && within(x, 67, 70)) || (x == 63 && within(z, -57, -55))),
    (u) => (u % 2 ? '#8b9a50' : '#a3b162'),
  );
  // cover on the two roofs
  for (const [x, z, w, d] of [
    [50, -91, 1, 4],
    [50, -83, 1, 4],
    [52, -80, 4, 1],
    [68, -60, 3, 1],
    [63, -55, 1, 3],
    [66, -52, 4, 1],
  ]) {
    s.fill(x, 5, z, w, 1, d, (i, j, k) => SAND[(i + k) % 2]);
  }
  // the bridge over the line, and the ramps up to it and to the barracks
  s.fill(64, 4, -79, 2, 1, 19, deck);
  for (const z of [-75, -65]) {
    s.fill(64, 0, z, 2, 4, 1, (i, j) => (j % 2 ? DARK : OLIVE));
  }
  rise(s, 59, 0, -79, 5, 2, 'e', 1, hazard);
  rise(s, 75, 0, -60, 5, 2, 'n', 1, hazard);
  // the gallery round the silo, over from the war room roof, and a ramp down at its other end
  s.fill(66, 4, -91, 25, 1, 3, deck);
  s.fill(88, 4, -88, 3, 1, 10, deck);
  for (const [x, z] of [
    [71, -89],
    [78, -89],
    [84, -89],
    [88, -88],
    [88, -82],
  ]) {
    s.fill(x, 0, z, 1, 4, 1, (i, j) => (j % 2 ? DARK : OLIVE));
  }
  rise(s, 88, 0, -78, 5, 3, 'n', 1, hazard);
  return s;
}
function yard() {
  const s = new Plan('madyard');
  const bags = (x, z, w, d, h = 1) => s.fill(x, 0, z, w, h, d, (i, j, k) => SAND[(i + j + k) % 2]);
  // the armoured stop: a platform on the line
  s.fill(47, 0, -67, 14, 1, 2, (i, j, k) => (k ? KHAKI2 : hazard(i)));
  bags(47, -65, 3, 1);
  bags(57, -65, 4, 1);
  s.fill(47, 1, -66, 1, 1, 1, SAND[0]);
  // two nests of sandbags
  bags(51, -52, 4, 1);
  bags(51, -51, 1, 2);
  bags(54, -51, 1, 1);
  bags(81, -75, 4, 1);
  bags(84, -74, 1, 1);
  // the lab: low walls with a wide way in on two sides
  const pane = (i, j) => (j ? GLASS : OLIVE);
  for (const [z, d] of [
    [-63, 6],
    [-51, 5],
  ]) {
    s.fill(83, 0, z, 1, 2, d, pane, {});
  }
  s.fill(84, 0, -63, 2, 2, 1, concrete);
  crateStack(s, 47, -75);
  crateStack(s, 67, -91);
  crateStack(s, 83, -67);
  return s;
}

// ---------- the rocket in its silo, the landmark
const RX = 74.5,
  RZ = -82;
function rocket(root, b, g, lights, glow, post) {
  disc(g, DARK, 5.2, RX, RZ, 0.022, 24);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    flat(g, i % 2 ? HAZ : INK, 1.16, 0.8, RX + Math.sin(a) * 4.6, RZ + Math.cos(a) * 4.6, 0.03 + (i % 2) * 0.005, a);
  }
  b.thing('zsewer_pad', RX, 0, RZ);
  b.thing('extra_rocket', RX, 0.49, RZ, 0, 0.55);
  post(RX, RZ, 2.6, 11.5);
  // the tower that holds it, behind
  const T = RZ - 3.7;
  b.thing('zsewer_gantry', RX, 0, T);
  post(RX, T, 1.1, 10.4);
  // fuel hose across the floor from two tanks at the back
  for (const x of [80.6, 83.2]) {
    b.thing('zsewer_tank', x, 0, -87.3);
    post(x, -87.3, 1, 3.2);
  }
  const hose = [
    [80.6, 0.25, -86.2],
    [79.6, 0.16, -84.6],
    [77.9, 0.16, -83.9],
    [75.4, 0.9, -82.5],
  ];
  for (let i = 1; i < hose.length; i++) {
    b.beam(INK, 0.16, hose[i - 1], hose[i], 0, 6);
  }
  // cold steam at its foot
  const puff = new Batch().ball('#e9f4ee', 0.4, 0, 0, 0, 0, 0.6, 8).mesh(glow).geometry;
  const steam = [0, 1, 2, 3, 4, 5].map(() => {
    const o = new Batch().mesh(glow);
    o.geometry = puff;
    root.add(o);
    return o;
  });
  return (t) =>
    steam.forEach((o, i) => {
      const u = (t * 0.45 + i / 6) % 1,
        a = i * 2.4;
      o.position.set(RX + Math.sin(a) * (1.4 + u * 1.9), 0.5 + u * 0.7, RZ + Math.cos(a) * (1.4 + u * 1.9));
      o.scale.setScalar(Math.sin(u * Math.PI) * 0.9 + 0.01);
    });
}
// the red button under glass, wired to the rocket. Somebody has fallen asleep beside it
function button(b, post) {
  const x = 69,
    z = -75.6;
  b.thing('zsewer_button', x, 0, z);
  b.beam(INK, 0.08, [x + 0.7, 0.15, z], [71.4, 0.1, -78], 0, 5);
  b.beam(INK, 0.08, [71.4, 0.1, -78], [73, 0.5, -80.4], 0, 5);
  post(x, z, 0.75, 2.1);
}

// ---------- the round blast door, half open, and the countdown over it
const SEG = {
  a: [0, 0.55, 0.5, 0.14],
  g: [0, 0, 0.5, 0.14],
  d: [0, -0.55, 0.5, 0.14],
  f: [-0.25, 0.28, 0.14, 0.55],
  b: [0.25, 0.28, 0.14, 0.55],
  e: [-0.25, -0.28, 0.14, 0.55],
  c: [0.25, -0.28, 0.14, 0.55],
};
const NUM = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function blastDoor(glow, hang, post) {
  hang(new Batch().thing('zsewer_doorring', 56.5, 1.6, -78.85).mesh(mats.decor, true), [
    [53, 1, -80],
    [56, 4, -80],
    [59, 1, -80],
  ]);
  // the plate, swung out on its hinge
  const door = new Batch().thing('zsewer_door', 0, 0, 0);
  const mesh = door.mesh(mats.decor, true),
    hinge = [53.9, -78.7],
    dx = -0.34,
    dz = 0.94;
  mesh.position.set(hinge[0] + dx * 2.45, 0, hinge[1] + dz * 2.45);
  mesh.rotation.y = Math.atan2(-dz, dx);
  hang(mesh, [
    [53, 0, -80],
    [53, 1, -80],
  ]);
  for (const u of [1, 2.6, 4]) {
    post(hinge[0] + dx * u, hinge[1] + dz * u, 0.45, 4);
  }
  // the countdown that starts again every time
  hang(new Batch().thing('zsewer_countdown', 61.5, 5.1, -78.95).mesh(mats.decor), [[61, 4, -80]]);
  const nums = NUM.map((keys) => {
    const n = new Batch();
    for (const k of keys) {
      const [u, v, w, h] = SEG[k];
      n.box('#ff5340', w, h, 0.06, 61.5 + u, 5.1 + v, -78.77, 0);
    }
    const o = n.mesh(glow),
      g = new Group();
    g.add(o);
    hang(g, [[61, 4, -80]]);
    return o;
  });
  return (t) => {
    const now = 9 - Math.floor(t % 10);
    nums.forEach((o, i) => {
      o.visible = i == now;
    });
  };
}

// ---------- what stands on the roofs and hangs on the back wall, to tell the two houses apart
function skyline(root, b, hang, post) {
  // the dish that listens for bananas
  b.thing('zsewer_dishfoot', 54, 5, -87);
  post(54, -87, 0.6, 1.8, 5);
  const turn = thing('common_dish'),
    at = new Group();
  turn.scale.setScalar(0.3);
  turn.position.set(54, 6.7, -87);
  at.add(turn);
  hang(at, [[54, 4, -87]]);
  // a stove pipe and the flag of the Major over the barracks
  const s = new Batch().thing('zsewer_stovepipe', 65.5, 5, -58);
  s.beam(METAL, 0.08, [73, 5, -58.5], [73, 8.4, -58.5], 0.03, 6);
  s.thing('common_flag', 73, 7.6, -58.5, Math.PI, 1.1, ALARM).thing('common_flagtop', 73, 8.4, -58.5);
  hang(s.mesh(mats.decor, true), [
    [65, 4, -58],
    [73, 4, -59],
  ]);
  // the Major himself, big, behind his rocket
  b.thing('extra_frame', 84.5, 8.3, -91.86, 0, 2.65, ALARM);
  b.thing('extra_portrait', 84.5, 8.56, -91.49, 0, 2.65);
  return (t) => {
    turn.rotation.y = Math.sin(t * 0.4) * 2.2;
  };
}

// ---------- the war room
function warRoom(root, b, lights, glow, hang, post) {
  // the map table: sea, made up countries, pins and a toy submarine
  const x = 57.5,
    z = -85.3;
  for (const u of [-1.6, 1.6]) {
    b.thing('shared_table_big', x + u, 0, z, 0, 1.1);
  }
  b.thing('zsewer_mapboard', x, 1.14, z);
  for (const u of [-2.4, 0, 2.4]) {
    post(x + u, z, 1.4, 1.1);
  }
  // chairs, one lies
  for (const [u, v] of [
    [-2, 1.8],
    [1.6, -1.8],
  ]) {
    b.thing('shared_chair', x + u, 0, z + v, v > 0 ? Math.PI : 0);
  }
  b.thing('shared_chair', 61.8, 0.47, -82.6, [0, 0.5, Math.PI / 2]);
  // the wall of screens
  const frame = new Batch(),
    on = new Batch(),
    wall = -89.9,
    hold = [
      [53, 2, -91],
      [58, 2, -91],
      [62, 2, -91],
    ];
  frame.thing('zsewer_screens', 57.5, 0, wall);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const sx = 53.4 + i * 2.75,
        sy = 1.2 + j * 1.65,
        kind = (i + j * 2) % 4;
      on.box(['#1d6b48', '#1e5470', '#7a2430', '#1d6b48'][kind], 2.35, 1.3, 0.04, sx, sy, wall + 0.15, 0);
      const line = (c, p, q) =>
        on.beam(c, 0.035, [sx + p[0], sy + p[1], wall + 0.19], [sx + q[0], sy + q[1], wall + 0.19], 0, 4);
      if (kind == 0) {
        for (const r of [0.25, 0.52]) {
          on.add(new TorusGeometry(r, 0.022, 4, 18), SLIME, on.at(sx, sy, wall + 0.19));
        }
        line(SLIME, [-0.65, 0], [0.65, 0]);
        line(SLIME, [0, -0.6], [0, 0.6]);
      } else if (kind == 1) {
        const p = [
          [-1, -0.3],
          [-0.6, 0.2],
          [-0.2, -0.1],
          [0.2, 0.4],
          [0.6, 0],
          [1, 0.35],
        ];
        for (let k = 1; k < p.length; k++) {
          line('#6fe8ff', p[k - 1], p[k]);
        }
      } else if (kind == 2) {
        line(BANANA, [-0.55, 0.15], [-0.25, -0.3]);
        line(BANANA, [-0.25, -0.3], [0.3, -0.3]);
        line(BANANA, [0.3, -0.3], [0.6, 0.3]);
        line(CREAM, [-0.9, -0.5], [0.9, 0.5]);
        line(CREAM, [-0.9, 0.5], [0.9, -0.5]);
      } else {
        for (let k = 0; k < 6; k++) {
          on.box(
            SLIME,
            0.22,
            0.25 + ((k * 5 + i) % 4) * 0.22,
            0.02,
            sx - 0.85 + k * 0.34,
            sy - 0.45 + (0.25 + ((k * 5 + i) % 4) * 0.22) / 2,
            wall + 0.18,
            0,
          );
        }
      }
    }
  }
  hang(frame.mesh(mats.decor), hold);
  hang(on.mesh(glow), hold);
  // the sweep of the radar
  const sweep = new Batch().box(CREAM, 0.52, 0.05, 0.02, 0.26, 0, 0, 0).mesh(glow),
    turn = new Group();
  turn.add(sweep);
  const holder = new Group();
  holder.add(turn);
  turn.position.set(53.4, 1.2, wall + 0.21);
  hang(holder, hold);
  // red cage lamps over the doors, and a light strip under the roof
  for (const [lx, lz, on_] of [
    [50.1, -85.5, [50, 3, -86]],
    [65.9, -85.5, [65, 3, -86]],
  ] as any[][]) {
    hang(
      new Batch()
        .thing(
          'common_bulkhead',
          lx + (lx < 60 ? -0.1 : 0.1),
          3.5,
          lz,
          lx < 60 ? -Math.PI / 2 : Math.PI / 2,
          0.8,
          ALARM,
        )
        .mesh(mats.decor),
      [on_],
    );
  }
  hang(new Batch().box('#ffe7a8', 7, 0.08, 0.3, 57.5, 3.94, -85.3, 0).mesh(glow), [
    [54, 4, -86],
    [60, 4, -86],
  ]);
  return (t) => {
    turn.rotation.z = -t * 2;
  };
}

// ---------- the barracks: bunks and far too many tins
function barracks(b, hang, post) {
  // heads to the west, somebody asleep in each
  const bunk = (x, z, drawn, c) => {
    b.thing('zsewer_bunkframe', x, 0, drawn);
    for (const y of [0, 1.4]) {
      b.thing('shared_bed', x, y, drawn, Math.PI / 2, 0.68, c);
    }
    post(x, z, 0.75, 2.3);
    post(x - 0.8, z, 0.5, 2.3);
    post(x + 0.8, z, 0.5, 2.3);
  };
  // drawn a little off their posts, clear of the walls
  bunk(65.4, -58.4, -58.15, ALARM);
  bunk(65.4, -52.7, -52.85, HAZ);
  const shelf = (x, z, w, side) => {
    const s = new Batch().thing(w < 3 ? 'zsewer_shelf2' : 'zsewer_shelf', x, 0, z),
      tins = new Batch();
    for (const y of [0.5, 1.5, 2.5]) {
      for (let u = -w / 2 + 0.25, k = 0; u < w / 2 - 0.1; u += 0.42, k++) {
        if (((k * 7 + y * 3) | 0) % 6 == 0) {
          continue;
        }
        tins.thing('zsewer_tin', x + u, y + 0.31, z, ((k * 5 + y * 3) % 5) * 0.16 - 0.32 + (side > 0 ? Math.PI : 0));
      }
    }
    const hold = [[Math.floor(x), 1, z + side < -56 ? -60 : -52]];
    hang(s.mesh(mats.decor, true), hold);
    hang(tins.mesh(mats.decor), hold);
    for (let u = -w / 2 + 0.4; u < w / 2; u += 0.8) {
      post(x + u, z, 0.4, 3);
    }
  };
  shelf(72.5, -58.65, 2.6, -1);
  shelf(72.4, -51.3 - 1, 3, 1);
  // a tower of tins, and the one that fell
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4 - j; i++) {
      const x = 72 + i * 0.46 + j * 0.23,
        y = 0.25 + j * 0.5;
      b.thing('zsewer_tin', x, y, -55.6, ((i * 3 + j) % 5) * 0.2 - 0.4, 0.93);
    }
  }
  post(72.7, -55.6, 0.9, 1.6);
  b.thing('zsewer_tin', 71, 0.22, -54.6, [0, 0, Math.PI / 2]);
  hang(new Batch().thing('common_bulkhead', 68.5, 3.84, -55.5, DOWN, 0.8, WARM).mesh(mats.decor), [[68, 4, -56]]);
}

// ---------- the lab: tanks with things that grew too well
function lab(root, b, g, lights, glow, post) {
  flat(g, '#57705c', 7.8, 15.6, 88.1, -54.5, 0.022);
  const blobs = [],
    bubbles = [];
  const bubble = new Batch().ball('#e6fff4', 0.13, 0, 0, 0, 0, 1, 8).mesh(glow).geometry;
  for (const [x, z, broken] of [
    [89.4, -60, 0],
    [89.4, -54.5, 0],
    [89.4, -49, 1],
  ]) {
    b.thing(broken ? 'zsewer_vatbroken' : 'zsewer_vat', x, 0, z);
    post(x, z, 1.4, broken ? 1.5 : 4.2);
    if (broken) {
      // it got out
      disc(lights, SLIME, 1.2, x - 2, z + 0.5, 0.034, 14);
      disc(lights, SLIME, 0.55, x - 3.4, z + 1, 0.04, 10);
      for (let i = 0; i < 4; i++) {
        for (const s of [-1, 1]) {
          disc(g, '#2f7a5e', 0.18, x - 4 - i * 0.7, z + 1 + i * 0.25 + s * 0.22, 0.034, 7);
        }
      }
      continue;
    }
    const o = thing(z < -57 ? 'zsewer_bananaman' : 'zsewer_apeblob');
    o.position.set(x, 0, z);
    root.add(o);
    blobs.push(o);
    for (let i = 0; i < 3; i++) {
      const q = new Batch().mesh(glow);
      q.geometry = bubble;
      q.position.set(x - 0.8, 1, z - 0.6 + i * 0.6);
      root.add(q);
      bubbles.push(q);
    }
  }
  // the desk with its flasks
  b.thing('shared_table', 86.7, 0, -46.2, 0, 1.1);
  b.thing('zsewer_flasks', 86.7, 1.1, -46.2);
  for (const u of [-1, 0, 1]) {
    post(86.7 + u, -46.2, 0.55, 1.1);
  }
  return (t) => {
    blobs.forEach((o, i) => {
      o.position.y = Math.sin(t * 1.1 + i * 2) * 0.14;
    });
    bubbles.forEach((o, i) => {
      o.position.y = 0.9 + ((t * 0.6 + i * 0.31) % 1) * 2.8;
    });
  };
}

// ---------- the armoured stop, and what lies about
function stop(root, b, post) {
  // a plated locker with a slot, and a roof of steel on two posts
  b.thing('zsewer_locker', 52, 0, -66.3);
  for (const u of [-1, 0, 1]) {
    post(52 + u, -66.3, 0.6, 2.5, 1);
  }
  for (const x of [49.6, 56]) {
    post(x, -66.6, 0.15, 3.2, 1);
  }
  b.thing('zsewer_canopy', 52.7, 0, -66);
  b.thing('common_bulkhead', 54.5, 4.06, -65.6, DOWN, 0.75, WARM);
  // ammunition, and a warning by the line
  for (const [x, y, z, t] of [
    [54.6, 1.3, -66.2, 0.1],
    [55.5, 1.3, -66.3, -0.2],
    [55, 1.9, -66.25, 0.35],
  ]) {
    b.thing('zsewer_crate', x, y, z, t);
  }
  post(55, -66.2, 0.9, 1.2, 1);
  const lampsRed = [
    [49.6, 4.6, -66.6],
    [56, 4.6, -66.6],
    [65.6, 5.5, -79.6],
  ].map((p) => {
    const o = thing('common_bulkhead', ALARM);
    o.position.set(p[0], p[1] - 0.1, p[2]);
    o.rotation.x = -Math.PI / 2;
    root.add(o);
    return o;
  });
  return (t) =>
    lampsRed.forEach((o, i) => {
      o.scale.setScalar((t * 1.6 + i * 0.5) % 1 < 0.5 ? 1 : 0.75);
    });
}

export default {
  at: 'ne',
  name: 'Bunker',
  wave: 14,
  sign: HAZ,
  skin: ['#9d9a7c', '#8d8a6d'],
  kinds: ['miner', 'mannequin'],
  // hazard stripes on the wall and a coil of wire along it
  top(b, x, l, n) {
    for (let i = 0, w = l / 4; i < 4; i++) {
      b.box((i + n * 4) % 2 ? HAZ : INK, w, 0.45, 0.9, x - l / 2 + w * (i + 0.5), 3.55, 0, 0);
    }
    b.box(DARK, l, 0.18, 1, x, 3.87, 0, 0.03);
    for (let u = x - l / 2 + 0.3; u < x + l / 2; u += 0.7) {
      b.add(new TorusGeometry(0.32, 0.03, 3, 8), METAL, b.at(u, 4.22, 0, 0, Math.PI / 2 - 0.35, 0));
    }
  },
  spawns: [
    [48, -89, 'hole'],
    [86, -89.5, 'gap'],
    [69, -78.5, 'hole'],
    [89.5, -65, 'gap'],
    [80, -64, 'grave'],
    [48, -47, 'hole'],
    [68, -55.5, 'gap'],
  ],
  crates: [
    [52, -82],
    [86.5, -51.5],
    [82, -77.5],
    [71, -55, 5],
    [89.5, -82, 5],
    [58, -66, 1],
  ],
  power: [
    [54, -86, 5],
    [81, -89.5, 5],
    [65, -70, 5],
    [85, -78],
    [52, -57],
    [79, -55],
    [68, -50],
    [63, -86],
  ],
  players: [
    [55, -75.5],
    [55, -56],
    [71, -64],
    [80, -57],
    [68.5, -84],
  ],
  props: (
    [
      ['gas', 79.5, -76],
      ['gas', 88, -74.5],
      ['barrel', 47.5, -71.5],
      ['barrel', 68, -87],
      ['barrel', 79, -49],
      ['barrel', 61, -62],
      ['trash', 49, -55],
      ['cone', 62, -75.5],
      ['cone', 78, -65.5],
      ['tire', 90, -45.8],
      ['tire', 70, -47],
    ] as [string, number, number][]
  )
    .map(([k, x, z]) => ({ k, x, z }) as { k: string; x: number; z: number; y?: number })
    .concat({ k: 'bell', x: 89.5, y: 5, z: -90 }),
  // the packs: common and match come with every map
  plans() {
    need('zsewer', 'shared', 'extra');
    return [house(), yard()];
  },
  dress({ a, m, root, b, g, lights, glow, r, post, hang, lamp }) {
    // bare concrete over the purple floor of the station
    flat(g, '#8b886f', 47, 47, 68.5, -68.5, 0.006);
    tiles(g, a.box, r, '#7e7c65', '#6c6a56');
    // warning stripes along both sides of the line, and before the ways in
    for (const z of [-73.5, -67.5]) {
      for (let x = 61.5; x < 90; x += 1.2) {
        if (x < 63 || x > 67) {
          flat(g, HAZ, 0.5, 0.9, x, z, 0.022, 0.7);
        }
      }
    }
    for (const x of [54.5, 55.7, 56.9, 58.1]) {
      flat(g, HAZ, 0.4, 2.2, x + 0.2, -74.8, 0.02, 0.6);
    }
    const moves = [
      rocket(root, b, g, lights, glow, post),
      blastDoor(glow, hang, post),
      warRoom(root, b, lights, glow, hang, post),
      lab(root, b, g, lights, glow, post),
      stop(root, b, post),
      skyline(root, b, hang, post),
    ];
    button(b, post);
    for (const [x0, z0, x1, z1] of [
      [64.1, -77, 64.1, -61],
      [65.9, -79, 65.9, -61],
      [66, -88.1, 88, -88.1],
      [88.1, -88, 88.1, -79],
    ]) {
      const rail = new Batch(),
        n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 3),
        at = (u) => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u];
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(i / n);
        rail.beam(HAZ, 0.06, [x, 5, z], [x, 6, z], 0.02, 5);
      }
      rail.beam(HAZ, 0.07, [x0, 6, z0], [x1, 6, z1], 0.02, 5);
      hang(
        rail.mesh(mats.decor),
        [0.1, 0.5, 0.9].map((u) => {
          const [x, z] = at(u);
          return [Math.floor(x), 4, Math.floor(z)];
        }),
      );
    }
    // striped lintels over the ways in: x, z, how wide, turned, the block that holds it
    for (const [x, z, w, turned, on] of [
      [70.5, -60.08, 3, 0, [70, 3, -60]],
      [69, -50.92, 4, 0, [69, 3, -52]],
      [62.92, -55.5, 3, 1, [63, 3, -56]],
      [49.92, -84.9, 4, 1, [50, 3, -86]],
      [66.08, -84.9, 4, 1, [65, 3, -86]],
    ] as [number, number, number, number, number[]][]) {
      const l = new Batch();
      for (let i = 0; i < w * 2; i++) {
        const u = -w / 2 + 0.25 + i * 0.5;
        l.box(
          i % 2 ? INK : HAZ,
          turned ? 0.14 : 0.5,
          0.42,
          turned ? 0.5 : 0.14,
          x + (turned ? 0 : u),
          3.24,
          z + (turned ? u : 0),
          0,
        );
      }
      hang(l.mesh(mats.decor), [on]);
    }
    barracks(b, hang, post);
    // bulbs strung from the tower of the rocket to the corners of the silo
    for (const [x, y, z] of [
      [87.5, 7, -73.6],
      [65.5, 7, -90.5],
      [88, 7, -90.5],
    ]) {
      b.rope(INK, 0.025, [RX, 10.2, RZ - 3.7], [x, y, z], 1, 10);
      if (y && z > -80) {
        b.beam(DARK, 0.1, [x, 0, z], [x, y, z], 0.03, 6);
        post(x, z, 0.15, y);
      } else {
        b.beam(DARK, 0.08, [x, 5, z], [x, y, z], 0.02, 5);
      }
      for (let i = 1; i < 10; i++) {
        const u = i / 10;
        lights.ball(
          [HAZ, '#ff6a50', SLIME][i % 3],
          0.14,
          RX + (x - RX) * u,
          10.2 + (y - 10.2) * u - Math.sin(u * Math.PI) - 0.16,
          RZ - 3.7 + (z - RZ + 3.7) * u,
          0,
          1.2,
          6,
        );
      }
    }
    for (const [x, z, ang] of [
      [47.5, -53.5, 0],
      [81, -63, 0],
      [61, -48, 0],
      [86, -72, 1.57],
    ]) {
      lamp(x, z, ang, x == 61, b);
    }
    m.labels.push({ t: 'TOP SECRET', c: '#ff5340', x: 56.5, y: 4.5, z: -78.4, w: 4.4 });
    return (t) => {
      for (const f of moves) {
        f(t);
      }
    };
  },
};
