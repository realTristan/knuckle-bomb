// One step of a bot body: like player/step.ts, plus landing (with the slam damage), pads and stepping up.
import { G, clamp, arr } from '../../core.ts';
import { T, apart, moveName, slamCars, slamWall } from '../../player.ts';
import { wet } from '../../world/water.ts';
import { STEP, has, leave, setSpeed, snd } from './state.ts';
import { inBubble, inAir } from './air.ts';
import { inWater } from './water.ts';
import { onGround } from './ground.ts';

/** Move bot p by one frame according to the wishes in c. One-off wishes (jump, slam) are used up. */
export function move(p, c, dt) {
  if (!(dt > 0)) {
    return;
  }
  if (!c.on) {
    c.on = true;
    c.safe.copy(p.p);
  }
  if (G.world.map?.carry?.(p, dt, c.jump)) {
    c.jump = c.slam = false;
    return;
  }
  const all = Math.min(dt, 0.1),
    n = Math.ceil(all / (STEP * 1.2));
  for (let i = 0; i < n; i++) {
    step(p, c, all / n);
  }
  c.jump = c.slam = false;
}

function step(p, c, dt) {
  const W = G.world,
    v = p.v,
    s = p.scale || 1,
    grav = T.gravity * (G.grav ?? 1);
  const stunned = p.stun > 0,
    bubble = has(p, 'bubble'),
    ice = has(p, 'ice') || !!W.slick?.(p.p) || p.slickT > G.time;
  const steer = has(p, 'dance') ? 0.35 : 1,
    ctl = stunned || bubble ? 0 : steer;
  if (stunned) {
    p.stun -= dt;
  }
  // an ice block slides, and that is all
  if (has(p, 'ice')) {
    c.jump = c.jet = c.slam = false;
    c.slamY = c.wallT = 0;
  }
  c.slideCd -= dt;
  c.flingCd -= dt;
  c.slamT += dt;
  c.wallT -= dt;
  c.padT -= dt;
  c.out -= dt;
  if ((c.grabT -= dt) <= 0) {
    p.grab = null;
  }
  const l = Math.max(1, Math.hypot(c.x, c.z)),
    x = (c.x / l) * ctl,
    z = (c.z / l) * ctl,
    push = Math.min(1, Math.hypot(x, z));
  if (p.ground && v.y > 2) {
    leave(p, c);
    c.slamY = 0;
  } // something threw us up
  if (v.y > 14 && c.swim) {
    c.out = 0.3;
  }
  c.swim = !bubble && !c.climbing && wet(p, c);
  if (bubble) {
    inBubble(p, c, dt);
  } else if (c.swim) {
    inWater(p, c, dt, x, z, push, s, stunned);
  } else if (p.ground) {
    onGround(p, c, dt, x, z, push, ice, stunned);
  } else {
    inAir(p, c, dt, x, z, push, grav, stunned);
  }
  if (bubble || c.swim || p.ground || c.slamY) {
    c.wallRun = false;
  }

  const h = Math.hypot(v.x, v.z);
  if (h > T.cap) {
    setSpeed(v, T.cap + (h - T.cap) * Math.exp(-7 * dt));
  }
  v.y = clamp(v.y, -46, 36);
  const on = apart(p, dt, p.giantS?.wind > 0 ? 'fist' : c.slamY > 0);
  if (on) {
    if (c.slamY) {
      land(p, c, 0, s);
    }
    leave(p, c);
    snd('jump', p.p, 0.6, 1.3);
    G.monkes?.get?.(on.id)?.anim.pop(-7);
  }
  const was = p.ground,
    fall = v.y;
  p.p.addScaledVector(v, dt);
  const hit = W.collide(p.p, p.r * s, p.h * s, v);
  if (!isFinite(p.p.x + p.p.y + p.p.z + v.x + v.y + v.z)) {
    p.p.copy(c.safe);
    v.set(0, 0, 0);
  }
  if (p.p.y < -0.5) {
    p.p.y = Math.max(0, W.ground(p.p.x, p.p.z, 1));
    v.y = 0;
  }

  if (hit.ceil && c.climbing) {
    c.climbT = T.climb;
  }
  p.ground = !!hit.ground && v.y <= 0.5 && !c.swim;
  if (hit.wallN && Math.abs(hit.wallN.y) < 0.5) {
    c.wall.copy(hit.wallN);
    c.wallT = 0.14;
    if (p.ground) {
      stepUp(p, c, x, z, s);
    }
  } else if (c.climbing && !p.ground && c.wallT < 0.1) {
    c.climbing = false;
    v.y = Math.max(v.y, 7.5);
    v.x -= c.wall.x * 5;
    v.z -= c.wall.z * 5;
  }
  if (p.ground) {
    c.safe.copy(p.p);
    if (!was) {
      land(p, c, -fall, s);
      if (boing(p, c, -fall)) {
        pads(p, c);
        return;
      }
    }
    c.groundT += dt;
    c.airT = 0;
    c.coyote = T.coyote;
    if (c.groundT > 0.05) {
      p.fuel = Math.min(1, p.fuel + T.jetRefill * dt);
      if (c.flingCd <= 0) {
        c.charges = 2;
      }
    }
  } else {
    c.groundT = 0;
    c.airT += dt;
    c.coyote -= dt;
  }
  pads(p, c);
  p.move = moveName({
    slam: !!c.slamY,
    climb: c.climbing || c.wallRun,
    swim: c.swim,
    jet: p.jet,
    slide: c.sliding,
    ground: p.ground,
  });
}

function boing(p, c, fall) {
  const q = G.world.soft?.(p.p);
  if (!q?.k || fall < 3.5) {
    return false;
  }
  const up = Math.min(q.most || 15, fall * q.k);
  if (up < 4) {
    return false;
  }
  p.v.y = up;
  leave(p, c);
  c.charges = 2;
  return true;
}

/** Touching the ground or water; finishes a slam with its damage. */
export function land(p, c, fall, s) {
  c.groundT = 0;
  p.fuel = Math.min(1, p.fuel + 0.15);
  p.landT = G.time;
  p.landV = Math.max(0, fall);
  if (!c.slamY) {
    return;
  }
  const k = clamp((c.slamY - p.p.y) / 14, 0.25, 1),
    R = T.slamR * (0.8 + k * 0.5) * Math.min(s, 1.5);
  c.slamY = c.slamT = 0;
  G.send('slam', { id: p.id, p: arr(p.p), k: +k.toFixed(2), r: +R.toFixed(2) });
  slamCars(p, R, 20 + 40 * k);
  for (const t of G.targets()) {
    if (t === p || !t.alive) {
      continue;
    }
    const dx = t.p.x - p.p.x,
      dz = t.p.z - p.p.z,
      d = Math.hypot(dx, dz);
    if (d > R || Math.abs(t.p.y - p.p.y) > 2.6 || slamWall(p.p, t.p)) {
      continue;
    }
    const near = 1 - (d / R) * 0.6,
      l = d || 1;
    G.rules?.hit?.(t, Math.round((12 + 20 * k) * near), {
      by: p.id,
      w: 'slam',
      head: false,
      dir: [dx / l, 0.6, dz / l],
      knock: (8 + 8 * k) * near,
    });
  }
}

function stepUp(p, c, x, z, s) {
  const W = G.world,
    w = c.wall;
  if (x * w.x + z * w.z > -0.2) {
    return;
  }
  const d = p.r * s + 0.2,
    X = p.p.x - w.x * d,
    Z = p.p.z - w.z * d,
    y = p.p.y,
    up = W.ground(X, Z, y + 1.15) - y;
  if (up < 0.03 || up > 1.12) {
    return;
  }
  for (let q = 0.15; q < p.h * s; q += 0.5) {
    if (W.solid(X, y + up + q, Z) || W.solid(p.p.x, y + up + q, p.p.z)) {
      return;
    }
  }
  p.p.y += up + 0.01;
  p.p.x -= w.x * 0.06;
  p.p.z -= w.z * 0.06;
}

function pads(p, c) {
  const list = G.world.pads;
  if (!list || c.padT > 0) {
    return;
  }
  for (const q of list) {
    const dx = p.p.x - q.p.x,
      dz = p.p.z - q.p.z,
      y = p.p.y - q.p.y;
    if (dx * dx + dz * dz > q.r * q.r || y < -0.6 || y > 0.8) {
      continue;
    }
    c.padT = 0.3;
    c.slamY = c.climbT = 0;
    c.charges = 2;
    p.v.y = q.up || 20;
    p.fuel = 1;
    leave(p, c);
    p.p.y += 0.02;
    snd('jump', p.p, 0.8, 0.7);
    return;
  }
}
