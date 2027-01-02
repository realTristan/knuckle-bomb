// Off the ground: jumps, slam, steering, jetpack, and the bubble. As player/air.ts.
import { G } from '../../core.ts';
import { T, jetTime } from '../../player.ts';
import { run as boost } from '../../powerups.ts';
import { jump } from './ground.ts';
import { leapUp, wallJump, edgeNear, climb, wallRun } from './walls.ts';
import { toward, snd, leave } from './state.ts';

/** One step off the ground. */
export function inAir(p, c, dt, x, z, push, grav, limp) {
  const W = G.world,
    v = p.v,
    h = Math.hypot(v.x, v.z),
    touching = c.wallT > 0;
  c.sliding = false;
  if (c.jump && !limp && !c.slamY) {
    if (c.coyote > 0) {
      jump(p, c, h, push);
      return;
    }
    if (touching) {
      // facing it: a big pull up the same wall. Else a kick off it
      if (-(x * c.wall.x + z * c.wall.z) > 0.4 && !c.wallRun && c.climbT < strength()) {
        leapUp(p, c);
      } else {
        wallJump(p, c, x, z);
      }
      return;
    }
  }
  if (c.slamY) {
    v.y = -T.slam;
    toward(v, 0, 0, 20 * dt);
    return;
  }
  if (c.slam && !limp && p.p.y - W.ground(p.p.x, p.p.z, p.p.y + 0.3) > 1.7) {
    c.slam = c.climbing = p.jet = false;
    c.slamY = p.p.y;
    v.y = -T.slam;
    v.x *= 0.4;
    v.z *= 0.4;
    snd('fling', p.p, 0.5, 0.6);
    return;
  }
  if (push) {
    const most = Math.max(h, T.run * push * boost(p)),
      acc = (p.jet ? 40 : T.airAccel) * dt;
    v.x += x * acc;
    v.z += z * acc;
    const n = Math.hypot(v.x, v.z);
    if (n > most) {
      v.x *= most / n;
      v.z *= most / n;
    }
  }
  const into = -(x * c.wall.x + z * c.wall.z);
  if (touching && c.last.dot(c.wall) < 0.5) {
    c.last.copy(c.wall);
    if (++c.turns < 4) {
      c.climbT = Math.max(0, c.climbT - T.climb * 0.6);
    }
  }
  // c.top: how high the way goes, no higher than that
  const can = touching && into > (c.climbing ? 0.1 : 0.4) && c.airT > 0.05 && p.p.y < c.top;
  // coming in fast at a flat angle is a run along the wall, not a climb
  const runs =
    !c.climbing && into < 0.7 && c.runT < T.wallRun && Math.abs(v.z * c.wall.x - v.x * c.wall.z) > T.wallRunMin;
  if (can && !runs && (c.climbT < strength() || edgeNear(p, c)) && (c.climbing || v.y < 9)) {
    climb(p, c, dt, x, z);
    return;
  }
  if (wallRun(p, c, dt, x, z, push, grav)) {
    return;
  }
  c.climbing = false;
  p.jet = c.jet && !limp && p.fuel > 0 && c.airT > 0.1;
  if (p.jet) {
    p.fuel = Math.max(0, p.fuel - dt / jetTime(p));
    if (v.y < T.jetUp) {
      v.y = Math.min(T.jetUp, v.y + (v.y < 0 ? 85 : 44) * dt);
    } else {
      v.y -= grav * dt;
    }
    return;
  }
  v.y -= grav * (v.y < 0 ? 1.12 : 1) * dt;
  if (can && v.y < -5) {
    v.y = -5;
  }
}

// the walls, as src/player.ts has them
const strength = () => (G.mode == 'horror' ? 1.2 : T.climb);

/** One step trapped in a bubble: float up slowly. */
export function inBubble(p, c, dt) {
  const v = p.v;
  c.climbing = p.jet = c.sliding = false;
  c.slamY = 0;
  if (p.ground) {
    leave(p, c);
  }
  v.y += (2.4 - v.y) * 3 * dt;
  toward(v, 0, 0, 4 * dt);
  if (p.p.y > 24) {
    v.y = Math.min(v.y, 0);
  }
}
