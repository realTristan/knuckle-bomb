// Sludge (tools/zombies/sewage.js). z.sk 'sunk': only a bubbling hump with eyes
const ALL = ['skull', 'jaw', 'body', 'armL', 'armR', 'legL', 'legR'],
  NONE = [];
// where bubbles come up: x, y, z
const BUBBLES = [
  [-0.5, 0.2, 0.48],
  [0.46, 0.2, 0.52],
  [0.62, 0.16, -0.4],
  [-0.62, 0.14, -0.42],
  [0.08, 0.3, 0.02],
];
export default {
  kind: 'sewage',
  build: {
    body: 'sewage_body',
    skull: 'sewage_head',
    jaw: 'sewage_jaw',
    arm: 'sewage_arm',
    leg: 'sewage_leg',
    legR: 'sewage_leg2',
    neck: [1.08, 0.2],
    head: 0.96,
    sh: [0.64, 0.88],
    arms: [1.06, 1.04, 1.06],
    legs: [1.1, 1, 1.05],
    stance: 0.1,
    vary: 0.14,
    off: (z) => (z.sk == 'sunk' && z.alive ? ALL : NONE),
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    P.hz *= 0.6;
    P.out = 0;
    P.oL += 0.34;
    P.oR -= 0.34;
    if (z.sk == 'sunk') {
      P.y = 0;
      P.lean = P.twist = P.roll = 0;
    }
  },
  extra(z, c) {
    if (z.sk != 'sunk' || c.dead) {
      return;
    }
    const t = c.t * 1.3 + (z.seed % 11),
      w = Math.sin(c.t * 5 + (z.seed % 7));
    // the hump heaves, wider as it sinks down
    c.piece(
      'sewage_hump',
      c.joint(c.M, c.ROOT, 0, 0, 0, 0, Math.sin(t) * 0.14, 0, 1 + w * 0.035, 1 - w * 0.07, 1 + w * 0.035),
    );
    for (let i = 0; i < BUBBLES.length; i++) {
      const k = (t * 0.9 + i * 0.37) % 1,
        [x, y, Z] = BUBBLES[i];
      c.piece(
        'sewage_bubble',
        c.joint(c.M, c.ROOT, x, y + k * 0.16, Z, 0, 0, 0, Math.sin(k * Math.PI) * (0.7 + (i % 3) * 0.15) + 0.05),
      );
    }
  },
  parts: ['sewage_hump', 'sewage_bubble'],
};
