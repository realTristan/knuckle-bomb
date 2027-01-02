// Right mouse / fling key: grab a surface within reach and throw myself where I look. Two charges, refilled on the ground.
// Others only see the 'slap' event (a puff), the movement itself travels with my position.
import { G, V, clamp, rr, arr } from '../core.ts';
import { S, has, a, tmp, dir, snd } from './state.ts';
import { T } from './tuning.ts';
import { handAt } from './walls.ts';
import { leave } from './life.ts';

// right mouse: grab something close and throw yourself where you look
const REACH = [
  [1, 0, 0],
  [1, 0, -1],
  [0, 0, -1],
  [1, 1, 0],
  [1, -1, 0],
  [0, 1, 0],
  [0, -1, 0],
  [1, 0, 1],
];

/** Try to fling; false when nothing is in reach, no charge is left or something holds me. */
export function fling() {
  S.P = G.self();
  if (!S.P?.alive || !G.canPlay() || S.P.stun > 0 || has('bubble') || has('ice') || a.flingCd > 0) {
    return false;
  }
  const s = S.P.scale || 1,
    cp = Math.cos(S.P.pitch),
    look = V(-Math.sin(S.P.yaw) * cp, Math.sin(S.P.pitch), -Math.cos(S.P.yaw) * cp);
  const eye = tmp
      .copy(S.P.p)
      .setY(S.P.p.y + S.P.eye * s + (S.P.sink || 0))
      .clone(),
    cos = Math.cos(S.P.yaw),
    sin = Math.sin(S.P.yaw);
  let hit = null;
  if (a.charges > 0) {
    for (const [f, r, u] of REACH) {
      dir.set(look.x * f + cos * r, look.y * f + u, look.z * f - sin * r).normalize();
      hit = S.W.ray(eye, dir, T.flingReach * Math.max(1, s)); // a giant has long arms
      if (hit && !(hit.kind == 'bound' && hit.n.y < 0)) {
        break;
      }
      hit = null;
    }
  }
  if (!hit) {
    // nothing in reach is a small tick, no charge left is a dull one, and the pips shake
    if (G.time > a.deny) {
      a.deny = G.time + 0.2;
      if (a.charges > 0) {
        snd('tap', 0.25, 1.7);
      } else {
        G.player.noFling = G.time;
        snd('empty', 0.6, 0.7);
      }
    }
    return false;
  }
  const n = hit.n,
    v = S.P.v,
    vn = look.dot(n);
  dir.copy(look);
  if (vn < 0) {
    if (n.y > 0.5) {
      dir.y -= 2 * vn;
    } // slap the floor: bounce off it
    else {
      dir.addScaledVector(n, -vn); // wall or ceiling: along the surface
      if (n.y > -0.5) {
        dir.y += -vn * 0.9;
      } // and over the top of a wall
    }
  }
  if (S.P.p.y - S.W.ground(S.P.p.x, S.P.p.z, S.P.p.y + 0.3) < 1) {
    dir.y = Math.max(dir.y, 0.45);
  }
  dir.normalize();
  const speed = clamp(Math.max(0, v.dot(dir)) + T.flingAdd, T.flingMin, T.flingMax);
  v.copy(dir).multiplyScalar(speed);
  if (n.y < 0.5) {
    v.addScaledVector(n, 1.5);
  }
  const side = (hit.p.x - S.P.p.x) * cos - (hit.p.z - S.P.p.z) * sin;
  a.hand = Math.abs(side) > 0.3 ? Math.sign(side) : -a.hand;
  handAt(hit.p, 0.24);
  G.player.charges = --a.charges;
  G.player.flung = G.time + 2;
  a.flingCd = T.flingEvery;
  a.slam = a.climbT = 0;
  a.climbing = false;
  a.jetHold = -0.15;
  a.dipV += 2;
  a.roll += a.hand * 0.035;
  a.fxV += 30;
  a.out = 0.3;
  a.loose = 0.2;
  leave();
  snd('fling', 0.9, rr(0.95, 1.08));
  G.fx?.shake?.(0.12);
  G.input?.rumble?.(0.5, 90);
  G.send('slap', { p: arr(hit.p) });
  return true;
}
