// Floating, swimming, diving, jumping out of the water and climbing out. The water itself is world/water.ts.
import { G, clamp } from '../core.ts';
import { surface, FLOAT, LEAP, swim } from '../world/water.ts';
import { spring } from '../powerups.ts';
import { firing } from '../aim.ts';
import { S, a, lastWall, snd, wish, wall, grabV } from './state.ts';
import { slam } from './slam.ts';
import { T } from './tuning.ts';
import { leave } from './life.ts';
import { pull } from './walls.ts';
import { boost } from './update.ts';

// Float with the head out, swim where you look, down with crouch or by looking down, up with jump.
// At the surface a jump kicks you out of it, and a wall in front of you is climbed
export function inWater(dt, f, r, dry, jumpKey, s) {
  const v = S.P.v,
    I = G.input,
    iced = S.P.st.ice > G.time, // an ice block floats, and that is all
    limp = S.P.stun > 0 || iced,
    over = surface() - FLOAT * s - S.P.p.y,
    top = over < 0.5,
    sin = Math.sin(S.P.yaw),
    cos = Math.cos(S.P.yaw);
  if (iced) {
    f = r = 0;
  }
  a.sliding = S.P.jet = false;
  a.chute = 0;
  if (dry) {
    a.dipV -= clamp(-v.y * 0.25, 0, 6);
    a.hop = 0;
    if (v.y < -16) {
      G.fx?.shake?.(0.15);
    }
  }
  if (a.slam) {
    slam(a.slam - S.P.p.y, s);
  }
  a.climbT = a.wallJumps = a.turns = 0;
  lastWall.set(0, 0, 0);
  S.P.fuel = Math.min(1, S.P.fuel + T.jetRefill * dt);
  if (a.flingCd <= 0) {
    a.charges = 2;
  }
  if (!limp && top && (a.jump > 0 || (jumpKey && v.y > 4.5))) {
    // pressed in time, or still going up from a dive
    v.y = LEAP * spring(S.P);
    a.jump = 0;
    a.jetHold = -0.2;
    a.out = 0.35;
    a.swim = false;
    a.dipV += 1.4;
    leave();
    snd('jump', 0.6, 0.9);
    return;
  }
  if (!limp && top && a.wallT > 0 && a.loose <= 0 && I.fwd > 0.3 && -(wish.x * wall.x + wish.z * wall.z) > 0.4) {
    a.climbing = true;
    a.swim = false;
    a.climbP = 0;
    a.airT = 1;
    a.out = 0.1;
    v.y = 3;
    pull(s);
    return;
  }
  // under water forward is where the eyes point. At the surface a glance down does not dive yet
  const free = top && S.P.pitch > -0.55 ? 0 : S.P.pitch,
    cp = Math.cos(free);
  const up = limp ? 0 : clamp(Math.sin(free) * f + (jumpKey ? 1 : 0) - (I?.slide ? 1 : 0), -1, 1);
  a.slide = 0;
  swim(S.P, a, dt, -sin * f * cp + cos * r, -cos * f * cp - sin * r, up, boost(S.P) * a.walk);
  const h = Math.hypot(v.x, v.z, top ? 0 : v.y);
  a.stroke += dt * (1.6 + h * 0.5);
  // the free hand pulls through the water, the other one holds the gun
  if (h < 3 || firing() || I?.fire || I?.alt || a.zoom > 0.2 || a.flingCd > 0) {
    return;
  }
  const c = Math.cos(a.stroke),
    q = Math.sin(a.stroke),
    ahead = 0.95 + c * 0.5,
    left = 0.42 + Math.max(0, q) * 0.12;
  S.P.grab = grabV.set(
    S.P.p.x - sin * ahead * s - cos * left * s,
    S.P.p.y + (S.P.eye - 0.5 + q * 0.42 + Math.sin(S.P.pitch) * 0.7) * s,
    S.P.p.z - cos * ahead * s + sin * left * s,
  );
  S.P.grabHand = 'L';
  a.grabT = 0.1;
}
