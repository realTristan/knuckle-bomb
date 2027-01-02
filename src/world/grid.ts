// Blocks and their instanced meshes: finish() turns the plans of a map file into typed arrays and one InstancedMesh per
// building, the write functions change one block, flush() hands the changed part to the GPU once a frame.
// Called by world.ts (making a map), damage.ts and regrow.ts. State is on the map object only.
// Careful: m.grid holds block id + 1 (0 empty), STATIC for what never breaks, PUT (regrow.ts) for a player's block.

import * as THREE from 'three';
import { N, HALF, TALL, STATIC, cellAt, hash, cube, mats } from './build.ts';
import { HP, HP_GLASS, col, tmpP } from '../world.ts';
import { PUT } from './regrow.ts';
import { checkSigns } from './signs.ts';
import { bend } from './bend.ts';
import { st } from './state.ts';

// ------------------------------------------------------------------ building a map

/** Turns the plans of a new map into blocks and meshes. */
export function finish(map, plans) {
  let n = 0;
  // two plans in one place: the later one wins, or the faces would flicker
  const taken = new Set<string>();
  for (const p of [...plans].reverse()) {
    for (const k of [...p.cells.keys()]) {
      if (taken.has(k)) {
        p.cells.delete(k);
      } else {
        taken.add(k);
      }
    }
  }
  bend(map, plans);
  for (const p of plans) {
    n += p.cells.size;
  }
  Object.assign(map, {
    n,
    X: new Int8Array(n),
    Y: new Uint8Array(n),
    Z: new Int8Array(n),
    B: new Uint8Array(n),
    on: new Uint8Array(n).fill(1),
    due: new Uint8Array(n),
    hp: new Uint8Array(n),
    A: new Float32Array(n).fill(1),
    SX: new Float32Array(n),
    SZ: new Float32Array(n),
    C: new Float32Array(n * 3),
    glass: new Uint8Array(n),
    sc: new Uint8Array(n),
    slope: new Uint8Array(n),
    doom: new Float32Array(n),
    seen: new Uint8Array(n),
    stack: new Int32Array(n),
    base: new Uint8Array(n),
    rest: new Uint16Array(n),
    popT: new Float32Array(n),
    pops: [],
    flat: null,
    bent: null,
    K: null,
    smooth: null,
  });
  if (plans.some((p) => p.o.shape && p.cells.size)) {
    map.bent = new Uint8Array(n);
    map.K = new Int8Array(n * 24);
  }
  let id = 0;
  plans.forEach((p, b) => {
    // bottom row first and shuffled inside a row, which is also the order it grows back in
    const L = [...p.cells.values()]
      .map((c) => ({ ...c, k: hash(c.x * 73 + c.y * 31, c.z + 99) }))
      .sort((a, c) => a.y - c.y || a.k - c.k || a.x - c.x || a.z - c.z);
    const s = id;
    const smooth = p.o.smooth;
    for (const c of L) {
      // no lines round a block that is part of a round or curved thing
      if (smooth && (smooth === 1 || smooth(c.x, c.y, c.z))) {
        (map.smooth ||= new Uint8Array(n))[id] = 1;
      }
      map.X[id] = c.x;
      map.Y[id] = c.y;
      map.Z[id] = c.z;
      map.B[id] = b;
      map.A[id] = c.a;
      map.SX[id] = c.bx;
      map.SZ[id] = c.bz;
      map.slope[id] = c.a != 1 || c.bx || c.bz ? 1 : 0;
      if (c.bend?.some((v) => v)) {
        map.bent[id] = 1;
        map.K.set(c.bend, id * 24);
      }
      map.glass[id] = c.glass;
      map.hp[id] = c.glass ? HP_GLASS : HP;
      col
        .set(c.c)
        .offsetHSL(0, 0, map.smooth?.[id] ? 0 : (c.k - 0.5) * 0.036)
        .toArray(map.C, id * 3);
      map.grid[cellAt(c.x + HALF, c.y, c.z + HALF)] = id + 1;
      id++;
    }
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      g.setAttribute(k, cube.attributes[k]);
    }
    g.setIndex(cube.index);
    const aS = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4);
    g.setAttribute('aS', aS);
    const bent = !!p.o.shape && L.length > 0;
    if (bent) {
      packCorners(g, map, s, L.length);
    }
    const mesh = new THREE.InstancedMesh(g, bent ? mats.bent : mats.block, L.length);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 3), 3);
    for (const a of [mesh.instanceMatrix, mesh.instanceColor, aS]) {
      a.setUsage(THREE.DynamicDrawUsage);
    }
    mesh.customDepthMaterial = bent ? mats.bentDepth : mats.depth;
    // only there to be stood on: something sculpted is drawn in its place
    mesh.visible = !p.o.unseen;
    mesh.castShadow = mesh.receiveShadow = true;
    const box = new THREE.Box3();
    for (const c of L) {
      box.expandByPoint(tmpP.set(c.x, c.y, c.z));
      box.expandByPoint(tmpP.set(c.x + 1, c.y + 1, c.z + 1));
    }
    mesh.boundingBox = box;
    mesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    map.root.add(mesh);
    const q = {
      name: p.name,
      i: b,
      s,
      e: id,
      mesh,
      aS,
      box,
      hard: !!p.o.hard,
      carries: 0,
      lost: 0,
      due: 0,
      burnt: 0,
      hitAt: -99,
      wait: map.wait,
      grow: null,
      lo: 1e9,
      hi: -1,
      ulo: 1e9,
      uhi: -1,
    };
    mesh.onBeforeRender = () => {
      q.ulo = 1e9;
      q.uhi = -1;
    };
    map.builds.push(q);
  });
  // what stands on the ground or holds on to something that never breaks
  for (let i = 0; i < n; i++) {
    if (!map.Y[i]) {
      map.base[i] = 1;
      continue;
    }
    for (const d of NEAR) {
      const v = gridAt(map, map.X[i] + d[0], map.Y[i] + d[1], map.Z[i] + d[2]);
      if (v == STATIC || (v && map.builds[map.B[v - 1]].hard)) {
        map.base[i] = 1;
      }
    }
  }
  // a container stands on the ship, a bridge ends at a tree house: if that goes, this falls too
  for (let i = 0; i < n; i++) {
    if (!map.base[i]) {
      for (const [a, b, c] of UNDER) {
        const v = gridAt(map, map.X[i] + a, map.Y[i] + b, map.Z[i] + c);
        if (v && map.B[v - 1] != map.B[i]) {
          map.rest[i] = v;
          map.builds[map.B[v - 1]].carries |= 1 << map.B[i];
          break;
        }
      }
    }
  }
  for (let i = 0; i < n; i++) {
    writeBlock(map, i, 1);
  }
  flush(map);
}
// the corner offsets of a building, one corner in one float: three bytes, 128 = not moved
function packCorners(g, map, from, count) {
  const a = [new Float32Array(count * 4), new Float32Array(count * 4)];
  for (let i = 0; i < count; i++) {
    for (let c = 0; c < 8; c++) {
      const o = (from + i) * 24 + c * 3;
      a[c >> 2][i * 4 + (c & 3)] = map.K[o] + 128 + 256 * (map.K[o + 1] + 128) + 65536 * (map.K[o + 2] + 128);
    }
  }
  g.setAttribute('aK0', new THREE.InstancedBufferAttribute(a[0], 4));
  g.setAttribute('aK1', new THREE.InstancedBufferAttribute(a[1], 4));
}
function openSides(m, id) {
  const i = m.X[id] + HALF,
    j = m.Y[id],
    k = m.Z[id] + HALF;
  const gone = (a, b, c) => {
    if (b < 0) {
      return 0;
    }
    if (a < 0 || c < 0 || a >= N || c >= N || b >= TALL) {
      return 1;
    }
    const v = m.grid[cellAt(a, b, c)];
    return !v || (v != STATIC && (v >= PUT || !m.on[v - 1])) ? 1 : 0;
  };
  return (
    gone(i + 1, j, k) +
    2 * gone(i - 1, j, k) +
    4 * gone(i, j + 1, k) +
    8 * gone(i, j - 1, k) +
    16 * gone(i, j, k + 1) +
    32 * gone(i, j, k - 1) +
    64 * m.glass[id] +
    128 * (m.smooth?.[id] || 0)
  );
}
function touch(q, id) {
  if (id < q.lo) {
    q.lo = id;
  }
  if (id > q.hi) {
    q.hi = id;
  }
}
function writeSides(m, id) {
  const q = m.builds[m.B[id]],
    o = (id - q.s) * 4,
    a = q.aS.array;
  a[o] = m.A[id];
  a[o + 1] = m.SX[id];
  a[o + 2] = m.SZ[id];
  a[o + 3] = openSides(m, id);
  touch(q, id);
}
/** Size of one block on screen, 0 hides it. */
export function writeScale(m, id, s) {
  const q = m.builds[m.B[id]],
    o = (id - q.s) * 16,
    a = q.mesh.instanceMatrix.array;
  a[o] = a[o + 5] = a[o + 10] = s;
  a[o + 15] = 1;
  a[o + 12] = m.X[id] + 0.5;
  a[o + 13] = m.Y[id] + 0.5;
  a[o + 14] = m.Z[id] + 0.5;
  touch(q, id);
}
/** Colour of one block, darker when scorched. */
export function writeColor(m, id) {
  const q = m.builds[m.B[id]],
    o = (id - q.s) * 3,
    a = q.mesh.instanceColor.array,
    k = m.sc[id],
    c = m.C;
  a[o] = k ? c[id * 3] * 0.25 + 0.04 : c[id * 3];
  a[o + 1] = k ? c[id * 3 + 1] * 0.25 + 0.022 : c[id * 3 + 1];
  a[o + 2] = k ? c[id * 3 + 2] * 0.25 + 0.06 : c[id * 3 + 2];
  touch(q, id);
}
/** Place, size and slope of one block. */
export function writeBlock(m, id, s) {
  writeScale(m, id, s);
  writeSides(m, id);
  writeColor(m, id);
}
const UNDER = [
  [0, -1, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];
export const NEAR = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
/** Grid value at a point in metres. */
export const gridAt = (m, x, y, z) => {
  const i = x + HALF,
    k = z + HALF;
  return i < 0 || k < 0 || y < 0 || i >= N || k >= N || y >= TALL ? 0 : m.grid[cellAt(i, y, k)];
};
/** Block next to this one in direction d. */
export function neighbour(m, id, d) {
  const i = m.X[id] + HALF + d[0],
    j = m.Y[id] + d[1],
    k = m.Z[id] + HALF + d[2];
  if (i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= TALL) {
    return -1;
  }
  const v = m.grid[cellAt(i, j, k)];
  return !v || v >= PUT ? -1 : v - 1;
}
/** Redraws which sides of the blocks around are open. */
export function refreshAround(m, id) {
  for (const d of NEAR) {
    const o = neighbour(m, id, d);
    if (o >= 0) {
      writeSides(m, o);
    }
  }
}
// hand only the changed part of each buffer to the GPU
export function flush(m) {
  let any = false;
  for (const q of m.builds) {
    if (q.hi < 0) {
      continue;
    }
    any = true;
    q.ulo = Math.min(q.ulo, q.lo);
    q.uhi = Math.max(q.uhi, q.hi);
    q.lo = 1e9;
    q.hi = -1;
    const n = q.uhi - q.ulo + 1,
      o = q.ulo - q.s;
    for (const a of [q.mesh.instanceMatrix, q.mesh.instanceColor, q.aS]) {
      a.updateRanges.length = 0;
      a.addUpdateRange(o * a.itemSize, n * a.itemSize);
      a.needsUpdate = true;
    }
  }
  if (any) {
    st.shadowDirty = true;
    checkSigns(m);
  }
}
