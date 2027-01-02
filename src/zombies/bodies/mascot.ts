// Big Head (tools/zombies/mascot.js). The foam head rides on the neck until it is shot off (z.off & 1), then falls away
const PI = Math.PI;
export default {
  kind: 'mascot',
  build: {
    body: 'mascot_body',
    skull: 'mascot_head',
    jaw: 'mascot_jaw',
    arm: 'mascot_arm',
    leg: 'mascot_leg2',
    legR: 'mascot_leg',
    neck: [1.04, 0.13],
    sh: [0.53, 0.9],
    off: (z) => (z.off & 1 ? [] : ['skull', 'jaw']),
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    // the weight of it: it waddles and its head lags
    if (z.act == 'walk') {
      P.roll += c.step * 0.07 * c.walk;
      P.oL += 0.22;
      P.oR -= 0.22;
    }
    if (z.off & 1) {
      P.lean += 0.06;
      P.hz += Math.sin(c.t * 9 + (z.seed % 7)) * 0.05;
    }
  },
  extra(z, c) {
    const v = c.v,
      wob = c.dead ? 0 : Math.sin(c.t * 3.1 + (z.seed % 9));
    if (!(z.off & 1)) {
      v.lost = null;
      const hurt = z.act == 'hurt' && !c.dead;
      c.piece(
        hurt ? 'mascot_foamhurt' : 'mascot_foamhead',
        c.joint(c.M, c.HEAD, 0, -0.04, 0, wob * 0.03, 0, wob * 0.05, hurt ? 1.04 : 1, hurt ? 0.95 : 1, 1),
      );
    } else if (!c.dead) {
      v.lost ??= c.t;
      const age = c.t - v.lost;
      if (age < 1.6) {
        c.drop('mascot_foamhead', c.joint(c.M, c.HEAD, 0, 0.1 + age * 0.5, -0.1, -age * 2, 0, age), age);
      }
    }
  },
  parts: ['mascot_foamhead', 'mascot_foamhurt'],
};
