// The spitter, the popper and the chief (tools/zombies/others.js)
const body = { body: 'a_body', arm: 'a_arm', leg: 'a_leg' };
export default [
  {
    kind: 'spitter',
    build: { ...body, skull: 'others_spitterhead', jaw: 'others_spitterjaw', wide: [.9, .96, 1.16], head: 1.08, neck: [1.04, .18], tint: [.86, 1.16, .8] },
    // the sacs on its cheeks fill before it spits
    extra(z, c) {
      const k = z.act == 'swing' && !c.dead ? (c.now - z.actT) / c.swing : 0, x = Math.max(0, Math.min(1, k / .45)), full = x * x * (3 - 2 * x) * (k < .55 ? 1 : .3), s = 1.08 + Math.sin(c.t * 3 + z.seed % 7) * .09 + full * .75;
      c.piece('others_spittercheeks', c.joint(c.M, c.HEAD, 0, .24, .42, 0, 0, 0, s * (1 + full * .15), s, s));
    },
    parts: ['others_spittercheeks'],
  },
  { kind: 'popper', build: { body: 'others_popperpod', skull: 'others_popperhead', jaw: null, arm: 'a_arm', leg: 'a_leg', tall: 2.6, head: .9, neck: [.98, .14], arms: [.7, .62, .7], sh: [.74, .76], hip: .68, legs: [1.15, .72, 1.1] } },
  { kind: 'chief', build: { body: 'a_brute', skull: 'others_chiefhead', jaw: 'others_chiefjaw', arm: 'a_fist', leg: 'a_bruteleg', tall: 3.3, head: 1.02, neck: [1.36, .38], sh: [.94, 1.16], hip: .86, legs: [1.55, .91, 1.45], stance: .1, tint: [1.08, .74, 1.02] } },
];
