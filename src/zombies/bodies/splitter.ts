// Triple Threat (tools/zombies/splitter.js): it wobbles, and the two heads still growing nod on their own
export default {
  kind: 'splitter',
  build: {
    body: 'splitter_body',
    skull: 'splitter_head',
    jaw: 'a_jaw',
    arm: 'splitter_arm',
    leg: 'splitter_leg',
    legR: 'a_leg2',
    hip: 0.84,
    neck: [1.18, 0.1],
    head: 0.92,
    sh: [0.72, 0.82],
    wide: [1.1, 1, 1.08],
    arms: [1.05, 0.86, 1.05],
    legs: [1.35, 0.88, 1.3],
    stance: 0.12,
    lean: -0.04,
    out: 0.25,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    const w = c.t * 4.2 + (z.seed % 9),
      calm = z.act == 'walk' || z.act == 'hurt';
    P.roll += Math.sin(calm && c.walk > 0.3 ? c.v.ph : w) * 0.11;
    P.y += Math.abs(Math.sin(w)) * 0.025;
  },
  extra(z, c) {
    const s = z.seed % 9;
    // one on each shoulder
    const a = Math.sin(c.t * 2.3 + s),
      b = Math.sin(c.t * 5.1 + s * 2);
    c.piece('splitter_bud', c.joint(c.M, c.TORSO, 0.54, 0.95, 0.06, a * 0.06, 0, -a * 0.13 - 0.14, 1.28));
    c.piece('splitter_bud2', c.joint(c.M, c.TORSO, -0.54, 0.93, 0.1, b * 0.07, 0, b * 0.13 + 0.14, 1.26));
  },
  parts: ['splitter_bud', 'splitter_bud2'],
};
