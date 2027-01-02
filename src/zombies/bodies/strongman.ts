// The strongman (tools/zombies/strongman.js): struts with his arms held off his sides, lifts one of his own and hurls him
const ease = (k) => {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
};
const mix = (a, b, k) => a + (b - a) * k;
export default {
  kind: 'strongman',
  build: {
    body: 'strongman_body',
    skull: 'strongman_head',
    jaw: 'a_jaw',
    arm: 'strongman_arm',
    leg: 'strongman_leg',
    legR: 'strongman_legr',
    on: ['strongman_tache'],
    head: 0.84,
    neck: [1.34, 0.22],
    sh: [0.92, 1.06],
    hip: 0.72,
    legs: [1, 0.77, 1],
    stance: 0.1,
    out: 0.26,
    tall: 3,
    vary: 0.1,
  },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') {
      return;
    }
    if (z.act == 'walk') {
      // chest out, little quick steps
      P.lean = -0.02;
      P.hx += 0.06;
      P.lL *= 1.25;
      P.lR *= 1.25;
      P.roll += c.step * 0.05 * c.walk;
      P.aL = -0.12 - c.step * 0.22 * c.walk;
      P.aR = -0.12 + c.step * 0.22 * c.walk;
    } else if (z.act == 'run') {
      P.lean = 0.32;
      P.hx = -0.28;
      P.lL *= 1.2;
      P.lR *= 1.2;
      P.oL = 0.45;
      P.oR = -0.45;
    }
    if (z.sk != 'hoist' || !(z.sp > 0)) {
      return;
    }
    const sp = z.sp,
      up = ease(sp / 0.18),
      go = ease((sp - 0.76) / 0.08),
      back = ease((sp - 0.9) / 0.1),
      shake = Math.sin(c.t * 26) * 0.035 * up * (1 - go);
    const a = mix(mix(P.aL, -3.02, up), -1.15, go);
    P.aL = mix(a + shake, P.aL, back);
    P.aR = mix(a - shake, P.aR, back);
    P.oL = mix(mix(P.oL, 0.17, up), 0.22, go);
    P.oR = -P.oL;
    P.lean = mix(mix(mix(P.lean, -0.08, up), 0.62, go), 0.14, back);
    P.roll += shake;
    P.hx = mix(mix(P.hx, 0.05, up), -0.35, go);
    P.jaw = mix(P.jaw, 0.6, up * (1 - back));
    P.lL = P.lR = 0;
    P.y -= 0.1 * up * (1 - go);
  },
};
