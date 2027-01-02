// The Bride (tools/zombies/bride.js). When she wails (bosses.js) she throws her head back and her arms up
const ease = (k) => k * k * (3 - 2 * k);
export default {
  kind: 'bride',
  build: {
    body: 'bride_body',
    skull: 'bride_head',
    jaw: 'bride_jaw',
    arm: 'bride_arm',
    armL: 'bride_arm2',
    leg: 'bride_leg',
    legR: 'bride_leg2',
    tall: 3.4,
    neck: [1.1, 0.1],
    sh: [0.56, 0.92],
    stance: 0.03,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    if (z.act == 'walk') {
      P.aL = -0.62 + c.sway * 0.06;
      P.aR = -1.15 + c.sway * 0.14 - c.step * 0.1 * c.walk;
      P.oL = 0.22;
      P.oR = -0.42;
      P.lean = 0.08;
      P.hz = 0.12 + c.sway * 0.1;
    }
    if (z.sk == 'wail' && z.sp > 0) {
      const k = ease(Math.min(1, z.sp * 3)) * Math.min(1, (1 - z.sp) * 6),
        q = Math.sin(c.t * 34) * 0.05;
      P.lean += (-0.24 - P.lean) * k;
      P.hx += (-0.55 - P.hx) * k;
      P.jaw += (0.85 - P.jaw) * k;
      P.hz += q * 2 * k;
      P.aL += (-2.5 + q - P.aL) * k;
      P.aR += (-2.5 - q - P.aR) * k;
      P.oL += (0.75 - P.oL) * k;
      P.oR += (-0.75 - P.oR) * k;
    }
  },
};
