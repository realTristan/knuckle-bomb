// Bodies push each other apart softly, and landing on a head or a parked car bounces.
// Everybody moves only the players they own (me here, bots on the host), so both sides give way on their own screen.
// Called for my own monke (step.ts) and for every bot (bots/body.ts).
import { G, clamp } from '../core.ts';

// Bodies push each other apart softly, and landing on a head or a parked car bounces. Everybody moves only the
// players they own, so both sides give way. Call it before collide, which keeps the result out of walls.
// Returns the player or vehicle that was bounced on.
const ROOM = 0.5;

// diving: in a ground slam, which lands on a car but not on a head. 'fist': the Giant's own, which bounces off nothing
/** Push p apart from other bodies and parked cars; returns what it bounced on (diving = slamming, no head bounce). */
export function apart(p, dt, diving) {
  const v = p.v,
    s = p.scale || 1;
  let on = null;
  for (const q of G.targets()) {
    if (q === p || !q.alive || q.ghost || G.vehicles?.of?.(q.id)) {
      continue;
    }
    const k = q.scale || 1;
    if (
      shove(
        p,
        q.p.x,
        q.p.z,
        p.p.y - q.p.y,
        p.r * s + q.r * k + ROOM * Math.min(1, s),
        q.h * k,
        p.h * s,
        p.id < q.id ? 1 : -1,
        dt,
      ) &&
      !diving
    ) {
      on = q;
    }
  }
  for (const c of G.vehicles?.list || []) {
    if (c.dead || c.v.lengthSq() > 6) {
      continue;
    } // a moving one runs you over instead
    const K = c.K,
      x = -Math.sin(c.yaw) * K.len,
      z = -Math.cos(c.yaw) * K.len;
    for (let e = -1; e < 2; e += 2) {
      if (
        shove(p, c.p.x + x * e, c.p.z + z * e, p.p.y - c.p.y, K.rad * 0.85 + p.r * s, K.h - 0.5, p.h * s, e, dt) &&
        diving != 'fist'
      ) {
        on = c;
      }
    }
  }
  if (on) {
    v.y = clamp(-v.y * 0.6, 8, 14);
  }
  return on;
}

function shove(p, x, z, dy, R, h, tall, way, dt) {
  const v = p.v,
    dx = p.p.x - x,
    dz = p.p.z - z,
    d = Math.hypot(dx, dz);
  if (d >= R || dy >= h || -dy >= tall) {
    return false;
  }
  if (v.y < -3 && dy > h * 0.6 && d < R * 0.8) {
    return true;
  }
  const nx = d > 0.01 ? dx / d : way,
    nz = d > 0.01 ? dz / d : 0,
    gap = R - d,
    go = Math.min(10, 1.5 + gap * 14) * dt;
  p.p.x += nx * Math.min(go, gap);
  p.p.z += nz * Math.min(go, gap);
  const into = v.x * nx + v.z * nz;
  if (into < 0) {
    const k = into * clamp(gap * 2.5, 0, 1) * (1 - Math.exp(-30 * dt));
    v.x -= nx * k;
    v.z -= nz * k;
  }
  return false;
}
