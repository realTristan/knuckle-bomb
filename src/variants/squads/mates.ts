// Team mates show through walls: a flat shape in the team colour, drawn only where something stands in front of it.
// Careful: only while the eye cannot see them, or the shape also lies over their own body.

import * as THREE from 'three';

let marks: THREE.Mesh[] = [];
const to = new THREE.Vector3();
// is a wall between my eye and their middle
function hidden(G, p) {
  to.set(p.p.x, p.p.y + 1.4 * (p.scale || 1), p.p.z).sub(G.cam.position);
  const far = to.length();
  return far > 1 && !!G.world.ray?.(G.cam.position, to.divideScalar(far), far - 0.8);
}
export function drawMates(X) {
  const G = X.G,
    me = G.self(),
    mine = X.team(G.me);
  let n = 0;
  for (const p of G.players.values()) {
    if (mine < 0 || p === me || !p.alive || X.team(p) !== mine || !hidden(G, p)) {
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
