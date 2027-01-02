// Grinder (tools/zombies/skater.js). On foot the board hangs from his fist, riding it he stands on it bent at the knee
// (z.sk 'skate'), knocked off he lies on his back with it next to him ('wipe')
const PI = Math.PI;
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// how far down on his back he is
const flat = z => ease(z.sp / .12) * (1 - ease((z.sp - .85) / .15));
const push = (z, c) => Math.max(0, Math.sin(c.t * 5.5 + z.seed % 7));
export default {
  kind: 'skater',
  build: { body: 'skater_body', skull: 'skater_head', jaw: 'skater_jaw', arm: 'skater_arm', leg: 'skater_leg', neck: [1.04, .15], sh: [.55, .9], off: z => (z.sk == 'skate' ? ['legL'] : []) },
  pose(z, P, c) {
    if (c.dead) return;
    if (z.sk == 'skate') {
      const k = push(z, c);
      P.y = -.1 + k * .02; P.lean = .42; P.twist = -.45; P.roll = .05; P.hx = -.22; P.jaw = .45;
      P.aL = -1.25; P.oL = .75; P.aR = .55 + k * .3; P.oR = -.85; P.lL = 0; P.lR = .05 + k * .6;
    } else if (z.sk == 'wipe') {
      const k = flat(z), kick = Math.sin(c.t * 9) * .18;
      const to = (a, b) => a + (b - a) * k;
      P.y = to(P.y, -.66); P.lean = to(P.lean, -1.42); P.twist *= 1 - k; P.roll *= 1 - k; P.hx = to(P.hx, -.5); P.hz = to(P.hz, .3); P.jaw = to(P.jaw, .6);
      P.aL = to(P.aL, -2.6); P.aR = to(P.aR, -2.3); P.oL = to(P.oL, 1.25); P.oR = to(P.oR, -1.25); P.lL = to(P.lL, -2.05 + kick); P.lR = to(P.lR, -1.5 - kick);
    } else if (z.act == 'walk') { P.aR = P.aR * .3 - .1; P.oR = -.28; }
    else if (z.act == 'run') { P.aR = -.4 + c.step * .25; P.oR = -.35; }
  },
  extra(z, c) {
    const s = z.sk, speed = Math.min(1, (c.speed || 0) / 6), ride = !c.dead && s == 'skate';
    // the shirt tail
    const up = ride ? 1 : speed, wipe = !c.dead && s == 'wipe';
    if (!wipe && (ride || z.act == 'run')) c.piece('skater_flap', c.joint(c.M, c.TORSO, 0, .34, -.36, .22 + up * .8 + Math.sin(c.t * (7 + up * 12) + z.seed % 5) * (.07 + up * .12), 0, 0));
    if (ride) {
      c.piece('skater_bleg', c.joint(c.M, c.ROOT, .24, .95, 0, 0, 0, 0));
      c.piece('skater_board', c.joint(c.M, c.ROOT, .24, -c.P.y, .04, 0, 0, 0));
    } else if (wipe) {
      const k = flat(z);
      c.piece('skater_board', c.joint(c.M, c.ROOT, -1.15, -c.P.y + .3 + (1 - k) * .5, .1, 0, .35, Math.PI * k));
    } else {
      // carried: nose up, wheels out
      c.piece('skater_board', c.joint(c.M, c.ARM, -.34, -.86, .2, PI / 2 - .22, 0, -2.6, 1.08));
    }
  },
  parts: ['skater_flap', 'skater_bleg', 'skater_board'],
};
