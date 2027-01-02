// Roof Rat (tools/zombies/jumper.js). z.sk 'perch': squats like a gargoyle. 'leap': a deep crouch below z.sp .3, then
// stretched out in the air with the claws first
const LEGS = ['legL', 'legR'], NONE = [];
const ease = k => k * k * (3 - 2 * k), clamp = k => Math.max(0, Math.min(1, k)), mix = (a, b, k) => a + (b - a) * k;
const folded = z => z.sk == 'perch' || z.sk == 'leap' && z.sp < .3;
export default {
  kind: 'jumper',
  build: { body: 'jumper_body', skull: 'jumper_head', jaw: null, arm: 'jumper_arm', leg: 'jumper_leg', legR: 'jumper_leg2', hip: 1.1, neck: [.94, .14], sh: [.55, .84], arms: [1, 1.06, 1], legs: [1.05, 1.16, 1.05], stance: .08, lean: .16, hx: -.04,
    off: z => folded(z) && z.alive ? LEGS : NONE },
  pose(z, P, c) {
    if (c.dead) return;
    // it bounces on its springs
    if (!z.sk && (z.act == 'walk' || z.act == 'run')) { P.y += Math.abs(Math.sin(c.v.ph)) * .14 * c.walk; P.hz *= .5; }
    if (z.sk == 'perch') {
      const look = Math.sin(c.t * 2.1 + z.seed % 7);
      P.y = -.62 + Math.sin(c.t * 3) * .02; P.lean = .5; P.roll = P.twist = 0; P.hx = -.16; P.hz = look * .12; P.aL = P.aR = -.62; P.oL = .42; P.oR = -.42; P.lL = P.lR = 0; P.jaw = .2;
    } else if (z.sk == 'leap') {
      if (z.sp < .3) {
        const k = ease(clamp(z.sp / .2));
        P.y = -.66 * k + Math.sin(c.t * 38) * .02 * k; P.lean = mix(.16, .85, k); P.roll = P.twist = 0; P.hx = -.4 * k; P.aL = P.aR = mix(-.3, .75, k); P.oL = .35; P.oR = -.35; P.lL = P.lR = 0; P.jaw = .5;
      } else {
        const k = ease(clamp((z.sp - .3) / .1)) * (1 - .6 * ease(clamp((z.sp - .88) / .12)));
        P.y = 0; P.lean = mix(.5, 1.18, k); P.roll = P.twist = 0; P.hx = -.62 * k; P.hz = 0; P.aL = P.aR = -1.25 * k - .25; P.oL = .3 * k; P.oR = -.3 * k; P.lL = 1.2 * k; P.lR = .9 * k; P.jaw = .85;
      }
    }
  },
  extra(z, c) {
    const low = folded(z), wag = Math.sin(c.t * (z.sk ? 2.5 : 5) + z.seed % 9);
    c.piece('jumper_tail', c.joint(c.M, c.TORSO, 0, .22, -.2, z.sk == 'leap' && z.sp > .3 ? -1.1 : -c.P.lean * (low ? .9 : .5), wag * .3, 0));
    if (low && !c.dead) for (const side of [1, -1]) c.piece(side > 0 ? 'jumper_bent' : 'jumper_bent2', c.joint(c.M, c.ROOT, side * .3, 1.1 + 0, 0, 0, side * .42, 0, 1.05, 1.16, 1.05));
  },
  parts: ['jumper_tail', 'jumper_bent', 'jumper_bent2'],
};
