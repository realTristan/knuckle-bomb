// Look A, rotten monkes: players once, dead a few weeks (tools/zombies/a.js)
const own = { jaw: 'a_jaw' };
export default {
  walker: {
    build: { ...own, body: 'a_body', skull: 'a_head', arm: 'a_arm', armR: 'a_arm2', leg: 'a_leg', legR: 'a_leg2', on: ['a_hair'] },
    // one arm reaching, the broken one hanging, head over to one side
    pose(z, P, c) {
      if (z.act != 'walk') return;
      const { step, walk, sway } = c;
      P.aL = -.38 + sway * .1 + step * .12 * walk; P.aR = -.06 - step * .16 * walk; P.oL = .34; P.oR = -.28; P.hz = .16 + sway * .05; P.lean = .18;
    },
  },
  runner: {
    build: { ...own, body: 'a_runbody', skull: 'a_runhead', arm: 'a_runarm', leg: 'a_runleg', on: ['a_knife'], wide: [.86, 1, .84], head: .94, arms: [.82, 1.06, .82], sh: [.51, .9], hip: 1.03, legs: [.86, 1.08, .86] },
    // low and coiled, arms trailing back, chin out
    pose(z, P, c) {
      if (z.act != 'walk') return;
      const { step, walk, sway } = c;
      P.lean = .42; P.hx = -.2; P.aL = .5 + step * .5 * walk; P.aR = .15 - step * .5 * walk; P.oL = .62; P.oR = -.5; P.hz = -.14 + sway * .04;
      if (walk < .5) { P.lL = -.34; P.lR = .3; }
    },
  },
  brute: {
    build: { ...own, body: 'a_brute', skull: 'a_brutehead', arm: 'a_fist', leg: 'a_bruteleg', tall: 3.15, head: .85, neck: [1.34, .36], sh: [.94, 1.16], hip: .86, legs: [1.55, .91, 1.45], stance: .1 },
    pose(z, P, c) {
      if (z.act != 'walk') return;
      const { step, walk, sway } = c;
      P.lean = .24; P.hx = .02; P.aL = -.28 + step * .2 * walk; P.aR = -.28 - step * .2 * walk; P.oL = .32; P.oR = -.32; P.hz = sway * .03;
    },
  },
};
