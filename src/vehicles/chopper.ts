// The helicopter: flying where the pilot looks, sinking down when left, landing.
import { rr, G } from '../core.ts';
import { S, ease, ahead, fwd, side, turnTo, play } from './state.ts';
import { edge } from './wheels.ts';
import { shove, stop } from './walls.ts';
import { hurt } from './damage.ts';
import { dust } from './looks.ts';

// ---------- helicopter ----------
export function fly(v, p, o, dt) {
  const K = v.K;
  if (!p) {
    // nobody in it: sink down, turning
    const floor = S.W.float(v.p.x, v.p.z, v.p.y + 1);
    v.v.x *= Math.exp(-1.2 * dt);
    v.v.z *= Math.exp(-1.2 * dt);
    if (v.p.y > floor + 0.05) {
      v.v.y = ease(v.v.y, -7, 1.5, dt);
      v.yaw += 1.6 * dt;
      v.ground = false;
    } else {
      settle(v, floor, dt);
    }
  } else {
    ahead(p.yaw, fwd);
    side.set(-fwd.z, 0, fwd.x);
    const l = Math.max(1, Math.hypot(o.fwd, o.strafe)),
      f = (o.fwd / l) * K.top,
      s = (o.strafe / l) * K.top * 0.8;
    v.v.x = ease(v.v.x, fwd.x * f + side.x * s, K.acc, dt);
    v.v.z = ease(v.v.z, fwd.z * f + side.z * s, K.acc, dt);
    let up = o.up * K.rise;
    if (v.ground && !o.up) {
      up = o.fwd || o.strafe ? 4 : 0;
    }
    up = Math.min(up, (K.ceil - v.p.y) * 1.2); // a soft lid
    v.v.y = ease(v.v.y, up, 3.6, dt);
    v.yaw += turnTo(v.yaw, p.yaw) * (1 - Math.exp(-4.5 * dt));
  }
  edge(v, dt);
  v.p.addScaledVector(v.v, dt);
  const floor = S.W.float(v.p.x, v.p.z, v.p.y + 0.9);
  if (v.p.y <= floor && v.v.y <= 0.5) {
    settle(v, floor, dt);
  } else if (v.p.y > floor + 0.1) {
    v.ground = false;
  }
  const into = shove(v, v.discs[0], v.p.x, v.p.y + 0.5, v.p.z, K.h - 0.6, v.nf, dt),
    dy = v.discs[0].y - v.p.y - 0.5;
  if (dy < 0) {
    v.p.y = Math.max(v.p.y + Math.max(dy, -14 * dt), Math.min(floor, v.p.y));
    v.v.y = Math.min(0, v.v.y);
  }
  if (into <= 0) {
    return;
  }
  stop(v, v.nf, into > 9 ? 1.25 : 1);
  if (into > 9) {
    play('punch', v.p, 0.9, 0.8);
    v.leanV += rr(-4, 4);
    if (p) {
      hurt(v, into * 1.5, { by: p.id });
    }
    if (p?.id == G.me) {
      G.fx?.shake?.(0.3);
    }
  }
}

function settle(v, floor, dt) {
  if (!v.ground && v.v.y < -5) {
    v.bounceV -= 3;
    play('land', v.p, 0.8, 0.7);
    dust(v, 8);
  }
  if (v.p.y < floor) {
    v.p.y = Math.min(floor, v.p.y + (8 + Math.hypot(v.v.x, v.v.z) * 0.6) * dt);
  }
  v.v.y = Math.max(0, v.v.y);
  const k = Math.exp(-6 * dt);
  v.v.x *= k;
  v.v.z *= k;
  v.ground = true;
}
