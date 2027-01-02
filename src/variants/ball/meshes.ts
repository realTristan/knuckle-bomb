// What is drawn: balls, their landing rings and the two goals. build() may be called again (restore), so drop() first.
import * as THREE from 'three';
import { mats, Batch, thing } from '../../world/build.ts';
import { WIDE, HIGH, DEEP, view, setView, goals, X } from './state.ts';

// ---------- drawing ----------
// sculpted, see tools/things/modes.js. Each use a mesh of its own, drop() must leave its shape alone
const sculpted = (name, tint = '') => {
  const o = thing(name, tint);
  o.traverse((q) => {
    q.userData.shared = true;
  });
  return o;
};
function goalMesh(g, c) {
  const b = new Batch(),
    w = WIDE / 2,
    tx = -g.nz,
    tz = g.nx;
  const at = (l, y, d) => [g.x + tx * l - g.nx * d, g.y + y, g.z + tz * l - g.nz * d];
  b.thing('modes_goal', g.x, g.y, g.z, Math.atan2(g.nx, g.nz), 1, c);
  // the net and its ropes
  for (const s of [-w, w]) {
    for (const y of [1.6, 3.2]) {
      b.beam('#fff6e6', 0.05, at(s, y, 0), at(s, y, DEEP), 0, 4);
    }
  }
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
    o.traverse((m) => m.userData.shared || m.geometry?.dispose());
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
    balls: [sculpted('modes_ball'), sculpted('modes_goldball')],
    rings: [ring('#fff6e6'), ring('#ffcb1f')],
    goals: goals.map((g, t) => goalMesh(g, col(t))),
  });
  for (const m of view.balls) {
    m.visible = false;
  }
  X.layer.add(...view.balls, ...view.rings, ...view.goals);
}
