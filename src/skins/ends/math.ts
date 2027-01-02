// Numbers, easing and the scratch vectors that the files of the knockout shows share.
// Careful: A, B, C, D, H, R, Q and M are overwritten by anything that places a prop, never keep one.
import { clamp, V } from '../../core.ts';
import * as THREE from 'three';

// How a monke goes. The skin on the weapon that knocked it out picks one of these little shows. Only looks and sounds: nothing in
// here is known to the rules, so a show may be skipped, cut short or look different on another screen. README.md says how to add one.
//
// endOf(skin) -> name of its show or null, play(monke, skin, {...}) -> a running show {step(dt), stop()} or null (then the classic pop)
// A show moves the real monke (feet `off`, turns `rot`, `size`), bends and paints it with uniforms every body has (shade, below),
// and puts up props from the gear of the skins, drawn in one go for everybody: prop(name, ...) each frame, nothing to clean up.
export const PI = Math.PI;

export const TAU = PI * 2;

export const { sin, cos, max, min, abs, floor, exp } = Math;

export const MOST = 4;

export const FAR = 70; // shows at once, and how far away one is worth it

export const ss = (x, a, b) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

export const back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; // arrives a little too far and comes back

export const UP = V(0, 1, 0);

export const A = V();

export const B = V();

export const C = V();

export const D = V();

export const H = V();

export const R = V();

export const Q = new THREE.Quaternion();

export const Q2 = new THREE.Quaternion();

export const Q3 = new THREE.Quaternion();

export const E = new THREE.Euler(0, 0, 0, 'YXZ');

export const M = new THREE.Matrix4();
