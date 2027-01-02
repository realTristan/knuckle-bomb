// The stilt walker (tools/zombies/stilts.js): teeters along with his arms out. Shoot the stilts away and he is down to
// his own height, walking like anybody
const HIGH = 1.5;
export default {
  kind: 'stilts',
  build: {
    body: 'stilts_body',
    skull: 'stilts_head',
    jaw: 'a_jaw',
    arm: 'stilts_arm',
    leg: 'stilts_leg',
    legR: 'stilts_legr',
    on: ['stilts_hat'],
    hip: 0.95 + HIGH,
    neck: [0.98, 0.14],
    head: 0.84,
    sh: [0.54, 0.9],
    arms: [0.96, 1.08, 0.96],
    legs: [1.08, 1, 1.08],
    tall: 4.5,
    vary: 0.08,
  },
  pose(z, P, c) {
    if (z.off & 1) {
      P.y -= HIGH;
      return;
    }
    if (c.dead) {
      return;
    }
    if (z.act == 'rise') {
      P.y *= 1.6;
      return;
    }
    const sway = Math.sin(c.v.ph * 0.5 + (z.seed % 7)),
      wob = Math.sin(c.t * 2.6 + (z.seed % 11));
    // long slow steps from the hip, and always about to go over
    P.lL *= 0.42;
    P.lR *= 0.42;
    P.y *= 0.3;
    P.roll = sway * 0.07 * c.walk + wob * 0.025;
    P.hz -= P.roll * 1.4;
    if (z.act == 'walk') {
      P.lean = 0.05 + wob * 0.03;
      P.aL = -0.25 + sway * 0.25;
      P.aR = -0.25 - sway * 0.25;
      P.oL = 1.0 + wob * 0.22;
      P.oR = -1.0 + wob * 0.22;
    } else if (z.act == 'run') {
      P.lean = 0.26;
      P.hx = -0.2;
      P.oL = 0.75;
      P.oR = -0.75;
    } else if (z.act == 'hurt') {
      P.roll += Math.sin(c.t * 19) * 0.16;
      P.oL = 1.3;
      P.oR = -1.3;
    }
  },
  extra(z, c) {
    const off = z.off & 1;
    if (off && (c.v.fell ??= c.now) + 1.6 < c.now && !c.dead) {
      return;
    }
    if (!off) {
      c.v.fell = undefined;
    }
    c.K.setRGB(1, 1, 1);
    for (const side of [1, -1]) {
      // where the legs are, and once they are off, where they were
      c.joint(
        c.M,
        c.ROOT,
        side * 0.26,
        0.95 + HIGH + (off ? HIGH : 0),
        0,
        (() => {
          if (off) {
            return 0;
          }
          return side > 0 ? c.P.lL : c.P.lR;
        })(),
        0,
        side * 0.04,
      );
      if (off) {
        if (!c.dead) {
          c.drop('stilts_stilt', c.M, c.now - c.v.fell);
        }
      } else {
        c.piece('stilts_stilt', c.M);
      }
    }
  },
  parts: ['stilts_stilt'],
};
