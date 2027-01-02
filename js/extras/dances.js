// The victory dances you earn, as poses for anim.js. b counts beats. It hands over what its own poses are made with.
const { sin, cos, abs, max, floor, PI } = Math;
export function dancePoses({ P, HP, HR, CR, HD, UP, hand, foot, set3 }) {
  const both = f => { f(0); f(1); };
  const all = {
    // one stiff pose after the other
    robot(a, b) {
      const k = floor(b * 2) & 3, turn = [.5, 0, -.5, 0][k];
      set3(HP, 0, -.08 - (k & 1) * .06, 0);
      set3(HR, 0, turn * .6, 0);
      set3(CR, 0, turn * .4, 0);
      set3(HD, 0, -turn, k == 1 ? .2 : k == 3 ? -.2 : 0);
      const H = [[.2, -.05, .82], [.72, .5, .1], [.3, -.6, .15], [.8, 0, .2]];
      both(i => { const h = H[(k + i * 2) & 3]; hand(i, h[0], h[1], h[2]); foot(i, .1, 0, i == (k >> 1) ? .14 : -.06); });
    },
    chicken(a, b) {
      const flap = abs(sin(b * PI * 2)), s = sin(b * PI), peck = max(0, sin(b * PI * .5)) * abs(sin(b * PI * 4));
      set3(HP, s * .08, -.22 + flap * .06, -.1);
      set3(HR, .22, s * .25, 0);
      set3(CR, .18 + peck * .15, -s * .2, 0);
      set3(HD, -.1 + peck * .55, s * .35, s * .12);
      both(i => { hand(i, .3 + flap * .4, -.36 + flap * .3, -.04); foot(i, .08, max(0, i ? s : -s) * .3, (i ? s : -s) * .18, .3); });
    },
    // sitting on nothing, kicking
    kicks(a, b) {
      const s = sin(b * PI), hop = abs(s);
      set3(HP, 0, -.46 + hop * .14, -.12);
      set3(HR, -.1, 0, s * .06);
      set3(CR, .06, 0, 0);
      set3(HD, -.05, s * .2, -s * .12);
      both(i => {
        const k = max(0, i ? s : -s);
        hand(i, -.18, -.08 + (i ? .07 : -.05), .56);
        foot(i, .14, k * .42, k * .8, -k * .6);
      });
    },
    lasso(a, b) {
      const q = b * PI * 2, g = abs(sin(b * PI));
      set3(HP, 0, -.24 + g * .18, sin(q) * .06);
      set3(HR, sin(q) * .1, .25, 0);
      set3(CR, -.04, -.15, sin(q) * .08);
      set3(HD, -.12, -.1, sin(q) * .14);
      hand(1, .28 + cos(q) * .32, .84, .1 + sin(q) * .34);
      hand(0, -.14, -.24 + g * .08, .56);
      both(i => foot(i, .24, g * .12, i ? .16 : -.16, .2));
    },
    // one long chord on the knees every other bar
    guitar(a, b) {
      const strum = sin(b * PI * 4), bang = abs(sin(b * PI)), low = b % 8 > 6 ? 1 : 0;
      set3(HP, 0, -.1 - low * .32, 0);
      set3(HR, -.1 - low * .12, -.35, 0);
      set3(CR, -.18 - low * .16, -.1, .1);
      set3(HD, low ? -.4 : .05 + bang * .35, .25, 0);
      hand(1, .6, -.04 + sin(b * PI * .5) * .06, .36);
      hand(0, -.24, -.42 + strum * .13, .46);
      foot(0, .2, 0, -.18, 0);
      foot(1, .18, low ? 0 : bang * .1, .26, bang * -.3);
    },
    windmill(a, b) {
      const q = b * PI, s = sin(q);
      set3(HP, s * .14, -.14, 0);
      set3(HR, .08, s * .35, -s * .08);
      set3(CR, .06, s * .3, cos(q) * .16);
      set3(HD, -.06, -s * .3, -cos(q) * .14);
      both(i => { const p = q + i * PI; hand(i, .3, sin(p) * .78, cos(p) * .6); foot(i, .24, 0, 0); });
    },
    // one hand behind the head, the other one goes tsk tsk all the way round and then runs back
    sprinkler(a, b) {
      const t = b % 4, k = t < 3 ? floor(t * 4) / 12 : 1 - (t - 3), yaw = -.7 + k * 1.4, g = abs(sin(b * PI * 2));
      set3(HP, 0, -.14 - g * .06, 0);
      set3(HR, 0, yaw * .5, 0);
      set3(CR, .04, yaw * .6, 0);
      set3(HD, -.05, yaw, .1);
      hand(0, .16, .34, -.08);
      hand(1, .3, .06 + g * .05, .82);
      both(i => foot(i, .2, 0, i ? .1 : -.1));
    },
    // not a dance: how the Blackout and Wrath of the gods entrances land
    kneel() {
      set3(HP, 0, -.6, 0);
      set3(HR, .18, 0, 0);
      set3(CR, .42, -.12, 0);
      set3(HD, .3, .1, 0);
      hand(0, .1, -.78, .42);
      hand(1, .22, -.42, .36);
      foot(0, .14, .1, -.58, 1.2);
      foot(1, .2, 0, .44, 0);
    },
    dab(a, b) {
      const side = floor(b / 2) & 1, d = side ? 1 : -1, hit = b % 2 < .35 ? b % 2 / .35 : 1, g = abs(sin(b * PI));
      set3(HP, d * .12 * hit, -.16 + g * .05, 0);
      set3(HR, .05, -d * .3, -d * .14 * hit);
      set3(CR, .14 * hit, 0, -d * .18 * hit);
      set3(HD, .5 * hit, -d * .35 * hit, -d * .3 * hit);
      hand(side, .3 + .55 * hit, -.4 + .98 * hit, .05);
      hand(1 - side, .3 - .68 * hit, -.4 + .66 * hit, .5);
      both(i => foot(i, .18, 0, 0));
    },
  };
  // the gun goes on the back for all of them
  for (const k in all) { const f = all[k]; all[k] = (a, b) => { f(a, b); P[UP] = 2; }; }
  return all;
}
