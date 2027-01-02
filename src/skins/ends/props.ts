// The props of the shows. Every kind is one instanced mesh for all shows together: begin() empties them, each show puts
// its props in again every frame, end() uploads them. Also the ink materials and second copies a show needs.
// Owns G, tools, root (set once by init) and the four show slots.
// Careful: prop() beyond the size of a pool is silently dropped.
import * as THREE from 'three';
import { V, clamp } from '../../core.ts';
import { M, max, R, Q, E, B, PI, MOST } from './math.ts';
import { inkMat, toon } from '../../toon.ts';
import { KEYS } from './shader.ts';

// ---------- props: every kind is one instanced mesh and its outline
export let G;

let tools;

let root;

let MAT;

let INKS;

const kinds = new Map();

const OWN: Record<string, any> = {};

const hues = new Map();

const WHITE = new THREE.Color('#fff');

export const hue = (c) => {
  if (!c) {
    return WHITE;
  }
  let k = hues.get(c);
  if (!k) {
    hues.set(c, (k = new THREE.Color(c)));
  }
  return k;
};

function many(geo, mat, n, tinted?) {
  const o = new THREE.InstancedMesh(geo, mat, n);
  o.frustumCulled = false;
  o.count = 0;
  o.visible = false;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (tinted) {
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
  }
  root.add(o);
  return o;
}

function kind(name) {
  let k = kinds.get(name);
  if (k) {
    return k;
  }
  const own = OWN[name],
    geo = own?.geo || G.assets.geo[name],
    n = name == 'bar' ? 360 : 64;
  if (!geo) {
    return null;
  }
  k = { m: many(geo, own?.mat || MAT, n, !own?.mat), i: null };
  if (own?.mat) {
    k.m.renderOrder = 6;
  }
  const line = own ? own.ink : G.assets.ink[name];
  if (line) {
    k.i = many(line, INKS, n);
    k.i.instanceMatrix = k.m.instanceMatrix;
  }
  kinds.set(name, k);
  return k;
}

function propM(name, m, c) {
  const k = kind(name),
    i = k ? k.m.count : 0;
  if (!k || i >= k.m.instanceMatrix.count) {
    return;
  }
  m.toArray(k.m.instanceMatrix.array, i * 16);
  if (k.m.instanceColor) {
    hue(c).toArray(k.m.instanceColor.array, i * 3);
  }
  k.m.count++;
}

const sizes = V();

// q: turned like this, sx sy sz: how big, c: colour it is multiplied with
export const propQ = (name, p, q, sx, sy, sz, c?) =>
  propM(name, M.compose(p, q, sizes.set(max(sx, 0.0001), max(sy, 0.0001), max(sz, 0.0001))), c);

export const prop = (name, x, y, z, rx, ry, rz, s, c?) =>
  propQ(name, R.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s, s, s, c);

// a glowing stick from a to b
export function stick(a, b, w, h, c) {
  const l = B.subVectors(b, a).length();
  if (l < 0.001) {
    return;
  }
  Q.setFromEuler(E.set(-Math.asin(clamp(B.y / l, -1, 1)), Math.atan2(B.x, B.z), 0));
  propQ('bar', R.addVectors(a, b).multiplyScalar(0.5), Q, w, h, l, c);
}

// call begin before the shows of a frame take their step, and end after
export function begin() {
  for (const k of kinds.values()) {
    k.m.count = 0;
  }
}

export function end() {
  for (const k of kinds.values()) {
    const n = k.m.count;
    k.m.visible = n > 0;
    if (k.i) {
      k.i.count = n;
      k.i.visible = n > 0;
    }
    if (!n) {
      continue;
    }
    k.m.instanceMatrix.needsUpdate = true;
    if (k.m.instanceColor) {
      k.m.instanceColor.needsUpdate = true;
    }
  }
}

// the props move to another scene, for a preview. Not while a show is running
export const stage = (scene) => scene.add(root);

// ---------- materials for the outline of a monke in a show, and for a second copy of it
export const slots = [];

function outline(u?) {
  const m = inkMat(0.024),
    own = m.userData.u;
  tools.fadeable(m, own, 'monkeink');
  if (u) {
    tie(own, u);
  }
  return m;
}

export function tie(own, u) {
  for (const k of KEYS) {
    own[k].value = u[k].value;
  }
  own.uA.value = u.uA.value;
}

export function copyMats(skin) {
  const a = toon({ skin }),
    b = toon({ skin }),
    u = a.userData.u;
  tools.fadeable(a, u);
  b.userData.u = u;
  b.onBeforeCompile = (s, r) => a.onBeforeCompile(s, r);
  b.customProgramCacheKey = () => a.customProgramCacheKey();
  return { u, a, b, inks: [outline(u), outline(u)] };
}

export function init(g, t) {
  G = g;
  tools = t;
  root = new THREE.Group();
  root.matrixAutoUpdate = false;
  G.scene.add(root);
  MAT = toon();
  INKS = inkMat(0.009);
  // baked meshes keep colours as square roots, with an alpha. Same here, so that they all share one program
  const own = (name, parts, glow?) => {
    const { geo, ink } = tools.paint(parts),
      c = geo.attributes.color,
      a = new Float32Array(c.count * 4).fill(1);
    for (let i = 0; i < c.count; i++) {
      for (let k = 0; k < 3; k++) {
        a[i * 4 + k] = c.array[i * 3 + k] ** 0.5;
      }
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(a, 4));
    if (glow) {
      const m = geo.attributes.aM;
      for (let i = 0; i < m.count; i++) {
        m.setZ(i, 1);
      }
    }
    OWN[name] = { geo, ink: glow ? null : ink };
  };
  own('bar', [[new THREE.BoxGeometry(1, 1, 1), '#ffffff']], 1);
  // one metre of old board, a third of its size because outlines grow with a prop
  const edge = new THREE.Shape(
    [
      [-0.06, -0.18],
      [0.04, -0.166],
      [0.06, -0.18],
      [0.066, 0.1],
      [0.05, 0.18],
      [-0.02, 0.172],
      [-0.06, 0.18],
      [-0.066, -0.05],
    ].map((q) => new THREE.Vector2(...q)),
  );
  const nail = (x, z) => [new THREE.CylinderGeometry(0.007, 0.007, 0.006, 8), '#3b2a3a', x, 0.018, z],
    groove = (x, z, l) => [new THREE.BoxGeometry(0.004, 0.002, l), '#7a4420', x, 0.0165, z];
  own('plank', [
    [
      new THREE.ExtrudeGeometry(edge, { depth: 0.018, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 })
        .rotateX(PI / 2)
        .translate(0, 0.011, 0),
      '#b8763c',
    ],
    nail(-0.035, -0.15),
    nail(0.035, -0.155),
    nail(-0.035, 0.15),
    nail(0.03, 0.155),
    groove(-0.02, -0.04, 0.17),
    groove(0.022, 0.05, 0.15),
    groove(0.004, 0.1, 0.06),
  ]);
  OWN.ice = tools.ice;
  OWN.bubble = tools.bubble;
  for (let i = 0; i < MOST; i++) {
    slots.push({ busy: false, inks: [outline(), outline()], copies: [] });
  }
  // never drawn: they are only here so that the browser builds the few programs of their own before the first match
  const warmed = new THREE.Group();
  warmed.visible = false;
  const skin = G.assets.ink.m0_0;
  warmed.add(new THREE.SkinnedMesh(skin, slots[0].inks[0]), new THREE.Mesh(skin, slots[0].inks[1]));
  root.add(warmed);
}
