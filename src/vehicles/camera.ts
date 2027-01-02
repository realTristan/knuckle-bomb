// The chase camera while I sit in one. The first person camera is player/camera.ts.
// Careful: cam.on = false makes it start fresh; set it when getting in, out or on a new match.
import { G, clamp } from '../core.ts';
import { less as calm } from '../comfort.ts';
import { PI } from './kinds.ts';
import { S, cam, turnTo, ease, a1, a2, camAt } from './state.ts';
import { faced } from './build.ts';
import { aim } from './guns.ts';

const RAD = PI / 180;

// in a block. The world calls everything outside the map solid too, but the camera may go there
const buried = (q) =>
  Math.abs(q.x) < (S.W.map?.bx ?? 36) && Math.abs(q.z) < (S.W.map?.bz ?? 36) && S.W.solid(q.x, q.y, q.z);

/** Every frame while I ride: follow from behind, pulled in by walls. */
export function chase(v, p, raw) {
  const C = G.cam,
    I = G.input,
    K = v.K,
    M = calm.matches ? 0 : 1,
    sp = Math.hypot(v.v.x, v.v.z);
  // a bad number once would be eased for ever and leave the screen black
  if (!cam.on || !isFinite(cam.p.y + cam.d + cam.h + cam.lift + cam.fov)) {
    cam.on = true;
    cam.d = 3;
    cam.h = K.cam[1];
    cam.lift = cam.hold = cam.inT = 0;
    cam.p.copy(v.p);
    cam.quiet = 0;
    cam.fov = 0;
  }
  // the view swings back behind the buggy when the mouse rests
  const moved = Math.abs(I?.lookX || 0) + Math.abs(I?.lookY || 0) > 0.0005;
  cam.quiet = moved || (I?.fire && !S.W.drive) ? 0 : cam.quiet + raw;
  // on a race track the view swings back sooner and faster, and nothing of the road pushes it in
  const racing = !!S.W.drive;
  if (faced(v) && cam.quiet > (racing ? 0.25 : 0.6) && sp > 4) {
    const run = v.v.x * -Math.sin(v.yaw) + v.v.z * -Math.cos(v.yaw);
    if (run > 2) {
      p.yaw += turnTo(p.yaw, v.yaw) * (1 - Math.exp(-(racing ? 6 : 3.2) * raw));
      p.pitch = ease(p.pitch, -0.17, 1.5, raw);
    }
  }
  p.pitch = clamp(p.pitch, -1.25, v.kind == 'chopper' ? 0.6 : 0.75);
  // follow closely sideways, softly up and down so bumps do not shake the picture
  cam.p.x = v.p.x;
  cam.p.z = v.p.z;
  cam.p.y = Math.abs(cam.p.y - v.p.y) > 5 ? v.p.y : ease(cam.p.y, v.p.y, 10, raw);
  const c = Math.cos(p.pitch);
  aim.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c);
  // everything that shortens the view does it quickly but never in one frame, and it comes back slowly
  const want = K.cam[0] + sp * 0.05,
    top = S.W.ray(a1.copy(v.p).setY(v.p.y + 1.8), a2.set(0, 1, 0), K.cam[1]);
  const high = top && top.kind != 'bound' ? Math.min(K.cam[1], 1.8 + Math.max(0, top.t - 0.4)) : K.cam[1];
  cam.h = ease(cam.h, high, high < cam.h ? 14 : 4, raw);
  camAt.copy(cam.p).setY(cam.p.y + cam.h);
  const hit = S.W.ray(camAt, a2.copy(aim).negate(), want + 0.5),
    far = hit && hit.kind != 'bound' ? Math.max(1.2, hit.t - 0.5) : want; // the map edge does not stop the camera
  cam.hold = far < want ? 0.25 : Math.max(0, cam.hold - raw);
  if (far < cam.d) {
    cam.d = Math.max(ease(cam.d, far, 20, raw), cam.d - 65 * raw);
  } else if (!cam.hold || far < want) {
    cam.d = ease(cam.d, far, 3.5, raw);
  }
  cam.far = cam.d + 0.5; // my aim starts in front of the vehicle, not behind it
  C.position.copy(camAt).addScaledVector(aim, -cam.d);
  // the eased view may cut through a block for a moment (its faces do not show from inside), but it never stays there
  cam.inT = buried(C.position) ? cam.inT + raw : 0;
  for (let n = 110 * raw; n > 0 && cam.inT > 0.04 && cam.d > 0.5 && buried(C.position); n -= 0.25) {
    const d = Math.min(n, 0.25);
    cam.d -= d;
    C.position.addScaledVector(aim, d);
  }
  // over the ground, and over the beach and the sea outside the edge
  const lx = C.position.x,
    lz = C.position.z,
    ly = C.position.y + 0.5,
    low = Math.max(S.W.float(lx, lz, ly), S.W.float(lx + v.v.x * 0.12, lz + v.v.z * 0.12, ly)) + 0.35,
    lift = Math.max(0, low - C.position.y);
  cam.lift = lift > cam.lift ? Math.max(ease(cam.lift, lift, 20, raw), lift - 0.24) : ease(cam.lift, lift, 6, raw);
  C.position.y += cam.lift;
  C.rotation.set(p.pitch, p.yaw, v.kind == 'chopper' ? -v.roll * 0.25 * M : 0, 'YXZ');
  cam.fov = ease(cam.fov, (clamp((sp - 12) / 24, 0, 1) * 12 + (v.boosting ? 6 : 0)) * M, 5, raw);
  const set = clamp(G.save.data.set.fov || 85, 50, 120);
  let f = (2 * Math.atan(Math.tan((set * RAD) / 2) * 0.75)) / RAD;
  if (C.aspect < 1) {
    f = Math.min(92, f / Math.sqrt(C.aspect));
  }
  f = Math.min(f + cam.fov, 110);
  if (Math.abs(f - C.fov) > 0.01) {
    C.fov = f;
    C.updateProjectionMatrix();
  }
  G.fx?.camera?.(C);
}
