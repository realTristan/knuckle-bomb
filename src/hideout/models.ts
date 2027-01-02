// The looks of the pieces: a few bevelled and turned shapes merged into one mesh with an ink outline, parts that move
// on their own. Every kind is built once, the room gets clones that share the shapes.
// Origin: on the floor in the middle (wall things: the middle of their back, hanging things: where they hang from). Front is +z.
//
// make() and free() are called by room.ts for every piece, and by the decorator for its ghost and card pictures.
// One long file on purpose: it is sculpting data, one function per piece in MAKE (built once, cloned) or SHOW (shows something
// of the player's own, built each time). A new piece: a row at the end of ITEMS (items.ts) and a function here.
// Careful: shared shapes must survive free(); only what belongs to one room may be disposed.
import * as THREE from 'three';
import { G, GUNS, WEAPONS, SKINS, FITS, CHARS, clamp } from '../core.ts';
import { Batch, mats, thing, INK, YEL, CREAM, PINK, CYAN } from '../world/build.ts';
import { pic, showGun, showMonke } from '../locker.ts';
import { badge } from '../career.ts';
import { badge as medal } from '../mastery.ts';
import { RANKS } from '../ranks.ts';
import { ITEMS } from './items.ts';
import { need } from '../things.ts';
import { rounded } from '../maps/den.ts';

const WOOD = '#b0703c',
  DARK = '#6b3f24',
  LIGHT = '#e0a463',
  PURPLE = '#7c3df0',
  BLUE = '#2f6df6',
  GREEN = '#35c46a',
  ORANGE = '#ff8a1e',
  GREY = '#aab4cc',
  NAVY = '#3a2a66',
  RED = '#e3264a',
  GOLD = '#ffc01f';
const PI = Math.PI,
  TAU = PI * 2;
need('shared', 'extra');

// a box with soft edges
const soft = (b, c, w, h, d, x, y, z, r = 0.12, turn?, ink = 0.045) =>
  b.add(rounded(w, h, d, r), c, b.at(x, y, z, ...(turn || [0, 0, 0])), ink);
// turned on a lathe: [radius, height] from the bottom up
const turned = (b, c, l, x = 0, y = 0, z = 0, ink = 0.045, seg = 16) =>
  b.add(
    new THREE.LatheGeometry(
      l.map((p) => new THREE.Vector2(p[0], p[1])),
      seg,
    ),
    c,
    b.at(x, y, z),
    ink,
  );
const ring = (b, c, r, t, x, y, z, rx = 0, ink = 0.03, arc = TAU) =>
  b.add(new THREE.TorusGeometry(r, t, 8, 20, arc), c, b.at(x, y, z, rx, 0, 0), ink);
// a part of its own, turning about x, y, z
function part(g, name, x, y, z, make) {
  const b = new Batch();
  make(b);
  const o = b.mesh(mats.decor);
  o.name = name;
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
// what shines by itself
const lit: Record<string, any> = {};
const light = (c, o?) =>
  (lit[c + (o || '')] ||= new THREE.MeshBasicMaterial({
    color: c,
    ...(o && { transparent: true, opacity: o, depthWrite: false }),
  }));
function glow(g, name, geo, c, x, y, z, o?) {
  const q = new THREE.Mesh(geo, light(c, o));
  q.name = name;
  q.position.set(x, y, z);
  g.add(q);
  return q;
}
// one smooth volume along a path: half width w and half thickness t at every point. up: the width lies square to it,
// fold lets the edges hang, rib cuts grooves along it
function swept(pts, w, t = w, { up = [0, 1, 0], fold = 0, rib = 0, n = 8 } = {}) {
  const pos = [],
    ix = [],
    T = new THREE.Vector3(),
    S = new THREE.Vector3(),
    N = new THREE.Vector3(),
    U = new THREE.Vector3(...up),
    last = pts.length - 1;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      e = pts[Math.min(last, i + 1)];
    T.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]).normalize();
    S.crossVectors(T, U).normalize();
    N.crossVectors(S, T);
    for (let k = 0; k < n; k++) {
      const q = (k / n) * TAU,
        g = rib && k % 2 ? 1 - rib : 1,
        u = Math.cos(q) * w[i] * g,
        v = (Math.sin(q) * t[i] - fold * Math.abs(Math.cos(q)) * w[i]) * g;
      pos.push(p[0] + S.x * u + N.x * v, p[1] + S.y * u + N.y * v, p[2] + S.z * u + N.z * v);
      if (i < last) {
        const A = i * n + k,
          C = i * n + ((k + 1) % n);
        ix.push(A, A + n, C, A + n, C + n, C);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
// shading without a crease where the skin of a ball meets itself
function smooth(g) {
  g.computeVertexNormals();
  const P = g.attributes.position,
    N = g.attributes.normal,
    sum = new Map(),
    at = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(3)).join();
  for (let i = 0; i < P.count; i++) {
    const k = at(i),
      v = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k);
    v.x += N.getX(i);
    v.y += N.getY(i);
    v.z += N.getZ(i);
  }
  for (let i = 0; i < P.count; i++) {
    const v = sum.get(at(i));
    const l = v.length() || 1;
    N.setXYZ(i, v.x / l, v.y / l, v.z / l);
  }
  return g;
}
// a ball pushed about: f moves each point of a ball of one metre
function lump(f: (x: number, y: number, z: number) => [number, number, number], n = 14) {
  const g = new THREE.SphereGeometry(1, n, Math.ceil(n * 0.65)),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    P.setXYZ(i, ...f(P.getX(i), P.getY(i), P.getZ(i)));
  }
  return smooth(g);
}
const cloud = (rx, ry, rz, bumps = 0.09) =>
  lump((x, y, z) => {
    const k = 1 + bumps * Math.sin(x * 3.4 + 1) * Math.sin(y * 3.4 + 2) * Math.sin(z * 3.4 + 3) * 2;
    return [x * rx * k, (y < 0 ? y * 0.6 : y) * ry * k, z * rz * k];
  }, 24);
// a flat outline with bevelled edges, its back at z
function slab(b, c, shape, z, depth, bevel, ink = 0.04, y = 0) {
  b.add(
    new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 7,
    }),
    c,
    b.at(0, y, z + bevel),
    ink,
  );
}
// the sculpted banana (or the golden one), shared by everybody
function nana(g, s, x, y, z, rx = 0, ry = 0, rz = 0, k = 'banana') {
  const o = G.assets.mesh(k);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.setScalar(s);
  g.add(o);
  return o;
}
// a four point glint
let glint = null;
function sparkle() {
  if (glint) {
    return glint;
  }
  const s = new THREE.Shape();
  s.moveTo(0, 0.16);
  for (const [x, y] of [
    [0.16, 0],
    [0, -0.16],
    [-0.16, 0],
    [0, 0.16],
  ]) {
    s.quadraticCurveTo(0, 0, x, y);
  }
  return (glint = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 4 }).translate(
    0,
    0,
    -0.015,
  ));
}
// light that lands on the floor: bright in the middle, gone at the edge
let spot = null;
function pool(g, name, r, c, y, o) {
  if (!spot) {
    const q = canvas(64, 64),
      x = q.getContext('2d'),
      f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, '#fff');
    f.addColorStop(0.45, '#fff8');
    f.addColorStop(1, '#fff0');
    x.fillStyle = f;
    x.fillRect(0, 0, 64, 64);
    spot = flat(q);
  }
  const m = (lit['pool' + c + o] ||= new THREE.MeshBasicMaterial({
    color: c,
    map: spot,
    opacity: o,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  return shared(g, name, new THREE.CircleGeometry(r, 20).rotateX(-PI / 2), m, 0, y, 0);
}
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.6));
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
// the screen of every arcade and telly, painted again a few times a second
export const screens = {
  arcade: light('#4be1ff'),
  tv: light('#ffd968'),
  neon: light('#ffe23d'),
  disco: light('#fff6e6'),
};
const shared = (g, name, geo, mat, x, y, z) => {
  const q = new THREE.Mesh(geo, mat);
  q.name = name;
  q.position.set(x, y, z);
  g.add(q);
  return q;
};

const pot = (b, c, r, h) => {
  turned(b, c, [
    [0, 0],
    [r * 0.7, 0],
    [r, h * 0.82],
    [r * 1.14, h * 0.84],
    [r * 1.14, h],
    [r * 0.9, h],
    [0, h * 0.92],
  ]);
};
const legs = (b, c, w, d, h, r = 0.1) => {
  for (const x of [-w / 2, w / 2]) {
    for (const z of [-d / 2, d / 2]) {
      turned(
        b,
        c,
        [
          [0, 0],
          [r * 0.7, 0],
          [r, h],
          [0, h],
        ],
        x,
        0,
        z,
        0.03,
        8,
      );
    }
  }
};

const MAKE = {
  sofa(b) {
    legs(b, DARK, 2.9, 1, 0.25);
    soft(b, RED, 2.75, 0.45, 1.4, 0, 0.48, 0.03);
    soft(b, RED, 3.3, 1.1, 0.45, 0, 1.1, -0.52, 0.18, [-0.08, 0, 0]);
    for (const s of [-1, 1]) {
      soft(b, '#c21d5b', 0.45, 0.97, 1.46, s * 1.5, 0.73, 0.02, 0.2);
      soft(b, '#ff5a74', 1.24, 0.3, 1.02, s * 0.64, 0.82, 0.14, 0.13);
      soft(b, '#ff5a74', 1.2, 0.62, 0.24, s * 0.63, 1.28, -0.26, 0.11, [-0.12, 0, 0]);
    }
    soft(b, YEL, 0.55, 0.5, 0.22, -1.05, 1.18, -0.04, 0.1, [-0.2, 0.2, 0.25]);
  },
  armchair(b) {
    legs(b, DARK, 1.35, 1, 0.28);
    soft(b, '#1fa98a', 1.3, 0.45, 1.35, 0, 0.5, 0);
    soft(b, '#1fa98a', 1.6, 1.15, 0.42, 0, 1.15, -0.5, 0.2, [-0.1, 0, 0]);
    for (const s of [-1, 1]) {
      soft(b, '#14806c', 0.4, 0.98, 1.37, s * 0.76, 0.735, 0, 0.19);
    }
    soft(b, '#52d8b4', 1.06, 0.28, 1, 0, 0.82, 0.12, 0.12);
  },
  beanbag(b) {
    // one sack: flat underneath, sat into at the front, slumped up at the back
    const sack = (x, y, z): [number, number, number] => {
      const up = Math.max(0, y),
        back = clamp((0.25 - z) / 1.1, 0, 1) ** 1.4,
        seat = Math.exp(-(x * x + (z - 0.35) ** 2) / 0.22),
        k = 0.82 * (1 - 0.12 * up);
      return [
        x * k,
        0.34 +
          y * (y < 0 ? 0.3 : 0.34) +
          up ** 0.6 * back * 0.52 -
          up * seat * 0.2 +
          up * Math.sin(x * 9 + z * 5) * 0.012,
        z * k,
      ];
    };
    b.add(lump(sack, 24), ORANGE, b.at(0, 0, 0), 0.045);
    // the seams it was sewn with
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + 0.3,
        from = new THREE.Vector3(Math.cos(-0.7) * Math.sin(a), Math.sin(-0.7), Math.cos(-0.7) * Math.cos(a)),
        to = new THREE.Vector3(0, 0.86, -0.51).normalize();
      const pts = steps(18, (t) => {
        const d = from.clone().lerp(to, t).normalize().multiplyScalar(1.015);
        return sack(d.x, d.y, d.z);
      });
      b.add(
        swept(
          pts,
          pts.map(() => 0.022),
          undefined,
          { up: [Math.cos(a), 0, -Math.sin(a)], n: 5 },
        ),
        '#d96400',
        b.at(0, 0, 0),
        0,
      );
    }
    const [x, y, z] = sack(0, 0.86, -0.51);
    b.ball(YEL, 0.11, x, y + 0.02, z, 0.03, 0.6);
  },
  table(b, g) {
    b.thing('shared_table', 0, 0, 0);
    nana(g, 0.27, 0.48, 1.06, -0.14, -PI / 2, 0, 0.25);
    nana(g, 0.27, 0.5, 1.07, 0.13, -PI / 2, 0, -0.3);
  },
  stool(b) {
    b.thing('shared_stool', 0, 0, 0, 0, 0.93);
  },
  bed(b) {
    b.thing('shared_bed', 0, 0, 0, 0, 1, BLUE);
  },
  hammock(b, g) {
    for (const s of [-1, 1]) {
      b.beam(DARK, 0.11, [s * 1.78, 0, 0], [s * 1.6, 1.5, 0]);
      b.beam(DARK, 0.08, [s * 1.75, 0.06, -0.55], [s * 1.75, 0.06, 0.55]);
      b.ball(YEL, 0.15, s * 1.6, 1.52, 0, 0.04);
      for (const z of [-0.5, 0, 0.5]) {
        b.beam(CREAM, 0.025, [s * 1.6, 1.45, 0], [s * 1.05, 0.92, z], 0.02, 5);
      }
    }
    part(g, 'swing', 0, 1.45, 0, (p) => {
      // one cloth that sags, striped along its length and gathered at both ends
      for (let j = -3; j <= 3; j++) {
        const gather = (t) => 1 - 0.5 * (t * 2 - 1) ** 4,
          pts = steps(12, (t) => {
            const x = (t - 0.5) * 2.2;
            return [x, -0.9 + x * x * 0.3 + j * j * 0.012 * gather(t), j * 0.165 * gather(t)];
          });
        const w = steps(12, (t) => 0.092 * gather(t));
        p.add(
          swept(
            pts,
            w,
            w.map(() => 0.035),
            { n: 6 },
          ),
          j % 2 ? CREAM : CYAN,
          p.at(0, 0, 0),
          0.035,
        );
      }
      for (const s of [-1, 1]) {
        p.beam(WOOD, 0.055, [s * 1.08, -0.53, -0.38], [s * 1.08, -0.53, 0.38]);
        for (const z of [-0.4, 0.4]) {
          p.ball(GOLD, 0.07, s * 1.08, -0.53, z, 0.025, 1, 8);
        }
      }
      soft(p, YEL, 0.34, 0.15, 0.6, -0.72, -0.66, 0, 0.07, [0, 0, -0.42]);
    });
  },
  shelf(b) {
    for (const s of [-1, 1]) {
      soft(b, DARK, 0.16, 2.95, 0.72, s * 1.12, 1.5, 0, 0.06);
    }
    soft(b, '#5a321c', 2.2, 2.9, 0.1, 0, 1.48, -0.34, 0.03);
    const c = [PINK, YEL, CYAN, GREEN, PURPLE, ORANGE, CREAM];
    for (let r = 0; r < 4; r++) {
      soft(b, LIGHT, 2.4, 0.12, 0.8, 0, 0.1 + r * 0.93, 0, 0.04);
      if (r < 3) {
        for (let i = 0, x = -0.95; x < (r == 1 ? 0.2 : 0.85); i++) {
          const w = 0.14 + ((i * 7 + r) % 3) * 0.04,
            h = 0.5 + ((i * 5 + r * 3) % 4) * 0.07;
          soft(
            b,
            c[(i + r * 2) % 7],
            w,
            h,
            0.5,
            x + w / 2,
            0.16 + r * 0.93 + h / 2,
            0.04,
            0.035,
            [0, 0, i == 4 ? -0.18 : 0],
            0.018,
          );
          x += w + 0.035;
        }
      }
    }
    turned(
      b,
      ORANGE,
      [
        [0, 0],
        [0.14, 0],
        [0.2, 0.24],
        [0.23, 0.25],
        [0.23, 0.31],
        [0, 0.3],
      ],
      0.68,
      1.09,
      0.06,
      0.03,
    );
    b.add(cloud(0.27, 0.24, 0.24, 0.07), GREEN, b.at(0.68, 1.57, 0.06), 0.035);
  },
  lamp(b, g) {
    turned(b, NAVY, [
      [0, 0],
      [0.42, 0],
      [0.4, 0.08],
      [0.12, 0.16],
      [0, 0.16],
    ]);
    turned(b, GOLD, [
      [0.05, 0.1],
      [0.05, 1.2],
      [0.12, 1.3],
      [0.05, 1.4],
      [0.05, 2.35],
    ]);
    turned(b, PINK, [
      [0.46, 2.25],
      [0.44, 2.35],
      [0.3, 2.85],
      [0.22, 2.9],
      [0, 2.9],
    ]);
    glow(g, 'glow', ball(0.23), '#fff2a8', 0, 2.25, 0);
    ring(b, YEL, 0.45, 0.035, 0, 2.29, 0, PI / 2, 0.015);
    ring(b, YEL, 0.28, 0.028, 0, 2.86, 0, PI / 2, 0.012);
    pool(g, 'halo', 1.5, '#ffb938', 0.05, 0.55);
  },
  lava(b, g) {
    turned(b, NAVY, [
      [0, 0],
      [0.45, 0],
      [0.24, 0.55],
      [0, 0.55],
    ]);
    turned(b, NAVY, [
      [0, 1.75],
      [0.28, 1.75],
      [0.18, 2],
      [0, 2.02],
    ]);
    glow(
      g,
      'glow',
      new THREE.LatheGeometry(
        [
          [0.26, 0.55],
          [0.34, 0.85],
          [0.24, 1.4],
          [0.3, 1.75],
        ].map((p) => new THREE.Vector2(...p)),
        16,
      ),
      '#a46bff',
      0,
      0,
      0,
      0.55,
    );
    for (let i = 0; i < 3; i++) {
      glow(g, 'blob' + i, ball(0.13 + i * 0.03, 10), '#ff5ea8', 0, 0.7 + i * 0.4, 0);
    }
  },
  palm(b, g) {
    pot(b, ORANGE, 0.42, 0.6);
    b.cyl(DARK, 0.38, 0.38, 0.06, 0, 0.54, 0, 0, 12);
    b.thing('common_palm_trunk', 0, 0.5, 0, 0, 0.26);
    part(g, 'sway', 0, 2.3, 0.13, (p) => p.thing('common_palm_crown', 0, 0, 0, 0, 0.5));
  },
  cactus(b) {
    pot(b, BLUE, 0.4, 0.55);
    ring(b, CYAN, 0.43, 0.025, 0, 0.42, 0, PI / 2, 0);
    b.thing('train_cactus', 0, 0.6, 0, 0, 0.3);
  },
  flowers(b, g) {
    turned(b, CYAN, [
      [0, 0],
      [0.22, 0],
      [0.4, 0.3],
      [0.2, 0.62],
      [0.24, 0.75],
      [0, 0.7],
    ]);
    part(g, 'sway', 0, 0.65, 0, (p) => {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26,
          x = Math.cos(a) * 0.3 * (i ? 1 : 0),
          z = Math.sin(a) * 0.3 * (i ? 1 : 0),
          y = i ? 0.42 + (i % 2) * 0.14 : 0.66;
        p.beam(GREEN, 0.03, [0, 0, 0], [x, y, z], 0.02, 5);
        const bloom = lump((u, v, w) => {
          const k = 0.14 + 0.055 * Math.abs(Math.cos(Math.atan2(w, u) * 2.5)) * Math.hypot(u, w) ** 2;
          return [u * k, v * 0.055, w * k];
        }, 30);
        p.add(bloom, [PINK, YEL, CREAM, ORANGE, PURPLE][i], p.at(x, y, z, z * 0.9, i, -x * 0.9), 0.022);
        p.ball(i == 1 ? ORANGE : YEL, 0.07, x, y + 0.05, z, 0.016, 0.8, 8);
      }
    });
  },
  bonsai(b) {
    soft(b, NAVY, 1.35, 0.3, 0.85, 0, 0.3, 0, 0.08);
    legs(b, DARK, 1.05, 0.55, 0.18, 0.08);
    soft(b, '#5a3a28', 1.15, 0.08, 0.68, 0, 0.47, 0, 0.03);
    const wood = (pts, w) => b.add(swept(pts, w, w, { up: [0, 0, 1] }), '#8f5230', b.at(0, 0, 0), 0.035);
    wood(
      [
        [-0.2, 0.44, 0],
        [-0.18, 0.55, 0],
        [-0.02, 0.68, 0.02],
        [0.15, 0.84, 0],
        [0.1, 1.02, -0.04],
        [-0.14, 1.15, -0.03],
        [-0.28, 1.22, 0],
      ],
      [0.2, 0.14, 0.115, 0.1, 0.085, 0.07, 0.045],
    );
    wood(
      [
        [0.12, 0.86, 0],
        [0.3, 0.98, 0.01],
        [0.47, 1.05, 0.02],
      ],
      [0.07, 0.055, 0.04],
    );
    wood(
      [
        [0.1, 1, -0.04],
        [0.02, 1.22, -0.09],
        [-0.04, 1.36, -0.1],
      ],
      [0.065, 0.05, 0.035],
    );
    for (const [x, y, z, r] of [
      [-0.34, 1.28, 0, 0.34],
      [0.5, 1.11, 0.03, 0.27],
      [-0.04, 1.48, -0.1, 0.27],
    ]) {
      b.add(cloud(r, r * 0.55, r * 0.8), '#249b5c', b.at(x, y, z), 0.045);
      b.add(cloud(r * 0.66, r * 0.34, r * 0.56), '#4fd07c', b.at(x - r * 0.12, y + r * 0.28, z + r * 0.18), 0);
    }
    b.add(cloud(0.13, 0.09, 0.11, 0.08), GREY, b.at(0.38, 0.54, 0.22), 0.03);
  },
  tv(b, g) {
    b.thing('extra_tvstand', 0, 0, 0);
    b.thing('extra_tv', 0, 0.69, 0);
    shared(g, 'glow', plane(1.85, 1.05), screens.tv, 0, 1.47, 0.145);
    part(g, 'show', 0, 1.32, 0.17, (p) => {
      p.ball(INK, 0.17, 0, 0.2, 0, 0, 1, 10);
      soft(p, INK, 0.46, 0.3, 0.03, 0, -0.08, 0, 0.01, undefined, 0);
      for (const s of [-1, 1]) {
        p.ball(INK, 0.08, s * 0.18, 0.22, 0, 0, 1, 8);
      }
    });
  },
  arcade(b, g) {
    soft(b, PURPLE, 1.4, 1.5, 1.15, 0, 0.75, -0.05, 0.09);
    soft(b, PURPLE, 1.4, 1.5, 0.7, 0, 2.15, -0.28, 0.09);
    for (const s of [-1, 1]) {
      soft(b, PINK, 0.12, 3.05, 1.2, s * 0.72, 1.55, -0.06, 0.05);
    }
    soft(b, NAVY, 1.34, 0.18, 0.65, 0, 1.6, 0.33, 0.07, [0.28, 0, 0]);
    b.beam(GREY, 0.04, [-0.3, 1.68, 0.38], [-0.3, 1.94, 0.42]);
    b.ball(RED, 0.11, -0.3, 1.96, 0.42, 0.03);
    for (let i = 0; i < 3; i++) {
      b.ball([YEL, CYAN, GREEN][i], 0.08, 0.06 + i * 0.23, 1.72, 0.4, 0.02, 0.6);
    }
    soft(b, NAVY, 1.2, 1.05, 0.08, 0, 2.28, 0.09, 0.03);
    soft(b, YEL, 1.36, 0.42, 0.5, 0, 3, -0.13, 0.1);
    soft(b, DARK, 0.42, 0.55, 0.05, 0, 0.7, 0.54, 0.02);
    b.box(YEL, 0.06, 0.16, 0.04, 0, 0.74, 0.58, 0);
    shared(g, 'glow', plane(1.02, 0.86), screens.arcade, 0, 2.28, 0.14);
    shared(g, 'marquee', plane(1.05, 0.22), screens.neon, 0, 3, 0.13);
    part(g, 'hero', 0, 2.1, 0.17, (p) => {
      p.ball(INK, 0.13, 0, 0.12, 0, 0, 1, 10);
      soft(p, INK, 0.22, 0.18, 0.02, 0, -0.06, 0, 0.01, undefined, 0);
    });
    part(g, 'foe', 0.25, 2.45, 0.17, (p) => {
      p.cyl(INK, 0.02, 0.14, 0.2, 0, 0, 0, 0, 4);
    });
  },
  aquarium(b, g) {
    soft(b, DARK, 2.7, 0.85, 1, 0, 0.43, 0, 0.09);
    for (const s of [-1, 1]) {
      soft(b, WOOD, 1.1, 0.55, 0.06, s * 0.62, 0.42, 0.5, 0.025);
    }
    soft(b, NAVY, 2.8, 0.14, 1.1, 0, 0.9, 0, 0.05);
    soft(b, NAVY, 2.8, 0.2, 1.1, 0, 2.2, 0, 0.07);
    for (const x of [-1.34, 1.34]) {
      for (const z of [-0.5, 0.5]) {
        b.box(NAVY, 0.09, 1.25, 0.09, x, 1.55, z, 0.02);
      }
    }
    b.box('#e9c98f', 2.6, 0.12, 0.9, 0, 1, 0, 0);
    for (const [x, h] of [
      [-1, 0.7],
      [-0.85, 0.45],
      [0.95, 0.6],
    ]) {
      b.beam(GREEN, 0.05, [x, 1, -0.2], [x + 0.08, 1 + h, -0.2], 0.02, 6);
    }
    turned(
      b,
      PINK,
      [
        [0.2, 0],
        [0.16, 0.16],
        [0, 0.2],
      ],
      0.4,
      1.05,
      -0.1,
      0.03,
      8,
    );
    glow(g, 'water', new THREE.BoxGeometry(2.62, 1.12, 0.92), '#3fd0ff', 0, 1.55, 0, 0.28);
    for (let i = 0; i < 4; i++) {
      part(g, 'fish' + i, 0, 1.3 + i * 0.22, ((i % 2) - 0.5) * 0.36, (p) => {
        const c = [ORANGE, YEL, PINK, CREAM][i];
        p.add(ball(0.17, 10).scale(1.25, 0.85, 0.55), c, p.at(0, 0, 0), 0.03);
        p.cyl(c, 0.13, 0.01, 0.17, -0.28, 0, 0, 0.025, 4, [0, 0, -PI / 2]);
        p.ball(INK, 0.035, 0.12, 0.04, 0.09, 0);
        p.ball(INK, 0.035, 0.12, 0.04, -0.09, 0);
      });
    }
  },
  jukebox(b, g) {
    const body = new THREE.Shape();
    body.moveTo(-0.85, 0);
    body.lineTo(0.85, 0);
    body.lineTo(0.85, 1.9);
    body.absarc(0, 1.9, 0.85, 0, PI, false);
    body.lineTo(-0.85, 0);
    b.add(
      new THREE.ExtrudeGeometry(body, {
        depth: 0.71,
        bevelThickness: 0.07,
        bevelSize: 0.07,
        bevelOffset: -0.07,
        bevelSegments: 2,
        curveSegments: 16,
      }),
      '#b5301f',
      b.at(0, 0, -0.355),
      0.045,
    );
    ring(b, YEL, 0.72, 0.09, 0, 1.9, 0.44, 0, 0.03, PI);
    ring(b, CYAN, 0.52, 0.06, 0, 1.9, 0.45, 0, 0.02, PI);
    for (const s of [-1, 1]) {
      b.beam(YEL, 0.09, [s * 0.72, 0.2, 0.44], [s * 0.72, 1.9, 0.44]);
    }
    soft(b, NAVY, 1.1, 0.75, 0.08, 0, 0.65, 0.43, 0.03);
    for (let i = 0; i < 5; i++) {
      b.box(GREY, 0.9, 0.04, 0.04, 0, 0.42 + i * 0.12, 0.49, 0);
    }
    soft(b, CREAM, 1.15, 0.4, 0.08, 0, 1.35, 0.43, 0.03);
    part(g, 'disc', 0, 1.98, 0.45, (p) => {
      p.cyl(INK, 0.34, 0.34, 0.05, 0, 0, 0, 0, 20, [PI / 2, 0, 0]);
      p.cyl(PINK, 0.12, 0.12, 0.07, 0, 0, 0, 0, 12, [PI / 2, 0, 0]);
      p.box(CREAM, 0.04, 0.18, 0.06, 0, 0.2, 0, 0);
    });
    shared(g, 'glow', new THREE.RingGeometry(0.6, 0.66, 20, 1, 0, PI), screens.neon, 0, 1.9, 0.47);
  },
  fridge(b, g) {
    // a fridge with a stalk: one big banana
    soft(b, YEL, 1.55, 3, 1.15, 0, 1.55, -0.1, 0.34);
    soft(b, '#8a6a1f', 0.3, 0.3, 0.3, 0.12, 3.15, -0.1, 0.1, [0, 0, -0.35]);
    for (const [x, y] of [
      [-0.4, 2.9],
      [0.5, 0.35],
      [-0.55, 1.1],
    ]) {
      b.ball('#c98f17', 0.07, x, y, 0.47, 0, 0.6);
    }
    b.box(CREAM, 1.1, 2.3, 0.03, 0, 1.45, 0.47, 0);
    for (let i = 0; i < 3; i++) {
      b.box(GREY, 1.1, 0.05, 0.1, 0, 0.75 + i * 0.65, 0.49, 0);
      for (let k = 0; k < 3; k++) {
        b.beam(YEL, 0.09, [-0.4 + k * 0.32, 0.86 + i * 0.65, 0.52], [-0.2 + k * 0.32, 1.06 + i * 0.65, 0.52]);
      }
    }
    part(g, 'door', -0.68, 1.5, 0.56, (p) => {
      soft(p, '#ffd83d', 1.38, 2.75, 0.18, 0.68, 0, 0.06, 0.08);
      for (const y of [-0.13, 0.63]) {
        p.ball(GREY, 0.075, 1.31, y, 0.18, 0.025);
      }
      for (const s of [-1, 1]) {
        p.ball(INK, 0.07, 0.68 + s * 0.22, 0.75, 0.15, 0, 1.4);
      }
      ring(p, INK, 0.2, 0.035, 0.68, 0.5, 0.16, PI, 0.0, PI);
    });
    // its handle is a banana, what else
    nana(g.getObjectByName('door'), 0.44, 1.16, 0.25, 0.27, 0, 0, -PI / 2);
    legs(b, DARK, 1.1, 0.7, 0.12);
  },
  drums(b, g) {
    const drum = (p, c, r, h, turn) => {
      p.cyl(c, r, r, h, 0, 0, 0, 0.04, 18, turn);
      const u = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...turn));
      for (const s of [-1, 1]) {
        p.cyl(
          s > 0 ? CREAM : GREY,
          r * 1.04,
          r * 1.04,
          0.06,
          (u.x * s * h) / 2,
          (u.y * s * h) / 2,
          (u.z * s * h) / 2,
          0.02,
          18,
          turn,
        );
      }
    };
    part(g, 'kick', 0, 0.66, 0.2, (p) => {
      drum(p, RED, 0.6, 0.6, [PI / 2, 0, 0]);
      p.ball(YEL, 0.2, 0, 0, 0.34, 0.02, 1);
    });
    for (const [n, x, y, z, r, h] of [
      ['snare', -0.8, 1.15, -0.1, 0.36, 0.3],
      ['tomL', -0.34, 1.52, 0.16, 0.3, 0.34],
      ['tomR', 0.34, 1.52, 0.16, 0.3, 0.34],
      ['floor', 0.88, 0.85, -0.1, 0.42, 0.6],
    ] as [string, number, number, number, number, number][]) {
      part(g, n, x, y, z, (p) => drum(p, RED, r, h, [0.2, 0, 0]));
      b.beam(GREY, 0.035, [x, 0, z], [x, y - h / 2, z]);
    }
    for (const [n, x, y] of [
      ['crashL', -1.08, 1.85],
      ['crashR', 1.08, 1.75],
    ]) {
      b.beam(GREY, 0.03, [x, 0, -0.3], [x, y, -0.3]);
      part(g, n, x, y, -0.3, (p) => {
        turned(p, GOLD, [
          [0, 0.06],
          [0.14, 0.05],
          [0.44, -0.02],
          [0.43, -0.04],
          [0, 0.02],
        ]);
        p.ball(GREY, 0.05, 0, 0.09, 0, 0.02);
      });
    }
    turned(
      b,
      NAVY,
      [
        [0, 0.75],
        [0.3, 0.77],
        [0.32, 0.87],
        [0, 0.92],
      ],
      0,
      0,
      -0.75,
    );
    b.beam(GREY, 0.05, [0, 0, -0.75], [0, 0.75, -0.75]);
    b.beam(LIGHT, 0.03, [-1.14, 1.37, -0.24], [-0.55, 1.35, 0.02], 0.018, 6);
    b.beam(LIGHT, 0.03, [-1.1, 1.36, 0.04], [-0.56, 1.39, -0.28], 0.018, 6);
  },
  guitar(b) {
    b.beam(NAVY, 0.05, [-0.38, 0, 0.2], [0, 0.7, -0.18]);
    b.beam(NAVY, 0.05, [0.38, 0, 0.2], [0, 0.7, -0.18]);
    // one body with a waist, a pale top on it
    const body = (k) => {
      const s = new THREE.Shape(),
        P = (x, y): [number, number] => [x * k, 0.8 + (y - 0.8) * k];
      s.moveTo(...P(0, 0.16));
      for (const m of [1, -1]) {
        const c =
          m > 0
            ? [
                [0.3, 0.16, 0.47, 0.34, 0.47, 0.6],
                [0.47, 0.82, 0.28, 0.84, 0.27, 0.98],
                [0.27, 1.08, 0.35, 1.1, 0.35, 1.24],
                [0.35, 1.4, 0.18, 1.45, 0, 1.45],
              ]
            : [
                [-0.18, 1.45, -0.35, 1.4, -0.35, 1.24],
                [-0.35, 1.1, -0.27, 1.08, -0.27, 0.98],
                [-0.28, 0.84, -0.47, 0.82, -0.47, 0.6],
                [-0.47, 0.34, -0.3, 0.16, 0, 0.16],
              ];
        for (const [a, e, f, h, i, j] of c) {
          s.bezierCurveTo(...P(a, e), ...P(f, h), ...P(i, j));
        }
      }
      return s;
    };
    slab(b, ORANGE, body(1), -0.12, 0.14, 0.05);
    slab(b, '#ffb547', body(0.83), 0.11, 0.004, 0.008, 0);
    b.cyl(INK, 0.13, 0.13, 0.02, 0, 0.85, 0.13, 0, 16, [PI / 2, 0, 0]);
    soft(b, DARK, 0.17, 1, 0.12, 0, 1.65, 0, 0.04);
    soft(b, LIGHT, 0.3, 0.36, 0.11, 0, 2.18, 0, 0.06);
    for (const s of [-1, 1]) {
      for (const y of [2.1, 2.25]) {
        b.ball(GREY, 0.045, s * 0.19, y, 0, 0.02);
      }
    }
    for (const x of [-0.045, 0, 0.045]) {
      b.beam(CREAM, 0.007, [x, 0.5, 0.17], [x, 2.1, 0.09], 0, 4);
    }
    soft(b, DARK, 0.34, 0.07, 0.05, 0, 0.5, 0.13, 0.02);
  },
  globe(b, g) {
    turned(b, DARK, [
      [0, 0],
      [0.45, 0],
      [0.4, 0.1],
      [0.1, 0.2],
      [0.07, 0.75],
      [0, 0.75],
    ]);
    ring(b, GOLD, 0.56, 0.035, 0, 1.3, 0, 0, 0.02);
    part(g, 'spin', 0, 1.3, 0, (p) => {
      p.ball(BLUE, 0.46, 0, 0, 0, 0.03, 1, 18);
      [
        [0, 0.4, 0.42],
        [1.2, -0.2, 0.5],
        [2.6, 0.5, 0.36],
        [3.9, 0, 0.47],
        [5, -0.6, 0.3],
        [0.6, -0.7, 0.28],
      ].forEach(([a, e, r], n) => {
        // a cap of a slightly bigger ball with a ragged coast
        const land = new THREE.SphereGeometry(0.466, 18, 3, 0, TAU, 0, r),
          P = land.attributes.position,
          v = new THREE.Vector3(),
          up = new THREE.Vector3(0, 1, 0);
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i);
          const q = Math.atan2(v.z, v.x),
            t =
              Math.acos(clamp(v.y / 0.466, -1, 1)) * (1 + 0.24 * Math.sin(q * 3 + n) + 0.13 * Math.sin(q * 5 + n * 2));
          v.set(Math.sin(t) * Math.cos(q), Math.cos(t), Math.sin(t) * Math.sin(q)).multiplyScalar(0.466);
          P.setXYZ(i, v.x, v.y, v.z);
        }
        land.computeVertexNormals();
        land.applyQuaternion(
          new THREE.Quaternion().setFromUnitVectors(
            up,
            new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)),
          ),
        );
        p.add(land, GREEN, p.at(0, 0, 0), 0);
      });
    });
  },
  chest(b, g) {
    soft(b, WOOD, 1.75, 0.72, 1, 0, 0.38, 0, 0.07);
    for (const x of [-0.65, 0.65]) {
      soft(b, GOLD, 0.16, 0.8, 1.06, x, 0.4, 0, 0.03);
    }
    b.box(INK, 1.55, 0.04, 0.8, 0, 0.74, 0, 0);
    for (let i = 0; i < 14; i++) {
      b.cyl(
        i % 4 ? GOLD : CYAN,
        0.14,
        0.14,
        0.06,
        -0.6 + (i % 7) * 0.2,
        0.77 + (i % 3) * 0.03,
        -0.18 + (i >> 3) * 0.28,
        0.015,
        8,
        [(i % 3) * 0.2, 0, (i % 5) * 0.1],
      );
    }
    part(g, 'lid', 0, 0.76, -0.5, (p) => {
      p.add(new THREE.CylinderGeometry(0.5, 0.5, 1.75, 16, 1, false, 0, PI), DARK, p.at(0, 0, 0.5, 0, 0, PI / 2), 0.05);
      for (const x of [-0.65, 0.65]) {
        p.add(
          new THREE.CylinderGeometry(0.53, 0.53, 0.16, 16, 1, false, 0, PI),
          GOLD,
          p.at(x, 0, 0.5, 0, 0, PI / 2),
          0.03,
        );
      }
      soft(p, GOLD, 0.28, 0.3, 0.12, 0, 0.04, 1.02, 0.04);
    });
  },
  bag(b, g) {
    soft(b, NAVY, 1.3, 0.14, 1.3, 0, 0.07, 0, 0.05);
    b.beam(GREY, 0.08, [-0.55, 0, -0.45], [-0.55, 3.1, -0.45]);
    b.beam(GREY, 0.08, [-0.55, 3.1, -0.45], [0, 3.1, 0]);
    part(g, 'swing', 0, 3.05, 0, (p) => {
      p.beam(INK, 0.025, [0, 0, 0], [0, -0.5, 0], 0, 5);
      turned(p, RED, [
        [0, -2.4],
        [0.3, -2.35],
        [0.42, -2.05],
        [0.42, -0.85],
        [0.3, -0.55],
        [0, -0.48],
      ]);
      for (const y of [-1, -1.95]) {
        ring(p, CREAM, 0.43, 0.04, 0, y, 0, PI / 2, 0.015);
      }
      soft(p, YEL, 0.36, 0.36, 0.06, 0, -1.45, 0.43, 0.03, [0, 0, PI / 4]);
    });
  },
  bath(b, g) {
    legs(b, GOLD, 1.5, 0.72, 0.36, 0.15);
    const from = b.p.length,
      edge = b.q.length;
    turned(b, CREAM, [
      [0, 0.22],
      [0.62, 0.25],
      [0.76, 0.6],
      [0.82, 1.05],
      [0.88, 1.1],
      [0.82, 1.17],
      [0.7, 1.08],
      [0.6, 0.6],
      [0, 0.5],
    ]);
    // stretched to a tub
    for (let i = from; i < b.p.length; i += 3) {
      b.p[i] *= 1.6;
    }
    for (let i = edge; i < b.q.length; i += 3) {
      b.q[i] *= 1.6;
    }
    glow(g, 'water', new THREE.CircleGeometry(0.72, 24).rotateX(-PI / 2).scale(1.6, 1, 1), '#4be1ff', 0, 0.94, 0);
    b.beam(GREY, 0.06, [-1.32, 0.9, 0], [-1.32, 1.45, 0]);
    b.beam(GREY, 0.06, [-1.32, 1.45, 0], [-1.02, 1.4, 0]);
    part(g, 'duck', 0.35, 1.02, 0, (p) => p.thing('extra_duck', 0, -0.16, 0, PI / 2, 0.68));
    for (const [x, z, r] of [
      [-0.6, 0.3, 0.13],
      [-0.42, 0.18, 0.09],
      [-0.75, 0.1, 0.08],
      [0.9, -0.25, 0.1],
    ]) {
      b.ball('#ffffff', r, x, 0.98, z, 0.02);
    }
  },
  fire(b, g) {
    b.thing('extra_fire_logs', 0, 0, 0, 0, 0.92);
    const tongue = new THREE.Group(),
      blaze = thing('extra_flame', '', false);
    tongue.name = 'tongue';
    tongue.position.y = 0.16;
    blaze.scale.setScalar(1.15);
    tongue.add(blaze);
    g.add(tongue);
    for (let i = 0; i < 5; i++) {
      glow(g, 'ember', sparkle(), i % 2 ? '#ffd21f' : '#ff8a14', 0, 0.8, 0).scale.setScalar(0.4);
    }
  },
  rug(b) {
    for (const [r, c, y] of [
      [1.5, PURPLE, 0.02],
      [1.15, CREAM, 0.03],
      [0.8, PINK, 0.04],
      [0.35, YEL, 0.05],
    ] as [number, string, number][]) {
      b.cyl(c, r, r, 0.04, 0, y, 0, r > 1.4 ? 0.03 : 0, 32);
    }
  },
  bananarug(b, g) {
    // the sculpted banana, squashed flat
    const o = nana(g, 1, 0, 0.085, 0, -PI / 2);
    o.scale.set(1.74, 1.74, 0.27);
    o.castShadow = false;
  },
  striperug(b) {
    b.box(INK, 4, 0.02, 2.6, 0, 0.012, 0, 0);
    for (let i = 0; i < 7; i++) {
      b.box([RED, CREAM, ORANGE, YEL, GREEN, CYAN, PURPLE][i], 0.54, 0.04, 2.48, -1.65 + i * 0.55, 0.025, 0, 0);
    }
    for (let i = 0; i < 9; i++) {
      for (const s of [-1, 1]) {
        b.box(CREAM, 0.22, 0.03, 0.09, s * 2.06, 0.02, -1.12 + i * 0.28, 0);
      }
    }
  },
  disco(b, g) {
    b.beam(GREY, 0.03, [0, 0, 0], [0, -0.85, 0], 0.02, 6);
    const s = part(g, 'spin', 0, -1.5, 0, (p) => {
      p.ball('#8d97b8', 0.66, 0, 0, 0, 0.04, 1, 18);
      for (let j = -3; j <= 3; j++) {
        const e = j * 0.39,
          n = Math.max(4, Math.round(Math.cos(e) * 16));
        for (let i = 0; i < n; i++) {
          const a = ((i + j * 0.5) * TAU) / n;
          p.box(
            [CREAM, GREY, CYAN, '#c9d2ee'][(i + j + 8) % 4],
            0.2,
            0.2,
            0.06,
            Math.sin(a) * Math.cos(e) * 0.66,
            Math.sin(e) * 0.66,
            Math.cos(a) * Math.cos(e) * 0.66,
            0,
            [-e, a, 0],
          );
        }
      }
    });
    for (let i = 0; i < 6; i++) {
      const q = shared(
        s,
        'spark',
        sparkle(),
        screens.disco,
        Math.cos(i * 2.4) * 0.84,
        Math.sin(i * 1.7) * 0.55,
        Math.sin(i * 2.4) * 0.84,
      );
      q.lookAt(q.position.x * 2, q.position.y * 2, q.position.z * 2);
    }
    for (let i = 0; i < 6; i++) {
      pool(g, 'dot' + i, 0.55, [PINK, CYAN, YEL, GREEN, PURPLE, ORANGE][i], -2.2, 0.8);
    }
  },
  lantern(b, g) {
    b.beam(INK, 0.025, [0, 0, 0], [0, -0.8, 0], 0, 5);
    part(g, 'sway', 0, -0.75, 0, (p) => p.thing('horror_lantern_hung', 0, 0, 0, 0, 1.25));
  },
  neon(b, g) {
    soft(b, NAVY, 2.6, 1.4, 0.14, 0, 0, 0.07, 0.06);
    const tube = (pts, mat, closed?) =>
      shared(
        g,
        'glow',
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            pts.map((p) => new THREE.Vector3(p[0], p[1], 0.2)),
            closed,
          ),
          pts.length * 5,
          0.045,
          6,
          closed,
        ),
        mat,
        0,
        0,
        0,
      );
    // the outline of the sculpted banana, with its ridge
    tube(
      [
        [-1.06, 0.6],
        [-0.9, 0.63],
        [-0.76, 0.44],
        [-0.5, 0.21],
        [-0.2, 0.11],
        [0.15, 0.11],
        [0.48, 0.2],
        [0.76, 0.34],
        [0.96, 0.44],
        [1.08, 0.31],
        [1, 0.06],
        [0.78, -0.24],
        [0.45, -0.47],
        [0.05, -0.57],
        [-0.34, -0.51],
        [-0.67, -0.3],
        [-0.88, -0.02],
        [-0.97, 0.3],
      ],
      screens.neon,
      true,
    );
    tube(
      [
        [-0.66, 0.04],
        [-0.36, -0.2],
        [0.05, -0.29],
        [0.44, -0.2],
        [0.74, 0.03],
      ],
      screens.neon,
    );
    tube(
      [
        [-1.14, -0.42],
        [-0.95, -0.52],
        [-0.75, -0.48],
      ],
      screens.disco,
    );
    for (const [x, y] of [
      [0.85, -0.4],
      [-0.15, 0.42],
      [0.35, 0.34],
    ]) {
      shared(g, 'spark', sparkle(), screens.disco, x, y, 0.2);
    }
  },
  clock(b, g) {
    b.thing('extra_clock', 0, 0, 0);
    part(g, 'min', 0, 0, 0.24, (p) => soft(p, INK, 0.05, 0.4, 0.02, 0, 0.17, 0, 0.005, undefined, 0.01));
    part(g, 'hour', 0, 0, 0.25, (p) => soft(p, PINK, 0.08, 0.28, 0.02, 0, 0.11, 0, 0.005, undefined, 0.012));
    b.ball(YEL, 0.06, 0, 0, 0.27, 0.015);
  },
  flags(b) {
    b.rope(INK, 0.03, [-1.5, 0.4, 0.1], [1.5, 0.4, 0.1], 0.35, 10);
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      b.thing(
        'common_pennant',
        -1.5 + 3 * t,
        0.4 - Math.sin(t * PI) * 0.35,
        0.1,
        0,
        0.55,
        [PINK, YEL, CYAN, GREEN, PURPLE, ORANGE, RED][i],
      );
    }
    for (const s of [-1, 1]) {
      b.ball(GOLD, 0.09, s * 1.5, 0.4, 0.1, 0.03);
    }
  },
  mirror(b, _g) {
    // round the two half circles and down the sides without a joint
    const path = (r, h, n = 16) => [
      ...steps(n, (t) => [Math.cos(t * PI) * r, h + Math.sin(t * PI) * r]),
      ...steps(n, (t) => [-Math.cos(t * PI) * r, -h - Math.sin(t * PI) * r]),
    ];
    const frame = new THREE.CatmullRomCurve3(
      path(0.62, 0.38, 12).map(([x, y]) => new THREE.Vector3(x, y, 0.1)),
      true,
      'centripetal',
    );
    b.add(new THREE.TubeGeometry(frame, 72, 0.09, 8, true), GOLD, b.at(0, 0, 0), 0.03);
    b.add(
      new THREE.ExtrudeGeometry(new THREE.Shape(path(0.6, 0.38).map(([x, y]) => new THREE.Vector2(x, y))), {
        depth: 0.06,
        bevelEnabled: false,
      }),
      '#9fdcf5',
      b.at(0, 0, 0.02),
      0,
    );
    for (const [x, y, w] of [
      [-0.22, 0.34, 0.5],
      [0, 0.12, 0.28],
    ]) {
      soft(b, '#eafaff', 0.09, w, 0.03, x, y, 0.09, 0.012, [0, 0, -0.7], 0);
    }
    b.ball(PINK, 0.13, 0, 1.04, 0.14, 0.03);
  },
  cup(b) {
    soft(b, DARK, 1.1, 0.6, 1.1, 0, 0.3, 0, 0.09);
    soft(b, CREAM, 0.6, 0.22, 0.04, 0, 0.32, 0.57, 0.015);
    turned(b, GOLD, [
      [0, 0.6],
      [0.36, 0.6],
      [0.3, 0.74],
      [0.1, 0.86],
      [0.1, 1.12],
      [0.28, 1.24],
      [0.48, 1.55],
      [0.55, 2.05],
      [0.6, 2.1],
      [0.52, 2.14],
      [0.42, 1.6],
      [0, 1.45],
    ]);
    for (const s of [-1, 1]) {
      b.add(
        new THREE.TorusGeometry(0.27, 0.07, 8, 16, PI * 1.3),
        GOLD,
        b.at(s * 0.58, 1.75, 0, 0, 0, s > 0 ? -PI * 0.6 : PI * 0.3),
        0.03,
      );
    }
    soft(b, '#fff2b0', 0.08, 0.36, 0.03, -0.28, 1.72, 0.415, 0.014, [-0.1, -0.6, -0.04], 0);
  },
  throne(b) {
    soft(b, GOLD, 1.7, 0.6, 1.4, 0, 0.3, 0, 0.1);
    soft(b, RED, 1.25, 0.24, 1.1, 0, 0.7, 0.08, 0.11);
    soft(b, GOLD, 1.5, 2.2, 0.3, 0, 1.7, -0.58, 0.14);
    soft(b, RED, 1.05, 1.5, 0.18, 0, 1.75, -0.42, 0.08);
    for (const s of [-1, 1]) {
      soft(b, GOLD, 0.3, 0.55, 1.3, s * 0.82, 0.9, 0, 0.12);
      b.ball(CYAN, 0.17, s * 0.82, 1.25, 0.6, 0.03);
      turned(
        b,
        GOLD,
        [
          [0.13, 0],
          [0.13, 2.7],
          [0.22, 2.8],
          [0.1, 3],
          [0, 3.05],
        ],
        s * 0.82,
        0,
        -0.6,
      );
    }
    for (const [x, y] of [
      [-0.4, 2.95],
      [0, 3.1],
      [0.4, 2.95],
    ]) {
      b.cyl(GOLD, 0.02, 0.2, 0.45, x, y, -0.58, 0.03, 5);
    }
    b.ball(PINK, 0.15, 0, 2.55, -0.38, 0.03);
  },
  goldnana(b, g) {
    turned(b, NAVY, [
      [0, 0],
      [0.7, 0],
      [0.66, 0.18],
      [0.45, 0.3],
      [0.4, 0.95],
      [0.55, 1.05],
      [0, 1.08],
    ]);
    ring(b, GOLD, 0.56, 0.03, 0, 1.03, 0, PI / 2, 0.012);
    ring(b, GOLD, 0.64, 0.03, 0, 0.2, 0, PI / 2, 0.012);
    soft(b, CREAM, 0.42, 0.24, 0.08, 0, 0.62, 0.41, 0.03);
    const spin = new THREE.Group();
    spin.name = 'spin';
    spin.position.y = 1.9;
    g.add(spin);
    nana(spin, 0.82, 0, 0, 0, 0, 0, -PI / 2 + 0.12, 'goldban');
    for (let i = 0; i < 3; i++) {
      glow(g, 'twinkle' + i, sparkle(), '#fff6c9', [-0.55, 0.6, 0.1][i], [2.4, 1.7, 2.75][i], 0.25);
    }
  },
  fountain(b, g) {
    b.thing('extra_basin', 0, 0, 0, PI / 4, 0.36, GREY);
    turned(b, GREY, [
      [0.16, 0.1],
      [0.13, 1.05],
      [0.5, 1.2],
      [0.55, 1.35],
      [0.4, 1.3],
      [0, 1.25],
    ]);
    glow(g, 'water', new THREE.CircleGeometry(1, 24).rotateX(-PI / 2), '#4be1ff', 0, 0.26, 0);
    part(g, 'spin', 0, 1.95, 0, (p) => {
      p.cyl('#8ff5ff', 0, 0.36, 0.42, 0, 0.21, 0, 0.035, 6);
      p.cyl('#5fd6ff', 0.36, 0, 0.42, 0, -0.21, 0, 0.035, 6);
    });
    for (let i = 0; i < 8; i++) {
      glow(g, 'drop' + i, ball(0.08, 6), '#bff1ff', 0, 1.3, 0);
    }
  },
};

// ---------- the trophies that show something of yours ----------
const flat = (canvas) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export const coreGun = (s) => ['minigun', 'shotgun', 'sniper', 'rpg', 'boomerang'][s % 5];
const posters = new Map(),
  badges = new Map(),
  waiting = [];
function posterMat(s) {
  let m = posters.get(s);
  if (m) {
    return m;
  }
  const c = canvas(210, 280),
    x = c.getContext('2d'),
    src = pic(`gun:${coreGun(s)}:${s}`, 232, 1),
    name = SKINS[s]?.[0] || '';
  const draw = () => {
    x.fillStyle = `hsl(${(s * 67) % 360} 75% 55%)`;
    x.fillRect(0, 0, 210, 280);
    x.fillStyle = '#ffffff33';
    for (let i = 0; i < 12; i++) {
      x.beginPath();
      x.moveTo(105, 125);
      x.arc(105, 125, 260, i * 0.5236, i * 0.5236 + 0.26);
      x.fill();
    }
    if (src.dataset.ready) {
      x.drawImage(src, -4, 50, 218, 179);
    }
    x.fillStyle = INK;
    x.fillRect(0, 224, 210, 56);
    x.fillStyle = YEL;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${Math.min(28, (250 / Math.max(6, String(name).length)) * 1.1)}px Bungee, sans-serif`;
    x.fillText(String(name).toUpperCase(), 105, 253, 196);
    m.map.needsUpdate = true;
  };
  m = new THREE.MeshBasicMaterial({ map: flat(c) });
  posters.set(s, m);
  draw();
  if (!src.dataset.ready) {
    waiting.push(() => (src.dataset.ready ? (draw(), true) : false));
  }
  return m;
}
// an inline drawing as a flat picture
function drawn(key, svg) {
  let m = badges.get(key);
  if (m) {
    return m;
  }
  const c = canvas(192, 192),
    img = new Image();
  m = new THREE.MeshBasicMaterial({ map: flat(c), transparent: true, alphaTest: 0.4 });
  badges.set(key, m);
  img.onload = () => {
    c.getContext('2d').drawImage(img, 0, 0, 192, 192);
    m.map.needsUpdate = true;
  };
  img.src =
    'data:image/svg+xml,' +
    encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" '));
  return m;
}
// the brass plate under a gun
function plate(name) {
  let m = badges.get('plate' + name);
  if (m) {
    return m;
  }
  const c = canvas(336, 64),
    x = c.getContext('2d');
  m = new THREE.MeshBasicMaterial({ map: flat(c), transparent: true });
  badges.set('plate' + name, m);
  const draw = () => {
    x.clearRect(0, 0, 336, 64);
    x.fillStyle = INK;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '36px Bungee, sans-serif';
    x.fillText(String(name).toUpperCase(), 168, 35, 320);
    m.map.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return m;
}
// pictures that were still on the way
export function tend() {
  for (let i = waiting.length; i--;) {
    if (waiting[i]()) {
      waiting.splice(i, 1);
    }
  }
}

const gunOf = (a) => GUNS[a % GUNS.length];
function gunOn(g, k, s, len, z) {
  const q = showGun(k, SKINS[s] ? s : 0, G.scene, len),
    turn = new THREE.Group();
  turn.name = 'gun';
  turn.rotation.y = PI / 2;
  turn.position.z = z;
  turn.add(q.g);
  g.add(turn);
  q.g.traverse((o) => {
    o.castShadow = false;
  });
  g.userData.gun = q;
  // the real one may still be on its way
  if (!G.assets.has(k)) {
    G.assets.want(k);
    g.userData.toy = k;
  }
  return turn;
}
const SHOW = {
  poster(b, g, a) {
    soft(b, DARK, 1.5, 2, 0.12, 0, 0, 0.06, 0.05);
    shared(g, 'art', plane(1.3, 1.8), posterMat(SKINS[a] ? a : 0), 0, 0, 0.13);
    b.ball(YEL, 0.07, 0, 0.96, 0.14, 0.02);
  },
  mount(b, g, a, s) {
    // a trophy board with rounded ends, brass screws, two hooks and the name of what hangs there
    const board = (kx, ky) => {
      const q = new THREE.Shape(),
        P = (x, y): [number, number] => [x * kx, y * ky];
      q.moveTo(...P(-1, 0.54));
      q.quadraticCurveTo(...P(0, 0.6), ...P(1, 0.54));
      q.quadraticCurveTo(...P(1.04, 0.34), ...P(1.21, 0.3));
      q.quadraticCurveTo(...P(1.3, 0), ...P(1.21, -0.3));
      q.quadraticCurveTo(...P(1.04, -0.34), ...P(1, -0.54));
      q.quadraticCurveTo(...P(0, -0.6), ...P(-1, -0.54));
      q.quadraticCurveTo(...P(-1.04, -0.34), ...P(-1.21, -0.3));
      q.quadraticCurveTo(...P(-1.3, 0), ...P(-1.21, 0.3));
      q.quadraticCurveTo(...P(-1.04, 0.34), ...P(-1, 0.54));
      return q;
    };
    slab(b, WOOD, board(1, 1), 0, 0.08, 0.045);
    slab(b, LIGHT, board(0.88, 0.82), 0.125, 0.03, 0.015, 0);
    slab(b, DARK, board(0.84, 0.74), 0.14, 0.03, 0.012, 0);
    for (const x of [-1.12, 1.12]) {
      b.cyl(GOLD, 0.075, 0.075, 0.06, x, 0, 0.18, 0.022, 12, [PI / 2, 0, 0]);
      soft(b, '#a86c00', 0.1, 0.022, 0.02, x, 0, 0.215, 0.005, [0, 0, x]);
    }
    for (const x of [-0.5, 0.5]) {
      b.beam(GOLD, 0.035, [x, -0.22, 0.16], [x, -0.22, 0.4], 0.02);
      b.ball(GOLD, 0.055, x, -0.2, 0.41, 0.02, 1, 8);
    }
    const k = gunOf(a);
    soft(b, GOLD, 0.92, 0.2, 0.06, 0, -0.43, 0.19, 0.025);
    shared(g, 'art', plane(0.84, 0.16), plate(WEAPONS[k]?.n || k), 0, -0.43, 0.232);
    gunOn(g, k, s, 1.9, 0.42);
  },
  medal(b, g, a, n) {
    const l = clamp(n, 1, 5);
    // arched at the top
    const board = (k) => {
      const q = new THREE.Shape(),
        P = (x, y): [number, number] => [x * k, y * k];
      q.moveTo(...P(-0.48, -0.8));
      q.lineTo(...P(0.48, -0.8));
      q.quadraticCurveTo(...P(0.6, -0.8), ...P(0.6, -0.68));
      q.lineTo(...P(0.6, 0.42));
      q.bezierCurveTo(...P(0.6, 0.66), ...P(0.34, 0.84), ...P(0, 0.84));
      q.bezierCurveTo(...P(-0.34, 0.84), ...P(-0.6, 0.66), ...P(-0.6, 0.42));
      q.lineTo(...P(-0.6, -0.68));
      q.quadraticCurveTo(...P(-0.6, -0.8), ...P(-0.48, -0.8));
      return q;
    };
    slab(b, WOOD, board(1), 0, 0.08, 0.045);
    slab(b, GOLD, board(0.87), 0.125, 0.03, 0.015, 0);
    slab(b, NAVY, board(0.82), 0.128, 0.045, 0.012, 0);
    b.ball(GOLD, 0.09, 0, 0.86, 0.1, 0.03);
    for (const x of [-0.46, 0.46]) {
      b.ball(GOLD, 0.045, x, -0.66, 0.18, 0.018, 1, 8);
    }
    for (const x of [-0.26, 0.26]) {
      b.beam(GOLD, 0.028, [x, -0.66, 0.16], [x, -0.66, 0.31], 0.018);
      b.ball(GOLD, 0.042, x, -0.645, 0.31, 0.016, 1, 8);
    }
    shared(g, 'art', plane(0.94, 0.96), drawn('medal' + l, medal(l)), 0, 0.2, 0.206);
    gunOn(g, gunOf(a), G.save.data.skin, 0.84, 0.3).position.y = -0.5;
  },
  badge(b, g, a, c) {
    const i = clamp(a, 0, RANKS.length - 1);
    // a shield on a cord, two ribbon tails in the colour of the rank under it
    const shield = (k) => {
      const q = new THREE.Shape(),
        P = (x, y): [number, number] => [x * k, y * k - 0.02 * (1 - k)];
      q.moveTo(...P(-0.74, 0.68));
      q.quadraticCurveTo(...P(0, 0.9), ...P(0.74, 0.68));
      q.lineTo(...P(0.74, -0.1));
      q.bezierCurveTo(...P(0.72, -0.5), ...P(0.38, -0.72), ...P(0, -0.86));
      q.bezierCurveTo(...P(-0.38, -0.72), ...P(-0.72, -0.5), ...P(-0.74, -0.1));
      q.lineTo(...P(-0.74, 0.68));
      return q;
    };
    const tail = (s) => {
      const q = new THREE.Shape();
      q.moveTo(s * 0.04, -0.62);
      q.lineTo(s * 0.3, -0.62);
      q.lineTo(s * 0.52, -1.04);
      q.lineTo(s * 0.36, -0.98);
      q.lineTo(s * 0.27, -1.1);
      return q;
    };
    for (const s of [-1, 1]) {
      slab(b, RANKS[i].c, tail(s), 0.045, 0.03, 0.012, 0.03);
    }
    slab(b, WOOD, shield(1), 0.02, 0.08, 0.045);
    slab(b, LIGHT, shield(0.88), 0.14, 0.03, 0.015, 0);
    slab(b, RANKS[i].dark, shield(0.83), 0.15, 0.038, 0.012, 0);
    for (const s of [-1, 1]) {
      b.beam(INK, 0.016, [s * 0.42, 0.74, 0.08], [0, 0.93, 0.08], 0, 5);
      b.ball(GOLD, 0.055, s * 0.62, 0.61, 0.19, 0.02, 1, 8);
    }
    b.ball(GOLD, 0.06, 0, 0.93, 0.09, 0.022, 1, 8);
    b.ball(GOLD, 0.065, 0, -0.75, 0.18, 0.022, 1, 8);
    shared(g, 'art', plane(1.14, 1.14), drawn(`rank${i}.${c | 0}`, badge(i, 0, clamp(c | 0, 0, 10))), 0, 0.02, 0.22);
  },
  stand(b, g, a, c) {
    turned(b, NAVY, [
      [0, 0],
      [0.8, 0],
      [0.76, 0.16],
      [0.62, 0.22],
      [0.66, 0.34],
      [0, 0.36],
    ]);
    ring(b, YEL, 0.69, 0.04, 0, 0.3, 0, PI / 2, 0.015);
    const q = showMonke({ char: CHARS[c] ? c : 0, fit: FITS[a] ? a : 0 });
    q.g.position.y = 0.36;
    q.g.scale.setScalar(0.92);
    g.add(q.g);
    g.userData.monke = q;
  },
};

const made = new Map();
// a new piece of kind t. Those that show something of yours are built each time
export function make(t, a = 0, c = 0) {
  const k = ITEMS[t].k,
    own = SHOW[k];
  if (!own && made.has(t)) {
    return made.get(t).clone(true);
  }
  const g = new THREE.Group(),
    b = new Batch();
  if (own) {
    own(b, g, a, c);
  } else {
    MAKE[k](b, g);
  }
  if ((b as Batch & { p: number[] }).p.length) {
    const o = b.mesh(mats.decor);
    g.add(o);
  }
  g.userData.own = !!own;
  if (own) {
    return g;
  }
  made.set(t, g);
  return g.clone(true);
}
// what a piece made for itself goes, what came from files or is shared stays
export function free(o) {
  if (!o.userData.own) {
    return;
  }
  o.userData.monke?.drop();
  o.userData.gun?.g.removeFromParent();
  o.traverse((m) => m.geometry?.dispose());
}
