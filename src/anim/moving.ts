// The poses of moving and of what happens to a monke: idle, running, jumping, the jetpack, swimming, stunned, dead,
// victory, sad. Each gets the animator's numbers (a) and a time (t) and writes the channels, see channels.ts.
import { sin, set3, HP, HR, CR, HD, hand, foot, P, AIM, AIML, UP, ss, mix, cos, PI, FT, TAU, cl } from './channels.ts';

export const MOVING = {
  idle(a, t) {
    const b = sin(t * 2.1),
      lk = a.look;
    set3(HP, sin(t * 0.7) * 0.02, -0.035 + b * 0.014, 0);
    set3(HR, 0, 0, sin(t * 0.7) * 0.025);
    set3(CR, 0.05 + b * 0.025, lk * 0.12, 0);
    set3(HD, -a.pitch * 0.55 + b * 0.015, lk, sin(t * 0.9) * 0.04);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.3, -0.56 + b * 0.02, 0.2);
      foot(i, 0.03, 0, i ? 0.04 : -0.03);
    }
    P[AIM] = a.rest ? 0 : 1;
    P[AIML] = a.rest ? 0 : 1;
    P[UP] = -0.35;
  },
  // feet stay planted: the standing foot slides back at exactly the speed the body moves forward
  run(a) {
    const k = ss(a.spd, 3, 9),
      d = a.duty,
      A_ = a.reach,
      dx = a.dx,
      dz = a.dz,
      lift = mix(0.16, 0.42, k) * (a.heavy ? 1.5 : 1);
    for (let i = 0; i < 2; i++) {
      const f = (a.ph + i * 0.5) % 1;
      let o,
        y = 0,
        r = 0;
      if (f < d) {
        o = A_ * (1 - (2 * f) / d);
      } else {
        const u = (f - d) / (1 - d);
        o = -A_ * cos(u * PI);
        y = lift * sin(u * PI);
        r = mix(0.9, -0.45, u) * k * dz;
      }
      foot(i, 0, y, 0, r);
      P[FT + i * 4] += dx * o;
      P[FT + i * 4 + 2] += dz * o;
      const s = -sin((a.ph + i * 0.5) * TAU + 0.9);
      hand(
        i,
        0.3 + 0.05 * k,
        mix(-0.52, -0.32, k) + Math.max(0, s) * 0.16 * k,
        (0.12 + s * mix(0.25, 0.46, k)) * (dz < -0.2 ? 0.6 : 1),
      );
    }
    const bob = -cos(a.ph * 2 * TAU + 0.6),
      tw = cos(a.ph * TAU) * 0.22 * k;
    set3(HP, 0, -0.07 - 0.05 * k + bob * mix(0.025, 0.065, k), 0);
    const turn = a.turn;
    set3(HR, (0.1 + 0.16 * k) * dz, turn + tw, -0.14 * k * dx - sin(a.ph * TAU) * 0.05);
    set3(CR, 0.1 * k * dz, -turn - tw * 2, 0);
    set3(HD, -a.pitch * 0.55, 0, -0.06 * dx);
    P[AIM] = 1;
    P[AIML] = 1;
    P[UP] = -0.2;
  },
  // knuckle gallop: knuckles plant, feet swing through between them
  gallop(a) {
    const A_ = a.reach;
    for (let i = 0; i < 2; i++) {
      let f = (a.ph + (i ? 0.07 : 0)) % 1,
        o,
        y = 0,
        r = 0;
      const d = a.duty;
      if (f < d) {
        o = A_ * (1 - (2 * f) / d);
      } else {
        const u = (f - d) / (1 - d);
        o = -A_ * cos(u * PI);
        y = 0.34 * sin(u * PI);
        r = mix(1, -0.5, u);
      }
      foot(i, 0.06, y, o + 0.02, r);
      f = (a.ph + 0.5 + (i ? 0.07 : 0)) % 1;
      if (f < d) {
        o = A_ * (1 - (2 * f) / d);
        y = 0;
      } else {
        const u = (f - d) / (1 - d);
        o = -A_ * cos(u * PI);
        y = 0.5 * sin(u * PI);
      }
      hand(i, 0.16, a.floorHand + y, o + 0.62, 1);
    }
    const w = sin(a.ph * TAU);
    set3(HP, 0, -0.13 + 0.1 * sin(a.ph * 2 * TAU + 0.4), -0.16);
    set3(HR, 0.62 + w * 0.2, 0, a.dx * -0.2);
    set3(CR, 0.2 - w * 0.16, 0, 0);
    set3(HD, -0.05 - a.pitch * 0.5 + w * 0.05, 0, 0);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  rise(a) {
    set3(HP, 0, 0.02, 0);
    set3(HR, 0.06 + a.lz * 0.02, 0, -a.lx * 0.02);
    set3(CR, -0.14, 0, 0);
    set3(HD, -0.12 - a.pitch * 0.55, 0, 0);
    hand(0, 0.5, 0.1, 0.3);
    hand(1, 0.52, 0.42, 0.2);
    foot(0, 0.02, 0.3, 0.3, 0.3);
    foot(1, 0.06, 0.02, -0.28, 1);
    P[AIM] = 1;
    P[AIML] = 0.0;
    P[UP] = 0.2;
  },
  fall(a, t) {
    const f = ss(-a.vy, 2, 16),
      w = t * mix(9, 19, f);
    set3(HP, 0, 0, 0);
    set3(HR, 0.1 + a.lz * 0.015, 0, sin(t * 6) * 0.05);
    set3(CR, 0.06, 0, 0);
    set3(HD, 0.15 - a.pitch * 0.55, 0, sin(t * 7) * 0.06);
    for (let i = 0; i < 2; i++) {
      const q = w + i * PI;
      hand(i, 0.56 + 0.1 * cos(q), 0.34 + 0.22 * sin(q), 0.1 + 0.25 * cos(q) * f);
      foot(i, 0.1, 0.2 + 0.1 * sin(q + 1), 0.14 * sin(q) + 0.05, 0.5);
    }
    P[AIM] = 1;
    P[AIML] = 0;
    P[UP] = 0.3;
  },
  land(a) {
    set3(HP, 0, -0.3 * a.landK, -0.04);
    set3(HR, 0.3 * a.landK, 0, 0);
    set3(CR, 0.25 * a.landK, 0, 0);
    set3(HD, 0.1, 0, 0);
    const g = a.slammed ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      hand(i, g ? 0.1 : 0.5, g ? a.floorHand : -0.35, g ? 0.5 : 0.05, g);
      foot(i, 0.16, 0, i ? 0.08 : -0.05);
    }
    P[AIM] = g ? 0 : 1;
    P[AIML] = g ? 0 : 0.5;
    P[UP] = g * 2;
  },
  slide(a, t) {
    const w = sin(t * 13) * 0.02;
    set3(HP, 0, -0.43 + w, -0.12);
    set3(HR, -0.52, 0, 0.1);
    set3(CR, 0.28, 0.1, 0);
    set3(HD, -0.02 - a.pitch * 0.5, 0, -0.08);
    hand(0, 0.35, -0.3, 0.35);
    hand(1, 0.5, -0.62, -0.28, 1);
    foot(0, 0.02, 0.1 + w, 0.62, -0.5);
    foot(1, 0.1, 0.03, 0.3, -0.15);
    P[AIM] = 1;
    P[AIML] = 0;
    P[UP] = 0;
  },
  climb(a) {
    const q = a.climbPh * TAU;
    set3(HP, sin(q) * 0.05, sin(q * 2) * 0.04, 0.1);
    set3(HR, 0.04, sin(q) * 0.16, -sin(q) * 0.1);
    set3(CR, -0.08, 0, 0);
    set3(HD, -0.3 - a.pitch * 0.3, 0, sin(q) * 0.06);
    for (let i = 0; i < 2; i++) {
      const s = sin(q + i * PI),
        c = Math.max(0, cos(q + i * PI));
      hand(i, 0.12, 0.46 + 0.36 * s, 0.52 - 0.22 * c);
      foot(i, 0.14, 0.34 - 0.24 * s, 0.3 - 0.14 * c, -0.5);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  jet(a, t) {
    const b = ss(a.vy, 2, 8),
      h = sin(t * 5),
      fx = cl(0.1 + a.lz * 0.06, -0.45, 0.8),
      sx = cl(a.lx * 0.05, -0.5, 0.5);
    set3(HP, 0, h * 0.03, 0);
    set3(HR, fx * (1 - 0.4 * b), 0, -sx);
    set3(CR, -0.1 - fx * 0.3, 0, sx * 0.3);
    set3(HD, -0.08 * b - a.pitch * 0.55, 0, -sx * 0.2);
    hand(0, 0.4, -0.2, 0.3);
    hand(1, 0.62 + 0.04 * h, mix(-0.12, -0.5, b), mix(0.16, -0.2, b));
    foot(0, 0.0, mix(0.34, 0.1, b) + h * 0.04, -0.42 - 0.1 * b, mix(1, 1.2, b));
    foot(1, 0.05, mix(0.16, 0.02, b) - h * 0.05, -0.24 - 0.24 * b, mix(0.9, 1.2, b));
    P[AIM] = 1;
    P[AIML] = a.fireW;
    P[UP] = 0.1;
  },
  slam() {
    set3(HP, 0, 0.05, 0);
    set3(HR, 0.5, 0, 0);
    set3(CR, 0.25, 0, 0);
    set3(HD, 0.3, 0, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.12, 0.72, 0.35);
      foot(i, 0.08, 0.46, 0.16, 0.7);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  ride(a, t) {
    const s = a.steer;
    set3(HP, 0, -0.3 + sin(t * 23) * 0.008, -0.06);
    set3(HR, -0.1, 0, -s * 0.08);
    set3(CR, 0.16, s * 0.08, 0);
    set3(HD, -a.pitch * 0.5, s * 0.3, -s * 0.1);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.14, -0.24 + (i ? -1 : 1) * s * 0.2, 0.64);
      foot(i, 0.06, 0.2, 0.5, -0.4);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  // upright in the water: the arms scull, the legs whisk
  tread(a, t) {
    const q = t * 4.4;
    set3(HP, 0, 0.3 + sin(t * 1.9) * 0.05, 0); // high enough to keep the gun dry
    set3(HR, 0.1 + a.lz * 0.02, sin(q) * 0.06, sin(t * 1.3) * 0.05 - a.lx * 0.02);
    set3(CR, -0.05, 0, 0);
    set3(HD, -0.06 - a.pitch * 0.55, 0, sin(t * 1.9) * 0.05);
    for (let i = 0; i < 2; i++) {
      const p = q + i * PI;
      hand(i, 0.62 + 0.16 * cos(q), -0.14 + 0.07 * sin(q * 2), 0.3 + 0.2 * sin(q));
      foot(i, 0.2 + 0.14 * cos(p), 0.24 + 0.1 * sin(p), 0.2 * sin(p), 0.7);
    }
    P[AIM] = 1;
    P[AIML] = a.fireW;
    P[UP] = 0.3;
  },
  // Crawl: the whole body lies down (a.lean), so up is ahead here and the back is where the sky is.
  // The arms go round, the shoulders roll with them, the feet flutter
  swim(a) {
    const q = a.swimPh * TAU,
      back = a.lean < 0 ? -1 : 1,
      slow = ss(a.spd, 1, 6);
    set3(HP, 0, 0, 0);
    set3(HR, 0.05, sin(q) * 0.42 * slow, 0);
    set3(CR, -0.12 * back, sin(q) * 0.2 * slow, 0);
    set3(HD, cl(-a.lean * 0.8 - a.pitch * 0.5, -1.25, 1), sin(q) * 0.25 * slow, 0);
    for (let i = 0; i < 2; i++) {
      const p = back * q + i * PI,
        s = sin(p),
        c = cos(p),
        f = q * 3 + i * PI;
      hand(i, 0.2 + 0.3 * Math.max(0, -s), 0.16 + 0.78 * c, s > 0 ? 0.5 * s : 0.34 * s);
      foot(i, 0.04, 0.1 + 0.08 * sin(f), 0.3 * sin(f) - 0.05, 1.15 + 0.3 * sin(f + 1));
    }
    P[AIM] = a.fireW;
    P[AIML] = 0;
    P[UP] = 0.95;
  },
  stun(a, t) {
    const q = t * 5;
    set3(HP, sin(q) * 0.07, -0.1, cos(q) * 0.05);
    set3(HR, 0.1 + cos(q) * 0.1, 0, sin(q) * 0.13);
    set3(CR, 0.22, sin(q * 0.5) * 0.2, 0);
    set3(HD, 0.25 + cos(q) * 0.25, 0, sin(q) * 0.32);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.24 + sin(q + i) * 0.08, -0.62, 0.18 + cos(q) * 0.1);
      foot(i, 0.1, 0, i ? 0.1 : -0.08);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = -0.25;
  },
  ice(a, t) {
    const j = sin(t * 61) * 0.022,
      k = sin(t * 53 + 1) * 0.022;
    set3(HP, j, -0.12, k);
    set3(HR, 0.12, j * 2, k);
    set3(CR, 0.2, k * 2, 0);
    set3(HD, 0.16 + k, j * 3, j);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.22, -0.28 + j, 0.42 + k);
      foot(i, -0.06, 0, 0);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  bubble(a, t) {
    set3(HP, 0, 0, 0);
    set3(HR, 0.1, 0, 0);
    set3(CR, 0, sin(t * 2) * 0.2, 0);
    set3(HD, 0, sin(t * 1.7) * 0.4, sin(t * 2.3) * 0.2);
    for (let i = 0; i < 2; i++) {
      const q = t * 4.2 + i * PI;
      hand(i, 0.55, 0.2 + 0.3 * sin(q), 0.2 + 0.25 * cos(q));
      foot(i, 0.22, 0.28 + 0.12 * sin(q + 1), 0.28 * cos(q), 0.5);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 0.2;
  },
  dead() {
    set3(HP, 0, 0.05, 0);
    set3(HR, -0.25, 0, 0);
    set3(CR, -0.3, 0, 0);
    set3(HD, -0.55, 0, 0.15);
    hand(0, 0.72, 0.5, 0.1);
    hand(1, 0.76, 0.62, 0.05);
    foot(0, 0.42, 0.32, 0.3, 0.4);
    foot(1, 0.46, 0.24, -0.2, 0.6);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 0.5;
  },
  victory(a, t) {
    const q = t * 7.5,
      h = Math.abs(sin(q * 0.5));
    set3(HP, 0, h * 0.2 - 0.08, 0);
    set3(HR, -0.05, sin(q * 0.25) * 0.25, 0);
    set3(CR, -0.16, 0, sin(q * 0.5) * 0.1);
    set3(HD, -0.2, 0, sin(q * 0.5) * 0.12);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.72, 0.62 + 0.12 * sin(q + i * PI), 0.06);
      foot(i, 0.08, Math.max(0, h * 0.24 - 0.05) + (i ? 0.05 : 0) * h, 0, h * 0.5);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  sad(a, t) {
    const b = sin(t * 1.5),
      k = Math.max(0, sin(t * 1.9));
    set3(HP, 0, -0.11 + b * 0.01, -0.03);
    set3(HR, 0.1, 0, 0.03);
    set3(CR, 0.38 + b * 0.03, 0, 0);
    set3(HD, 0.62 + b * 0.04, sin(t * 0.95) * 0.25, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.06, -0.7, 0.2 + b * 0.02);
    }
    foot(0, 0, 0, 0);
    foot(1, 0, 0.05 * k, 0.24 * k, 0.3 * k);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
};
