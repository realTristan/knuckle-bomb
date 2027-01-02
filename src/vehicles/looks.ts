// The springy body, turret, rotor, wheels, smoke and dust of every vehicle, on every screen.
import { rr, G, V, clamp, lerp } from '../core.ts';
import { TAU, PI } from './kinds.ts';
import { ahead, a1, fwd, side, S, ease, sound, turnTo, P } from './state.ts';
import { faced } from './build.ts';
import { stride } from './mechlook.ts';

// ---------- looks ----------
export function dust(v, n, wheels?) {
  for (let i = 0; i < n; i++) {
    const q = rr(0, TAU);
    ahead(v.yaw, a1);
    const back = wheels ? -1.7 : 0,
      out = wheels ? 0 : v.r * 0.8,
      wide = i % 2 ? 1.4 : -1.4,
      sx = wheels ? wide : 0;
    G.fx?.puff?.({
      p: V(
        v.p.x + a1.x * back - a1.z * sx + Math.cos(q) * out,
        v.p.y + 0.25,
        v.p.z + a1.z * back + a1.x * sx + Math.sin(q) * out,
      ),
      v: V(Math.cos(q) * 3, rr(0.6, 2), Math.sin(q) * 3),
      drag: 4,
      s: rr(0.35, 0.7),
      grow: 0.08,
      c: '#fff6e8',
      c2: '#c9b199',
      op: 0.75,
      life: rr(0.35, 0.6),
    });
  }
}

/** Put the model where the vehicle is, with lean, bounce, turret and smoke. */
export function pose(v, dt) {
  const m = v.m,
    K = v.K,
    sp = Math.hypot(v.v.x, v.v.z),
    chop = v.kind == 'chopper';
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  // springy body
  for (let left = dt; left > 0; left -= 1 / 90) {
    const t = Math.min(left, 1 / 90);
    v.bounceV += (-190 * v.bounce - 15 * v.bounceV) * t;
    v.bounce += v.bounceV * t;
    v.leanV += (-130 * v.lean - 10 * v.leanV) * t;
    v.lean += v.leanV * t;
  }
  v.bounce = clamp(v.bounce, -0.5, 0.6);
  v.lean = clamp(v.lean, -0.5, 0.5);
  const ax = dt ? (v.v.x - v.vx) / dt : 0,
    az = dt ? (v.v.z - v.vz) / dt : 0,
    run = v.v.x * fwd.x + v.v.z * fwd.z;
  const push = clamp((ax * fwd.x + az * fwd.z) * 0.0035, -0.12, 0.12);
  let pitch, rollA;
  if (chop) {
    pitch = clamp(-run * 0.018, -0.38, 0.38);
    rollA = clamp((v.v.x * side.x + v.v.z * side.z) * 0.02 - v.turnV * 0.1, -0.45, 0.45);
    if (v.ground && sp < 1) {
      pitch = rollA = 0;
    }
  } else if (v.kind == 'mech') {
    pitch = push * 0.5;
    rollA = 0;
  } else {
    pitch = v.pitch + push;
    rollA =
      v.kind == 'boat'
        ? clamp(-v.turnV * run * 0.007, -0.36, 0.36) + Math.sin(S.now * 1.1 + v.i) * 0.03
        : clamp(v.turnV * run * (v.kind == 'tank' ? 0.002 : 0.0045), -0.2, 0.2); // a boat leans into the bend
  }
  v.tilt = ease(v.tilt, pitch, chop ? 5 : 16, dt);
  v.roll = ease(v.roll, rollA, chop ? 5 : 9, dt);
  v.kick = ease(v.kick, 0, 7, dt);
  m.g.position.copy(v.p);
  m.g.rotation.y = v.yaw + PI + v.twirl;
  // the model looks along +z, so positive x rotation points the nose down
  m.body.rotation.set(-v.tilt - (v.kind == 'tank' ? v.kick * 0.09 : 0), 0, v.roll + v.lean * 0.25);
  m.body.position.y = v.bounce + (chop && !v.ground ? Math.sin(S.now * 2.3) * 0.08 : 0);
  m.body.scale.set(K.size * (1 - v.bounce * 0.25), K.size * (1 + v.bounce * 0.4), K.size * (1 - v.bounce * 0.25));
  if (v.driver) {
    v.seatYaw = faced(v) ? v.yaw : undefined;
  }

  v.flash = Math.max(0, v.flash - dt * 8);
  const low = v.hp < v.maxHp * 0.25 ? 0.18 + 0.18 * Math.sin(S.now * 14) : 0;
  const u = m.mat.userData.u;
  u.uF.value = Math.max(v.flash * 0.8, low);
  u.uC.value.set(v.flash > low ? '#ffffff' : '#ff3a20');
  if (m.wheels) {
    v.spin += (run * dt) / 0.85;
    for (const w of m.wheels) {
      w.w.rotation.x = v.spin % TAU;
      w.hub.rotation.y = w.front ? -v.steer * 0.45 : 0;
      w.hub.position.y = w.y - v.bounce * 0.7;
    }
  }
  if (m.legs) {
    stride(v, dt, sp);
  } else if (dt && !S.W.drive && v.boosting && !v.wasBoost && (v.kind == 'buggy' || v.kind == 'boat')) {
    sound('jet', v, v.driver, v.driver == G.me ? 0.8 : 1.1);
    if (v.driver == G.me) {
      G.fx?.punch?.(0.5);
      G.input?.rumble?.(0.5, 120);
    }
  }
  v.wasBoost = v.boosting;
  if (m.motor) {
    m.motor.rotation.y = v.steer * 0.5;
  }
  if (m.gun) {
    m.gun.rotation.set(-v.aimPitch - v.tilt, turnTo(v.yaw, v.aimYaw), 0);
    const firing = !!P(v.driver)?.firing;
    v.roll0 = ease(v.roll0, firing ? 30 : 0, 6, dt);
    if (m.gun.spin) {
      m.gun.spin.rotation.z += v.roll0 * dt;
    }
  }
  if (m.turret) {
    const back = v.kick * 0.35,
      y = turnTo(v.yaw, v.aimYaw);
    m.turret.rotation.set(-clamp(v.aimPitch, -0.14, 0.32), y, 0);
    m.turret.position.set(-Math.sin(y) * back, 1.7, -0.2 - Math.cos(y) * back);
  }
  if (m.rotor) {
    const idle = v.ground ? 0 : 15;
    v.spin = ease(v.spin, v.driver ? 26 : idle, v.driver ? 2 : 0.8, dt);
    m.rotor.rotation.y += v.spin * dt;
    m.tail.rotation.x += v.spin * 1.3 * dt;
  }
  // smoke when it is hurt, fire when it is nearly gone
  const bad = 1 - v.hp / v.maxHp;
  if (dt && bad > 0.5 && (v.sootT = (v.sootT || 0) - dt) < 0) {
    v.sootT = lerp(0.22, 0.06, (bad - 0.5) * 2);
    a1.set(rr(-0.4, 0.4), 2 * K.size, chop ? -0.6 : rr(-0.5, 0.8))
      .applyQuaternion(m.g.quaternion)
      .add(v.p);
    G.fx?.smoke?.({
      p: a1.clone(),
      v: V(rr(-0.5, 0.5), rr(2, 4), rr(-0.5, 0.5)),
      s: rr(0.35, 0.7),
      life: rr(0.7, 1.2),
      drag: 1,
      c: bad > 0.75 ? '#6d6478' : '#b9aebc',
      c2: '#3a2d44',
      op: 0.85,
    });
    if (bad > 0.75) {
      G.fx?.puff?.({ p: a1.clone(), v: V(0, 3, 0), s: rr(0.3, 0.55), heat: 1.5, life: 0.3 });
    }
  }
}
