// Head Doctor, the hospital's boss (tools/zombies/doctor.js): the drip tank on its back, and what its hands do
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = (k) => k * k * (3 - 2 * k),
  lerp = (a, b, k) => a + (b - a) * k;
const build = {
  body: 'doctor_body',
  skull: 'doctor_head',
  jaw: 'a_jaw',
  arm: 'doctor_arm',
  leg: 'doctor_leg',
  tall: 2.9,
  head: 0.98,
  neck: [0.95, 0.2],
  sh: [0.68, 0.9],
  hip: 0.7,
  arms: [1.04, 1.02, 1.04],
  legs: [1.02, 0.74, 1.05],
  wide: [1.06, 0.98, 1],
  stance: 0.1,
  vary: 0.08,
};
// how far into a move: 0..1, and back to 0 at its end
const held = (z, k) => Math.min(1, z.sp * k, (1 - z.sp) * k);
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') {
    return;
  }
  if (z.act == 'walk') {
    P.lean = 0.16;
    P.aL = -0.5 + c.step * 0.15 * c.walk;
    P.aR = -0.42 - c.step * 0.15 * c.walk;
    P.oL = 0.34;
    P.oR = -0.34;
    P.hz = c.sway * 0.05;
    P.hx = -0.04;
  }
  if (z.sk == 'needle') {
    // wind up behind the ear, then fling
    const up = ease(clamp(z.sp / 0.45, 0, 1)),
      go = ease(clamp((z.sp - 0.55) / 0.12, 0, 1)),
      back = ease(clamp((z.sp - 0.8) / 0.2, 0, 1));
    P.aR = lerp(lerp(lerp(P.aR, -2.9, up), -1.0, go), P.aR, back);
    P.oR = lerp(-0.34, -0.62, up * (1 - go));
    P.aL = lerp(P.aL, -1.3, up * (1 - back));
    P.oL = lerp(0.34, 0.75, up * (1 - back));
    P.lean = 0.22 + (-0.28 * up + 0.65 * go) * (1 - back);
    P.jaw = 0.6 * up * (1 - back);
  } else if (z.sk == 'inject') {
    const k = ease(held(z, 7)),
      beat = Math.sin(c.t * 10) * 0.06;
    P.aR = lerp(P.aR, -0.1, k);
    P.oR = lerp(P.oR, -1.12 + Math.sin(c.t * 10) * 0.09, k);
    P.aL = lerp(P.aL, -0.35, k);
    P.oL = lerp(P.oL, 1.1, k);
    P.lean = lerp(P.lean, -0.08 + beat, k);
    P.hz = lerp(P.hz, 0.42, k);
    P.hx = lerp(P.hx, -0.3 + beat, k);
    P.jaw = lerp(P.jaw, 0.65, k);
    P.lL = -0.2 * k;
    P.lR = 0.2 * k;
  } else if (z.sk == 'summon') {
    const k = ease(held(z, 6)),
      wave = Math.sin(c.t * 9) * 0.22;
    P.aL = lerp(P.aL, -2.85 + wave, k);
    P.oL = lerp(P.oL, 0.5, k);
    P.aR = lerp(P.aR, -0.9, k);
    P.lean = lerp(P.lean, 0.04, k);
    P.jaw = lerp(P.jaw, 0.7, k);
  }
}
function extra(z, c) {
  const P = c.P,
    sk = c.dead ? '' : z.sk,
    burst = z.off & 1;
  const pulse = sk == 'inject' ? 0.06 + Math.sin(c.t * 16) * 0.05 : Math.sin(c.t * 2.4) * 0.012;
  c.K.setRGB(1, 1, 1);
  if (sk == 'inject') {
    c.K.setScalar(1.25 + Math.sin(c.t * 16) * 0.35);
  }
  c.piece(
    burst ? 'doctor_burst' : 'doctor_tank',
    c.joint(c.M, c.TORSO, 0, 0, 0, 0, 0, 0, 1 + pulse, 1 + pulse * 0.4, 1 + pulse),
  );
  c.K.setRGB(1, 1, 1);
  // what is in its right hand: a syringe to jab itself with, or three to throw
  const name = (() => {
    if (sk == 'inject') {
      return 'doctor_syringe';
    }
    return sk == 'needle' && z.sp < 0.6 ? 'doctor_fan' : '';
  })();
  if (name) {
    // jabbing: the arm straight out and the needle back into its own neck. Throwing: fanned out above the fist
    const jab = sk == 'inject';
    c.piece(name, c.joint(c.M, c.ARM, 0, -1.13, 0.2, jab ? 0 : 0.35 - P.aR, 0, jab ? -0.12 : -P.oR));
  }
}
export default {
  kind: 'doctor',
  build,
  pose,
  extra,
  parts: ['doctor_tank', 'doctor_burst', 'doctor_syringe', 'doctor_fan'],
};
