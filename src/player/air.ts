// Everything off the ground: coyote jump, jumping off walls, slam, air steering, climbing, wall run, jetpack, gravity.
// Also the bubble, which floats.
// Careful: a plain jump is 2.7 m and must stay so: crouch in it slides on landing (it slammed from 1.7 m up), and the
// jetpack lights only once the jump has nearly run out (holding a moment too long rocketed up).
import { G } from '../core.ts';
import { S, a, toward, snd, wish, wall, lastWall } from './state.ts';
import { jump } from './ground.ts';
import { facesWall, strength, leapUp, wallJump, edgeNear, climb, wallRun } from './walls.ts';
import { T } from './tuning.ts';
import { boost, jetTime } from './update.ts';
import { leave } from './life.ts';

/** One step off the ground. */
export function inAir(dt, push, jumpKey, grav, s) {
  const v = S.P.v,
    h = Math.hypot(v.x, v.z);
  a.sliding = false;
  const touching = a.wallT > 0;

  if (a.jump > 0 && S.P.stun <= 0 && !a.slam) {
    if (a.coyote > 0) {
      jump(h, push);
      return;
    }
    if (touching) {
      if (facesWall() && S.P.pitch > -0.5 && !a.wallRun && a.climbT < strength()) {
        leapUp(s);
      } else {
        wallJump(s);
      }
      return;
    }
  }
  if (a.slam) {
    v.y = -T.slam;
    toward(v, 0, 0, 20 * dt);
    return;
  }
  if (a.slide > 0 && S.P.stun <= 0) {
    const gap = S.P.p.y - S.W.ground(S.P.p.x, S.P.p.z, S.P.p.y + 0.3);
    // looking down asks for the slam already from lower
    if (gap > T.slamGap || (gap > 1.7 && S.P.pitch < -0.6)) {
      a.landSlide = false;
      a.slide = 0;
      a.slam = S.P.p.y;
      a.climbing = S.P.jet = false;
      v.y = -T.slam;
      v.x *= 0.4;
      v.z *= 0.4;
      snd('fling', 0.5, 0.6);
      return;
    }
    a.landSlide = true; // pressed on the way through a jump: kept until the feet are down, while held
  }
  a.landSlide = a.landSlide && !!G.input?.slide;

  // steer: turning never adds speed beyond what we have
  if (push) {
    const most = Math.max(h, T.run * push * boost(S.P)),
      acc = (S.P.jet ? 40 : T.airAccel) * dt;
    v.x += wish.x * acc;
    v.z += wish.z * acc;
    const n = Math.hypot(v.x, v.z);
    if (n > most) {
      v.x *= most / n;
      v.z *= most / n;
    }
  }

  // hand over hand up a wall
  const into = -(wish.x * wall.x + wish.z * wall.z);
  if (touching && lastWall.dot(wall) < 0.5) {
    lastWall.copy(wall);
    if (++a.turns < 4) {
      a.climbT = Math.max(0, a.climbT - T.climb * 0.6);
    } // a new wall gives new strength, a corner not forever
  }
  const can = touching && a.loose <= 0 && into > (a.climbing ? 0.1 : 0.4) && G.input.fwd > 0.3 && a.airT > 0.05;
  // coming in fast at a flat angle is a wall run, not a climb that would stop you
  const runs = !a.climbing && into < 0.7 && a.runT < T.wallRun && Math.abs(v.z * wall.x - v.x * wall.z) > T.wallRunMin;
  // the last bit to an edge always works, however tired the arms are
  if (can && !runs && (a.climbT < strength() || edgeNear(s)) && (a.climbing || v.y < 9)) {
    climb(dt, s);
    return;
  }
  if (wallRun(dt, push, grav)) {
    return;
  }
  a.climbing = false;

  // jetpack: hold, a quick tap stays a buffered jump
  a.jetHold = jumpKey ? a.jetHold + dt : 0;
  const near = v.y < 0 && a.jump > 0 && S.P.p.y - S.W.ground(S.P.p.x, S.P.p.z, S.P.p.y + 0.3) < -v.y * T.buffer;
  // not while still shooting up from the take off; once lit it stays
  S.P.jet = jumpKey && a.jetHold > 0.1 && (S.P.jet || v.y < 3 || a.airT > 0.4) && S.P.fuel > 0 && !near;
  if (S.P.jet) {
    S.P.fuel = Math.max(0, S.P.fuel - dt / jetTime(S.P));
    if (v.y < T.jetUp) {
      v.y = Math.min(T.jetUp, v.y + (v.y < 0 ? 85 : 44) * dt);
    } else {
      v.y -= grav * dt;
    }
    if ((a.jetSnd -= dt) <= 0) {
      a.jetSnd = 0.13;
      snd('jet', 0.45, 0.9 + (1 - S.P.fuel) * 0.35);
    }
    return;
  }
  // a little hang at the top, a bit heavier on the way down
  const falling = v.y < 0 ? 1.12 : 1,
    hang = Math.abs(v.y) < 2.5 && jumpKey ? 0.6 : falling;
  v.y -= grav * hang * dt;
  if (can && v.y < -5) {
    v.y = -5;
  } // tired arms still slow the fall
}

/** One step trapped in a bubble: jumping six times pops it. */
export function inBubble(dt) {
  const v = S.P.v;
  a.climbing = S.P.jet = a.sliding = false;
  a.slam = 0;
  if (S.P.ground) {
    leave();
  }
  v.y += (2.4 + Math.sin(G.time * 2.4) * 0.6 - v.y) * 3 * dt;
  toward(v, 0, 0, 4 * dt);
  if (S.P.p.y > 24) {
    v.y = Math.min(v.y, 0);
  }
  if (a.jump <= 0) {
    return;
  }
  a.jump = 0;
  a.dipV += 1.4;
  snd('bubble', 0.5, 1 + a.pops * 0.12);
  if (++a.pops < 6) {
    return;
  }
  a.pops = 0;
  (S.P.stEnd ||= {}).bubble = G.time; // rules give a short break before the next one
  G.send('status', { id: S.P.id, k: 'bubble', t: 0 });
  snd('pop');
}
