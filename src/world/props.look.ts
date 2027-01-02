// How the props look (js/world/props.js says what they do). One sculpted shape per kind and colour, drawn in one go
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
    const white = new THREE.Color('#ffffff');
    for (let i = 0; i < n; i++) {
      this.body.setColorAt(i, white);
    }
    for (const t of [this.body, this.ink]) {
      if (t) {
        t.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        t.frustumCulled = false;
        root.add(t);
      }
    }
    this.body.receiveShadow = true;
    this.on = new Set();
    for (let i = 0; i < n; i++) {
      this.hide(i);
    }
  }
  set(i, m) {
    if (m == NONE) {
      this.on.delete(i);
    } else {
      this.on.add(i);
    }
    for (const t of [this.body, this.ink]) {
      if (t) {
        t.setMatrixAt(i, m);
        t.instanceMatrix.needsUpdate = true;
        t.visible = this.on.size > 0;
      }
    } // nothing shown, nothing drawn
  }
  hide(i) {
    this.set(i, NONE);
  }
  tint(i, c) {
    this.body.setColorAt(i, col.set(c));
    this.body.instanceColor.needsUpdate = true;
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
