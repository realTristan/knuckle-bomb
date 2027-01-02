// Running, sliding and jumping of a bot, as player/ground.ts.
import { T } from '../../player.ts';
import { spring, run as boost } from '../../powerups.ts';
import { G } from '../../core.ts';
import { setSpeed, leave, has, toward } from './state.ts';

/** Leave the ground, with the bigger jump right after a slam and speed for timed hops. */
export function jump(p, c, h, push) {
  const v = p.v,
    big = c.slamT < 0.3;
  v.y = (big ? T.slamJump : T.jump) * spring(p);
  if (c.sliding) {
    if (h < 26) {
      setSpeed(v, h + T.slideJump);
    }
    v.y += 0.8;
  } else if (push > 0.5 && h > T.run * 0.85 && c.groundT < 0.1 && c.hop && h < T.hopMax) {
    setSpeed(v, Math.min(T.hopMax, h * 1.05 + 0.3));
  }
  c.hop = 1;
  c.jump = false;
  leave(p, c);
}

/** One step on the floor: slide, jump or run towards the wish. */
export function onGround(p, c, dt, x, z, push, ice, stunned) {
  const v = p.v;
  let h = Math.hypot(v.x, v.z);
  p.jet = c.climbing = false;
  c.climbT = c.wallJumps = c.turns = c.runT = 0;
  c.last.set(0, 0, 0);
  v.y = -1;
  const flow = G.world.soft?.(p.p)?.flow;
  if (flow) {
    v.x += flow[0] * dt;
    v.z += flow[1] * dt;
    h = Math.hypot(v.x, v.z);
    v.y = -1 - h;
  }
  if (has(p, 'dance')) {
    if (c.groundT > 0.22) {
      v.y = 7.5;
      leave(p, c);
      return;
    }
  }
  if (c.jump && !stunned) {
    jump(p, c, h, push);
    return;
  }
  const hold = c.slide && !stunned;
  if (!c.sliding && hold && (push > 0.2 || h > 3)) {
    c.sliding = true;
    if (c.slideCd <= 0 && h < T.slideMax) {
      c.slideCd = T.slideEvery;
      const to = Math.min(T.slideMax, Math.max(T.slideMin, h + T.slideBoost));
      if (push > 0.2 && h < T.run + 1) {
        v.x = (x / push) * to;
        v.z = (z / push) * to;
      } else {
        setSpeed(v, to);
      }
      h = Math.hypot(v.x, v.z);
    }
  }
  if (c.sliding && (!hold || h < 5)) {
    c.sliding = false;
  }
  if (c.sliding) {
    if (push) {
      toward(v, (x / push) * h, (z / push) * h, h * 1.7 * dt);
      setSpeed(v, h);
    }
    setSpeed(v, Math.max(0, h - (ice ? 1 : T.slideDrag) * dt));
    return;
  }
  if (stunned) {
    toward(v, 0, 0, 14 * dt);
    return;
  }
  if (push) {
    const top = T.run * push * boost(p) * (p.st.shrink > G.time ? 1.35 : 1) * (ice ? 1.25 : 1) * (p.zoom ? 0.8 : 1),
      to = Math.max(top, c.groundT < 0.1 ? h : h - 15 * dt) / push;
    toward(v, x * to, z * to, (ice ? 13 : T.accel * (G.weather?.grip(p.p) ?? 1)) * dt);
  } else {
    toward(v, 0, 0, (ice ? 2 : (h > T.run + 2 ? 34 : T.stop) * (G.weather?.grip(p.p) ?? 1)) * dt);
  }
}
