// Mini Me (tools/zombies/mite.js): a great head on a tiny body, which it can hardly keep up
export default {
  kind: 'mite',
  build: { body: 'mite_body', skull: 'mite_head', jaw: 'mite_jaw', arm: 'mite_arm', leg: 'mite_leg', head: 1.22, neck: [.74, .08], sh: [.4, .5], arms: [.82, .68, .82], hip: .74, legs: [.94, .775, .94], stance: .1 },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise' || z.act == 'swing') return;
    const s = z.seed % 997, w = Math.sin(c.v.ph);
    // the head is the heavy end: it rolls from side to side, the arms out for balance
    P.hz = w * .16 * c.walk + Math.sin(c.t * 2.7 + s) * .07; P.lean *= .6; P.hx = -.1;
    P.oL = .5 + w * .14; P.oR = -.5 + w * .14; P.jaw = .22 + Math.max(0, Math.sin(c.t * 5 + s)) * .14;
  },
};
