// A bot grabbing a wall beside it and throwing itself along, simpler than player/fling.ts. Sends 'slap' like a person.
import { G, clamp, arr } from '../../core.ts';
import { T } from '../../player.ts';
import { has, eye, grab, dir, leave, snd } from './state.ts';

// grab something close and throw yourself towards d
const SIDES = [
  [1, 0],
  [-1, 0],
  [0.7, 0.7],
  [-0.7, 0.7],
];

/** Fling the bot towards d if a wall is in reach and a charge is left; true when it did. */
export function fling(p, c, d) {
  if (c.charges < 1 || c.flingCd > 0 || p.stun > 0 || has(p, 'bubble') || has(p, 'ice')) {
    return false;
  }
  eye.copy(p.p).y += p.eye * p.scale;
  let hit = null;
  for (const [r, f] of SIDES) {
    hit = G.world.ray(
      eye,
      grab.set(-d.z * r + d.x * f, 0, d.x * r + d.z * f).normalize(),
      T.flingReach * Math.max(1, p.scale),
    );
    if (hit && hit.kind == 'block' && hit.n.x * d.x + hit.n.z * d.z > -0.5) {
      break;
    }
    hit = null;
  }
  if (!hit) {
    return false;
  }
  const v = p.v,
    n = hit.n;
  dir.copy(d).normalize();
  const into = dir.dot(n);
  if (into < 0) {
    dir.addScaledVector(n, -into);
  }
  dir.y = Math.max(dir.y, 0.3);
  dir.normalize();
  const speed = clamp(Math.max(0, v.dot(dir)) + T.flingAdd, T.flingMin, T.flingMax);
  v.copy(dir).multiplyScalar(speed).addScaledVector(n, 1.5);
  c.charges--;
  c.flingCd = T.flingEvery;
  c.out = 0.3;
  c.slamY = c.climbT = 0;
  c.climbing = false;
  c.grabT = 0.24;
  p.grab = c.grabV.copy(hit.p);
  p.grabHand = (hit.p.x - p.p.x) * Math.cos(p.yaw) - (hit.p.z - p.p.z) * Math.sin(p.yaw) > 0 ? 'R' : 'L';
  leave(p, c);
  snd('fling', p.p, 0.8);
  G.send('slap', { p: arr(hit.p) });
  return true;
}
