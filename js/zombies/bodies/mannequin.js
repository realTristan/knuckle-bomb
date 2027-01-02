// Dummy (tools/zombies/mannequin.js). Watched, it stands like a window display (z.sk 'still'): hand on hip, the other held
// out. Moving it goes in jerks, a few stiff positions and nothing between them
const KEYS = ['aL', 'aR', 'oL', 'oR', 'lL', 'lR', 'lean', 'twist', 'roll', 'hx'];
export default {
  kind: 'mannequin',
  build: { body: 'mannequin_body', skull: 'mannequin_head', jaw: null, arm: 'mannequin_arm', leg: 'mannequin_leg2', legR: 'mannequin_leg', neck: [1.08, .1], sh: [.56, .92], arms: [1, 1.02, 1], stance: .03, vary: .08,
    off: z => (z.sk == 'still' ? ['armL', 'armR'] : []) },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') return;
    if (z.sk == 'still') {
      const s = z.seed % 2 ? 1 : -1;
      P.y = 0; P.lean = -.02; P.twist = .1; P.roll = .06; P.hx = -.05; P.hy = 0; P.hz = .3 * s; P.aL = P.aR = .02; P.oL = .05; P.oR = -.05; P.lL = -.24; P.lR = .06;
      c.v.hy = 0;
      return;
    }
    // stop motion: the step is cut into a few poses, and the head snaps from side to side
    const ph = Math.round(c.v.ph / .8) * .8, step = Math.sin(ph);
    if (z.act == 'walk') { P.lL = step * .55; P.lR = -step * .55; P.aL = -.3 - step * .5; P.aR = -.3 + step * .5; P.y = Math.abs(Math.cos(ph)) * .08; P.lean = .06; P.roll = step * .1; P.twist = step * .16; }
    for (const k of KEYS) P[k] = Math.round(P[k] / .22) * .22;
    const beat = Math.floor(c.t * 2.5 + z.seed % 13);
    P.hz = (((beat * 7) % 5) - 2) * .17;
  },
  extra(z, c) {
    const still = !c.dead && z.sk == 'still';
    if (still) for (const [name, side] of [['mannequin_outarm', 1], ['mannequin_hiparm', -1]]) c.piece(name, c.joint(c.M, c.TORSO, side * .56, .92, 0, -c.P.lean, 0, 0));
    c.piece('mannequin_tag', c.joint(c.M, c.TORSO, 0, 1.07, .36, -.14 - c.P.lean * .6, 0, c.dead || still ? 0 : Math.round(Math.sin(c.t * 5 + z.seed % 7) * 2) * .06));
  },
  parts: ['mannequin_tag', 'mannequin_hiparm', 'mannequin_outarm'],
};
