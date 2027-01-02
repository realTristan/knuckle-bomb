// Emotes and dances: t is the time since the emote began; for the ones listed in BEAT (poses.ts) it is in beats.
import { sin, set3, HP, HR, CR, HD, hand, foot, P, AIM, AIML, UP, ss, mix, cl, PI, cos, HA, TAU } from './channels.ts';

// emotes and dances. t is the time since it began (dances: beats)
export const PLAYING = {
  wave(a, t) {
    const w = sin(t * 13);
    set3(HP, 0, -0.04, 0);
    set3(HR, 0, 0, 0.08);
    set3(CR, 0, 0, 0.06);
    set3(HD, -0.06, 0, 0.16 + w * 0.03);
    hand(0, 0.28, -0.56, 0.15);
    hand(1, 0.74 + w * 0.2, 0.56 - w * 0.06, 0.14);
    foot(0, 0.04, 0, 0);
    foot(1, 0.06, 0, 0);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = -0.5;
  },
  flex(a, t) {
    const b = sin(t * 9) * 0.04,
      tw = sin(t * 3.4) * 0.4;
    set3(HP, 0, -0.12 + b, 0);
    set3(HR, 0, tw, 0);
    set3(CR, -0.1, 0, tw * 0.3);
    set3(HD, -0.05, tw * 0.3, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.5, 0.34 + b * 1.5, 0.1);
      foot(i, 0.16, 0, i ? 0.06 : -0.06);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  laugh(a, t) {
    const h = Math.abs(sin(t * 11));
    set3(HP, 0, -0.1 + h * 0.05, 0);
    set3(HR, 0.06, 0, 0);
    set3(CR, -0.12 + h * 0.14, 0, 0);
    set3(HD, -0.35 + h * 0.22, 0, sin(t * 5) * 0.1);
    hand(0, -0.16, -0.46, 0.44);
    hand(1, -0.1, -0.42, 0.46);
    foot(0, 0.08, 0, 0);
    foot(1, 0.08, 0, 0);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  point(a, t) {
    const p = ss(t, 0, 0.18),
      h = sin(t * 10);
    set3(HP, 0, -0.08 + h * 0.015, 0.05 * p);
    set3(HR, 0.05, -0.3 * p, 0);
    set3(CR, 0.1, -0.2 * p, 0);
    set3(HD, h * 0.05, 0, 0.1);
    hand(0, 0.2, -0.48, -0.1);
    hand(1, -0.05, mix(-0.3, 0.02, p) + h * 0.03, 0.86 * p);
    foot(0, 0.05, 0, -0.16);
    foot(1, 0.03, 0, 0.2);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = -0.4;
  },
  clap(a, t) {
    const c = Math.abs(sin(t * 11));
    set3(HP, 0, -0.06 + c * 0.03, 0);
    set3(HR, 0, sin(t * 2.7) * 0.1, 0);
    set3(CR, 0.02, 0, 0);
    set3(HD, -0.1, 0, sin(t * 5.5) * 0.1);
    for (let i = 0; i < 2; i++) {
      hand(i, -0.3 + c * 0.3, 0.0, 0.58);
      foot(i, 0.05, 0, 0);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  flip(a, t) {
    const u = cl(t / 0.8, 0, 1),
      tk = sin(u * PI);
    set3(HP, 0, 0, 0);
    set3(HR, 0, 0, 0);
    set3(CR, 0.3 * tk, 0, 0);
    set3(HD, 0.2 * tk, 0, 0);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.3 - 0.3 * tk, mix(-0.3, -0.35, tk), 0.2 + 0.3 * tk);
      foot(i, 0, 0.4 * tk, 0.2 * tk, 0.4 * tk);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  groove(a, t) {
    const q = t * 8.4,
      b = Math.abs(cos(q * 0.5)),
      s = sin(q * 0.5);
    set3(HP, s * 0.08, -0.16 * b, 0);
    set3(HR, 0, s * 0.22, -s * 0.1);
    set3(CR, 0.05, -s * 0.3, s * 0.1);
    set3(HD, 0.12 * b, 0, -s * 0.16);
    for (let i = 0; i < 2; i++) {
      const k = Math.max(0, i ? s : -s);
      hand(i, 0.42 + 0.25 * k, -0.12 + 0.72 * k, 0.3 - 0.15 * k);
      foot(i, 0.1, 0.17 * k, 0, 0.3 * k);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  twist(a, t) {
    const s = sin(t * 8.4);
    set3(HP, 0, -0.17 + 0.05 * cos(t * 16.8), 0);
    set3(HR, 0, s * 0.65, 0);
    set3(CR, 0.1, -s * 1, 0);
    set3(HD, 0, -s * 0.12, sin(t * 4.2) * 0.14);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.3, -0.3, 0.34 + (i ? -s : s) * 0.25);
      foot(i, 0.1, Math.max(0, i ? s : -s) * 0.06, (i ? s : -s) * 0.1, 0.2);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  floss(a, t) {
    const q = t * 9,
      s = sin(q),
      front = sin(q * 0.5) > 0 ? 1 : -1;
    set3(HP, -s * 0.15, -0.08, 0);
    set3(HR, 0, 0, s * 0.13);
    set3(CR, 0, 0, -s * 0.2);
    set3(HD, 0, 0, -s * 0.05);
    for (let i = 0; i < 2; i++) {
      hand(i, 0, -0.6, 0.34 * (i ? front : -front));
      P[HA + i * 3] = s * 0.72;
      foot(i, 0.08, 0, 0);
    }
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  disco(a, t) {
    const q = t * 4.2,
      p = ss(sin(q), -0.35, 0.35),
      b = Math.abs(sin(q * 2));
    set3(HP, mix(-0.1, 0.1, p), -0.05 - 0.08 * b, 0);
    set3(HR, 0, mix(0.3, -0.3, p), mix(0.1, -0.1, p));
    set3(CR, 0, 0, mix(-0.1, 0.14, p));
    set3(HD, mix(0.1, -0.25, p), mix(-0.3, 0.3, p), 0);
    hand(0, 0.24, -0.5, 0.12);
    hand(1, mix(-0.5, 0.85, p), mix(-0.66, 0.66, p), mix(0.45, 0.06, p));
    foot(0, 0.12, 0, 0);
    foot(1, 0.12, 0, 0.08, 0.35 * b);
    P[AIM] = 0;
    P[AIML] = 0;
    P[UP] = 2;
  },
  // the silly ones count in beats. Arms like cooked noodles
  noodle(a, b) {
    const s = sin(b * PI),
      up = Math.abs(cos(b * PI));
    set3(HP, s * 0.16, -0.12 * up, 0);
    set3(HR, 0, 0, -s * 0.2);
    set3(CR, 0, sin(b * PI * 0.5) * 0.25, s * 0.34);
    set3(HD, 0.1, 0, s * 0.4);
    for (let i = 0; i < 2; i++) {
      const w = sin(b * PI * 2 + i * 1.6);
      hand(i, 0.34 + w * 0.34, 0.66 + sin(b * PI * 2 + i * 2 + 1) * 0.16, 0.1);
      foot(i, 0.14, Math.max(0, i ? s : -s) * 0.12, 0, 0);
    }
    P[UP] = 2;
  },
  // turned round, hands on the knees, all behind
  wiggle(a, b) {
    const s = sin(b * TAU),
      look = ss(b % 8, 5.4, 6) * (1 - ss(b % 8, 7.5, 8));
    set3(HP, s * 0.2, -0.24, 0);
    set3(HR, 0.42, PI + s * 0.34, s * 0.2);
    set3(CR, 0.2, -s * 0.3, -s * 0.2);
    set3(HD, 0.15, PI - look * 2, s * 0.1);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.16, -0.58, 0.34);
      foot(i, 0.2, 0, 0, 0);
    }
    P[UP] = 2;
  },
  // scratching both armpits while hopping from foot to foot
  itchy(a, b) {
    const s = sin(b * PI),
      hop = Math.abs(s),
      q = sin(b * TAU * 2) * 0.09;
    set3(HP, s * 0.12, -0.2 + hop * 0.26, 0);
    set3(HR, 0.08, s * 0.3, -s * 0.24);
    set3(CR, 0.1, 0, s * 0.18);
    set3(HD, -0.25 * hop, 0, -s * 0.3);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.06, -0.22 + q * (i ? 1 : -1), 0.16);
      foot(i, 0.2, Math.max(0, i ? -s : s) * 0.42, 0.06, 0.3);
    }
    P[UP] = 2;
  },
  // stiff as a plank, arms flapping, feet pointing out, tipping over further and further
  penguin(a, b) {
    const s = sin(b * PI),
      f = Math.abs(sin(b * TAU)),
      more = 0.16 + 0.24 * ss(b % 8, 2, 7);
    set3(HP, s * 0.2, 0.02, 0);
    set3(HR, 0, s * 0.25, s * more);
    set3(CR, -0.12, 0, 0);
    set3(HD, -0.15, sin(b * PI * 0.5) * 0.5, -s * more * 0.8);
    for (let i = 0; i < 2; i++) {
      hand(i, 0.5 + f * 0.22, -0.42 + f * 0.36, -0.06);
      foot(i, 0.12, Math.max(0, i ? s : -s) * 0.3, 0.05, -0.3);
    }
    P[UP] = 2;
  },
};
