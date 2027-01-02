// The pie clown (tools/zombies/clown.js): carries a pie like a waiter, honks its own nose, then lets fly
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const pieing = (z, c) => !c.dead && z.sk == 'pie' && z.sp > 0;
export default {
  kind: 'clown',
  build: { body: 'clown_body', skull: 'clown_head', jaw: 'clown_jaw', arm: 'clown_arm', armL: 'clown_armp', leg: 'clown_leg', legR: 'clown_legr', on: ['clown_hair'],
    neck: [1.1, .14], sh: [.6, .9], legs: [1.05, 1, 1.05], vary: .08 },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') return;
    const walking = z.act == 'walk';
    // he waddles: the shoes do not let him do anything else
    if (walking || z.act == 'run') { P.roll += c.step * .09 * c.walk; P.hz -= c.step * .07 * c.walk; P.lL *= .8; P.lR *= .8; }
    if (walking) { P.lean = .02; P.aR = -1.05 + c.sway * .06; P.oR = -.24; P.aL = -.25 + c.step * .35 * c.walk; P.oL = .35; P.y += Math.max(0, Math.sin(c.v.ph * 2)) * .05 * c.walk; }
    if (!pieing(z, c)) return;
    const sp = z.sp, honk = ease(sp / .1) * (1 - ease((sp - .27) / .1)), wind = ease((sp - .3) / .22), go = ease((sp - .55) / .08), back = ease((sp - .8) / .2);
    // left hand to the nose, head up to meet it
    P.aL = mix(P.aL, -1.78, honk); P.oL = mix(P.oL, -.5, honk); P.hx = mix(P.hx, -.12, honk);
    const a = mix(mix(P.aR, -2.65, wind), -1.25, go);
    P.aR = mix(a, P.aR, back); P.oR = mix(P.oR, -.4, wind * (1 - back));
    P.twist = (-.55 * wind + 1.0 * go) * (1 - back);
    P.lean = mix(P.lean - .22 * wind + .6 * go, P.lean, back); P.aL = mix(P.aL, .5, go * (1 - back));
    P.jaw = mix(P.jaw, .6, wind * (1 - back));
  },
  extra(z, c) {
    const p = pieing(z, c), sp = p ? z.sp : 0;
    // the nose goes flat as it is squeezed, twice
    const squeeze = p && sp > .08 && sp < .28 ? Math.abs(Math.sin((sp - .08) / .2 * Math.PI * 2)) : 0;
    c.piece('clown_nose', c.joint(c.M, c.HEAD, 0, .43, .8, 0, 0, 0, 1 + squeeze * .45, 1 + squeeze * .45, 1 - squeeze * .5));
    if (p && sp >= .6 || c.dead && z.sk == 'pie' && z.sp >= .6) return;
    // level on the palm whatever the arm does, until it goes over his shoulder
    const tip = p ? ease((sp - .36) / .2) : 0;
    c.K.setRGB(1, 1, 1);
    c.joint(c.M, c.ARM, -.02, -1.3 - tip * .12, .22, -c.P.aR - tip * .4, 0, -c.P.oR);
    c.piece('clown_pie', c.joint(c.M, c.M, 0, .08, .04, 0, 0, 0, 1));
  },
  parts: ['clown_nose', 'clown_pie'],
};
