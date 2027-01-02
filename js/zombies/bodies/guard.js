// Mall Cop (tools/zombies/guard.js). z.sk 'taze': he aims down his arm, the prongs spark, and at .8 it goes off
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export default {
  kind: 'guard',
  build: { body: 'guard_body', skull: 'guard_head', jaw: 'guard_jaw', arm: 'guard_arm', armR: 'guard_tazearm', leg: 'guard_leg2', legR: 'guard_leg', neck: [1.06, .16], sh: [.66, .9], legs: [1.12, 1, 1.12], stance: .09, tall: 3 },
  pose(z, P, c) {
    if (c.dead) return;
    // he struts, belly first, donut held out
    if (z.act == 'walk') { P.lean -= .16; P.hx += .08; P.aL = -.75; P.oL = .4; P.aR = -.35 + c.step * .25 * c.walk; P.oR = -.3; P.roll += c.step * .06 * c.walk; }
    if (z.sk == 'taze') {
      const up = ease(z.sp / .3), shot = z.sp > .8 ? 1 - ease((z.sp - .8) / .2) : 0, go = (a, b) => a + (b - a) * up;
      P.aR = go(P.aR, -1.55 - shot * .3); P.oR = go(P.oR, .02); P.aL = go(P.aL, -.35); P.oL = go(P.oL, .6); P.lean = go(P.lean, -.06 - shot * .2); P.twist = go(P.twist, .16);
      P.lL = go(P.lL, -.2); P.lR = go(P.lR, .26); P.hx = go(P.hx, .06 - shot * .25); P.hz *= 1 - up; P.jaw = go(P.jaw, .15 + shot * .6);
      P.roll += Math.sin(c.t * 60) * .03 * shot;
    }
  },
  extra(z, c) {
    if (c.dead || z.sk != 'taze' || z.sp < .15) return;
    // little spits while he aims, the whole arc when it fires
    const fired = z.sp >= .8, beat = Math.floor(c.t * 18);
    if (!fired && (beat + z.seed) % 3 == 0) return;
    const s = fired ? 1.5 : .45 + z.sp * .45;
    c.K.setRGB(1, 1, 1);
    c.piece('guard_zap', c.joint(c.M, c.ARM, 0, -1.75, .18, 0, beat * 2.4, 0, s, fired ? 2.6 : s * (beat % 2 ? 1 : .8), s));
  },
  parts: ['guard_zap'],
};
