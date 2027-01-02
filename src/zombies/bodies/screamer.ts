// Big Mouth (tools/zombies/screamer.js): the lungs are a part of their own and pump; choking, both hands go to its throat
const clamp = (x) => Math.max(0, Math.min(1, x));
const scream = (z, c) => (!c.dead && z.sk == 'scream' ? Math.max(0.01, clamp(z.sp * 6) * clamp((1 - z.sp) * 8)) : 0);
const choking = (z) => z.act == 'hurt' && !z.sk && z.alive;
const OFF = ['armL', 'armR'],
  NONE = [];
export default {
  kind: 'screamer',
  build: {
    body: 'screamer_body',
    skull: 'screamer_head',
    jaw: 'screamer_jaw',
    arm: 'screamer_arm',
    leg: 'screamer_leg',
    tall: 3.1,
    head: 0.88,
    neck: [1.24, 0.12],
    sh: [0.52, 0.66],
    arms: [0.8, 1, 0.8],
    legs: [0.82, 1, 0.82],
    off: (z) => (choking(z) ? OFF : NONE),
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    const s = z.seed % 997,
      k = scream(z, c);
    // it hums to itself, chin up
    P.hz = Math.sin(c.t * 2.1 + s) * 0.12;
    P.jaw = 0.14 + Math.max(0, Math.sin(c.t * 4.2 + s)) * 0.16;
    if (k) {
      const q = Math.sin(c.t * 41) * 0.04;
      P.lean = P.lean * (1 - k) - 0.26 * k;
      P.hx = P.hx * (1 - k) - 0.3 * k;
      P.jaw = P.jaw * (1 - k) + (1.08 + q * 2) * k;
      P.aL = P.aL * (1 - k) - 0.35 * k;
      P.aR = P.aR * (1 - k) - 0.35 * k;
      P.oL = 0.12 * (1 - k) + 1.35 * k;
      P.oR = -P.oL;
      P.roll = q * k;
      P.hz *= 1 - k;
    } else if (choking(z)) {
      const q = Math.sin(c.t * 29);
      P.lean = 0.12 + q * 0.04;
      P.hx = -0.4 + q * 0.1;
      P.hz = 0.24 + q * 0.1;
      P.jaw = 0.62 + q * 0.12;
      P.roll = q * 0.09;
    }
  },
  extra(z, c) {
    const k = scream(z, c),
      choke = choking(z) && !c.dead;
    const pump = (() => {
      if (k) {
        return 1 + k * (0.1 + 0.24 * Math.abs(Math.sin(c.t * 10)));
      }
      return choke ? 0.86 : 1 + Math.sin(c.t * 3 + (z.seed % 7)) * 0.045;
    })();
    c.piece(
      'screamer_lungs',
      c.joint(c.M, c.TORSO, 0, 0.36, 0.28, -c.P.lean * 0.3, 0, 0, pump, 0.88 * (1 + (pump - 1) * 0.45), pump),
    );
    if (choke) {
      c.piece('screamer_choke', c.joint(c.M, c.TORSO, 0, 0, 0, 0, 0, 0));
    }
  },
  parts: ['screamer_lungs', 'screamer_choke'],
};
