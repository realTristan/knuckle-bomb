// The flying camera of photo mode: keys, sticks and fingers.

import { boundTo } from '../keys.ts';
import { V, clamp } from '../core.ts';
import { S, on } from './scene.ts';
import { G } from './ctx.ts';

export const held = new Set();
export const touches = new Map();
export const at = V();
export const fwd = V();

// ---------- the camera, called by player.update in place of its own ----------
export function move(f, s, u) {
  const c = Math.cos(S.pitch),
    sn = Math.sin(S.yaw),
    cs = Math.cos(S.yaw),
    b = G.world.bounds;
  S.p.x = clamp(S.p.x - sn * c * f + cs * s, -b.x - 8, b.x + 8);
  S.p.z = clamp(S.p.z - cs * c * f - sn * s, -b.z - 8, b.z + 8);
  S.p.y = clamp(S.p.y + Math.sin(S.pitch) * f + u, 0.3, 80);
}
export function camera(raw) {
  if (!on) {
    return false;
  }
  const k = (...c) => (c.some((x) => held.has(x)) ? 1 : 0),
    v = 8 * raw;
  // sticks: left flies, right looks, the triggers go up and down
  const s = G.input?.pad && G.input.stick,
    up = s ? Number(!!s.was[7]) - Number(!!s.was[6]) : 0;
  if (s) {
    S.yaw -= s.lx * 2 * raw;
    S.pitch = clamp(S.pitch - s.ly * 1.6 * raw, -1.5, 1.5);
  }
  move(
    // the keys as the player set them (keys.ts)
    (k(boundTo('fwd'), 'ArrowUp') - k(boundTo('back'), 'ArrowDown') + (s ? s.y : 0)) * v,
    (k(boundTo('right'), 'ArrowRight') - k(boundTo('left'), 'ArrowLeft') + (s ? s.x : 0)) * v,
    (k(boundTo('use'), boundTo('jump')) - k(boundTo('power'), boundTo('slide'), 'ShiftRight') + up) * v,
  );
  const cam = G.cam;
  cam.position.copy(S.p);
  cam.rotation.set(S.pitch, S.yaw, S.roll, 'YXZ');
  if (cam.view) {
    cam.clearViewOffset();
  }
  if (Math.abs(cam.fov - S.fov) > 0.01) {
    cam.fov = S.fov;
    cam.updateProjectionMatrix();
  }
  G.fx?.camera?.(cam);
  return true;
}
