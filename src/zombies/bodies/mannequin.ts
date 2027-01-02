// Dummy (tools/zombies/mannequin.js). Watched, it stands like a window display (z.sk 'still'): hand on hip, the other held
// out. Moving it goes in jerks, a few stiff positions and nothing between them
const KEYS = ['aL', 'aR', 'oL', 'oR', 'lL', 'lR', 'lean', 'twist', 'roll', 'hx'];
export default {
  kind: 'mannequin',
  build: {
    body: 'mannequin_body',
    skull: 'mannequin_head',
    jaw: null,
    arm: 'mannequin_arm',
    leg: 'mannequin_leg2',
    legR: 'mannequin_leg',
    neck: [1.08, 0.1],
    sh: [0.56, 0.92],
    arms: [1, 1.02, 1],
    stance: 0.03,
    vary: 0.08,
    off: (z) => (z.sk == 'still' ? ['armL', 'armR'] : []),
  },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') {
      return;
    }
    if (z.sk == 'still') {
      const s = z.seed % 2 ? 1 : -1;
      P.y = 0;
      P.lean = -0.02;
      P.twist = 0.1;
      P.roll = 0.06;
      P.hx = -0.05;
      P.hy = 0;
      P.hz = 0.3 * s;
      P.aL = P.aR = 0.02;
      P.oL = 0.05;
      P.oR = -0.05;
      P.lL = -0.24;
      P.lR = 0.06;
      c.v.hy = 0;
      return;
    }
    // stop motion: the step is cut into a few poses, and the head snaps from side to side
    const ph = Math.round(c.v.ph / 0.8) * 0.8,
      step = Math.sin(ph);
    if (z.act == 'walk') {
      P.lL = step * 0.55;
      P.lR = -step * 0.55;
      P.aL = -0.3 - step * 0.5;
      P.aR = -0.3 + step * 0.5;
      P.y = Math.abs(Math.cos(ph)) * 0.08;
      P.lean = 0.06;
      P.roll = step * 0.1;
      P.twist = step * 0.16;
    }
    for (const k of KEYS) {
      P[k] = Math.round(P[k] / 0.22) * 0.22;
    }
    const beat = Math.floor(c.t * 2.5 + (z.seed % 13));
    P.hz = (((beat * 7) % 5) - 2) * 0.17;
  },
  extra(z, c) {
    const still = !c.dead && z.sk == 'still';
    if (still) {
      for (const [name, side] of [
        ['mannequin_outarm', 1],
        ['mannequin_hiparm', -1],
      ] as [string, number][]) {
        c.piece(name, c.joint(c.M, c.TORSO, side * 0.56, 0.92, 0, -c.P.lean, 0, 0));
      }
    }
    c.piece(
      'mannequin_tag',
      c.joint(
        c.M,
        c.TORSO,
        0,
        1.07,
        0.36,
        -0.14 - c.P.lean * 0.6,
        0,
        c.dead || still ? 0 : Math.round(Math.sin(c.t * 5 + (z.seed % 7)) * 2) * 0.06,
      ),
    );
  },
  parts: ['mannequin_tag', 'mannequin_hiparm', 'mannequin_outarm'],
};
