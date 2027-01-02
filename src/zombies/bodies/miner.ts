// Driller (tools/zombies/miner.js): both hands on a road drill. Walking, it stands on its point in front of him, drilling
// he points it at the wall and shakes to pieces with it
import { reach } from './ward.ts';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = (k) => k * k * (3 - 2 * k),
  lerp = (a, b, k) => a + (b - a) * k;
const SH = [0.68, 0.9],
  HIP = 0.92,
  ARM = 1.02;
// where the grips are just now, and which way the drill points (0 down, -PI/2 straight ahead)
const at = { y: 1.3, z: 1, rx: 0 };
const build = {
  body: 'miner_body',
  skull: 'miner_head',
  jaw: 'a_jaw',
  arm: 'miner_arm',
  leg: 'miner_leg',
  legR: 'miner_leg2',
  head: 0.96,
  neck: [1.02, 0.14],
  sh: SH,
  hip: HIP,
  arms: [1.14, ARM, 1.14],
  legs: [1.25, 0.92, 1.2],
  wide: [1.14, 1, 1.1],
  stance: 0.14,
};
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') {
    return;
  }
  at.y = 1.3;
  at.z = 1.02;
  at.rx = -0.08;
  if (z.sk == 'drill') {
    const q = Math.sin(c.t * 47) * 0.05,
      w = Math.sin(c.t * 61) * 0.045;
    at.y = 1.42 + q;
    at.z = 0.9 + w;
    at.rx = -1.52 + q;
    P.lean = 0.3 + w;
    P.y += q;
    P.roll = q * 1.2;
    P.hx = -0.1 - w * 2;
    P.hz = q * 2;
    P.jaw = 0.55 + q * 4;
    P.lL = -0.34;
    P.lR = 0.4;
  } else if (z.act == 'swing') {
    // up over his head and down
    const k = clamp((c.now - z.actT) / 0.8, 0, 1),
      up = ease(clamp(k / 0.4, 0, 1)),
      down = clamp((k - 0.42) / 0.13, 0, 1),
      back = ease(clamp((k - 0.7) / 0.3, 0, 1));
    at.y = lerp(lerp(lerp(1.3, 2.25, up), 1.2, down), 1.3, back);
    at.z = lerp(lerp(0.95, 1.25, down), 1.02, back);
    at.rx = lerp(lerp(lerp(-0.08, -1.1, up), -0.9, down), -0.08, back);
    P.lean = lerp(-0.12 * up + 0.5 * down, 0.16, back);
  } else {
    const bob = Math.abs(Math.cos(c.v.ph)) * 0.07 * c.walk;
    at.y += bob;
    at.z += c.step * 0.04 * c.walk;
    P.lean = 0.18;
    P.twist *= 0.4;
  }
  // the grips in his fists: they sit half a fist above the drill's own
  for (const side of [1, -1]) {
    reach(P, side, side * 0.54, at.y, at.z, SH, HIP, ARM);
  }
}
function extra(z, c) {
  const rise = z.act == 'rise' || c.dead;
  c.K.setRGB(1, 1, 1);
  c.piece(
    'miner_drill',
    c.joint(c.M, c.ROOT, 0, rise ? 1.3 : at.y - c.P.y, rise ? 1.02 : at.z, rise ? -0.08 : at.rx, 0, 0),
  );
}
export default { kind: 'miner', build, pose, extra, parts: ['miner_drill'] };
