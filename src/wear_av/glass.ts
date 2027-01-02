// See-through parts, made once and shared by everybody who wears them.
import * as THREE from 'three';
import { PI } from './common.ts';

// one glass for everybody: clear in the middle, bright at the rim, with a window shine
let glass;
// the cracked glass over patient zero's brain
let cap;
// the beekeeper's net: a fine square mesh, thin enough to see who is in it
let net;
export const globe = () =>
  glass ||
  (glass = new THREE.Mesh(
    new THREE.SphereGeometry(1.08, 24, 18),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 N, V; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); N = normalMatrix * normal; V = -m.xyz; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec3 N, V; void main() {
    vec3 n = normalize(N); float e = 1. - abs(dot(n, normalize(V))), s = smoothstep(.955, .975, dot(n, normalize(vec3(-.45, .55, .7))));
    gl_FragColor = vec4(mix(vec3(.72, .9, 1.), vec3(1.), s), .05 + .6 * e * e * e + .6 * s); }`,
    }),
  ));
export const dome = () =>
  (
    cap ||
    (cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 28, 12, 0, PI * 2, 0, PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec3 N, V, P; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); N = normalMatrix * normal; V = -m.xyz; P = position / .49; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `varying vec3 N, V, P;
    float line(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
    void main() {
      vec3 n = normalize(N); float e = 1. - abs(dot(n, normalize(V))), s = smoothstep(.95, .975, dot(n, normalize(vec3(-.45, .55, .7))));
      float c = 9.;
      if (P.z > 0.) {
        vec2 p = P.xy, o = vec2(.42, .6);
        c = min(c, min(line(p, o, vec2(.2, .72)), line(p, vec2(.2, .72), vec2(.14, .93))));
        c = min(c, min(line(p, o, vec2(.5, .38)), line(p, vec2(.5, .38), vec2(.38, .2))));
        c = min(c, min(line(p, o, vec2(.68, .64)), line(p, vec2(.68, .64), vec2(.94, .34))));
        c = min(c, line(p, o, vec2(.26, .5)));
      }
      float k = 1. - smoothstep(.012, .03, c);
      gl_FragColor = vec4(mix(mix(vec3(.62, 1., .66), vec3(1.), s), vec3(1.), k), max(.1 + .65 * e * e + .6 * s, k * .95));
    }`,
      }),
    ))
  ).clone();
export const veil = () =>
  net ||
  (net = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 0.8, 1.2, 40, 1, true).scale(1, 1, 0.96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      extensions: { derivatives: true },
      vertexShader: `varying vec2 U; void main() { U = uv * vec2(34., 8.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 U; void main() {
    vec2 w = fwidth(U), d = abs(fract(U) - .5); vec2 l = smoothstep(.5 - .09 - w, .5 - .09 + w, d);
    float k = max(l.x, l.y);
    gl_FragColor = vec4(mix(vec3(.94, .96, 1.), vec3(.36, .33, .48), k), .07 + .34 * k); }`,
    }),
  ));
