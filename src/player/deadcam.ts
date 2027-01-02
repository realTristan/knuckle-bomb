// While dead: circle the spot and turn towards who did it, until I look around myself.
import { G, clamp, lerp } from '../core.ts';
import { less as calm } from '../comfort.ts';
import { death, S, tmp, dir, a } from './state.ts';
import { lens } from './camera.ts';

// dead: circle the spot and look at who did it
export function deadCam(raw) {
  const cam = G.cam,
    I = G.input,
    who = death.by && death.by != G.me ? G.players.get(death.by) : null;
  if (!death.on) {
    death.on = true;
    death.t = 0;
    death.by = null;
    death.p.copy(S.P.p);
    death.yaw = S.P.yaw;
    death.pitch = -0.28;
    death.own = 0;
  }
  S.P.jet = false;
  S.P.sink = 0;
  S.P.grab = null;
  S.P.move = 'air';
  death.t += raw;
  if (I) {
    death.pitch = clamp(death.pitch + I.lookY, -1.2, 0.9);
  }
  // it turns to who did it, until I look around myself
  death.own += Math.abs(I?.lookX || 0) + Math.abs(I?.lookY || 0);
  if (who && !(death.own > 0.04)) {
    const to = Math.atan2(death.p.x - who.p.x, death.p.z - who.p.z);
    const d = Math.atan2(Math.sin(to - death.yaw), Math.cos(to - death.yaw));
    death.yaw += d * (1 - Math.exp(-3.5 * raw));
    // up or down to them as well, for a roof or a chopper
    const up = clamp(
      Math.atan2(who.p.y - death.p.y, Math.hypot(who.p.x - death.p.x, who.p.z - death.p.z) || 1) - 0.2,
      -0.9,
      0.9,
    );
    death.pitch += (up - death.pitch) * (1 - Math.exp(-3.5 * raw));
  } else {
    death.yaw += (calm.matches || death.own > 0.04 ? 0 : 0.35) * raw - (I?.lookX || 0);
  }
  const cp = Math.cos(death.pitch),
    eye = tmp.copy(death.p);
  eye.y += 2;
  dir.set(Math.sin(death.yaw) * cp, -Math.sin(death.pitch), Math.cos(death.yaw) * cp);
  let far = lerp(2.5, 7, clamp(death.t * 2.5, 0, 1));
  const hit = S.W.ray(eye, dir, far + 0.4);
  if (hit) {
    far = Math.max(0.6, hit.t - 0.4);
  }
  cam.position.copy(eye).addScaledVector(dir, far);
  cam.position.y = Math.max(0.4, cam.position.y);
  cam.rotation.set(death.pitch, death.yaw, 0, 'YXZ');
  a.zoom = 0;
  lens(0);
  G.fx?.camera?.(cam);
}
