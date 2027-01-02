// Bat Brat (tools/zombies/rider.js): small, quick, the bat held up behind its ear
export default {
  kind: 'rider',
  build: { body: 'rider_body', skull: 'rider_head', jaw: null, arm: 'rider_arm', armR: 'rider_batarm', leg: 'rider_leg', wide: [.92, .94, .92], head: 1.14, neck: [.94, .14], arms: [.95, .9, .95], sh: [.52, .86], stance: .1 },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise' || z.act == 'swing') return;
    P.aR = -.85 + Math.sin(c.t * 6 + z.seed % 7) * (z.act == 'run' ? .3 : .1); P.oR = -.38;
  },
};
