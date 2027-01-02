// Crown, ring, beam and pads as meshes, and their frame update. crownMesh() is also used by Gun climb.
import * as THREE from 'three';
import { PAL } from '../../core.ts';
import { thing } from '../../world/build.ts';
import { kit, R, PAD_R, setKit, G, T, pads } from './state.ts';

// ---------- what is drawn ----------
const solid = (geo, color, op = 1) => {
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: op < 1,
      opacity: op,
      depthWrite: op >= 1,
      side: THREE.DoubleSide,
    }),
  );
  m.userData.shared = true;
  return m;
};
// the big gold crown. Its shape is shared and kept for the whole page, so the room's clearing away leaves it alone
export function crownMesh() {
  const crown = thing('modes_crown');
  crown.traverse((q) => {
    q.userData.shared = true;
  });
  const g = new THREE.Group();
  g.add(crown);
  return g;
}
// Builds the meshes once per page
export function make() {
  if (kit) {
    return kit;
  }
  const group = new THREE.Group(),
    floor = new THREE.Group();
  const ring = solid(new THREE.TorusGeometry(R, 0.2, 10, 48).rotateX(Math.PI / 2), PAL.yel);
  const edge = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.3, 10, 48).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide }),
  );
  edge.userData.shared = true;
  const disc = solid(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), PAL.yel, 0.2),
    wave = solid(new THREE.TorusGeometry(R, 0.08, 6, 48).rotateX(Math.PI / 2), PAL.yel, 0.6);
  floor.add(ring, edge, disc, wave);
  const beam = solid(new THREE.CylinderGeometry(0.9, 0.9, 44, 16, 1, true).translate(0, 30, 0), PAL.yel, 0.22);
  const crown = crownMesh();
  group.add(floor, beam);
  const jumps = [0, 1, 2, 3].map(() => {
    const g = new THREE.Group(),
      up = thing('modes_arrow', PAL.cyan);
    // it points up: where this pad throws
    up.rotation.z = Math.PI;
    up.scale.setScalar(0.85);
    const base = thing('common_pad');
    base.scale.setScalar(PAD_R / 1.85);
    g.add(base, up);
    return { g, up };
  });
  return setKit({
    group,
    floor,
    wave,
    crown,
    jumps,
    color: 0,
    tint: [ring.material, disc.material, wave.material, beam.material],
  });
}
// the crown flashes while the floor is about to drop or it is fought over, else it shows who has it
function crownColour(danger) {
  const blink = (G.time * 6) % 1 < 0.5;
  if (danger) {
    return blink ? PAL.pink : PAL.orange;
  }
  if (T.state == 2) {
    return blink ? PAL.pink : PAL.cream;
  }
  if (T.state == 1) {
    return T.holder == G.me ? PAL.green : PAL.pink;
  }
  return PAL.yel;
}
// what the box on top says about the crown: the worst news first
export function holderText(h, left) {
  if (T.final) {
    return 'Boom';
  }
  if (!T.n) {
    return 'Get ready';
  }
  if (T.gone) {
    return 'Tower down';
  }
  if (left) {
    return (T.kind == 'all' ? 'Blows in ' : 'Floor drops ') + left;
  }
  if (T.state == 2) {
    return 'Contested';
  }
  if (!h) {
    return 'Grab it';
  }
  // the crown beside it says the rest, and a long name must fit
  return h.id == G.me ? 'You hold it' : h.name;
}
// Places and colours them each frame
export function paintZone() {
  const K = kit,
    on = T.n > 0 && !T.gone && !T.final;
  K.group.visible = K.crown.visible = on;
  for (let i = 0; i < K.jumps.length; i++) {
    const q = on && pads[i],
      J = K.jumps[i];
    J.g.visible = !!q;
    if (!q) {
      continue;
    }
    J.g.position.copy(q);
    J.up.position.y = 1.2 + ((G.time * 2 + i * 0.25) % 1) * 1.4;
  }
  if (!on) {
    return;
  }
  K.group.position.set(T.p.x, 0, T.p.z);
  K.floor.position.y = T.top + 0.12;
  const danger = T.boom > 0,
    w = (G.time * (danger ? 2.5 : 0.8)) % 1;
  K.wave.scale.setScalar(0.25 + w * 0.75);
  K.wave.position.y = w * 1.4;
  // the crown rides on the one who holds it
  const h = T.holder && G.players.get(T.holder);
  if (h) {
    K.crown.position.set(h.p.x, h.p.y + 4.3 * h.scale, h.p.z);
  } else {
    K.crown.position.set(T.p.x, T.top + 6.5 + Math.sin(G.time * 2.4) * 0.35, T.p.z);
  }
  K.crown.scale.setScalar(h ? 0.6 : 1);
  K.crown.rotation.y = G.time * 1.2;
  const c = crownColour(danger);
  if (K.color != c) {
    K.color = c;
    for (const m of K.tint) {
      m.color.set(c);
    }
  }
}
