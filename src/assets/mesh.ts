// Making meshes: dress() points a mesh at a geometry, detail() swaps in the light version when it is small on screen
// (runs as each mesh is drawn), rigged() builds skinned mesh and outline on one skeleton.
import * as THREE from 'three';
import { toon, inkMat } from '../toon.ts';
import { ASSETS as A } from '../assets.data.js';
import { G } from '../core.ts';
import type { RigModel } from '../types/core.ts';
import { MORE } from '../guns/index.ts';
import { empty, kits, ink, geo, when } from './packs.ts';
import { inks, BODY, INK } from './skins.ts';

export const LIMIT = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 3);
// Small on screen means fewer triangles. Runs as each mesh is drawn and takes effect in the next frame.
function detail(r, s, cam) {
  const kit = this.kit,
    e = this.matrixWorld.elements,
    c = cam.matrixWorld.elements;
  const d = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]),
    size = kit.r * Math.hypot(e[4], e[5], e[6]);
  const px = (size / Math.max(0.1, d - size)) * cam.projectionMatrix.elements[5] * G.H * G.dpr * 0.5,
    lim = G.farSize || 34;
  // the gap between the two limits keeps it from switching back and forth
  const was = this.geometry === kit.far[this.line];
  let g = px < (was ? lim * 1.15 : lim) ? kit.far[this.line] : kit.g[this.line];
  if (this.line && px < G.noInk) {
    g = NOTHING;
  }
  if (this.geometry !== g) {
    this.geometry = g;
  }
}
export const NOTHING = new THREE.BufferGeometry();
for (const q in empty) {
  NOTHING.setAttribute(q, empty[q]);
}
NOTHING.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
// the moving parts of each weapon
export const moving: Record<string, any> = {};
for (const k in kits) {
  const [, w, n] = /^([a-z0-9]+)_(\w+)$/i.exec(k) || [];
  if (MORE[w] && kits[w] && n != 'left') {
    (moving[w] ||= []).push(n);
  }
}
// points a mesh object at mesh k, body or outline
export function dress(o, k, line) {
  o.geometry = line ? ink[k] : geo[k];
  o.line = line;
  o.kit = kits[k];
  if (o.kit && (!o.onBeforeRender || o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender)) {
    o.onBeforeRender = detail;
  }
  return o;
}
// skinned cel mesh plus skinned outline on one skeleton
export function rigged(k, skin, limit, plain?) {
  const g = new THREE.Group() as RigModel,
    bones: RigModel['bones'] = {},
    rest: RigModel['rest'] = {};
  const list = A.rigs[kits[k].s - 1].map((b) => {
    const o = new THREE.Bone();
    o.name = b.n;
    o.position.fromArray(b.p);
    bones[b.n] = o;
    rest[b.n] = o.position.clone();
    if (b.parent) {
      rest[b.n].add(rest[b.parent]);
      bones[b.parent].add(o);
    } else {
      g.add(o);
    }
    return o;
  });
  g.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list),
    mat = toon({ skin }),
    im = inks[skin] || (inks[skin] = inkMat(0.024, skin));
  const now = kits[k].has || !plain ? k : plain;
  const add = (m, line) => {
    const o = dress(new THREE.SkinnedMesh(undefined, m), now, line);
    if (limit) {
      o.boundingSphere = limit.clone();
    } else {
      o.frustumCulled = false;
    }
    g.add(o);
    o.bind(sk, new THREE.Matrix4());
    return o;
  };
  g.mesh = add(mat, 0);
  g.line = add(im, 1);
  g.mesh.castShadow = g.mesh.receiveShadow = true;
  if (!kits[k].has) {
    when(k, () => {
      dress(g.mesh, k, 0);
      dress(g.line, k, 1);
    });
  }
  return Object.assign(g, {
    bones,
    rest,
    mat,
    inkMat: im,
    skeleton: sk,
    dispose() {
      mat.dispose();
      g.mat2?.dispose();
      sk.dispose();
    },
  });
}
// cel shaded mesh with an ink outline child. Give it its own toon() material only if it must flash or tint.
export function mesh(k: string, m: THREE.Material = BODY, i: THREE.Material = INK): THREE.Mesh {
  const o = dress(new THREE.Mesh(undefined, m), k, 0);
  o.castShadow = o.receiveShadow = true;
  o.add(dress(new THREE.Mesh(undefined, i), k, 1));
  if (kits[k] && !kits[k].has) {
    when(k);
  }
  return o;
}
export function swap(o: THREE.Object3D, k: string): void {
  dress(o, k, 0);
  dress(o.children[0], k, 1);
}
