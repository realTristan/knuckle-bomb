// Look B, the infected: something grew in them and it glows (tools/zombies/b.js)
export default {
  walker: { build: { body: 'b_body', skull: 'b_head', jaw: 'b_jaw', arm: 'b_arm', leg: 'b_leg', neck: [1.0, .2], arms: [1.08, 1, 1.08], sh: [.58, .9], legs: [1.05, 1, 1.05], lean: .14, hx: .02, out: .24, hang: .24 } },
  runner: { build: { body: 'b_rbody', skull: 'b_rhead', jaw: 'b_rjaw', arm: 'b_rarm', leg: 'b_rleg', wide: [.92, 1, .92], head: .93, neck: [1.0, .26], arms: [.94, 1.04, .94], sh: [.48, .9], hip: 1.0, legs: [.96, 1.05, .96], lean: .42, hx: -.06, out: .5, hang: .5 } },
  // the left arm is still in its sleeve and glove
  brute: { build: { body: 'b_brute', skull: 'b_bhead', jaw: 'b_bjaw', arm: 'b_fist', armL: 'b_barm', leg: 'b_bleg', tall: 3.15, head: .96, neck: [1.32, .46], sh: [.96, 1.14], hip: .86, legs: [1.55, .91, 1.45], lean: .1, out: .18, hang: .14 } },
};
