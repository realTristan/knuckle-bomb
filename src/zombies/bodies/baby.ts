// The Abomination (tools/zombies/baby.js). To throw a car (bosses.js) it gets both arms over its head and brings them down
const ease = (k) => k * k * (3 - 2 * k),
  clamp = (k) => Math.max(0, Math.min(1, k));
export default {
  kind: 'baby',
  build: {
    body: 'baby_body',
    skull: 'baby_head',
    jaw: null,
    arm: 'baby_arm',
    armR: 'baby_arm2',
    leg: 'baby_leg',
    legR: 'baby_leg2',
    tall: 3.4,
    neck: [1.02, 0.14],
    sh: [0.8, 0.9],
    hip: 0.68,
    legs: [1.45, 0.72, 1.4],
    stance: 0.06,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // a toddle, arms held out
    if (z.act == 'walk') {
      P.aL = -0.75 - c.step * 0.3 * c.walk;
      P.aR = -0.9 + c.step * 0.3 * c.walk;
      P.oL = 0.5;
      P.oR = -0.5;
      P.roll += c.step * 0.08 * c.walk;
      P.lean = 0.08;
    }
    if (z.sk == 'heave' && z.sp > 0) {
      const up = ease(clamp(z.sp / 0.45)),
        go = ease(clamp((z.sp - 0.55) / 0.12)),
        back = ease(clamp((z.sp - 0.78) / 0.22));
      const a = (-0.9 + (-2.85 + 0.9) * up) * (1 - go) - 0.5 * go;
      P.aL = a + (P.aL - a) * back;
      P.aR = a + (P.aR - a) * back; // wide, clear of that head
      P.oL = 1.05 * (1 - back) + 0.3 * back;
      P.oR = -P.oL;
      P.lean = 0.08 + (-0.26 * up + 0.7 * go) * (1 - back);
      P.hx = -0.2 * up * (1 - back);
    }
  },
};
