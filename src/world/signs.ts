// The words and signs of the map in use: all painted onto one canvas and drawn as one mesh. A sign on a wall goes away
// when the wall behind it does. world.ts calls addSigns when a map is made and drawSigns when the map changes.
// Looks only. Careful: one shared board texture, so every map change must redraw it.

import * as THREE from 'three';
import { mats, blockAt, crowd, INK, YEL, CREAM } from './build.ts';
import { M } from '../world.ts';

// ------------------------------------------------------------------ signs

// The words of the map in use on one picture, redrawn when the map changes
const board = document.createElement('canvas');
/** Paints the words of a map onto the shared board. */
export function drawSigns(map) {
  const x = board.getContext('2d'),
    w = map.words;
  x.clearRect(0, 0, 1024, 2048);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  w.forEach((s, i) => {
    const ox = (i % 2) * 512,
      oy = (i >> 1) * 128,
      num = +s > 0;
    x.font = (num ? 118 : 90) + 'px Bungee, Impact, sans-serif';
    x.fillStyle = num ? CREAM : map.labels.find((l) => l.t == s).c || YEL;
    x.lineWidth = 16;
    x.lineJoin = 'round';
    x.strokeStyle = INK;
    x.strokeText(s, ox + 256, oy + 70, 450);
    x.fillText(s, ox + 256, oy + 70, 450);
  });
  mats.sign.map.needsUpdate = true;
}
/** The texture of that board, made once. */
export function signTexture() {
  board.width = 1024;
  board.height = 2048;
  const t = new THREE.CanvasTexture(board);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  document.fonts?.load?.('80px Bungee').then(
    () => M && drawSigns(M),
    () => {},
  );
  return t;
}
// what the board behind the words is made of, by map: wood, tin or neon tubes
const BOARDS = {
  sea: 'plank',
  island: 'plank',
  temple: 'plank',
  forest: 'plank',
  mansion: 'plank',
  sky: 'plank',
  city: 'neon',
  mall: 'neon',
  park: 'neon',
  studio: 'neon',
  stop: 'neon',
  subway: 'neon',
};
// one mesh for all signs, and their boards drawn at once. A sign on a wall goes away when the wall behind it does.
export function addSigns(map) {
  map.words = [...new Set(map.labels.map((l) => l.t))].slice(0, 32);
  const L = map.labels,
    p = new Float32Array(L.length * 12),
    uv = [],
    ix = [];
  const boards = [];
  L.forEach((s, i) => {
    const k = map.words.indexOf(s.t),
      u = (k % 2) * 0.5,
      v = 1 - (k >> 1) / 16,
      w = s.w / 2,
      h = s.w / 8,
      c = Math.cos(s.ry || 0),
      q = Math.sin(s.ry || 0);
    // the words stand just in front of their board
    const off = (s.w / 8) * 0.09,
      X = s.x + q * off,
      Z = s.z + c * off,
      board = s.flat || s.bare ? -1 : boards.push([s.x, s.y, s.z, s.ry || 0, s.w / 8]) - 1;
    [
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
    ].forEach(([a, b], j) => p.set(s.flat ? [s.x + a, s.y, s.z - b] : [X + c * a, s.y + b, Z - q * a], i * 12 + j * 3));
    uv.push(u, v - 0.0625, u + 0.5, v - 0.0625, u + 0.5, v, u, v);
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    const hold = [];
    if (!s.flat) {
      for (const a of [-w * 0.7, 0, w * 0.7]) {
        const id = blockAt(map, s.x + c * a - q * 0.5, s.y, s.z - q * a - c * 0.5);
        if (id >= 0) {
          hold.push(id);
        }
      }
    }
    map.signs.push({ hold, on: true, board, o: i * 12, keep: p.slice(i * 12, i * 12 + 12) });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  map.signMesh = new THREE.Mesh(g, mats.sign);
  map.signMesh.frustumCulled = false;
  map.root.add(map.signMesh);
  if (boards.length) {
    map.root.add((map.boards = crowd('common_sign_' + (BOARDS[map.kind.replace('1v1', '')] || 'tin'), boards)));
  }
}
/** Hides signs whose wall is gone. */
export function checkSigns(m) {
  for (const s of m.signs) {
    if (!s.hold.length) {
      continue;
    }
    let ok = true;
    for (const id of s.hold) {
      if (!m.on[id]) {
        ok = false;
        break;
      }
    }
    if (ok == s.on) {
      continue;
    }
    s.on = ok;
    if (s.obj) {
      s.want = ok;
      continue;
    }
    const a = m.signMesh.geometry.attributes.position;
    for (let i = 0; i < 12; i++) {
      a.array[s.o + i] = ok ? s.keep[i] : 0;
    }
    a.needsUpdate = true;
    if (s.board >= 0) {
      for (const o of [m.boards, m.boards.children[0]]) {
        if (ok) {
          o.setMatrixAt(s.board, s.stood);
        } else {
          o.getMatrixAt(s.board, (s.stood ||= new THREE.Matrix4()));
          o.setMatrixAt(s.board, new THREE.Matrix4().makeScale(0, 0, 0));
        }
        o.instanceMatrix.needsUpdate = true;
      }
    }
  }
}
