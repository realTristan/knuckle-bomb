// Climbing, leaping up, wall runs and wall jumps of a bot, as player/walls.ts.
import { G, lerp, clamp } from '../../core.ts';
import { T } from '../../player.ts';
import { snd } from './state.ts';

// the last bit to an edge always works, however tired the arms are
export function edgeNear(p, c) {
  const W = G.world,
    s = p.scale || 1,
    d = p.r * s + 0.5,
    x = p.p.x - c.wall.x * d,
    z = p.p.z - c.wall.z * d,
    y = W.ground(x, z, p.p.y + 3.2 * s),
    top = y - p.p.y;
  return top > 0.1 && top < 2.8 * s && !W.solid(x, y + 0.3, z) && !W.solid(x, y + 1.3, z);
}

// hand over hand: up and sideways
export function climb(p, c, dt, x, z) {
  const v = p.v,
    w = c.wall;
  if (!c.climbing) {
    c.climbing = true;
    c.climbP = 0;
  }
  c.climbT += dt;
  c.climbP += (dt * Math.PI) / 0.2;
  const k = Math.sin(c.climbP),
    up = T.climbUp * (0.8 + 0.4 * k * k);
  v.y = v.y > up ? Math.max(up, v.y - T.gravity * 0.6 * dt) : lerp(v.y, up, 1 - Math.exp(-22 * dt));
  const tx = -w.z,
    tz = w.x,
    go = lerp(v.x * tx + v.z * tz, (x * tx + z * tz) * T.climbSide, 1 - Math.exp(-14 * dt));
  v.x = tx * go - w.x * 0.6;
  v.z = tz * go - w.z * 0.6;
  p.jet = false;
}

/** Jump while climbing: a big pull up the same wall. */
export function leapUp(p, c) {
  const v = p.v;
  c.jump = c.climbing = false;
  c.climbT += T.leapCost;
  v.y = Math.max(v.y, G.mode == 'horror' ? T.jump : T.leap);
  v.x = v.x * 0.5 - c.wall.x;
  v.z = v.z * 0.5 - c.wall.z;
  snd('fling', p.p, 0.5, 1.3);
}

/** Keep running along a wall while fast enough; true when it did. */
export function wallRun(p, c, dt, x, z, push, grav) {
  const v = p.v,
    tx = -c.wall.z,
    tz = c.wall.x,
    along = v.x * tx + v.z * tz,
    fast = Math.abs(along);
  const on =
    c.wallT > 0 &&
    !(p.stun > 0) &&
    push > 0.5 &&
    fast > T.wallRunMin &&
    v.y < 7 &&
    c.runT < T.wallRun &&
    x * c.wall.x + z * c.wall.z < 0.45;
  if (!on) {
    c.wallRun = false;
    return false;
  }
  if (!c.wallRun) {
    v.y = Math.max(v.y, 3.5);
  }
  c.wallRun = true;
  c.runT += dt;
  c.climbing = p.jet = false;
  const go = Math.sign(along) * Math.min(Math.max(fast, T.wallRunTop), fast + 12 * dt);
  v.x = tx * go - c.wall.x * 1.5;
  v.z = tz * go - c.wall.z * 1.5;
  v.y -= grav * (c.runT < T.wallRun * 0.6 ? 0.18 : 0.5) * dt;
  return true;
}

/** Kick off a wall towards the wish. */
export function wallJump(p, c, x, z) {
  const v = p.v,
    w = c.wall,
    k = Math.max(0.45, 1 - c.wallJumps * 0.14),
    into = Math.min(0, x * w.x + z * w.z);
  const dx = x - w.x * into * 1.6,
    dz = z - w.z * into * 1.6,
    go = clamp(Math.max(0, v.x * dx + v.z * dz) * 0.6 + 6, 8, 20);
  v.x = w.x * 7 + dx * go;
  v.z = w.z * 7 + dz * go;
  v.y = 12 * k;
  c.wallJumps++;
  c.runT = Math.max(0, c.runT - 0.8);
  c.jump = c.climbing = false;
  c.wallT = 0;
  c.climbT = Math.max(0, c.climbT - 0.5);
  snd('tap', p.p, 0.7, 0.8);
}
