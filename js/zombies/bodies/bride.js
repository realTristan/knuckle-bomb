// The Bride (tools/zombies/bride.js). When she wails (bosses.js) she throws her head back and her arms up
const ease = k => k * k * (3 - 2 * k);
export default {
  kind: 'bride',
  build: { body: 'bride_body', skull: 'bride_head', jaw: 'bride_jaw', arm: 'bride_arm', armL: 'bride_arm2', leg: 'bride_leg', legR: 'bride_leg2', tall: 3.4, neck: [1.1, .1], sh: [.56, .92], stance: .03 },
  pose(z, P, c) {
    if (c.dead) return;
    if (z.act == 'walk') { P.aL = -.62 + c.sway * .06; P.aR = -1.15 + c.sway * .14 - c.step * .1 * c.walk; P.oL = .22; P.oR = -.42; P.lean = .08; P.hz = .12 + c.sway * .1; }
    if (z.sk == 'wail' && z.sp > 0) {
      const k = ease(Math.min(1, z.sp * 3)) * Math.min(1, (1 - z.sp) * 6), q = Math.sin(c.t * 34) * .05;
      P.lean += (-.24 - P.lean) * k; P.hx += (-.55 - P.hx) * k; P.jaw += (.85 - P.jaw) * k; P.hz += q * 2 * k;
      P.aL += (-2.5 + q - P.aL) * k; P.aR += (-2.5 - q - P.aR) * k; P.oL += (.75 - P.oL) * k; P.oR += (-.75 - P.oR) * k;
    }
  },
};
