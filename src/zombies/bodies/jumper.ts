// Roof Rat (tools/zombies/jumper.js). z.sk 'perch': squats like a gargoyle. 'leap': a deep crouch below z.sp .3, then
// stretched out in the air with the claws first
const LEGS = ['legL', 'legR'],
  NONE = [];
const ease = (k) => k * k * (3 - 2 * k),
  clamp = (k) => Math.max(0, Math.min(1, k)),
  mix = (a, b, k) => a + (b - a) * k;
const folded = (z) => z.sk == 'perch' || (z.sk == 'leap' && z.sp < 0.3);
export default {
  kind: 'jumper',
  build: {
    body: 'jumper_body',
    skull: 'jumper_head',
    jaw: null,
    arm: 'jumper_arm',
    leg: 'jumper_leg',
    legR: 'jumper_leg2',
    hip: 1.1,
    neck: [0.94, 0.14],
    sh: [0.55, 0.84],
    arms: [1, 1.06, 1],
    legs: [1.05, 1.16, 1.05],
    stance: 0.08,
    lean: 0.16,
    hx: -0.04,
    off: (z) => (folded(z) && z.alive ? LEGS : NONE),
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // it bounces on its springs
    if (!z.sk && (z.act == 'walk' || z.act == 'run')) {
      P.y += Math.abs(Math.sin(c.v.ph)) * 0.14 * c.walk;
      P.hz *= 0.5;
    }
    if (z.sk == 'perch') {
      const look = Math.sin(c.t * 2.1 + (z.seed % 7));
      P.y = -0.62 + Math.sin(c.t * 3) * 0.02;
      P.lean = 0.5;
      P.roll = P.twist = 0;
      P.hx = -0.16;
      P.hz = look * 0.12;
      P.aL = P.aR = -0.62;
      P.oL = 0.42;
      P.oR = -0.42;
      P.lL = P.lR = 0;
      P.jaw = 0.2;
    } else if (z.sk == 'leap') {
      if (z.sp < 0.3) {
        const k = ease(clamp(z.sp / 0.2));
        P.y = -0.66 * k + Math.sin(c.t * 38) * 0.02 * k;
        P.lean = mix(0.16, 0.85, k);
        P.roll = P.twist = 0;
        P.hx = -0.4 * k;
        P.aL = P.aR = mix(-0.3, 0.75, k);
        P.oL = 0.35;
        P.oR = -0.35;
        P.lL = P.lR = 0;
        P.jaw = 0.5;
      } else {
        const k = ease(clamp((z.sp - 0.3) / 0.1)) * (1 - 0.6 * ease(clamp((z.sp - 0.88) / 0.12)));
        P.y = 0;
        P.lean = mix(0.5, 1.18, k);
        P.roll = P.twist = 0;
        P.hx = -0.62 * k;
        P.hz = 0;
        P.aL = P.aR = -1.25 * k - 0.25;
        P.oL = 0.3 * k;
        P.oR = -0.3 * k;
        P.lL = 1.2 * k;
        P.lR = 0.9 * k;
        P.jaw = 0.85;
      }
    }
  },
  extra(z, c) {
    const low = folded(z),
      wag = Math.sin(c.t * (z.sk ? 2.5 : 5) + (z.seed % 9));
    c.piece(
      'jumper_tail',
      c.joint(
        c.M,
        c.TORSO,
        0,
        0.22,
        -0.2,
        z.sk == 'leap' && z.sp > 0.3 ? -1.1 : -c.P.lean * (low ? 0.9 : 0.5),
        wag * 0.3,
        0,
      ),
    );
    if (low && !c.dead) {
      for (const side of [1, -1]) {
        c.piece(
          side > 0 ? 'jumper_bent' : 'jumper_bent2',
          c.joint(c.M, c.ROOT, side * 0.3, 1.1 + 0, 0, 0, side * 0.42, 0, 1.05, 1.16, 1.05),
        );
      }
    }
  },
  parts: ['jumper_tail', 'jumper_bent', 'jumper_bent2'],
};
