// One fixed physics step: timers, the wish from the keys, one way of moving (bubble, water, ground, air), then pushing
// against bodies and the world, and what happens on landing. p.move, which the animations read, is set at the end.
import { G, clamp, rr } from '../core.ts';
import { wet } from '../world/water.ts';
import { S, has, a, wish, setSpeed, snd, safe, wall, prev } from './state.ts';
import { T } from './tuning.ts';
import { inBubble, inAir } from './air.ts';
import { inWater } from './water.ts';
import { onGround, land, boing } from './ground.ts';
import { apart } from './bodies.ts';
import { slam } from './slam.ts';
import { leave } from './life.ts';

/** The one word for how a body moves right now (animations and sounds read p.move). Bots use it too. */
export function moveName(is: {
  slam: boolean;
  climb: boolean;
  swim: boolean;
  jet: boolean;
  slide: boolean;
  ground: boolean;
}) {
  if (is.slam) {
    return 'slam';
  }
  if (is.climb) {
    return 'climb';
  }
  if (is.swim) {
    return 'swim';
  }
  if (is.jet) {
    return 'jet';
  }
  if (is.slide) {
    return 'slide';
  }
  return is.ground ? 'ground' : 'air';
}

/** One physics step of my monke. */
export function step(dt) {
  const I = G.input,
    v = S.P.v,
    s = S.P.scale || 1,
    grav = T.gravity * (G.grav ?? 1);
  const stunned = S.P.stun > 0,
    bubble = has('bubble'),
    dance = has('dance'),
    ice = has('ice') || !!G.world?.slick?.(S.P.p) || S.P.slickT > G.time;
  const steer = dance ? 0.35 : 1,
    ctl = stunned || bubble ? 0 : steer,
    iced = has('ice');
  if (stunned) {
    S.P.stun -= dt;
  }
  a.jump -= dt;
  a.slide -= dt;
  a.slideCd -= dt;
  a.flingCd -= dt;
  a.slamT += dt;
  a.wallT -= dt;
  a.padT -= dt;
  a.out -= dt;
  a.loose -= dt;
  a.chute -= dt;
  if ((a.grabT -= dt) <= 0 && !a.climbing) {
    S.P.grab = null;
  }

  // where the keys point
  const sin = Math.sin(S.P.yaw),
    cos = Math.cos(S.P.yaw);
  let f = (I?.fwd || 0) * ctl,
    r = (I?.strafe || 0) * ctl;
  const il = Math.hypot(f, r);
  if (il > 1) {
    f /= il;
    r /= il;
  }
  wish.set(-sin * f + cos * r, 0, -cos * f - sin * r);
  const push = Math.min(1, il * ctl);
  const jumpKey = !!I?.jump && ctl > 0 && !iced;
  // an ice block slides, and that is all: no jump, jet, climb or slam
  if (iced) {
    a.jump = a.slam = 0;
    a.slide = Math.min(a.slide, 0);
    a.loose = 0.1;
  }

  const dry = !a.swim;
  a.swim = !bubble && !a.climbing && wet(S.P, a);
  if (bubble) {
    inBubble(dt);
  } else if (a.swim) {
    inWater(dt, f, r, dry, jumpKey, s);
  } else if (S.P.ground) {
    onGround(dt, push, ice, stunned);
  } else {
    inAir(dt, push, jumpKey, grav, s);
  }
  if (bubble || a.swim || S.P.ground || a.slam) {
    a.wallRun = 0;
  } // or the view stays tilted

  // limits
  const h = Math.hypot(v.x, v.z);
  if (h > T.cap) {
    setSpeed(T.cap + (h - T.cap) * Math.exp(-7 * dt));
  }
  v.y = clamp(v.y, -46, 36);

  const on = apart(S.P, dt, S.P.giantS?.wind > 0 ? 'fist' : a.slam > 0);
  if (on) {
    if (a.slam) {
      slam(a.slam - S.P.p.y, s);
    } // it comes down on the roof
    leave();
    a.jump = 0;
    a.jetHold = -0.15;
    a.dipV += 2;
    S.P.fuel = Math.min(1, S.P.fuel + 0.3);
    snd('jump', 0.8, 1.3);
    G.monkes?.get?.(on.id)?.anim.pop(-7);
  }
  const was = S.P.ground,
    fall = v.y;
  S.P.p.addScaledVector(v, dt);
  const c = S.W.collide(S.P.p, S.P.r * s, S.P.h * s, v);
  if (!isFinite(S.P.p.x + S.P.p.y + S.P.p.z + v.x + v.y + v.z)) {
    S.P.p.copy(safe);
    v.set(0, 0, 0);
  }
  S.P.p.x = clamp(S.P.p.x, -S.W.bounds.x, S.W.bounds.x);
  S.P.p.z = clamp(S.P.p.z, -S.W.bounds.z, S.W.bounds.z);
  if (c.ceil && a.climbing) {
    a.climbT = T.climb;
  }
  const under = S.P.p.y < 0; // the ground is at 0 everywhere, never below it
  if (under) {
    S.P.p.y = 0;
    v.y = Math.max(0, v.y);
  }

  S.P.ground = (c.ground || under) && v.y <= 0.5 && !a.swim; // nobody walks on the sand below
  if (c.wallN && Math.abs(c.wallN.y) < 0.5) {
    wall.copy(c.wallN);
    a.wallT = 0.14;
    if (S.P.ground) {
      stepUp(s);
    }
  } else if (a.climbing && !S.P.ground && a.wallT < 0.1 && v.y > 0) {
    // reached the top: pop over the edge
    a.climbing = false;
    v.y = Math.max(v.y, 7);
    v.x += -wall.x * 5.5;
    v.z += -wall.z * 5.5;
    a.dipV += 1.5;
    snd('jump', 0.5, 1.2);
  }
  if (S.P.ground && was) {
    // a ledge lifts the body at once, the view follows smoothly
    const rise = S.P.p.y - prev.y,
      most = 1.1 * Math.hypot(S.P.p.x - prev.x, S.P.p.z - prev.z) + 0.004,
      jolt = rise - clamp(rise, -most, most);
    prev.y += jolt;
    a.step = clamp(a.step - jolt, -1.3, 1.3);
  }
  if (S.P.ground) {
    safe.copy(S.P.p);
    if (!was) {
      land(-fall, s);
    }
    if (!was && boing(-fall, jumpKey)) {
      a.airT = 0;
      pads();
      return;
    }
    a.groundT += dt;
    a.airT = 0;
    a.coyote = T.coyote;
    if (a.groundT > 0.05) {
      S.P.fuel = Math.min(1, S.P.fuel + T.jetRefill * dt);
      if (a.flingCd <= 0) {
        a.charges = 2;
      }
    }
  } else {
    a.groundT = 0;
    a.airT += dt;
    a.coyote -= dt;
    if (!jumpKey) {
      a.jetHold = 0;
    }
  }
  pads();
  footsteps(dt);
  S.P.move = moveName({
    slam: !!a.slam,
    climb: a.climbing || !!a.wallRun,
    swim: a.swim,
    jet: S.P.jet,
    slide: a.sliding || a.chute > 0,
    ground: S.P.ground,
  });
  G.player.charges = a.charges;
}

// small rubble is walked over, not bumped into
function stepUp(s) {
  const into = S.P.v.x * wall.x + S.P.v.z * wall.z,
    going = wish.x * wall.x + wish.z * wall.z;
  if (into > 0.2 || going > -0.2) {
    return;
  }
  const d = S.P.r * s + 0.2,
    x = S.P.p.x - wall.x * d,
    z = S.P.p.z - wall.z * d,
    y = S.P.p.y;
  const up = S.W.ground(x, z, y + 1.15) - y;
  if (up < 0.03 || up > 1.12) {
    return;
  }
  for (let q = 0.15; q < S.P.h * s; q += 0.5) {
    if (S.W.solid(x, y + up + q, z) || S.W.solid(S.P.p.x, y + up + q, S.P.p.z)) {
      return;
    }
  }
  S.P.p.y += up + 0.01;
  S.P.p.x -= wall.x * 0.06;
  S.P.p.z -= wall.z * 0.06;
}

function pads() {
  const list = G.world?.pads;
  if (!list || a.padT > 0) {
    return;
  }
  for (let i = 0; i < list.length; i++) {
    const q = list[i],
      dx = S.P.p.x - q.p.x,
      dz = S.P.p.z - q.p.z,
      y = S.P.p.y - q.p.y;
    if (dx * dx + dz * dz > q.r * q.r || y < -0.6 || y > 0.8) {
      continue;
    }
    a.padT = 0.3;
    a.slam = a.climbT = 0;
    a.climbing = false;
    S.P.v.y = q.up || 20;
    S.P.fuel = 1;
    a.charges = 2;
    a.jump = 0;
    a.jetHold = -0.3;
    a.dipV += 3;
    leave();
    S.P.p.y += 0.02;
    snd('jump', 1, 0.7);
    G.fx?.ring?.(S.P.p.clone(), 2.4, 0.3, G.PAL.yel, true);
    return;
  }
}

function footsteps(dt) {
  if (!S.P.ground || a.sliding) {
    return;
  }
  const h = Math.hypot(S.P.v.x, S.P.v.z);
  if (h < 0.6) {
    return;
  }
  // the King is heavy: slower, deeper steps that shake the ground
  const was = Math.floor(S.P.stride / Math.PI),
    king = S.P.king && !(S.P.giantT > G.time);
  S.P.stride += (h * dt * Math.PI) / (1.05 + h * 0.125) / (king ? 1.5 : 1);
  if (Math.floor(S.P.stride / Math.PI) == was) {
    return;
  }
  snd('step', king ? 1 : clamp(h * 0.05, 0.1, 0.6), king ? rr(0.5, 0.6) : rr(0.9, 1.1));
  if (king) {
    G.fx?.shake?.(0.1);
  }
}
