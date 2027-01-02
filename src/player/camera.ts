// The first person camera (and the view from behind while a Giant or dancing). Bob, dip, roll and field of view.
// All of it is off with screen shake at 0 or reduced motion. The chase camera of vehicles is vehicles/camera.ts.
// Careful: whatever moves the view up or down goes into `sink`, or shots miss the crosshair (they did in a slide).
// Careful: cam.near is moved to cut away what stands between the Giant and the view; cut(0) in update resets it each frame.
import { G, clamp, lerp } from '../core.ts';
import { less as calm } from '../comfort.ts';
import { S, a, ease, wall, prev, dir, tmp, to, low } from './state.ts';
import { STEP, T } from './tuning.ts';

/** Place the first person camera for this frame, between the last two physics steps. */
export function camera(raw, _dt) {
  const cam = G.cam,
    set = G.save.data.set,
    s = S.P.scale || 1,
    M = calm.matches ? 0 : clamp(set.shake ?? 1, 0, 1.5);
  const h = Math.hypot(S.P.v.x, S.P.v.z),
    m = S.P.move,
    strafe = G.input?.strafe || 0;
  for (let left = Math.min(raw, 0.05); left > 0; left -= STEP) {
    const t = Math.min(left, STEP);
    a.dipV += (-170 * a.dip - 19 * a.dipV) * t;
    a.dip += a.dipV * t;
    a.fxV += (-120 * a.fx - 20 * a.fxV) * t;
    a.fx += a.fxV * t;
  }
  a.step = ease(a.step, 0, 16, raw);
  a.low = ease(a.low, m == 'slide' ? 1 : 0, 14, raw);
  a.dive = ease(a.dive, m == 'slam' ? 1 : 0, 16, raw);
  a.bob = ease(a.bob, m == 'ground' && h > 0.6 ? 0.35 + 0.65 * clamp(h / T.run, 0, 1) : 0, 10, raw);
  a.hover = ease(a.hover, m == 'jet' ? 1 : 0, 9, raw);
  a.float = ease(a.float, m == 'swim' ? 1 : 0, 8, raw);
  a.pull = ease(a.pull, m == 'climb' ? 1 : 0, 14, raw);
  // on a wall the head leans away from it
  const lean = a.wallRun ? -(wall.x * Math.cos(S.P.yaw) - wall.z * Math.sin(S.P.yaw)) * 0.13 : 0;
  a.roll = ease(a.roll, lean || -strafe * (m == 'ground' ? 0.012 : 0.02), 9, raw);
  a.fov = ease(a.fov, clamp((h - 11.5) / 20, 0, 1) * 11 + (m == 'slam' ? 5 : 0), 6, raw);
  a.zoom = ease(a.zoom, G.player.zoom || 0, 20, raw);

  const foot = S.P.stride || 0,
    t = G.time,
    steady = 1 - a.zoom * 0.85,
    K = M * steady;
  const climb = a.pull * a.hand;
  const side = (Math.sin(foot) * 0.035 * a.bob + Math.sin(t * 2.1) * 0.05 * a.hover + climb * 0.05) * K;
  const lift =
    ((Math.abs(Math.sin(foot)) - 0.5) * 0.09 * a.bob +
      Math.sin(t * 3.3) * 0.05 * a.hover +
      Math.sin(a.climbP) ** 2 * 0.08 * a.pull +
      (Math.sin(t * 1.9) * 0.05 + Math.sin(a.stroke * 2) * 0.02) * a.float +
      clamp(a.dip, -0.55, 0.3)) *
    K;
  const k = clamp(a.acc / STEP, 0, 1),
    cos = Math.cos(S.P.yaw),
    sin = Math.sin(S.P.yaw);
  cam.position.lerpVectors(prev, S.P.p, k);
  cam.position.x += cos * side;
  cam.position.z -= sin * side;
  // how far the view sits from the standing eye: weapons/util.ts eyeOf starts my shots there. Not for a giant
  const sink = a.step + (lift - a.low * 1.05) * s;
  S.P.sink = S.P.giantT > t ? 0 : sink;
  cam.position.y += S.P.eye * s + sink;
  cam.rotation.set(
    clamp(
      S.P.pitch + G.player.view.recoil + (a.dip * 0.05 - a.dive * 0.07 - Math.sin(a.climbP * 2) * 0.012 * a.pull) * K,
      -1.56,
      1.56,
    ),
    S.P.yaw,
    (a.roll +
      a.low * 0.05 +
      Math.sin(foot) * 0.0035 * a.bob +
      Math.sin(t * 1.7) * 0.012 * a.hover -
      climb * 0.022 +
      Math.sin(a.stroke) * clamp(h / 9, 0, 1) * 0.022 * a.float) *
      K,
    'YXZ',
  );
  // a giant is watched from behind, so there is something to see
  if (S.P.giantT > t) {
    const cp = Math.cos(cam.rotation.x);
    dir.set(sin * cp, -Math.sin(cam.rotation.x), cos * cp);
    // over the right shoulder, always from as far. What stands between is cut away
    const eye = tmp.copy(cam.position);
    cam.position.addScaledVector(dir, 19);
    cam.position.x += cos * 6.5;
    cam.position.z -= sin * 6.5;
    cam.position.y = Math.max(S.P.p.y + 1.5, cam.position.y - 3);
    const mid = eye.sub(cam.position).dot(dir) * -1;
    let edge = 0;
    for (const up of [0.95, 0.5, 0.12]) {
      to.copy(S.P.p);
      to.y += S.P.eye * s * up;
      const back = low.copy(cam.position).sub(to),
        far = back.length(),
        hit = S.W.ray?.(to, back.divideScalar(far), far);
      if (hit) {
        edge = Math.max(edge, mid - hit.t * back.dot(dir) + 0.4);
      }
    }
    // but nothing of the giant itself, which leans out of or into the picture when one looks up or down
    cut((a.cut = Math.min(mid - Math.abs(dir.y) * S.P.eye * s - 2.8, ease(a.cut || 0, edge, 14, raw))));
    S.P.third = S.P.giantSee = true;
  } else if (S.P.giantSee) {
    S.P.third = S.P.giantSee = false;
    a.cut = 0;
  }
  // from the front, and back as soon as you move or shoot
  if (a.showT > t && !(S.P.giantT > t) && S.P.alive && !G.input?.fire && Math.hypot(S.P.v.x, S.P.v.z) < 2) {
    const yaw = S.P.yaw,
      out = dir.set(-Math.sin(yaw), 0.12, -Math.cos(yaw)).normalize(),
      hit = S.W.ray?.(cam.position, out, 6);
    cam.position.addScaledVector(out, hit ? Math.max(1.5, hit.t - 0.4) : 5.5);
    cam.position.y -= 0.5;
    cam.rotation.set(-0.08, yaw + Math.PI, 0, 'YXZ');
    S.P.third = S.P.showing = true;
  } else {
    a.showT = 0;
    if (S.P.showing) {
      S.P.showing = false;
      if (!(S.P.giantT > t)) {
        S.P.third = false;
      }
    }
  }
  lens(a.fov * M + a.fx * M + G.player.view.punch * 6 * M);
  G.drone?.camera(cam);
  G.fx?.camera?.(cam);
}

// nothing nearer than this is drawn
export function cut(d) {
  d = Math.max(0.08, d);
  if (Math.abs(G.cam.near - d) < 0.01) {
    return;
  }
  G.cam.near = d;
  G.cam.updateProjectionMatrix();
}

// the setting is the sideways view on a 4:3 screen, as in most shooters
const RAD = Math.PI / 180;

/** Field of view from the setting, the screen shape, speed and zoom. */
export function lens(add) {
  const cam = G.cam,
    set = clamp(G.save.data.set.fov || 85, 50, 120);
  let v = (2 * Math.atan(Math.tan((set * RAD) / 2) * 0.75)) / RAD;
  if (cam.aspect < 1) {
    v = Math.min(92, v / Math.sqrt(cam.aspect));
  }
  v =
    (2 * Math.atan(Math.tan((Math.min(v + add * (1 - a.zoom), 110) * RAD) / 2) / lerp(1, a.mag, clamp(a.zoom, 0, 1)))) /
    RAD;
  if (Math.abs(v - cam.fov) < 0.01) {
    return;
  }
  cam.fov = v;
  cam.updateProjectionMatrix();
}
