// The track, gates, signs, boxes, rockets and peels as meshes. Looks only; shapes come from track.ts.
import * as THREE from 'three';
import { paint } from '../../rules.ts';
import { V } from '../../core.ts';
import { inkMat } from '../../toon.ts';
import { geo } from '../../things.ts';
import { mats, thing } from '../../world/build.ts';
import { ONE, M4, COL, C, Q, E, S, WIDE, NONE, X, PI, CP } from './state.ts';
import { many } from './drive.ts';
import { mod } from './track.ts';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// Places one instance of an instanced mesh
export const put = (o, i, x, y, z, yaw, pitch, roll = 0, s = ONE) =>
  o.setMatrixAt(i, M4.compose(C.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), s));
// one half of a piece of track. side -1 or 1
export function halfPiece(i, side, drop, turn) {
  const s = S.seg[i],
    n = i * 2 + (side > 0 ? 1 : 0),
    gone = drop > 40;
  const yaw = Math.atan2(s.dx, s.dz),
    pitch = -Math.atan2(s.q.y - s.p.y, s.l);
  put(
    S.deck,
    n,
    s.mid.x + (s.side.x * side * WIDE) / 2,
    s.mid.y - 0.35 - drop,
    s.mid.z + (s.side.z * side * WIDE) / 2,
    yaw,
    pitch + turn * 0.6,
    turn,
    gone ? NONE : ONE,
  );
  put(
    S.curb,
    n,
    s.mid.x + s.side.x * side * (WIDE - 0.15),
    s.mid.y + 0.45 - drop,
    s.mid.z + s.side.z * side * (WIDE - 0.15),
    yaw,
    pitch + turn * 0.6,
    turn,
    gone ? NONE : ONE,
  );
  S.deck.instanceMatrix.needsUpdate = S.curb.instanceMatrix.needsUpdate = true;
}
// what shows where the track will go: a red glow on the doomed pieces, ramps before gaps, arrows on the half that stays
function warnings(long, ink, chevron) {
  const all = S.holes.flat();
  S.glow = new THREE.InstancedMesh(
    box(WIDE - 0.2, 0.12, long),
    new THREE.MeshBasicMaterial({ color: '#ff2a3d', transparent: true, opacity: 0.6, depthWrite: false }),
    all.reduce((n, h) => n + h.len * 2, 0) || 1,
  );
  S.glow.frustumCulled = false;
  X.layer.add(S.glow);
  for (let i = 0; i < S.glow.count; i++) {
    put(S.glow, i, 0, 0, 0, 0, 0, 0, NONE);
  }
  const ramps = many(
    paint([
      [box(WIDE * 2 - 1.2, 0.3, long), '#ffcb1f'],
      [chevron(), '#ee2f78', -2.4, 0.3, 0],
      [chevron(), '#ee2f78', 2.4, 0.3, 0],
    ]),
    5,
    ink,
  );
  const arrows = many(paint([[chevron(), '#ffcb1f']]), 16, ink);
  for (let i = 0; i < 5; i++) {
    put(ramps, i, 0, 0, 0, 0, 0, 0, NONE);
  }
  for (let i = 0; i < 16; i++) {
    put(arrows, i, 0, 0, 0, 0, 0, 0, NONE);
  }
  let g = 0,
    r = 0,
    a = 0;
  for (const h of all) {
    h.glow = g;
    g += h.len * 2;
    h.signs = [];
    const s = S.seg[mod(h.i - 1)],
      yaw = Math.atan2(s.dx, s.dz),
      pitch = -Math.atan2(s.q.y - s.p.y, s.l);
    if (!h.keep && r < 5) {
      h.signs.push({ o: ramps, n: r++, p: V(s.mid.x, s.mid.y + 0.55, s.mid.z), yaw, pitch: pitch - 0.3 });
    } else if (h.keep) {
      for (let back = 1; back < 3 && a < 16; back++) {
        const q = S.seg[mod(h.i - back)],
          x = ((h.keep == 1 ? -1 : 1) * WIDE) / 2;
        h.signs.push({
          o: arrows,
          n: a++,
          p: V(q.mid.x + q.side.x * x, q.mid.y + 0.1, q.mid.z + q.side.z * x),
          yaw: Math.atan2(q.dx, q.dz),
          pitch: -Math.atan2(q.q.y - q.p.y, q.l),
        });
      }
    }
  }
}
// many of one sculpted thing, placed with put()
function sculpted(name, n) {
  const [g, q] = geo(name),
    o = new THREE.InstancedMesh(g, mats.decor, n),
    line = new THREE.InstancedMesh(q, mats.ink, n);
  line.instanceMatrix = o.instanceMatrix;
  for (let i = 0; i < n; i++) {
    o.setColorAt(i, COL.set('#fff'));
  }
  o.castShadow = true;
  o.frustumCulled = line.frustumCulled = false;
  o.userData.shared = line.userData.shared = true;
  o.add(line);
  X.layer.add(o);
  return o;
}
// Makes the whole track once per race
export function build() {
  const { N, seg } = S,
    ink = inkMat(0.08),
    long = seg[0].l + 0.7;
  S.deck = many(
    paint([
      [box(WIDE, 0.7, long), '#554a78'],
      [box(WIDE - 0.5, 0.1, long * 0.45), '#6a5e92', 0, 0.34, 0],
    ]),
    N * 2,
    ink,
  );
  S.curb = many(
    paint([
      [box(0.6, 0.9, long * 0.5), '#ff3d5e', 0, 0, long * 0.25],
      [box(0.6, 0.9, long * 0.5), '#fff6e6', 0, 0, -long * 0.25],
    ]),
    N * 2,
    ink,
  );
  for (let i = 0; i < N; i++) {
    halfPiece(i, -1, 0, 0);
    halfPiece(i, 1, 0, 0);
  }
  // the line
  const flag = [];
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 2; j++) {
      flag.push([
        box(WIDE / 6, 0.08, 0.7),
        (i + j) % 2 ? '#1c1230' : '#fff6e6',
        -WIDE + ((i + 0.5) * WIDE) / 6,
        0,
        j * 0.7,
      ]);
    }
  }
  const s0 = seg[0],
    line = many(paint(flag), 1, ink);
  put(line, 0, s0.p.x, s0.p.y + 0.06, s0.p.z, Math.atan2(s0.dx, s0.dz), 0);
  S.gates = sculpted('modes_gate', N / CP);
  for (let g = 0; g < N / CP; g++) {
    const s = seg[g * CP];
    put(S.gates, g, s.p.x, s.p.y, s.p.z, Math.atan2(s.dx, s.dz), 0, 0);
  }
  const arrow = new THREE.Shape(
    [
      [-1.6, -1],
      [0, 0.6],
      [1.6, -1],
      [1.6, 0],
      [0, 1.6],
      [-1.6, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const chevron = () => new THREE.ExtrudeGeometry(arrow, { depth: 0.12, bevelEnabled: false }).rotateX(PI / 2);
  const pads = many(
    paint([
      [box(6, 0.12, 3.6), '#ff8a1e'],
      [chevron(), '#ffcb1f', 0, 0.2, 0],
      [chevron(), '#fff6e6', 0, 0.19, -1.4],
    ]),
    S.pads.length,
    ink,
  );
  S.pads.forEach((i, n) => {
    const s = seg[i];
    put(pads, n, s.mid.x, s.mid.y + 0.04, s.mid.z, Math.atan2(s.dx, s.dz), -Math.atan2(s.q.y - s.p.y, s.l));
  });
  warnings(long, ink, chevron);
  S.boxes = [];
  for (const i of S.rows) {
    for (const side of [-3.4, 0, 3.4]) {
      S.boxes.push({ p: seg[i].mid.clone().addScaledVector(seg[i].side, side), back: 0 });
    }
  }
  S.cubes = sculpted('modes_itembox', S.boxes.length);
  // those that fly and lie around, one by one
  const one = (name, n, size = 1) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const o = thing(name);
      o.traverse((q) => {
        q.userData.shared = true;
      });
      o.scale.setScalar(size);
      o.visible = false;
      X.layer.add(o);
      out.push(o);
    }
    return out;
  };
  S.rocketMesh = one('modes_zoomer', 8);
  S.peelMesh = one('modes_peel', 16, 1.6);
}
