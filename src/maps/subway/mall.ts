// Mall: a dead underground mall with its own stop. Six shops under a gallery round a dry fountain, stopped escalators
// up to it, a bridge over the line, a food court and a photo booth. Coral, cream, plum and mint
import { Plan, Batch, rise, tidy, thing, crowd, mats, INK, CREAM } from '../../world/build.ts';
import { flat, disc, word, tiles, STEEL, IRON } from './kit.ts';

const CORAL = '#f0798c',
  PLUM = '#6d3f73',
  MINT = '#7fdcc4',
  SHELL = '#f7e6da',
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

// ---------- small things (tools/things/zmall.js), each placed by its own feet
// a shop window dummy looking along a. up: how its arms are. One that got no dress has its head on backwards
const dummy = (b, x, y, z, a = 0, up = 0, dress = null) =>
  b.thing(dress ? 'zmall_dummy' + up : 'zmall_dummy_bare', x, y, z, a, 1, dress || '');
// a wig on a stand: tall says which hairdo
const wig = (b, x, y, z, c, tall) =>
  b.thing('zmall_wig_' + ['mullet', 'mohawk', 'afro', 'hive'][Math.min(3, Math.round(tall / 0.18))], x, y, z, 0, 1, c);
const toygun = (b, x, y, z, c, s = 1) => b.thing('zmall_blaster', x, y, z, 0, s, c);

export default {
  at: 'nw',
  name: 'Mall',
  wave: 10,
  sign: HOT,
  skin: ['#f3d6d2', '#e9bfc4'],
  kinds: ['mannequin', 'guard'],
  // the scalloped awnings of the shops that were
  top(b, x, l, n) {
    const m = Math.max(1, Math.round(l)),
      w = l / m;
    for (let i = 0; i < m; i++) {
      b.thing('zmall_awning', x - l / 2 + w * (i + 0.5), 3.4, 0, 0, w, (i + n) % 2 ? CREAM : CORAL);
    }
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
      const lit = new Batch(),
        bad = new Batch();
      const w = (u * (text.length * 3 - 1)) / 2 + u * 1.6;
      const back = thing('common_sign_tin');
      back.scale.set(w / 4.34, u * 2.25, 0.5);
      word(lit, bad, text, 0, 0, u, c, dud);
      const parts = [back, lit.mesh(glow)];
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
      const q = (i * Math.PI) / 2;
      b.thing('zmall_spout', FX + Math.cos(q) * 2.7, 0, FZ + Math.sin(q) * 2.7, -Math.PI / 2 - q);
    }
    // what is left in the basin: coins and one rubber duck
    for (let i = 0; i < 5; i++) {
      const q = i * 1.3 + r() * 0.5;
      b.thing('zmall_coins', FX + Math.cos(q) * 2, 0.03, FZ + Math.sin(q) * 2, r() * 6);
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
    b.thing('zmall_column_base', FX, 0, FZ);
    post(FX, FZ, 2.2, 11);
    const drum = new Batch(),
      face = new Batch();
    drum.thing('zmall_column_drum', 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      // each face is drawn flat, then turned into its place
      const k = new Batch(),
        ad = i % 3;
      if (!ad) {
        word(k, k, 'SALE', 0, 1.7, 0.14, CREAM);
        word(k, k, '50', 0, 0.2, 0.25, DARK);
      } else if (ad == 1) {
        word(k, k, 'EAT', 0, -1.3, 0.19, DARK);
      } else {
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
    crown.thing('zmall_column_crown', 0, 0, 0);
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
        k.thing('zmall_deadpalm', x, 5, z, x);
      });
      post(x, z, 0.55, 1.6, 5);
    }
    for (const [x, z] of [
      [-86, -89],
      [-66, -89],
      [-89.5, -53],
    ]) {
      up(x, z, (k) => k.thing('zmall_skylight', x, 5, z));
    }

    // ---------- wigs: two shelves of hair, one bald head that got none
    for (const y of [1, 2.3]) {
      b.thing('zmall_shelf', -85.5, y, -91.6);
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
          b.thing('zmall_wig_bald', -84.9, y, -91.6);
        }
      }
    }
    b.thing('zmall_counter', -83.5, 0, -88.5);
    wig(b, -83.9, 1, -88.5, '#ff5f6d', 0.8);
    post(-83.5, -88.5, 0.8, 1.2);
    dummy(b, -88.3, 0, -87.2, 0.5, 1, HOT);

    // ---------- pets: the big cage, bent open from inside, and what walked out
    const cx = -76,
      cz = -90;
    b.thing('zmall_cage', cx, 0, cz);
    post(cx - 1, cz, 1, 2.8);
    post(cx + 1, cz, 1, 2.8);
    board(cx, 2.4, cz + 1.4, 0, 'TINA', 0.11, CREAM);
    // a bone as big as an arm and its bowl
    b.thing('zmall_bone', -73.4, 0, -88);
    for (let i = 0; i < 7; i++) {
      const x = -76 + (i % 2 ? 0.45 : -0.45) + i * 0.12,
        z = -87.4 + i * 1.05;
      disc(g, '#4a2f55', 0.24, x, z, 0.045, 7);
      for (const u of [-0.25, 0, 0.25]) {
        disc(g, '#4a2f55', 0.09, x + u, z + 0.33 - Math.abs(u) * 0.3, 0.05, 6);
      }
    }

    // ---------- toy guns: a wall of them, and a very large one
    b.thing('zmall_toywall', -65.5, 1.6, -91.74);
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
    b.thing('zmall_plinth', -67.3, 0, -88.2);
    toygun(b, -67.3, 1.45, -88.2, MINT, 1.6);
    post(-68, -88.2, 0.6, 1.2);
    post(-66.6, -88.2, 0.6, 1.2);

    // ---------- televisions that only get snow, and one still on
    const snow = [new Batch(), new Batch()];
    b.thing('zmall_tvrack', -91.55, 0, -62.5);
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
    b.thing('zmall_sofa', -88.2, 0, -62.5);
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
    b.thing('zmall_clothes', -91.4, 0, -56.35);

    // ---------- shoes: boxes, single shoes, and the giant one on the roof
    for (let i = 0; i < 14; i++) {
      b.thing(
        'zmall_shoebox',
        -91.4,
        (i % 4) * 0.4,
        -50.5 + ((i / 4) | 0) * 1.05,
        r() * 0.2 - 0.1,
        0.9,
        [CORAL, MINT, SUN, CREAM][i % 4],
      );
    }
    for (let i = 0; i < 7; i++) {
      b.thing('zmall_shoe', -87.8 + r() * 1.4, 0, -50.5 + r() * 3, r() * 6, 1, i % 2 ? CORAL : MINT);
    }
    // up on a stand, so that it shows over the rail from the whole court
    const big = group(-87.6, 6.35, -49.6, thing('zmall_bigshoe'));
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
      (k) => k.thing('zmall_pedestal', -87.6, 5, -49.65),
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
        k.thing('zmall_cup', -50.5, 4, -91);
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
      (k) => k.thing('zmall_curtain_photo', -54.9, 3.1, -52.24, -Math.PI / 2, 0.9),
    );
    b.thing('zmall_photos', -52.1, 1.7, -51.5, -Math.PI / 2);
    lights.box(CREAM, 0.02, 0.5, 0.5, -52.168, 2, -51.6, 0);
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
    b.thing('zmall_trolley', tx, 0, tz);
    post(tx, tz, 0.7, 1.2);

    // ---------- the mall stop
    for (const u of [-2.3, 2.3]) {
      b.thing('zmall_signpost', -70 + u, 1, -74.7, 0, 0.95);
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
      word(k, k, t, 0, 0, u, DARK);
      const cloth = thing('zmall_banner', c);
      cloth.scale.x = (t.length * 0.5 + 0.9) / 1.96;
      const o = group(-87.2, t == 'SALE' ? 3.45 : 2.95, z, cloth, k.mesh(mats.decor));
      o.rotation.y = Math.PI / 2;
      hang(o, [[-88, 4, Math.floor(z)]]);
    }
    for (const [x, z, q] of [
      [-75.5, -60, 0.3],
      [-61.5, -82, -0.4],
      [-54, -46.5, 0.15],
    ]) {
      const front = new Batch();
      word(front, front, 'SALE', 0, 0, 0.1, HOT);
      const t = front.mesh(mats.decor);
      t.position.set(0, 0.9, 0.14);
      t.rotation.x = -0.3;
      const o = group(x, 0, z, thing('zmall_aboard'), t);
      o.rotation.y = q;
      root.add(o);
      post(x, z, 0.45, 1.6);
    }
    // bunting from the column to the corners of the court
    const flags = [[], [], []];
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
        flags[i % 3].push([px, py, pz, Math.atan2(FZ - z, x - FX), 0.5]);
      }
      let last = [FX, 8, FZ];
      for (let i = 1; i <= 6; i++) {
        const t = i / 6,
          p = [FX + (x - FX) * t, 8 + (y - 8) * t - Math.sin(t * Math.PI) * 0.9, FZ + (z - FZ) * t];
        b.beam(IRON, 0.025, last, p, 0, 3);
        last = p;
      }
    }

    [HOT, MINT, SUN].forEach((c, i) => root.add(crowd('common_pennant', flags[i], c)));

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
