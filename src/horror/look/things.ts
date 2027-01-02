// Horror, the look: batteries, peels and guns on the floor, and the one-off effects that deeds, events and cuts ask for:
// flash, boo, slip, stare.
import { paint } from '../../rules.ts';
import * as THREE from 'three';
import { at, S, L, A, K, Q, UP, flashes, ghosts, C } from './shared.ts';
import { geo } from '../../things.ts';
import { many } from './batches.ts';
import { mats } from '../../world/build.ts';
import { lying, gunMesh } from './players.ts';
import { V, rr } from '../../core.ts';

// Geometry of a peel.
export const peelShape = () =>
  paint([
    [new THREE.CylinderGeometry(0.05, 0.09, 0.26, 7).translate(0, 0.34, 0), '#8a5a2a'],
    [new THREE.SphereGeometry(0.15, 10, 7).scale(1, 1.1, 1).translate(0, 0.2, 0), '#ffe27a'],
    ...[0, 1, 2, 3].flatMap((i) => {
      const a = (i * Math.PI) / 2 + 0.3,
        c = Math.cos(a),
        s = Math.sin(a);
      return [
        [
          at(new THREE.SphereGeometry(0.2, 8, 6).scale(1.3, 0.28, 0.7), c * 0.24, 0.17, s * 0.24, 0, -a, -0.45),
          '#ffcb1f',
        ],
        [
          at(new THREE.SphereGeometry(0.17, 8, 6).scale(1.3, 0.22, 0.62), c * 0.5, 0.05, s * 0.5, 0, -a, 0.1),
          '#ffb31a',
        ],
      ];
    }),
  ]);
// many of one sculpted thing, see js/things.js
export function sculpted(name, n) {
  const [g, ink] = geo(name);
  return many({ geo: g, ink }, mats.decor, n, mats.ink);
}
// Every frame: what lies on the floor.
export function drawThings() {
  const D = S(),
    see = D.phase != 'wait' && L.G.horror.role(L.G.me) != 'monster';
  for (const o of lying.values()) {
    o.visible = false;
  }
  if (see) {
    for (const [i, q] of D.items.entries()) {
      if (L.G.time < q.back) {
        continue;
      }
      const y = L.G.world.float(q.p.x, q.p.z, q.p.y + 0.6) + 0.35 + Math.sin(L.t * 2.2 + q.p.x) * 0.1;
      if (q.k == 'gun') {
        const o = gunMesh(i, q.w);
        if (o) {
          o.visible = true;
          o.position.set(q.p.x, y + 0.45, q.p.z);
          o.rotation.y = L.t * 0.9 + q.p.z;
        }
        L.glows.put(A.set(q.p.x, y + 0.45, q.p.z), K.set('#ff7ab8'), 2.6, 0.36 + Math.sin(L.t * 3 + q.p.x) * 0.08);
        continue;
      }
      (q.k == 'bat' ? L.bats : L.peels).put(
        A.set(q.p.x, y, q.p.z),
        Q.setFromAxisAngle(UP, L.t * 1.5 + q.p.z),
        q.k == 'bat' ? 1 : 0.85,
      );
      L.glows.put(
        A.setY(y + 0.35),
        K.set(q.k == 'bat' ? '#4be1ff' : '#ffcb1f'),
        2,
        0.34 + Math.sin(L.t * 3 + q.p.x) * 0.08,
      );
    }
  }
  for (const q of D.peels) {
    L.peels.put(q.p, Q.setFromAxisAngle(UP, q.p.x * 7), 1);
  }
}

// ---------- called from js/horror.js ----------
export const flash = (p, dir) => {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), dir.lengthSq() ? dir : V(0, 0, -1));
  flashes.push({ p: V(p.p.x, p.p.y + 1.7, p.p.z).addScaledVector(dir, 0.8), q, t: 0, mine: p.id === L.G.me });
};
// A ghost shouted at p.
export function boo(p) {
  const at = V(p.x, p.y + 1.5, p.z),
    o = ghosts.reduce(
      (a, b) => (b.visible && (!a || b.position.distanceTo(p) < a.position.distanceTo(p)) ? b : a),
      null,
    );
  if (o && o.position.distanceTo(p) < 2) {
    o.boo = 1;
  }
  L.G.fx?.ring?.(at, 6, 0.55, '#9fc4ff', 0);
  for (let i = 0; i < 8; i++) {
    L.G.fx?.puff?.({
      p: at.clone(),
      v: V(rr(-4, 4), rr(-1, 3), rr(-4, 4)),
      drag: 3,
      s: rr(0.2, 0.4),
      grow: 0.2,
      c: '#dff0ff',
      c2: '#6f8fe0',
      op: 0.5,
      life: 0.7,
    });
  }
}
// The monster slipped.
export function slip(m) {
  L.G.monkes?.get?.(m.id)?.anim.pop(-9);
  const p = V(m.p.x, m.p.y + 0.2, m.p.z);
  L.G.fx?.ring?.(p, 3, 0.4, '#ffcb1f');
  for (let i = 0; i < 9; i++) {
    L.G.fx?.spark?.({
      p: V(p.x, p.y + 1.4, p.z),
      v: V(rr(-6, 6), rr(3, 9), rr(-6, 6)),
      g: 14,
      s: 0.8,
      line: 0.8,
      c: i % 2 ? '#ffcb1f' : '#fff6e6',
      life: 0.5,
    });
  }
}
// two small eyes out there that look back, and are gone when one goes to see
export const stare = (p, secs) => {
  L.eyes = { p, t: 0, secs, y: rr(0.16, 0.24), s: rr(0.5, 0.8) };
};
// Every frame: the eyes in the dark that fear.ts asked for.
export function drawEyes(raw) {
  if (!L.eyes) {
    return;
  }
  const d = L.eyes.p.distanceTo(L.G.cam.position);
  if ((L.eyes.t += raw) > L.eyes.secs || d < 7) {
    L.eyes = null;
    return;
  }
  const k = Math.min(1, L.eyes.t * 2, (L.eyes.secs - L.eyes.t) * 6) * (L.eyes.t % 1.7 < 0.12 ? 0 : 1);
  A.set(1, 0, 0).applyQuaternion(L.G.cam.quaternion).multiplyScalar(L.eyes.y);
  for (const s of [-1, 1]) {
    L.glows.put(C.copy(L.eyes.p).addScaledVector(A, s), K.set('#e8ffb0'), L.eyes.s, k * 0.9);
  }
}
