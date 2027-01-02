// Boats: they only know water. Every block in it is a wall. Also their bobbing and spray (seen by everybody).
import { V, clamp, rr, G } from '../core.ts';
import { S, fwd, side, ahead, ease, edgeX, edgeZ, play, at, a1 } from './state.ts';
import { stop } from './walls.ts';
import { edge, turnIn } from './wheels.ts';

// ---------- boat ----------
export const afloat = () => (S.W.map?.deep || S.W.map?.sea || 0.3) - 0.1;

const nudge = V();

// one end of the boat against everything that stands in the water. Gives how hard it ran into it
function hull(v, end, dt) {
  const r = v.K.rad,
    M = S.W.map,
    y = afloat() + 0.28,
    x = v.p.x + fwd.x * v.K.len * end,
    z = v.p.z + fwd.z * v.K.len * end;
  nudge.set(0, 0, 0);
  const push = (cx, cz, more) => {
    const dx = x + nudge.x - cx,
      dz = z + nudge.z - cz,
      l = Math.hypot(dx, dz),
      deep = r + more - l;
    if (deep <= 0) {
      return;
    }
    if (l < 1e-4) {
      nudge.x -= fwd.x * end * deep;
      nudge.z -= fwd.z * end * deep;
    } else {
      nudge.x += (dx / l) * deep;
      nudge.z += (dz / l) * deep;
    }
  };
  for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) {
    for (let k = Math.floor(z - r); k <= Math.floor(z + r); k++) {
      if (M && (Math.abs(i + 0.5) > M.bx || Math.abs(k + 0.5) > M.bz)) {
        continue;
      }
      if (S.W.solid(i + 0.5, y, k + 0.5) || S.W.solid(i + 0.5, y + 1, k + 0.5) || S.W.solid(i + 0.5, y + 2, k + 0.5)) {
        push(clamp(x + nudge.x, i, i + 1), clamp(z + nudge.z, k, k + 1), 0);
      }
    }
  }
  for (const q of M?.posts || []) {
    if (q.h > v.p.y && !(q.y > y + 2)) {
      push(q.x, q.z, q.r);
    }
  }
  const l = nudge.length();
  if (l < 1e-4) {
    return 0;
  }
  v.p.x += nudge.x;
  v.p.z += nudge.z;
  // pushed at one end it swings round
  v.yaw -= clamp((nudge.x * side.x + nudge.z * side.z) * end * 0.45, -2.5 * dt, 2.5 * dt);
  nudge.divideScalar(l);
  const into = -(v.v.x * nudge.x + v.v.z * nudge.z);
  stop(v, nudge, into > 7 ? 1.35 : 1);
  return Math.max(0, into);
}

/** One step of a boat. */
export function sail(v, p, o, dt) {
  const K = v.K;
  if (!isFinite(v.p.x + v.p.z + v.v.x + v.v.z + v.yaw)) {
    v.p.copy(v.home);
    v.v.set(0, 0, 0);
    v.yaw = v.homeYaw;
  }
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  let run = v.v.x * fwd.x + v.v.z * fwd.z,
    slip = v.v.x * side.x + v.v.z * side.z;
  const boost = o.boost && !v.dry && (o.fwd > 0 || run > 6);
  v.boosting = !!boost;
  v.fuel = clamp(v.fuel + (boost ? -dt / 2.2 : dt / 3.5), 0, 1);
  if (!v.fuel) {
    v.dry = true;
  } else if (!o.boost || v.fuel > 0.3) {
    v.dry = false;
  }
  const gas = boost ? 1 : o.fwd;
  if (gas > 0) {
    const top = boost ? K.boost : K.top * gas;
    if (run < top) {
      run = Math.min(top, run + K.acc * (boost ? 1.8 : 1) * dt);
    } else {
      run = ease(run, top, 1.2, dt);
    }
  } else if (gas < 0) {
    run = Math.max(-K.back, run + gas * K.acc * (run > 0 ? 1.5 : 0.7) * dt);
  } else {
    run = ease(run, 0, p ? 0.7 : 1.6, dt);
  }
  v.steer = ease(v.steer, o.strafe, 7, dt);
  const sharp = o.drift && run > 6,
    turn = v.steer * K.turn * clamp(Math.abs(run) / 7, gas ? 0.35 : 0, 1) * (sharp ? 1.45 : 1) * (run < -0.5 ? -1 : 1);
  slip *= Math.exp(-(sharp ? K.drift : K.grip) * dt);
  v.v.set(fwd.x * run + side.x * slip, 0, fwd.z * run + side.z * slip);
  edge(v, dt);
  v.yaw += clamp(turnIn(v, Math.sign(gas), o.strafe, dt) - turn * dt, -4 * dt, 4 * dt);
  v.p.x = clamp(v.p.x + v.v.x * dt, -edgeX(), edgeX());
  v.p.z = clamp(v.p.z + v.v.z * dt, -edgeZ(), edgeZ());
  v.p.y = ease(v.p.y, afloat(), 10, dt);
  v.ground = true;
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const hit = Math.max(hull(v, 1, dt), hull(v, -1, dt));
  if (hit > 6 && v.bumpT < S.now) {
    v.bumpT = S.now + 0.25;
    play('punch', v.p, clamp(hit / 18, 0.4, 1), 0.7);
    v.leanV += rr(-3, 3);
    v.bounceV += 1.5;
    if (v.driver == G.me) {
      G.fx?.shake?.(clamp(hit * 0.012, 0, 0.3));
      G.input?.rumble?.(0.5, 100);
    }
  }
}

// nose up when it is fast, a hop now and then, spray and a white trail. The same for everybody
export function rock(v, dt) {
  const sp = Math.hypot(v.v.x, v.v.z);
  ahead(v.yaw, fwd);
  const run = v.v.x * fwd.x + v.v.z * fwd.z;
  v.pitch = ease(v.pitch, clamp(run * 0.0075, -0.05, 0.24) + Math.sin(S.now * 1.5 + v.i) * 0.025, 4, dt);
  v.bounce += Math.sin(S.now * 1.9 + v.i * 2) * 0.035 * dt * 9;
  if (sp > 13 && (v.hopT = (v.hopT || 0) - dt) < 0) {
    v.hopT = rr(0.35, 0.8);
    v.bounceV += sp * 0.07;
  }
  if (sp < 4 || (v.smokeT -= dt) > 0 || G.cam.position.distanceToSquared(v.p) > 3600) {
    return;
  }
  v.smokeT = 0.045;
  const y = afloat() + 0.2,
    k = clamp(sp / 24, 0.3, 1.3);
  side.set(-fwd.z, 0, fwd.x);
  for (let s = -1; s < 2; s += 2) {
    at(v, 1.2 - rr(0, 1.4), s * 1.1, a1);
    G.fx?.puff?.({
      p: V(a1.x, y, a1.z),
      v: V(v.v.x * 0.35 + side.x * s * rr(2, 5) * k, rr(1.5, 3.6) * k, v.v.z * 0.35 + side.z * s * rr(2, 5) * k),
      drag: 2,
      s: rr(0.16, 0.34) * k,
      grow: 0.1,
      c: '#ffffff',
      c2: '#a9e6ff',
      op: 0.8,
      life: rr(0.25, 0.5),
    });
  }
  at(v, -2.6, rr(-0.5, 0.5), a1);
  G.fx?.puff?.({
    p: V(a1.x, y, a1.z),
    v: V(v.v.x * 0.1, rr(0.8, 2.4) * k, v.v.z * 0.1),
    drag: 3,
    s: rr(0.35, 0.6) * k,
    grow: 0.5,
    c: '#ffffff',
    c2: '#a9e6ff',
    op: 0.75,
    life: rr(0.5, 0.9),
  });
}
