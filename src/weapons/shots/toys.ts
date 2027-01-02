// Stand in shapes, built from simple geometry, for a flying thing whose baked mesh has not been downloaded yet.
// Each entry makes one coloured geometry (see toy() in weapons/util). Also handed to the packs as kit.toys.
import * as THREE from 'three';
import { toy } from '../util.ts';

// ---- look of each thing. The baked model wins, a toy version stands in until it exists
const S = (r, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(r, 14, 10).translate(x, y, z);

export const B = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const C = (a, b, h, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(a, b, h, 16).translate(x, y, z);

export const TOYS = {
  fist: () =>
    toy([
      [S(0.5, 0, 0, 0.1), '#ee2f78'],
      [S(0.22, 0.38, -0.05, 0.2), '#ee2f78'],
      [C(0.32, 0.36, 0.3).rotateX(1.57).translate(0, 0, -0.45), '#fff6e6'],
    ]),
  bee: () =>
    toy([
      [S(0.2), '#ffcb1f'],
      [C(0.205, 0.205, 0.07).rotateX(1.57), '#1c1230'],
      [S(0.08, 0, 0.03, 0.17), '#1c1230'],
      [S(0.13).scale(1, 0.2, 0.6).translate(0.17, 0.17, 0), '#e8fbff'],
      [S(0.13).scale(1, 0.2, 0.6).translate(-0.17, 0.17, 0), '#e8fbff'],
    ]),
  slice: () =>
    toy([
      [B(0.6, 0.5, 0.14), '#e8a94f'],
      [C(0.18, 0.18, 0.14).rotateX(1.57).translate(0.17, 0.28, 0), '#e8a94f'],
      [C(0.18, 0.18, 0.14).rotateX(1.57).translate(-0.17, 0.28, 0), '#e8a94f'],
      [B(0.46, 0.4, 0.17), '#ffdf9e'],
    ]),
  scoop: () =>
    toy([
      [S(0.3), '#8feaff'],
      [S(0.17, 0.1, 0.16, 0.06), '#ffb3d9'],
      [S(0.08, -0.1, 0.26, 0), '#ee2f78'],
    ]),
  plunge: () =>
    toy([
      [new THREE.CylinderGeometry(0.16, 0.36, 0.34, 16).rotateX(1.57).translate(0, 0, 0.1), '#e3271c'],
      [C(0.05, 0.05, 0.8).rotateX(1.57).translate(0, 0, -0.45), '#d9a441'],
    ]),
  ball8: () =>
    toy([
      [new THREE.IcosahedronGeometry(0.4, 1), '#cfd6ee'],
      [C(0.1, 0.1, 0.14, 0, 0.42, 0), '#ee2f78'],
    ]),
  jamjar: () =>
    toy([
      [C(0.42, 0.42, 0.7), '#d3134f'],
      [C(0.44, 0.44, 0.16, 0, 0.43, 0), '#ffcb1f'],
      [S(0.13, 0.17, -0.45, 0.05), '#8b1239'],
      [S(0.13, -0.17, -0.45, 0.05), '#8b1239'],
      [S(0.08, 0.14, 0.08, 0.4), '#1c1230'],
      [S(0.08, -0.14, 0.08, 0.4), '#1c1230'],
    ]),
  hole: () => toy([[S(0.55), '#0b0616']]),
  rock: () =>
    toy([
      [new THREE.IcosahedronGeometry(0.5, 1), '#6b4a45'],
      [S(0.2, 0.3, 0.25, 0.2), '#ff8a2a'],
      [S(0.17, -0.3, -0.1, 0.32), '#ffb01f'],
      [S(0.18, 0, -0.38, -0.2), '#ff8a2a'],
    ]),
  bomb: () =>
    toy([
      [S(0.6).scale(1, 1, 1.5), '#ffcb1f'],
      [B(1.3, 0.08, 0.5, 0, 0, -0.9), '#e3271c'],
      [B(0.08, 1.3, 0.5, 0, 0, -0.9), '#e3271c'],
    ]),
};
