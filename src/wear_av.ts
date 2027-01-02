// What moves on the outfits of tools/wear_av.js (places 35 to 46 in FITS), and what cannot be baked: the glass of the
// snow globe. Bones and their rest places come from the mesh. Same arguments as the moves in wear.js
import { clamp } from './core.ts';
import * as THREE from 'three';
const { sin, cos, max, min, PI } = Math;
const cl = clamp;
const SHUT = 0.001;
// blood shows only with the blood switch on
const gore = (B) => {
  const on = globalThis.G?.save?.data.set.blood ? 1 : SHUT;
  B.gore.scale.setScalar(on);
  B.gorh.scale.setScalar(on);
  B.gorc.scale.setScalar(on);
};
const wink = (B, t) => B.lid.scale.setScalar(t % 3.7 < 0.12 ? 1 : SHUT);
// hangs down, and trails out behind when he moves
const trail = (a, b, m, t, q = 0) => {
  const fly = 0.06 + m.w * 0.8 + cl(-m.vy * 0.05, -0.1, 0.9);
  a.rotation.set(
    max(-0.05, fly + 0.05 * sin(t * 2 + q) + 0.14 * m.w * sin(t * 9 + q)),
    0,
    m.s * 0.6 + 0.06 * sin(t * 1.7 + q),
  );
  if (b) {
    b.rotation.set(fly * 0.4 + (0.08 + 0.16 * m.w) * sin(t * 9 + q - 1.3), 0, m.s * 0.4);
  }
};
const swing = (o, m, k = 1) => o.rotation.set(m.b * k, 0, m.s * k);

export const AV = {
  35: (B, R, t, m) => {
    wink(B, t);
    swing(B.ice, m, 0.35);
  },
  36: (B, R, t, m) => {
    wink(B, t);
    const fly = cl(0.04 + m.w * 0.7 + cl(-m.vy * 0.05, -0.1, 0.8) + 0.03 * sin(t * 2), 0, 1.3);
    B.cp1.rotation.set(fly * 0.7, 0, m.s * 0.35);
    B.cp2.rotation.set(fly * 0.45 + (0.03 + 0.14 * m.w) * sin(t * 10), 0, m.s * 0.45);
  },
  37: (B, R, t, m) => {
    wink(B, t);
    trail(B.e1, B.e2, m, t);
    trail(B.f1, null, m, t, 1);
    trail(B.g1, null, m, t, 2.4);
    trail(B.h1, null, m, t, 4);
    B.h1.rotation.x *= -0.5;
  },
  38: (B, R, t, m) => {
    wink(B, t);
    swing(B.sword, m, 0.22);
    B.flag.rotation.set(0, m.s * 0.8 + (0.06 + 0.3 * m.w) * sin(t * 8), 0);
  },
  39: (B, R, t, m, a) => {
    wink(B, t);
    swing(B.pan, m, 0.7);
    B.pan.rotation.x += sin(a.ph * PI * 2) * 0.35 * m.w;
    B.orb.rotation.y = t * 1.15;
    B.orb.position.y = R.orb.y + 0.1 * sin(t * 1.9);
  },
  40: (B, R, t, m) => {
    wink(B, t);
    for (let i = 1; i < 5; i++) {
      // each goes round at its own distance. The rest place is the far left of the round
      const o = B['bee' + i],
        r = R['bee' + i].x,
        q = t * (1.5 + i * 0.33) * (i & 1 ? 1 : -1) + i * 1.9;
      o.position.set(cos(q) * r, R['bee' + i].y + 0.16 * sin(t * 3.1 + i * 2) + 0.025 * sin(t * 31 + i), sin(q) * r);
      o.rotation.set(0, i & 1 ? -q : PI - q, 0.25 * sin(t * 17 + i));
    }
    swing(B.can, m, 0.6);
    for (let i = 1; i < 3; i++) {
      const o = B['s' + i],
        k = (t * 0.6 + i * 0.5) % 1;
      o.position.copy(R['s' + i]);
      o.position.y += k * 0.7;
      o.position.z += k * 0.15 - k * k * m.w * 0.8;
      o.scale.setScalar(max(SHUT, min(1, k * 4) * (0.6 + k) * cl((1 - k) * 3, 0, 1)));
    }
  },
  41: (B, R, t, m, a, dt) => {
    B.ball.rotation.y += dt * (0.7 + m.w * 2.5);
    for (let i = 1; i < 6; i++) {
      const o = B['spk' + i],
        k = max(0, sin(t * 2.6 + i * 2.3)) ** 6;
      o.scale.setScalar(SHUT + k * 1.35);
      o.rotation.z = t * (i & 1 ? 1.4 : -1.4);
    }
  },
  42: (B, R, t, m, a, dt) => {
    wink(B, t);
    B.key.rotation.z += dt * (1.2 + m.w * 8);
    B.needle.rotation.z = 0.9 - 1.8 * m.w + 0.1 * sin(t * 19) * (0.3 + m.w);
    B.flap.rotation.x = 0.05 + m.w * 0.5 + max(0, m.b) * 0.4 + 0.12 * m.w * sin(t * 13);
  },
  43: (B, R, t, m) => {
    wink(B, t);
    // it hops when it is bored and flaps when things get fast
    const q = t % 6,
      hop = q < 0.5 ? sin(q * PI * 2) ** 2 : 0,
      fly = max(hop, cl(Math.abs(m.vy) / 9, 0, 1), m.w > 0.85 ? 0.6 : 0);
    B.crow.position.copy(R.crow).y += hop * 0.15 + fly * 0.04 * sin(t * 24);
    B.crow.rotation.set(m.b * 0.3, sin(t * 0.8) * 0.45 + sin(t * 2.1) * 0.25, m.s * 0.3);
    const f = 0.05 + fly * (1.2 + 0.8 * sin(t * 26));
    B.wingL.rotation.z = f;
    B.wingR.rotation.z = -f;
  },
  44: (B, R, t, m, a, dt) => {
    wink(B, t);
    // shaken up when he moves, settles again when he stands
    const s = B.fk1.userData;
    s.k = max(min(1, m.w * 1.6 + Math.abs(m.vy) * 0.08), (s.k || 0) - dt * 0.45);
    s.a = (s.a || 0) + dt * (0.2 + s.k * 5);
    for (let i = 0; i < 8; i++) {
      // the middle of the globe, above the head bone
      const o = B['fk' + (i + 1)],
        fall = (t * (0.09 + (i % 3) * 0.035) + i * 0.131) % 1;
      const y = (0.72 - fall * 1.35) * (1 - s.k) + sin(s.a * 1.3 + i * 1.7) * 0.62 * s.k;
      const r = Math.sqrt(max(0.04, 0.9 - y * y)) * (0.72 + (i % 4) * 0.08),
        q = i * 2.4 + s.a * (1 + (i % 3) * 0.2);
      o.position.set(sin(q) * r, 0.7 + y, 0.1 + cos(q) * r);
    }
  },
  45: (B, R, t, m) => {
    for (const [n, q] of [
      ['a', 0],
      ['b', 1.4],
    ] as [string, number][]) {
      trail(B[n + '1'], B[n + '2'], m, t, q);
    }
    B.a1.rotation.x *= -0.6;
    B.b1.rotation.x *= -0.6;
    B.a2.rotation.x *= -0.5;
    B.b2.rotation.x *= -0.5;
  },
  // anim.js holds him still when he stands. The pigeon does not care
  46: (B, R, t, m, a) => {
    a.body.statue = true;
    const q = t % 5;
    B.dove.rotation.y = sin(t * 0.7) > 0.3 ? 0.7 : -0.3;
    B.beak.rotation.x = q < 1.2 ? 0.5 * Math.abs(sin(q * 10)) : 0;
  },
  // prestige 1 to 5: 59 hazmat, 60 cobra, 61 hitman, 62 demon, 63 kraken
  59: (B, R, t, m) => {
    wink(B, t);
    // the third eye looks where it likes
    B.eye3.rotation.set(0.3 * sin(t * 1.7) * sin(t * 0.6), 0.45 * sin(t * 1.1) + 0.2 * sin(t * 4.3), 0);
    B.eye3.scale.setScalar(1 + 0.06 * sin(t * 5));
    for (let i = 1; i < 4; i++) {
      const o = B['bub' + i],
        k = (t * (0.55 + i * 0.07) + i * 0.37) % 1;
      o.position.copy(R['bub' + i]);
      o.position.y += k * 0.75;
      o.position.x += 0.06 * sin(t * 5 + i * 2) * k;
      o.position.z -= k * k * m.w * 0.8;
      o.scale.setScalar(max(SHUT, min(1, k * 5) * (0.55 + k * 0.8) * cl((1 - k) * 5, 0, 1)));
    }
    for (let i = 1; i < 4; i++) {
      const o = B['dr' + i],
        k = (t * 0.75 + i * 0.33) % 1,
        fall = max(0, k - 0.5) / 0.5;
      o.position.copy(R['dr' + i]).y -= fall * fall * 0.6;
      o.scale.setScalar(max(SHUT, min(1, k * 2.4) * (1 - fall * fall * fall)));
    }
    trail(B.tape, null, m, t);
    B.tape.rotation.x *= -0.6;
  },
  60: (B, R, t, m) => {
    wink(B, t);
    const f = sin(t * 1.6);
    B.fan.scale.set(1 + 0.06 * f + 0.05 * m.w, 1 + 0.015 * f, 1);
    B.fan.rotation.x = -0.05 - 0.3 * m.w + 0.02 * f;
    for (const [n, s] of [
      ['L', 1],
      ['R', -1],
    ] as [string, number][]) {
      // each looks about on its own and tastes the air
      const q = s > 0 ? 0 : 2.3;
      B['sn' + n].rotation.set(
        0.12 * sin(t * 2.3 + q) + m.b * 0.3,
        0.55 * sin(t * 0.8 + q) + 0.2 * sin(t * 2.9 + q),
        s * 0.08 * sin(t * 1.5 + q) + m.s * 0.25,
      );
      const k = (t + q) % 2.2;
      B['tg' + n].scale.setScalar(k < 0.5 ? 0.6 + 0.7 * Math.abs(sin(k * 19)) : SHUT);
    }
    trail(B.flap, null, m, t);
    B.flap.rotation.x *= -0.6;
  },
  61: (B, R, t, m) => {
    wink(B, t);
    trail(B.tie, B.tie2, m, t);
    B.tie.rotation.x = -B.tie.rotation.x * 0.55;
    B.tie2.rotation.x = -B.tie2.rotation.x * 0.7;
    trail(B.t1, null, m, t, 1);
    trail(B.t2, null, m, t, 2.5);
    // the red glass sweeps the room
    B.laser.rotation.set(0.16 * sin(t * 2.7), 0.6 * sin(t * 1.15), 0);
    B.laser.scale.z = 0.85 + 0.15 * sin(t * 40);
    // the blades breathe, spread when he runs and snap round now and then
    const q = t % 6,
      snap = q < 0.7 ? sin((q / 0.7) * PI) ** 2 : 0,
      k = 1 + 0.07 * sin(t * 1.8) + 0.12 * m.w - 0.55 * snap;
    for (let i = 0; i < 7; i++) {
      const at = (i - 3) * 0.5;
      B['bl' + i].rotation.set(0, 0, at * (k - 1) + m.s * 0.12);
    }
  },
  62: (B, R, t, m) => {
    wink(B, t);
    const beat = sin(t * (2.2 + m.w * 5)),
      f = 0.12 + 0.26 * beat + 0.15 * m.w;
    B.wl.rotation.set(0, f, 0.07 * beat);
    B.wr.rotation.set(0, -f, -0.07 * beat);
    for (const [n, q] of [
      ['f1', 0],
      ['f2', 2],
      ['ft', 4],
    ] as [string, number][]) {
      const o = B[n];
      o.scale.set(
        1 + 0.12 * sin(t * 17 + q),
        1 + 0.22 * sin(t * 13 + q) * sin(t * 7.3 + q),
        1 + 0.12 * sin(t * 15 + q),
      );
      o.rotation.set(-0.6 * m.w, 0, 0.14 * sin(t * 9 + q) + m.s * 0.5);
    }
    trail(B.chL, null, m, t);
    trail(B.chR, null, m, t, 2);
    B.chL.rotation.x *= 0.6;
    B.chR.rotation.x *= 0.6;
  },
  63: (B, R, t, m) => {
    wink(B, t);
    for (let i = 0; i < 5; i++) {
      const q = i * 1.3;
      B['bd' + i].rotation.set(
        -0.06 + 0.09 * sin(t * 2.2 + q) - 0.25 * m.w + m.b * 0.3,
        0,
        0.13 * sin(t * 1.6 + q) + m.s * 0.4,
      );
      B['be' + i].rotation.set(0.22 * sin(t * 2.7 + q - 1) - 0.2 * m.w, 0, 0.3 * sin(t * 2.1 + q - 1.2) + m.s * 0.3);
    }
    for (let i = 0; i < 8; i++) {
      const s = i & 1 ? 1 : -1,
        q = (i >> 1) * 1.7 + (s > 0 ? 1 : 0);
      B['ta' + i].rotation.set(
        0.06 * sin(t * 1.3 + q) + m.w * 0.2 + m.b * 0.2,
        s * (0.14 * sin(t * 1.1 + q)) - s * 0.25 * m.w,
        s * 0.08 * sin(t * 1.7 + q) + m.s * 0.25,
      );
      B['tb' + i].rotation.set(0.16 * sin(t * 1.9 + q), 0, s * 0.26 * sin(t * 2.3 + q - 1));
    }
    // it glances about, holds, glances again
    const k = Math.floor(t * 0.8),
      at = (n) => sin(n * 12.9 + 4) * 0.5,
      e = min(1, (t * 0.8 - k) * 6);
    B.eye.rotation.set(
      at(k * 3) * 0.6 * e + at((k - 1) * 3) * 0.6 * (1 - e),
      at(k) * 1.1 * e + at(k - 1) * 1.1 * (1 - e),
      0,
    );
  },

  // prestige 6 to 10: 64 clock, 65 warlord, 66 stareater, 67 reaper, 68 apegod
  64: (B, R, t, m) => {
    wink(B, t);
    // the works tick: a little jump, then a rest
    const tick = (k) => {
      const q = t * k,
        f = q % 1;
      return ((q - f + min(1, f * 4)) * PI) / 6;
    };
    B.g1.rotation.z = t * 1.6;
    B.g2.rotation.z = -t * 2.1;
    B.g3.rotation.z = t * 3.4;
    B.pend.rotation.set(max(0, m.b) * -0.3, 0, 0.42 * sin(t * 3.4) + m.s * 0.4);
    B.orr.rotation.z = -t * 0.22;
    B.hh.rotation.z = -tick(0.5);
    B.mh.rotation.z = -tick(2.4);
    B.lens.rotation.z = t % 4 < 0.7 ? sin((t % 4) * 9) * 1.3 : 0;
    swing(B.watch, m, 0.8);
    B.watch.rotation.z += 0.16 * sin(t * 2.3);
    trail(B.ct1, B.ct2, m, t);
    B.ct1.rotation.x *= 0.7;
  },
  65: (B, R, t, m) => {
    wink(B, t);
    B.pl1.rotation.set(-cl(m.w * 0.3, 0, 0.4) + 0.06 * sin(t * 2.3), 0.09 * sin(t * 1.7), m.s * 0.4);
    B.pl2.rotation.set((0.07 + 0.16 * m.w) * sin(t * 8) + m.b * 0.4, 0.12 * sin(t * 2.6), m.s * 0.5);
    for (const [o, q] of [
      [B.bnL, 0],
      [B.bnR, 2.2],
    ] as [THREE.Object3D, number][]) {
      o.rotation.set(
        (0.05 + 0.25 * m.w) * sin(t * 7 + q) + 0.07 * sin(t * 1.9 + q) + m.w * 0.25,
        (0.16 + 0.2 * m.w) * sin(t * 3.1 + q),
        m.s * 0.15,
      );
    }
    swing(B.tr1, m, 0.8);
    swing(B.tr2, m, 0.8);
    B.tr1.rotation.z += 0.14 * sin(t * 2.6);
    B.tr2.rotation.z += 0.14 * sin(t * 2.6 + 2);
    trail(B.cp1, B.cp2, m, t);
  },
  66: (B, R, t) => {
    wink(B, t);
    B.ray.rotation.z = t * 0.9;
    B.ray.scale.setScalar(1 + 0.12 * sin(t * 5.3));
    B.co1.rotation.z = 0.16 * sin(t * 1.3);
    B.co1.scale.setScalar(1 + 0.045 * sin(t * 7.1));
    B.co2.rotation.z = -0.2 * sin(t * 1.05);
    B.co2.scale.setScalar(1 + 0.055 * sin(t * 5.7 + 2));
    for (let i = 1; i < 4; i++) {
      const o = B['p' + i];
      o.rotation.y = t * [0.9, -0.65, 1.35][i - 1];
      o.position.y = R['p' + i].y + 0.1 * sin(t * 1.7 + i * 2);
    }
    for (let i = 1; i < 6; i++) {
      const o = B['tw' + i];
      o.scale.setScalar(SHUT + max(0, sin(t * 2.4 + i * 2.3)) ** 4 * 1.4);
      o.rotation.z = t * (i & 1 ? 1 : -1);
    }
  },
  67: (B, R, t, m) => {
    const fly = cl(0.05 + m.w * 0.6 + cl(-m.vy * 0.05, -0.1, 0.8) + 0.05 * sin(t * 1.6), 0, 1.2);
    B.cp1.rotation.set(fly * 0.65, 0, m.s * 0.35 + 0.05 * sin(t * 1.1));
    B.cp2.rotation.set(fly * 0.45 + (0.09 + 0.14 * m.w) * sin(t * 5), 0, m.s * 0.45);
    B.eyes.scale.set(1, t % 5.3 < 0.16 ? 0.15 : 1 + 0.14 * sin(t * 13) * sin(t * 3.7), 1);
    // now and then the jaw chatters
    B.jaw.rotation.x = 0.05 + 0.04 * sin(t * 2) + (t % 6 < 0.8 ? 0.22 * Math.abs(sin(t * 22)) : 0);
    for (let i = 1; i < 4; i++) {
      const o = B['s' + i];
      o.rotation.y = t * (0.8 + i * 0.17) + 0.15 * sin(t * 2 + i);
      o.position.y = R['s' + i].y + 0.17 * sin(t * 2.2 + i * 2.1);
    }
    trail(B.r1, null, m, t, 1);
    trail(B.r2, null, m, t, 2.5);
    trail(B.r3, null, m, t, 4);
    trail(B.r4, null, m, t, 5.3);
    B.r3.rotation.x *= -0.5;
    B.r4.rotation.x *= -0.5;
  },
  68: (B, R, t, m) => {
    wink(B, t);
    B.halo.rotation.z = t * 0.35;
    for (let i = 1; i < 4; i++) {
      const o = B['f' + i];
      o.scale.set(1 + 0.06 * sin(t * 11 + i * 2), 1 + 0.13 * sin(t * 8.3 + i * 2.6) + 0.05 * sin(t * 17 + i), 1);
      o.rotation.set(-cl(m.w * 0.45, 0, 0.45), 0, 0.09 * sin(t * 5.1 + i * 1.9) + m.s * 0.3);
    }
    const flap = 0.1 * sin(t * 1.8) + m.w * 0.16 * sin(t * 9) + cl(m.vy * -0.03, -0.25, 0.35);
    B.wL.rotation.set(0, 0.1 + flap * 0.7 + m.w * 0.25, flap * 0.6);
    B.wR.rotation.set(0, -0.1 - flap * 0.7 - m.w * 0.25, -flap * 0.6);
    for (let i = 1; i < 7; i++) {
      const o = B['h' + i],
        q = t * 1.9 + ((i - 1) % 3) * 1.4 + (i > 3 ? PI : 0);
      o.position.copy(R['h' + i]);
      o.position.y += 0.11 * sin(q);
      o.position.x += 0.06 * cos(q) * (i > 3 ? -1 : 1);
      o.rotation.set(0.16 * sin(q * 0.8), 0.35 * sin(q * 0.6), 0.1 * sin(q));
    }
    trail(B.bk1, B.bk2, m, t);
    B.bk1.rotation.x *= 0.8;
    B.sh1.rotation.x = -cl(m.w * 0.6 + 0.04 * sin(t * 2), 0, 0.8);
    B.sh2.rotation.x = -(0.04 + 0.18 * m.w) * sin(t * 8);
  },
  // Zombies and Horror: 69 patient zero, 70 slasher
  69: (B, R, t, m, a, dt) => {
    wink(B, t);
    // the brain throbs, the glass bubbles
    const th = sin(t * 5) ** 6;
    B.brn.scale.set(1 + 0.05 * th, 1 + 0.08 * th, 1 + 0.05 * th);
    for (let i = 1; i < 4; i++) {
      const o = B['bb' + i],
        k = (t * (0.6 + i * 0.11) + i * 0.37) % 1;
      o.position.copy(R['bb' + i]).y += k * 0.24;
      o.position.x *= 1 - 0.45 * k * k;
      o.position.z = R['bb' + i].z - 0.2 * k * k;
      o.scale.setScalar(max(SHUT, min(1, k * 5) * (0.6 + k * 0.6) * cl((1 - k) * 5, 0, 1)));
    }
    // the eye dangles and bounces on its string
    B.eye.rotation.set(
      -max(0, 0.18 * sin(t * 3.1) + 0.25 * m.b) - cl(-m.vy * 0.03, -0.05, 0.4),
      0,
      0.26 * sin(t * 2.2) + m.s * 0.7,
    );
    B.eye.scale.y = 1 + 0.09 * sin(t * 6.2) + cl(m.vy * -0.015, -0.12, 0.2);
    swing(B.bag, m, 0.35);
    B.bag.rotation.z += 0.1 * sin(t * 1.9);
    B.tube.rotation.set(m.b * 0.1, 0, 0.025 * sin(t * 2.6 - 1));
    trail(B.hose, null, m, t, 2);
    B.hose.rotation.x *= -0.5;
    B.hose.rotation.z += 0.1 * sin(t * 2.4);
    for (let i = 1; i < 4; i++) {
      B['w' + i].rotation.x += dt * (0.6 + m.w * 14);
    }
    B.pus.scale.setScalar(1 + 0.22 * sin(t * 3.3) ** 3 + 0.05 * sin(t * 11));
    swing(B.tg, m, 0.8);
    B.tg.rotation.z += 0.2 * sin(t * 2.8);
  },
  70: (B, R, t, m) => {
    for (const [n, q] of [
      ['hk1', 0],
      ['hk2', 2],
      ['hk3', 4],
    ] as [string, number][]) {
      swing(B[n], m, 0.6);
      B[n].rotation.x += (0.05 + 0.12 * m.w) * sin(t * 6 + q);
      B[n].rotation.z += 0.1 * sin(t * 2.3 + q);
    }
    const fly = cl(0.03 + m.w * 0.7 + cl(-m.vy * 0.05, -0.1, 0.8) + 0.04 * sin(t * 2), 0, 1.2);
    B.cp1.rotation.set(fly * 0.6, 0, m.s * 0.35);
    B.cp2.rotation.set(fly * 0.45 + (0.04 + 0.14 * m.w) * sin(t * 9), 0, m.s * 0.45);
    for (const [o, s] of [
      [B.fl, -1],
      [B.fr, 1],
    ] as [THREE.Object3D, number][]) {
      o.rotation.set(
        -m.w * 0.25 - 0.04 * sin(t * 2 + s),
        0,
        s * (0.04 + 0.14 * m.w + 0.04 * sin(t * 9 + s)) + m.s * 0.3,
      );
    }
    swing(B.lan, m, 0.5);
    B.lan.rotation.z += 0.09 * sin(t * 2.1);
    // the flame gutters
    const f = sin(t * 17) * sin(t * 7.3),
      dip = t % 4.3 < 0.2 ? 0.45 : 0;
    B.flm.scale.set(1 + 0.12 * f - dip, 1 + 0.3 * sin(t * 13) * sin(t * 5.1) - dip, 1 + 0.12 * f - dip);
    gore(B);
  },
};

// one glass for everybody: clear in the middle, bright at the rim, with a window shine
let glass;
const globe = () =>
  glass ||
  (glass = new THREE.Mesh(
    new THREE.SphereGeometry(1.08, 24, 18),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 N, V; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); N = normalMatrix * normal; V = -m.xyz; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec3 N, V; void main() {
    vec3 n = normalize(N); float e = 1. - abs(dot(n, normalize(V))), s = smoothstep(.955, .975, dot(n, normalize(vec3(-.45, .55, .7))));
    gl_FragColor = vec4(mix(vec3(.72, .9, 1.), vec3(1.), s), .05 + .6 * e * e * e + .6 * s); }`,
    }),
  ));

// the cracked glass over patient zero's brain
let cap;
const dome = () =>
  (
    cap ||
    (cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 28, 12, 0, PI * 2, 0, PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec3 N, V, P; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); N = normalMatrix * normal; V = -m.xyz; P = position / .49; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `varying vec3 N, V, P;
    float line(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
    void main() {
      vec3 n = normalize(N); float e = 1. - abs(dot(n, normalize(V))), s = smoothstep(.95, .975, dot(n, normalize(vec3(-.45, .55, .7))));
      float c = 9.;
      if (P.z > 0.) {
        vec2 p = P.xy, o = vec2(.42, .6);
        c = min(c, min(line(p, o, vec2(.2, .72)), line(p, vec2(.2, .72), vec2(.14, .93))));
        c = min(c, min(line(p, o, vec2(.5, .38)), line(p, vec2(.5, .38), vec2(.38, .2))));
        c = min(c, min(line(p, o, vec2(.68, .64)), line(p, vec2(.68, .64), vec2(.94, .34))));
        c = min(c, line(p, o, vec2(.26, .5)));
      }
      float k = 1. - smoothstep(.012, .03, c);
      gl_FragColor = vec4(mix(mix(vec3(.62, 1., .66), vec3(1.), s), vec3(1.), k), max(.1 + .65 * e * e + .6 * s, k * .95));
    }`,
      }),
    ))
  ).clone();

// the beekeeper's net: a fine square mesh, thin enough to see who is in it
let net;
const veil = () =>
  net ||
  (net = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 0.8, 1.2, 40, 1, true).scale(1, 1, 0.96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      extensions: { derivatives: true },
      vertexShader: `varying vec2 U; void main() { U = uv * vec2(34., 8.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 U; void main() {
    vec2 w = fwidth(U), d = abs(fract(U) - .5); vec2 l = smoothstep(.5 - .09 - w, .5 - .09 + w, d);
    float k = max(l.x, l.y);
    gl_FragColor = vec4(mix(vec3(.94, .96, 1.), vec3(.36, .33, .48), k), .07 + .34 * k); }`,
    }),
  ));

// runs when a body is built, before anything moves: pictures show it like this
export function dressAv(rig, fit) {
  // the poison tank takes the place of the jetpack, nozzles and all
  if (fit == 59 && rig.jet) {
    rig.jet.visible = false;
  }
  // so do the drip stand and the cleaver
  if ((fit == 69 || fit == 70) && rig.jet) {
    rig.jet.visible = false;
  }
  rig.bones.lid?.scale.setScalar(SHUT);
  if (fit == 70) {
    gore(rig.bones);
  }
  if (fit == 69) {
    const o = dome();
    o.position.set(0, 1.22, 0.04);
    o.renderOrder = 4;
    rig.bones.head.add(o);
  }
  if (fit == 40) {
    const o = veil().clone();
    o.position.set(0, 0.56, 0.08);
    o.renderOrder = 4;
    rig.bones.head.add(o);
  }
  if (fit != 44) {
    return;
  }
  const o = globe().clone();
  o.position.set(0, 0.7, 0.1);
  o.renderOrder = 4;
  rig.bones.head.add(o);
}
