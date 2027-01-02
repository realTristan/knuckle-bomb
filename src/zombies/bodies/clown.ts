// The pie clown (tools/zombies/clown.js): carries a pie like a waiter, honks its own nose, then lets fly
const ease = (k) => {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
};
const mix = (a, b, k) => a + (b - a) * k;
const pieing = (z, c) => !c.dead && z.sk == 'pie' && z.sp > 0;
export default {
  kind: 'clown',
  build: {
    body: 'clown_body',
    skull: 'clown_head',
    jaw: 'clown_jaw',
    arm: 'clown_arm',
    armL: 'clown_armp',
    leg: 'clown_leg',
    legR: 'clown_legr',
    on: ['clown_hair'],
    neck: [1.1, 0.14],
    sh: [0.6, 0.9],
    legs: [1.05, 1, 1.05],
    vary: 0.08,
  },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') {
      return;
    }
    const walking = z.act == 'walk';
    // he waddles: the shoes do not let him do anything else
    if (walking || z.act == 'run') {
      P.roll += c.step * 0.09 * c.walk;
      P.hz -= c.step * 0.07 * c.walk;
      P.lL *= 0.8;
      P.lR *= 0.8;
    }
    if (walking) {
      P.lean = 0.02;
      P.aR = -1.05 + c.sway * 0.06;
      P.oR = -0.24;
      P.aL = -0.25 + c.step * 0.35 * c.walk;
      P.oL = 0.35;
      P.y += Math.max(0, Math.sin(c.v.ph * 2)) * 0.05 * c.walk;
    }
    if (!pieing(z, c)) {
      return;
    }
    const sp = z.sp,
      honk = ease(sp / 0.1) * (1 - ease((sp - 0.27) / 0.1)),
      wind = ease((sp - 0.3) / 0.22),
      go = ease((sp - 0.55) / 0.08),
      back = ease((sp - 0.8) / 0.2);
    // left hand to the nose, head up to meet it
    P.aL = mix(P.aL, -1.78, honk);
    P.oL = mix(P.oL, -0.5, honk);
    P.hx = mix(P.hx, -0.12, honk);
    const a = mix(mix(P.aR, -2.65, wind), -1.25, go);
    P.aR = mix(a, P.aR, back);
    P.oR = mix(P.oR, -0.4, wind * (1 - back));
    P.twist = (-0.55 * wind + 1.0 * go) * (1 - back);
    P.lean = mix(P.lean - 0.22 * wind + 0.6 * go, P.lean, back);
    P.aL = mix(P.aL, 0.5, go * (1 - back));
    P.jaw = mix(P.jaw, 0.6, wind * (1 - back));
  },
  extra(z, c) {
    const p = pieing(z, c),
      sp = p ? z.sp : 0;
    // the nose goes flat as it is squeezed, twice
    const squeeze = p && sp > 0.08 && sp < 0.28 ? Math.abs(Math.sin(((sp - 0.08) / 0.2) * Math.PI * 2)) : 0;
    c.piece(
      'clown_nose',
      c.joint(c.M, c.HEAD, 0, 0.43, 0.8, 0, 0, 0, 1 + squeeze * 0.45, 1 + squeeze * 0.45, 1 - squeeze * 0.5),
    );
    if ((p && sp >= 0.6) || (c.dead && z.sk == 'pie' && z.sp >= 0.6)) {
      return;
    }
    // level on the palm whatever the arm does, until it goes over his shoulder
    const tip = p ? ease((sp - 0.36) / 0.2) : 0;
    c.K.setRGB(1, 1, 1);
    c.joint(c.M, c.ARM, -0.02, -1.3 - tip * 0.12, 0.22, -c.P.aR - tip * 0.4, 0, -c.P.oR);
    c.piece('clown_pie', c.joint(c.M, c.M, 0, 0.08, 0.04, 0, 0, 0, 1));
  },
  parts: ['clown_nose', 'clown_pie'],
};
