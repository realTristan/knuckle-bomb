// Scenery that never moves, cut into squares: everything of one material in a square is one mesh, so a frame draws only
// the squares in front of the camera and short of the fog. A map puts such meshes into m.still instead of m.root.
// A square is hidden by its layer (1), not by .visible: the shadow picture (which sees all layers) still has it.
import * as THREE from 'three';

const CELL = 32,
  INK_FAR = 35,
  BALL = new THREE.Sphere();

// meshes: as Batch.mesh() gives them, with their outline as a child. ink: the material of the outlines
export function weld(m, ink) {
  const bins = new Map(),
    late = [];
  m.cells = [];
  for (const o of m.still) {
    if (o.isInstancedMesh) {
      crowd(m, o, ink);
      continue;
    }
    // built before its pack was here: welded when it is whole
    if (o.ready) {
      late.push(o);
      m.root.add(o);
      continue;
    }
    o.updateMatrix();
    for (const q of [o, ...o.children]) {
      if (q.geometry.index) {
        cut(bins, q, o);
      }
    }
  }
  for (const bin of bins.values()) {
    add(m, bin, ink);
  }
  for (const o of late) {
    o.ready.then(() => {
      if (!o.parent) {
        return;
      }
      o.removeFromParent();
      o.updateMatrix();
      const own = new Map();
      for (const q of [o, ...o.children]) {
        if (q.geometry.index) {
          cut(own, q, o);
        }
      }
      for (const bin of own.values()) {
        add(m, bin, ink);
      }
    });
  }
  m.still = [];
  // all else that is not welded (signs, lamps that stutter, things that move): each is asked for itself
  m.loose = [];
  m.root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.matrixAutoUpdate && o.material.fog !== false) {
      m.loose.push({ o, far: o.material === ink ? INK_FAR : 1e9 });
    }
  });
}
// the same for many of one thing (crowd() in build.js): the places of one square are drawn together
function crowd(m, all, ink) {
  // not here yet: as it is
  if (!all.geometry.attributes.position.count) {
    return m.root.add(all);
  }
  const squares = new Map(),
    at = new THREE.Matrix4();
  for (let i = 0; i < all.count; i++) {
    all.getMatrixAt(i, at);
    const key = Math.floor(at.elements[12] / CELL) + ',' + Math.floor(at.elements[14] / CELL);
    (squares.get(key) || squares.set(key, []).get(key)).push(at.clone());
  }
  for (const list of squares.values()) {
    for (const part of [all, ...all.children]) {
      const o = new THREE.InstancedMesh(part.geometry, part.material, list.length);
      list.forEach((q, i) => o.setMatrixAt(i, q));
      o.castShadow = part.castShadow;
      o.receiveShadow = part.receiveShadow;
      o.computeBoundingSphere();
      o.computeBoundingBox();
      m.root.add(o);
      m.cells.push({ o, box: o.boundingBox, far: part.material === ink ? INK_FAR : 1e9 });
    }
  }
}
// sorts the triangles of one mesh into the squares
function cut(bins, mesh, top) {
  const g = mesh.geometry,
    P = g.attributes.position.array,
    ix = g.index.array,
    at = top.matrix.elements,
    cast = mesh.castShadow;
  const turn = top.rotation.y,
    c = Math.cos(turn),
    s = Math.sin(turn),
    moved = turn || top.position.lengthSq();
  const world = (v, out) => {
    const x = P[v * 3],
      y = P[v * 3 + 1],
      z = P[v * 3 + 2];
    out[0] = moved ? at[0] * x + at[8] * z + at[12] : x;
    out[1] = moved ? y + at[13] : y;
    out[2] = moved ? at[2] * x + at[10] * z + at[14] : z;
  };
  const a = [0, 0, 0],
    seen = new Map();
  for (let i = 0; i < ix.length; i += 3) {
    let x = 0,
      z = 0;
    for (let j = 0; j < 3; j++) {
      world(ix[i + j], a);
      x += a[0] / 3;
      z += a[2] / 3;
    }
    const key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL) + ',' + mesh.material.uuid + (cast ? 's' : '');
    let bin = bins.get(key);
    if (!bin) {
      bins.set(
        key,
        (bin = {
          mat: mesh.material,
          cast,
          receive: mesh.receiveShadow,
          order: mesh.renderOrder,
          P: [],
          N: [],
          C: [],
          G: [],
          I: [],
          sculpted: false,
        }),
      );
    }
    let map = seen.get(key);
    if (!map) {
      seen.set(key, (map = new Map()));
    }
    const N = g.attributes.normal?.array,
      C = g.attributes.color?.array,
      G = g.attributes.aG?.array;
    for (let j = 0; j < 3; j++) {
      const v = ix[i + j];
      let n = map.get(v);
      if (n === undefined) {
        map.set(v, (n = bin.P.length / 3));
        world(v, a);
        bin.P.push(a[0], a[1], a[2]);
        if (N) {
          const x = N[v * 3],
            z = N[v * 3 + 2];
          bin.N.push(c * x + s * z, N[v * 3 + 1], c * z - s * x);
        }
        if (C) {
          bin.C.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]);
        }
        if (G) {
          bin.sculpted = true;
          bin.G[n * 4] = G[v * 4];
          bin.G[n * 4 + 1] = G[v * 4 + 1];
          bin.G[n * 4 + 2] = G[v * 4 + 2];
          bin.G[n * 4 + 3] = G[v * 4 + 3];
        }
      }
      bin.I.push(n);
    }
  }
  g.dispose();
}
function add(m, bin, ink) {
  const g = new THREE.BufferGeometry(),
    n = bin.P.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(bin.P, 3));
  if (bin.N.length) {
    g.setAttribute('normal', new THREE.Float32BufferAttribute(bin.N, 3));
  }
  if (bin.C.length) {
    g.setAttribute('color', new THREE.Float32BufferAttribute(bin.C, 3));
  }
  if (bin.sculpted) {
    const G = new Uint8Array(n * 4);
    for (let i = 0; i < G.length; i++) {
      G[i] = bin.G[i] || 0;
    }
    g.setAttribute('aG', new THREE.BufferAttribute(G, 4, true));
  }
  g.setIndex(bin.I);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const o = new THREE.Mesh(g, bin.mat);
  o.castShadow = bin.cast;
  o.receiveShadow = bin.receive;
  o.renderOrder = bin.order;
  o.matrixAutoUpdate = false;
  m.root.add(o);
  m.cells.push({ o, box: g.boundingBox, far: bin.mat === ink ? INK_FAR : 1e9 });
}
// before every picture of the scene. far: where the fog has swallowed everything
export function shown(m, eye, far) {
  for (const q of m?.cells || []) {
    hide(q.o, q.box, eye, Math.min(far, q.far));
  }
  for (const q of m?.loose || []) {
    const g = q.o.geometry;
    if (!g.boundingSphere) {
      g.computeBoundingSphere();
    }
    const s = BALL.copy(g.boundingSphere).applyMatrix4(q.o.matrixWorld),
      d = Math.min(far, q.far) + s.radius;
    // not loaded yet (no size): shown
    q.o.layers.mask = (s.center.x - eye.x) ** 2 + (s.center.z - eye.z) ** 2 > d * d ? 2 : 1;
  }
  // the blocks of a building too
  for (const q of m?.builds || []) {
    hide(q.mesh, q.box, eye, far);
  }
}
function hide(o, b, eye, far) {
  const x = Math.max(b.min.x - eye.x, 0, eye.x - b.max.x),
    z = Math.max(b.min.z - eye.z, 0, eye.z - b.max.z);
  o.layers.mask = x * x + z * z < far * far ? 1 : 2;
}
