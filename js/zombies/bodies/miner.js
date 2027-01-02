// Driller (tools/zombies/miner.js): both hands on a road drill. Walking, it stands on its point in front of him, drilling
// he points it at the wall and shakes to pieces with it
import { reach } from './ward.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
const SH = [.68, .9], HIP = .92, ARM = 1.02;
// where the grips are just now, and which way the drill points (0 down, -PI/2 straight ahead)
const at = { y: 1.3, z: 1, rx: 0 };
const build = { body: 'miner_body', skull: 'miner_head', jaw: 'a_jaw', arm: 'miner_arm', leg: 'miner_leg', legR: 'miner_leg2', head: .96, neck: [1.02, .14], sh: SH, hip: HIP,
  arms: [1.14, ARM, 1.14], legs: [1.25, .92, 1.2], wide: [1.14, 1, 1.1], stance: .14 };
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') return;
  at.y = 1.3; at.z = 1.02; at.rx = -.08;
  if (z.sk == 'drill') {
    const q = Math.sin(c.t * 47) * .05, w = Math.sin(c.t * 61) * .045;
    at.y = 1.42 + q; at.z = .9 + w; at.rx = -1.52 + q;
    P.lean = .3 + w; P.y += q; P.roll = q * 1.2; P.hx = -.1 - w * 2; P.hz = q * 2; P.jaw = .55 + q * 4; P.lL = -.34; P.lR = .4;
  } else if (z.act == 'swing') {
    // up over his head and down
    const k = clamp((c.now - z.actT) / .8, 0, 1), up = ease(clamp(k / .4, 0, 1)), down = clamp((k - .42) / .13, 0, 1), back = ease(clamp((k - .7) / .3, 0, 1));
    at.y = lerp(lerp(lerp(1.3, 2.25, up), 1.2, down), 1.3, back); at.z = lerp(lerp(.95, 1.25, down), 1.02, back); at.rx = lerp(lerp(lerp(-.08, -1.1, up), -.9, down), -.08, back);
    P.lean = lerp(-.12 * up + .5 * down, .16, back);
  } else {
    const bob = Math.abs(Math.cos(c.v.ph)) * .07 * c.walk;
    at.y += bob; at.z += c.step * .04 * c.walk; P.lean = .18; P.twist *= .4;
  }
  // the grips in his fists: they sit half a fist above the drill's own
  for (const side of [1, -1]) reach(P, side, side * .54, at.y, at.z, SH, HIP, ARM);
}
function extra(z, c) {
  const rise = z.act == 'rise' || c.dead;
  c.K.setRGB(1, 1, 1);
  c.piece('miner_drill', c.joint(c.M, c.ROOT, 0, rise ? 1.3 : at.y - c.P.y, rise ? 1.02 : at.z, rise ? -.08 : at.rx, 0, 0));
}
export default { kind: 'miner', build, pose, extra, parts: ['miner_drill'] };
