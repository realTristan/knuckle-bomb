// Ankle Biter (tools/zombies/crawler.js): no legs, it rows itself along the ground on its elbows
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => x * x * (3 - 2 * x);
export default {
  kind: 'crawler',
  build: { body: 'crawler_body', skull: 'crawler_head', jaw: 'a_jaw', armL: 'crawler_arml', armR: 'crawler_armr', arm: 'crawler_arml', leg: null, on: ['crawler_shoe'], tall: 1.5, head: .8, neck: [.15, .34], sh: [.46, .37], hip: .36 },
  pose(z, P, c) {
    if (c.dead) return;
    const s = z.seed % 997, move = z.act == 'walk' || z.act == 'run' || z.act == 'climb', k = move ? Math.max(.25, c.walk) : 0, a = Math.sin(c.v.ph);
    // one arm at a time: lifted and thrown forward, then pulled through while the other reaches
    const reach = x => -.68 * Math.max(0, x) + .22 * Math.max(0, -x);
    P.aL = reach(a) * k; P.aR = reach(-a) * k;
    P.oL = .14 + .3 * Math.max(0, Math.cos(c.v.ph)) * k; P.oR = -.14 - .3 * Math.max(0, -Math.cos(c.v.ph)) * k;
    P.lean = .03; P.roll = a * .13 * k; P.twist = -a * .22 * k; P.y = Math.abs(Math.cos(c.v.ph)) * .06 * k;
    P.hx = -.1 + Math.sin(c.t * 1.9 + s) * .05; P.jaw = .22 + Math.max(0, Math.sin(c.t * 7 + s)) * .14;
    if (z.act == 'swing') {
      // rears back, then throws itself at the ankle, jaws first
      const t = (c.now - z.actT) / .7, up = ease(clamp(t / .4)), go = ease(clamp((t - .4) / .15)), back = ease(clamp((t - .7) / .3)), q = 1 - back;
      P.lean = (-.38 * up * (1 - go) + .34 * go) * q; P.y = (.22 * up * (1 - go) + .1 * go) * q;
      P.hx = (-.15 * up - .35 * go) * q; P.jaw = .22 + (up * (1 - go) * .8 + go * .05) * q;
      P.aL = P.aR = (-.9 * up * (1 - go) + .55 * go) * q; P.oL = .3 * up * q; P.oR = -P.oL; P.roll = P.twist = 0;
    } else if (z.act == 'hurt') { P.lean = -.22; P.hx = -.4; P.jaw = .6; P.aL = -.5; P.aR = -.3; }
    else if (z.act == 'rise') { P.aL = -1.5 + Math.sin(c.t * 11) * .4; P.aR = -1.5 - Math.sin(c.t * 11) * .4; }
  },
  extra(z, c) {
    const wag = Math.sin(c.t * (z.act == 'swing' ? 16 : 5) + z.seed % 7);
    c.piece('crawler_tail', c.joint(c.M, c.TORSO, 0, -.02, -.52, wag * .12, wag * .3, wag * .3));
  },
  parts: ['crawler_tail'],
};
