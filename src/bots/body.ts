// The same body the player has (js/player.js), driven by a few wishes instead of keys.
import { G, V, arr, clamp, lerp, rr } from '../core.ts';
import { T, apart, jetTime, slamCars, slamWall } from '../player.ts';
import { run as boost, spring } from '../powerups.ts';
import { FLOAT, LEAP, surface, swim, wet } from '../world/water.ts';

const STEP = 1 / 60,
  dir = V(),
  eye = V(),
  grab = V();
const snd = (n, p, vol = 1, pitch = 1) => G.audio?.play?.(n, { p, vol, pitch });
const has = (p, k) => p.st[k] > G.time;

// wishes: x z (a direction up to 1 long), jump (once), jet (hold), slide (hold), slam (once)
export const makeBody = () => ({
  x: 0,
  z: 0,
  jump: false,
  jet: false,
  slide: false,
  slam: false,
  sliding: false,
  slideCd: 0,
  slamY: 0,
  slamT: 9,
  climbT: 0,
  climbP: 0,
  climbing: false,
  runT: 0,
  wallRun: false,
  top: Infinity,
  turns: 0,
  wallT: 0,
  wallJumps: 0,
  wall: V(),
  last: V(),
  coyote: 0,
  airT: 0,
  groundT: 0,
  hop: 0,
  charges: 2,
  flingCd: 0,
  grabT: 0,
  grabV: V(),
  padT: 0,
  safe: V(),
  on: false,
  swim: false,
  out: 0,
});
export function clean(c) {
  Object.assign(c, {
    jump: false,
    jet: false,
    slide: false,
    slam: false,
    sliding: false,
    slamY: 0,
    slamT: 9,
    climbT: 0,
    climbing: false,
    runT: 0,
    wallRun: false,
    top: Infinity,
    wallT: 0,
    wallJumps: 0,
    coyote: 0,
    airT: 0,
    groundT: 0,
    hop: 0,
    charges: 2,
    flingCd: 0,
    grabT: 0,
    padT: 0,
    on: false,
    swim: false,
    out: 0,
  });
  c.wall.set(0, 0, 0);
  c.last.set(0, 0, 0);
}
const toward = (v, x, z, max) => {
  const dx = x - v.x,
    dz = z - v.z,
    l = Math.hypot(dx, dz),
    k = l > max ? max / l : 1;
  v.x += dx * k;
  v.z += dz * k;
};
function setSpeed(v, s) {
  const h = Math.hypot(v.x, v.z);
  if (h > 0.01) {
    v.x *= s / h;
    v.z *= s / h;
  }
}
function leave(p, c) {
  p.ground = false;
  c.coyote = 0;
  c.airT = 0;
  c.sliding = false;
}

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
  const ctl = stunned || bubble ? 0 : has(p, 'dance') ? 0.35 : 1;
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
  p.move = c.slamY
    ? 'slam'
    : c.climbing || c.wallRun
      ? 'climb'
      : c.swim
        ? 'swim'
        : p.jet
          ? 'jet'
          : c.sliding
            ? 'slide'
            : p.ground
              ? 'ground'
              : 'air';
}
function jump(p, c, h, push) {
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
function onGround(p, c, dt, x, z, push, ice, stunned) {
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
// at the surface. A jump kicks out of it, a wall in the way is climbed
function inWater(p, c, dt, x, z, push, s, limp) {
  const v = p.v,
    top = surface() - FLOAT * s - p.p.y < 0.5;
  c.sliding = p.jet = c.slam = false;
  if (c.slamY) {
    const y = c.slamY;
    land(p, c, 0, s);
    c.slamY = 0;
    c.slamT = y ? 9 : c.slamT;
  }
  c.climbT = c.wallJumps = c.turns = c.airT = 0;
  c.last.set(0, 0, 0);
  p.fuel = Math.min(1, p.fuel + T.jetRefill * dt);
  if (c.flingCd <= 0) {
    c.charges = 2;
  }
  if (!limp && top && c.jump) {
    v.y = LEAP * spring(p);
    c.jump = c.swim = false;
    c.out = 0.35;
    leave(p, c);
    return;
  }
  if (!limp && top && c.wallT > 0 && -(x * c.wall.x + z * c.wall.z) > 0.4) {
    c.climbing = true;
    c.swim = false;
    c.climbP = 0;
    c.airT = 1;
    c.out = 0.1;
    v.y = 3;
    return;
  }
  swim(p, c, dt, x, z, 0, boost(p) * (p.zoom ? 0.8 : 1));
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
function inAir(p, c, dt, x, z, push, grav, limp) {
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
// the walls, as js/player.js has them
const strength = () => (G.mode == 'horror' ? 1.2 : T.climb);
// the last bit to an edge always works, however tired the arms are
function edgeNear(p, c) {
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
function climb(p, c, dt, x, z) {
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
function leapUp(p, c) {
  const v = p.v;
  c.jump = c.climbing = false;
  c.climbT += T.leapCost;
  v.y = Math.max(v.y, G.mode == 'horror' ? T.jump : T.leap);
  v.x = v.x * 0.5 - c.wall.x;
  v.z = v.z * 0.5 - c.wall.z;
  snd('fling', p.p, 0.5, 1.3);
}
function wallRun(p, c, dt, x, z, push, grav) {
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
function wallJump(p, c, x, z) {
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
function inBubble(p, c, dt) {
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

// grab something close and throw yourself towards d
const SIDES = [
  [1, 0],
  [-1, 0],
  [0.7, 0.7],
  [-0.7, 0.7],
];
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
function land(p, c, fall, s) {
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
