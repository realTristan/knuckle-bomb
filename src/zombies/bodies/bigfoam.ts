// Big Foam (tools/zombies/bigfoam.js). z.off is its stage: 0 the whole mascot, 1 the head gone and the suit in rags, 2 in
// its pants. From stage 1 on everything below the neck is drawn here. z.sk 'pound': both fists up, down at .6
const PI = Math.PI;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
const ALL = ['body', 'armL', 'armR', 'legL', 'legR'],
  NECK = ['skull', 'jaw'];
const K = { sh: [0.9, 1.14], legs: [1.45, 0.91, 1.35], hip: 0.86 };
// what each stage from 1 on is made of
const STAGE = [
  null,
  {
    body: 'bigfoam_torn',
    arm: 'bigfoam_tarm',
    legL: 'bigfoam_leg',
    legR: 'bigfoam_leg',
    sh: K.sh,
    legs: K.legs,
    stance: 0.14,
  },
  {
    body: 'bigfoam_skinny',
    arm: 'bigfoam_sarm',
    legL: 'bigfoam_sleg',
    legR: 'bigfoam_sleg2',
    sh: [0.56, 0.94],
    legs: [1.15, 0.91, 1.1],
    stance: 0.09,
  },
];
const M = [];
export default {
  kind: 'bigfoam',
  build: {
    body: 'bigfoam_body',
    skull: 'bigfoam_head',
    jaw: 'bigfoam_jaw',
    arm: 'bigfoam_arm',
    leg: 'bigfoam_leg',
    neck: [1.17, 0.3],
    sh: K.sh,
    legs: K.legs,
    hip: K.hip,
    stance: 0.14,
    tall: 3,
    vary: 0.06,
    jawAdd: 0.18,
    off: (z) => (z.off ? ALL : NECK),
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    const go = (key, to, k) => {
      P[key] += (to - P[key]) * k;
    };
    if (z.off == 0) {
      P.lean -= 0.08;
      P.oL += 0.3;
      P.oR -= 0.3;
      if (z.act == 'walk') {
        P.roll += c.step * 0.09 * c.walk;
      }
    } else if (z.off == 1) {
      P.jaw += 0.15 + Math.sin(c.t * 20) * 0.05;
      P.hx += 0.14;
      P.hz *= 0.3;
      P.oL += 0.3;
      P.oR -= 0.3;
    } else {
      P.lean += 0.2;
      P.hx -= 0.15;
      P.oL += 0.35;
      P.oR -= 0.35;
    }
    if (z.sk == 'pound') {
      const up = ease(z.sp / 0.45),
        down = ease((z.sp - 0.53) / 0.09),
        back = ease((z.sp - 0.82) / 0.18),
        k = up * (1 - back);
      const a = -2.95 + 2.2 * down;
      go('aL', a, k);
      go('aR', a, k);
      go('oL', 0.42 - down * 0.2, k);
      go('oR', -0.42 + down * 0.2, k);
      go('lean', -0.3 + 0.9 * down, k);
      go('hx', -0.2 + 0.15 * down, k);
      P.y += up * (1 - down) * 0.22 - down * (1 - back) * 0.12;
      P.jaw += 0.4 * k;
    } else if (z.sk == 'charge') {
      const k = ease(z.sp / 0.2) * (1 - ease((z.sp - 0.85) / 0.15));
      go('lean', 0.7, k);
      go('hx', -0.35, k);
      go('aL', 0.6, k);
      go('aR', 0.6, k);
      go('oL', 0.7, k);
      go('oR', -0.7, k);
    } else if (z.sk == 'perch') {
      P.y = -0.26;
      P.lean = 0.7;
      P.hx = -0.45;
      P.aL = P.aR = -0.7;
      P.oL = 0.6;
      P.oR = -0.6;
      P.lL = -0.8;
      P.lR = 0.7;
    } else if (z.sk == 'leap') {
      if (z.sp < 0.3) {
        const k = ease(z.sp / 0.25);
        go('y', -0.28, k);
        go('lean', 0.75, k);
        go('aL', 0.5, k);
        go('aR', 0.5, k);
        go('lL', -0.75, k);
        go('lR', 0.65, k);
      } else {
        P.lean = 1;
        P.hx = -0.75;
        P.aL = P.aR = -2.5;
        P.oL = 0.35;
        P.oR = -0.35;
        P.lL = 0.8;
        P.lR = 1.05;
        P.jaw = 0.8;
      }
    }
  },
  extra(z, c) {
    const v = c.v,
      P = c.P,
      off = z.off,
      wob = c.dead ? 0 : Math.sin(c.t * 2.4 + (z.seed % 9));
    const foam = () => c.joint(c.M, c.HEAD, 0, 0, -0.04, wob * 0.03, 0, wob * 0.04, 1.15, 1, 1.08);
    if (!off) {
      v.one = v.two = null;
      c.piece('bigfoam_foamhead', foam());
      return;
    }
    const st = STAGE[Math.min(2, off)];
    c.piece(st.body, c.joint(c.M, c.TORSO, 0, 0, 0, 0, 0, 0));
    for (const side of [1, -1]) {
      const l = side > 0;
      c.piece(
        st.arm,
        c.joint(c.M, c.TORSO, side * st.sh[0], st.sh[1], 0, (l ? P.aL : P.aR) - P.lean, 0, l ? P.oL : P.oR),
      );
      c.piece(
        l ? st.legL : st.legR,
        c.joint(c.M, c.ROOT, side * 0.24 * st.legs[0], K.hip, 0, l ? P.lL : P.lR, 0, side * st.stance, ...st.legs),
      );
    }
    if (c.dead) {
      return;
    }
    // what has just come off falls: the head first, later the rags
    v.one ??= c.t;
    const a = c.t - v.one;
    if (off == 1 && a < 1.6) {
      c.drop('bigfoam_foamhead', c.joint(c.M, c.HEAD, 0, 0.1 + a, -0.2, -a * 2, 0, a * 1.2), a);
    }
    if (off == 2) {
      v.two ??= c.t;
      const b = c.t - v.two;
      if (b < 1.6) {
        c.drop('bigfoam_torn', c.joint(c.M, c.TORSO, 0, 0, -0.2, -b, 0, b * 0.6), b);
      }
    }
  },
  parts: [
    'bigfoam_foamhead',
    'bigfoam_torn',
    'bigfoam_skinny',
    'bigfoam_tarm',
    'bigfoam_sarm',
    'bigfoam_sleg',
    'bigfoam_sleg2',
  ],
};
