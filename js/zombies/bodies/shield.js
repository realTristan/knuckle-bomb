// Bouncer (tools/zombies/shield.js): holds the shield in front; without it, arms out, shades up and very surprised
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => x * x * (3 - 2 * x);
const bash = (z, c) => {
  if (z.act != 'swing' || c.dead) return 0;
  const k = (c.now - z.actT) / 1.1;
  return ease(clamp((k - .4) / .14)) * (1 - ease(clamp((k - .7) / .3))) - .35 * ease(clamp(k / .4)) * (1 - ease(clamp((k - .4) / .1)));
};
export default {
  kind: 'shield',
  build: { body: 'shield_body', skull: 'shield_head', jaw: 'a_jaw', arm: 'shield_arm', leg: 'shield_leg', neck: [1.07, .15], sh: [.72, .9], legs: [1.12, 1, 1.1], vary: .14 },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise' || z.act == 'climb') return;
    const s = z.seed % 997, hurt = z.act == 'hurt' ? 1 : 0;
    if (!(z.off & 1)) {
      const b = bash(z, c);
      P.lean = .06 + b * .3 - hurt * .12; P.aL = P.aR = -.52 - b * .4; P.oL = -.04; P.oR = .04; P.roll *= .5; P.hz *= .4; P.hx = .02; P.jaw = .08 + Math.max(0, b) * .4;
    } else if (z.act != 'swing') {
      // "where did it go"
      const q = Math.sin(c.t * 9 + s) * .08;
      P.lean = z.act == 'run' ? .25 : -.06; P.aL = -.75 + q; P.aR = -.75 - q; P.oL = 1.15; P.oR = -1.15; P.hx = -.16; P.hz = Math.sin(c.t * 2.3 + s) * .2; P.jaw = .62;
    }
  },
  extra(z, c) {
    const on = !(z.off & 1), b = bash(z, c);
    c.piece('shield_shades', c.joint(c.M, c.HEAD, 0, on ? 0 : .33, on ? 0 : -.1, on ? 0 : -.22, 0, on ? 0 : .12));
    if (on) c.piece('shield_shield', c.joint(c.M, c.TORSO, -.02, .36, .82 + b * .34, -c.P.lean * .7 + b * .2, 0, -c.P.roll * .5));
  },
  parts: ['shield_shades', 'shield_shield'],
};
