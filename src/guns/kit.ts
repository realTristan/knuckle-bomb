// What the weapon packs build with: small helpers from here, and hit tests, flying things, damage and view helpers
// that weapons.js, weapons/shots.js, weapons/combat.js and weapons/view.js add when they load.
// Packs use it inside their functions only, so nothing imports in circles. The list is in README.md.
import * as THREE from 'three';
import { G, V, arr, clamp, rr, pick, rng } from '../core.ts';
import * as util from '../weapons/util.ts';
import type { ArmsKit } from '../types/arms.ts';
export const bump = (k, from = 0, to = 1) =>
  k <= from || k >= to ? 0 : Math.sin(((k - from) / (to - from)) * Math.PI);
export const ease = (k) => {
  if (k <= 0) {
    return 0;
  } else if (k >= 1) {
    return 1;
  } else {
    return k * k * (3 - 2 * k);
  }
};
// 0 before a, 1 after b, smooth between
export const ramp = (k, a, b) => ease((k - a) / (b - a));
// turn a part of a gun around a point in gun space, for a hinge or an axle
const q = new THREE.Vector3();
export function hinge(o, axis, angle, x = 0, y = 0, z = 0) {
  o.rotation.set(0, 0, 0);
  o.rotation[axis] = angle;
  o.position.set(x, y, z).sub(q.set(x, y, z).applyEuler(o.rotation));
}
// make it grow out of a point
export function grow(o, s, x = 0, y = 0, z = 0) {
  o.scale.setScalar(Math.max(s, 0.001));
  o.position.set(x * (1 - s), y * (1 - s), z * (1 - s));
}
export const BASE = { THREE, G, V, arr, clamp, rr, pick, rng, bump, ease, ramp, hinge, grow, ...util };
/** The same object as BASE. The other halves of it are added by Object.assign where they are made. */
export const kit = BASE as ArmsKit;
