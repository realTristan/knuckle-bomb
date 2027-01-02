// Look C, the bone gang: skeletons in what they were buried in (tools/zombies/c.js)
const PI = Math.PI,
  own = { skull: 'c_head', jaw: 'c_jaw', jawAdd: 0.07, vary: 0.1 };
const hash = (a, b) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// the embers in its sockets: they dart about together, flicker, and go out when it dies
function extra(z, c) {
  if (c.dead) {
    return;
  }
  const beat = Math.floor(c.t * 1.4 + (z.seed % 13)),
    gx = (hash(z.seed % 997, beat) - 0.5) * 0.09 + c.P.hy * 0.03,
    gy = (hash(beat, z.seed % 997) - 0.5) * 0.05;
  c.K.setRGB(1, 1, 1);
  for (const side of [1, -1]) {
    c.piece(
      'c_ember',
      c.joint(
        c.M,
        c.HEAD,
        side * 0.23 + gx,
        0.54 + gy,
        0.515,
        0,
        0,
        0,
        (side > 0 ? 1.08 : 0.88) * (1 + Math.sin(c.t * 13 + (z.seed % PI) + side) * 0.07),
      ),
    );
  }
}
// how it stands on top of what it is doing: extra lean, head up or down and cocked, arms out, knees apart, how low
const stance = (st) => (z, P, c) => {
  if (c.dead || z.act == 'rise') {
    return;
  }
  const calm = z.act == 'walk' || z.act == 'hurt';
  if (calm) {
    P.lean += st.lean || 0;
  }
  P.hx += st.up || 0;
  P.y += st.low || 0;
  P.hz += (st.cock || 0) * (hash(z.seed % 997, 2) < 0.5 ? 1 : -1);
  P.oL += st.out || 0;
  P.oR -= st.out || 0;
  if (calm && st.back) {
    P.aL += st.back;
    P.aR += st.back;
  }
};
const parts = ['c_ember'];
export default {
  walker: {
    build: {
      ...own,
      body: 'c_body',
      arm: 'c_arm',
      leg: 'c_leg',
      on: ['c_wrap'],
      neck: [1.06, 0.14],
      arms: [1.04, 1, 1.04],
      sh: [0.64, 0.9],
      legs: [1.05, 1, 1.05],
    },
    pose: stance({ lean: 0.04, cock: 0.18, out: 0.12 }),
    extra,
    parts,
  },
  runner: {
    build: {
      ...own,
      body: 'c_rbody',
      arm: 'c_rarm',
      leg: 'c_rleg',
      on: ['c_crest'],
      wide: [0.9, 1, 0.9],
      head: 0.86,
      arms: [0.94, 1.07, 0.94],
      sh: [0.57, 0.9],
      hip: 1.03,
      legs: [0.94, 1.08, 0.94],
      stance: 0.18,
    },
    pose: stance({ lean: 0.18, up: -0.22, out: 0.3, low: -0.08, back: 0.55 }),
    extra,
    parts,
  },
  brute: {
    build: {
      ...own,
      body: 'c_brute',
      arm: 'c_fist',
      leg: 'c_bleg',
      on: ['c_mask'],
      tall: 3.15,
      head: 0.94,
      neck: [1.38, 0.38],
      sh: [0.94, 1.24],
      hip: 0.92,
      legs: [1.5, 0.97, 1.4],
      stance: 0.14,
    },
    pose: stance({ lean: 0.06, up: 0.04, out: 0.2 }),
    extra,
    parts,
  },
};
