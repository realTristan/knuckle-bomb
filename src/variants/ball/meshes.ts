// What is drawn: balls, their landing rings and the two goals. build() may be called again (restore), so drop() first.
import * as THREE from 'three';
import { Vinyl } from '../../world/soft.ts';
import { mats, Batch } from '../../world/build.ts';
import { R, WIDE, HIGH, DEEP, view, setView, goals, X } from './state.ts';

// ---------- drawing ----------
function ballMesh(cols, cap) {
  const b = new Vinyl();
  cols.forEach((c, i) =>
    b.add(new THREE.SphereGeometry(R, 7, 22, (i * Math.PI) / 3, Math.PI / 3), c, b.at(0, 0, 0), 0.13),
  );
  for (const s of [1, -1]) {
    b.egg(cap, 0, s * (R - 0.06), 0, 0.62, 0.16, 0.62, 0.07);
  }
  return b.mesh(mats.decor, true);
}
function goalMesh(g, c) {
  const b = new Batch(),
    w = WIDE / 2,
    tx = -g.nz,
    tz = g.nx;
  const at = (l, y, d) => [g.x + tx * l - g.nx * d, g.y + y, g.z + tz * l - g.nz * d];
  for (const s of [-w, w]) {
    b.beam(c, 0.34, at(s, 0, 0), at(s, HIGH, 0), 0.07, 10);
    b.beam(c, 0.2, at(s, HIGH, 0), at(s, HIGH * 0.7, DEEP), 0.05, 8);
    b.beam(c, 0.2, at(s, HIGH * 0.7, DEEP), at(s, 0, DEEP), 0.05, 8);
    b.beam(c, 0.16, at(s, 0.15, 0), at(s, 0.15, DEEP), 0.04, 6);
    for (const y of [1.6, 3.2]) {
      b.beam('#fff6e6', 0.05, at(s, y, 0), at(s, y, DEEP), 0, 4);
    }
  }
  b.beam(c, 0.34, at(-w, HIGH, 0), at(w, HIGH, 0), 0.07, 10);
  b.beam(c, 0.2, at(-w, HIGH * 0.7, DEEP), at(w, HIGH * 0.7, DEEP), 0.05, 8);
  b.beam(c, 0.16, at(-w, 0.15, DEEP), at(w, 0.15, DEEP), 0.04, 6);
  // a wide stripe on the ground, so the mouth reads from far away
  b.beam(c, 0.18, at(-w, 0.06, -0.6), at(w, 0.06, -0.6), 0, 6);
  for (let l = -w + 1.1; l < w; l += 1.1) {
    b.beam('#fff6e6', 0.045, at(l, HIGH, 0), at(l, HIGH * 0.7, DEEP), 0, 4);
    b.beam('#fff6e6', 0.045, at(l, HIGH * 0.7, DEEP), at(l, 0, DEEP), 0, 4);
  }
  for (let y = 1; y < HIGH * 0.7; y += 1.2) {
    b.beam('#fff6e6', 0.045, at(-w, y, DEEP), at(w, y, DEEP), 0, 4);
  }
  return b.mesh(mats.decor, true);
}
// Throws the meshes away, before building again and at the end
export function drop() {
  if (!view) {
    return;
  }
  for (const o of [...view.balls, ...view.rings, ...view.goals]) {
    o.removeFromParent();
    o.traverse((m) => m.geometry?.dispose());
  }
  for (const o of view.rings) {
    o.material.dispose();
  }
  setView(null);
}
// Makes balls, rings and goals once the goals are placed
export function build() {
  drop();
  if (!goals.length) {
    return;
  }
  const col = (t) => '#' + new THREE.Color(X.TEAMC[t]).getHexString();
  const ring = (c) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.1, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75, depthWrite: false }),
    );
    m.visible = false;
    return m;
  };
  setView({
    balls: [
      ballMesh(['#e8333f', '#fff6e6', '#4be1ff', '#fff6e6', '#ffcb1f', '#fff6e6'], '#fff6e6'),
      ballMesh(['#ffcb1f', '#ffe680', '#ff9a1f', '#ffcb1f', '#ffe680', '#ff9a1f'], '#fff6e6'),
    ],
    rings: [ring('#fff6e6'), ring('#ffcb1f')],
    goals: goals.map((g, t) => goalMesh(g, col(t))),
  });
  for (const m of view.balls) {
    m.visible = false;
  }
  X.layer.add(...view.balls, ...view.rings, ...view.goals);
}
