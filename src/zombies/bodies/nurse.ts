// Night Nurse (tools/zombies/nurse.js): her cap, her bag in the left hand, the syringe in the right. Healing she holds it
// up high and the crosses light
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = (k) => k * k * (3 - 2 * k),
  lerp = (a, b, k) => a + (b - a) * k;
const build = {
  body: 'nurse_body',
  skull: 'nurse_head',
  jaw: 'a_jaw',
  arm: 'nurse_bagarm',
  armR: 'nurse_arm',
  leg: 'nurse_leg',
  legR: 'nurse_leg2',
  on: ['nurse_cap'],
  head: 0.94,
  sh: [0.6, 0.9],
  arms: [0.86, 1.02, 0.86],
  legs: [0.94, 1, 0.94],
  vary: 0.1,
};
const up = (z) => Math.min(1, z.sp * 5, (1 - z.sp) * 6 + 0.15);
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') {
    return;
  }
  if (z.act == 'walk') {
    P.aL = -0.18 + c.sway * 0.04 - c.step * 0.16 * c.walk;
    P.aR = -0.75 + c.step * 0.05 * c.walk;
    P.oL = 0.3;
    P.oR = -0.3;
    P.lean = 0.1;
    P.hz = 0.12 + c.sway * 0.05;
    P.roll += c.step * 0.05 * c.walk;
  }
  if (z.sk == 'heal') {
    const k = ease(up(z));
    P.aR = lerp(P.aR, -2.95, k);
    P.oR = lerp(P.oR, -0.5, k);
    P.aL = lerp(P.aL, -0.5, k);
    P.oL = lerp(P.oL, 0.7, k);
    P.lean = lerp(P.lean, -0.08, k);
    P.hx = lerp(P.hx, -0.3, k);
    P.jaw = lerp(P.jaw, 0.55, k);
    P.y += Math.abs(Math.sin(c.t * 9)) * 0.07 * k;
    P.twist = 0.25 * k;
  }
}
function extra(z, c) {
  const P = c.P;
  // how the needle tips in the world: 0 straight up
  const k = !c.dead && z.sk == 'heal' ? ease(up(z)) : 0,
    tilt = z.act == 'swing' && !c.dead ? 1.7 : lerp(0.42, -0.12, k);
  c.K.setRGB(1, 1, 1);
  c.piece('nurse_syringe', c.joint(c.M, c.ARM, -0.02, -1.16, 0.24, tilt - P.aR, 0, -P.oR * (1 - k * 0.4)));
  if (k < 0.2 || c.dead) {
    return;
  }
  // the cross on her cap, just proud of it, and a great one over the needle
  const beat = 1 + Math.sin(c.t * 15) * 0.12;
  c.joint(c.M, c.HEAD, 0, 1.16, 0.17, -0.16, 0, 0);
  c.piece('nurse_glow', c.joint(c.M, c.M, 0, 0.22, 0.135, 0, 0, 0, 0.9 * beat, 0.9 * beat, 1));
  c.piece('nurse_glow', c.joint(c.M, c.ROOT, -0.95, 3.55, 0.2, 0, 0, 0, 1.4 * k * beat));
}
export default { kind: 'nurse', build, pose, extra, parts: ['nurse_syringe', 'nurse_glow'] };
