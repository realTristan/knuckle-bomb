// Ankle Biter (tools/zombies/crawler.js): no legs, it rows itself along the ground on its elbows
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => x * x * (3 - 2 * x);
export default {
  kind: 'crawler',
  build: {
    body: 'crawler_body',
    skull: 'crawler_head',
    jaw: 'a_jaw',
    armL: 'crawler_arml',
    armR: 'crawler_armr',
    arm: 'crawler_arml',
    leg: null,
    on: ['crawler_shoe'],
    tall: 1.5,
    head: 0.8,
    neck: [0.15, 0.34],
    sh: [0.46, 0.37],
    hip: 0.36,
  },
  pose(z, P, c) {
    if (c.dead) {
      return;
    }
    const s = z.seed % 997,
      move = z.act == 'walk' || z.act == 'run' || z.act == 'climb',
      k = move ? Math.max(0.25, c.walk) : 0,
      a = Math.sin(c.v.ph);
    // one arm at a time: lifted and thrown forward, then pulled through while the other reaches
    const reach = (x) => -0.68 * Math.max(0, x) + 0.22 * Math.max(0, -x);
    P.aL = reach(a) * k;
    P.aR = reach(-a) * k;
    P.oL = 0.14 + 0.3 * Math.max(0, Math.cos(c.v.ph)) * k;
    P.oR = -0.14 - 0.3 * Math.max(0, -Math.cos(c.v.ph)) * k;
    P.lean = 0.03;
    P.roll = a * 0.13 * k;
    P.twist = -a * 0.22 * k;
    P.y = Math.abs(Math.cos(c.v.ph)) * 0.06 * k;
    P.hx = -0.1 + Math.sin(c.t * 1.9 + s) * 0.05;
    P.jaw = 0.22 + Math.max(0, Math.sin(c.t * 7 + s)) * 0.14;
    if (z.act == 'swing') {
      // rears back, then throws itself at the ankle, jaws first
      const t = (c.now - z.actT) / 0.7,
        up = ease(clamp(t / 0.4)),
        go = ease(clamp((t - 0.4) / 0.15)),
        back = ease(clamp((t - 0.7) / 0.3)),
        q = 1 - back;
      P.lean = (-0.38 * up * (1 - go) + 0.34 * go) * q;
      P.y = (0.22 * up * (1 - go) + 0.1 * go) * q;
      P.hx = (-0.15 * up - 0.35 * go) * q;
      P.jaw = 0.22 + (up * (1 - go) * 0.8 + go * 0.05) * q;
      P.aL = P.aR = (-0.9 * up * (1 - go) + 0.55 * go) * q;
      P.oL = 0.3 * up * q;
      P.oR = -P.oL;
      P.roll = P.twist = 0;
    } else if (z.act == 'hurt') {
      P.lean = -0.22;
      P.hx = -0.4;
      P.jaw = 0.6;
      P.aL = -0.5;
      P.aR = -0.3;
    } else if (z.act == 'rise') {
      P.aL = -1.5 + Math.sin(c.t * 11) * 0.4;
      P.aR = -1.5 - Math.sin(c.t * 11) * 0.4;
    }
  },
  extra(z, c) {
    const wag = Math.sin(c.t * (z.act == 'swing' ? 16 : 5) + (z.seed % 7));
    c.piece('crawler_tail', c.joint(c.M, c.TORSO, 0, -0.02, -0.52, wag * 0.12, wag * 0.3, wag * 0.3));
  },
  parts: ['crawler_tail'],
};
