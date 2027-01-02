// How the props look (src/world/props.ts says what they do). One sculpted shape per kind and colour, drawn in one go
// however often the map has it. Every shape stands on y 0 and faces +z.
import * as THREE from 'three';
import { toon } from '../toon.ts';
import { Vinyl } from './soft.ts';
import { Batch, mats } from './build.ts';
import { geo } from '../things.ts';

// these are one sculpted shape each: tools/things/shared.js and bits.js
const SCULPT = {
  barrel: 'shared_drum',
  barrelStump: 'shared_drum_stump',
  tire: 'shared_tyres',
  wheel: 'shared_wheel',
  pumpStump: 'bits_pump_stump',
  gas: 'bits_gas',
  hydrant: 'bits_hydrant',
  hydrantStump: 'bits_hydrant_stump',
  vend: 'bits_vend',
  cone: 'bits_cone',
  ball: 'bits_ball',
  glass: 'bits_bottle',
  can: 'bits_can',
};

// the sculpted ones (src/things.ts): their size, then each piece and where it sits on the floor piece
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
  where;
  paint;
  shown;
  stale;
  /** a sculpted shape that others use too: never dispose it */
  shared: boolean;
  body: THREE.InstancedMesh;
  ink: THREE.InstancedMesh | null;
  /** the places that are in use */
  on: Set<number>;
  constructor(root, kind, colour, n, _mat?) {
    const name = SCULPT[kind];
    this.shared = !!name;
    if (name) {
      // everybody who shows the thing uses the same shape
      const [g, q] = geo(name, colour || '');
      this.body = new THREE.InstancedMesh(g, mats.decor, n);
      this.ink = new THREE.InstancedMesh(q, mats.ink, n);
    } else {
      const o = sculpted(kind, colour);
      this.body = new THREE.InstancedMesh(o.geometry, mats.decor, n);
      this.ink = o.children[0] ? new THREE.InstancedMesh((o.children[0] as THREE.Mesh).geometry, mats.ink, n) : null;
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
/** Water that a prop sprays or holds. */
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
/** The shared vinyl material of the props. */
export const material = () => toon();
