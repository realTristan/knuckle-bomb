// Mini Me (tools/zombies/mite.js): a great head on a tiny body, which it can hardly keep up
export default {
  kind: 'mite',
  build: {
    body: 'mite_body',
    skull: 'mite_head',
    jaw: 'mite_jaw',
    arm: 'mite_arm',
    leg: 'mite_leg',
    head: 1.22,
    neck: [0.74, 0.08],
    sh: [0.4, 0.5],
    arms: [0.82, 0.68, 0.82],
    hip: 0.74,
    legs: [0.94, 0.775, 0.94],
    stance: 0.1,
  },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise' || z.act == 'swing') {
      return;
    }
    const s = z.seed % 997,
      w = Math.sin(c.v.ph);
    // the head is the heavy end: it rolls from side to side, the arms out for balance
    P.hz = w * 0.16 * c.walk + Math.sin(c.t * 2.7 + s) * 0.07;
    P.lean *= 0.6;
    P.hx = -0.1;
    P.oL = 0.5 + w * 0.14;
    P.oR = -0.5 + w * 0.14;
    P.jaw = 0.22 + Math.max(0, Math.sin(c.t * 5 + s)) * 0.14;
  },
};
