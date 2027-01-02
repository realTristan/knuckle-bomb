// Running, sliding, jumping and what happens when the feet touch the floor (including bouncing off soft things).
import { rr, G, clamp } from '../core.ts';
import { spring } from '../powerups.ts';
import { S, a, lastWall, has, snd, wish, setSpeed, toward } from './state.ts';
import { leave } from './life.ts';
import { T } from './tuning.ts';
import { dust } from './effects.ts';
import { boost } from './update.ts';
import { slam } from './slam.ts';

/** One step on the floor: dance hop, jump, water slide, slide or run. */
export function onGround(dt, push, ice, stunned) {
  const v = S.P.v;
  let h = Math.hypot(v.x, v.z);
  S.P.jet = a.climbing = false;
  a.climbT = a.wallJumps = a.turns = a.runT = a.wallRun = 0;
  lastWall.set(0, 0, 0);
  v.y = -1;

  if (has('dance')) {
    if (a.groundT > 0.22) {
      v.y = 7.5;
      leave();
      snd('jump', 0.4, rr(1.1, 1.4));
      return;
    }
  }
  if (a.jump > 0 && !stunned) {
    jump(h, push);
    return;
  }

  // a water slide takes you along
  const flow = G.world?.soft?.(S.P.p)?.flow;
  if (flow) {
    if ((a.jetSnd -= dt) <= 0) {
      a.jetSnd = 0.16;
      snd('chute', clamp(h * 0.04, 0.2, 0.7), 0.85 + h * 0.015);
    }
    a.chute = 0.15;
    v.x += flow[0] * dt;
    v.z += flow[1] * dt;
    h = Math.hypot(v.x, v.z);
    v.y = -1 - h;
  }

  // slide: a fresh press, or still holding it when landing fast
  const hold = !!G.input?.slide && !stunned;
  if (!a.sliding && hold && (a.slide > 0 || a.landSlide || (a.groundT < 0.03 && h > 8)) && (push > 0.2 || h > 3)) {
    a.sliding = true;
    a.slide = 0;
    if (a.slideCd <= 0 && h < T.slideMax) {
      a.slideCd = T.slideEvery;
      const to = Math.min(T.slideMax, Math.max(T.slideMin, h + T.slideBoost));
      if (push > 0.2 && h < T.run + 1) {
        v.x = (wish.x / push) * to;
        v.z = (wish.z / push) * to;
      } else {
        setSpeed(to);
      }
      snd('slide', 0.8, rr(0.95, 1.05));
      dust(S.P.p, 3, 2);
      h = Math.hypot(v.x, v.z);
    }
  }
  a.landSlide = false;
  if (a.sliding && (!hold || h < 5)) {
    a.sliding = false;
  }
  if (a.sliding) {
    if ((a.jetSnd -= dt) <= 0) {
      a.jetSnd = 0.15;
      snd('slide', clamp(h * 0.025, 0.15, 0.6), 0.7 + h * 0.02);
    }
    if (push) {
      toward(v, (wish.x / push) * h, (wish.z / push) * h, h * 1.7 * dt);
      setSpeed(h);
    }
    setSpeed(Math.max(0, h - (ice ? 1 : T.slideDrag) * dt));
    return;
  }

  // run: snappy up to run speed, extra speed fades slowly so a late hop still keeps it
  if (stunned) {
    toward(v, 0, 0, 14 * dt);
    return;
  }
  if (push) {
    const top = T.run * push * boost(S.P) * (ice ? 1.25 : 1) * a.walk,
      keep = a.groundT < 0.1 ? h : h - 15 * dt,
      to = Math.max(top, keep) / push;
    toward(v, wish.x * to, wish.z * to, (ice ? 13 : T.accel * (G.weather?.grip(S.P.p) ?? 1)) * dt);
  } else {
    toward(v, 0, 0, (ice ? 2 : (h > T.run + 2 ? 34 : T.stop) * (G.weather?.grip(S.P.p) ?? 1)) * dt);
  }
}

/** Leave the ground; bigger right after a slam, faster on timed hops. */
export function jump(h, push) {
  const v = S.P.v;
  const big = a.slamT < 0.3;
  v.y = (big ? T.slamJump : T.jump) * spring(S.P);
  if (a.sliding) {
    if (h < 26) {
      setSpeed(h + T.slideJump);
    }
    v.y += 0.8;
  } else if (push > 0.5 && h > T.run * 0.85 && a.groundT < 0.1 && a.hop > 0 && h < T.hopMax) {
    setSpeed(Math.min(T.hopMax, h * 1.05 + 0.3)); // well timed hops add speed
  }
  a.hop = 1;
  a.jump = 0;
  a.jetHold = -0.13;
  leave();
  a.slamT = 9;
  a.dipV += 1.1;
  snd('jump', big ? 1 : 0.6, big ? 0.8 : rr(0.95, 1.1));
  if (big) {
    dust(S.P.p, 6, 4);
    G.fx?.shake?.(0.12);
  }
}

// vinyl throws you back up, more so with jump held
export function boing(fall, jumpKey) {
  const q = G.world?.soft?.(S.P.p),
    v = S.P.v;
  if (!q?.k || fall < 3.5) {
    return false;
  }
  const up = Math.min(q.most || 15, fall * q.k + (jumpKey ? 4 : 0));
  if (up < 4) {
    return false;
  }
  v.y = up;
  leave();
  a.jump = 0;
  a.jetHold = -0.15;
  a.dipV += 1.5;
  S.P.fuel = Math.min(1, S.P.fuel + 0.25);
  a.charges = 2;
  return true;
}

/** Feet touch down: refill, sound, dip, and finish a slam. */
export function land(v, s) {
  S.P.landT = G.time;
  S.P.landV = Math.max(0, v);
  a.groundT = 0;
  a.pops = 0;
  S.P.fuel = Math.min(1, S.P.fuel + 0.15);
  S.P.stride = Math.round((S.P.stride || 0) / Math.PI) * Math.PI; // the next step starts from a planted foot
  if (a.flingCd <= 0) {
    G.player.flung = 0;
  }
  if (a.slam) {
    slam(a.slam - S.P.p.y, s);
    return;
  }
  a.dipV -= clamp(v * 0.22, 0, 6);
  if (v > 5) {
    snd('land', clamp(v / 24, 0.2, 1), rr(0.9, 1.1));
  }
  if (v > 13) {
    dust(S.P.p, 5, 3);
    G.fx?.shake?.(clamp((v - 13) * 0.012, 0, 0.2));
  }
}
