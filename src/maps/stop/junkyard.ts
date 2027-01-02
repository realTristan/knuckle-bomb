// Junkyard: canyons of crushed cars with a way over the top, a crane that swings a wreck, a press that never stops,
// a bus on its side, tyres that bounce and an office on stilts to look out from. Rust, teal, mustard and iron.
import { Matrix4, Quaternion, Euler } from 'three';
import { V } from '../../core.ts';
import { Batch, Plan, thing, rise, blockAt, hash, mats, CREAM } from '../../world/build.ts';
import { need } from '../../things.ts';
import { Many } from '../../world/props.look.ts';
import { herd, type Bit } from '../herd.ts';
import { cells } from '../cover.ts';
import { IRON, STEEL, PLANK, LAMP, LINE, flat, disc, frame, word } from './kit.ts';

const RUST = ['#b5653f', '#9a5236'],
  TEAL = ['#4f8f8c', '#437c7e'],
  GOLD = ['#efb743', '#d99c32'],
  PANE = '#2c3350',
  RUBBER = '#2c2344';
const PAINTS = [RUST, TEAL, RUST, GOLD, TEAL];
// where the wheels of the stacked cars are: filled with the blocks, drawn with the rest
let wheels = [];
// the cars, cubes and bus that are drawn over the blocks (../herd.ts)
let bits: Bit[] = [];

// a flat car over len x 1 x wide blocks from (x0, y, z0), lying along x or z
function car(x0, y, z0, len, wide, along, tint) {
  const nom = Math.max(3, Math.min(5, len)),
    turn = hash(x0 * 3 + y, z0 + len) < 0.5 ? Math.PI : 0;
  bits.push({
    n: 'wreck' + nom,
    at: [x0 + (along ? len : wide) / 2, y, z0 + (along ? wide : len) / 2],
    yaw: (along ? 0 : Math.PI / 2) + turn,
    s: [len / nom, 1, wide / 3],
    tint,
    hold: cells([x0, y, z0, along ? len : wide, 1, along ? wide : len]),
  });
}

// a pile of cars pressed flat, one block high each. h: how high, or a number for every metre along. sides: where wheels stick out
function stack(s, x0, z0, w, d, h, seed, sides = '') {
  const along = w >= d,
    L = along ? w : d,
    D = along ? d : w,
    high = typeof h === 'function' ? h : () => h;
  const put = (u, y, v, c, o?) => (along ? s.set(x0 + u, y, z0 + v, c, o) : s.set(x0 + v, y, z0 + u, c, o));
  for (let y = 0; y < 12; y++) {
    for (let u = 0, i = 0; u < L; i++) {
      let len = 4 + (hash(seed, y * 31 + i) < 0.5 ? 1 : 0) - (!i && y % 2 ? 2 : 0);
      if (L - u - len < 3) {
        len = L - u;
      }
      const c = hash(seed, y * 47 + i) < 0.16 ? GOLD : [RUST, TEAL][(y + seed) % 2],
        mid = u + (len >> 1),
        on = [];
      for (let q = u; q < u + len; q++) {
        if (y < high(q)) {
          // a layer of wheels, a layer of squashed windows
          const pane = y % 2 && len > 2 && (q == mid || q == mid - 1);
          for (let v = 0; v < D; v++) {
            put(q, y, v, pane ? PANE : c[i % 2]);
          }
          on.push(q);
        }
      }
      // one car for every run of blocks that is there
      for (let a = 0, b = 1; b <= on.length; b++) {
        if (b == on.length || on[b] != on[b - 1] + 1) {
          const from = on[a];
          car(x0 + (along ? from : 0), y, z0 + (along ? 0 : from), b - a, D, along, c[0]);
          a = b;
        }
      }
      if (on.length > 2 && !(y % 2)) {
        for (const side of sides) {
          const face = side == 's' || side == 'e' ? 1 : 0;
          for (const q of [on[0] + 0.75, on.at(-1) + 0.25]) {
            const v = face ? D + 0.06 : -0.06,
              cell = [q | 0, y, face ? D - 1 : 0];
            wheels.push({
              x: x0 + (along ? q : v),
              y: y + 0.34,
              z: z0 + (along ? v : q),
              along,
              hold: along ? [x0 + cell[0], y, z0 + cell[2]] : [x0 + cell[2], y, z0 + cell[0]],
            });
          }
        }
      }
      u += len;
    }
  }
}

// a ramp that is solid underneath
const wedge = (s, x, y, z, len, wide, dir, c) => rise(s, x, y, z, len, wide, dir, 1, c, len);

// ---------- the piles: two canyon walls and the way over, over the road to the room on the other side
function scrap() {
  const s = new Plan('scrap', { smooth: 1 });
  stack(s, -33, -76, 13, 3, 5, 1, 'sn');
  stack(s, -33, -65, 13, 3, 5, 4, 'sn');
  wedge(s, -38, 0, -65, 5, 2, 'e', () => STEEL);
  // bridges: one across the canyon, one over the road
  s.fill(-23, 4, -73, 3, 1, 8, (i, j, k) => (k < 4 ? TEAL : RUST)[i == 1 ? 0 : 1]);
  s.fill(-20, 4, -70, 9, 1, 3, (i, j, k) => GOLD[k == 1 ? 0 : 1]);
  car(-23, 4, -73, 4, 3, 0, TEAL[0]);
  car(-23, 4, -69, 4, 3, 0, RUST[0]);
  car(-20, 4, -70, 5, 3, 1, GOLD[0]);
  car(-15, 4, -70, 4, 3, 1, GOLD[1]);
  // its walls, a car to every layer of a side, and two on the roof
  for (let y = 0; y < 4; y++) {
    const c = [RUST[0], TEAL[0]][y % 2];
    car(-11, y, -73, 9, 1, 0, c);
    car(-5, y, -73, 9, 1, 0, c);
    for (const z of [-73, -65]) {
      car(-10, y, z, 1, 1, 1, c);
      car(-6, y, z, 1, 1, 1, c);
    }
  }
  for (const z of [-73, -65]) {
    car(-9, 4, z, 3, 1, 1, TEAL[0]);
  }
  car(-11, 4, -73, 5, 3.5, 0, GOLD[0]);
  car(-11, 4, -68, 4, 3.5, 0, RUST[0]);
  car(-7.5, 4, -73, 4, 3.5, 0, RUST[0]);
  car(-7.5, 4, -69, 5, 3.5, 0, GOLD[0]);
  // a room under a roof of cars, doors north and south
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 7; x++) {
      for (let z = 0; z < 9; z++) {
        const edge = !x || x == 6 || !z || z == 8,
          door = x > 1 && x < 5 && (!z || z == 8) && y < 4;
        if ((y < 4 && !edge) || door) {
          continue;
        }
        let colour;
        if (y == 4) {
          colour = GOLD[x % 2];
        } else if (y == 2 && (x + z) % 4 == 2) {
          colour = PANE;
        } else {
          colour = [RUST, TEAL][y % 2][0];
        }
        s.set(-11 + x, y, -73 + z, colour);
      }
    }
  }
  wedge(s, -4, 0, -70, 5, 3, 'w', () => STEEL);
  // along the far fence: a skyline that steps up and down
  const step = (L) => (u) => L[((u / 4) | 0) % L.length];
  stack(s, -42, -92, 20, 3, step([2, 4, 3, 5, 2]), 2, 's');
  stack(s, 30, -92, 12, 3, step([3, 5, 2]), 3, 's');
  stack(s, -44, -71, 3, 6, step([3, 2]), 5, 'e');
  stack(s, 41, -74, 3, 8, step([2, 3]), 6, 'w');
  return s;
}

// ---------- the bus, the office on stilts, the scrap shop and what came out of the press
function works() {
  const s = new Plan('works', { smooth: (x, y, z) => x >= 2 && x < 14 && z >= -89 && z < -84 });
  for (let x = 2; x < 14; x += 2) {
    bits.push({ n: 'busflank', at: [x + 1, 0, -89], hold: cells([x, 0, -89, 2, 4, 1]) });
    bits.push({ n: 'busbelly', at: [x + 1, 0, -84], hold: cells([x, 0, -85, 2, 4, 1]) });
    bits.push({ n: 'bustop', at: [x + 1, 5, -86.5], hold: cells([x, 4, -89, 2, 1, 5]) });
  }
  for (const [x, i] of [
    [2, 2],
    [14, 13],
  ]) {
    bits.push({
      n: 'busend',
      at: [x, 0, -86.5],
      hold: [
        [i, 4, -89],
        [i, 4, -85],
      ],
    });
  }
  // the bus lies on its side: run through it, or over its windows
  for (let i = 0; i < 12; i++) {
    const x = 2 + i;
    for (let y = 0; y < 4; y++) {
      s.set(x, y, -89, y == 1 ? CREAM : TEAL[i % 2]);
      s.set(x, y, -85, i % 5 == 2 ? RUBBER : IRON);
    }
    for (let z = -89; z < -84; z++) {
      const pane = z > -89 && z < -85 && i % 3;
      s.set(x, 4, z, pane ? PANE : GOLD[z == -87 ? 1 : 0], { glass: pane ? 1 : 0 });
    }
  }
  wedge(s, -3, 0, -84, 5, 2, 'e', (i) => PLANK[i % 3]);

  // the office: a container on legs, stairs inside up to the lookout
  for (const x of [29, 36]) {
    for (const z of [-76, -69]) {
      s.fill(x, 0, z, 1, 4, 1, IRON);
    }
  }
  s.fill(29, 4, -76, 8, 1, 8, (i, j, k) => PLANK[(i + k * 2) % 3]);
  for (let y = 5; y < 10; y++) {
    for (let i = 0; i < 8; i++) {
      for (let k = 0; k < 8; k++) {
        const edge = !i || i == 7 || !k || k == 7,
          x = 29 + i,
          z = -76 + k;
        if (y == 9) {
          if (!(k > 0 && k < 3 && i > 0 && i < 6)) {
            s.set(x, y, z, edge ? GOLD[0] : STEEL);
          }
          continue;
        }
        const door = y < 9 && ((k == 7 && i > 1 && i < 5) || (!i && k > 3 && k < 6));
        if (!edge || door) {
          continue;
        }
        const pane = (y == 6 || y == 7) && (i % 7 ? i > 1 && i < 6 : k > 1 && k < 6) && k != 7;
        let colour2;
        if (pane) {
          colour2 = PANE;
        } else if (y == 8) {
          colour2 = CREAM;
        } else {
          colour2 = TEAL[(i + k) % 2];
        }
        s.set(x, y, z, colour2, { glass: pane ? 1 : 0 });
      }
    }
  }
  wedge(s, 30, 5, -75, 5, 2, 'e', () => STEEL);
  for (const [x, z] of [
    [29, -76],
    [36, -76],
    [29, -69],
    [36, -69],
  ]) {
    s.set(x, 10, z, GOLD[1]);
  }
  wedge(s, 31, 0, -68, 5, 2, 'n', (i) => PLANK[i % 3]);

  // the scrap shop: three doors and a roof to hold
  for (let y = 0; y < 5; y++) {
    for (let i = 0; i < 11; i++) {
      for (let k = 0; k < 8; k++) {
        const edge = !i || i == 10 || !k || k == 7,
          x = -34 + i,
          z = -54 + k;
        if (y == 4) {
          let colour3;
          if (edge) {
            colour3 = GOLD[0];
          } else if (i % 2) {
            colour3 = RUST[0];
          } else {
            colour3 = RUST[1];
          }
          s.set(x, y, z, colour3);
          continue;
        }
        const door = (!k && i > 3 && i < 7) || ((!i || i == 10) && k > 2 && k < 5);
        if (!edge || door) {
          continue;
        }
        const pane = y == 2 && !k && (i == 1 || i == 2 || i == 8 || i == 9);
        let colour4;
        if (pane) {
          colour4 = PANE;
        } else if (y == 3) {
          colour4 = CREAM;
        } else {
          colour4 = TEAL[(i % 2) ^ (k % 2)];
        }
        s.set(x, y, z, colour4, { glass: pane ? 1 : 0 });
      }
    }
  }
  wedge(s, -23, 0, -53, 5, 2, 'w', () => STEEL);

  // cubes out of the press
  const cube = (x, y, z, c) => {
    s.fill(x, y, z, 2, 2, 2, (i, j, k) => c[(i + j + k) % 2]);
    bits.push({
      n: 'bale',
      at: [x + 1, y, z + 1],
      yaw: (Math.floor(hash(x, y * 7 + z) * 4) * Math.PI) / 2,
      tint: c[0],
      hold: cells([x, y, z, 2, 2, 2]),
    });
  };
  cube(13, 0, -54, RUST);
  cube(15, 0, -54, TEAL);
  cube(13, 0, -52, GOLD);
  cube(14, 2, -54, GOLD);
  cube(15, 0, -49, RUST);
  cube(17, 0, -74, TEAL);
  cube(17, 0, -76, GOLD);
  cube(17, 2, -75, RUST);
  return s;
}

const M4 = new Matrix4(),
  Q = new Quaternion(),
  E = new Euler(),
  P = V(),
  S = V();

export default {
  at: 'n',
  name: 'Junkyard',
  wave: 4,
  sign: LINE,
  skin: ['#a95c3d', '#4a8583'],
  kinds: ['tin', 'magnet', 'dog', 'wolf'],
  // what sits on the wall: cars that did not fit
  top(b, x, l, n) {
    const c = PAINTS[(n * 2 + 1) % 5],
      w = l - 0.5;
    if (w > 2) {
      b.thing('zmotel_wallcar', x, 3, 0, n % 2 ? Math.PI : 0, w / 3.5, c[0]);
    } else {
      b.thing('zmotel_fender', x, 3.08, 0, n, 1.2);
    }
  },
  spawns: [
    [-38, -87, 'gap'],
    [-29, -69, 'hole'],
    [-40, -49, 'gap'],
    [16, -87, 'hole'],
    [27, -89, 'gap'],
    [40, -49, 'hole'],
    [17, -64, 'hole'],
  ],
  crates: [
    [-27, -74.5, 5],
    [33, -70.5, 10],
    [8, -87, 0],
    [-8, -71, 0],
    [-29, -50, 5],
    [13, -63, 0],
  ],
  power: [
    [-28, -63.5, 5],
    [33, -70, 5],
    [8, -87, 5],
    [5, -50.5],
    [-27, -50],
    [-40, -66],
    [-21, -69, 5],
  ],
  players: [
    [1, -62],
    [24, -58],
    [-28, -58],
    [19, -80],
    [-40, -75],
  ],
  props: [
    { k: 'barrel', x: -20.5, z: -54 },
    { k: 'barrel', x: 36, z: -52 },
    { k: 'barrel', x: 15, z: -79 },
    { k: 'barrel', x: -35, z: -73 },
    { k: 'tire', x: -21, z: -79 },
    { k: 'tire', x: 19, z: -57 },
    { k: 'tire', x: 39, z: -86 },
    { k: 'gas', x: -8, z: -87 },
    { k: 'vend', x: 38, z: -55 },
    { k: 'trash', x: -22, z: -47 },
    { k: 'trash', x: 28, z: -79 },
    { k: 'glass', x: -9, z: -66 },
  ],
  plans() {
    need('zmotel', 'extra', 'landmarks', 'mapthingsb');
    wheels = [];
    bits = [];
    return [scrap(), works()];
  },
  dress({ b, g, lights, glow, root, r, m, post, hang, group, neon, odd, lamp }) {
    herd(m, bits);
    // ---------- the ground: packed earth, ruts of the loader, oil
    for (const [x, z, w, d, i] of [
      [5, -66, 31, 20, 0],
      [-27, -69, 19, 10, 1],
      [5, -50.5, 24, 9, 2],
      [33, -54, 20, 14, 3],
      [-28, -84, 26, 11, 4],
    ]) {
      flat(g, i % 2 ? '#6f5a55' : '#766058', w, d, x, z, 0.024 + i * 0.00001);
    }
    for (const [z, x0, x1] of [
      [-79.6, -44, 44],
      [-58.4, -44, 44],
    ]) {
      for (const s of [-0.9, 0.9]) {
        for (let x = x0; x < x1; x += 2.6) {
          flat(g, '#54424a', 1.9, 0.34, x + 1, z + s + Math.sin(x * 0.21) * 0.5, 0.029, -Math.cos(x * 0.21) * 0.1);
        }
      }
    }
    for (const [x, z, q] of [
      [2, -74, 1.5],
      [15, -68, 1.1],
      [-26, -71, 1.2],
      [6, -57, 0.9],
      [-40, -82, 1.3],
      [24, -83, 1],
      [36, -63, 1.2],
      [-6, -52, 0.8],
      [11, -79, 0.7],
    ]) {
      disc(g, '#7a5f9e', q * 1.1, x, z, 0.056, 11);
      disc(g, '#3f6a70', q * 0.97, x + q * 0.08, z, 0.061, 11);
      disc(g, '#241c36', q * 0.8, x, z, 0.066, 11);
      for (let i = 0; i < 3; i++) {
        disc(
          g,
          '#241c36',
          q * 0.17,
          x + Math.cos(i * 2.2 + x) * q * 1.4,
          z + Math.sin(i * 2.2 + x) * q * 1.4,
          0.071,
          7,
        );
      }
    }
    // loose bits at the feet of the piles
    for (const [x, z, n] of [
      [-31, -72, 9],
      [-22, -66, 7],
      [-14, -88, 9],
      [24, -90, 8],
      [-43, -63, 6],
      [42, -64, 6],
      [-43, -90, 7],
      [43, -90, 6],
      [20, -46.5, 6],
    ]) {
      for (let i = 0; i < n; i++) {
        const u = x + (r() - 0.5) * 2.6,
          v = z + (r() - 0.5) * 1.8,
          k = r();
        if (k < 0.25) {
          b.thing('shared_wheel', u, 0.17, v, [r() * 0.3, 0, Math.PI / 2], 0.71);
        } else {
          b.thing(
            ['zmotel_spring', 'zmotel_fender', 'zmotel_sink', 'zmotel_fender'][i % 4],
            u,
            0,
            v,
            r() * 6.3,
            0.7 + r() * 0.45,
          );
        }
      }
    }

    // ---------- tyres: towers of them, and two fat ones that throw you up
    const towers = [
      [-27, -85.5, 9],
      [-25, -87, 6],
      [23, -88.5, 11],
      [21.2, -87.4, 5],
      [29.5, -48, 10],
      [31.6, -47.6, 7],
      [-43, -48, 8],
      [-14, -90, 7],
      [42.6, -47, 12],
    ];
    towers.forEach(([x, z, n], j) => {
      let u = x,
        v = z;
      for (let i = 0; i < n; i++) {
        u += (r() - 0.5) * 0.2;
        v += (r() - 0.5) * 0.2;
        let colour5;
        if (i == n - 1 && j % 2) {
          colour5 = TEAL[0];
        } else if (j % 3 == 0 && i % 4 == 2) {
          colour5 = GOLD[1];
        } else {
          colour5 = '';
        }
        b.thing('shared_wheel', u, 0.36 + i * 0.68, v, [0, i * 2.4 + j, Math.PI / 2], 1.4, colour5);
      }
      post(x, z, 1.1, n * 0.68);
    });
    for (const [x, z, up] of [
      [-24, -81, 20],
      [26.5, -72, 25],
    ]) {
      b.thing('zmotel_bouncer', x, 0, z, up);
      m.pads.push({ p: V(x, 0, z), r: 1.5, up });
    }

    // ---------- oil barrels in their corners
    for (const [x, z, n] of [
      [39, -47.5, 5],
      [-43, -84, 4],
      [-19.8, -47, 3],
      [27, -82.5, 3],
      [-9, -90, 4],
    ]) {
      for (let i = 0; i < n; i++) {
        const u = x + [0, 1.05, 0.5, -0.55, 1.6][i],
          v = z + [0, 0.1, 0.95, 0.85, 1][i],
          c = [TEAL[0], RUST[0], GOLD[0]][(i + n) % 3];
        b.thing('shared_drum', u, 0, v, Math.atan2(-u, -68 - v), 0.93, c);
        post(u, v, 0.5, 1.45);
      }
    }

    // ---------- the crane. Its magnet has hold of somebody's car
    const CX = 10,
      CZ = -70,
      H = 19,
      tip = V(-0.5, H, -61.5),
      back = V(CX + (CX - tip.x) * 0.42, H, CZ + (CZ - tip.z) * 0.42);
    b.thing('landmarks_foot', CX, 0, CZ, 0, 0.75);
    post(CX, CZ, 1.5, H);
    const foot = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [u, v] of foot) {
      b.beam(GOLD[0], 0.16, [CX + u * 1.1, 0.6, CZ + v * 1.1], [CX + u * 0.8, H, CZ + v * 0.8], 0.05, 5);
    }
    for (let i = 0; i < 7; i++) {
      const y = 0.7 + i * 2.6,
        w = 1.1 - (0.3 * y) / H,
        w2 = 1.1 - (0.3 * (y + 2.6)) / H;
      for (let k = 0; k < 4; k++) {
        const [a, c] = [foot[k], foot[(k + 1) % 4]],
          e = (i + k) % 2;
        b.beam(
          GOLD[1],
          0.07,
          [CX + (e ? c : a)[0] * w, y, CZ + (e ? c : a)[1] * w],
          [CX + (e ? a : c)[0] * w2, Math.min(H, y + 2.6), CZ + (e ? a : c)[1] * w2],
          0.025,
          4,
        );
      }
    }
    // the arm and its short end with the weights
    const side = V(tip.z - CZ, 0, CX - tip.x)
        .normalize()
        .multiplyScalar(0.6),
      at = (t, y, s) => [CX + (tip.x - CX) * t + side.x * s, y, CZ + (tip.z - CZ) * t + side.z * s];
    for (const s of [-1, 1]) {
      b.beam(GOLD[0], 0.14, at(-0.42, H, s), at(1, H, s), 0.05, 5);
    }
    b.beam(GOLD[0], 0.14, at(-0.2, H + 1.3, 0), at(1, H + 0.2, 0), 0.05, 5);
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      b.beam(GOLD[1], 0.06, at(t, H, i % 2 ? 1 : -1), at(t + 0.11, H + 1.3 - (t + 0.11) * 0.9, 0), 0.02, 4);
      b.beam(GOLD[1], 0.06, at(t, H, -1), at(t, H, 1), 0.02, 4);
    }
    b.beam(IRON, 0.06, [CX, H + 4, CZ], at(1, H + 0.3, 0), 0, 4);
    b.beam(IRON, 0.06, [CX, H + 4, CZ], at(-0.4, H + 0.2, 0), 0, 4);
    b.beam(GOLD[0], 0.2, [CX, H, CZ], [CX, H + 4, CZ], 0.05, 6);
    const yaw = Math.atan2(tip.x - CX, tip.z - CZ);
    b.thing('landmarks_weights', back.x, H + 0.35, back.z, yaw, 0.78);
    // the cab, and the one who should be driving
    b.thing('landmarks_cab', ...at(0.08, H - 2.35, 2.6), yaw);
    b.thing('zmotel_beacon', CX, H + 4.25, CZ);
    const beacon = thing('zmotel_lens', '#ff6a4a');
    beacon.position.set(CX, H + 4.27, CZ);
    root.add(odd(beacon, 3));
    // what swings: cable, magnet, chains and the car, from the end of the arm
    const hook = new Batch(),
      spark = new Batch();
    hook.beam(IRON, 0.09, [0, 0, 0], [0, -9.6, 0], 0.03, 5);
    hook.thing('zmotel_magnet', 0, -9.6, 0).thing('zmotel_hookcar', 0, -11, 0, 0.25);
    for (const s of [-1, 1]) {
      spark.ball('#8ff4ff', 0.17, s * 1.75, -10.9, 0, 0, 1, 6);
    }
    const swing = group(tip.x, H, tip.z, hook.mesh(mats.decor, true), odd(spark.mesh(glow), 8));
    root.add(swing);

    // ---------- the press. It comes down whether or not anybody is under it
    const PX = 5,
      PZ = -50.5;
    flat(g, '#3c3450', 8, 5, PX, PZ, 0.074);
    for (let i = 0; i < 8; i++) {
      for (const v of [-2.75, 2.75]) {
        flat(g, i % 2 ? GOLD[0] : RUBBER, 1, 0.5, PX - 3.5 + i, PZ + v, 0.078);
      }
    }
    // what is left of the last one
    flat(g, RUST[0], 3.6, 1.9, PX + 0.2, PZ - 0.1, 0.13, 0.3);
    flat(g, PANE, 1.2, 1.4, PX, PZ, 0.135, 0.3);
    for (const [u, v] of [
      [-2, -0.9],
      [2.1, 1],
    ]) {
      b.thing('shared_wheel', PX + u, 0.12, PZ + v, [u, 0, Math.PI / 2], 0.52);
    }
    for (const s of [-1, 1]) {
      const x = PX + s * 4.2;
      b.thing('zmotel_presspost', x, 0, PZ);
      post(x, PZ - 0.45, 0.8, 9);
      post(x, PZ + 0.45, 0.8, 9);
      b.thing('zmotel_beacon', x, 9.8, PZ);
      const lens = thing('zmotel_lens');
      lens.position.set(x, 9.82, PZ);
      root.add(odd(lens, 5 + s * 4));
    }
    b.thing('zmotel_pressbeam', PX, 8.2, PZ);
    const head = new Batch();
    head.thing('zmotel_presshead', 0, 0, 0);
    const ram = head.mesh(mats.decor, true);
    ram.position.set(PX, 6, PZ);
    root.add(ram);
    for (const s of [1, -1]) {
      const sign = group(
        PX,
        8.2,
        PZ + s * 1.34,
        ...neon(2.1, 0.6, (on, off) => word(on, off, 'PRESS', 0, 0, 0.2, GOLD[0], 3), 12),
      );
      if (s < 0) {
        sign.rotation.y = Math.PI;
      }
      root.add(sign);
    }

    // ---------- the scrap shop: its name, a counter, shelves of hubcaps
    const scrapSign = group(
      -28.5,
      6.4,
      -54.2,
      ...neon(
        3.6,
        1,
        (on, off, back) => {
          word(on, off, 'SCRAP', 0, 0, 0.33, GOLD[0], 1);
          frame(on, '#5ff2ff', 3.4, 0.82);
          for (const x of [-2.6, 2.6]) {
            back.beam(IRON, 0.1, [x, -1.6, -0.05], [x, -0.9, -0.05], 0.02, 5);
          }
        },
        2,
      ),
    );
    scrapSign.rotation.y = Math.PI;
    hang(scrapSign, [
      [-31, 4, -54],
      [-27, 4, -54],
    ]);
    const shop = new Batch();
    for (let i = 0; i < 7; i++) {
      shop.thing('zmotel_hubcap', -31.6 + i * 1.05, 2.5 + (i % 2) * 0.3, -47.08, Math.PI, 1, i % 3 ? STEEL : GOLD[0]);
    }
    hang(shop.mesh(mats.decor), [
      [-31, 2, -47],
      [-26, 2, -47],
    ]);

    // ---------- the bus: wheels on its underside, lamps at its ends
    const under = new Batch(),
      eyes = new Batch();
    for (const x of [4, 12]) {
      for (const y of [1, 3.1]) {
        under.thing('shared_wheel', x, y, -83.86, Math.PI / 2, 1.06);
      }
    }
    under.beam(RUST[1], 0.13, [4, 2, -83.8], [12, 2.3, -83.8], 0.03, 6);
    for (const y of [1, 3]) {
      for (const x of [1.96, 14.04]) {
        eyes.thing('zmotel_headlamp', x, y, -84.5, x < 8 ? -Math.PI / 2 : Math.PI / 2);
      }
    }
    hang(under.mesh(mats.decor, true), [
      [4, 1, -85],
      [12, 3, -85],
    ]);
    hang(eyes.mesh(mats.decor), [
      [2, 1, -85],
      [13, 1, -85],
    ]);

    // ---------- the dog. Nobody has seen more of it than this
    const DX = -20.5,
      DZ = -89.6;
    b.thing('zmotel_kennel', DX, 0, DZ);
    post(DX, DZ, 1.3, 2.4);
    const dog = thing('zmotel_dogeyes', '', false);
    dog.position.set(DX, 0.85, DZ + 1.07);
    root.add(odd(dog, 17));
    b.thing('zmotel_dogchain', DX + 0.65, 0, DZ + 1.4);
    b.thing('zmotel_bowl', DX + 2.4, 0, DZ + 1.7);
    for (const [u, v, a] of [
      [-1.7, 1.6, 0.4],
      [1.9, 2.6, 1.9],
    ]) {
      b.thing('zmotel_bone', DX + u, 0, DZ + v, -a);
    }
    m.labels.push({ t: 'BEWARE', c: LINE, x: DX, y: 2.9, z: DZ + 1.3, w: 3 });

    // ---------- small stories: a bath on the canyon wall with its duck, a traffic light nobody obeys
    const bath = new Batch();
    bath.thing('zmotel_tub', -31, 5.08, -75, Math.PI / 2, 0.9);
    bath.thing('extra_duck', -31.15, 5.7, -75, Math.PI / 2, 0.65);
    hang(bath.mesh(mats.decor, true), [
      [-32, 4, -75],
      [-31, 4, -75],
    ]);
    b.thing('zmotel_trafficlight', -10.4, 0, -79);
    post(-10.4, -79, 0.18, 4.4);
    const green = thing('zmotel_lens', '#a6ff5c', false);
    green.position.set(-10.16, 4.46, -78.68);
    green.scale.setScalar(0.6);
    root.add(odd(green, 26));

    // ---------- light: bulbs strung from the crane to the office and the shop end, and lamps
    const wire = new Batch();
    for (const [a, c, n] of [
      [[CX + 1, 9, CZ - 0.8], [29.5, 10.9, -76], 12],
      [[CX, 9, CZ + 1], [PX + 4.2, 9.2, PZ], 12],
      [[-20, 6.6, -73], [-10.6, 5.2, -79], 7],
    ] as [number[], number[], number][]) {
      wire.rope(RUBBER, 0.03, a, c, 1.2, 8);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        b.thing(
          'zmotel_bulb',
          a[0] + (c[0] - a[0]) * t,
          a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.2 - 0.2,
          a[2] + (c[2] - a[2]) * t,
          0,
          1.1,
          [LAMP, '#ff8a5c', '#8ff4ff'][i % 3],
        );
      }
    }
    b.cyl(IRON, 0.1, 0.14, 5.2, -20, 7.6, -73, 0.03, 7);
    root.add(wire.mesh(mats.decor));
    for (const [x, z, a, bad] of [
      [-10.6, -56, -0.4, 0],
      [19.5, -83, 2.4, 0],
      [-37, -57, 0.6, 1],
      [38.5, -63, 2.8, 0],
      [-36, -79.5, -0.9, 0],
    ]) {
      lamp(x, z, a, bad, b);
    }

    // ---------- the wheels of the stacked cars, all in one go. Each goes with the block it is on
    // a Many draws only those the camera sees (world/props.look.js)
    const tyres = new Many(root, 'wheel', '', wheels.length);
    m.many.push(tyres);
    const list = wheels,
      place = (i, on) => {
        const w = list[i];
        M4.compose(
          P.set(w.x, w.y, w.z),
          Q.setFromEuler(E.set(0, w.along ? Math.PI / 2 : 0, 0)),
          S.setScalar(on ? 0.44 : 0),
        );
        if (on) {
          tyres.set(i, M4);
        } else {
          tyres.hide(i);
        }
        w.on = on;
      };
    list.forEach((w, i) => place(i, true));

    let next = 0;
    return (t) => {
      // slow up, hang there, slam
      const p = (t / 4.5) % 1;
      let down;
      if (p < 0.55) {
        down = 1 - p / 0.55;
      } else if (p < 0.88) {
        down = 0;
      } else if (p < 0.93) {
        down = (p - 0.88) / 0.05;
      } else {
        down = 1;
      }

      ram.position.y = 7.1 - 2.9 * down;
      swing.rotation.z = Math.sin(t * 0.9) * 0.09;
      swing.rotation.x = Math.sin(t * 0.63) * 0.05;
      swing.rotation.y = Math.sin(t * 0.31) * 0.6;
      if (t < next && next - t < 1) {
        return;
      }
      next = t + 0.4;
      list.forEach((w, i) => {
        if (!(w.id >= 0)) {
          w.id = blockAt(m, ...(w.hold as [number, number, number]));
        }
        const on = w.id >= 0 && !!(m.on ? m.on[w.id] : true);
        if (on != w.on) {
          place(i, on);
        }
      });
    };
  },
};
