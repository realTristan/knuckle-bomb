// Team mates show through walls: a flat shape in the team colour, drawn only where something stands in front of it.

import * as THREE from 'three';

let marks: THREE.Mesh[] = [];
export function drawMates(X) {
  const G = X.G,
    me = G.self(),
    mine = X.team(G.me);
  let n = 0;
  for (const p of G.players.values()) {
    if (mine < 0 || p === me || !p.alive || X.team(p) !== mine) {
      continue;
    }
    let m = marks[n];
    if (!m) {
      // the kit throws geometry and material away with its layer
      m = marks[n] = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.5, 1.4, 4, 12),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0.45,
          depthFunc: THREE.GreaterDepth,
          depthWrite: false,
          fog: false,
        }),
      );
      m.renderOrder = 11;
      X.layer.add(m);
    }
    n++;
    (m.material as THREE.MeshBasicMaterial).color.set(X.TEAMC[mine]);
    m.visible = true;
    m.scale.setScalar(p.scale || 1);
    m.position.set(p.p.x, p.p.y + 1.2 * (p.scale || 1), p.p.z);
  }
  for (; n < marks.length; n++) {
    marks[n].visible = false;
  }
}
export const dropMates = () => (marks = []);
