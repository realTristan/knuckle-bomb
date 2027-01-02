// Climbing hand over hand, leaping up, running along a wall and kicking off it, and where the hand is drawn (P.grab).
// a.climbT is the tired arms: the HUD reads G.player.arms. Horror allows much less, see strength().
import { G, lerp, rr, clamp } from '../core.ts';
import { T } from './tuning.ts';
import { wish, wall, S, a, snd, tmp, grabV } from './state.ts';
import { slapLook } from './effects.ts';

// ---------- walls ----------
// nobody gets away over a roof in horror
export const strength = () => (G.mode == 'horror' ? 1.2 : T.climb);

/** Pressing forward into the wall I touch. */
export const facesWall = () => G.input.fwd > 0.3 && -(wish.x * wall.x + wish.z * wall.z) > 0.4;

/** A ledge just above that can be pulled over, even with tired arms. */
export function edgeNear(s) {
  const d = S.P.r * s + 0.5,
    x = S.P.p.x - wall.x * d,
    z = S.P.p.z - wall.z * d,
    y = S.W.ground(x, z, S.P.p.y + 3.2 * s),
    top = y - S.P.p.y;
  // only with air above it: half way up a tall wall is no edge
  return top > 0.1 && top < 2.8 * s && !S.W.solid(x, y + 0.3, z) && !S.W.solid(x, y + 1.3, z);
}

// hand over hand: up, down when looking down, and sideways
export function climb(dt, s) {
  const v = S.P.v;
  if (!a.climbing) {
    a.climbing = true;
    a.climbP = 0;
    pull(s);
  }
  a.climbT += dt;
  const was = Math.floor(a.climbP / Math.PI);
  a.climbP += (dt * Math.PI) / 0.2;
  if (Math.floor(a.climbP / Math.PI) != was) {
    pull(s);
  }
  const k = Math.sin(a.climbP),
    down = S.P.pitch < -1.15; // nearly at my feet: a glance at the street below must not slide me off
  const up = down ? -T.climbDown : T.climbUp * (0.8 + 0.4 * k * k);
  // what speed is left from a jump is kept
  v.y = v.y > up && !down ? Math.max(up, v.y - T.gravity * 0.6 * dt) : lerp(v.y, up, 1 - Math.exp(-22 * dt));
  const tx = -wall.z,
    tz = wall.x,
    side = (wish.x * tx + wish.z * tz) * T.climbSide,
    hold = 1 - Math.exp(-14 * dt),
    now = v.x * tx + v.z * tz,
    go = lerp(now, side, hold);
  v.x = tx * go - wall.x * 0.6;
  v.z = tz * go - wall.z * 0.6;
  S.P.jet = false;
}

// jump while climbing: a big pull up the same wall
export function leapUp(s) {
  const v = S.P.v;
  a.jump = 0;
  a.jetHold = -0.2;
  a.climbT += T.leapCost;
  a.climbing = false;
  v.y = Math.max(v.y, G.mode == 'horror' ? T.jump : T.leap);
  v.x = v.x * 0.5 - wall.x;
  v.z = v.z * 0.5 - wall.z;
  a.dipV += 1.8;
  pull(s);
  snd('fling', 0.5, 1.3);
  slapLook(tmp);
}

// fast along a wall: run on it for a moment
export function wallRun(dt, push, grav) {
  const v = S.P.v,
    tx = -wall.z,
    tz = wall.x,
    along = v.x * tx + v.z * tz,
    fast = Math.abs(along);
  const on =
    a.wallT > 0 &&
    a.loose <= 0 &&
    !(S.P.stun > 0) &&
    push > 0.5 &&
    G.input.fwd > 0.3 &&
    fast > T.wallRunMin &&
    v.y < 7 &&
    a.runT < T.wallRun &&
    wish.x * wall.x + wish.z * wall.z < 0.45;
  if (!on) {
    a.wallRun = 0;
    return false;
  }
  const way = Math.sign(along);
  if (!a.wallRun) {
    v.y = Math.max(v.y, 3.5);
    snd('tap', 0.6, 1.1);
  }
  a.wallRun = way;
  a.runT += dt;
  a.climbing = S.P.jet = false;
  const go = way * Math.min(Math.max(fast, T.wallRunTop), fast + 12 * dt);
  v.x = tx * go - wall.x * 1.5;
  v.z = tz * go - wall.z * 1.5;
  v.y -= grav * (a.runT < T.wallRun * 0.6 ? 0.18 : 0.5) * dt;
  const was = Math.floor(S.P.stride / Math.PI);
  S.P.stride += (fast * dt * Math.PI) / 2.6;
  if (Math.floor(S.P.stride / Math.PI) != was) {
    snd('step', 0.6, rr(1, 1.2));
  }
  return true;
}

/** Kick off the wall towards where I look. */
export function wallJump(s) {
  const v = S.P.v,
    k = Math.max(0.45, 1 - a.wallJumps * 0.14),
    fx = -Math.sin(S.P.yaw),
    fz = -Math.cos(S.P.yaw);
  // looking into the wall kicks straight off it
  const into = Math.min(0, fx * wall.x + fz * wall.z),
    dx = fx - wall.x * into * 1.6,
    dz = fz - wall.z * into * 1.6;
  const along = Math.max(0, v.x * dx + v.z * dz);
  const go = clamp(along * 0.6 + 6, 8, 20);
  v.x = wall.x * 7 + dx * go;
  v.z = wall.z * 7 + dz * go;
  v.y = (12 + Math.max(0, S.P.pitch) * 3) * k;
  a.wallJumps++;
  a.runT = Math.max(0, a.runT - 0.8);
  a.jump = a.wallT = 0;
  a.climbing = false;
  a.jetHold = -0.2;
  if (a.climbT < strength()) {
    a.climbT = Math.max(0, a.climbT - 0.5);
  } // tired arms stay tired
  a.dipV += 1.2;
  a.roll += (wall.x * Math.cos(S.P.yaw) - wall.z * Math.sin(S.P.yaw)) * 0.05;
  a.hand = -a.hand;
  handAt(
    tmp
      .copy(S.P.p)
      .addScaledVector(wall, -S.P.r * s)
      .setY(S.P.p.y + 1.6 * s),
    0.2,
  );
  snd('tap', 0.9, 0.8);
  snd('jump', 0.6, 1.15);
  G.fx?.shake?.(0.06);
  slapLook(tmp);
}

/** Draw a hand at p for t seconds (others see it too). */
export function handAt(p, t) {
  S.P.grab = grabV.copy(p);
  S.P.grabHand = a.hand > 0 ? 'R' : 'L';
  a.grabT = t;
}

/** Next hand hold while climbing. */
export function pull(s) {
  a.hand = -a.hand;
  const side = a.hand * 0.38 * s;
  tmp.set(
    S.P.p.x - wall.x * S.P.r * s + wall.z * side,
    S.P.p.y + 2.9 * s,
    S.P.p.z - wall.z * S.P.r * s - wall.x * side,
  );
  // keep the hand on the player's own right or left
  if ((tmp.x - S.P.p.x) * Math.cos(S.P.yaw) - (tmp.z - S.P.p.z) * Math.sin(S.P.yaw) > 0 != a.hand > 0) {
    tmp.x -= wall.z * side * 2;
    tmp.z += wall.x * side * 2;
  }
  handAt(tmp, 0.3);
  snd('tap', 0.5, rr(0.85, 1.1) * (a.climbT > strength() - 0.9 ? 0.6 : 1)); // the arms are going
}
