// The head of the Horror monster, put together from the baked meshes (tools/beast.js). It is in monke body space: middle of the
// head at (0,2.16,.1), facing +z. The meshes are filled in when they arrive, so it can be built before they are here
import * as THREE from 'three';
import { G, clamp } from '../core.js';
import { toon, inkMat } from '../toon.js';

export const PARTS = ['beast_head', 'beast_jaw', 'beast_eyes'];
const EYE = 2.295;

export function makeHead(inkWidth) {
  const A = G.assets, mat = toon(), ink = inkMat(inkWidth), o = new THREE.Group();
  const part = (k, line) => {
    const m = new THREE.Mesh(A.geo[k], mat);
    if (line) m.add(new THREE.Mesh(A.ink[k], ink));
    return m;
  };
  o.skin = part('beast_head', true);
  o.eyes = part('beast_eyes');
  o.jaw = new THREE.Group();
  o.jaw.position.set(0, 1.88, .05);
  const jaw = part('beast_jaw', true);
  jaw.position.copy(o.jaw.position).negate();
  o.jaw.add(jaw);
  o.add(o.skin, o.eyes, o.jaw);
  // 0 closed, .75 wide open, 1 as far as it goes
  o.open = x => { o.jaw.rotation.x = clamp(x, 0, 1); };
  // 0 eyes open, 1 shut: they squash towards their own middle
  o.blink = x => { const s = 1 - .92 * clamp(x, 0, 1); o.eyes.scale.y = s; o.eyes.position.y = EYE * (1 - s); };
  return o;
}
