// Shake and field of view punch laid on top of wherever the player put the camera, and taken off again before the next
// frame. finish() runs once per frame, from the player or from fx.update when nothing else moved the camera.

import { G, V } from '../core.ts';
import { less as calm } from '../comfort.ts';
import { camF, camP } from './base.ts';
import { soft, warm } from '../fx.ts';
import { draw } from './overlay.ts';
import { st } from './state.ts';

// ---------- camera: shake and punch on top of wherever the player put it
const keep = { fov: 0, outFov: -1, p: V(), outP: V(1e9), x: 0, y: 0, z: 0, ox: 1e9, oy: 0, oz: 0 };
/** Adds shake and punch to where the camera is now. */
export function shakeCamera(cam) {
  // nobody moved the camera since last frame: take the old shake off first
  if (cam.fov === keep.outFov) {
    cam.fov = keep.fov;
  }
  if (cam.position.equals(keep.outP)) {
    cam.position.copy(keep.p);
  }
  if (cam.rotation.x === keep.ox && cam.rotation.y === keep.oy && cam.rotation.z === keep.oz) {
    cam.rotation.set(keep.x, keep.y, keep.z, cam.rotation.order);
  }
  keep.fov = cam.fov;
  keep.p.copy(cam.position);
  keep.x = cam.rotation.x;
  keep.y = cam.rotation.y;
  keep.z = cam.rotation.z;
  const amt = calm.matches ? 0 : (G.save.data.set.shake ?? 1) * (G.save.data.set.calm ? 0.3 : 1),
    sh = st.trauma * st.trauma * amt,
    t = performance.now();
  const n = (s) => Math.sin(t * 0.05 * s + s * 7) * 0.6 + Math.sin(t * 0.083 * s + s) * 0.4;
  if (sh > 0.0005) {
    cam.rotation.x += sh * 0.07 * n(1.1);
    cam.rotation.y += sh * 0.07 * n(1.3);
    cam.rotation.z += sh * 0.09 * n(0.9);
    cam.position.x += sh * 0.3 * n(1.7);
    cam.position.y += sh * 0.3 * n(1.5);
  }
  if (amt && !G.save.data.set.calm && st.punch > 0.002) {
    cam.fov += st.punch * 6 * Math.min(1, cam.fov / 85);
  }
  if (Math.abs(cam.fov - keep.outFov) > 0.0005) {
    cam.updateProjectionMatrix();
  }
  keep.outFov = cam.fov;
  keep.outP.copy(cam.position);
  keep.ox = cam.rotation.x;
  keep.oy = cam.rotation.y;
  keep.oz = cam.rotation.z;
}
// last step of the frame, once the camera is final
export function finish(cam) {
  st.late = true;
  cam.updateMatrixWorld();
  camP.setFromMatrixPosition(cam.matrixWorld);
  camF.set(0, 0, -1).transformDirection(cam.matrixWorld);
  soft.write(warm > 0);
  draw(cam, G.raw || 0);
}
