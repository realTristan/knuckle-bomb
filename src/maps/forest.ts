// Whisper Woods: a forest at night, made for the mode Horror. Bare trees with the fog between them, and places you can tell by their light:
// a fire in the middle, a camper, a cabin on its cellar, a well over a tunnel, graves, a playground, a watch tower and a creek.
// What the mode reads (lamps, hides, things, frights, lairs, night) is explained in README.md. Everything here also works in a normal match.
import {
  AdditiveBlending,
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LOD,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  ShaderMaterial,
} from 'three';
import { G, V, clamp, rng } from '../core.ts';
import { TIME } from '../toon.ts';
import {
  Plan,
  Batch,
  thing,
  rise,
  pad,
  land,
  tidy,
  newMap,
  spot,
  hash,
  mats,
  blockAt,
  U,
  INK,
  WAIT,
} from '../world/build.ts';
import { disc as round, union, where } from '../world/shapes.ts';
import { arena } from '../world/duel.ts';

export const SCULPTS = ['extra'];

const SKY = ['#101a45', '#3b527f', '#c3d2ff', 1.5],
  HEMI = ['#9db4ff', '#4a3f6b', 1.35],
  FOG = [6, 62];
const LAND = ['#3f5f58', '#3a564f', '#334a48', '#2c3f42'];
const BARK = ['#6d5470', '#62496a', '#785d74'],
  PALE = '#d9d3e6',
  DARK = '#5c4870',
  MOSS = ['#5d9a6a', '#4f8a64'];
const STONE = ['#8d93ad', '#7f86a3', '#9aa0b8'],
  WOOD = ['#a8704a', '#96603f', '#b57d52'],
  LIGHT = '#ffc45c',
  GLOW = '#7dffc8';
const bark = (x, y, z) => {
  const h = hash(4, x * 71 + y * 29 + z * 991 + 90000);
  return y < 5 && h < 0.16 ? MOSS[h < 0.08 ? 0 : 1] : BARK[(x * 3 + y + z * 5 + 900) % 3];
};
const stone = (x, y, z) => {
  const h = hash(6, x * 73 + y * 31 + z * 997 + 90000);
  return h < 0.15 ? MOSS[h < 0.07 ? 0 : 1] : STONE[(x * 5 + y * 3 + z * 7 + 900) % 3];
};
const log = (x, y, z) => WOOD[(y * 2 + ((x + z + 90) >> 2)) % 3],
  plank = (x, y, z) => WOOD[(x + z * 2 + 300) % 3];
const box = (s, x, y, z, w, h, d, c, o?) =>
  s.fill(x, y, z, w, h, d, typeof c === 'function' ? (i, j, k) => c(x + i, y + j, z + k) : c, o);
const cut = (s, x, y, z, w, h, d) => {
  for (let j = 0; j < h; j++) {
    for (let k = 0; k < d; k++) {
      for (let i = 0; i < w; i++) {
        s.del(x + i, y + j, z + k);
      }
    }
  }
};

// the creek, from north to south. You wade through it
const creek = (z) => -14 + Math.sin(z * 0.09 + 1) * 3,
  WET = 2.7;
// trodden paths, 5 m wide and more: spokes from the fire and a long way round. No tree stands on them
const PATHS = [
  [
    [0, 0],
    [-6, -8],
    [-13, -13],
    [-22, -18],
    [-33, -18],
    [-38, -8],
    [-38, 8],
    [-35, 20],
  ],
  [
    [0, 0],
    [2, -11],
    [1, -24],
    [3, -28],
  ],
  [
    [2, -11],
    [15, -19],
    [23, -22],
    [34, -22],
    [36, -10],
  ],
  [
    [0, 0],
    [12, 1],
    [23, -2],
    [31, 1],
    [41, 3],
  ],
  [
    [0, 0],
    [6, 7],
    [14, 21],
    [20, 29],
    [30, 31],
  ],
  [
    [0, 0],
    [-6, 10],
    [-10, 26],
    [-25, 32],
    [-34, 33],
  ],
  [
    [20, 29],
    [9, 38],
    [-10, 40],
    [-25, 32],
  ],
  [
    [31, 1],
    [33, 12],
    [30, 21],
    [30, 31],
  ],
  [
    [-34, 33],
    [-35, 20],
    [-31, 12],
  ],
  [
    [-31, 12],
    [-38, 8],
  ],
  [
    [3, -28],
    [12, -21.5],
    [15, -19],
  ],
  [
    [-13, -13],
    [-6, -22],
    [1, -24],
  ],
  [
    [36, -10],
    [41, -3],
    [41, 3],
  ],
];

// ---------- a round limb that tapers along its points. Smooth, so a tree is one grown thing
const up = V(0, 1, 0);
function limb(b, c, P, r0, r1, seg = 6, ink = 0.07) {
  const p = [],
    ix = [],
    n = P.length,
    d = V(),
    s = V(),
    f = V(),
    at = P.map((q) => V(...q));
  at.forEach((q, i) => {
    d.subVectors(at[Math.min(n - 1, i + 1)], at[Math.max(0, i - 1)]).normalize();
    s.crossVectors(d, Math.abs(d.y) > 0.95 ? f.set(1, 0, 0) : up).normalize();
    f.crossVectors(s, d);
    const r = r0 + ((r1 - r0) * i) / (n - 1);
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * 6.2832,
        u = Math.cos(a) * r,
        w = Math.sin(a) * r;
      p.push(q.x + s.x * u + f.x * w, q.y + s.y * u + f.y * w, q.z + s.z * u + f.z * w);
    }
    if (i) {
      for (let k = 0; k < seg; k++) {
        const j = (k + 1) % seg,
          o = i * seg,
          e = o - seg;
        ix.push(e + k, o + k, e + j, e + j, o + k, o + j);
      }
    }
  });
  const tip = p.length / 3,
    l = at[n - 1];
  p.push(l.x, l.y, l.z);
  for (let k = 0; k < seg; k++) {
    ix.push((n - 1) * seg + k, tip, (n - 1) * seg + ((k + 1) % seg));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return b.add(g, c, b.at(0, 0, 0), ink);
}
// a bough that reaches out, droops, and turns up into fingers
function bough(b, c, x, y, z, a, l, r, rise = 0.5, ink = 0.05) {
  const q = (t, h, w = 0) => [x + Math.cos(a + w) * l * t, y + h * l, z + Math.sin(a + w) * l * t];
  const p = [q(0, 0), q(0.35, rise * 0.25, 0.1), q(0.68, rise * 0.75, -0.08), q(1, rise * 1.35, 0.06)];
  limb(b, c, p, r, r * 0.22, 5, ink);
  for (const [i, w, s] of [
    [1, 0.75, 0.5],
    [2, -0.7, 0.48],
    [2, 0.6, 0.34],
  ]) {
    const o = p[i],
      e = a + w;
    limb(
      b,
      c,
      [
        o,
        [o[0] + Math.cos(e) * l * s * 0.55, o[1] + l * s * 0.2, o[2] + Math.sin(e) * l * s * 0.55],
        [o[0] + Math.cos(e + 0.25) * l * s, o[1] + l * s * 0.75, o[2] + Math.sin(e + 0.25) * l * s],
      ],
      r * 0.42,
      r * 0.1,
      4,
      r > 0.19 ? ink * 0.7 : 0,
    );
  }
}
const roots = (b, c, r, n, a, l = 1) => {
  for (let i = 0; i < n; i++) {
    const q = a + (i / n) * 6.283 + Math.sin(i * 5) * 0.3,
      x = Math.cos(q),
      z = Math.sin(q);
    limb(
      b,
      c,
      [
        [x * r * 0.5, 1.1, z * r * 0.5],
        [x * r * 1.5, 0.34, z * r * 1.5],
        [x * r * (2.3 + l), -0.16, z * r * (2.3 + l)],
      ],
      r * 0.42,
      r * 0.16,
      5,
      0.05,
    );
  }
};
// The trees that stand everywhere, drawn by the hundred. top: how high you can stand in the fork
const KINDS = [
  {
    r: 0.5,
    top: 8.4,
    draw(b) {
      // a tall one that bends over at the top
      roots(b, DARK, 0.5, 5, 0.3);
      limb(
        b,
        '#806689',
        [
          [0, -0.2, 0],
          [0.05, 2, 0],
          [-0.04, 5, 0.05],
          [0.05, 8.2, 0],
          [0.7, 10.8, 0.2],
          [1.9, 12.6, 0.5],
        ],
        0.66,
        0.2,
        7,
        0.08,
      );
      for (const [y, a, l, r] of [
        [8.1, 2.9, 3.6, 0.25],
        [7.2, 1.2, 2.9, 0.19],
        [9.4, 4.9, 3, 0.19],
        [11, 0.4, 2.6, 0.15],
      ]) {
        bough(b, '#725a7e', y > 9 ? 0.4 : 0, y, 0.1, a, l, r);
      }
    },
  },
  {
    r: 0.36,
    top: 9.6,
    draw(b) {
      // pale, with dark eyes in the bark
      roots(b, '#8f86a8', 0.36, 4, 1, 0.6);
      limb(
        b,
        PALE,
        [
          [0, -0.2, 0],
          [0.04, 3, 0.03],
          [-0.05, 6.5, 0],
          [0, 9.6, 0.05],
          [-0.25, 13.5, 0.1],
        ],
        0.46,
        0.1,
        7,
        0.07,
      );
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          y = 1.2 + i * 1.18,
          r = 0.43 - y * 0.016;
        b.box('#3b3050', 0.34 - i * 0.015, 0.13, 0.1, Math.sin(a) * r, y, Math.cos(a) * r, 0, [0, a, 0]);
      }
      for (const [y, a, l, r] of [
        [9.3, 0.5, 2.7, 0.15],
        [8.3, 3.4, 2.5, 0.14],
        [10.6, 2, 2.1, 0.11],
        [11.6, 5, 1.8, 0.1],
      ]) {
        bough(b, '#b9b0cd', 0, y, 0, a, l, r, 0.85);
      }
    },
  },
  {
    r: 0.62,
    top: 6.4,
    draw(b) {
      // thick, split in two
      roots(b, DARK, 0.62, 6, 0, 1.3);
      limb(
        b,
        '#765f82',
        [
          [0, -0.2, 0],
          [0.03, 1.8, 0],
          [0, 4.4, 0],
          [0, 6.3, 0],
        ],
        0.88,
        0.66,
        8,
        0.09,
      );
      for (const [s, a] of [
        [1, 0.2],
        [1, 3.3],
      ]) {
        const x = Math.cos(a) * s,
          z = Math.sin(a) * s;
        limb(
          b,
          '#806689',
          [
            [x * 0.2, 5.6, z * 0.2],
            [x * 1.1, 7.4, z * 1.1],
            [x * 1.3, 9.6, z * 0.9],
            [x * 2.1, 12, z * 1.8],
          ],
          0.46,
          0.13,
          6,
          0.07,
        );
        bough(b, '#725a7e', x * 1.1, 7.6, z * 1.1, a + 0.9, 2.9, 0.2);
        bough(b, '#725a7e', x * 1.3, 9.6, z, a - 1, 2.5, 0.15);
      }
      b.ball('#241a38', 0.34, 0, 3.6, 0.66, 0.05, 1.35, 9);
    },
  },
  {
    r: 0.55,
    top: 4.6,
    draw(b) {
      // broken off, splinters on top
      roots(b, DARK, 0.55, 5, 2);
      limb(
        b,
        '#785d74',
        [
          [0, -0.2, 0],
          [0, 2, 0],
          [0, 4.5, 0],
        ],
        0.76,
        0.6,
        8,
        0.08,
      );
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047,
          x = Math.cos(a) * 0.42,
          z = Math.sin(a) * 0.42;
        limb(
          b,
          i % 2 ? '#b98e6a' : '#785d74',
          [
            [x, 4.2, z],
            [x * 1.1, 4.9 + (i % 3) * 0.5, z * 1.1],
          ],
          0.22,
          0.03,
          4,
          0.05,
        );
      }
      bough(b, '#62496a', 0, 3.3, 0, 2, 2.2, 0.16);
    },
  },
];

// ---------- a crowd of the same thing. Only what is in front of the eyes and not lost in the fog is drawn
const mat = new Matrix4(),
  turnQ = new Quaternion(),
  at = V(),
  eye = V(),
  dir = V(),
  size = V();
function crowd(m, b, list, o: { cast?: boolean; reach?: number } = {}) {
  const n = list.length,
    one = b.mesh(mats.decor),
    all = new Float32Array(n * 16),
    buf = new InstancedBufferAttribute(new Float32Array(n * 16), 16);
  list.forEach((q, i) =>
    mat
      .compose(
        at.set(q.x, q.y || 0, q.z),
        turnQ.setFromAxisAngle(up, q.a || 0),
        size.set(q.s || 1, (q.s || 1) * (q.tall || 1), q.s || 1),
      )
      .toArray(all, i * 16),
  );
  buf.array.set(all);
  buf.setUsage(DynamicDrawUsage);
  const set = [one, ...one.children].map((q, i) => {
    const e = new InstancedMesh(q.geometry, q.material, n);
    e.instanceMatrix = buf;
    e.frustumCulled = false;
    e.castShadow = !i && !!o.cast;
    e.receiveShadow = !i;
    return e;
  });
  return { n, all, buf, set, reach: o.reach || 999 };
}
// The renderer asks a LOD before it draws what is in it, for every camera: a cheap place to leave out what the fog hides
function veil(m) {
  const o = new LOD() as LOD & { add2: (q: any) => void },
    still = [],
    crowds = [];
  let was = '';
  o.add2 = (q) => {
    if (q.set) {
      crowds.push(q);
      o.add(...q.set);
      return;
    }
    o.add(q);
    q.updateMatrixWorld();
    still.push({
      q,
      s: (q.boundingSphere || (q.geometry.computeBoundingSphere(), q.geometry.boundingSphere))
        .clone()
        .applyMatrix4(q.matrixWorld),
    });
  };
  o.update = (cam) => {
    cam.getWorldPosition(eye);
    const bake = eye.y < -400; // the shadow of the moon is drawn once for the whole forest
    const far = bake ? 1e9 : (G.scene.fog as THREE.Fog)?.far || 300;
    cam.getWorldDirection(dir);
    for (const { q, s } of still) {
      q.visible = q.scale.x > 0.02 && (bake || at.copy(s.center).sub(eye).dot(dir) < far + s.radius);
    }
    if (bake) {
      for (const c of crowds) {
        for (const q of c.set) {
          q.count = c.n;
        }
      }
      return;
    }
    const key =
        eye.toArray().map((v) => v.toFixed(2)) +
        '|' +
        dir.toArray().map((v) => v.toFixed(3)) +
        far.toFixed(0) +
        cam.projectionMatrix.elements[0].toFixed(2),
      wide = 1 / cam.projectionMatrix.elements[0];
    if (key == was) {
      for (const c of crowds) {
        for (const q of c.set) {
          q.count = c.k;
        }
      }
      return;
    }
    was = key;
    const flat = Math.hypot(dir.x, dir.z) || 1,
      fx = dir.x / flat,
      fz = dir.z / flat,
      steep = Math.abs(dir.y) > 0.55;
    for (const c of crowds) {
      let a = 0,
        z = c.n;
      const to = c.buf.array;
      for (let i = 0; i < c.n; i++) {
        const e = i * 16,
          x = c.all[e + 12] - eye.x,
          y = c.all[e + 14] - eye.z,
          deep = x * fx + y * fz,
          side = Math.abs(x * fz - y * fx),
          d = Math.hypot(x, y);
        const see =
          d < (G.low ? c.reach * 0.6 : c.reach) &&
          d < far * 1.5 + 4 &&
          (steep || d < 7 || (deep > -2 && deep < far + 3 && side < deep * wide + 7));
        to.set(c.all.subarray(e, e + 16), (see ? a++ : --z) * 16);
      }
      c.k = a;
      c.buf.needsUpdate = true;
      for (const q of c.set) {
        q.count = a;
      }
    }
  };
  m.root.add(o);
  return o;
}

// ---------- a giant tree of blocks: it stands on four roots you walk between, with a ring of boughs to run on above
function giant(P, m, name, x, z, h) {
  // a round trunk and a round platform on square legs
  const deck = round(x, z, 4.35),
    trunk = round(x, z, 2.25);
  const s = new Plan(name, {
    shape: where(
      (_, y) => y > 4.5,
      (px, py, pz) => (py < 6.5 ? deck(px, py, pz) : trunk(px, py, pz)),
    ),
  });
  for (let y = 0; y < 5; y++) {
    for (const i of [-3, 2]) {
      for (const k of [-3, 2]) {
        s.set(x + i, y, z + k, bark(x + i, y, z + k));
      }
    }
  }
  for (let i = -4; i < 4; i++) {
    for (let k = -4; k < 4; k++) {
      const e = Math.max(Math.abs(i + 0.5), Math.abs(k + 0.5)),
        n = Math.min(Math.abs(i + 0.5), Math.abs(k + 0.5));
      if ((e > 3 && n > 2) || e < 1) {
        continue;
      }
      s.set(x + i, 5, z + k, e > 3 ? MOSS[(i + k) & 1] : plank(i + 9, 0, k + 9));
    }
  }
  for (let y = 6; y <= h; y++) {
    for (let i = -2; i < 2; i++) {
      for (let k = -2; k < 2; k++) {
        if (i == -2 || i == 1 || k == -2 || k == 1) {
          if (y < h - 1 || hash(x, i * 7 + k * 3 + y) < 0.6) {
            s.set(x + i, y, z + k, bark(x + i, y, z + k));
          }
        }
      }
    }
  }
  tidy(s);
  P.push(s);
  (m.crowns ||= []).push({
    x,
    y: h - 1,
    z,
    r: 1.6,
    hold: [
      [x + 1, h - 2, z],
      [x - 2, h - 2, z],
      [x, h - 2, z + 1],
    ],
  });
}
function crown(b, c) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + c.x,
      l = 5 + (i % 3) * 1.1,
      o = [Math.cos(a) * c.r, Math.sin(a) * c.r];
    limb(
      b,
      BARK[i % 3],
      [
        [c.x + o[0], c.y - 1.5, c.z + o[1]],
        [c.x + o[0] * 1.15, c.y + 1, c.z + o[1] * 1.15],
      ],
      0.75,
      0.6,
      6,
      0.08,
    );
    bough(b, BARK[(i + 1) % 3], c.x + o[0] * 1.1, c.y + 0.7, c.z + o[1] * 1.1, a, l, 0.5, 0.6, 0.08);
  }
}
// a fallen trunk, low enough to jump over
function fallen(s, x, z, len) {
  for (let u = 0; u < len; u++) {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        let colour2;
        if (j == 1 && hash(3, u * 3 + k) < 0.45) {
          colour2 = MOSS[k & 1];
        } else if (u == 0 || u == len - 1) {
          colour2 = '#c79a72';
        } else {
          colour2 = bark(x + u, 9, z + k);
        }
        s.set(x + u, j, z + k, colour2);
      }
    }
  }
}

// ---------- the places
function camp(P) {
  const s = new Plan('camp');
  for (const [x, z, w, d] of [
    [-6, -2, 1, 4],
    [-2, 5, 4, 1],
    [-2, -7, 4, 1],
  ]) {
    box(s, x, 0, z, w, 1, d, (i, j, k) => WOOD[(i + k + 90) % 3]);
  }
  // a high tent, open at both ends
  const skin = (x, y, z) => {
    if (z == -3 || z == 2) {
      return '#ffe1a0';
    }
    if (z & 1) {
      return '#e0664f';
    }
    return '#cf5646';
  };
  box(s, 6, 0, -3, 1, 5, 6, skin);
  box(s, 11, 0, -3, 1, 5, 6, skin);
  box(s, 6, 5, -3, 6, 1, 6, skin);
  box(s, 8, 6, -3, 2, 1, 6, '#ffe1a0');
  P.push(s);
}
function camper(P) {
  const s = new Plan('camper'),
    X = -34,
    Z = -28;
  box(s, X, 0, Z, 12, 6, 5, (x, y, z) => {
    const i = x - X,
      k = z - Z,
      e = Number(i == 0 || i == 11) + Number(y == 0 || y == 5) + Number(k == 0 || k == 4);
    if (!e || (e > 1 && y == 5 && (i == 0 || i == 11))) {
      return null;
    }
    if (y == 0) {
      if (k == 0 || k == 4 || i == 0 || i == 11) {
        return '#4a4264';
      }
      return '#9a8aa8';
    }
    if (y == 5) {
      if ((i == 3 || i == 4) && k == 2) {
        return null;
      }
      return '#efe6d2';
    }
    if (y < 3) {
      return '#46b3a2';
    }
    if (hash(8, i * 7 + y + k * 31) < 0.08) {
      return '#b5653f';
    }
    return '#efe6d2';
  });
  for (const k of [Z, Z + 4]) {
    for (const i of [2, 3, 8, 9]) {
      if (k == Z || i > 4) {
        box(s, X + i, 3, k, 1, 1, 1, '#8ff0ff', { glass: 1 });
      }
    }
  }
  box(s, X, 3, Z + 1, 1, 1, 3, '#8ff0ff', { glass: 1 });
  // shut for good, and the nose
  box(s, X - 2, 0, Z, 2, 2, 5, (x, y, z) => {
    if (y == 1 && x == X - 2 && (z == Z || z == Z + 4)) {
      return null;
    }
    if (y) {
      return '#46b3a2';
    }
    return '#4a4264';
  });
  P.push(s);
}
function cabin(P) {
  const s = new Plan('cabin'),
    X = 16,
    Z = -37,
    W = 14,
    D = 12;
  for (let x = 0; x < W; x++) {
    for (let z = 0; z < D; z++) {
      const edge = x == 0 || z == 0 || x == W - 1 || z == D - 1,
        corner = (x == 0 || x == W - 1) && (z == 0 || z == D - 1);
      if (edge) {
        for (let y = 0; y < 4; y++) {
          s.set(X + x, y, Z + z, stone(X + x, y, Z + z));
        }
      }
      s.set(X + x, 4, Z + z, edge ? '#5f4a68' : plank(x, 4, z));
      if (edge) {
        for (let y = 5; y < 10; y++) {
          s.set(X + x, y, Z + z, corner ? '#7a4c3a' : log(x, y, z));
        }
      }
    }
  }
  // windows upstairs, warm behind the glass
  for (const [x, z, w, d] of [
    [2, D - 1, 2, 1],
    [10, D - 1, 2, 1],
    [3, 0, 2, 1],
    [W - 1, 7, 1, 2],
    [0, 8, 1, 2],
  ]) {
    box(s, X + x, 6, Z + z, w, 2, d, '#ffd98a', { glass: 1 });
  }
  // the roof, with a hole the storm made
  for (let k = -1; k <= D; k++) {
    for (let x = -1; x <= W; x++) {
      const q = Math.min(k + 1, D - k),
        y = 9 + q;
      if (q < 7 && !(x > 8 && x < 12 && k > 1 && k < 5)) {
        let colour3;
        if (q == 6) {
          colour3 = '#8c7bb0';
        } else if ((x + k) % 4 == 0) {
          colour3 = '#5a4a80';
        } else {
          colour3 = '#6b5a94';
        }
        s.set(X + x, y, Z + k, colour3);
        if (x == 0 || x == W - 1) {
          for (let j = 10; j < y; j++) {
            if (k >= 0 && k < D) {
              s.set(X + x, j, Z + k, log(x, j, k));
            }
          }
        }
      }
    }
  }
  box(s, X + 1, 5, Z + 9, 2, 12, 2, stone);
  cut(s, X + 1, 5, Z + 9, 2, 2, 1);
  // doors upstairs: the front one and the side one
  cut(s, X + 5, 5, Z + D - 1, 4, 5, 1);
  cut(s, X, 5, Z + 2, 1, 5, 4);
  box(s, X + 11, 5, Z + 4, 2, 1, 3, (x, y, z) => (z == Z + 4 ? '#efe6d2' : '#c65a6a'));
  box(s, X + 9, 5, Z + 1, 2, 1, 2, '#b57d52');
  // the porch, shut underneath, with wide stairs at both ends
  for (let x = 0; x < W; x++) {
    for (let k = 0; k < 4; k++) {
      s.set(X + x, 4, Z + D + k, plank(x, 1, k));
    }
  }
  box(s, X, 0, Z + D + 3, W, 4, 1, stone);
  for (const x of [0, W - 1]) {
    box(s, X + x, 0, Z + D, 1, 4, 3, stone);
  }
  for (const x of [0, 13]) {
    box(s, X + x, 5, Z + D + 3, 1, 5, 1, '#7a4c3a');
  }
  for (let x = 0; x < W; x++) {
    for (let k = 0; k < 4; k++) {
      if (hash(12, x * 5 + k) < 0.9) {
        s.set(X + x, 10, Z + D + k, x & 1 ? '#5a4a80' : '#6b5a94');
      }
    }
  }
  for (const x of [2, 3, 10, 11]) {
    s.set(X + x, 5, Z + D + 3, '#96603f', { a: 0.9 });
  }
  rise(s, X + W, 0, Z + D, 5, 4, 'w', 1, (i) => WOOD[i & 1], 9);
  rise(s, X - 5, 0, Z + D, 5, 4, 'e', 1, (i) => WOOD[i & 1], 9);
  // and up to the side door
  rise(s, X - 5, 0, Z + 2, 5, 4, 'e', 1, (i) => WOOD[i & 1], 9);
  tidy(s);
  P.push(s);
}
// the hill with the well in it, and the tunnel under it
function hill(P) {
  const s = new Plan('hill'),
    grass = ['#4c7565', '#44695e', '#558070'];
  for (let x = -7; x < 11; x++) {
    for (let z = -44; z < -28; z++) {
      const h = clamp(
        Math.floor(Math.min(x + 8, 14 - x, -28 - z) + (Math.min(x + 8, 14 - x) < 4 && -28 - z < 4 ? -1 : 0)),
        0,
        6,
      );
      for (let y = 0; y < h; y++) {
        let colour4;
        if (y == h - 1) {
          colour4 = grass[(x * 5 + z * 3 + 300) % 3];
        } else if (y == h - 2) {
          colour4 = '#6b5470';
        } else {
          colour4 = stone(x, y, z);
        }
        s.set(x, y, z, colour4);
      }
    }
  }
  box(s, 1, 6, -40, 6, 1, 6, (x, y, z) => ((x == 1 || x == 6) && (z == -40 || z == -35) ? null : stone(x, y, z)));
  cut(s, 2, 0, -39, 4, 7, 4);
  cut(s, -7, 0, -39, 10, 5, 4);
  cut(s, 2, 0, -36, 4, 5, 8);
  tidy(s);
  P.push(s);
}
function crypt(P) {
  const s = new Plan('crypt'),
    X = 33,
    Z = -7;
  box(s, X, 0, Z, 7, 7, 7, (x, y, z) => {
    const i = x - X,
      k = z - Z,
      e = i == 0 || i == 6 || k == 0 || k == 6;
    if (y < 5) {
      if (e) {
        if (y == 4) {
          return '#b3b8cc';
        }
        return stone(x, y, z);
      }
      return null;
    }
    if (y == 5) {
      if (i > 3 && i < 6 && k > 0 && k < 3) {
        return null;
      }
      return stone(x, y, z);
    }
    if (i > 0 && i < 6 && k == 3) {
      return '#b3b8cc';
    }
    return null;
  });
  cut(s, X, 0, Z + 1, 1, 5, 4);
  cut(s, X + 1, 0, Z + 6, 4, 5, 1);
  box(s, X + 3, 0, Z + 1, 3, 1, 2, '#b3b8cc');
  box(s, X, 0, Z + 7, 1, 5, 1, '#b3b8cc');
  box(s, X + 5, 0, Z + 7, 1, 5, 1, '#b3b8cc');
  box(s, X, 5, Z + 7, 6, 1, 1, stone);
  P.push(s);
}
function playground(P) {
  const s = new Plan('playground'),
    X = 23,
    Z = 23;
  for (const [i, k] of [
    [0, 0],
    [5, 0],
    [0, 5],
    [5, 5],
  ]) {
    box(s, X + i, 0, Z + k, 1, 5, 1, '#e0664f');
    box(s, X + i, 6, Z + k, 1, 5, 1, '#e0664f');
  }
  box(s, X, 5, Z, 6, 1, 6, (x, y, z) => ((x + z) & 1 ? '#e8b64a' : '#d9a23c'));
  for (let j = 0; j < 2; j++) {
    box(s, X + j, 11 + j, Z + j, 6 - j * 2, 1, 6 - j * 2, (x, y, z) => ((x + z) & 1 ? '#4a9fb5' : '#efe6d2'));
  }
  rise(s, X + 6, 0, Z, 6, 4, 'w', 1, (i) => (i & 1 ? '#4a9fb5' : '#3d8ba3'), 9);
  // two giant toy blocks by the edge
  box(s, 42, 0, 22, 2, 2, 2, '#9b6fd0');
  box(s, 42, 0, 24, 2, 2, 2, '#4a9fb5');
  box(s, 42, 2, 23, 2, 2, 2, '#e8b64a');
  tidy(s);
  P.push(s);
}
function tower(P) {
  const s = new Plan('tower'),
    X = -39,
    Z = 22,
    TOP = 11;
  for (const i of [0, 8]) {
    for (const k of [0, 8]) {
      box(s, X + i, 0, Z + k, 1, TOP + 6, 1, (x, y) => (y % 5 == 4 ? '#7a4c3a' : WOOD[y & 1]));
    }
  }
  for (const y of [5, TOP]) {
    box(s, X, y, Z, 9, 1, 9, (x, y, z) => plank(x, y, z));
  }
  // a wide ramp from the ground, another from floor to floor
  rise(s, X, 0, Z + 9, 6, 4, 'e', 1, (i) => WOOD[i & 1], 9);
  cut(s, X + 1, TOP, Z + 1, 6, 1, 4);
  rise(s, X + 1, 6, Z + 1, 6, 4, 'w', 1, (i) => WOOD[i & 1], 0);
  // the rail and the roof
  for (let i = 1; i < 8; i++) {
    for (const [a, b] of [
      [i, 0],
      [i, 8],
      [0, i],
      [8, i],
    ]) {
      if (i < 2 || i > 6) {
        s.set(X + a, TOP + 1, Z + b, '#96603f');
      }
    }
  }
  for (let q = 0; q < 4; q++) {
    for (let i = q - 1; i < 10 - q; i++) {
      for (let k = q - 1; k < 10 - q; k++) {
        if (Math.min(i - q + 1, 9 - q - i, k - q + 1, 9 - q - k) < 1 + (q > 2 ? 9 : 0)) {
          s.set(X + i, TOP + 6 + q, Z + k, (i + k) & 1 ? '#6b5a94' : '#5a4a80');
        }
      }
    }
  }
  tidy(s);
  P.push(s);
}
function bridges(P, b) {
  const s = new Plan('bridges');
  // dips: how far it hangs through
  const deck = (x0, x1, z, y, wide, dips, c) => {
    let was = y;
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0 + 1) / (x1 - x0 + 2),
        h = Math.round(y - Math.sin(t * Math.PI) * dips);
      for (let k = 0; k < wide; k++) {
        s.set(x, h, z + k, c(x, h, z + k));
        if (h != was) {
          s.set(h > was ? x : x - 1, Math.min(h, was), z + k, '#7a4c3a');
        }
      }
      was = h;
    }
  };
  deck(-17, -9, 19, 5, 4, 0, (x, y, z) => (x % 3 == 0 && z == 19 ? null : plank(x, 0, z))); // over the creek
  for (const z of [19.1, 22.9]) {
    b.rope('#cdb48a', 0.07, [-16, 7.4, z], [-9, 7.4, z], 0.5, 8);
    for (let x = -15; x < -9; x += 2) {
      const t = (x + 16) / 7;
      b.beam('#cdb48a', 0.04, [x, 7.4 - Math.sin(t * Math.PI) * 0.5, z], [x, 6, z], 0, 4);
    }
    for (const x of [-16, -9]) {
      b.cyl('#7a4c3a', 0.16, 0.2, 2, x, 7, z, 0.05, 7);
    }
  }
  deck(-21, -6, -39, 5, 4, 0, (x, y, z) => (hash(2, x * 3 + z) < 0.25 ? MOSS[z & 1] : bark(x, 8, z))); // a trunk from the tree by the camper to the hill
  deck(-30, -26, 22, 5, 4, 0, (x, y, z) => plank(x, 2, z));
  box(s, 22, 5, 18, 4, 1, 5, (x, y, z) => plank(x, 2, z)); // to the watch tower, to the playground
  P.push(s);
}
function rest(P) {
  const MOUNDS = [
    [14, -7, 2.6, 4],
    [-26, -9, 2.4, 3],
    [35, 16, 2.5, 4],
    [-18, 36, 2.6, 4],
    [-42, -42, 2.6, 4],
    [42, -29, 2.6, 4],
  ];
  // boulders: narrower towards the top, no corners
  const boulder =
    ([x, z, a, h]) =>
    (px, py, pz) =>
      Math.max(Math.hypot(px - x - 0.5, pz - z - 0.5) - a - 0.6 + 0.45 * py, py - h);
  const s = new Plan('logs'),
    r = new Plan('rocks', { shape: union(...MOUNDS.map(boulder)) });
  fallen(s, -32, 4, 8);
  fallen(s, 3, 31, 8);
  P.push(s);
  for (const [x, z, a, h] of MOUNDS) {
    for (let i = -3; i < 4; i++) {
      for (let k = -3; k < 4; k++) {
        for (let y = 0; y < h; y++) {
          if (Math.hypot(i, k) + y * 0.45 + hash(x + 50, i * 7 + k * 3) * 0.35 < a) {
            r.set(
              x + i,
              y,
              z + k,
              y == h - 1 || hash(z + 60, i + k * 9 + y) < 0.2 ? MOSS[(i + k) & 1] : stone(x + i, y, z + k),
            );
          }
        }
      }
    }
  }
  tidy(r);
  P.push(r);
}

// ---------- small made things, without blocks
// a lantern on a crooked post. a: the way its arm points. Its light is .6 under the top
function lantern(b, m, x, z, a = 0, h = 3.6, y = 0) {
  const ax = Math.cos(a),
    az = Math.sin(a),
    k = (h - 0.6) / 3.33;
  b.thing('horror_lantern', x + ax * 0.32 * k, y, z + az * 0.32 * k, -a, k);
  m.posts.push({ x, z, r: 0.18, h: y + h, y });
  return V(x + ax * 0.32 * k, y + h - 0.6, z + az * 0.32 * k);
}
function hang(b, x, y, z) {
  b.thing('horror_lantern_hung', x, y, z);
}
function grave(b, m, x, z, a, lean, kind) {
  b.thing('shared_grave' + (1 + (kind % 3)), x, 0, z, [lean * 0.4, a, lean * 0.3], 1, STONE[kind % 3]);
  m.posts.push({ x, z, r: 0.52, h: 1.55 });
}

const SPAWNS = [
  [-37, 0, 38.5],
  [-9, 0, 41],
  [14, 0, 41.5],
  [40, 0, 40],
  [40.5, 0, 17],
  [40.5, 0, -19],
  [37.5, 0, -41],
  [12.5, 0, -19],
  [-10, 0, -41.5],
  [-37, 0, -41],
  [-41, 0, -20],
  [-41.5, 0, 10],
  [-20, 0, 8],
  [18, 0, 4],
];
const CRATES = [
  [1, 0, -11],
  [-23, 0, -18],
  [26, 0, -19],
  [-10, 0, 12.5],
  [28.5, 0, 9.5],
  [13, 0, 26.5],
  [-28, 0, 15],
  [-0.5, 6, -35],
  [6, 0, 9.5],
  [-24, 0, 38],
  [41, 0, 27],
];
const POWER = [
  [24, 5, -29.5],
  [13, 0, -29],
  [3.5, 0, -37.5],
  [-32, 12, 28],
  [-29.5, 0, -20.5],
  [36.5, 0, -2.5],
  [26, 6, 26],
  [-24.5, 6, -41.5],
  [-4, 6, 17],
  [20, 6, 11],
  [7.5, 0, 36],
  [-27, 0, 8.5],
  [9, 0, -0.5],
  [7.5, 6, -21],
];
const THINGS = [
  [9, 0, 0.5],
  [-27.5, 0, -20.5],
  [27.3, 5, -28.8],
  [18, 0, -19],
  [-2, 0, -37.5],
  [37.6, 0, -1.7],
  [27, 0, 1],
  [21, 0, 30],
  [35, 0, 35],
  [10.7, 0, 13.6],
  [-36, 0, 27],
  [-36, 6, 28.5],
  [-34.5, 0, -3],
  [10, 0, 36],
  [-12, 0, 36],
  [-4, 0, -14],
  [-35, 0, -31],
  [8, 6, -38],
];
const PADS = [
  [-9, -5, 26],
  [16, -12.5, 26],
  [-34, 16, 27],
  [19, 25, 26],
];
const BUSH = [
  [-9, 7],
  [11, -10],
  [-24, -14],
  [31, -18],
  [-3, -25],
  [39, 10],
  [17, 29],
  [-30, 20],
  [-19, 29],
  [-39, -31],
  [5, 24],
  [34, -33],
  [-36, 11],
  [30, -12],
  [-22, 1],
];

export function match() {
  const m = newMap('forest', 44, 44, WAIT),
    P = [],
    g = new Batch(),
    r = rng(77),
    sets = [],
    local = () => {
      const b = new Batch();
      sets.push(b);
      return b;
    };
  Object.assign(m, { sky: SKY, hemi: HEMI, sea: null, without: ['lava'] });
  m.night = {
    top: '#070b1e',
    low: '#22305a',
    fog: [3, 34],
    sun: ['#a9c0ff', 0.8],
    hemi: ['#7f97e6', '#2c2348', 0.55],
    moon: [40, 62, 35],
  };
  const air = local();
  camp(P);
  camper(P);
  cabin(P);
  hill(P);
  crypt(P);
  playground(P);
  tower(P);
  giant(P, m, 'oak west', -25, -38, 13);
  giant(P, m, 'oak far west', -35, -3, 12);
  giant(P, m, 'oak creek', -21, 20, 13);
  giant(P, m, 'oak bridge', -4, 20, 14);
  giant(P, m, 'oak cabin', 6, -17, 12);
  giant(P, m, 'oak corn', 22, 14, 13);
  bridges(P, air);
  rest(P);
  m.plans = P;

  // ---------- where nothing may grow
  const full = new Set(),
    keep = [[0, 0, 7], [23, -20, 3.6], [-28.5, -20.5, 3.4], [-34.5, 26.5, 6.5], ...m.crowns.map((c) => [c.x, c.z, 5])];
  for (const p of P) {
    for (const q of p.cells.values()) {
      if (q.y < 9) {
        full.add(q.x + ',' + q.z);
      }
    }
  }
  for (const p of [...SPAWNS, ...CRATES, ...THINGS, ...POWER]) {
    if (p[1] < 2) {
      keep.push([p[0], p[2], 2]);
    }
  }
  for (const [x, z] of [...BUSH, ...PADS]) {
    keep.push([x, z, 2.1]);
  }
  const line = (x, z) => {
    let best = 99;
    for (const p of PATHS) {
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1],
          dx = p[i][0] - a,
          dz = p[i][1] - b,
          t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
        best = Math.min(best, Math.hypot(x - a - dx * t, z - b - dz * t));
      }
    }
    return best;
  };
  const room = (x, z, q) => {
    const n = Math.ceil(q);
    for (let u = -n; u <= n; u++) {
      for (let v = -n; v <= n; v++) {
        const i = Math.floor(x) + u,
          j = Math.floor(z) + v;
        if (full.has(i + ',' + j) && Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - z, 0, z - j - 1)) < q) {
          return false;
        }
      }
    }
    return Math.abs(x - creek(z)) > WET + 0.4 && !keep.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + 0.4);
  };
  const open = (x, z) =>
    (x > 23 && x < 41.5 && z > -10 && z < 9) ||
    (x > 7 && x < 18 && z > 10 && z < 19 && room(x, z, 0.5)) ||
    (x > 21 && z > 21 && x < 41 && z < 40);

  // ---------- graves, corn, swings, lanterns
  const gr = local(),
    pl = local(),
    cb = local(),
    cv = local(),
    tw = local(),
    fi = local(),
    we = local(),
    lamps = [];
  const lamp = (v, c = LIGHT, k?) => {
    v.c = c;
    if (k) {
      v.k = k;
    }
    lamps.push(v);
    return v;
  };
  [
    [24.5, -6.5],
    [29, -7],
    [25, 5],
    [29.5, 5.5],
    [34, 5],
    [38.5, 5.5],
    [27, 9.8],
    [36, 10],
    [24, -15],
  ].forEach(([x, z], i) => grave(gr, m, x, z, (hash(3, i) - 0.5) * 0.7, (hash(5, i) - 0.5) * 0.42, i));
  for (const [x, z, n, a] of [
    [24, -9, 5, 0],
    [32, 9.2, 6, 0],
    [24, -7, 4, Math.PI / 2],
    [41, -6, 7, Math.PI / 2],
    [24, 4, 4, Math.PI / 2],
  ]) {
    for (let i = 0; i < n * 2; i++) {
      const u = i * 0.55,
        px = x + Math.cos(a) * u,
        pz = z + Math.sin(a) * u,
        l = (hash(i, x + z * 50 + 999) - 0.5) * 0.25;
      gr.beam('#4a4264', 0.05, [px, 0, pz], [px + l, 1.25, pz + l * 0.6], 0.025, 4);
      gr.cyl('#4a4264', 0.01, 0.1, 0.22, px + l, 1.36, pz + l * 0.6, 0.02, 4);
      if (i) {
        gr.beam('#4a4264', 0.035, [px - Math.cos(a) * 0.55, 0.85, pz - Math.sin(a) * 0.55], [px, 0.85, pz], 0.02, 4);
      }
    }
  }
  lamp(lantern(gr, m, 30.8, 1.6, 2.6), '#9dffcf');
  lamp(lantern(cb, m, 31.5, -28, 2.2));
  // upstairs under the porch roof, and one in the cellar
  for (const [x, y, z] of [
    [23, 10, -23.6],
    [22.5, 9, -31],
  ]) {
    hang(cb, x, y, z);
    lamp(V(x, y - 0.53, z));
  }
  hang(we, 3.5, 5, -36.2);
  lamp(V(3.5, 4.47, -36.2), GLOW);
  lamp(lantern(air, m, -7, 16.6, -2.2, 3.2, 6));
  lamp(lantern(air, m, -18.7, 23.4, 1, 3.2, 6));
  lamp(lantern(tw, m, -29.2, 32, 3.6));
  lamp(lantern(pl, m, 30, 28.6, 0.8, 4.6), '#ffe08a');
  // the well: two posts, a roof, a bucket
  for (const x of [1.5, 6.5]) {
    we.box('#7a4c3a', 0.3, 3.4, 0.3, x, 8.2, -37.5, 0.05);
  }
  for (const s of [-1, 1]) {
    we.box('#6b5a94', 6.6, 0.2, 2.4, 4, 10.1, -37.5 + s * 0.95, 0.06, [s * 0.6, 0, 0]);
  }
  we.beam('#96603f', 0.17, [1.5, 8.7, -37.5], [6.5, 8.7, -37.5], 0.04, 7);
  we.beam('#cdb48a', 0.04, [4, 8.6, -37.5], [4, 7.4, -37.5], 0, 4);
  we.cyl('#96603f', 0.36, 0.28, 0.6, 4, 7.1, -37.5, 0.05, 9);
  we.cyl('#4a4264', 0.375, 0.36, 0.09, 4, 7.28, -37.5, 0, 9);
  // the camper: wheels, bumper, lamps, an awning that has seen better days
  for (const x of [-33.2, -24.8]) {
    for (const z of [-28.05, -22.95]) {
      const flat = x < -28 && z > -25 ? 0.8 : 1;
      cv.thing('shared_wheel', x, 0.85 * flat, z, Math.PI / 2, 1.06);
    }
  }
  cv.box('#cfc6dd', 0.3, 0.35, 5.4, -36.15, 0.55, -25.5, 0.05);
  for (const z of [-27.3, -23.7]) {
    cv.cyl('#cfc6dd', 0.44, 0.44, 0.3, -36.1, 1.35, z, 0.05, 12, [0, 0, Math.PI / 2]);
    if (z < -25) {
      cv.cyl('#4a4264', 0.3, 0.3, 0.34, -36.12, 1.35, z, 0, 10, [0, 0, Math.PI / 2]);
    }
  }
  lamp(V(-36.5, 1.35, -23.7), '#fff0b0');
  for (let i = 0; i < 4; i++) {
    cv.box('#4a4264', 0.12, 0.8, 0.14, -36.05, 1.2, -26.4 + i * 0.6, 0.02);
  }
  cv.box('#e0664f', 11.9, 0.34, 0.06, -28, 2.95, -22.97, 0);
  cv.box('#e0664f', 11.9, 0.34, 0.06, -28, 2.95, -28.03, 0);
  for (let i = 0; i < 6; i++) {
    cv.box(i & 1 ? '#efe6d2' : '#e0664f', 1, 0.1, 3, -31.5 + i, 4.25 - i * 0.07, -21.5, 0.03, [0.28, 0, -0.07]);
  }
  for (const [x, h] of [
    [-31.9, 3.9],
    [-26.1, 3.4],
  ]) {
    cv.beam('#cfc6dd', 0.07, [x, 0, -20.2], [x, h, -20.2], 0.03, 6);
  }
  for (const z of [-27.4, -23.6]) {
    cv.beam('#4a4264', 0.06, [-32.5, 6.3, z], [-24.5, 6.3, z], 0.03, 5);
  }
  for (let x = -32; x < -24; x += 1.9) {
    cv.beam('#4a4264', 0.05, [x, 6.3, -27.4], [x, 6.3, -23.6], 0.03, 5);
  }
  cv.box('#96603f', 2, 1, 1.3, -26.3, 6.85, -25.4, 0.05, 0.2);
  cv.box('#c65a6a', 1.4, 0.7, 1, -28.6, 6.7, -25.8, 0.05, -0.3);
  // the fire
  fi.thing('extra_fire_logs', 0, 0, 0, 0, 1.6);
  lamp(V(0, 1, 0), '#ff9a3c', 'fire');
  m.posts.push({ x: 0, z: 0, r: 1, h: 0.7 });
  // the searchlight hangs on the tower, the swing in its frame
  for (const x of [32.6, 37.4]) {
    for (const s of [-1, 1]) {
      pl.beam('#4a9fb5', 0.13, [x, 0, 34.5 + s * 1.5], [x, 5, 34.5], 0.05, 7);
    }
  }
  for (const x of [32.6, 37.4]) {
    m.posts.push({ x, z: 34.5, r: 0.4, h: 3 });
  }
  pl.beam('#e0664f', 0.13, [32.3, 5, 34.5], [37.7, 5, 34.5], 0.05, 7);
  pl.cyl('#4a4264', 0.2, 0.3, 0.5, 33.5, 0.25, 27.5, 0.04, 9);
  m.posts.push({ x: 33.5, z: 27.5, r: 1.75, h: 0.55 });
  // stalks around the scarecrow
  const corn = [];
  for (let x = 7.6; x < 17.4; x += 1.25) {
    for (let z = 10.6; z < 19; z += 1.2) {
      const px = x + (r() - 0.5) * 0.5,
        pz = z + (r() - 0.5) * 0.5;
      if (
        Math.hypot(px - 12.5, pz - 14.5) > 1.7 &&
        line(px, pz) > 1.2 &&
        !full.has(Math.floor(px) + ',' + Math.floor(pz)) &&
        r() < 0.9
      ) {
        corn.push({ x: px, z: pz, a: r() * 6.3, s: 0.9 + r() * 0.3 });
      }
    }
  }
  m.posts.push({ x: 12.5, z: 14.5, r: 0.25, h: 3.2 });

  // ---------- the trees, then mushrooms to climb on, then what grows below
  const trees = KINDS.map(() => []),
    all = [],
    shelves = [];
  for (let i = 0; i < 20000 && all.length < 190; i++) {
    const x = r() * 85 - 42.5,
      z = r() * 85 - 42.5;
    const h = r();
    let k;
    if (h < 0.34) {
      k = 0;
    } else if (h < 0.66) {
      k = 1;
    } else if (h < 0.87) {
      k = 2;
    } else {
      k = 3;
    }
    const s = 0.88 + r() * 0.34,
      w = KINDS[k].r * s;

    if (open(x, z) || line(x, z) < 2.5 + w || Math.max(Math.abs(x), Math.abs(z)) + w > 41 || !room(x, z, w + 3)) {
      continue;
    }
    if (
      all.some((t) => Math.hypot(t.x - x, t.z - z) < w + KINDS[t.k].r * t.s + 3) ||
      m.posts.some((t) => Math.hypot(t.x - x, t.z - z) < w + t.r + 3)
    ) {
      continue;
    }
    const t = { x, z, a: r() * 6.283, s, k };
    all.push(t);
    trees[k].push(t);
  }
  for (const t of all) {
    m.posts.push({ x: t.x, z: t.z, r: KINDS[t.k].r * t.s, h: KINDS[t.k].top * t.s });
  }
  all.forEach((t, i) => {
    if (i % 4 || t.k == 3 || line(t.x, t.z) < 4.6) {
      return;
    }
    let a = r() * 6.283;
    for (const y of t.k == 2 ? [3.42] : [3.42, 6.7]) {
      const d = KINDS[t.k].r * t.s + 0.55,
        x = t.x + Math.cos(a) * d,
        z = t.z + Math.sin(a) * d;
      shelves.push({ x, y, z, a: -a, s: 1 });
      m.posts.push({ x, z, r: 0.95, y: y - 0.3, h: y });
      a += 2.4;
    }
  });
  // and outside, where nobody gets to
  for (let i = 0; i < 130; i++) {
    const a = i * 2.39996,
      q = 48 + r() * 16,
      k = i % 3,
      x = clamp(Math.cos(a) * q * 1.3, -62, 62),
      z = clamp(Math.sin(a) * q * 1.3, -62, 62);
    if (Math.max(Math.abs(x), Math.abs(z)) > 46.5) {
      trees[k].push({ x, z, a: r() * 6, s: 1 + r() * 0.4 });
    }
  }
  const grass = [],
    fern = [],
    caps = [],
    thin = [];
  for (let i = 0; i < 3000 && thin.length < 150; i++) {
    const x = r() * 84 - 42,
      z = r() * 84 - 42;
    if (
      !open(x, z) &&
      line(x, z) > 3 &&
      room(x, z, 1) &&
      !m.posts.some((t) => Math.hypot(t.x - x, t.z - z) < 1.6) &&
      !thin.some((t) => Math.hypot(t.x - x, t.z - z) < 3)
    ) {
      thin.push({ x, z, a: r() * 6.3, s: 0.7 + r() * 0.6 });
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = r() * 92 - 46,
      z = r() * 92 - 46;
    if (
      line(x, z) > 1.3 &&
      Math.hypot(x, z) > 4 &&
      Math.abs(x - creek(z)) > WET + 0.2 &&
      !full.has(Math.floor(x) + ',' + Math.floor(z)) &&
      !(x > 31 && x < 39 && z > 31 && z < 39)
    ) {
      (i % 7 ? grass : fern).push({ x, z, a: r() * 6.3, s: 0.7 + r() * 0.7 });
    }
  }
  for (let i = 0; i < 120; i++) {
    const t = all[(i * 7) % all.length],
      a = r() * 6.3,
      d = 1.3 + r() * 0.8;
    if (!full.has(Math.floor(t.x + Math.cos(a) * d) + ',' + Math.floor(t.z + Math.sin(a) * d))) {
      caps.push({ x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d, a, s: 0.6 + r() * 0.8 });
    }
  }

  // ---------- ground: leaves, moss, paths, the creek
  land(g, 84, 84, LAND);
  for (let i = 0; i < 90; i++) {
    const q = 1.4 + r() * 3.4;
    g.cyl(
      ['#48705f', '#375450', '#52604f', '#5a5263'][i % 4],
      q,
      q,
      0.02,
      r() * 88 - 44,
      0.012 + i * 0.0003,
      r() * 88 - 44,
      0,
      9,
    );
  }
  let n = 0;
  for (const p of PATHS) {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        l = Math.hypot(p[i][0] - a, p[i][1] - b);
      for (let u = 0; u < l; u += 1.1) {
        const x = a + ((p[i][0] - a) * u) / l,
          z = b + ((p[i][1] - b) * u) / l,
          q = 1.1 + r() * 0.45;
        g.cyl(
          ['#8a7568', '#7f6b62', '#94806f'][n++ % 3],
          q,
          q,
          0.02,
          x + (r() - 0.5) * 0.5,
          0.05 + (n % 40) * 0.0005,
          z + (r() - 0.5) * 0.5,
          0,
          8,
        );
      }
    }
  }
  g.cyl('#7f6b62', 5.2, 5.2, 0.02, 0, 0.072, 0, 0, 18);
  g.cyl('#5a4a52', 1.7, 1.7, 0.02, 0, 0.085, 0, 0, 14);
  g.box('#c9b48a', 7, 0.05, 6.6, 35, 0.075, 35, 0);
  for (let z = -84; z < 84; z++) {
    const x = creek(z + 0.5),
      on = Math.abs(z) < 46;
    g.box('#5a5263', WET * 2 + 1.3, 0.02, 1.02, x, 0.1, z + 0.5, 0);
    g.box('#2f5f8c', WET * 2, 0.02, 1.02, x, 0.112, z + 0.5, 0);
    if (on && z % 2 == 0) {
      g.box(z % 3 ? '#4f86b5' : '#9fc6ea', 0.7 + r() * 1.6, 0.02, 0.13, x + (r() - 0.5) * 3.4, 0.125, z + 0.5, 0);
    }
  }
  for (const [z, d] of [
    [-13, 0],
    [-12.4, 1],
    [30, 0],
    [12, 0],
  ]) {
    for (let i = -2; i < 3; i++) {
      fi.cyl(STONE[(i + 3) % 3], 0.5, 0.6, 0.3, creek(z) + i * 1.25, 0.12, z + Math.sin(i * 2 + d) * 0.5, 0.05, 7);
    }
  }
  m.root.add(g.mesh(mats.ground));
  for (const [x, z, h] of PADS) {
    pad(air, m, x, 0, z, h);
  }

  // ---------- crowds
  const hide = veil(m),
    herd = (draw, list, o) => {
      const b = new Batch();
      draw(b);
      const c = crowd(m, b, list, o);
      hide.add2(c);
      return c;
    };
  KINDS.forEach((k, i) => herd(k.draw, trees[i], { cast: 1 }));
  herd(
    (b) => {
      b.cyl('#c9844f', 0.35, 1, 0.34, 0, -0.17, 0, 0.06, 12);
      b.cyl(GLOW, 0.96, 0.9, 0.07, 0, -0.37, 0, 0, 12);
      for (const [x, z, q] of [
        [0.4, 0.3, 0.17],
        [-0.3, 0.45, 0.13],
        [0, -0.45, 0.2],
        [0.5, -0.25, 0.1],
      ]) {
        b.ball('#ffe3b0', q, x, -0.02, z, 0, 0.35, 7);
      }
    },
    shelves,
    { cast: 1 },
  );
  const blade = (b, c, a, l, w, h, _bend?) => {
    const x = Math.cos(a),
      z = Math.sin(a),
      q = new BufferGeometry(),
      e = [
        [0.15, 0, w],
        [0.15 + l * 0.4, h * 0.62, w * 0.9],
        [0.15 + l, h, 0],
      ],
      p = [];
    for (const [d, y, s] of e) {
      p.push(x * d - z * s, y, z * d + x * s, x * d + z * s, y, z * d - x * s);
    }
    q.setAttribute('position', new Float32BufferAttribute(p, 3));
    q.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]);
    q.setAttribute(
      'normal',
      new Float32BufferAttribute(
        e.flatMap(() => [x * 0.3, 0.95, z * 0.3, x * 0.3, 0.95, z * 0.3]),
        3,
      ),
    );
    b.add(q, c, b.at(0, 0, 0));
  };
  herd(
    (b) => {
      for (let i = 0; i < 7; i++) {
        blade(b, ['#5f9a80', '#4f8672', '#73ad8d'][i % 3], i * 0.9, 0.25 + (i % 3) * 0.12, 0.07, 0.55 + (i % 4) * 0.12);
      }
    },
    grass,
    { reach: 30 },
  );
  herd(
    (b) => {
      for (let i = 0; i < 8; i++) {
        blade(b, i & 1 ? '#568f74' : '#467c68', i * 0.785, 1, 0.17, 0.8 + (i % 3) * 0.15);
      }
    },
    fern,
    { reach: 34 },
  );
  herd((b) => b.thing('extra_toadstool', 0, 0, 0, 0, 0.95, '#e0664f'), caps, { reach: 30 });
  herd(
    (b) => {
      limb(
        b,
        '#5f4c68',
        [
          [0, -0.1, 0],
          [0.12, 2.2, 0],
          [-0.05, 4.4, 0.08],
          [0.2, 6.4, 0.1],
        ],
        0.13,
        0.04,
        5,
        0.04,
      );
      for (const [y, a] of [
        [2.9, 1],
        [4.1, 3.8],
        [5.2, 5.6],
      ]) {
        bough(b, '#5f4c68', 0, y, 0, a, 1.5, 0.07, 0.8, 0.03);
      }
    },
    thin,
    { reach: 44 },
  );
  // bushes are rings of leaves with room inside: you can look out between them
  herd(
    (b) => b.thing('shared_bush', 0, 0, 0),
    BUSH.map(([x, z], i) => ({ x, z, a: i * 1.3 })),
    { cast: 1 },
  );
  herd(
    (b) => {
      limb(
        b,
        '#b7a25e',
        [
          [0, 0, 0],
          [0.04, 1.5, 0],
          [0, 3.1, 0.05],
        ],
        0.08,
        0.04,
        5,
        0.03,
      );
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          y = 0.5 + i * 0.36,
          x = Math.cos(a),
          z = Math.sin(a);
        limb(
          b,
          i % 2 ? '#a3a055' : '#8b9450',
          [
            [0, y, 0],
            [x * 0.4, y + 0.4, z * 0.4],
            [x * 0.85, y + 0.12, z * 0.85],
          ],
          0.11,
          0.02,
          3,
          0.025,
        );
      }
      b.ball('#e8b64a', 0.15, 0.12, 1.75, 0, 0.03, 1.8, 7);
    },
    corn,
    { cast: 1 },
  );

  // ---------- crowns and trappings go when the blocks go that carry them
  const loose = (b, hold) => {
    const o = b.mesh(mats.decor, true);
    o.geometry.computeBoundingSphere();
    const c = o.geometry.boundingSphere.center.clone();
    for (const q of [o, ...o.children]) {
      q.geometry.translate(-c.x, -c.y, -c.z);
    }
    o.position.copy(c);
    hide.add2(o);
    return { obj: o, on: true, want: true, still: 1, hold };
  };
  const signs = m.crowns.map((c) => {
    const b = new Batch();
    crown(b, c);
    return loose(b, c.hold);
  });
  for (const [b, hold] of [
    [
      cv,
      [
        [-34, 2, -24],
        [-29, 5, -26],
      ],
    ],
    [
      we,
      [
        [1, 6, -38],
        [6, 6, -38],
      ],
    ],
  ] as [any, number[][]][]) {
    sets.splice(sets.indexOf(b), 1);
    signs.push(loose(b, hold));
  }
  for (const b of sets) {
    hide.add2(b.mesh(mats.decor, true));
  }
  m.after = () => {
    for (const s of signs) {
      s.hold = s.hold.map((h) => blockAt(m, ...(h as [number, number, number]))).filter((i) => i >= 0);
      m.signs.push(s);
    }
    for (const q of m.builds) {
      const e = q.mesh;
      m.root.remove(e);
      hide.add(e);
    }
  };

  moon(m, r);
  Object.assign(m, { lamps });
  scares(m, all, lamps, hide);
  m.spawns = SPAWNS.map((p) => spot(...(p as [number, number, number, number?])));
  m.crates = CRATES.map((p) => V(...p));
  m.things = THINGS.map((p) => V(...p));
  m.spots = { banana: V(0, 0, -3.5), power: POWER.map((p) => V(...p)) };
  m.lairs = [V(35.5, 0, -2.5), V(-35, 0, -2.5), V(1, 0, 27.5)];
  m.hides = [
    ...BUSH.map(([x, z]) => ({ p: V(x, 0, z), r: 1.3, k: 'bush' })),
    ...[
      [9.5, 16],
      [15.5, 12],
      [15, 17],
    ].map(([x, z]) => ({ p: V(x, 0, z), r: 1.3, k: 'corn' })),
    ...[
      [26, 5, -27],
      [19, 5, -33],
    ].map((p) => ({ p: V(...p), r: 1, k: 'shed' })),
    ...[
      [-27, 7],
      [8.5, 34],
    ].map(([x, z]) => ({ p: V(x, 0, z), r: 1.5, k: 'log' })),
    ...[
      [-25, -38],
      [-35, -3],
      [-21, 20],
      [-4, 20],
      [6, -17],
      [22, 14],
    ].map(([x, z]) => ({ p: V(x, 0, z), r: 1.3, k: 'tree' })),
    { p: V(38.3, 0, -3), r: 1.2, k: 'shed' },
    { p: V(9, 0, 0), r: 1.6, k: 'tent' },
  ];
  return m;
}

// ---------- the sky: stars, a fat moon with a halo, two rags of cloud in front of it. Nothing of it is fogged
function moon(m, r) {
  const face = new MeshBasicMaterial({ vertexColors: true, fog: false }),
    soft = new MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    dots = new PointsMaterial({ color: '#cfdcff', size: 1.8, sizeAttenuation: false, fog: false });
  const p = [];
  for (let i = 0; i < 420; i++) {
    const a = r() * 6.283,
      h = 0.12 + r() * 0.88,
      q = Math.sqrt(1 - h * h);
    p.push(Math.cos(a) * q * 330, h * 330, Math.sin(a) * q * 330);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  const s = new Points(g, dots);
  s.frustumCulled = false;
  const b = new Batch(),
    o = new Group(),
    R = 31;
  b.cyl('#ffefb8', R, R, 1, 0, 0, 0, 0, 48, [Math.PI / 2, 0, 0]);
  for (const [x, y, q] of [
    [-11, 9, 6],
    [8, 14, 4],
    [12, -6, 7],
    [-7, -13, 4.5],
    [-19, -3, 3],
    [2, 1, 2.6],
  ]) {
    b.cyl('#ecd894', q, q, 0.4, x, y, 0.6, 0, 20, [Math.PI / 2, 0, 0]);
    b.cyl('#e0c87c', q * 0.8, q * 0.8, 0.4, x + q * 0.12, y + q * 0.12, 0.8, 0, 18, [Math.PI / 2, 0, 0]);
  }
  const h = disc(
      [
        [R * 0.9, '#56618f'],
        [R * 1.45, '#2b3566'],
        [R * 2.1, '#111a3c'],
        [R * 3.1, '#000000'],
      ],
      48,
    ),
    halo = new Mesh(h, soft);
  halo.position.z = -2;
  const c = new Batch();
  for (const [x, y, w] of [
    [-20, -9, 1],
    [17, 7, 0.7],
  ]) {
    for (const [a, k, q] of [
      [-13, 0, 5],
      [-5, 1.5, 7],
      [5, 0.6, 6.4],
      [14, -0.4, 4.6],
      [22, -0.8, 2.8],
    ]) {
      c.ball('#26346a', q * w, x + a * w, y + k, 6, 0, 0.36, 12);
    }
  }
  const wisps = c.mesh(face);
  o.add(b.mesh(face), halo, wisps);
  o.position.set(185, 150, 160);
  o.lookAt(0, 0, 0);
  o.traverse((q) => {
    q.frustumCulled = false;
    q.receiveShadow = false;
  });
  m.root.add(s, o);
  m.own = [face, soft, dots];
  m.wisps = wisps;
}
// flat rings of colour that run into each other, facing +z
function disc(rings, seg = 24) {
  const p = [0, 0, 0],
    c = [],
    ix = [],
    k = new Batch().box(rings[0][1], 1, 1, 1, 0, 0, 0, 0).c;
  c.push(k[0], k[1], k[2]);
  rings.forEach(([q, col], j) => {
    const [a, b, d] = new Batch().box(col, 1, 1, 1, 0, 0, 0, 0).c;
    for (let i = 0; i < seg; i++) {
      const t = (i / seg) * 6.2832,
        n = (i + 1) % seg,
        o = 1 + j * seg;
      p.push(Math.cos(t) * q, Math.sin(t) * q, 0);
      c.push(a, b, d);
      if (j) {
        ix.push(o - seg + i, o + i, o + n, o - seg + i, o + n, o - seg + n);
      } else {
        ix.push(0, o + i, o + n);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
  g.setAttribute(
    'normal',
    new Float32BufferAttribute(
      p.map((_, i) => (i % 3 == 2 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(ix);
  return g;
}

// ---------- what moves: mist, lights, the swing, and everything that gives you a start. Only looks
function scares(m, trees, lamps, _hide) {
  const r = rng(5),
    glow = new MeshBasicMaterial({ vertexColors: true }),
    shine = new MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    pool = shine.clone();
  const mist = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { uT: TIME, low: U.low, far: { value: 40 } },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,far;uniform vec3 low;varying vec3 vW;void main(){vec2 p=vW.xz*.16;float t=uT*.12,a=sin(p.x+t+sin(p.y*1.3-t)*1.2)+sin(p.y*1.1-t*.7+sin(p.x*.8+t)*1.4);
      float d=distance(vW,cameraPosition),k=(smoothstep(-.2,.9,a)*.2+smoothstep(.6,1.5,a)*.16)*smoothstep(1.5,7.,d)*(1.-smoothstep(far*.5,far*.95,d));gl_FragColor=vec4(low*1.35+.02,k);\n#include <colorspace_fragment>\n}`,
  });
  const fog = new Mesh(new PlaneGeometry(104, 104), mist);
  fog.rotation.x = -Math.PI / 2;
  fog.position.y = 0.8;
  fog.renderOrder = 3;
  m.root.add(fog);
  const dots = new PointsMaterial({ color: '#b9ff9a', size: 0.16, transparent: true, depthWrite: false }),
    q = [];
  for (let i = 0; i < 110; i++) {
    q.push(r() * 84 - 42, 0.6 + r() * 4, r() * 84 - 42);
  }
  const fg = new BufferGeometry();
  fg.setAttribute('position', new Float32BufferAttribute(q, 3));
  const fly = new Points(fg, dots);
  m.root.add(fly);
  m.own.push(glow, shine, pool, mist, dots);

  // The light of the lamps in a normal match. Horror draws its own, with lamps that go out
  const own = new Group(),
    bulbs = new Batch(),
    W = (x, y, z) => {
      let top = 0;
      for (const p of m.plans) {
        for (const c of p.cells.values()) {
          if (c.x == Math.floor(x) && c.z == Math.floor(z) && c.y + 1 < y && c.y + 1 > top) {
            top = c.y + 1;
          }
        }
      }
      return top;
    };
  const pools = new BufferGeometry(),
    pp = [],
    pc = [],
    pi = [];
  for (const l of lamps) {
    if (l.k != 'fire') {
      bulbs.ball(l.c, 0.19, l.x, l.y, l.z, 0, 1.25, 8);
    }
    const q = l.k == 'fire' ? 9 : 4.6,
      e = new Batch().box(l.c, 1, 1, 1, 0, 0, 0, 0).c,
      s = (k) =>
        '#' +
        [0, 1, 2]
          .map((i) =>
            Math.round(255 * Math.sqrt(e[i]) * k)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
      g = disc(
        [
          [q * 0.2, s(0.5)],
          [q * 0.55, s(0.28)],
          [q, '#000000'],
        ],
        20,
      ),
      o = pp.length / 3,
      a = g.attributes.position,
      y = W(l.x, l.y, l.z) + 0.14;
    for (let i = 0; i < a.count; i++) {
      pp.push(l.x + a.getX(i), y, l.z - a.getY(i));
    }
    pc.push(...g.attributes.color.array);
    for (const i of g.index.array) {
      pi.push(o + i);
    }
  }
  pools.setAttribute('position', new Float32BufferAttribute(pp, 3));
  pools.setAttribute('color', new Float32BufferAttribute(pc, 3));
  pools.setIndex(pi);
  const spill = new Mesh(pools, pool);
  spill.renderOrder = 2;
  own.add(bulbs.mesh(glow), spill);
  m.root.add(own);
  // the fire
  const flames = [new Group()],
    blaze = thing('extra_flame', '', false);
  blaze.scale.setScalar(2.1);
  flames[0].add(blaze);
  flames[0].position.y = 0.25;
  m.root.add(flames[0]);

  // the searchlight turns by the clock of the match
  const head = new Group(),
    hb = new Batch();
  hb.cyl('#4a4264', 0.62, 0.5, 1.1, 0, 0, -0.1, 0.06, 12, [Math.PI / 2, 0, 0]);
  hb.cyl('#cfc6dd', 0.7, 0.7, 0.16, 0, 0, 0.48, 0.04, 14, [Math.PI / 2, 0, 0]);
  hb.box('#4a4264', 1.7, 0.14, 0.3, 0, -0.85, 0, 0.04);
  for (const x of [-0.8, 0.8]) {
    hb.box('#4a4264', 0.12, 1, 0.3, x, -0.4, 0, 0.04);
  }
  const lens = new Batch().cyl('#fff6d0', 0.56, 0.56, 0.06, 0, 0, 0.55, 0, 14, [Math.PI / 2, 0, 0]).mesh(glow),
    LONG = 38,
    ray = new BufferGeometry(),
    rp = [],
    rc = [],
    ri = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.2832,
      n = ((i + 1) % 20) * 2;
    rp.push(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.6, Math.cos(a) * 4.2, Math.sin(a) * 4.2, LONG);
    rc.push(0.2, 0.19, 0.13, 0, 0, 0);
    ri.push(i * 2, i * 2 + 1, n, n, i * 2 + 1, n + 1);
  }
  ray.setAttribute('position', new Float32BufferAttribute(rp, 3));
  ray.setAttribute('color', new Float32BufferAttribute(rc, 3));
  ray.setIndex(ri);
  const beam = new Mesh(ray, shine);
  shine.side = 2;
  beam.renderOrder = 6;
  head.add(hb.mesh(mats.decor), lens, beam);
  head.position.set(-34.5, 15.6, 26.5);
  m.root.add(head);

  // playground: one swing goes by itself, the other hangs. And the roundabout is never quite still
  const seat = (x) => {
      const o = thing('extra_swing_seat', '', false);
      o.position.set(x, 4.95, 34.5);
      m.root.add(o);
      return o;
    },
    swing = seat(34),
    still = seat(36);
  const round = thing('extra_roundabout', '', false);
  round.position.set(33.5, 0, 27.5);
  m.root.add(round);
  // the front door of the cabin
  const db = new Batch();
  db.box('#a04f45', 1.9, 3.7, 0.16, 0.95, 1.85, 0, 0.05);
  for (const y of [0.8, 2.9]) {
    db.box('#7a3a38', 1.7, 0.22, 0.06, 0.95, y, 0.1, 0);
  }
  db.box('#7a3a38', 0.22, 2.6, 0.06, 0.95, 1.85, 0.1, 0, [0, 0, 0.62]);
  db.ball('#e8b64a', 0.11, 1.66, 1.8, 0.16, 0.03);
  const door = db.mesh(mats.decor, true);
  door.position.set(21.02, 5, -25.9);
  m.root.add(door);
  // the scarecrow: a sack for a head, a grin, a torn coat
  const sb = new Batch();
  sb.beam('#7a4c3a', 0.13, [0, 0, 0], [0, 3, 0], 0.05, 6);
  sb.beam('#7a4c3a', 0.1, [-1.35, 2.25, 0], [1.35, 2.45, 0], 0.04, 6);
  limb(
    sb,
    '#5f7fb0',
    [
      [0, 1, 0],
      [0, 1.7, 0.02],
      [0, 2.5, 0],
    ],
    0.5,
    0.26,
    7,
    0.06,
  );
  for (const s of [-1, 1]) {
    limb(
      sb,
      '#5f7fb0',
      [
        [s * 0.1, 2.35, 0],
        [s * 0.7, 2.36 + s * 0.05, 0],
        [s * 1.15, 2.2 + s * 0.08, 0.03],
      ],
      0.2,
      0.24,
      6,
      0.05,
    );
    for (let i = 0; i < 4; i++) {
      sb.beam(
        '#e8c65a',
        0.035,
        [s * 1.1, 2.24 + s * 0.08, 0],
        [s * (1.45 + (i % 2) * 0.08), 2.02 + i * 0.12 + s * 0.08, (i - 1.5) * 0.07],
        0,
        3,
      );
    }
  }
  sb.ball('#d9b98a', 0.42, 0, 3.05, 0, 0.06, 1.1, 12);
  sb.cyl('#4b3a5c', 0.72, 0.8, 0.08, 0, 3.36, 0, 0.05, 14);
  sb.cyl('#4b3a5c', 0.1, 0.42, 0.8, 0.05, 3.76, 0, 0.05, 10, [0.1, 0, -0.16]);
  for (const x of [-0.15, 0.15]) {
    sb.add(disc([[0.1, '#fff']], 8), '#241a38', sb.at(x, 3.12, 0.41, 0, x), 0);
  }
  for (let i = 0; i < 5; i++) {
    sb.box('#241a38', 0.05, 0.13, 0.03, -0.18 + i * 0.09, 2.87 + Math.abs(i - 2) * 0.035, 0.385, 0);
  }
  const crow = sb.mesh(mats.decor, true);
  crow.position.set(12.5, 0, 14.5);
  m.root.add(crow);
  let hiddenT = 0;

  // pairs of eyes that open between the trees, look, and are gone
  const eb = new Batch();
  for (const s of [-1, 1]) {
    eb.add(disc([[0.15, '#fff']], 12), '#fff27a', eb.at(s * 0.23, 0, 0, 0, 0, s * 0.3), 0);
    eb.add(disc([[0.15, '#fff']], 8).scale(0.3, 0.85, 1), '#1c1230', eb.at(s * 0.23, 0, 0.012), 0);
  }
  const first = eb.mesh(shineless(m)),
    eyes = Array.from({ length: 4 }, (_, i) => {
      const o = i ? new Mesh(first.geometry, first.material) : first;
      o.visible = false;
      m.root.add(o);
      return { o, t: -2 - i * 4, d: 0, blink: 0 } as { o: any; t: number; d: number; blink: number; s?: number };
    });
  const look = (e, near = 9, far = 22) => {
    // beside a trunk in front of the camera
    const c = G.cam.position,
      d = G.cam.getWorldDirection(dir);
    for (let i = 0; i < 14; i++) {
      const t = trees[(Math.random() * trees.length) | 0],
        x = t.x - c.x,
        z = t.z - c.z,
        l = Math.hypot(x, z);
      if (l < near || l > far || (x * d.x + z * d.z) / l < 0.55) {
        continue;
      }
      const s = Math.random() < 0.5 ? -1 : 1,
        w = KINDS[t.k].r * t.s + 0.35;
      e.o.position.set(t.x - (z / l) * s * w, 1.5 + Math.random() * 2.6, t.z + (x / l) * s * w);
      e.t = 0;
      e.d = 2.5 + Math.random() * 4;
      e.blink = 0.8 + Math.random();
      e.s = 1 + Math.random() * 0.7;
      return true;
    }
  };

  // crows sit about in threes. Who runs past sends them up, and everybody sees where
  const FLOCK = [
    [-5, 7.2, -33],
    [30, 1.6, 4],
    [26, 1, -14],
    [-22, 6, 15.4],
    [-31, 6, -26],
    [8, 4, 30.5],
    [14, 1, 7.5],
    [-28, 4, 9],
  ];
  const N = FLOCK.length * 3,
    bird = (e, n) => {
      const list = [e, ...e.children].map((q) => {
        const i = new InstancedMesh(q.geometry, q.material, n);
        i.frustumCulled = false;
        m.root.add(i);
        return i;
      });
      for (const q of list) {
        q.instanceMatrix = list[0].instanceMatrix;
      }
      return list[0].instanceMatrix;
    },
    bodies = bird(thing('extra_crow_body'), N),
    wings = bird(thing('extra_crow_wing'), N * 2);
  const flocks = FLOCK.map(([x, y, z], i) => ({ x, y, z, t: -1, a: i * 2 })),
    side = new Matrix4(),
    half = new Matrix4();
  const birds = (T, dt) =>
    flocks.forEach((f, i) => {
      if (f.t >= 0) {
        f.t += dt;
        if (f.t > 24) {
          let near = false;
          for (const p of G.players.values()) {
            if (p.alive && Math.hypot(p.p.x - f.x, p.p.z - f.z) < 14) {
              near = true;
            }
          }
          if (!near) {
            f.t = -1;
          }
        }
      } else {
        for (const p of G.players.values()) {
          if (
            p.alive &&
            Math.hypot(p.v.x, p.v.z) > 6 &&
            Math.hypot(p.p.x - f.x, p.p.z - f.z) < 5.5 &&
            Math.abs(p.p.y - f.y) < 8
          ) {
            start(f, p.p);
            break;
          }
        }
      }
      for (let k = 0; k < 3; k++) {
        const n = i * 3 + k,
          a = f.a + k * 2.1,
          t = Math.max(0, f.t - k * 0.09),
          on = f.t >= 0;
        let e;
        if (on && t < 7) {
          e = 1;
        } else if (on) {
          e = 0.001;
        } else {
          e = 1;
        }
        const go = t * (5 + k),
          turn = a + (on ? (k - 1) * 0.5 : Math.floor(T / 3 + k + i) * 0.9);

        const x = f.x + Math.cos(a) * (on ? 0 : 0.7) + Math.cos(f.a) * go + Math.cos(a) * 0.7 * +on,
          z = f.z + Math.sin(a) * 0.7 + Math.sin(f.a) * go + Math.cos(t * 2 + k) * +on * 0.6,
          y = f.y + (on ? t * (4.2 + k * 0.5) : 0);
        mat
          .compose(at.set(x, y, z), turnQ.setFromAxisAngle(up, on ? Math.PI / 2 - f.a : turn), size.setScalar(e * 1.25))
          .toArray(bodies.array, n * 16);
        for (const s of [0, 1]) {
          const flap = on ? Math.sin(T * 26 + k * 2) * 0.9 : -1.15;
          half.makeTranslation(s ? 0.16 : -0.16, 0.34, 0);
          side.makeRotationZ(s ? flap : Math.PI - flap);
          half.multiply(side);
          if (!on) {
            half.multiply(side.makeScale(0.62, 1, 0.8));
          }
          half.premultiply(mat).toArray(wings.array, (n * 2 + s) * 16);
        }
      }
    });
  const start = (f, from) => {
    f.t = 0;
    f.a = Math.atan2(f.z - from.z, f.x - from.x) + (Math.random() - 0.5);
    G.audio?.play?.('crow', { p: V(f.x, f.y, f.z) });
  };
  birds(0, 0);

  // what Horror may set off next to one runner
  const near = (p) => {
    const e = eyes[0];
    e.o.position.copy(p);
    e.t = 0;
    e.d = 1.6;
    e.blink = 0.5;
    e.s = 1.8;
  };
  m.frights = [
    ...(
      [
        [-14, 2.4, -24, 'owl'],
        [13, 2.6, 24, 'owl'],
        [-25, 2.2, 28, 'whisper'],
        [35, 2.2, -14, 'whisper'],
        [3.5, 2.2, -33, 'whisper'],
      ] as [number, number, number, string][]
    ).map(([x, y, z, k]) => {
      const p = V(x, y, z);
      return { p, r: 7, k, go: () => near(p) };
    }),
    ...[1, 2, 3, 6].map((i) => {
      const f = flocks[i];
      return {
        p: V(f.x, f.y, f.z),
        r: 6,
        k: i & 1 ? 'branch' : 'bats',
        go: () => {
          if (f.t < 0) {
            start(f, G.cam.position);
          }
        },
      };
    }),
  ];

  let wide = 0.5,
    openT = 0;
  m.tick = (t, dt) => {
    shine.opacity = G.horror?.on ? 0.22 : 1;
    const T = G.mode == 'menu' ? t : G.time,
      c = G.cam.position,
      mode = G.mode == 'horror',
      f = G.scene.fog as THREE.Fog;
    // js/world/water.js puts the fog of a clear day back on every frame
    if (!mode && f) {
      (f as THREE.Fog).near = FOG[0];
      f.far = FOG[1];
    }
    own.visible = !mode;
    mist.uniforms.far.value = f?.far || 60;
    pool.opacity = 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04;
    m.wisps.position.x = Math.sin(t * 0.03) * 16;
    flames.forEach((o, i) => {
      const k = Math.sin(t * (7 + i * 3) + i) * 0.5 + Math.sin(t * (13 - i * 2)) * 0.5;
      o.scale.set(1 - k * 0.1, 1 + k * 0.2, 1 - k * 0.1);
      o.rotation.set(Math.sin(t * 5 + i) * 0.05, t * (i & 1 ? -1.3 : 0.9), Math.cos(t * 6 + i * 2) * 0.05);
    });
    head.rotation.set(0.46 + Math.sin(T * 0.23) * 0.09, 1.9 + Math.sin(T * 0.17) * 1.5, 0, 'YXZ');
    swing.rotation.x = Math.sin(t * 1.9) * (0.42 + Math.sin(t * 0.13) * 0.2);
    still.rotation.x = Math.sin(t * 1.1) * 0.03;
    round.rotation.y = t * 0.25 + Math.sin(t * 0.4) * 0.5;
    fly.position.set(Math.sin(t * 0.3) * 1.5, Math.sin(t * 0.7) * 0.5, Math.cos(t * 0.25) * 1.5);
    dots.opacity = 0.45 + Math.sin(t * 1.7) * 0.4;
    let someone = false;
    for (const p of G.players.values()) {
      if (p.alive && Math.abs(p.p.y - 5) < 1.5 && Math.hypot(p.p.x - 23, p.p.z + 26) < 3.4) {
        someone = true;
      }
    }
    openT -= dt;
    if (someone && openT <= 0 && wide < 1) {
      openT = 4;
      G.audio?.play?.('creak', { p: door.position });
    }
    wide += ((someone ? 1.9 : 0.5 + Math.sin(t * 0.8) * 0.09) - wide) * (1 - Math.exp(-dt * (someone ? 5 : 1.2)));
    door.rotation.y = wide;
    // it only ever turns while nobody looks here
    G.cam.getWorldDirection(dir);
    const sx = 12.5 - c.x,
      sz = 14.5 - c.z,
      sl = Math.hypot(sx, sz) || 1;
    hiddenT = (sx * dir.x + sz * dir.z) / sl < 0.2 || sl > 45 ? hiddenT + dt : 0;
    if (hiddenT > 1.5) {
      hiddenT = -6;
      crow.rotation.y = Math.random() < 0.5 ? Math.atan2(-sx, -sz) : Math.random() * 6.283;
    }
    for (const e of eyes) {
      const was = e.t;
      e.t += dt;
      if (e.t < 0) {
        continue;
      }
      const gone = e.t > e.d || e.o.position.distanceTo(c) < 5;
      if (!e.d || was < 0 || gone) {
        e.o.visible = false;
        if (gone || !e.d) {
          e.d = 0;
          e.t = -5 - Math.random() * 11;
        } else {
          look(e);
        }
        if (was < 0 && !look(e)) {
          e.t = -2;
        }
        continue;
      }
      const b = e.t % (e.blink + 1.2),
        shut = (b > e.blink && b < e.blink + 0.16) || e.t < 0.1 || e.t > e.d - 0.12;
      e.o.visible = true;
      e.o.lookAt(c);
      e.o.scale.set(e.s, e.s * (shut ? 0.08 : 1), e.s);
    }
    birds(T, dt);
    bodies.needsUpdate = wings.needsUpdate = true;
  };
}
function shineless(m) {
  const q = new MeshBasicMaterial({ vertexColors: true, side: 2 });
  m.own.push(q);
  return q;
}

// ---------- a 1v1 in the same woods
export const duel = () => {
  const m = arena({
    kind: 'forest1v1',
    sky: SKY,
    hemi: ['#b9c8ff', '#5a4d7c', 1.5],
    sea: null,
    skin: {
      wall: ['#7a5f7c', '#5f7f8c'],
      shield: ['#e0664f', '#46b3a2'],
      pane: ['#a8704a', '#8d93ad'],
      tower: ['#785d74', '#5f8a7c'],
      low: ['#b57d52', '#9aa0b8'],
      glass: ['#ffd98a', '#9dffcf'],
    },
    mid: ['#6b5a94', '#e8b64a', '#d9a23c'],
    tiles: ['#587a6c', '#7c6f78', '#5f7c8c', INK, '#8a7568'],
    ground: (m, g) => land(g, 60, 60, LAND),
    cover(both, hole, capped, S) {
      for (const [x, z, h] of [
        [-13, 6, 6],
        [-8, 12, 4],
        [5, 7, 6],
        [12, 13, 5],
        [-4, 9, 4],
      ]) {
        both(x, 0, z, 2, h, 2, capped(S.tower, h - 1));
      }
      both(8, 0, 1, 1, 4, 6, capped(S.pane, 3));
      both(8, 1, 3, 1, 2, 2, S.glass, { glass: 1 });
      both(-15, 0, 11, 5, 4, 1, capped(S.pane, 3));
      hole(-13, 0, 11, 1, 3, 1);
      both(-15, 0, 0, 4, 2, 1, capped(S.low, 1));
      both(6, 0, 16, 4, 2, 1, capped(S.low, 1));
      both(0, 0, 9, 3, 2, 1, capped(S.low, 1));
    },
    out(m, b, twice) {
      const all = KINDS.map(() => []),
        hide = veil(m);
      twice((s) => {
        for (const [x, z, k] of [
          [20, 12, 0],
          [-20, 4, 2],
          [21, -3, 1],
          [-19, 14, 1],
          [-11, 25, 0],
          [3, 27, 2],
          [13, 25, 1],
          [25, 20, 0],
          [-26, 12, 2],
          [27, 2, 1],
          [-5, 32, 1],
          [22, 28, 2],
        ]) {
          all[k].push({ x: x * s, z: z * s, a: x + s, s: 1.15 });
        }
      });
      KINDS.forEach((k, i) => {
        if (!all[i].length) {
          return;
        }
        const q = new Batch();
        k.draw(q);
        hide.add2(crowd(m, q, all[i]));
      });
    },
  });
  moon(m, rng(7));
  m.night = {};
  m.tick = (t) => {
    m.wisps.position.x = Math.sin(t * 0.03) * 16;
    const f = G.scene.fog as THREE.Fog;
    if (f) {
      f.near = 20;
      f.far = 90;
    }
  };
  return m;
};
