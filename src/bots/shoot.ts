// Aim with human-like mistakes that settle, lead the target, fire in bursts.
import { G, lerp, rr, clamp } from '../core.ts';
import { TIP, level, ARC, HOMING } from './table.ts';
import { height } from './zombie.ts';
import { smart, spare, visible, aim, A, B, S, gauss, turn, has } from './state.ts';
import { firm } from './move.ts';

// ---------- aiming and firing ----------
// how far above its feet to aim at a foe: the floor for blasts, the head now and then, else the middle
function aimHeight(p, b, D, foe) {
  if (TIP[p.w]?.feet && foe.ground) {
    return 0.5;
  }
  if (b.high && D.speed == Infinity) {
    return foe.top || 2.3;
  }
  return foe.zombie ? height(foe) : 1.3;
}

/** Every frame: turn towards the foe (or where it walks) and fire in bursts. */
export function shoot(p, b, dt, foe) {
  const L = level(),
    D = G.weapons.defs?.[p.w],
    s = smart(b),
    easeOff = !!foe && spare(foe);
  let yaw = p.yaw,
    pitch = 0,
    ready = false,
    d = 99;
  p.firing = false;
  // far away and standing on something: aim down the gun, which is slower to walk with
  const far =
    !!foe &&
    !!D &&
    visible(b, foe.id, 0.45) &&
    firm(p) &&
    !b.body.sliding &&
    p.p.distanceTo(foe.p) > (p.w == 'sniper' ? 6 : 9);
  b.zoomT = far ? b.zoomT + dt : 0;
  p.zoom = b.zoomT > 0.15 && s > 0.15 ? 1 : 0;
  if (foe && D && visible(b, foe.id, 0.45)) {
    b.lostT = 0;
    if (G.time > b.react) {
      b.track += dt;
    }
    aim.copy(foe.p).y += aimHeight(p, b, D, foe) * foe.scale;
    A.copy(p.p).y += p.eye * p.scale;
    d = aim.distanceTo(A);
    const t = D.speed ? Math.min(1.2, d / D.speed) : 0;
    if (t) {
      aim.addScaledVector(foe.v, t * Math.min(1, lerp(0.55, 1, s) * L.lead));
      if (!foe.ground) {
        aim.y -= foe.v.y * t * 0.5;
      }
    }
    const arc = ARC[p.w];
    if (arc) {
      aim.y += Math.max(-2, (arc[0] * G.grav * t * t) / 2 - arc[1] * t);
    }
    aim.sub(A);
    // now and then: shoot the pump or barrel they stand next to
    const pot = !D.melee && (G.time + b.bias * 40 + 9) % 6 < 3 && G.props?.bait(p, foe);
    if (pot) {
      B.copy(pot).sub(A);
      const l = B.length();
      if (S.W.ray(A, B.divideScalar(l || 1), l)?.post?.prop != null) {
        d = l;
        aim.copy(B).multiplyScalar(l);
        if (arc) {
          aim.y += Math.max(-2, (arc[0] * G.grav * (l / D.speed) ** 2) / 2 - (arc[1] * l) / D.speed);
        }
      }
    }
    // human hands: a wandering error that settles down the longer they track somebody
    if ((b.errT -= dt) < 0) {
      b.errT = rr(0.3, 0.65);
      const run = Math.hypot(foe.v.x, foe.v.z),
        e =
          lerp(0.3, 0.02, Math.sqrt(s)) *
          (1 + 1.9 * Math.exp(-b.track * 1.1 * L.settle)) *
          (1 + Math.min(run, 22) * 0.035) *
          (p.zoom ? 0.75 : 1) *
          L.aim *
          (easeOff ? 2 : 1);
      b.tx = gauss() * e * 1.3;
      b.ty = gauss() * e * 0.8;
      b.high = !!L.head && Math.random() < L.head;
    }
    yaw = Math.atan2(-aim.x, -aim.z) + b.ex;
    pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) + b.ey;
    ready = G.time > b.react && d < D.range * 1.15 && !(d < TIP[p.w]?.min);
  } else {
    b.track = Math.max(0, b.track - dt);
    // nobody in sight: a good time to fill up
    if (L.cover && D?.clip && p.ammo[p.w] < D.clip * 0.4) {
      G.weapons.reload?.(p);
    }
    const c = b.body,
      v = Math.hypot(c.x, c.z);
    if (b.hid && foe) {
      yaw = Math.atan2(p.p.x - foe.p.x, p.p.z - foe.p.z);
    } else if (v > 0.3) {
      yaw = Math.atan2(-c.x, -c.z);
    }
  }
  const ease = 1 - Math.exp(-dt * 6);
  b.ex += (b.tx - b.ex) * ease;
  b.ey += (b.ty - b.ey) * ease;
  const off = turn(p.yaw, yaw),
    rate = lerp(3.5, 9, s) * (0.35 + Math.abs(off) * 2.5) * L.turn * dt;
  p.yaw += clamp(off, -rate, rate);
  if (has(p, 'dance')) {
    p.yaw += 0.7 * dt;
  }
  p.yaw = turn(0, p.yaw);
  p.pitch = clamp(p.pitch + clamp(pitch - p.pitch, -rate, rate), -1.5, 1.5);
  if (!ready || b.wish?.fire === false) {
    b.burst = 0;
    return;
  }
  // short bursts with a breath in between
  if (b.burst <= 0 && (b.rest -= dt) <= 0) {
    b.burst = (rr(0.25, 0.6) + s * 0.6) * L.burst;
    b.rest = lerp(2.4, 0.15, s) * rr(0.6, 1.4) * (HOMING.includes(p.w) ? 2.2 : 1) * L.rest * (easeOff ? 2.5 : 1);
  }
  if (b.burst <= 0) {
    return;
  }
  b.burst -= dt;
  if (Math.abs(turn(p.yaw, yaw)) > 0.16 || Math.abs(pitch - p.pitch) > 0.16) {
    return;
  }
  const k = Math.cos(p.pitch);
  p.firing = true;
  G.weapons.fire?.(p, aim.set(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k));
}
