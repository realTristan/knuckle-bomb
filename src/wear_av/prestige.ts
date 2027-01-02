// The outfits of the ten prestiges (59 to 68, prestige.ts) and the two to win (69 Patient zero, 70 Slasher).
import * as THREE from 'three';
import { wink, sin, max, SHUT, min, cl, trail, PI, swing, cos, gore } from './common.ts';

export const PRESTIGE = {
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
  // Blue Monk only blinks
  71: (B, _R, t) => wink(B, t),
  // Director: the stick of the clapperboard lifts and snaps shut
  72: (B, _R, t) => {
    const k = (t * 0.4) % 1;
    if (B.clap) {
      B.clap.rotation.z = k < 0.8 ? Math.min(1, k * 3) * 0.42 : Math.max(0, 0.42 - (k - 0.8) * 9);
    }
    wink(B, t);
  },
  // Crash test: the tag and the strap swing, the tuft bobs and smoulders, the lamp of the flight recorder blinks
  73: (B, _R, t, m) => {
    wink(B, t);
    swing(B.tag, m, 0.7);
    B.tag.rotation.z += 0.12 * sin(t * 2.4);
    swing(B.strap, m, 0.6);
    B.strap.rotation.z += 0.09 * sin(t * 2.9 + 1);
    B.tuft.rotation.set(0.07 * sin(t * 2.1) - 0.1 * m.w, 0, 0.09 * sin(t * 3.3));
    B.ember.scale.setScalar(1 + 0.22 * sin(t * 11) * sin(t * 4.7));
    B.blink.scale.setScalar(t % 1.4 < 0.18 ? 1.25 : 0.8);
  },
};
