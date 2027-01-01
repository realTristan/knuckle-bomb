// The same body the player has (js/player.js), driven by a few wishes instead of keys.
import { G, V, arr, clamp, rr } from '../core.js';
import { apart, jetTime } from '../player.js';
import { run as boost, spring } from '../powerups.js';
import { FLOAT, LEAP, surface, swim, wet } from '../world/water.js';

const T = {
  run: 11, accel: 95, stop: 62, airAccel: 32, hopMax: 20, cap: 32, gravity: 25, jump: 11.6, coyote: .11,
  slideBoost: 4.5, slideMin: 15, slideMax: 24, slideDrag: 3.5, slideEvery: .8, slideJump: 2.5,
  slam: 42, slamR: 5, slamJump: 16.5, jetTime: 1.4, jetUp: 9.5, jetRefill: 2.5,
  climb: 1.2, flingReach: 6, flingMin: 19, flingMax: 30, flingAdd: 9, flingEvery: .26,
};
const STEP = 1 / 60, dir = V(), eye = V(), grab = V();
const snd = (n, p, vol = 1, pitch = 1) => G.audio?.play?.(n, { p, vol, pitch });
const has = (p, k) => p.st[k] > G.time;

// wishes: x z (a direction up to 1 long), jump (once), jet (hold), slide (hold), slam (once)
export const makeBody = () => ({
  x: 0, z: 0, jump: false, jet: false, slide: false, slam: false,
  sliding: false, slideCd: 0, slamY: 0, slamT: 9, climbT: 0, climbP: 0, climbing: false, turns: 0, wallT: 0, wallJumps: 0, wall: V(), last: V(),
  coyote: 0, airT: 0, groundT: 0, hop: 0, charges: 2, flingCd: 0, grabT: 0, grabV: V(), padT: 0, safe: V(), on: false, swim: false, out: 0,
});
export function clean(c) {
  Object.assign(c, {
    jump: false, jet: false, slide: false, slam: false, sliding: false, slamY: 0, slamT: 9, climbT: 0, climbing: false,
    wallT: 0, wallJumps: 0, coyote: 0, airT: 0, groundT: 0, hop: 0, charges: 2, flingCd: 0, grabT: 0, padT: 0, on: false, swim: false, out: 0,
  });
  c.wall.set(0, 0, 0);
  c.last.set(0, 0, 0);
}
const toward = (v, x, z, max) => {
  const dx = x - v.x, dz = z - v.z, l = Math.hypot(dx, dz), k = l > max ? max / l : 1;
  v.x += dx * k;
  v.z += dz * k;
};
function setSpeed(v, s) {
  const h = Math.hypot(v.x, v.z);
  if (h > .01) { v.x *= s / h; v.z *= s / h; }
}
function leave(p, c) { p.ground = false; c.coyote = 0; c.airT = 0; c.sliding = false; }

export function move(p, c, dt) {
  if (!(dt > 0)) return;
  if (!c.on) { c.on = true; c.safe.copy(p.p); }
  if (G.world.map?.carry?.(p, dt, c.jump)) { c.jump = c.slam = false; return; }
  const all = Math.min(dt, .1), n = Math.ceil(all / (STEP * 1.2));
  for (let i = 0; i < n; i++) step(p, c, all / n);
  c.jump = c.slam = false;
}
function step(p, c, dt) {
  const W = G.world, v = p.v, s = p.scale || 1, grav = T.gravity * (G.grav ?? 1);
  const stunned = p.stun > 0, bubble = has(p, 'bubble'), ice = has(p, 'ice') || !!W.slick?.(p.p);
  const ctl = stunned || bubble ? 0 : has(p, 'dance') ? .35 : 1;
  if (stunned) p.stun -= dt;
  c.slideCd -= dt;
  c.flingCd -= dt;
  c.slamT += dt;
  c.wallT -= dt;
  c.padT -= dt;
  c.out -= dt;
  if ((c.grabT -= dt) <= 0) p.grab = null;
  const l = Math.max(1, Math.hypot(c.x, c.z)), x = c.x / l * ctl, z = c.z / l * ctl, push = Math.min(1, Math.hypot(x, z));
  if (p.ground && v.y > 2) { leave(p, c); c.slamY = 0; } // something threw us up
  if (v.y > 14 && c.swim) c.out = .3;
  c.swim = !bubble && !c.climbing && wet(p, c);
  if (bubble) inBubble(p, c, dt);
  else if (c.swim) inWater(p, c, dt, x, z, push, s, stunned);
  else if (p.ground) onGround(p, c, dt, x, z, push, ice, stunned);
  else inAir(p, c, dt, x, z, push, grav, stunned);

  const h = Math.hypot(v.x, v.z);
  if (h > T.cap) setSpeed(v, T.cap + (h - T.cap) * Math.exp(-7 * dt));
  v.y = clamp(v.y, -46, 36);
  const on = apart(p, dt, c.slamY > 0);
  if (on) {
    leave(p, c);
    snd('jump', p.p, .6, 1.3);
    G.monkes?.get?.(on.id)?.anim.pop(-7);
  }
  const was = p.ground, fall = v.y;
  p.p.addScaledVector(v, dt);
  const hit = W.collide(p.p, p.r * s, p.h * s, v);
  if (!isFinite(p.p.x + p.p.y + p.p.z + v.x + v.y + v.z)) { p.p.copy(c.safe); v.set(0, 0, 0); }
  if (p.p.y < -.5) { p.p.y = Math.max(0, W.ground(p.p.x, p.p.z, 1)); v.y = 0; }

  if (hit.ceil && c.climbing) c.climbT = T.climb;
  p.ground = !!hit.ground && v.y <= .5 && !c.swim;
  if (hit.wallN && Math.abs(hit.wallN.y) < .5) {
    c.wall.copy(hit.wallN);
    c.wallT = .14;
    if (p.ground) stepUp(p, c, x, z, s);
  } else if (c.climbing && !p.ground && c.wallT < .1) {
    c.climbing = false;
    v.y = Math.max(v.y, 7.5);
    v.x -= c.wall.x * 5;
    v.z -= c.wall.z * 5;
  }
  if (p.ground) {
    c.safe.copy(p.p);
    if (!was) { land(p, c, -fall, s); if (boing(p, c, -fall)) { pads(p, c); return; } }
    c.groundT += dt;
    c.airT = 0;
    c.coyote = T.coyote;
    if (c.groundT > .05) {
      p.fuel = Math.min(1, p.fuel + T.jetRefill * dt);
      if (c.flingCd <= 0) c.charges = 2;
    }
  } else {
    c.groundT = 0;
    c.airT += dt;
    c.coyote -= dt;
  }
  pads(p, c);
  p.move = c.slamY ? 'slam' : c.climbing ? 'climb' : c.swim ? 'swim' : p.jet ? 'jet' : c.sliding ? 'slide' : p.ground ? 'ground' : 'air';
}
function jump(p, c, h, push) {
  const v = p.v, big = c.slamT < .3;
  v.y = (big ? T.slamJump : T.jump) * spring(p);
  if (c.sliding) {
    if (h < 26) setSpeed(v, h + T.slideJump);
    v.y += .8;
  } else if (push > .5 && h > T.run * .85 && c.groundT < .1 && c.hop && h < T.hopMax) setSpeed(v, Math.min(T.hopMax, h * 1.05 + .3));
  c.hop = 1;
  c.jump = false;
  leave(p, c);
  snd('jump', p.p, .4, rr(.95, 1.1));
}
function onGround(p, c, dt, x, z, push, ice, stunned) {
  const v = p.v;
  let h = Math.hypot(v.x, v.z);
  p.jet = c.climbing = false;
  c.climbT = c.wallJumps = c.turns = 0;
  c.last.set(0, 0, 0);
  v.y = -1;
  const flow = G.world.soft?.(p.p)?.flow;
  if (flow) { v.x += flow[0] * dt; v.z += flow[1] * dt; h = Math.hypot(v.x, v.z); v.y = -1 - h; }
  if (has(p, 'dance')) {
    if (c.groundT > .22) { v.y = 7.5; leave(p, c); return; }
  }
  if (c.jump && !stunned) { jump(p, c, h, push); return; }
  const hold = c.slide && !stunned;
  if (!c.sliding && hold && (push > .2 || h > 3)) {
    c.sliding = true;
    if (c.slideCd <= 0 && h < T.slideMax) {
      c.slideCd = T.slideEvery;
      const to = Math.min(T.slideMax, Math.max(T.slideMin, h + T.slideBoost));
      if (push > .2 && h < T.run + 1) { v.x = x / push * to; v.z = z / push * to; } else setSpeed(v, to);
      snd('slide', p.p, .6);
      h = Math.hypot(v.x, v.z);
    }
  }
  if (c.sliding && (!hold || h < 5)) c.sliding = false;
  if (c.sliding) {
    if (push) { toward(v, x / push * h, z / push * h, h * 1.7 * dt); setSpeed(v, h); }
    setSpeed(v, Math.max(0, h - (ice ? 1 : T.slideDrag) * dt));
    return;
  }
  if (stunned) { toward(v, 0, 0, 14 * dt); return; }
  if (push) {
    const top = T.run * push * boost(p) * (p.st.shrink > G.time ? 1.35 : 1) * (ice ? 1.25 : 1) *(p.zoom ? .8 : 1), to = Math.max(top, c.groundT < .1 ? h : h - 15 * dt) / push;
    toward(v, x * to, z * to, (ice ? 13 : T.accel * (G.weather?.grip(p.p) ?? 1)) * dt);
  } else toward(v, 0, 0, (ice ? 2 : (h > T.run + 2 ? 34 : T.stop) * (G.weather?.grip(p.p) ?? 1)) * dt);
}
// at the surface. A jump kicks out of it, a wall in the way is climbed
function inWater(p, c, dt, x, z, push, s, limp) {
  const v = p.v, top = surface() - FLOAT * s - p.p.y < .5;
  c.sliding = p.jet = c.slam = false;
  if (c.slamY) { const y = c.slamY; land(p, c, 0, s); c.slamY = 0; c.slamT = y ? 9 : c.slamT; }
  c.climbT = c.wallJumps = c.turns = c.airT = 0;
  c.last.set(0, 0, 0);
  p.fuel = Math.min(1, p.fuel + T.jetRefill * dt);
  if (c.flingCd <= 0) c.charges = 2;
  if (!limp && top && c.jump) {
    v.y = LEAP * spring(p);
    c.jump = c.swim = false;
    c.out = .35;
    leave(p, c);
    return;
  }
  if (!limp && top && c.wallT > 0 && -(x * c.wall.x + z * c.wall.z) > .4) {
    c.climbing = true;
    c.swim = false;
    c.climbP = 0;
    c.airT = 1;
    c.out = .1;
    v.y = 3;
    return;
  }
  swim(p, c, dt, x, z, 0, boost(p) * (p.zoom ? .8 : 1));
}
function boing(p, c, fall) {
  const q = G.world.soft?.(p.p);
  if (!q?.k || fall < 3.5) return false;
  const up = Math.min(q.most || 15, fall * q.k);
  if (up < 4) return false;
  p.v.y = up;
  leave(p, c);
  c.charges = 2;
  return true;
}
function inAir(p, c, dt, x, z, push, grav, limp) {
  const W = G.world, v = p.v, h = Math.hypot(v.x, v.z), touching = c.wallT > 0;
  c.sliding = false;
  if (c.jump && !limp && !c.slamY) {
    if (c.coyote > 0) { jump(p, c, h, push); return; }
    if (touching) { wallJump(p, c, x, z); return; }
  }
  if (c.slamY) { v.y = -T.slam; toward(v, 0, 0, 20 * dt); return; }
  if (c.slam && !limp && p.p.y - W.ground(p.p.x, p.p.z, p.p.y + .3) > 1.7) {
    c.slam = c.climbing = p.jet = false;
    c.slamY = p.p.y;
    v.y = -T.slam;
    v.x *= .4;
    v.z *= .4;
    snd('fling', p.p, .5, .6);
    return;
  }
  if (push) {
    const most = Math.max(h, T.run * push * boost(p)), acc = (p.jet ? 40 : T.airAccel) * dt;
    v.x += x * acc;
    v.z += z * acc;
    const n = Math.hypot(v.x, v.z);
    if (n > most) { v.x *= most / n; v.z *= most / n; }
  }
  const into = -(x * c.wall.x + z * c.wall.z);
  if (touching && c.last.dot(c.wall) < .5) { c.last.copy(c.wall); if (++c.turns < 4) c.climbT = Math.max(0, c.climbT - T.climb * .6); }
  const can = touching && into > .4 && c.airT > .08;
  if (can && c.climbT < T.climb && (c.climbing || v.y < 6.5)) {
    if (!c.climbing) { c.climbing = true; c.climbP = 0; }
    c.climbT += dt;
    c.climbP += dt * Math.PI / .24;
    const k = Math.sin(c.climbP);
    v.y = 2.6 + 5.6 * k * k;
    const keep = Math.pow(.9, dt * 120);
    v.x = v.x * keep - c.wall.x * 3 * (1 - keep);
    v.z = v.z * keep - c.wall.z * 3 * (1 - keep);
    p.jet = false;
    return;
  }
  c.climbing = false;
  p.jet = c.jet && !limp && p.fuel > 0 && c.airT > .1;
  if (p.jet) {
    p.fuel = Math.max(0, p.fuel - dt / jetTime(p));
    if (v.y < T.jetUp) v.y = Math.min(T.jetUp, v.y + (v.y < 0 ? 85 : 44) * dt);
    else v.y -= grav * dt;
    return;
  }
  v.y -= grav * (v.y < 0 ? 1.12 : 1) * dt;
  if (can && v.y < -5) v.y = -5;
}
function wallJump(p, c, x, z) {
  const v = p.v, w = c.wall, k = Math.max(.45, 1 - c.wallJumps * .14), into = Math.min(0, x * w.x + z * w.z);
  const dx = x - w.x * into * 1.6, dz = z - w.z * into * 1.6, go = clamp(Math.max(0, v.x * dx + v.z * dz) * .6 + 6, 8, 20);
  v.x = w.x * 7 + dx * go;
  v.z = w.z * 7 + dz * go;
  v.y = 12 * k;
  c.wallJumps++;
  c.jump = c.climbing = false;
  c.wallT = 0;
  c.climbT = Math.max(0, c.climbT - .5);
  snd('tap', p.p, .7, .8);
}
function inBubble(p, c, dt) {
  const v = p.v;
  c.climbing = p.jet = c.sliding = false;
  c.slamY = 0;
  if (p.ground) leave(p, c);
  v.y += (2.4 - v.y) * 3 * dt;
  toward(v, 0, 0, 4 * dt);
  if (p.p.y > 24) v.y = Math.min(v.y, 0);
}

// grab something close and throw yourself towards d
const SIDES = [[1, 0], [-1, 0], [.7, .7], [-.7, .7]];
export function fling(p, c, d) {
  if (c.charges < 1 || c.flingCd > 0 || p.stun > 0 || has(p, 'bubble') || has(p, 'ice')) return false;
  eye.copy(p.p).y += p.eye * p.scale;
  let hit = null;
  for (const [r, f] of SIDES) {
    hit = G.world.ray(eye, grab.set(-d.z * r + d.x * f, 0, d.x * r + d.z * f).normalize(), T.flingReach);
    if (hit && hit.kind == 'block' && hit.n.x * d.x + hit.n.z * d.z > -.5) break;
    hit = null;
  }
  if (!hit) return false;
  const v = p.v, n = hit.n;
  dir.copy(d).normalize();
  const into = dir.dot(n);
  if (into < 0) dir.addScaledVector(n, -into);
  dir.y = Math.max(dir.y, .3);
  dir.normalize();
  const speed = clamp(Math.max(0, v.dot(dir)) + T.flingAdd, T.flingMin, T.flingMax);
  v.copy(dir).multiplyScalar(speed).addScaledVector(n, 1.5);
  c.charges--;
  c.flingCd = T.flingEvery;
  c.out = .3;
  c.slamY = c.climbT = 0;
  c.climbing = false;
  c.grabT = .24;
  p.grab = c.grabV.copy(hit.p);
  p.grabHand = (hit.p.x - p.p.x) * Math.cos(p.yaw) - (hit.p.z - p.p.z) * Math.sin(p.yaw) > 0 ? 'R' : 'L';
  leave(p, c);
  snd('fling', p.p, .8);
  G.send('slap', { p: arr(hit.p) });
  return true;
}
function land(p, c, fall, s) {
  c.groundT = 0;
  p.fuel = Math.min(1, p.fuel + .15);
  p.landT = G.time;
  p.landV = Math.max(0, fall);
  if (fall > 9) snd('land', p.p, clamp(fall / 30, .2, .8));
  if (!c.slamY) return;
  const k = clamp((c.slamY - p.p.y) / 14, .25, 1), R = T.slamR * (.8 + k * .5) * s;
  c.slamY = c.slamT = 0;
  snd('land', p.p, 1, .6);
  G.send('slam', { p: arr(p.p), k: +k.toFixed(2) });
  for (const t of G.players.values()) {
    if (t === p || !t.alive) continue;
    const dx = t.p.x - p.p.x, dz = t.p.z - p.p.z, d = Math.hypot(dx, dz);
    if (d > R || Math.abs(t.p.y - p.p.y) > 2.6) continue;
    const near = 1 - d / R * .6, l = d || 1;
    G.rules?.hit?.(t, Math.round((12 + 20 * k) * near), {
      by: p.id, w: 'slam', head: false, dir: [dx / l, .6, dz / l], knock: (8 + 8 * k) * near,
    });
  }
}
function stepUp(p, c, x, z, s) {
  const W = G.world, w = c.wall;
  if (x * w.x + z * w.z > -.2) return;
  const d = p.r * s + .2, X = p.p.x - w.x * d, Z = p.p.z - w.z * d, y = p.p.y, up = W.ground(X, Z, y + 1.15) - y;
  if (up < .03 || up > 1.12) return;
  for (let q = .15; q < p.h * s; q += .5) if (W.solid(X, y + up + q, Z) || W.solid(p.p.x, y + up + q, p.p.z)) return;
  p.p.y += up + .01;
  p.p.x -= w.x * .06;
  p.p.z -= w.z * .06;
}
function pads(p, c) {
  const list = G.world.pads;
  if (!list || c.padT > 0) return;
  for (const q of list) {
    const dx = p.p.x - q.p.x, dz = p.p.z - q.p.z, y = p.p.y - q.p.y;
    if (dx * dx + dz * dz > q.r * q.r || y < -.6 || y > .8) continue;
    c.padT = .3;
    c.slamY = c.climbT = 0;
    c.charges = 2;
    p.v.y = q.up || 20;
    p.fuel = 1;
    leave(p, c);
    p.p.y += .02;
    snd('jump', p.p, .8, .7);
    return;
  }
}
