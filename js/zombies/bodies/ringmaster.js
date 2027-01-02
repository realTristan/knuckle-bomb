// The Ringmaster (tools/zombies/ringmaster.js). Cracks his whip, bows to fire the cannon on his back, and takes his
// hat off to call the clowns out
import * as THREE from 'three';
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const AT = new THREE.Matrix4(), HAND = new THREE.Vector3(), SIZE = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const doing = (z, c) => !c.dead && z.sp > 0 ? z.sk : '';
export default {
  kind: 'ringmaster',
  build: { body: 'ringmaster_body', skull: 'ringmaster_head', jaw: 'ringmaster_jaw', arm: 'ringmaster_arm', leg: 'ringmaster_leg', on: ['ringmaster_face'],
    hip: .88, legs: [1.12, .93, 1.1], head: .84, neck: [1.22, .2], sh: [.68, .98], stance: .08, tall: 3.15, vary: .06 },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') return;
    if (z.act == 'walk') {
      // he struts: chin up, left hand held out to the crowd
      P.lean = .02; P.hx -= .02; P.hz *= .5;
      P.aL = -.5 + c.sway * .12; P.oL = .55; P.aR = -.3 - c.step * .15 * c.walk; P.oR = -.3;
    }
    const sp = z.sp, sk = doing(z, c), end = ease((sp - .82) / .18);
    if (sk == 'whip') {
      const wind = ease(sp / .4), go = ease((sp - .46) / .07);
      P.aR = mix(mix(mix(P.aR, -3.5, wind), -1.35, go), P.aR, end);
      P.oR = mix(P.oR, -.5, wind * (1 - end));
      P.twist = (-.6 * wind + 1.05 * go) * (1 - end);
      P.lean = mix(P.lean - .18 * wind + .55 * go, P.lean, end); P.jaw = mix(P.jaw, .6, go * (1 - end));
    } else if (sk == 'cannon') {
      const bow = ease(sp / .4) * (1 - end), kick = Math.max(0, 1 - Math.abs(sp - .65) / .06);
      P.lean = mix(P.lean, 1.32 - kick * .25, bow); P.twist *= 1 - bow; P.roll *= 1 - bow;
      // head up out of the bow, arms swept back like an entertainer
      P.hx = mix(P.hx, -.15, bow); P.aL = mix(P.aL, .75, bow); P.aR = mix(P.aR, .75, bow); P.oL = mix(P.oL, .85, bow); P.oR = mix(P.oR, -.85, bow);
      P.y -= .08 * bow;
    } else if (sk == 'summon') {
      const up = ease(sp / .35) * (1 - end);
      P.aL = mix(P.aL, -2.85, up); P.oL = mix(P.oL, .42, up); P.aR = mix(P.aR, -.6, up); P.oR = mix(P.oR, -.9, up);
      P.lean = mix(P.lean, -.16, up); P.hx = mix(P.hx, -.3, up); P.jaw = mix(P.jaw, .55 + Math.sin(c.t * 14) * .15, up);
    }
  },
  extra(z, c) {
    const k = this.build, sk = doing(z, c), sp = z.sp, P = c.P;
    c.K.setRGB(1, 1, 1);
    // the hat: on his head, or held high in his left hand
    if (sk == 'summon' && sp > .12 && sp < .92) {
      c.joint(c.M, c.TORSO, k.sh[0], k.sh[1], 0, P.aL - P.lean, 0, P.oL);
      c.joint(c.M, c.M, .08, -1.5, .22, -P.aL + .25, 0, -P.oL - .25, .9);
      c.piece('ringmaster_hat', c.M);
      if (c.tick && sp > .55 && sp < .8) {
        HAND.setFromMatrixPosition(c.M);
        for (let i = 0; i < 5; i++) c.bit('cube', HAND.x, HAND.y + .4, HAND.z, Math.random() * 6 - 3, 3 + Math.random() * 5, Math.random() * 6 - 3, .1 + Math.random() * .08, .6, ['#ffcb1f', '#ee2f78', '#4be1ff', '#8dff3c'][Math.random() * 4 | 0], 12);
      }
    } else c.piece('ringmaster_hat', c.joint(c.M, c.HEAD, .03, 1.1, -.05, -.07, 0, .1));
    // the cannon rides his right shoulder; as he bows it comes level over his head
    const fire = sk == 'cannon' ? ease(sp / .4) * (1 - ease((sp - .82) / .18)) : 0, kick = sk == 'cannon' ? Math.max(0, 1 - Math.abs(sp - .64) / .07) : 0;
    c.joint(c.M, c.TORSO, -.56, .62 - kick * .2, mix(-.7, -.98, fire), mix(-.22, .2, fire), 0, mix(.12, 0, fire));
    c.piece('ringmaster_cannon', c.M);
    if (kick > .2 && c.tick) {
      HAND.set(0, 1.8, 0).applyMatrix4(c.M);
      for (let i = 0; i < 4; i++) c.bit('puff', HAND.x, HAND.y, HAND.z, Math.random() * 4 - 2, Math.random() * 3, Math.random() * 4 - 2, .5 + Math.random() * .4, .6, i ? '#d8d2e6' : '#ffb02e', 0, '#6a6282', .9);
    }
    // the whip: coiled, or let out behind him and then ahead
    const out = sk == 'whip' && sp > .14 && sp < .85;
    if (!out) return c.piece('ringmaster_coil', c.joint(c.M, c.ARM, -.02, -1.25, .2, -(P.aR - P.lean) * .35, 0, -P.oR * .6));
    const go = ease((sp - .45) / .09);
    HAND.set(-.02, -1.25, .2).applyMatrix4(c.ARM);
    const size = z.scale || 1;
    // behind him and drooping, over the top, then straight out in front
    E.set(mix(.35, -2.9, 1 - go) * (1 - go) + .16 * go, z.yaw + Math.PI, 0);
    AT.compose(HAND, Q.setFromEuler(E), SIZE.setScalar(size * (.8 + .2 * go)));
    c.piece('ringmaster_lash', AT);
  },
  parts: ['ringmaster_hat', 'ringmaster_cannon', 'ringmaster_coil', 'ringmaster_lash'],
};
