// Head Doctor, the hospital's boss (tools/zombies/doctor.js): the drip tank on its back, and what its hands do
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
const build = { body: 'doctor_body', skull: 'doctor_head', jaw: 'a_jaw', arm: 'doctor_arm', leg: 'doctor_leg', tall: 2.9, head: .98, neck: [.95, .2], sh: [.68, .9], hip: .7,
  arms: [1.04, 1.02, 1.04], legs: [1.02, .74, 1.05], wide: [1.06, .98, 1], stance: .1, vary: .08 };
// how far into a move: 0..1, and back to 0 at its end
const held = (z, k) => Math.min(1, z.sp * k, (1 - z.sp) * k);
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') return;
  if (z.act == 'walk') { P.lean = .16; P.aL = -.5 + c.step * .15 * c.walk; P.aR = -.42 - c.step * .15 * c.walk; P.oL = .34; P.oR = -.34; P.hz = c.sway * .05; P.hx = -.04; }
  if (z.sk == 'needle') {
    // wind up behind the ear, then fling
    const up = ease(clamp(z.sp / .45, 0, 1)), go = ease(clamp((z.sp - .55) / .12, 0, 1)), back = ease(clamp((z.sp - .8) / .2, 0, 1));
    P.aR = lerp(lerp(lerp(P.aR, -2.9, up), -1.0, go), P.aR, back); P.oR = lerp(-.34, -.62, up * (1 - go));
    P.aL = lerp(P.aL, -1.3, up * (1 - back)); P.oL = lerp(.34, .75, up * (1 - back)); P.lean = .22 + (-.28 * up + .65 * go) * (1 - back); P.jaw = .6 * up * (1 - back);
  } else if (z.sk == 'inject') {
    const k = ease(held(z, 7)), beat = Math.sin(c.t * 10) * .06;
    P.aR = lerp(P.aR, -.1, k); P.oR = lerp(P.oR, -1.12 + Math.sin(c.t * 10) * .09, k); P.aL = lerp(P.aL, -.35, k); P.oL = lerp(P.oL, 1.1, k);
    P.lean = lerp(P.lean, -.08 + beat, k); P.hz = lerp(P.hz, .42, k); P.hx = lerp(P.hx, -.3 + beat, k); P.jaw = lerp(P.jaw, .65, k); P.lL = -.2 * k; P.lR = .2 * k;
  } else if (z.sk == 'summon') {
    const k = ease(held(z, 6)), wave = Math.sin(c.t * 9) * .22;
    P.aL = lerp(P.aL, -2.85 + wave, k); P.oL = lerp(P.oL, .5, k); P.aR = lerp(P.aR, -.9, k); P.lean = lerp(P.lean, .04, k); P.jaw = lerp(P.jaw, .7, k);
  }
}
function extra(z, c) {
  const P = c.P, sk = c.dead ? '' : z.sk, burst = z.off & 1;
  const pulse = sk == 'inject' ? .06 + Math.sin(c.t * 16) * .05 : Math.sin(c.t * 2.4) * .012;
  c.K.setRGB(1, 1, 1);
  if (sk == 'inject') c.K.setScalar(1.25 + Math.sin(c.t * 16) * .35);
  c.piece(burst ? 'doctor_burst' : 'doctor_tank', c.joint(c.M, c.TORSO, 0, 0, 0, 0, 0, 0, 1 + pulse, 1 + pulse * .4, 1 + pulse));
  c.K.setRGB(1, 1, 1);
  // what is in its right hand: a syringe to jab itself with, or three to throw
  const name = sk == 'inject' ? 'doctor_syringe' : sk == 'needle' && z.sp < .6 ? 'doctor_fan' : '';
  if (name) {
    // jabbing: the arm straight out and the needle back into its own neck. Throwing: fanned out above the fist
    const jab = sk == 'inject';
    c.piece(name, c.joint(c.M, c.ARM, 0, -1.13, .2, jab ? 0 : .35 - P.aR, 0, jab ? -.12 : -P.oR));
  }
}
export default { kind: 'doctor', build, pose, extra, parts: ['doctor_tank', 'doctor_burst', 'doctor_syringe', 'doctor_fan'] };
