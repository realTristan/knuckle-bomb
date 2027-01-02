// The meshes of all events, built once at start and only shown while their event runs.
// Careful: an event must hide what it showed in its end(), which also runs when the match ends in the middle of it.
import * as THREE from 'three';
import { V, rng, PAL } from '../core.ts';
import { G } from './state.ts';
import { paint } from '../rules.ts';
import { toon, inkMat } from '../toon.ts';

// ---------- shared pools, built once ----------
export const M4 = new THREE.Matrix4();

const Q = new THREE.Quaternion();

const E = new THREE.Euler();

const S = V();

export const T = V();

export const COL = new THREE.Color();

export const pianos = [];

export const rocks = [];

export let marks;

export let rings;

export let cubes;

export let tiles;

export let nanas;

export let nanaInk;

export let bomb;

export let ring;

export function put(mesh, i, x, y, z, s, rx = 0, ry = 0, rz = 0) {
  mesh.setMatrixAt(
    i,
    M4.compose(T.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? S.setScalar(s) : s),
  );
}

function instanced(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.visible = false;
  m.count = n;
  G.scene.add(m);
  return m;
}

const flat = (o = {}) =>
  new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    ...o,
  });

// landing marker: a filled disc, and two white rings
function bands(list) {
  const pos = [];
  for (const [a, b, y] of list) {
    for (let i = 0; i < 40; i++) {
      const p = (i / 40) * Math.PI * 2,
        q = ((i + 1) / 40) * Math.PI * 2;
      const at = (r, t) => pos.push(Math.cos(t) * r, y, Math.sin(t) * r);
      at(a, p);
      at(b, q);
      at(b, p);
      at(a, p);
      at(a, q);
      at(b, q);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

export function buildMeshes() {
  marks = instanced(bands([[0, 0.95, 0]]), flat({ opacity: 0.55, side: THREE.DoubleSide }), 24);
  rings = instanced(
    bands([
      [0.55, 0.62, 0.02],
      [0.93, 1, 0.02],
    ]),
    flat({ opacity: 0.9, side: THREE.DoubleSide }),
    24,
  );
  rings.instanceMatrix = marks.instanceMatrix;
  for (let i = 0; i < 24; i++) {
    marks.setColorAt(i, COL.set('#fff'));
  }
  // the shapes may still be on their way here, they fill up in place
  if (G.assets?.geo.piano) {
    for (let i = 0; i < 8; i++) {
      pianos.push(hide(G.assets.mesh('piano')));
    }
  }
  const ico = new THREE.IcosahedronGeometry(1.25, 1),
    a = ico.attributes.position,
    r = rng(9),
    seen = new Map();
  for (let i = 0; i < a.count; i++) {
    const k = [a.getX(i), a.getY(i), a.getZ(i)].map((x) => x.toFixed(2)).join();
    if (!seen.has(k)) {
      seen.set(k, 0.82 + r() * 0.34);
    }
    const s = seen.get(k);
    a.setXYZ(i, a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s);
  }
  ico.computeVertexNormals();
  const rock = paint([[ico, '#6b4a5e']]),
    rockMat = toon(),
    rockInk = inkMat(0.08);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(rock.geo, rockMat);
    m.castShadow = true;
    m.add(new THREE.Mesh(rock.ink, rockInk));
    rocks.push(hide(m));
  }
  const cube = paint([[new THREE.BoxGeometry(1, 1, 1), '#ffffff']]).geo;
  cubes = instanced(cube, toon(), 90);
  const rc = rng(4),
    pal = [PAL.pink, PAL.orange, PAL.purple, PAL.cream, PAL.yel];
  for (let i = 0; i < 90; i++) {
    cubes.setColorAt(i, COL.set(pal[(rc() * pal.length) | 0]));
  }
  cubes.castShadow = true;
  tiles = instanced(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), flat({ opacity: 0.6 }), 144);
  for (let i = 0; i < 144; i++) {
    tiles.setColorAt(i, COL.set('#fff'));
  }
  if (G.assets?.geo.banana) {
    nanas = instanced(G.assets.geo.banana, toon(), 30);
    nanaInk = instanced(G.assets.ink.banana, inkMat(0.03), 30);
  }
  // the banana bomb, nose down
  const fat = new THREE.SphereGeometry(1, 20, 14).scale(1, 1.45, 1),
    parts: any[][] = [[fat, PAL.yel]];
  parts.push([new THREE.CylinderGeometry(1, 1, 0.34, 20), PAL.ink, 0, 0.12, 0]);
  parts.push([new THREE.CylinderGeometry(0.62, 0.5, 0.8, 14), PAL.pink, 0, 1.6, 0]);
  parts.push([new THREE.ConeGeometry(0.3, 0.4, 10).rotateX(Math.PI), PAL.ink, 0, -1.5, 0]);
  for (let i = 0; i < 4; i++) {
    parts.push([
      new THREE.BoxGeometry(0.9, 1, 0.16).translate(0.75, 0, 0).rotateY((i * Math.PI) / 2),
      PAL.pink,
      0,
      1.9,
      0,
    ]);
  }
  const shell = paint(parts);
  bomb = new THREE.Mesh(shell.geo, toon());
  bomb.add(new THREE.Mesh(shell.ink, inkMat(0.05)));
  bomb.scale.setScalar(3);
  G.scene.add(hide(bomb));
  ring = hide(
    new THREE.Mesh(
      new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2),
      flat({ color: PAL.pink, opacity: 0.85, side: THREE.DoubleSide }),
    ),
  );
}

export function hide(m) {
  m.visible = false;
  G.scene.add(m);
  return m;
}
