// The heads of the four Horror monsters, put together from the baked meshes (tools/beast.js). Each is in monke body space: middle of
// the head at (0,2.16,.1), facing +z. The meshes are filled in when they arrive, so it can be built before they are here
import * as THREE from 'three';
import { G, V, clamp } from '../core.js';
import { toon, inkMat } from '../toon.js';

// pre: the first part of the mesh names. jaw: where it turns. eye: half way apart, height, depth. slide: the jaw drops instead of turning
export const HEADS = {
  saw: { pre: 'beast', jaw: [0, 1.88, .05], eye: [.285, 2.295, .95], glow: '#ff8a1e' },
  stalk: { pre: 'beast_stalk', jaw: [0, 2.0, .08], eye: [.17, 2.33, .78], glow: '#dff4ff' },
  howl: { pre: 'beast_howl', jaw: [0, 1.93, .06], eye: [.12, 1.9, .82], glow: '#ff4a2e' },
  puppet: { pre: 'beast_doll', jaw: [0, 1.9, .4], eye: [.25, 2.27, .86], glow: '#ff5ab0', slide: true },
};
export const PARTS = [...Object.values(HEADS).flatMap(h => ['head', 'jaw', 'eyes'].map(k => `${h.pre}_${k}`)),
  ...['stalk', 'howl', 'doll'].flatMap(k => [`beast_${k}_back`, `beast_${k}_hand`]), 'beast_puppet'];

// one baked mesh with its outline
export function part(k, mat, ink) {
  const m = new THREE.Mesh(G.assets.geo[k], mat);
  if (ink) m.add(new THREE.Mesh(G.assets.ink[k], ink));
  return m;
}
export function makeHead(kind, inkWidth) {
  const H = HEADS[kind] || HEADS.saw, mat = toon(), ink = inkMat(inkWidth), o = new THREE.Group(), y = H.eye[1];
  o.skin = part(`${H.pre}_head`, mat, ink);
  o.eyes = part(`${H.pre}_eyes`, mat);
  o.jaw = new THREE.Group();
  o.jaw.position.set(...H.jaw);
  const jaw = part(`${H.pre}_jaw`, mat, ink);
  jaw.position.copy(o.jaw.position).negate();
  o.jaw.add(jaw);
  o.add(o.skin, o.eyes, o.jaw);
  // 0 closed, .75 wide open, 1 as far as it goes
  o.open = x => { const k = clamp(x, 0, 1); if (H.slide) o.jaw.position.y = H.jaw[1] - k * .34; else o.jaw.rotation.x = k; };
  // 0 eyes open, 1 shut: they squash towards their own middle. A mouth that glows does not blink
  o.blink = x => { if (kind == 'howl') return; const s = 1 - .92 * clamp(x, 0, 1); o.eyes.scale.y = s; o.eyes.position.y = y * (1 - s); };
  o.eyeAt = [-1, 1].map(s => V(s * H.eye[0], y, H.eye[2]));
  o.glow = H.glow;
  return o;
}
