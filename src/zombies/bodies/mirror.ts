// The Mirror (tools/zombies/mirror.js). While it holds your gun against you (bosses.js) it takes aim with its arms
export default {
  kind: 'mirror',
  build: {
    body: 'mirror_body',
    skull: 'mirror_head',
    jaw: null,
    arm: 'mirror_arm',
    leg: 'mirror_leg',
    tall: 3.7,
    neck: [1.24, 0.08],
    sh: [0.72, 1.02],
    hip: 1.0,
    legs: [1.15, 1.05, 1.15],
    stance: 0.08,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // stands very straight and struts, fingers spread
    if (z.act == 'walk') {
      P.lean = 0.06;
      P.hx = -0.02;
      P.hz = c.sway * 0.09;
      P.aL = -0.12 + c.step * 0.25 * c.walk;
      P.aR = -0.12 - c.step * 0.25 * c.walk;
      P.oL = 0.42;
      P.oR = -0.42;
    }
    if (z.sk == 'copy' && z.sp > 0) {
      const k = Math.min(1, z.sp * 6) * Math.min(1, (1 - z.sp) * 10 + 0.25);
      P.lean += (0.04 - P.lean) * k;
      P.aR += (-1.5 - P.aR) * k;
      P.aL += (-1.25 - P.aL) * k;
      P.oL += (-0.12 - P.oL) * k;
      P.oR += (0.12 - P.oR) * k;
      P.hz += 0.16 * k;
    }
  },
};
