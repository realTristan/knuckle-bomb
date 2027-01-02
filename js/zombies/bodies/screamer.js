// Big Mouth (tools/zombies/screamer.js): the lungs are a part of their own and pump; choking, both hands go to its throat
const clamp = x => Math.max(0, Math.min(1, x));
const scream = (z, c) => !c.dead && z.sk == 'scream' ? Math.max(.01, clamp(z.sp * 6) * clamp((1 - z.sp) * 8)) : 0;
const choking = z => z.act == 'hurt' && !z.sk && z.alive;
const OFF = ['armL', 'armR'], NONE = [];
export default {
  kind: 'screamer',
  build: {
    body: 'screamer_body', skull: 'screamer_head', jaw: 'screamer_jaw', arm: 'screamer_arm', leg: 'screamer_leg', tall: 3.1,
    head: .88, neck: [1.24, .12], sh: [.52, .66], arms: [.8, 1, .8], legs: [.82, 1, .82],
    off: z => choking(z) ? OFF : NONE,
  },
  pose(z, P, c) {
    if (c.dead) return;
    const s = z.seed % 997, k = scream(z, c);
    // it hums to itself, chin up
    P.hz = Math.sin(c.t * 2.1 + s) * .12; P.jaw = .14 + Math.max(0, Math.sin(c.t * 4.2 + s)) * .16;
    if (k) {
      const q = Math.sin(c.t * 41) * .04;
      P.lean = P.lean * (1 - k) - .26 * k; P.hx = P.hx * (1 - k) - .3 * k; P.jaw = P.jaw * (1 - k) + (1.08 + q * 2) * k;
      P.aL = P.aL * (1 - k) - .35 * k; P.aR = P.aR * (1 - k) - .35 * k; P.oL = .12 * (1 - k) + 1.35 * k; P.oR = -P.oL; P.roll = q * k; P.hz *= 1 - k;
    } else if (choking(z)) {
      const q = Math.sin(c.t * 29);
      P.lean = .12 + q * .04; P.hx = -.4 + q * .1; P.hz = .24 + q * .1; P.jaw = .62 + q * .12; P.roll = q * .09;
    }
  },
  extra(z, c) {
    const k = scream(z, c), choke = choking(z) && !c.dead;
    const pump = k ? 1 + k * (.1 + .24 * Math.abs(Math.sin(c.t * 10))) : choke ? .86 : 1 + Math.sin(c.t * 3 + z.seed % 7) * .045;
    c.piece('screamer_lungs', c.joint(c.M, c.TORSO, 0, .36, .28, -c.P.lean * .3, 0, 0, pump, .88 * (1 + (pump - 1) * .45), pump));
    if (choke) c.piece('screamer_choke', c.joint(c.M, c.TORSO, 0, 0, 0, 0, 0, 0));
  },
  parts: ['screamer_lungs', 'screamer_choke'],
};
