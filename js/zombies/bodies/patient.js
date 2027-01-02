// Gas Guzzler (tools/zombies/patient.js): the drip stand rolls along on his right, in his fist, until it is shot off him.
// It stands still under his wobbling so that its bottle stays where it can be hit (x -.9, y 1.5)
import { reach } from './ward.js';
const build = { body: 'patient_body', skull: 'patient_head', jaw: 'a_jaw', arm: 'patient_arm', armR: 'patient_armR', leg: 'patient_leg2', legR: 'patient_leg', head: .94, sh: [.6, .9], arms: [.9, 1.02, .9], vary: .1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function pose(z, P, c) {
  if (c.dead || z.act == 'rise') return;
  const off = z.off & 1;
  if (z.act == 'walk') {
    // a waddle, belly first
    P.lean = -.02; P.roll += c.step * .12 * c.walk; P.hz = .16 + c.sway * .07; P.hx = .02;
    P.aL = -.16 + c.step * .35 * c.walk; P.oL = .42;
    if (off) { P.aR = -.16 - c.step * .35 * c.walk; P.oR = -.42; P.lean = .22; }
  }
  if (!off) {
    // the right fist stays on the pole, whatever the rest of him does
    if (z.act == 'swing') P.lean = clamp(P.lean, -.1, .25);
    P.twist *= .3;
    reach(P, -1, -1.2, 2.0, .86, build.sh, .95, build.arms[1]);
  }
}
function extra(z, c) {
  if (z.off & 1 || z.act == 'rise' && c.now - z.actT < .6) return;
  c.K.setRGB(1, 1, 1);
  const rattle = z.act == 'walk' ? Math.sin(c.v.ph * 3) * .012 : 0;
  c.piece('patient_stand', c.joint(c.M, c.ROOT, -.9, z.act == 'rise' ? 0 : -c.P.y, 0, 0, 0, rattle));
}
export default { kind: 'patient', build, pose, extra, parts: ['patient_stand'] };
