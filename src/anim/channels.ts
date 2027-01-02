// A pose is 31 numbers (channels). Every pose function writes them into the one array P, the animator blends them.
// hands are metres from the shoulder in chest space (HG=1 means flat space, for hands on the floor). side 0 is the right
// (-x), 1 the left (+x). feet are metres from where they stand, plus toe pitch. head rotation is flat space so it stays
// level. UP is where a carried gun points: -1 down, 0 ahead, 1 up, 2 slung on the back.
// Careful: a pose must set everything it cares about, P is zeroed before each one.
import * as THREE from 'three';
import { clamp } from '../core.ts';

export const Q = () => new THREE.Quaternion(),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const cl = clamp,
  mix = (a, b, t) => a + (b - a) * t,
  ss = (x, a, b) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
export const sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  TAU = PI * 2;
// channels of a pose
export const HP = 0,
  HR = 3,
  CR = 6,
  HD = 9,
  HA = 12,
  HG = 18,
  FT = 20,
  AIM = 28,
  AIML = 29,
  UP = 30,
  N = 31;
// hands are metres from the shoulder in chest space (HG=1 means flat space, for hands on the floor). side 0 is the right (-x), 1 the left (+x)
// UP is where a carried gun points: -1 down, 0 ahead, 1 up, 2 slung on the back
// feet are metres from where they stand, plus toe pitch. head rotation is flat space so it stays level
export const P = new Float32Array(N),
  A = new Float32Array(N);
export const hand = (i, out, y, z, g = 0) => {
  const o = HA + i * 3;
  P[o] = (i ? 1 : -1) * out;
  P[o + 1] = y;
  P[o + 2] = z;
  P[HG + i] = g;
};
export const foot = (i, out, y, z, pitch = 0) => {
  const o = FT + i * 4;
  P[o] = (i ? 1 : -1) * out;
  P[o + 1] = y;
  P[o + 2] = z;
  P[o + 3] = pitch;
};
export const set3 = (o, x, y, z) => {
  P[o] = x;
  P[o + 1] = y;
  P[o + 2] = z;
};
