// How the props look (js/world/props.js says what they do). One sculpted shape per kind and colour, drawn in one go
// however often the map has it. Every shape stands on y 0 and faces +z.
import * as THREE from 'three';
import { V } from '../core.ts';
import { toon } from '../toon.ts';
import { Vinyl } from './soft.ts';
import { Batch, mats, INK, YEL, CREAM, PINK, CYAN } from './build.ts';
import { geo } from '../things.ts';

const RED = '#e8333f',
  DARK = '#3b2b66',
  STEEL = '#c3cbe0',
  SOOT = '#2a2233',
  BRASS = '#ffb52e';

// turned on a wheel: a side view as [radius, height] from the bottom up
function lathe(b, c, side, x = 0, y = 0, z = 0, ink = 0.045, seg = 18) {
  return b.add(
    new THREE.LatheGeometry(
      side.map((p) => new THREE.Vector2(p[0], p[1])),
      seg,
    ),
    c,
    b.at(x, y, z),
    ink,
  );
}

// these are sculpted: tools/things/shared.js
const SCULPT = { barrel: 'shared_drum', barrelStump: 'shared_drum_stump', tire: 'shared_tyres', wheel: 'shared_wheel' };

const SHAPES = {
  pumpStump(b) {
    b.cushion(SOOT, 1.2, 0.2, 0.8, 0, 0.1, 0, { r: 0.08, puff: 0.02 });
    lathe(
      b,
      SOOT,
      [
        [0.44, 0],
        [0.38, 0.28],
        [0.42, 0.52],
        [0.28, 0.42],
        [0.24, 0.66],
        [0.12, 0.4],
        [0, 0.45],
      ],
      0,
      0.16,
      0,
      0.04,
      9,
    );
    b.bend(
      INK,
      [
        [0.3, 0.3, 0.1, 0.05],
        [0.6, 0.6, 0.2, 0.05],
        [0.66, 0.25, 0.35, 0.05],
      ],
      6,
      0.02,
    );
  },
  gas(b, c = '#2f7ff0') {
    lathe(b, STEEL, [
      [0, 0],
      [0.34, 0],
      [0.36, 0.1],
      [0.3, 0.12],
    ]);
    lathe(b, c, [
      [0.28, 0.08],
      [0.43, 0.17],
      [0.45, 0.42],
      [0.45, 0.8],
      [0.4, 0.96],
      [0.26, 1.06],
      [0, 1.09],
    ]);
    lathe(
      b,
      CREAM,
      [
        [0.458, 0.46],
        [0.468, 0.55],
        [0.458, 0.66],
      ],
      0,
      0,
      0,
      0.015,
    );
    lathe(
      b,
      c,
      [
        [0.2, 1.04],
        [0.22, 1.2],
        [0.18, 1.24],
        [0.16, 1.08],
      ],
      0,
      0,
      0,
      0.03,
    );
    b.tube(BRASS, 0.06, [0, 1.05, 0], [0, 1.18, 0], 0.025, 8);
    b.ring(RED, 0.1, 0.035, 0, 1.25, 0, 1, 0, 6.2832, 0.02, 14);
  },
  hydrant(b, c = '#ffb01f') {
    lathe(b, c, [
      [0, 0],
      [0.4, 0],
      [0.4, 0.12],
      [0.27, 0.18],
      [0.25, 0.7],
      [0.33, 0.74],
      [0.33, 0.84],
      [0.27, 0.88],
      [0.25, 1],
      [0.16, 1.1],
      [0, 1.13],
    ]);
    b.cyl(STEEL, 0.07, 0.09, 0.12, 0, 1.15, 0, 0.025, 6);
    for (const s of [1, -1]) {
      b.tube(c, 0.12, [0.18 * s, 0.58, 0], [0.33 * s, 0.58, 0], 0.03);
      b.egg(STEEL, 0.43 * s, 0.58, 0, 0.06, 0.12, 0.12, 0.025);
    }
    b.egg(STEEL, 0, 0.55, 0.27, 0.17, 0.17, 0.09, 0.025);
    b.egg(DARK, 0, 0.55, 0.36, 0.06, 0.06, 0.03, 0, 0, 8);
  },
  hydrantStump(b, c = '#ffb01f') {
    lathe(
      b,
      c,
      [
        [0, 0],
        [0.4, 0],
        [0.4, 0.12],
        [0.27, 0.18],
        [0.28, 0.32],
        [0.2, 0.26],
        [0, 0.24],
      ],
      0,
      0,
      0,
      0.04,
      10,
    );
    b.egg(DARK, 0, 0.27, 0, 0.18, 0.03, 0.18, 0);
  },
  vend(b, c = PINK) {
    b.cushion(c, 1.4, 2.46, 0.84, 0, 1.25, 0, { r: 0.16, puff: 0.04 });
    b.cushion(CREAM, 1.2, 0.38, 0.1, 0, 2.24, 0.4, { r: 0.05, puff: 0.02, seg: 4 });
    for (const x of [-0.32, 0, 0.32]) {
      b.egg(YEL, x, 2.24, 0.48, 0.1, 0.1, 0.03, 0.02, 0, 10);
    }
    b.cushion(DARK, 0.9, 1.28, 0.1, -0.16, 1.36, 0.39, { r: 0.04, puff: 0.01, seg: 4 });
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) {
        lathe(
          b,
          [CYAN, YEL, '#35c46a'][(i + j) % 3],
          [
            [0, 0],
            [0.08, 0.01],
            [0.085, 0.22],
            [0.06, 0.26],
            [0, 0.26],
          ],
          -0.42 + i * 0.27,
          0.8 + j * 0.4,
          0.46,
          0.02,
          8,
        );
      }
    }
    b.cushion(STEEL, 0.24, 0.7, 0.08, 0.48, 1.4, 0.42, { r: 0.03, puff: 0, seg: 3 });
    for (let j = 0; j < 4; j++) {
      b.egg(j ? CREAM : RED, 0.48, 1.62 - j * 0.15, 0.47, 0.05, 0.05, 0.03, 0.015, 0, 8);
    }
    b.cushion(INK, 0.84, 0.28, 0.08, -0.14, 0.42, 0.41, { r: 0.03, puff: 0, ink: 0.02, seg: 3 });
    for (const x of [-0.5, 0.5]) {
      b.egg(DARK, x, 0.05, 0.2, 0.14, 0.08, 0.14, 0.025, 0, 8);
    }
  },
  cone(b, c = '#ff7a1f') {
    b.cushion(c, 0.7, 0.12, 0.7, 0, 0.06, 0, { r: 0.05, puff: 0.02, seg: 4 });
    lathe(
      b,
      c,
      [
        [0.27, 0.1],
        [0.2, 0.34],
      ],
      0,
      0,
      0,
      0.035,
      14,
    );
    lathe(
      b,
      CREAM,
      [
        [0.2, 0.34],
        [0.14, 0.54],
      ],
      0,
      0,
      0,
      0.035,
      14,
    );
    lathe(
      b,
      c,
      [
        [0.14, 0.54],
        [0.07, 0.82],
        [0.05, 0.89],
        [0, 0.9],
      ],
      0,
      0,
      0,
      0.035,
      14,
    );
  },
  ball(b, c = RED) {
    const list = [c, CREAM, CYAN, CREAM, YEL, CREAM];
    list.forEach((col, i) =>
      b.add(new THREE.SphereGeometry(0.69, 5, 14, (i * Math.PI) / 3, Math.PI / 3), col, b.at(0, 0.7, 0), 0.04),
    );
    for (const y of [0.02, 1.38]) {
      b.egg(CREAM, 0, y, 0, 0.17, 0.04, 0.17, 0.02);
    }
  },
  glass(b, c = '#2fbf6a') {
    // a soda bottle: tall neck, paper label with a banana, red crown cap
    lathe(
      b,
      c,
      [
        [0, 0.01],
        [0.12, 0],
        [0.165, 0.035],
        [0.15, 0.1],
        [0.165, 0.17],
        [0.165, 0.27],
        [0.13, 0.32],
        [0.065, 0.38],
        [0.056, 0.46],
        [0, 0.46],
      ],
      0,
      0,
      0,
      0.025,
      14,
    );
    lathe(
      b,
      CREAM,
      [
        [0.169, 0.15],
        [0.174, 0.21],
        [0.169, 0.27],
      ],
      0,
      0,
      0,
      0.012,
      14,
    );
    b.bend(
      YEL,
      [
        [-0.065, 0.24, 0.17, 0.014],
        [-0.025, 0.195, 0.182, 0.027],
        [0.03, 0.19, 0.182, 0.027],
        [0.07, 0.225, 0.17, 0.014],
      ],
      6,
      0.012,
    );
    lathe(
      b,
      RED,
      [
        [0.06, 0.445],
        [0.085, 0.455],
        [0.07, 0.5],
        [0, 0.51],
      ],
      0,
      0,
      0,
      0.018,
      10,
    );
    b.egg('#d6fff0', -0.07, 0.335, 0.095, 0.018, 0.045, 0.012, 0, 0, 6);
  },
  can(b) {
    lathe(
      b,
      '#ffffff',
      [
        [0, -0.16],
        [0.1, -0.15],
        [0.11, -0.1],
        [0.11, 0.1],
        [0.1, 0.15],
        [0, 0.16],
      ],
      0,
      0,
      0,
      0.025,
      10,
    );
    lathe(
      b,
      STEEL,
      [
        [0.085, 0.15],
        [0.085, 0.18],
        [0, 0.18],
      ],
      0,
      0,
      0,
      0.012,
      10,
    );
  },
};

// the sculpted ones (js/things.js): their size, then each piece and where it sits on the floor piece
const SCULPTED = {
  pump: [0.84, ['zombieride_pump']],
  trash: [0.62, ['horror_bin'], ['horror_bin_lid', 0, 1.84, -0.8]],
  bell: [0.4, ['horror_bell'], ['horror_bell_bell', 0, 2.44, 0]],
};
function sculpted(kind, colour) {
  const [k, ...parts] = SCULPTED[kind],
    b = new Batch();
  for (const [name, x = 0, y = 0, z = 0] of parts) {
    b.thing(name, x * k, y * k, z * k, 0, k, colour);
  }
  return b.mesh(mats.decor);
}

// an instanced shape and its outline, `n` places. Geometry is made once per map and dropped with it
export class Many {
  constructor(root, kind, colour, n, mat) {
    const name = SCULPT[kind];
    this.shared = !!name;
    if (name) {
      // everybody who shows the thing uses the same shape
      const [g, q] = geo(name, colour || '');
      this.body = new THREE.InstancedMesh(g, mats.decor, n);
      this.ink = new THREE.InstancedMesh(q, mats.ink, n);
    } else {
      let o;
      if (SCULPTED[kind]) {
        o = sculpted(kind, colour);
        mat = mats.decor;
      } else {
        const b = new Vinyl();
        SHAPES[kind](b, colour || undefined);
        o = b.mesh(mat);
        const count = o.geometry.attributes.position.count,
          aM = new Float32Array(count * 4);
        for (let i = 0; i < count; i++) {
          aM[i * 4] = 0.5;
        }
        o.geometry.setAttribute('aM', new THREE.BufferAttribute(aM, 4));
      }
      const g = o.geometry;
      this.body = new THREE.InstancedMesh(g, mat, n);
      this.ink = o.children[0] ? new THREE.InstancedMesh(o.children[0].geometry, mats.ink, n) : null;
    }
    // where each place is and its colour. Only those in sight are handed to the graphics card, see cull()
    this.where = new Float32Array(n * 16);
    this.paint = new Float32Array(n * 3).fill(1);
    this.body.setColorAt(0, col.set('#ffffff'));
    for (const t of [this.body, this.ink]) {
      if (t) {
        t.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        t.frustumCulled = false;
        t.count = 0;
        t.visible = false;
        root.add(t);
      }
    }
    if (this.ink) {
      this.ink.instanceMatrix = this.body.instanceMatrix;
    }
    this.body.receiveShadow = true;
    this.on = new Set();
    this.shown = '';
  }
  set(i, m) {
    if (m == NONE) {
      this.on.delete(i);
    } else {
      this.on.add(i);
      m.toArray(this.where, i * 16);
    }
    this.stale = true;
  }
  hide(i) {
    if (this.on.has(i)) {
      this.set(i, NONE);
    }
  }
  tint(i, c) {
    col.set(c).toArray(this.paint, i * 3);
    this.stale = true;
  }
  // called before every picture: the near ones first, so that the far ones can go without an outline
  cull(view, eye, far) {
    const g = this.body.geometry;
    if (!g.boundingSphere) {
      g.computeBoundingSphere();
    }
    // not loaded yet: a guess
    const b = g.boundingSphere,
      r0 = b.radius > 0 ? b.radius : 2,
      c = b.radius > 0 ? b.center : ORIGIN;
    SEEN.length = FARAWAY.length = 0;
    for (const i of this.on) {
      X.fromArray(this.where, i * 16);
      BALL.center.copy(c).applyMatrix4(X);
      BALL.radius = r0 * X.getMaxScaleOnAxis() + 0.5;
      const d = BALL.center.distanceTo(eye) - BALL.radius;
      if (d < far && view.intersectsSphere(BALL)) {
        (d < INK_FAR ? SEEN : FARAWAY).push(i);
      }
    }
    const near = SEEN.length,
      n = near + FARAWAY.length,
      key = SEEN.join() + ';' + FARAWAY.join();
    this.body.count = n;
    this.body.visible = n > 0;
    if (this.ink) {
      this.ink.count = near;
      this.ink.visible = near > 0;
    }
    if (!this.stale && key === this.shown) {
      return;
    }
    this.stale = false;
    this.shown = key;
    const M = this.body.instanceMatrix.array,
      C = this.body.instanceColor.array;
    for (let k = 0; k < n; k++) {
      const i = k < near ? SEEN[k] : FARAWAY[k - near];
      for (let j = 0; j < 16; j++) {
        M[k * 16 + j] = this.where[i * 16 + j];
      }
      for (let j = 0; j < 3; j++) {
        C[k * 3 + j] = this.paint[i * 3 + j];
      }
    }
    this.body.instanceMatrix.needsUpdate = this.body.instanceColor.needsUpdate = true;
  }
  drop() {
    for (const t of [this.body, this.ink]) {
      if (t) {
        t.removeFromParent();
        if (!this.shared) {
          t.geometry.dispose();
        }
        t.dispose();
      }
    }
  }
}
const NONE = new THREE.Matrix4().makeScale(0, 0, 0),
  col = new THREE.Color();
const X = new THREE.Matrix4(),
  BALL = new THREE.Sphere(),
  ORIGIN = new THREE.Vector3(),
  SEEN = [],
  FARAWAY = [],
  INK_FAR = 35;

// the water out of a broken hydrant, see-through. Height 1, drawn as tall as it should be
function waterShape() {
  const b = new Vinyl();
  lathe(
    b,
    '#8fe4ff',
    [
      [0.24, 0],
      [0.2, 0.12],
      [0.27, 0.24],
      [0.2, 0.4],
      [0.3, 0.55],
      [0.24, 0.7],
      [0.34, 0.82],
      [0.6, 0.93],
      [0.75, 0.9],
      [0.62, 1],
      [0.3, 1.04],
      [0, 1.05],
    ],
    0,
    0,
    0,
    0,
    14,
  );
  lathe(
    b,
    '#ffffff',
    [
      [0.1, 0],
      [0.09, 0.3],
      [0.13, 0.6],
      [0.1, 0.86],
      [0.26, 0.99],
      [0, 1.02],
    ],
    0,
    0,
    0,
    0,
    10,
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    b.egg('#e6fbff', Math.cos(a) * 0.6, 0.9 - (i % 3) * 0.05, Math.sin(a) * 0.6, 0.17, 0.05, 0.17, 0, 0, 8);
  }
  return b;
}
export function water(root, n) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.52, depthWrite: false });
  const o = waterShape().mesh(mat),
    m = new THREE.InstancedMesh(o.geometry, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  m.renderOrder = 4;
  m.visible = false;
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, NONE);
  }
  root.add(m);
  return {
    mesh: m,
    set(i, M) {
      m.setMatrixAt(i, M || NONE);
      m.instanceMatrix.needsUpdate = true;
    },
    drop() {
      m.removeFromParent();
      m.geometry.dispose();
      mat.dispose();
      m.dispose();
    },
  };
}
export const material = () => toon();
