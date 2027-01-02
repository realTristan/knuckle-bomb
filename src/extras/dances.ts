// The victory dances you earn, as poses for anim.js. b counts beats. It hands over what its own poses are made with.
// Called by anim.ts. No state. A new dance also goes into DANCE_KEYS and LISTS.dance in list.ts, and its sound.
const { sin, cos, abs, max, floor, PI } = Math;
/** The poses by key. */
export function dancePoses({ P, HP, HR, CR, HD, UP, hand, foot, set3 }) {
  const both = (f) => {
    f(0);
    f(1);
  };
  const all = {
    // one stiff pose after the other
    robot(a, b) {
      const k = floor(b * 2) & 3,
        turn = [0.5, 0, -0.5, 0][k];
      set3(HP, 0, -0.08 - (k & 1) * 0.06, 0);
      set3(HR, 0, turn * 0.6, 0);
      set3(CR, 0, turn * 0.4, 0);
      const tilt = k == 3 ? -0.2 : 0;
      set3(HD, 0, -turn, k == 1 ? 0.2 : tilt);
      const H = [
        [0.2, -0.05, 0.82],
        [0.72, 0.5, 0.1],
        [0.3, -0.6, 0.15],
        [0.8, 0, 0.2],
      ];
      both((i) => {
        const h = H[(k + i * 2) & 3];
        hand(i, h[0], h[1], h[2]);
        foot(i, 0.1, 0, i == k >> 1 ? 0.14 : -0.06);
      });
    },
    chicken(a, b) {
      const flap = abs(sin(b * PI * 2)),
        s = sin(b * PI),
        peck = max(0, sin(b * PI * 0.5)) * abs(sin(b * PI * 4));
      set3(HP, s * 0.08, -0.22 + flap * 0.06, -0.1);
      set3(HR, 0.22, s * 0.25, 0);
      set3(CR, 0.18 + peck * 0.15, -s * 0.2, 0);
      set3(HD, -0.1 + peck * 0.55, s * 0.35, s * 0.12);
      both((i) => {
        hand(i, 0.3 + flap * 0.4, -0.36 + flap * 0.3, -0.04);
        foot(i, 0.08, max(0, i ? s : -s) * 0.3, (i ? s : -s) * 0.18, 0.3);
      });
    },
    // sitting on nothing, kicking
    kicks(a, b) {
      const s = sin(b * PI),
        hop = abs(s);
      set3(HP, 0, -0.46 + hop * 0.14, -0.12);
      set3(HR, -0.1, 0, s * 0.06);
      set3(CR, 0.06, 0, 0);
      set3(HD, -0.05, s * 0.2, -s * 0.12);
      both((i) => {
        const k = max(0, i ? s : -s);
        hand(i, -0.18, -0.08 + (i ? 0.07 : -0.05), 0.56);
        foot(i, 0.14, k * 0.42, k * 0.8, -k * 0.6);
      });
    },
    lasso(a, b) {
      const q = b * PI * 2,
        g = abs(sin(b * PI));
      set3(HP, 0, -0.24 + g * 0.18, sin(q) * 0.06);
      set3(HR, sin(q) * 0.1, 0.25, 0);
      set3(CR, -0.04, -0.15, sin(q) * 0.08);
      set3(HD, -0.12, -0.1, sin(q) * 0.14);
      hand(1, 0.28 + cos(q) * 0.32, 0.84, 0.1 + sin(q) * 0.34);
      hand(0, -0.14, -0.24 + g * 0.08, 0.56);
      both((i) => foot(i, 0.24, g * 0.12, i ? 0.16 : -0.16, 0.2));
    },
    // one long chord on the knees every other bar
    guitar(a, b) {
      const strum = sin(b * PI * 4),
        bang = abs(sin(b * PI)),
        low = b % 8 > 6 ? 1 : 0;
      set3(HP, 0, -0.1 - low * 0.32, 0);
      set3(HR, -0.1 - low * 0.12, -0.35, 0);
      set3(CR, -0.18 - low * 0.16, -0.1, 0.1);
      set3(HD, low ? -0.4 : 0.05 + bang * 0.35, 0.25, 0);
      hand(1, 0.6, -0.04 + sin(b * PI * 0.5) * 0.06, 0.36);
      hand(0, -0.24, -0.42 + strum * 0.13, 0.46);
      foot(0, 0.2, 0, -0.18, 0);
      foot(1, 0.18, low ? 0 : bang * 0.1, 0.26, bang * -0.3);
    },
    windmill(a, b) {
      const q = b * PI,
        s = sin(q);
      set3(HP, s * 0.14, -0.14, 0);
      set3(HR, 0.08, s * 0.35, -s * 0.08);
      set3(CR, 0.06, s * 0.3, cos(q) * 0.16);
      set3(HD, -0.06, -s * 0.3, -cos(q) * 0.14);
      both((i) => {
        const p = q + i * PI;
        hand(i, 0.3, sin(p) * 0.78, cos(p) * 0.6);
        foot(i, 0.24, 0, 0);
      });
    },
    // one hand behind the head, the other one goes tsk tsk all the way round and then runs back
    sprinkler(a, b) {
      const t = b % 4,
        k = t < 3 ? floor(t * 4) / 12 : 1 - (t - 3),
        yaw = -0.7 + k * 1.4,
        g = abs(sin(b * PI * 2));
      set3(HP, 0, -0.14 - g * 0.06, 0);
      set3(HR, 0, yaw * 0.5, 0);
      set3(CR, 0.04, yaw * 0.6, 0);
      set3(HD, -0.05, yaw, 0.1);
      hand(0, 0.16, 0.34, -0.08);
      hand(1, 0.3, 0.06 + g * 0.05, 0.82);
      both((i) => foot(i, 0.2, 0, i ? 0.1 : -0.1));
    },
    // not a dance: how the Blackout and Wrath of the gods entrances land
    kneel() {
      set3(HP, 0, -0.6, 0);
      set3(HR, 0.18, 0, 0);
      set3(CR, 0.42, -0.12, 0);
      set3(HD, 0.3, 0.1, 0);
      hand(0, 0.1, -0.78, 0.42);
      hand(1, 0.22, -0.42, 0.36);
      foot(0, 0.14, 0.1, -0.58, 1.2);
      foot(1, 0.2, 0, 0.44, 0);
    },
    dab(a, b) {
      const side = floor(b / 2) & 1,
        d = side ? 1 : -1,
        hit = b % 2 < 0.35 ? (b % 2) / 0.35 : 1,
        g = abs(sin(b * PI));
      set3(HP, d * 0.12 * hit, -0.16 + g * 0.05, 0);
      set3(HR, 0.05, -d * 0.3, -d * 0.14 * hit);
      set3(CR, 0.14 * hit, 0, -d * 0.18 * hit);
      set3(HD, 0.5 * hit, -d * 0.35 * hit, -d * 0.3 * hit);
      hand(side, 0.3 + 0.55 * hit, -0.4 + 0.98 * hit, 0.05);
      hand(1 - side, 0.3 - 0.68 * hit, -0.4 + 0.66 * hit, 0.5);
      both((i) => foot(i, 0.18, 0, 0));
    },
  };
  // the gun goes on the back for all of them
  for (const k in all) {
    const f = all[k];
    all[k] = (a, b) => {
      f(a, b);
      P[UP] = 2;
    };
  }
  return all;
}
