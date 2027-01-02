// Mall Cop (tools/zombies/guard.js). z.sk 'taze': he aims down his arm, the prongs spark, and at .8 it goes off
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
export default {
  kind: 'guard',
  build: {
    body: 'guard_body',
    skull: 'guard_head',
    jaw: 'guard_jaw',
    arm: 'guard_arm',
    armR: 'guard_tazearm',
    leg: 'guard_leg2',
    legR: 'guard_leg',
    neck: [1.06, 0.16],
    sh: [0.66, 0.9],
    legs: [1.12, 1, 1.12],
    stance: 0.09,
    tall: 3,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // he struts, belly first, donut held out
    if (z.act == 'walk') {
      P.lean -= 0.16;
      P.hx += 0.08;
      P.aL = -0.75;
      P.oL = 0.4;
      P.aR = -0.35 + c.step * 0.25 * c.walk;
      P.oR = -0.3;
      P.roll += c.step * 0.06 * c.walk;
    }
    if (z.sk == 'taze') {
      const up = ease(z.sp / 0.3),
        shot = z.sp > 0.8 ? 1 - ease((z.sp - 0.8) / 0.2) : 0,
        go = (a, b) => a + (b - a) * up;
      P.aR = go(P.aR, -1.55 - shot * 0.3);
      P.oR = go(P.oR, 0.02);
      P.aL = go(P.aL, -0.35);
      P.oL = go(P.oL, 0.6);
      P.lean = go(P.lean, -0.06 - shot * 0.2);
      P.twist = go(P.twist, 0.16);
      P.lL = go(P.lL, -0.2);
      P.lR = go(P.lR, 0.26);
      P.hx = go(P.hx, 0.06 - shot * 0.25);
      P.hz *= 1 - up;
      P.jaw = go(P.jaw, 0.15 + shot * 0.6);
      P.roll += Math.sin(c.t * 60) * 0.03 * shot;
    }
  },
  extra(z, c) {
    if (c.dead || z.sk != 'taze' || z.sp < 0.15) {
      return;
    }
    // little spits while he aims, the whole arc when it fires
    const fired = z.sp >= 0.8,
      beat = Math.floor(c.t * 18);
    if (!fired && (beat + z.seed) % 3 == 0) {
      return;
    }
    const s = fired ? 1.5 : 0.45 + z.sp * 0.45;
    c.K.setRGB(1, 1, 1);
    c.piece(
      'guard_zap',
      c.joint(c.M, c.ARM, 0, -1.75, 0.18, 0, beat * 2.4, 0, s, fired ? 2.6 : s * (beat % 2 ? 1 : 0.8), s),
    );
  },
  parts: ['guard_zap'],
};
