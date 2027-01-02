// Short Fuse (tools/zombies/bomber.js): the bundle rides on its back, the stick in its right hand until it is thrown
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => x * x * (3 - 2 * x),
  lerp = (a, b, k) => a + (b - a) * k;
export default {
  kind: 'bomber',
  build: {
    body: 'bomber_body',
    skull: 'bomber_head',
    jaw: 'a_jaw',
    arm: 'bomber_arm',
    leg: 'bomber_leg',
    on: ['bomber_goggles'],
    tall: 3,
    neck: [1.02, 0.14],
    sh: [0.64, 0.84],
    arms: [1, 0.94, 1],
    hip: 0.88,
    legs: [1.18, 0.92, 1.12],
    vary: 0.14,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // it holds the lit one well away from itself
    if (z.act == 'walk') {
      P.aR = -0.75 + Math.sin(c.v.ph) * 0.1;
      P.oR = -0.55;
      P.jaw = 0.24 + Math.max(0, Math.sin(c.t * 3 + (z.seed % 7))) * 0.16;
    }
    if (z.sk == 'throw') {
      const sp = z.sp,
        wind = ease(clamp(sp / 0.45)),
        go = ease(clamp((sp - 0.5) / 0.12)),
        back = ease(clamp((sp - 0.74) / 0.26));
      P.aR = lerp(lerp(lerp(-0.75, -3.5, wind), -1.15, go), -0.75, back);
      P.oR = lerp(-0.55, -1.05, wind * (1 - go) * (1 - back));
      P.aL = lerp(-0.2, -1.35, wind * (1 - go)) * (1 - back) + -0.2 * back;
      P.twist = (-0.55 * wind * (1 - go) + 0.45 * go) * (1 - back);
      P.lean = 0.14 - 0.34 * wind * (1 - go) + 0.45 * go * (1 - back);
      P.jaw = 0.6 * wind * (1 - back);
      P.hx -= 0.15 * wind * (1 - back);
    }
  },
  extra(z, c) {
    const jolt = 1 + Math.sin(c.t * 31 + (z.seed % 7)) * 0.012;
    c.piece('bomber_bundle', c.joint(c.M, c.TORSO, 0, 0, -0.5, 0, 0, 0, 1, jolt, 1));
    // c.ARM is the right one
    if (!(z.sk == 'throw' && z.sp >= 0.6)) {
      c.piece('bomber_stick', c.ARM);
    }
  },
  parts: ['bomber_bundle', 'bomber_stick'],
};
