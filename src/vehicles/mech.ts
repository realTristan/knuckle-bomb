// The mech: walking, jets, dash, stomp, punches and the missile swarm. Damage is done by whoever owns the pilot.
import { G, clamp, arr, V, rr } from '../core.ts';
import { turnTo, ahead, fwd, side, ease, a1, S, say, of, list, P, sound, a3 } from './state.ts';
import { edge } from './wheels.ts';
import { shove, stop } from './walls.ts';
import { TAU } from './kinds.ts';
import { friend, hurt } from './damage.ts';
import { shoot } from './guns.ts';

// ---------- legs ----------
// it turns with its pilot, steps sideways, jumps, walks up two blocks and through whatever is higher
export function march(v, p, o, dt) {
  const K = v.K;
  if (p) {
    v.yaw += turnTo(v.yaw, p.yaw) * (1 - Math.exp(-7 * dt));
  }
  ahead(v.yaw, fwd);
  side.set(-fwd.z, 0, fwd.x);
  const l = Math.max(1, Math.hypot(o.fwd, o.strafe)),
    f = (o.fwd / l) * K.top,
    s = (o.strafe / l) * K.top * 0.8,
    grip = v.ground ? K.acc : 1.2;
  v.v.x = ease(v.v.x, fwd.x * f + side.x * s, grip, dt);
  v.v.z = ease(v.v.z, fwd.z * f + side.z * s, grip, dt);
  const was = v.boosting;
  v.boosting = false;
  // jets: jump, and hold it to keep going up
  if (v.ground) {
    v.fuel = Math.min(1, v.fuel + dt / 1.6);
  }
  if (v.ground && o.up > 0) {
    v.v.y = 17;
    v.ground = false;
  } else if (!v.ground && o.up > 0 && v.fuel > 0) {
    v.v.y = Math.min(v.v.y + 52 * dt, 14);
    v.fuel -= dt / 1.3;
    v.boosting = true;
  }
  // the same key dashes on the ground, and dives from the air
  v.dashCd = (v.dashCd || 0) - dt;
  if (o.drift && !v.ground && v.v.y > -44) {
    v.v.y = -44;
  } else if (o.drift && v.ground && v.dashCd <= 0) {
    v.dashCd = 2.6;
    v.dashT = 0.75;
    v.ramT = 0;
  }
  if (v.dashT > 0) {
    v.dashT -= dt;
    v.boosting = true;
    v.v.x = fwd.x * 38;
    v.v.z = fwd.z * 38;
    if (p && (v.ramT -= dt) <= 0) {
      v.ramT = 0.2;
      strike(v, p, 5.5, 0.1, 34, 90, 40);
    }
    if (p && v.dashT <= 0) {
      blast(
        v,
        p,
        a1
          .copy(v.p)
          .addScaledVector(fwd, 3)
          .setY(v.p.y + 2),
        5,
        30,
      );
    }
  }
  if (v.boosting && !was && p?.id == G.me) {
    G.input?.rumble?.(0.6, 160);
  }
  edge(v, dt);
  v.p.x += v.v.x * dt;
  v.p.z += v.v.z * dt;
  const top = v.p.y + 2.2;
  let floor = S.W.ground(v.p.x, v.p.z, top);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      floor = Math.max(floor, S.W.ground(v.p.x + x, v.p.z + z, top));
    }
  }
  if (v.ground && floor > v.p.y - 0.6 && v.v.y <= 0) {
    v.p.y += clamp(floor - v.p.y, -14 * dt, 12 * dt);
    v.v.y = 0;
  } else {
    v.ground = false;
    v.v.y = Math.max(v.v.y - 30 * (G.grav ?? 1) * dt, -40);
    v.p.y += v.v.y * dt;
    if (v.p.y <= floor && v.v.y <= 0) {
      const hard = -v.v.y;
      v.p.y = Math.max(v.p.y, floor - 0.6);
      v.ground = true;
      v.v.y = 0;
      v.bounceV -= Math.min(hard * 0.25, 4);
      if (hard > 9) {
        stomp(v, p, hard);
      }
    }
  }
  shove(v, v.discs[0], v.p.x, v.p.y + 2.3, v.p.z, K.h - 2.4, v.nf, dt);
  if (!v.nf.lengthSq()) {
    return;
  }
  if ((o.fwd || o.strafe) && v.smashT < S.now) {
    const dash = v.dashT > 0;
    v.smashT = S.now + (dash ? 0.1 : 0.25);
    S.broke = 0;
    say('smash', v, {
      p: arr(
        a1
          .copy(v.p)
          .addScaledVector(v.nf, -K.rad - 1)
          .setY(v.p.y + 3.8),
      ),
      yaw: 3,
      hp: (Math.random() * 4999) | 0,
    });
    if (S.broke) {
      v.brokeT = S.now + 0.3;
    }
  }
  if (!(v.dashT > 0 || v.brokeT > S.now)) {
    stop(v, v.nf, 1);
  }
}

// coming down hard: the harder, the bigger the hole
function stomp(v, p, hard) {
  say('smash', v, { p: arr(a1.copy(v.p).setY(v.p.y + 0.6)), yaw: 3, hp: (Math.random() * 4999) | 0 });
  if (!p) {
    return;
  }
  v.dashCd = Math.max(v.dashCd, 0.6);
  const k = clamp((hard - 9) / 30, 0, 1);
  strike(v, p, 6 + k * 5, -1, 40 + k * 40, 80 + k * 120, 20 + k * 26);
  blast(v, p, a1.copy(v.p).setY(v.p.y + 0.8), 3.5 + k * 3.5, 30);
  if (k > 0.45) {
    for (let i = 0; i < 5; i++) {
      blast(
        v,
        p,
        a1.set(v.p.x + Math.cos((i * TAU) / 5) * 6.5, v.p.y + 0.8, v.p.z + Math.sin((i * TAU) / 5) * 6.5),
        3,
        20,
      );
    }
  }
}

// every blast of it, seen by everybody. It does not hurt itself
export function blast(v, p, at, r, dmg) {
  G.weapons?.explode?.(at, r, dmg, p.id, 'mech', { safe: true, spare: v, knock: 1.6 });
}

// the mech hits everything around it (front -1) or only what is before it
function strike(v, p, reach, front, dmg, iron, knock) {
  ahead(v.yaw, fwd);
  let landed = 0;
  const inFront = (x, z, far) => front < 0 || x * fwd.x + z * fwd.z > far * front;
  for (const t of G.targets()) {
    if (!t.alive || t === p || friend(t, p) || of(t.id) || t.safe > G.time) {
      continue;
    }
    const x = t.p.x - v.p.x,
      y = t.p.y - v.p.y,
      z = t.p.z - v.p.z,
      far = Math.hypot(x, z);
    if (far > reach || y < -3 || y > 6 || !inFront(x, z, far)) {
      continue;
    }
    G.rules?.hit?.(t, dmg, {
      by: p.id,
      w: 'mech',
      dir: V(x / (far || 1), knock > 40 ? 1.2 : 0.8, z / (far || 1)).normalize(),
      knock,
    });
    landed++;
    for (let i = 0; i < 6; i++) {
      G.fx?.cube?.({
        p: V(t.p.x, t.p.y + 1.6, t.p.z),
        v: V((x / (far || 1)) * rr(6, 16) + rr(-4, 4), rr(3, 12), (z / (far || 1)) * rr(6, 16) + rr(-4, 4)),
        s: rr(0.15, 0.4),
        c: i % 2 ? '#ffcb1f' : '#fff6e6',
        life: rr(0.5, 1),
        g: 22,
        b: 0.4,
        fl: v.p.y,
      });
    }
  }
  for (const u of list) {
    const x = u.p.x - v.p.x,
      z = u.p.z - v.p.z,
      far = Math.hypot(x, z);
    if (
      u !== v &&
      !u.dead &&
      !friend(P(u.driver), p) &&
      far < reach + u.r &&
      Math.abs(u.p.y - v.p.y) < 5 &&
      inFront(x, z, far)
    ) {
      hurt(u, iron, { by: p.id, w: 'mech' });
      landed++;
    }
  }
  return landed;
}

// left, right, left, and the fourth with both: that one sends everything flying
export function punch(v, p) {
  const both = (v.combo = ((v.combo || 0) + 1) % 4) == 0;
  const landed = strike(v, p, both ? 9.5 : 8, 0.3, both ? 70 : 40, both ? 220 : 120, both ? 52 : 28);
  ahead(v.yaw, fwd);
  blast(
    v,
    p,
    a1
      .copy(v.p)
      .addScaledVector(fwd, both ? 5.5 : 4.8)
      .setY(v.p.y + 3.2 + clamp(p.pitch, -0.6, 0.8) * 4),
    both ? 6 : 3.4,
    both ? 30 : 16,
  );
  if (p.id != G.me) {
    return;
  }
  G.fx?.shake?.(both ? 0.6 : 0.25);
  G.fx?.punch?.(both ? 1 : 0.45);
  G.input?.rumble?.(both ? 1 : 0.6, both ? 200 : 90);
  if (landed) {
    G.hitstop?.(both ? 0.07 : 0.035);
    G.fx?.pop?.(
      both ? 'KABOOM' : ['Wham', 'Crunch', 'Bonk'][v.combo % 3],
      a1
        .copy(v.p)
        .addScaledVector(fwd, 5)
        .setY(v.p.y + 5),
      both ? 40 : 28,
      '#ffcb1f',
      true,
    );
  }
}

// a swarm: ten missiles up from the shoulders, then down on whoever is in front
export function salvo(v, p, d, to) {
  v.salvo = { n: 10, t: 0, by: p.id, d: d.clone().normalize(), to };
  sound('mechdrop_swarm', v, p.id, p.id == G.me ? 0.9 : 1.3);
  if (p.id == G.me) {
    G.fx?.shake?.(0.3);
  }
}

/** Send the next missile of a salvo. */
export function swarm(v, dt) {
  const s = v.salvo;
  if (!s || (s.t -= dt) > 0) {
    return;
  }
  const p = P(s.by);
  if (!p || v.dead || v.driver != s.by) {
    v.salvo = null;
    return;
  }
  s.t = 0.065;
  const i = --s.n,
    side2 = i % 2 ? 1 : -1;
  if (!i) {
    v.salvo = null;
  }
  const near = [];
  for (const t of G.targets()) {
    if (!t.alive || t === p || friend(t, p)) {
      continue;
    }
    a3.copy(t.p).sub(v.p);
    const far = a3.length();
    if (far < 70 && a3.dot(s.d) > far * 0.45) {
      near.push([far * (1.6 - a3.dot(s.d) / (far || 1)), t]);
    }
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const u of list) {
    if (u !== v && !u.dead && u.driver && !friend(P(u.driver), p) && near.length < 5) {
      a3.copy(u.p).sub(v.p);
      if (a3.length() < 70 && a3.dot(s.d) > a3.length() * 0.6) {
        near.push([0, u]);
      }
    }
  }
  ahead(v.yaw, a3);
  const from = V(v.p.x - a3.z * 1.6 * side2, v.p.y + 6.2, v.p.z + a3.x * 1.6 * side2);
  const go = V(-a3.z * side2 * rr(3, 9) + a3.x * rr(2, 9), rr(17, 25), a3.x * side2 * rr(3, 9) + a3.z * rr(2, 9));
  // with nobody in front: around what is under the crosshair, and not further than they fly
  const x = s.to.x - v.p.x,
    z = s.to.z - v.p.z,
    k = Math.min(1, 45 / (Math.hypot(x, z) || 1)),
    at = V(v.p.x + x * k + rr(-3, 3), s.to.y, v.p.z + z * k + rr(-3, 3));
  // always on the floor or a roof, never a point in the air to circle round
  at.y = S.W.ground(at.x, at.z, k < 1 ? v.p.y + 12 : s.to.y + 1);
  shoot(v, from, go, s.by, near.length ? near[i % Math.min(near.length, 5)][1] : null, at);
  v.leanV += side2 * 0.8;
}
