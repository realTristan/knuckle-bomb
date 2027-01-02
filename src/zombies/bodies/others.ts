// The spitter and the popper (tools/zombies/others.js)
const body = { body: 'a_body', arm: 'a_arm', leg: 'a_leg' };
export default [
  {
    kind: 'spitter',
    build: {
      ...body,
      skull: 'others_spitterhead',
      jaw: 'others_spitterjaw',
      wide: [0.9, 0.96, 1.16],
      head: 1.08,
      neck: [1.04, 0.18],
      tint: [0.86, 1.16, 0.8],
    },
    // the sacs on its cheeks fill before it spits
    extra(z, c) {
      const k = z.act == 'swing' && !c.dead ? (c.now - z.actT) / c.swing : 0,
        x = Math.max(0, Math.min(1, k / 0.45)),
        full = x * x * (3 - 2 * x) * (k < 0.55 ? 1 : 0.3),
        s = 1.08 + Math.sin(c.t * 3 + (z.seed % 7)) * 0.09 + full * 0.75;
      c.piece('others_spittercheeks', c.joint(c.M, c.HEAD, 0, 0.24, 0.42, 0, 0, 0, s * (1 + full * 0.15), s, s));
    },
    parts: ['others_spittercheeks'],
  },
  {
    kind: 'popper',
    build: {
      body: 'others_popperpod',
      skull: 'others_popperhead',
      jaw: null,
      arm: 'a_arm',
      leg: 'a_leg',
      tall: 2.6,
      head: 0.9,
      neck: [0.98, 0.14],
      arms: [0.7, 0.62, 0.7],
      sh: [0.74, 0.76],
      hip: 0.68,
      legs: [1.15, 0.72, 1.1],
    },
  },
];
