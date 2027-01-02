// Doctor Saw (tools/zombies/surgeon.js): the saw goes up and saws, the tube whirls over his head and then he hauls on it
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
const build = { body: 'surgeon_body', skull: 'surgeon_head', jaw: null, arm: 'surgeon_arm', armR: 'surgeon_armR', leg: 'surgeon_leg', legR: 'surgeon_leg2', head: .96, sh: [.62, .9], arms: [.96, 1.02, .96], vary: .1 };
// where the pull lets go of the swing (moves.js)
const CAST = .6 / 2.1;
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') return;
  if (z.act == 'walk') { P.aR = -.95 + c.step * .08 * c.walk + c.sway * .05; P.oR = -.36; P.aL = -.28 - c.step * .18 * c.walk; P.oL = .42; P.lean = .16; }
  if (z.sk == 'pull') {
    const a = z.sp * 2.1, haul = ease(clamp((z.sp - CAST) / .1, 0, 1)), q = Math.sin(c.t * 26) * .06;
    // overhead and round, then both feet in and lean back
    P.aL = lerp(-2.75 + Math.sin(a * 15) * .25, -1.45 + q, haul); P.oL = lerp(.45 + Math.cos(a * 15) * .3, -.2, haul);
    P.aR = lerp(-.6, -1.05 - q, haul); P.oR = lerp(-.6, -.3, haul);
    P.lean = lerp(-.05, -.34 + q, haul); P.hx = lerp(-.2, .12, haul); P.lL = lerp(0, -.75, haul); P.lR = lerp(0, .25, haul); P.y -= .12 * haul; P.twist = lerp(Math.sin(a * 15) * .2, 0, haul);
  } else if (z.act == 'swing') {
    // sawing: the arm out in front, to and fro
    const k = clamp((c.now - z.actT) / .8, 0, 1), on = Math.min(1, k * 5, (1 - k) * 4), q = Math.sin(k * 31);
    P.aR = lerp(P.aR, -1.25 + q * .5, on); P.oR = lerp(P.oR, .1, on); P.aL = lerp(P.aL, -.5, on); P.lean = lerp(.14, .3 + q * .1, on); P.twist = q * .22 * on; P.jaw = .5 * on;
  }
}
function extra(z, c) {
  const P = c.P, pull = !c.dead && z.sk == 'pull';
  c.K.setRGB(1, 1, 1);
  // how the blade points in the world: 0 level and forward, less is up
  const tilt = z.act == 'swing' && !c.dead ? .1 : -.12;
  c.piece('surgeon_saw', c.joint(c.M, c.ARM, 0, -1.14, .2, tilt - P.aR, 0, -P.oR));
  if (!pull) return;
  // his left fist, where the tube runs from
  c.joint(c.M, c.TORSO, .62, .9, 0, P.aL - P.lean, 0, P.oL, .96, 1.02, .96);
  const hx = c.M.elements;
  const x = hx[0] * 0 + hx[4] * -1.14 + hx[8] * .22 + hx[12], y = hx[1] * 0 + hx[5] * -1.14 + hx[9] * .22 + hx[13], w = hx[2] * 0 + hx[6] * -1.14 + hx[10] * .22 + hx[14];
  c.S.set(x, y, w);
  // its turn is the zombie's own, so it stays level however the arm goes
  const root = c.joint(c.M, c.ROOT, 0, 0, 0, 0, 0, 0).clone().setPosition(c.S), a = z.sp * 2.1;
  if (z.sp < CAST) c.piece('surgeon_lasso', c.joint(c.M, root, 0, .12, 0, Math.sin(a * 15) * .18, a * 15, Math.cos(a * 15) * .18));
  else c.piece('surgeon_line', c.joint(c.M, root, 0, 0, 0, .04 + Math.sin(c.t * 30) * .02, -.08, 0, 1, 1, clamp((z.sp - CAST) * 9, .2, 1)));
}
export default { kind: 'surgeon', build, pose, extra, parts: ['surgeon_saw', 'surgeon_lasso', 'surgeon_line'] };
