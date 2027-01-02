// What everybody sees of the mech: its legs, fists, fire and sounds, worked out on every screen from its movement.
import { G, V, rr } from '../core.ts';
import { ahead, fwd, side, sound, S, play, P, a1, a2 } from './state.ts';
import { PI } from './kinds.ts';
import { dust } from './looks.ts';

// what everybody sees when a fist arrives: a jet behind it, a shock in the air, the street flying up
function smack(v, i, big) {
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const s = i ? 1 : -1,
    x = v.p.x + fwd.x * 4.4 - side.x * s * 2,
    z = v.p.z + fwd.z * 4.4 - side.z * s * 2,
    y = v.p.y + 4.4;
  for (let k = 0; k < 5; k++) {
    G.fx?.puff?.({
      p: V(x - fwd.x * (1 + k * 0.45), y, z - fwd.z * (1 + k * 0.45)),
      v: V(-fwd.x * rr(6, 14), rr(-1, 1), -fwd.z * rr(6, 14)),
      s: rr(0.3, 0.7),
      heat: 1.9,
      c: '#ffb01f',
      c2: '#ff5a1f',
      life: rr(0.12, 0.24),
      drag: 2,
    });
  }
  for (let k = 0; k < 6; k++) {
    G.fx?.spark?.({
      p: V(x, y, z),
      v: V(fwd.x * rr(10, 24) + rr(-9, 9), rr(-9, 9), fwd.z * rr(10, 24) + rr(-9, 9)),
      c: '#fff6e6',
      s: rr(0.7, 1.4),
      line: 1.6,
      life: rr(0.1, 0.22),
    });
  }
  G.fx?.ring?.(V(x, y, z), big ? 4.5 : 2.2, 0.22, '#fff6e6', 0);
  for (let k = big ? 9 : 4; k--;) {
    G.fx?.cube?.({
      p: V(x + rr(-1, 1), v.p.y + 0.4, z + rr(-1, 1)),
      v: V(fwd.x * rr(4, 12) + rr(-4, 4), rr(7, 15), fwd.z * rr(4, 12) + rr(-4, 4)),
      s: rr(0.2, 0.45),
      c: k % 2 ? '#8a6a44' : '#9aa2b8',
      life: rr(0.7, 1.3),
      g: 24,
      b: 0.45,
      fl: v.p.y + 0.1,
    });
  }
  if (big) {
    G.fx?.ring?.(V(x, v.p.y + 0.2, z), 7, 0.35, '#ffb01f', 1);
    if (G.cam.position.distanceTo(v.p) < 25) {
      G.fx?.shake?.(0.2);
    }
  }
}

// legs and fists of the mech, the same for everybody
export function stride(v, dt, sp) {
  const m = v.m,
    amp = v.ground ? Math.min(1, sp / 6) : 0,
    was = v.walk || 0,
    walk = (v.walk = was + Math.min(sp, 14) * dt * 0.85);
  m.legs.forEach((o, i) => {
    const a = walk + i * PI;
    o.rotation.x = v.ground ? -Math.sin(a) * 0.55 * amp : -0.45;
    o.position.y = 2.7 + Math.max(0, Math.cos(a)) * 0.45 * amp;
  });
  m.body.position.y += Math.abs(Math.sin(walk)) * 0.25 * amp;
  // what is heard of a jump, a dash and a landing, worked out on every page
  if (dt) {
    const air = !v.ground,
      dash = v.boosting && v.ground && sp > 28;
    if (air) {
      v.fallV = Math.min(v.fallV || 0, v.v.y);
    } else {
      if (v.wasAir && v.fallV < -9) {
        sound('mechdrop_step', v, v.driver, v.driver == G.me ? 0.9 : 1.4, 0.7);
        dust(v, 14);
      }
      v.fallV = 0;
    }
    if (air && !v.wasAir && v.v.y > 8 && !(v.padT > S.now)) {
      play('jump', v.p, 1, 0.5);
    }
    if (dash && !v.wasDash) {
      sound('mechdrop_dash', v, v.driver, v.driver == G.me ? 0.8 : 1.2);
    }
    v.wasAir = air;
    v.wasDash = dash;
  }
  const roar = (v.roarT || 0) - S.now;
  if (amp > 0.4 && Math.floor(walk / PI) != Math.floor(was / PI)) {
    sound('mechdrop_step', v, v.driver, v.driver == G.me ? 0.5 : 0.8);
    dust(v, 3);
    const far = G.cam.position.distanceTo(v.p);
    if (far < 20) {
      G.fx?.shake?.(0.12 * (1 - far / 20));
    }
  }
  // one fist after the other, as long as the pilot holds the trigger
  const before = v.swing || 0;
  v.swing = P(v.driver)?.firing ? before + dt / 0.42 : 0;
  if (v.swing && (!before || Math.floor(before) != Math.floor(v.swing))) {
    sound('mechdrop_punch', v, v.driver, v.driver == G.me ? 0.8 : 1);
  }
  m.arms.forEach((o, i) => {
    const n = Math.floor(v.swing) % 4,
      t = v.swing % 1,
      mineNow = v.swing && (n == 3 || n % 2 == i);
    // straight out and longer than it should be, then back with a wobble
    const reach = t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 0.3) / 0.6),
      out = mineNow ? reach : 0;
    // it has just got all the way out
    if (dt && mineNow && t >= 0.3 && (before % 1 < 0.3 || Math.floor(before) != Math.floor(v.swing))) {
      smack(v, i, n == 3);
    }
    o.rotation.x = mineNow ? -1.65 * Math.min(1, out * 1.6) : Math.sin(walk + i * PI) * 0.35 * amp;
    o.rotation.z = 0;
    o.scale.y = 1 + out * (n == 3 ? 1.1 : 0.85);
    if (mineNow && n != 3) {
      m.body.rotation.y += (i ? -1 : 1) * out * 0.45;
    }
    if (roar > 0) {
      o.rotation.x = -1.25 + Math.sin(S.now * 26 + i * PI) * 0.45;
      o.rotation.z = (i ? 1 : -1) * -0.75;
    } else if (!v.ground || v.dashT > 0) {
      o.rotation.x = mineNow ? o.rotation.x : 0.9;
      o.rotation.z = (i ? 1 : -1) * 0.5;
    }
  });
  if (v.dashT > 0 || (v.boosting && v.ground)) {
    m.body.rotation.x += 0.42;
  }
  // fire out of the back and the feet
  if (v.boosting && dt) {
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1,
        back = i < 2;
      a1.set(s * (back ? 0.9 : 0.95), back ? 4.4 : 0.5, back ? -1.7 : 0)
        .applyQuaternion(m.g.quaternion)
        .add(v.p);
      ahead(v.yaw, a2);
      G.fx?.puff?.({
        p: a1.clone(),
        v: V(-a2.x * (back ? 12 : 2) + rr(-2, 2), back ? rr(-5, -1) : rr(-16, -9), -a2.z * (back ? 12 : 2) + rr(-2, 2)),
        s: rr(0.5, 0.95),
        heat: 1.9,
        c: '#ffb01f',
        c2: '#ff5a1f',
        life: rr(0.18, 0.34),
        drag: 2,
      });
    }
  }
}
