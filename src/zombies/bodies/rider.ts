// Bat Brat (tools/zombies/rider.js): small, quick, the bat held up behind its ear
export default {
  kind: 'rider',
  build: {
    body: 'rider_body',
    skull: 'rider_head',
    jaw: null,
    arm: 'rider_arm',
    armR: 'rider_batarm',
    leg: 'rider_leg',
    wide: [0.92, 0.94, 0.92],
    head: 1.14,
    neck: [0.94, 0.14],
    arms: [0.95, 0.9, 0.95],
    sh: [0.52, 0.86],
    stance: 0.1,
  },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise' || z.act == 'swing') {
      return;
    }
    P.aR = -0.85 + Math.sin(c.t * 6 + (z.seed % 7)) * (z.act == 'run' ? 0.3 : 0.1);
    P.oR = -0.38;
  },
};
