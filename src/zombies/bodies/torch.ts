// Hothead (tools/zombies/torch.js): the flames are parts of their own; put out (off&1) it wears its wet head and chest
const OUT = ['skull', 'jaw', 'body', 'armL', 'armR'],
  NONE = [];
export default {
  kind: 'torch',
  build: {
    body: 'torch_body',
    skull: 'torch_head',
    jaw: 'torch_jaw',
    arm: 'torch_arm',
    leg: 'torch_leg',
    tall: 3.2,
    sh: [0.6, 0.9],
    vary: 0.1,
    off: (z) => (z.off & 1 ? OUT : NONE),
  },
  pose(z, P, c) {
    if (c.dead || !(z.off & 1) || z.act == 'swing' || z.act == 'rise') {
      return;
    }
    // soaked: head down, arms hanging, a shiver
    const q = Math.sin(c.t * 33) * 0.025 * Number(Math.sin(c.t * 2.2 + (z.seed % 7)) > 0.2);
    P.lean += 0.14;
    P.hx += 0.2;
    P.aL = -0.08 + q;
    P.aR = -0.08 - q;
    P.oL = 0.06;
    P.oR = -0.06;
    P.roll += q;
    P.jaw = 0.34;
  },
  extra(z, c) {
    const out = z.off & 1,
      s = z.seed % 97;
    if (out) {
      c.piece('torch_headout', c.HEAD);
      c.piece('torch_jawout', c.joint(c.M, c.HEAD, 0, 0.17, 0.14, c.P.jaw, 0, 0.07));
      c.piece('torch_bodyout', c.joint(c.M, c.TORSO, 0, 0, 0, 0, 0, 0));
      for (const side of [1, -1]) {
        c.piece(
          'torch_armout',
          c.joint(
            c.M,
            c.TORSO,
            side * 0.6,
            0.9,
            0,
            (side > 0 ? c.P.aL : c.P.aR) - c.P.lean,
            0,
            side > 0 ? c.P.oL : c.P.oR,
          ),
        );
      }
      return;
    }
    if (c.dead) {
      return;
    }
    // the flames dance: taller and shorter, each to its own time
    const beat = (a, b) => 1 + Math.sin(c.t * a + s) * 0.09 + Math.sin(c.t * b + s * 3) * 0.06;
    const k = c.K,
      r = k.r,
      g = k.g,
      b = k.b;
    k.setRGB(1, 1, 1);
    c.piece(
      'torch_crown',
      c.joint(
        c.M,
        c.HEAD,
        0,
        0,
        0,
        Math.sin(c.t * 7 + s) * 0.05 - c.P.hx * 0.4,
        Math.sin(c.t * 5) * 0.12,
        Math.sin(c.t * 9 + s) * 0.05,
        1,
        beat(13, 23),
        1,
      ),
    );
    for (const side of [1, -1]) {
      c.piece(
        'torch_flare',
        c.joint(
          c.M,
          c.TORSO,
          side * 0.64,
          1.03,
          -0.06,
          -c.P.lean,
          side > 0 ? 0 : 3.14,
          -side * 0.45,
          1.25,
          1.3 * beat(17 + side * 2, 29),
          1.25,
        ),
      );
    }
    k.setRGB(r, g, b);
  },
  parts: ['torch_headout', 'torch_jawout', 'torch_armout', 'torch_bodyout', 'torch_crown', 'torch_flare'],
};
