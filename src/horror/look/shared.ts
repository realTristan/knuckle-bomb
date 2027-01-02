// Horror, the look: colours and counts, what is kept between frames (L), scratch vectors and small helpers.
// Careful: A, B, C, PV, SV, Q, M, E, K are scratch: never keep one over a call to another function.
import * as THREE from 'three';
import { V } from '../../core.ts';

// maps that say nothing about the night get this one
export const NIGHT = {
  top: '#070b1e',
  low: '#0c1224',
  fog: [1, 17],
  sun: ['#9db8ff', 0.2],
  hemi: ['#7088d8', '#241d3c', 0.15],
  moon: [40, 62, 35],
};
export const BLOOD = new THREE.Color('#3a030c'),
  ALARM = new THREE.Color('#ff3048'),
  DEEP = new THREE.Color('#06223a'),
  BOLT = new THREE.Color('#b9c8ff'),
  LAMP = new THREE.Color('#ffc45c');
export const FUR = new THREE.Color(),
  MOSTGLOW = 96,
  LAMPS = 24,
  BLIND = 9.5,
  RINGS = 30;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const UP = V(0, 1, 0),
  A = V(),
  B = V(),
  C = V(),
  PV = V(),
  SV = V(),
  Q = new THREE.Quaternion(),
  ONE = new THREE.Quaternion(),
  M = new THREE.Matrix4(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  K = new THREE.Color();

export const ghosts = [], // one sheet for every ghost on show
  ripples = [], // rings in the air (a boo, a noise)
  flashes = []; // flashes that are still fading
/** What the look of Horror keeps between frames. Made in init (look.ts) and prepare (look/night.ts). */
export const L: Record<string, any> = {
  G: undefined,
  root: undefined,
  N: null,
  dark: false,
  lamps: [],
  t: 0,
  bolt: 0,
  gloom: 0,
  boltT: 20,
  out: false,
  stow: 0,
  moon: undefined,
  glows: undefined,
  cones: undefined,
  pools: undefined,
  posts: undefined,
  bats: undefined,
  peels: undefined,
  torches: undefined,
  rings: undefined,
  beast: undefined,
  hand: undefined,
  eyes: null,
  heard: 0,
  claws: null,
  rakes: null,
  jaws: null,
  did: -9,
};

// Is my player unable to see far right now.
export const sightless = () => S().kind == 'howl' && S().monster === L.G.me && S().phase != 'wait';

// The state of the mode.
export const S = () => L.G.horror.s;
// A material that takes no light.
export const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...o });
// A material that only adds light.
export const light = (o = {}) =>
  basic({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o });

// ---------- small shapes ----------
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
// fades to black from the middle out (a pool) or from the tip on (a cone), which is nothing when it is added
export function fade(g, f) {
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    c.fill(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
