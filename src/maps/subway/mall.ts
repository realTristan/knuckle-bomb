// Mall: a dead underground mall with its own stop. Six shops under a gallery round a dry fountain, stopped escalators
// up to it, a bridge over the line, a food court and a photo booth. Coral, cream, plum and mint
import { Plan, Batch, rise, tidy, mats, INK, CREAM } from '../../world/build.ts';
import { flat, disc, word, tiles, STEEL, IRON } from './kit.ts';

const CORAL = '#f0798c',
  PLUM = '#6d3f73',
  MINT = '#7fdcc4',
  SHELL = '#f7e6da',
  SKIN = '#f1c9b4',
  SLAT = ['#c7bfd2', '#a59db6'];
const HOT = '#ff4f9a',
  GLOW = '#8dffe0',
  SUN = '#ffd24a',
  DARK = '#33243f';

const esc = (i) => (i % 2 ? '#5b5470' : '#a49db8'); // escalator steps
const deck = (i, j, k) => (((i >> 1) + (k >> 1)) & 1 ? '#c99bb0' : '#bb8ba3');

// the shops, their back against the outer wall, their roofs the upper floor
function gallery() {
  const s = new Plan('mall gallery');
  // north: three shops, x -91..-61, the fronts at z -86
  s.fill(-92, 4, -92, 32, 1, 7, deck);
  for (const x of [-91, -81, -71, -61]) {
    s.fill(x, 0, -92, 1, 4, 7, (i, j, k) => (k == 6 ? CREAM : PLUM));
  }
  for (const [x, c] of [
    [-90, CORAL],
    [-80, MINT],
    [-70, SUN],
  ] as [number, string][]) {
    s.fill(x, 3, -86, 9, 1, 1, (i) => SLAT[i % 2]);
    s.fill(x, 4, -86, 9, 1, 1, c);
  }
  // west: three more, z -65..-47, the fronts at x -86
  s.fill(-92, 4, -66, 7, 1, 21, deck);
  for (const z of [-66, -59, -52, -46]) {
    s.fill(-92, 0, z, 7, 4, 1, (i) => (i == 6 ? CREAM : PLUM));
  }
  for (const [z, d, c] of [
    [-65, 6, MINT],
    [-58, 6, CORAL],
    [-51, 5, SUN],
  ] as [number, number, string][]) {
    s.fill(-86, 3, z, 1, 1, d, (i, j, k) => SLAT[k % 2]);
    s.fill(-86, 4, z, 1, 1, d, c);
  }
  // the way between them, over the line
  s.fill(-92, 4, -85, 5, 1, 19, (i, j, k) => (i == 4 ? PLUM : deck(i, j, k)));
  for (const z of [-80, -74, -67]) {
    s.fill(-88, 0, z, 1, 4, 1, (i, j) => (j == 3 ? CORAL : CREAM));
  }
  // three escalators that stopped for good
  rise(s, -60, 0, -91, 5, 3, 'w', 1, esc);
  rise(s, -72, 0, -85, 5, 3, 'n', 1, esc);
  rise(s, -85, 0, -66, 5, 3, 'w', 1, esc);
  tidy(s);
  return s;
}

const FX = -69,
  FZ = -55; // the fountain

function court() {
  const s = new Plan('mall court');
  // the low kerb of the dry basin, eight sides, open to all four ways
  for (let x = -4; x < 4; x++) {
    for (let z = -4; z < 4; z++) {
      const u = Math.abs(x + 0.5),
        v = Math.abs(z + 0.5),
        hi = Math.max(u, v),
        lo = Math.min(u, v);
      if (lo > 1 && ((hi == 3.5 && lo < 3) || (lo == 2.5 && hi == 2.5))) {
        s.set(FX + x, 0, FZ + z, CREAM, { a: 0.6 });
      }
    }
  }
  // the mall stop: a platform on each side
  for (const z of [-75, -67]) {
    const h = z == -75 ? 2 : 1,
      c = (i, j, k) => {
        if (k == (z == -75 ? h - 1 : 0)) {
          return SUN;
        }
        if (i % 3) {
          return SHELL;
        }
        return CORAL;
      };
    s.fill(-76, 0, z, 12, 1, h, c);
    rise(s, -78, 0, z, 2, h, 'e', 2, () => CORAL);
    rise(s, -64, 0, z, 2, h, 'w', 2, () => CORAL);
  }
  // the photo booth
  s.fill(-52, 0, -54, 1, 3, 5, (i, j) => (j == 1 ? CORAL : PLUM));
  for (const z of [-54, -50]) {
    s.fill(-55, 0, z, 3, 3, 1, (i, j) => (j == 1 ? CORAL : PLUM));
  }
  s.fill(-55, 3, -54, 4, 1, 5, (i, j, k) => ((i + k) % 2 ? CREAM : CORAL));
  // the snack stall of the food court
  s.fill(-53, 0, -90, 6, 1, 1, (i) => (i % 2 ? CORAL : CREAM));
  for (const x of [-54, -47]) {
    s.fill(x, 0, -90, 1, 3, 1, PLUM);
  }
  s.fill(-54, 3, -92, 8, 1, 3, (i) => (i % 2 ? CORAL : CREAM));
  for (const x of [-54, -47]) {
    s.fill(x, 0, -92, 1, 3, 1, PLUM);
  }
  tidy(s);
  return s;
}

// ---------- small things, drawn around their own feet
// a shop window dummy looking along a. up: how its arms are
function dummy(b, x, y, z, a = 0, up = 0, dress = null) {
  const c = Math.cos(a),
    s = Math.sin(a),
    at = (u, h, f = 0) => [x + c * u + s * f, y + h, z - s * u + c * f];
  b.cyl(IRON, 0.34, 0.38, 0.07, x, y + 0.04, z, 0, 8);
  for (const q of [-0.15, 0.15]) {
    b.beam(SKIN, 0.095, at(q, 0.06), at(q * 0.8, 1.05), 0.02, 5);
  }
  if (dress) {
    b.cyl(dress, 0.2, 0.46, 0.85, x, y + 1.2, z, 0.035, 8);
  }
  b.beam(dress || SKIN, 0.22, at(0, 1.05), at(0, 1.8), 0.035, 7);
  b.ball(SKIN, 0.21, ...at(0, 2.2), 0.035, 1.2, 8);
  for (const q of [-1, 1]) {
    const high = up == 2 || (up == 1 && q > 0);
    b.beam(SKIN, 0.065, at(q * 0.24, 1.72), at(q * 0.5, high ? 1.9 : 1.35, 0.05), 0.02, 4);
    b.beam(
      SKIN,
      0.055,
      at(q * 0.5, high ? 1.9 : 1.35, 0.05),
      at(q * 0.42, high ? 2.45 : 0.98, high ? 0.1 : 0.2),
      0.02,
      4,
    );
  }
}
// a wig on a stand
function wig(b, x, y, z, c, tall) {
  b.cyl(CREAM, 0.1, 0.18, 0.3, x, y + 0.15, z, 0, 6);
  b.ball(SKIN, 0.24, x, y + 0.5, z, 0.02, 1.15, 8);
  b.ball(c, 0.3, x, y + 0.68 + tall * 0.2, z - 0.06, 0.03, 0.8 + tall, 8);
  for (const u of [-0.24, 0.24]) {
    b.ball(c, 0.16, x + u, y + 0.46, z - 0.04, 0.02, 1.3, 6);
  }
}
function toygun(b, x, y, z, c, s = 1) {
  b.box(c, 1.1 * s, 0.34 * s, 0.2 * s, x, y, z, 0.035);
  b.box(c, 0.26 * s, 0.5 * s, 0.18 * s, x - 0.3 * s, y - 0.34 * s, z, 0.03, [0, 0, -0.25]);
  b.box('#ff8a2a', 0.2 * s, 0.4 * s, 0.24 * s, x + 0.62 * s, y, z, 0.025);
  b.cyl(SUN, 0.17 * s, 0.17 * s, 0.24 * s, x - 0.05 * s, y + 0.02 * s, z, 0.02, 8, [Math.PI / 2, 0, 0]);
}
// a sneaker as long as a car, toe to +x
function shoe(b) {
  b.box(CREAM, 4.6, 0.45, 1.9, 0, 0.23, 0, 0.08);
  b.cyl(CREAM, 0.95, 0.95, 0.45, 2.3, 0.23, 0, 0.06, 12);
  b.cyl(CREAM, 0.95, 0.95, 0.45, -2.3, 0.23, 0, 0.06, 12);
  b.box(CORAL, 2.4, 1.15, 1.7, -1.2, 1.02, 0, 0.08);
  b.box(CORAL, 2.2, 0.65, 1.65, 1, 0.77, 0, 0.06);
  b.ball(CORAL, 0.9, 2.1, 0.45, 0, 0.06, 0.75, 12);
  b.cyl(PLUM, 0.82, 0.82, 0.4, -1.6, 1.75, 0, 0.05, 12);
  b.cyl(DARK, 0.6, 0.6, 0.05, -1.6, 1.97, 0, 0, 12);
  for (let i = 0; i < 4; i++) {
    b.box(CREAM, 0.16, 0.14, 1.1, -0.5 + i * 0.55, 1.6 - i * 0.14, 0, 0.02, [0, i % 2 ? 0.45 : -0.45, -0.22]);
  }
  for (const v of [-0.88, 0.88]) {
    b.beam(CREAM, 0.1, [-2, 0.8, v], [0.4, 1.35, v], 0.02, 5);
    b.beam(CREAM, 0.1, [0.4, 1.35, v], [1.5, 0.75, v], 0.02, 5);
  }
}

export default {
  at: 'nw',
  name: 'Mall',
  wave: 10,
  sign: HOT,
  skin: ['#f3d6d2', '#e9bfc4'],
  kinds: ['mannequin', 'guard'],
  // the scalloped awnings of the shops that were
  top(b, x, l, n) {
    b.box(PLUM, l, 0.22, 0.94, x, 3.4, 0, 0.03);
    const m = Math.round(l / 0.66),
      w = l / m;
    for (let i = 0; i < m; i++) {
      for (const q of [-1, 1]) {
        const c = (i + n) % 2 ? CREAM : CORAL,
          u = x - l / 2 + w * (i + 0.5);
        b.box(c, w, 0.1, 0.7, u, 3.72, q * 0.28, 0, [q * 0.62, 0, 0]);
        b.cyl(c, w / 2, w / 2, 0.08, u, 3.52, q * 0.57, 0, 7, [Math.PI / 2, 0, 0]);
      }
    }
    b.box(MINT, l, 0.14, 0.2, x, 3.95, 0, 0.03);
  },
  spawns: [
    [-86, -89.5, 'gap'],
    [-65.5, -89.5, 'hole'],
    [-50, -87.5, 'grave'],
    [-89.5, -78, 'gap'],
    [-89, -55.5, 'hole'],
    [-52, -64.5, 'hole'],
    [-70, -47.5, 'grave'],
  ],
  crates: [
    [-78, -89, 5],
    [-90, -55.5, 5],
    [-80, -77],
    [-57, -77],
    [-73, -47.5],
    [-49, -66],
  ],
  power: [
    [-90, -80, 5],
    [-66, -89, 5],
    [-89, -63, 5],
    [FX, FZ - 5.8],
    [-53.5, -52],
    [-66, -78],
    [-49, -74.5],
    [-79, -62],
  ],
  players: [
    [-66, -79],
    [-61, -63],
    [-77, -55],
    [-57, -53],
  ],
  props: [
    { k: 'vend', x: -45.9, z: -89, yaw: -Math.PI / 2 },
    { k: 'vend', x: -45.9, z: -49, yaw: -Math.PI / 2 },
    { k: 'gas', x: -59, z: -75 },
    { k: 'gas', x: -83, z: -75 },
    { k: 'gas', x: -83, z: -48.5 },
    { k: 'trash', x: -63, z: -83 },
    { k: 'trash', x: -48, z: -56 },
    { k: 'barrel', x: -47, z: -84 },
    { k: 'barrel', x: -84, z: -83 },
    { k: 'ball', x: -64, z: -82.5 },
    { k: 'cone', x: -75, z: -63 },
    { k: 'cone', x: -63.5, z: -49 },
  ],
  plans() {
    return [gallery(), court()];
  },
  dress({ a, b, g, lights, glow, root, r, post, hang, group, odd, lamp }) {
    const made = (draw, mat = mats.decor) => {
      const k = new Batch();
      draw(k);
      return k.mesh(mat, mat == mats.decor);
    };
    const on = (hold, draw, mat?) => hang(made(draw, mat), hold);
    // a dark board with words in lights, looking along ry. It goes with the blocks in hold
    const board = (x, y, z, ry, text, u, c, hold?, dud = -1) => {
      const back = new Batch(),
        lit = new Batch(),
        bad = new Batch();
      const w = (u * (text.length * 3 - 1)) / 2 + u * 1.6;
      back.box(DARK, w * 2, u * 6, 0.16, 0, 0, 0, 0.05);
      for (const v of [-1, 1]) {
        back.box(CREAM, w * 2, u * 0.45, 0.2, 0, v * u * 2.8, 0, 0);
      }
      word(lit, bad, text, 0, 0, u, c, dud);
      const parts = [back.mesh(mats.decor), lit.mesh(glow)];
      if (bad.p.length) {
        parts.push(odd(bad.mesh(glow), x * 3 + z));
      }
      const o = group(x, y, z, ...parts);
      o.rotation.y = ry;
      if (hold) {
        hang(o, hold);
      } else {
        root.add(o);
      }
      return o;
    };

    // ---------- floor: pink checks, the round carpet of the court, the way to the photo booth
    tiles(g, a.box, r, '#857090', '#786786');
    disc(g, PLUM, 8.6, FX, FZ, 0.018, 32);
    disc(g, '#c98a9e', 7.6, FX, FZ, 0.023, 32);
    disc(g, PLUM, 5.6, FX, FZ, 0.028, 32);
    disc(g, '#5f8f99', 3.7, FX, FZ, 0.034, 24);
    for (let i = 0; i < 8; i++) {
      const q = (i * Math.PI) / 2,
        x = FX + Math.cos(q) * 2.7,
        z = FZ + Math.sin(q) * 2.7;
      b.cyl(STEEL, 0.09, 0.16, 0.55, x, 0.28, z, 0.03, 6);
      b.beam(STEEL, 0.06, [x, 0.52, z], [x - Math.cos(q) * 0.35, 0.75, z - Math.sin(q) * 0.35], 0.02, 5);
    }
    // cracks and what is left in the basin: coins and one rubber duck
    for (let i = 0; i < 26; i++) {
      const q = r() * 6.28,
        d = 2.2 + r() * 0.8;
      disc(lights, SUN, 0.09, FX + Math.cos(q) * d, FZ + Math.sin(q) * d, 0.05 + (i % 3) * 0.005, 6);
    }
    b.thing('extra_duck', FX - 2.2, 0.03, FZ + 1.7, -Math.PI / 2, 0.9);
    for (const [x, z, w, d, c] of [
      [-84.8, -55.5, 1.4, 18, '#b9708c'],
      [-76, -83.4, 28, 1.4, '#b9708c'],
      [-56.5, -52, 2.6, 3, CORAL],
    ] as [number, number, number, number, string][]) {
      flat(g, c, w, d, x, z, 0.02);
    }
    // floors of the shops
    for (const [x, c] of [
      [-90, '#d99aa8'],
      [-80, '#8fc7b4'],
      [-70, '#e0bd7c'],
    ] as [number, string][]) {
      flat(g, c, 9, 7, x + 4.5, -88.5, 0.022);
    }
    for (const [z, d, c] of [
      [-65, 6, '#8fc7b4'],
      [-58, 6, '#d99aa8'],
      [-51, 5, '#e0bd7c'],
    ] as [number, number, string][]) {
      flat(g, c, 6, d, -89, z + d / 2, 0.022);
    }

    // ---------- the ad column, slowly turning. It is what one sees from all the gates
    b.cyl(PLUM, 2.05, 2.2, 0.6, FX, 0.3, FZ, 0.08, 10);
    b.cyl(CREAM, 1.7, 1.9, 0.9, FX, 1.05, FZ, 0.06, 10);
    b.cyl(IRON, 0.5, 0.5, 10, FX, 5, FZ, 0, 8);
    post(FX, FZ, 2.2, 11);
    const drum = new Batch(),
      face = new Batch();
    drum.cyl(DARK, 1.84, 1.84, 6, 0, 4.7, 0, 0.09, 6);
    for (const y of [1.65, 7.75]) {
      drum.cyl(MINT, 2.15, 2.15, 0.3, 0, y, 0, 0.06, 12);
    }
    for (let i = 0; i < 6; i++) {
      // each face is drawn flat, then turned into its place
      const k = new Batch(),
        ad = i % 3,
        paint = [CORAL, MINT, SUN][ad];
      k.box(paint, 1.65, 5.4, 0.06, 0, 0, 0, 0.03);
      if (!ad) {
        word(k, k, 'SALE', 0, 1.7, 0.14, CREAM);
        word(k, k, '50', 0, 0.2, 0.25, DARK);
        k.ball(CREAM, 0.45, 0, -1.5, 0.05, 0.03, 1, 10);
        k.box(DARK, 0.2, 1.1, 0.06, 0, -1.5, 0.5, 0, [0, 0, 0.7]);
      } else if (ad == 1) {
        for (let j = 0; j < 7; j++) {
          const t = (j / 6) * 2.4 - 1.2;
          k.ball(SUN, 0.34 - Math.abs(t) * 0.12, Math.sin(t) * 0.6, -Math.cos(t) * 1 + 1, 0.06, 0.025, 1, 8);
        }
        word(k, k, 'EAT', 0, -1.3, 0.19, DARK);
      } else {
        k.ball(HOT, 0.55, -0.28, 0.9, 0.03, 0.03, 0.6, 10);
        k.ball(HOT, 0.55, 0.28, 0.9, 0.03, 0.03, 0.6, 10);
        k.box(DARK, 1.2, 0.07, 0.06, 0, 0.9, 0.38, 0);
        word(k, k, 'MODE', 0, -1, 0.14, DARK);
      }
      const q = ((i + 0.5) * Math.PI) / 3,
        s = Math.sin(q),
        c = Math.cos(q),
        base = face.p.length / 3;
      const turn = (P) => {
        for (let v = 0; v < P.length; v += 3) {
          const x = P[v],
            z = P[v + 2] + 1.62;
          P[v] = x * c + z * s;
          P[v + 1] += 4.7;
          P[v + 2] = z * c - x * s;
        }
      };
      turn(k.p);
      for (let v = 0; v < k.n.length; v += 3) {
        const x = k.n[v],
          z = k.n[v + 2];
        k.n[v] = x * c + z * s;
        k.n[v + 2] = z * c - x * s;
      }
      for (const v of k.p) {
        face.p.push(v);
      }
      for (const v of k.n) {
        face.n.push(v);
      }
      for (const v of k.c) {
        face.c.push(v);
      }
      for (const v of k.i) {
        face.i.push(base + v);
      }
    }
    const adverts = group(FX, 0, FZ, drum.mesh(mats.decor, true), face.mesh(glow));
    // the crown turns the other way
    const crown = new Batch(),
      bulbs = [new Batch(), new Batch()],
      front = new Batch();
    crown.cyl(CORAL, 2.15, 1.8, 0.5, 0, 8.4, 0, 0.08, 12);
    crown.cyl(IRON, 0.2, 0.2, 1, 0, 9, 0, 0.03, 6);
    crown.box(DARK, 4.6, 1.7, 0.5, 0, 10.25, 0, 0.08);
    crown.ball(SUN, 0.38, 0, 11.45, 0, 0.05, 1, 10);
    word(front, front, 'MALL', 0, 0, 0.34, HOT);
    const names = [0, Math.PI].map((ry) => {
      const o = front.mesh(glow);
      o.position.set(0, 10.25, ry ? -0.16 : 0.16);
      o.rotation.y = ry;
      return o;
    });
    for (let i = 0; i < 16; i++) {
      const q = (i * Math.PI) / 8;
      bulbs[i % 2].ball(i % 2 ? SUN : CREAM, 0.17, Math.cos(q) * 2.1, 8.4, Math.sin(q) * 2.1, 0, 1, 7);
    }
    const lampsA = bulbs[0].mesh(glow),
      lampsB = bulbs[1].mesh(glow),
      top = group(FX, 0, FZ, crown.mesh(mats.decor, true), ...names, lampsA, lampsB);
    root.add(adverts, top);

    // ---------- rails of the gallery, each goes with its piece of floor
    const rail = (x0, z0, x1, z1) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        n = Math.ceil(l / 5);
      for (let i = 0; i < n; i++) {
        const p = (t) => [x0 + ((x1 - x0) * t) / n, z0 + ((z1 - z0) * t) / n],
          [ax, az] = p(i),
          [cx, cz] = p(i + 1);
        const cell = (t) => {
          const [x, z] = p(t);
          return [Math.floor(x), 4, Math.floor(z)];
        };
        on([cell(i + 0.15), cell(i + 0.85)], (k) => {
          k.beam(PLUM, 0.08, [ax, 6.05, az], [cx, 6.05, cz], 0.025, 5);
          k.beam(MINT, 0.035, [ax, 5.55, az], [cx, 5.55, cz], 0, 4);
          for (let j = 0; j <= 2; j++) {
            const u = ax + ((cx - ax) * j) / 2.15,
              v = az + ((cz - az) * j) / 2.15;
            k.beam(CREAM, 0.045, [u, 5, v], [u, 6, v], 0.015, 4);
          }
        });
      }
    };
    rail(-87.5, -85.1, -72, -85.1);
    rail(-69, -85.1, -60.2, -85.1);
    rail(-87.1, -84.9, -87.1, -66);
    rail(-85.1, -63, -85.1, -45.2);

    // ---------- the signs of the six shops
    board(
      -85.5,
      4.55,
      -84.85,
      0,
      'WIGS',
      0.22,
      HOT,
      [
        [-87, 4, -86],
        [-84, 4, -86],
      ],
      2,
    );
    board(-77, 4.55, -84.85, 0, 'PETS', 0.22, GLOW, [
      [-78, 4, -86],
      [-76, 4, -86],
    ]);
    board(
      -65.5,
      4.55,
      -84.85,
      0,
      'PEW PEW',
      0.16,
      SUN,
      [
        [-67, 4, -86],
        [-64, 4, -86],
      ],
      4,
    );
    board(-84.85, 4.55, -61.5, Math.PI / 2, 'TV', 0.22, GLOW, [
      [-86, 4, -63],
      [-86, 4, -61],
    ]);
    board(
      -84.85,
      4.55,
      -55.5,
      Math.PI / 2,
      'MODE',
      0.22,
      HOT,
      [
        [-86, 4, -57],
        [-86, 4, -54],
      ],
      1,
    );
    board(-84.85, 4.55, -48.5, Math.PI / 2, 'SOLE', 0.22, SUN, [
      [-86, 4, -50],
      [-86, 4, -47],
    ]);
    // strip lights in the shops, some give up
    [-85.5, -75.5, -65.5].forEach((x, i) => {
      const o = made((k) => {
        for (const u of [-2.5, 2.5]) {
          k.box(CREAM, 1.8, 0.08, 0.22, x + u, 3.92, -88.5, 0);
        }
      }, glow);
      hang(i == 1 ? odd(o, 9) : o, [
        [x - 3, 4, -89],
        [x + 2, 4, -89],
      ]);
    });
    [-62, -55, -48.5].forEach((z, i) => {
      const o = made((k) => k.box(CREAM, 0.22, 0.08, 2.6, -89, 3.92, z, 0), glow);
      hang(i == 0 ? odd(o, 4) : o, [
        [-89, 4, Math.floor(z - 1)],
        [-89, 4, Math.floor(z + 1)],
      ]);
    });

    // what is still plugged in: a lit panel at the back of every shop, in front of the posters of the outer wall
    for (const [x, c] of [
      [-85.5, '#c45c86'],
      [-75.5, '#4f9f8c'],
      [-65.5, '#b98a3e'],
    ] as [number, string][]) {
      lights.box(c, 9, 2.9, 0.04, x, 1.75, -91.83, 0);
    }
    for (const [z, d, c] of [
      [-62, 6, '#4f9f8c'],
      [-55, 6, '#c45c86'],
      [-48.5, 5, '#b98a3e'],
    ] as [number, number, string][]) {
      lights.box(c, 0.04, 2.9, d, -91.83, 1.75, z, 0);
    }

    // ---------- handrails of the escalators
    const hand = (x, y, z, dx, dz, wide) =>
      on([[x + dx * 2, 0, z + dz * 2]], (k) => {
        // x, z: the low end, (dx, dz): the way up, wide: across
        for (const q of [0.12, wide - 0.12]) {
          const p = (t, h) => [x + dx * t + Math.abs(dz) * q, h, z + dz * t + Math.abs(dx) * q];
          k.beam(INK, 0.11, p(0, 1), p(5, 6), 0.02, 6);
          k.beam(INK, 0.11, p(-0.6, 1), p(0, 1), 0.02, 6);
          for (let t = 0; t < 5; t += 1.6) {
            k.beam(STEEL, 0.05, p(t + 0.3, t + 0.3), p(t + 0.3, t + 1.3), 0, 4);
          }
        }
      });
    hand(-55, 0, -91, -1, 0, 3);
    hand(-72, 0, -80, 0, -1, 3);
    hand(-80, 0, -66, -1, 0, 3);

    // ---------- upstairs: benches, dead palms and the roof lights of the shops
    const up = (x, z, draw) => on([[Math.floor(x), 4, Math.floor(z)]], draw);
    for (const [x, z, q] of [
      [-81, -90.8, 0],
      [-91.2, -71, 1.57],
      [-91.2, -58, 1.57],
    ]) {
      up(x, z, (k) => k.thing('shared_bench', x, 5, z, q ? Math.PI / 2 : 0));
      post(x, z, 0.8, 1, 5);
    }
    for (const [x, z] of [
      [-90.8, -90.8],
      [-63, -90.8],
      [-90.8, -65],
      [-90.8, -79],
    ]) {
      up(x, z, (k) => {
        k.cyl(CORAL, 0.6, 0.42, 0.8, x, 5.4, z, 0.05, 8);
        k.beam('#8a6a4a', 0.1, [x, 5.7, z], [x + 0.15, 7.2, z], 0.03, 6);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + x,
            u = Math.cos(a),
            v = Math.sin(a);
          k.beam('#a89a58', 0.07, [x + 0.15, 7.2, z], [x + 0.15 + u * 0.7, 7.35, z + v * 0.7], 0.02, 4);
          k.beam(
            '#a89a58',
            0.05,
            [x + 0.15 + u * 0.7, 7.35, z + v * 0.7],
            [x + 0.15 + u * 1.1, 6.6, z + v * 1.1],
            0,
            4,
          );
        }
      });
      post(x, z, 0.55, 1.6, 5);
    }
    for (const [x, z] of [
      [-86, -89],
      [-66, -89],
      [-89.5, -53],
    ]) {
      up(x, z, (k) => {
        k.box(PLUM, 2.4, 0.14, 2.4, x, 5.07, z, 0.03);
        k.box('#7fa8c8', 1.9, 0.1, 1.9, x, 5.17, z, 0.02);
        k.box(CREAM, 0.12, 0.12, 2, x, 5.2, z, 0);
        k.box(CREAM, 2, 0.12, 0.12, x, 5.21, z, 0);
      });
    }

    // ---------- wigs: two shelves of hair, one bald head that got none
    for (const y of [1, 2.3]) {
      b.box(PLUM, 7.6, 0.12, 0.8, -85.5, y, -91.6, 0.03);
      for (let i = 0; i < 6; i++) {
        if (y < 2 || i != 3) {
          wig(
            b,
            -88.5 + i * 1.2,
            y,
            -91.6,
            [HOT, MINT, SUN, '#b96bff', '#ff8a3c', '#5b3b2e'][(i + (y > 2 ? 2 : 0)) % 6],
            ((i * 7 + (y > 2 ? 3 : 0)) % 4) * 0.18,
          );
        } else {
          b.cyl(CREAM, 0.1, 0.18, 0.3, -84.9, y + 0.15, -91.6, 0, 6);
          b.ball(SKIN, 0.24, -84.9, y + 0.5, -91.6, 0.02, 1.15, 8);
        }
      }
    }
    b.box(CORAL, 2, 1, 0.9, -83.5, 0.5, -88.5, 0.05);
    wig(b, -83.9, 1, -88.5, '#ff5f6d', 0.8);
    post(-83.5, -88.5, 0.8, 1.2);
    dummy(b, -88.3, 0, -87.2, 0.5, 1, HOT);

    // ---------- pets: the big cage, bent open from inside, and what walked out
    const cx = -76,
      cz = -90;
    b.box(IRON, 3.6, 0.2, 2.6, cx, 0.1, cz, 0.04);
    b.box(IRON, 3.6, 0.14, 2.6, cx, 2.7, cz, 0.04);
    for (let i = 0; i <= 8; i++) {
      const x = cx - 1.7 + i * 0.425;
      let out;
      if (i > 2 && i < 6) {
        if (i == 4) {
          out = 1;
        } else {
          out = 0.65;
        }
      } else {
        out = 0;
      }

      if (out) {
        b.beam(STEEL, 0.05, [x, 0.2, cz + 1.2], [x + (i - 4) * 0.5, 1.3, cz + 1.2 + out * 1.3], 0.02, 5);
        b.beam(
          STEEL,
          0.05,
          [x + (i - 4) * 0.5, 1.3, cz + 1.2 + out * 1.3],
          [x + (i - 4) * 0.9, 1.5, cz + 1.3 + out * 1.5],
          0.02,
          5,
        );
        b.beam(STEEL, 0.05, [x, 2.7, cz + 1.2], [x + (i - 4) * 0.35, 2, cz + 1.2 + out * 0.7], 0.02, 5);
      } else {
        b.beam(STEEL, 0.05, [x, 0.2, cz + 1.2], [x, 2.7, cz + 1.2], 0.02, 5);
      }
      b.beam(STEEL, 0.05, [x, 0.2, cz - 1.2], [x, 2.7, cz - 1.2], 0.02, 5);
    }
    for (const x of [-1.7, 1.7]) {
      for (let i = 1; i < 5; i++) {
        b.beam(STEEL, 0.05, [cx + x, 0.2, cz - 1.2 + i * 0.48], [cx + x, 2.7, cz - 1.2 + i * 0.48], 0.02, 5);
      }
    }
    post(cx - 1, cz, 1, 2.8);
    post(cx + 1, cz, 1, 2.8);
    board(cx, 2.4, cz + 1.4, 0, 'TINA', 0.11, CREAM);
    // a bone as big as an arm and its bowl
    b.cyl(CORAL, 0.6, 0.45, 0.3, -73.4, 0.15, -88, 0.04, 10);
    b.beam(CREAM, 0.11, [-74, 0.45, -88.2], [-72.8, 0.6, -87.8], 0.03, 6);
    for (const [x, y, z] of [
      [-74, 0.45, -88.2],
      [-72.8, 0.6, -87.8],
    ]) {
      for (const v of [-0.14, 0.14]) {
        b.ball(CREAM, 0.16, x, y, z + v, 0.025, 1, 7);
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = -76 + (i % 2 ? 0.45 : -0.45) + i * 0.12,
        z = -87.4 + i * 1.05;
      disc(g, '#4a2f55', 0.24, x, z, 0.045, 7);
      for (const u of [-0.25, 0, 0.25]) {
        disc(g, '#4a2f55', 0.09, x + u, z + 0.33 - Math.abs(u) * 0.3, 0.05, 6);
      }
    }

    // ---------- toy guns: a wall of them, and a very large one
    b.box(PLUM, 8, 2.6, 0.12, -65.5, 1.6, -91.74, 0.03);
    for (let i = 0; i < 9; i++) {
      toygun(
        b,
        -68 + (i % 3) * 2.5,
        2.5 - ((i / 3) | 0) * 0.8,
        -91.56,
        [MINT, CORAL, SUN][(i + ((i / 3) | 0)) % 3],
        0.9,
      );
    }
    b.box(CREAM, 2.6, 0.8, 1.1, -67.3, 0.4, -88.2, 0.05);
    toygun(b, -67.3, 1.65, -88.2, MINT, 1.6);
    post(-68, -88.2, 0.6, 1.2);
    post(-66.6, -88.2, 0.6, 1.2);

    // ---------- televisions that only get snow, and one still on
    const snow = [new Batch(), new Batch()];
    for (const y of [1.26, 2.56]) {
      b.box(DARK, 0.6, 0.08, 4.6, -91.55, y, -62.5, 0.03);
    }
    for (const z of [-64.8, -60.2]) {
      b.box(DARK, 0.5, 2.6, 0.1, -91.55, 1.3, z, 0.03);
    }
    for (const [z, row] of [
      [-64, 0],
      [-62.5, 0],
      [-61, 0],
      [-63.3, 1],
      [-61.7, 1],
      [-62.5, 2],
    ]) {
      const y = row * 1.3,
        s = snow[((z * 2) | 0) & 1];
      b.thing('extra_tv', -91.4, y, z, Math.PI / 2, 0.55);
      s.box('#bfe9ff', 0.04, 0.5, 0.9, -91.31, y + 0.43, z, 0);
      for (let i = 0; i < 5; i++) {
        s.box('#6c7fa8', 0.05, 0.045, 0.8 * (0.3 + r() * 0.7), -91.29, y + 0.23 + i * 0.1, z, 0);
      }
    }
    const tvs = snow.map((s) => s.mesh(glow));
    root.add(...tvs);
    post(-91.4, -63.6, 0.6, 3.2);
    post(-91.4, -62.3, 0.6, 3.2);
    post(-91.4, -61.1, 0.6, 3.2);
    b.box(CORAL, 1.2, 0.5, 2.4, -88.2, 0.25, -62.5, 0.05);
    b.box(CORAL, 0.4, 1.2, 2.4, -87.6, 0.6, -62.5, 0.05);
    post(-88, -62.5, 0.9, 1.2);

    // ---------- fashion: the dummies of the window, and the sale they started
    for (const [x, z, q, up, c] of [
      [-90.4, -57.2, 1.57, 1, MINT],
      [-90.4, -53.8, 1.9, 0, SUN],
      [-89, -57.4, 1.2, 2, HOT],
    ] as [number, number, number, number, string][]) {
      dummy(b, x, 0, z, q, up, c);
      post(x, z, 0.35, 2.4);
    }
    for (let i = 0; i < 6; i++) {
      b.box([HOT, MINT, SUN, CREAM][i % 4], 0.5, 1.1, 0.12, -91.4, 1.75, -57.4 + i * 0.42, 0.025);
    }
    b.beam(STEEL, 0.05, [-91.4, 2.4, -57.7], [-91.4, 2.4, -55], 0.02, 5);

    // ---------- shoes: boxes, single shoes, and the giant one on the roof
    for (let i = 0; i < 14; i++) {
      b.box(
        [CORAL, MINT, SUN, CREAM][i % 4],
        0.6,
        0.38,
        1,
        -91.4,
        0.2 + (i % 4) * 0.4,
        -50.5 + ((i / 4) | 0) * 1.05,
        0.03,
        r() * 0.2 - 0.1,
      );
    }
    for (let i = 0; i < 7; i++) {
      const x = -87.8 + r() * 1.4,
        z = -50.5 + r() * 3,
        q = r() * 6;
      b.box(i % 2 ? CORAL : MINT, 0.55, 0.24, 0.24, x, 0.14, z, 0.025, q);
      b.box(CREAM, 0.6, 0.08, 0.28, x, 0.04, z, 0, q);
    }
    // up on a stand, so that it shows over the rail from the whole court
    const big = group(-87.6, 6.35, -49.6, made(shoe));
    big.rotation.set(0, Math.PI / 2 - 0.25, 0.12);
    big.scale.setScalar(1.2);
    hang(big, [
      [-88, 4, -51],
      [-88, 4, -49],
    ]);
    on(
      [
        [-88, 4, -51],
        [-88, 4, -49],
      ],
      (k) => {
        for (const z of [-50.7, -48.6]) {
          k.cyl(PLUM, 0.22, 0.38, 1.4, -87.6, 5.7, z, 0.04, 8);
        }
      },
    );
    post(-87.6, -49.6, 1.4, 3.5, 5);

    // ---------- food court: tables, one chair pushed over, and a cup as big as a man on the stall
    for (const [x, z] of [
      [-57, -84],
      [-52, -83],
      [-55.5, -78],
    ]) {
      b.thing('shared_table', x, 0, z);
      for (let i = 0; i < 3; i++) {
        // one stands closer, clear of the dummy, and one was pushed over
        const q = i * 2.1 + x,
          d = x == -52 && !i ? 1.25 : 1.55,
          u = x + Math.cos(q) * d,
          v = z + Math.sin(q) * d;
        if (x == -55.5 && !i) {
          b.thing('shared_chair', u, 0.4, v, [0, Math.PI - q, Math.PI / 2], 0.85);
        } else {
          b.thing('shared_chair', u, 0, v, Math.atan2(x - u, z - v), 0.85);
        }
      }
      post(x, z, 1.05, 1.2);
    }
    dummy(b, -52.2, 0, -85, -0.1, 1);
    post(-52.2, -85, 0.35, 2.4);
    on(
      [
        [-53, 3, -91],
        [-49, 3, -91],
      ],
      (k) => {
        k.cyl(CREAM, 0.95, 0.7, 2.2, -50.5, 5.1, -91, 0.07, 12);
        k.cyl(CORAL, 0.9, 0.82, 0.7, -50.5, 5.1, -91, 0, 12);
        k.cyl(PLUM, 1.02, 1.02, 0.18, -50.5, 6.25, -91, 0.05, 12);
        k.beam(MINT, 0.11, [-50.3, 6.2, -91], [-49.6, 7.7, -90.7], 0.03, 7);
      },
    );
    board(-50.5, 3.6, -89, 0, 'EATS', 0.2, SUN, [
      [-52, 3, -90],
      [-49, 3, -90],
    ]);

    // ---------- the photo booth and the queue that never got in
    board(-55.15, 4.7, -51.5, -Math.PI / 2, 'SMILE', 0.2, GLOW, [
      [-55, 3, -52],
      [-55, 3, -51],
    ]);
    on(
      [
        [-55, 3, -54],
        [-55, 3, -50],
      ],
      (k) => {
        for (let i = 0; i < 7; i++) {
          k.box(
            i % 2 ? HOT : '#d63f7f',
            0.1,
            2.1 - (i % 3) * 0.12,
            0.24,
            -54.9,
            1.95 + (i % 3) * 0.06,
            -52.9 + i * 0.22,
            0,
          );
        }
      },
    );
    b.box(DARK, 0.14, 1.4, 1.2, -52.1, 1.7, -51.5, 0.04);
    lights.box(CREAM, 0.04, 0.5, 0.5, -52.2, 2, -51.5, 0);
    b.thing('shared_stool', -52.9, 0, -51.5, 0, 0.68);
    const flash = made((k) => {
      k.box('#ffffff', 0.05, 2.7, 2.9, -52.25, 1.6, -51.5, 0);
      for (const z of [-53.5, -49.5]) {
        k.ball('#ffffff', 0.35, -55.2, 3.5, z, 0, 1, 8);
      }
    }, glow);
    root.add(flash);
    for (const [x, z, up] of [
      [-56.3, -48.2, 0],
      [-55, -48, 2],
    ]) {
      dummy(b, x, 0, z, up ? -0.4 : 1, up, up ? SUN : MINT);
      post(x, z, 0.35, 2.4);
    }

    // ---------- the shoppers that are left round the fountain
    for (const [x, z, q, up, c] of [
      [FX + 3.6, FZ + 3.5, 0.8, 2, CORAL],
      [FX - 6.8, FZ + 6.5, 2.4, 1, null],
    ] as [number, number, number, number, string | null][]) {
      dummy(b, x, 0, z, q, up, c);
      post(x, z, 0.35, 2.4);
    }
    // a trolley with somebody's legs in it
    const tx = -64.5,
      tz = -47;
    b.box(STEEL, 1.5, 0.08, 0.9, tx, 0.55, tz, 0.025);
    for (const v of [-0.45, 0.45]) {
      for (const y of [0.85, 1.15]) {
        b.beam(STEEL, 0.035, [tx - 0.75, y, tz + v], [tx + 0.75, y, tz + v], 0, 4);
      }
    }
    for (const u of [-0.75, 0.75]) {
      for (const v of [-0.45, 0.45]) {
        b.beam(STEEL, 0.035, [tx + u, 0.15, tz + v], [tx + u, 1.15, tz + v], 0.015, 4);
        b.ball(INK, 0.13, tx + u, 0.13, tz + v, 0, 1, 7);
      }
    }
    for (const v of [-0.18, 0.2]) {
      b.beam(SKIN, 0.09, [tx - 0.2, 0.6, tz + v], [tx + v, 1.9, tz + v * 2.4], 0.025, 5);
    }
    post(tx, tz, 0.7, 1.2);

    // ---------- the mall stop
    for (const u of [-2.3, 2.3]) {
      b.beam(PLUM, 0.1, [-70 + u, 1, -74.7], [-70 + u, 3.9, -74.7], 0.03, 6);
    }
    for (const u of [-2.3, 2.3]) {
      post(-70 + u, -74.7, 0.15, 2.9, 1);
    }
    board(-70, 4.2, -74.7, 0, 'MALL', 0.25, GLOW, null);
    board(-70, 4.2, -74.9, Math.PI, 'MALL', 0.25, GLOW, null);
    for (const x of [-74, -66]) {
      b.thing('shared_bench', x, 1, -74.5);
      post(x, -74.5, 0.5, 0.7, 1);
    }

    // ---------- sale banners under the way over the line, and stands that shout
    for (const [z, c, t] of [
      [-77, CORAL, '50'],
      [-70.5, SUN, 'SALE'],
      [-82.5, MINT, '70'],
    ] as [number, string, string][]) {
      const k = new Batch(),
        u = t.length > 2 ? 0.14 : 0.24;
      k.box(c, t.length * 0.5 + 0.9, 1.3, 0.08, 0, 0, 0, 0.04);
      word(k, k, t, 0, 0, u, DARK);
      for (const v of [-0.6, 0.6]) {
        k.beam(IRON, 0.025, [v, 0.6, 0], [v, 1.05, 0], 0, 4);
      }
      const o = group(-87.2, t == 'SALE' ? 3.45 : 2.95, z, k.mesh(mats.decor));
      o.rotation.y = Math.PI / 2;
      hang(o, [[-88, 4, Math.floor(z)]]);
    }
    for (const [x, z, q] of [
      [-75.5, -60, 0.3],
      [-61.5, -82, -0.4],
      [-54, -46.5, 0.15],
    ]) {
      const k = new Batch(),
        front = new Batch();
      for (const s of [-1, 1]) {
        k.box(CREAM, 1.3, 1.7, 0.08, 0, 0.8, s * 0.28, 0.04, [s * -0.3, 0, 0]);
      }
      word(front, front, 'SALE', 0, 0, 0.1, HOT);
      const t = front.mesh(mats.decor);
      t.position.set(0, 0.9, 0.22);
      t.rotation.x = -0.3;
      const o = group(x, 0, z, k.mesh(mats.decor, true), t);
      o.rotation.y = q;
      root.add(o);
      post(x, z, 0.45, 1.6);
    }
    // bunting from the column to the corners of the court
    for (const [x, y, z] of [
      [-85, 6.1, -46],
      [-85, 6.1, -63],
      [-86, 6.1, -84],
    ]) {
      for (let i = 1; i < 16; i++) {
        const t = i / 16,
          px = FX + (x - FX) * t,
          pz = FZ + (z - FZ) * t,
          py = 8 + (y - 8) * t - Math.sin(t * Math.PI) * 0.9;
        b.cyl([HOT, MINT, SUN][i % 3], 0.26, 0, 0.5, px, py - 0.25, pz, 0, 3);
      }
      let last = [FX, 8, FZ];
      for (let i = 1; i <= 6; i++) {
        const t = i / 6,
          p = [FX + (x - FX) * t, 8 + (y - 8) * t - Math.sin(t * Math.PI) * 0.9, FZ + (z - FZ) * t];
        b.beam(IRON, 0.025, last, p, 0, 3);
        last = p;
      }
    }

    for (const [x, z, q, bad] of [
      [-75.5, -63.5, 0.3, 0],
      [-55.5, -65.8, 0, 1],
      [-47.5, -66.5, 1.2, 0],
      [-63.5, -83, 1.2, 0],
      [-47.5, -46.5, 0, 0],
    ]) {
      lamp(x, z, q, bad, b);
    }

    return (t) => {
      adverts.rotation.y = t * 0.22;
      top.rotation.y = -t * 0.35;
      const odds = ((t * 2.5) | 0) % 2 == 0;
      lampsA.visible = odds;
      lampsB.visible = !odds;
      tvs[0].visible = ((t * 9) | 0) % 7 != 0;
      tvs[1].visible = ((t * 7) | 0) % 5 != 0;
      const f = t % 4.2;
      flash.visible = f < 0.09 || (f > 0.22 && f < 0.3);
    };
  },
};
