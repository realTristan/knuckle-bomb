// Night Nurse (tools/zombies/nurse.js): her cap, her bag in the left hand, the syringe in the right. Healing she holds it
// up high and the crosses light
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
const build = { body: 'nurse_body', skull: 'nurse_head', jaw: 'a_jaw', arm: 'nurse_bagarm', armR: 'nurse_arm', leg: 'nurse_leg', legR: 'nurse_leg2', on: ['nurse_cap'], head: .94, sh: [.6, .9], arms: [.86, 1.02, .86], legs: [.94, 1, .94], vary: .1 };
const up = z => Math.min(1, z.sp * 5, (1 - z.sp) * 6 + .15);
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') return;
  if (z.act == 'walk') { P.aL = -.18 + c.sway * .04 - c.step * .16 * c.walk; P.aR = -.75 + c.step * .05 * c.walk; P.oL = .3; P.oR = -.3; P.lean = .1; P.hz = .12 + c.sway * .05; P.roll += c.step * .05 * c.walk; }
  if (z.sk == 'heal') {
    const k = ease(up(z));
    P.aR = lerp(P.aR, -2.95, k); P.oR = lerp(P.oR, -.5, k); P.aL = lerp(P.aL, -.5, k); P.oL = lerp(P.oL, .7, k);
    P.lean = lerp(P.lean, -.08, k); P.hx = lerp(P.hx, -.3, k); P.jaw = lerp(P.jaw, .55, k); P.y += Math.abs(Math.sin(c.t * 9)) * .07 * k; P.twist = .25 * k;
  }
}
function extra(z, c) {
  const P = c.P;
  // how the needle tips in the world: 0 straight up
  const k = !c.dead && z.sk == 'heal' ? ease(up(z)) : 0, tilt = z.act == 'swing' && !c.dead ? 1.7 : lerp(.42, -.12, k);
  c.K.setRGB(1, 1, 1);
  c.piece('nurse_syringe', c.joint(c.M, c.ARM, -.02, -1.16, .24, tilt - P.aR, 0, -P.oR * (1 - k * .4)));
  if (k < .2 || c.dead) return;
  // the cross on her cap, just proud of it, and a great one over the needle
  const beat = 1 + Math.sin(c.t * 15) * .12;
  c.joint(c.M, c.HEAD, 0, 1.16, .17, -.16, 0, 0);
  c.piece('nurse_glow', c.joint(c.M, c.M, 0, .22, .135, 0, 0, 0, .9 * beat, .9 * beat, 1));
  c.piece('nurse_glow', c.joint(c.M, c.ROOT, -.95, 3.55, .2, 0, 0, 0, 1.4 * k * beat));
}
export default { kind: 'nurse', build, pose, extra, parts: ['nurse_syringe', 'nurse_glow'] };
