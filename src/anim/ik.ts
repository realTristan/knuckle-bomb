// Arms and legs: two bone inverse kinematics. Uses shared scratch vectors, so call it only from the animator's update.
import * as THREE from 'three';
import { Q, V, cl } from './channels.ts';

export const q1 = Q(),
  q2 = Q(),
  qI = Q(),
  T = V(),
  D = V(),
  M_ = V(),
  K = V(),
  a1 = V(),
  a2 = V(),
  a3 = V(),
  m1 = new THREE.Matrix4();
// rotation that maps x to dir and y as close as possible to pole
export function frame(out, dir, pole) {
  a1.copy(dir);
  a2.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (a2.lengthSq() < 1e-6) {
    a2.set(dir.y, -dir.x, 0.01);
  }
  a2.normalize();
  a3.crossVectors(a1, a2);
  return out.setFromRotationMatrix(m1.makeBasis(a1, a2, a3));
}
// two bone IK in body space: points the limb l from `from` to `to`, knee or elbow towards `pole`.
// Leaves the world rotation of the lower bone in q2
export const limb = (l, parentQ, from, to, pole, stretch) => {
  D.subVectors(to, from);
  let d = D.length() || 1e-4;
  D.multiplyScalar(1 / d);
  const full = (l.al + l.bl) * 0.995,
    st = cl(d / full, 1, stretch),
    al = l.al * st,
    bl = l.bl * st;
  d = cl(d, Math.abs(al - bl) + 0.02, al + bl - 0.002);
  const x = (al * al - bl * bl + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, al * al - x * x));
  K.copy(pole).addScaledVector(D, -pole.dot(D));
  if (K.lengthSq() < 1e-5) {
    K.set(0, 0, 1);
  }
  K.normalize();
  M_.copy(D).multiplyScalar(x).addScaledVector(K, h);
  T.copy(D).multiplyScalar(d).sub(M_).normalize();
  M_.normalize();
  frame(q1, M_, K).multiply(l.ru);
  frame(q2, T, K).multiply(l.rw);
  l.up.quaternion.copy(qI.copy(parentQ).invert()).multiply(q1);
  l.mid.quaternion.copy(qI.copy(q1).invert()).multiply(q2);
  l.mid.position.copy(l.u).multiplyScalar(st);
  l.end.position.copy(l.w).multiplyScalar(st);
  T.copy(from).addScaledVector(D, d);
};
