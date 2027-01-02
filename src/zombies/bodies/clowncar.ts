// The clown car (tools/zombies/clowncar.js). No legs: it rolls, bounces on its springs and rears up before it rams
import * as THREE from 'three';
const CAR = new THREE.Matrix4(),
  PI = Math.PI;
const parts = ['clowncar_body', 'clowncar_wheel', 'clowncar_muga', 'clowncar_mugb', 'clowncar_gam', 'clowncar_wave'];
// what sticks out: part, where, how it is turned, size, how much it flails
const LOAD: [string, number, number, number, number, number, number, number, number][] = [
  ['muga', 0, 1.68, -0.16, 0.05, 0, -0.08, 1.08, 1],
  ['mugb', 1.0, 1.18, 0.02, 0.12, 0.75, -0.5, 1, 1.4],
  ['muga', -1.02, 1.14, -0.34, 0.1, -1.2, 0.55, 0.92, 1.2],
  ['gam', -0.14, 1.3, -1.12, -1.15, 0.15, 0.3, 1, 2],
  ['gam', 0.24, 1.24, -1.12, -1.75, -0.2, -0.35, 0.95, 2.4],
  ['wave', -0.86, 1.4, -0.02, 0.15, -0.3, 0.95, 1, 3],
];
export default {
  kind: 'clowncar',
  build: { body: null, skull: null, jaw: null, arm: null, leg: null, hip: 0.01, tall: 2.5, vary: 0.05 },
  pose(z, P) {
    P.lean = 0;
    P.twist = 0;
    P.roll = 0;
  },
  extra(z, c) {
    const ph = c.v.ph,
      live = c.dead ? 0 : 1,
      go = live * Math.min(1, c.v.speed / 2),
      s = z.seed % 97;
    let y = Math.abs(Math.sin(ph * 1.3)) * 0.11 * go + Math.sin(c.t * 31 + s) * 0.012 * live;
    let pitch = Math.sin(ph * 1.3 + 1) * 0.035 * go,
      roll = Math.sin(ph * 0.65) * 0.055 * go;
    if (live && z.act == 'swing') {
      const k = Math.min(1, (c.now - z.actT) / 0.9);
      pitch =
        k < 0.45
          ? -0.3 * Math.sin(((k / 0.45) * PI) / 2)
          : -0.3 * Math.max(0, 1 - (k - 0.45) / 0.15) + 0.12 * Math.sin((Math.max(0, k - 0.6) / 0.4) * PI);
      y += Math.max(0, -pitch) * 1.1;
    }
    if (live && z.act == 'hurt') {
      roll += Math.sin(c.t * 37) * 0.06;
    }
    c.joint(CAR, c.ROOT, 0, y, 0, pitch, 0, roll);
    c.piece('clowncar_body', CAR);
    for (const [name, x, py, pz, rx, ry, rz, size, wild] of LOAD) {
      const w = Math.sin(c.t * 5 + wild * 7 + s) * live,
        b = Math.sin(ph * 1.3 - 1 + wild) * go;
      c.piece(
        'clowncar_' + name,
        c.joint(
          c.M,
          CAR,
          x,
          py + b * 0.05,
          pz,
          rx + b * 0.06 * wild,
          ry + (wild == 1 ? w * 0.5 : 0),
          rz + w * 0.06 * wild,
          size,
        ),
      );
    }
    // the wheels stay on the road
    for (const side of [1, -1]) {
      for (const wz of [-0.88, 0.9]) {
        c.joint(c.M, c.ROOT, side * 0.98, 0.45, wz, 0, side > 0 ? 0 : PI, 0);
        c.piece('clowncar_wheel', c.joint(c.M, c.M, 0, 0, 0, side * ph * 0.85, 0, 0));
      }
    }
  },
  parts,
};
