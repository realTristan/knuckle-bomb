// Vectors and one quaternion that the flying things reuse, so that a frame makes no garbage.
// Careful: never keep one of these across a call into another function of shots/, it may overwrite it.
import { V } from '../../core.ts';
import * as THREE from 'three';

export const d1 = V();

export const d2 = V();

export const d3 = V();

export const vv = V();

export const Z = V(0, 0, 1);

export const q1 = new THREE.Quaternion();
