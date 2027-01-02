// The Chief (tools/zombies/chief.js). The rock in his hand is drawn by look.js. Before he charges (bosses.js) he beats
// the air and roars, then comes on head down, horns first
export default {
  kind: 'chief',
  build: { body: 'chief_body', skull: 'chief_head', jaw: 'chief_jaw', arm: 'chief_arm', leg: 'chief_leg', tall: 3.3, neck: [1.36, .38], sh: [.94, 1.16], hip: .86, legs: [1.4, .91, 1.35], stance: .1 },
  pose(z, P, c) {
    if (c.dead || z.sk != 'charge' || !(z.sp > 0)) return;
    if (z.sp < .35) {
      const k = Math.min(1, z.sp * 12), q = Math.sin(c.t * 30) * .12;
      P.lean += (-.2 - P.lean) * k; P.hx += (-.35 - P.hx) * k; P.jaw += (.7 - P.jaw) * k;
      P.aL += (-1.3 + q - P.aL) * k; P.aR += (-1.3 - q - P.aR) * k; P.oL += (.8 - P.oL) * k; P.oR += (-.8 - P.oR) * k;
    } else { P.lean += .12; P.hx += .3; P.oL = .35; P.oR = -.35; }
  },
};
