// What moves on the clothes: ribbons, a parrot, chimney smoke, lights. Each piece has a bone of its own in the mesh of the
// outfit (bones in tools/wear.js), so none of it costs another draw call.
//   rig.live = liven(rig, fit)      gives null where nothing moves: plain clothes on a monke without a tongue
//   rig.live(dt, anim)              anim calls it every frame. rig.still = true stops it, for monkes far away
// Outfits 6 to 18 are here, 35 and up in wear_av.ts. The numbers are places in FITS (core.ts). Every screen, looks only.
import { clamp } from './core.ts';
import { AV, dressAv } from './wear_av.ts';
const { sin, cos, max, min, abs, PI } = Math,
  TAU = PI * 2,
  OFF = 0.001;
const cl = clamp;
// b = swing to the back and front, s = sideways. Both lag behind the body and swing on when it stops. w = how fast it goes, 0 to 1
const hang = (o, m, k = 1, more = 0) => o.rotation.set((m.b + more) * k, 0, m.s * k);
const ribbons = (B, m, t) => {
  for (const [n, q] of [
    ['a', 0],
    ['b', 1.3],
  ] as [string, number][]) {
    // it hangs down, and flies when he does
    const f = 0.1 + 0.16 * m.w,
      up = -1 + m.w * 1.15 + cl(-m.vy * 0.05, -0.5, 1);
    B[n + '1'].rotation.set(up + f * sin(t * 9 + q), m.s * -0.6 + f * 0.6 * sin(t * 6 + q), 0);
    B[n + '2'].rotation.set(-0.15 + f * 2 * sin(t * 9 + q - 1.2), f * sin(t * 6 + q - 1), 0);
  }
};
// n puffs, one after the other: small, rising, gone
const puffs = (L, R, t, speed, high, m, side = 0) =>
  L.forEach((o, i) => {
    const k = (t * speed + i / L.length) % 1;
    o.position.copy(R[i]);
    o.position.y += k * high;
    o.position.x += sin(t * 2 + i * 2) * 0.07 * k + side * k;
    o.position.z -= k * k * m.w * 0.9;
    o.scale.setScalar(max(OFF, min(1, k * 4) * (0.65 + 1.1 * k) * cl((1 - k) * 3, 0, 1)));
  });
const blink = (o, on, low = 0.6) => o.scale.setScalar(on ? 1.15 : low);

// [bones, what they do]. B bones by name, R where they rest, t seconds, m how the body moves, a the animator, dt
const MOVES = {
  6: (B, R, t, m, a) => {
    const k = sin(a.ph * TAU) * 0.4 * m.w;
    hang(B.ladle, m, 0.9, k);
    hang(B.pan, m, 0.7, -k);
  },
  7: (B, R, t, m) => {
    // it looks about, hops when it gets bored, and flaps whenever things get fast
    const q = t % 7,
      hop = q < 0.5 ? sin(q * TAU) ** 2 : 0,
      fly = max(hop, cl(abs(m.vy) / 9, 0, 1), m.w > 0.85 ? 0.6 : 0);
    B.parrot.position.copy(R.parrot).y += hop * 0.16 + fly * 0.04 * sin(t * 24);
    B.parrot.rotation.set(m.b * 0.35, sin(t * 0.9) * 0.5 + sin(t * 2.3) * 0.3, m.s * 0.4);
    const f = 0.06 + fly * (1.3 + 0.9 * sin(t * 27));
    B.wingL.rotation.z = f;
    B.wingR.rotation.z = -f;
  },
  9: (B, R, t, m) => {
    ribbons(B, m, t);
    B.sword.rotation.set(m.b * 0.25, 0, m.s * 0.2);
  },
  10: (B, R, t, m, a) => hang(B.chain, m, 1, sin(a.ph * TAU) * 0.5 * m.w),
  11: (B, R, t, m) => {
    B.orbit.rotation.y = t * 1.1;
    B.orbit.position.y = R.orbit.y + 0.12 * sin(t * 1.7);
    // never into the chest
    B.beard.rotation.set(min(0.04, -abs(m.b) * 0.5 - 0.05 + 0.05 * sin(t * 2)), 0, m.s * 0.5);
  },
  12: (B, R, t, m) => {
    B.plume.rotation.set(m.b * -0.35 + 0.05 * sin(t * 3), m.s * -0.3, m.s * 0.3);
    B.plume2.rotation.set(m.w * 0.35 - m.b * 0.3 + (0.08 + 0.16 * m.w) * sin(t * 8), m.s * -0.6, 0);
  },
  13: (B, R, t, m, a, dt) => {
    B.valve.rotation.y += dt * (0.4 + m.w * 9);
    B.needle.rotation.z = 2 - 4 * m.w + 0.12 * sin(t * 21) * (0.3 + m.w);
    puffs([B.bub1, B.bub2, B.bub3], [R.bub1, R.bub2, R.bub3], t, 0.45, 1.3, m, 0.12);
  },
  14: (B, R, t, m) => {
    B.cap1.rotation.set(m.b * -0.25, 0, m.s * 0.5 + 0.04 * sin(t * 2));
    B.cap2.rotation.set(m.b * -0.8, 0, m.s * 1.1 + cl(-m.vy * 0.05, -0.3, 1) + 0.1 * sin(t * 2 - 0.8));
  },
  15: (B, R, t, m) => {
    ribbons(B, m, t);
    puffs([B.s1, B.s2, B.s3], [R.s1, R.s2, R.s3], t, 0.5, 1, m);
  },
  16: (B, R, t, m) => {
    ribbons(B, m, t);
    blink(B.lamp, (t * 2.4) % 1 < 0.5);
  },
  17: (B, R, t, m, a, dt) => {
    hang(B.ant, { b: -m.b, s: -m.s }, 0.7);
    hang(B.ant2, { b: -m.b, s: -m.s }, 0.5);
    blink(B.ant2, (t * 1.3) % 1 < 0.5, 0.85);
    blink(B.blink, (t * 2.1) % 1 < 0.3, 0.55);
    B.dishL.rotation.x += dt * (1 + 7 * m.w);
    B.dishR.rotation.x = -B.dishL.rotation.x;
    for (let i = 1; i < 4; i++) {
      B['bar' + i].scale.y = 0.3 + 0.75 * abs(sin(t * (2.3 + i * 0.9) + i * 2)) * (0.6 + 0.4 * m.w);
    }
  },
  18: (B, R, t, m) => {
    B.core.rotation.z = t * 1.5;
    B.core.scale.setScalar(1 + 0.22 * sin(t * 5) ** 3);
    B.radar.rotation.y = sin(t * 0.8) * 1.3 + m.s;
    blink(B.eye, (t * 0.7) % 1 < 0.85, 0.15);
    puffs([B.pipe1], [R.pipe1], t, 0.9, 0.8, m);
    puffs([B.pipe2], [R.pipe2], t + 0.55, 0.9, 0.8, m);
  },
};
// Slobber's tongue, whatever he wears. It trails out to the side in a run, flies up in a fall and slaps down when he lands.
// x never goes far above 0, that way lies the chest
const lick = (B, R, t, m, a, dt) => {
  const e = min(dt, 0.033),
    step = sin(a.ph * TAU) * m.w,
    idle = sin(t * 2.1);
  m.jv += ((cl(m.vy * 0.09, -1.1, 0.25) - m.j) * 130 - m.jv * 5) * e;
  m.j += m.jv * e;
  B.tng1.rotation.set(cl(m.j * 0.5 - abs(m.b) * 0.3 + 0.05 * step, -0.8, 0.06), 0, m.s * 0.5 + 0.3 * m.w + 0.1 * idle);
  B.tng2.rotation.set(
    cl(m.j * 0.6 - 0.12 * abs(step), -0.8, 0.08),
    0,
    m.s * 0.6 + 0.35 * step + 0.13 * sin(t * 2.1 - 0.9),
  );
  B.tng3.rotation.set(
    cl(m.j * 0.8 + 0.2 * step, -0.9, 0.1),
    0,
    m.s * 0.7 + 0.5 * sin(a.ph * TAU - 1.2) * m.w + 0.18 * sin(t * 2.1 - 1.8),
  );
  // it stretches as it flops
  B.tng2.scale.y = 1 + cl(m.jv * 0.025, -0.15, 0.25);
  // drool: a drop swells, lets go and falls
  ['drip1', 'drip2'].forEach((n, i) => {
    const o = B[n],
      k = (t * 0.7 + i * 0.55) % 1,
      fall = max(0, k - 0.55) / 0.45;
    o.position.copy(R[n]).y -= fall * fall * 0.55;
    o.scale.setScalar(max(OFF, min(1, k * 2.2) * (1 - fall * fall)));
  });
};
// called by assets when a body is built
export function liven(rig, fit) {
  dressAv(rig, fit);
  const go = MOVES[fit] || AV[fit],
    tongue = rig.bones.tng1 && lick;
  if (!go && !tongue) {
    return null;
  }
  const B = rig.bones,
    R = {},
    m = { b: 0, bv: 0, s: 0, sv: 0, w: 0, vy: 0, j: 0, jv: 0 };
  for (const k in B) {
    R[k] = B[k].position.clone();
  }
  let yaw = null,
    t = Math.random() * 9;
  return (dt, a) => {
    if (rig.still) {
      return;
    }
    const e = min(dt, 0.033),
      turn = yaw === null || !dt ? 0 : cl(Math.atan2(sin(a.yaw - yaw), cos(a.yaw - yaw)) / dt, -9, 9);
    yaw = a.yaw;
    t += dt;
    m.w += (min(1, Math.hypot(a.spd, a.vy * 0.6) / 11) - m.w) * min(1, dt * 6);
    m.vy += (a.vy - m.vy) * min(1, dt * 9);
    m.bv += ((cl(a.lz * 0.06, -0.7, 0.7) - m.b) * 90 - m.bv * 7) * e;
    m.b += m.bv * e;
    m.sv += ((cl(-a.lx * 0.06 - turn * 0.07, -0.7, 0.7) - m.s) * 90 - m.sv * 7) * e;
    m.s += m.sv * e;
    go?.(B, R, t, m, a, dt);
    tongue?.(B, R, t, m, a, dt);
  };
}
