// Seesaw Squad (tools/zombies/seesaw.js): a seesaw across its back with a small one on each end. z.off & 1: plank,
// riders and bat are gone and it rubs its shoulders. A swing with them on turns the whole seesaw, bat first
import * as THREE from 'three';

const ALL = ['armL', 'armR'],
  PLANK = new THREE.Matrix4(),
  SEE = new THREE.Matrix4();
const ease = (k) => k * k * (3 - 2 * k),
  clamp = (k) => Math.max(0, Math.min(1, k)),
  mix = (a, b, k) => a + (b - a) * k;
// where a swing is: wound back, round, and home again
function sweep(z, c) {
  if (z.act != 'swing' || c.dead) {
    return null;
  }
  const k = (c.now - z.actT) / 1.4,
    wind = ease(clamp(k / 0.38)),
    go = ease(clamp((k - 0.42) / 0.18)),
    back = ease(clamp((k - 0.72) / 0.28));
  return { wind: wind * (1 - go), go: go * (1 - back), on: wind * (1 - back) };
}
// the plank on the body: height and depth, and how far out the riders sit
const Y = 1.34,
  Z = -0.52,
  X = 1.28;
export default {
  kind: 'seesaw',
  build: {
    body: 'seesaw_body',
    skull: 'seesaw_head',
    jaw: null,
    arm: 'seesaw_arml',
    leg: 'seesaw_leg',
    tall: 3.4,
    hip: 0.86,
    neck: [1.02, 0.24],
    head: 1.06,
    wide: [1.08, 1, 1.06],
    sh: [0.9, 1.1],
    legs: [1.5, 0.9, 1.4],
    stance: 0.14,
    off: () => ALL,
  },
  pose(z, P, c) {
    if (c.dead || z.act == 'rise') {
      return;
    }
    if (z.off & 1) {
      if (z.act == 'swing') {
        return;
      }
      // sore: head over to one side, then the other
      const s = Math.sin(c.t * 2.2 + (z.seed % 7));
      P.hz = s * 0.16;
      P.lean = 0.2;
      P.hx = 0.05;
      return;
    }
    const w = sweep(z, c),
      moving = z.act == 'walk' || z.act == 'run';
    // it rocks from foot to foot, and the seesaw with it
    P.roll = Math.sin(moving ? c.v.ph : c.t * 2 + (z.seed % 9)) * 0.09;
    P.lean = 0.1;
    P.hz = -P.roll * 0.5;
    P.hx = -0.06;
    P.y *= 0.4;
    P.twist *= 0.3;
    if (w) {
      P.twist = -0.55 * w.wind + 0.95 * w.go;
      P.lean = 0.1 + 0.12 * w.go;
      P.roll = 0.1 * w.go;
      P.y = 0;
    } else if (z.act == 'run') {
      P.lean = 0.22;
      P.hx = -0.16;
    }
  },
  extra(z, c) {
    const w = sweep(z, c);
    if (z.off & 1) {
      for (const side of [1, -1]) {
        const a = c.t * 7 + side * 1.6;
        // in a swing it has its hands free for you
        if (w) {
          c.piece(
            side > 0 ? 'seesaw_rubl' : 'seesaw_rubr',
            c.joint(c.M, c.TORSO, side * 0.9, 1.08, 0.1, -1.5 * w.go + 0.4 * w.wind, side * 0.25, 0, 1.12),
          );
        } else {
          c.piece(
            side > 0 ? 'seesaw_rubl' : 'seesaw_rubr',
            c.joint(c.M, c.TORSO, side * 0.95 + Math.cos(a) * 0.035, 1.12 + Math.sin(a) * 0.05, 0.02, 0, 0, 0, 1.12),
          );
        }
      }
      return;
    }
    // it is a seesaw: one end up, the other down, and round again. The arms that hold it go along
    const t = c.t * (z.act == 'walk' || z.act == 'run' ? 5.5 : 2.6) + (z.seed % 9),
      tip = Math.sin(t) * (w ? 0.02 : 0.09);
    const see = c.joint(SEE, c.TORSO, 0, Y, Z, 0, 0, tip);
    c.piece('seesaw_plank', c.joint(PLANK, see, 0, 0, 0, -c.P.lean + 0.22, 0, 0));
    c.piece('seesaw_arml', c.joint(PLANK, see, 0, -Y, -Z, 0, 0, 0));
    c.piece('seesaw_armr', PLANK);
    // the batter last, so that c.M is it for the bat
    for (const side of [1, -1]) {
      const hop = Math.max(0, Math.sin(t * 2 + (side > 0 ? Math.PI : 0)));
      c.joint(c.M, see, side * X, hop * 0.04, 0, -c.P.lean + hop * 0.06, 0, -tip * 0.6 - c.P.roll * 0.6);
      c.piece(side > 0 ? 'seesaw_kidb' : 'seesaw_kida', c.M);
    }
    // in its raised fist: up over its head, and down and forward in a swing
    const k = w ? w.on : 0;
    c.piece(
      'seesaw_bat',
      c.joint(
        c.M,
        c.M,
        -0.56,
        0.58,
        0.14,
        mix(-1.15, w ? mix(-0.6, 0.06, w.go) : 0, k),
        mix(-0.6, w ? mix(-1.5, -0.35, w.go) : 0, k),
        0,
      ),
    );
  },
  parts: ['seesaw_armr', 'seesaw_plank', 'seesaw_kida', 'seesaw_kidb', 'seesaw_bat', 'seesaw_rubl', 'seesaw_rubr'],
};
