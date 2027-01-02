// Finding two fair base places on any map and building them: plinth, banana, beam, wall blocks, glow of the thief.
import * as THREE from 'three';
import { V } from '../../core.ts';
import { paint } from '../../rules.ts';
import { toon, inkMat } from '../../toon.ts';
import { thing } from '../../world/build.ts';
import { G, X, T, base, made, BASE, setMade, N, INK, wall, COLS } from './state.ts';
import { drop } from './banana.ts';
import { cells, setMask, standsAt } from './wall.ts';

// My team, 0 while I have none
export const mineTeam = () => {
  const me = G.self(),
    t = me ? X.team(me) : -1;
  return t < 0 ? 0 : t;
};

// ---------- where the bases are ----------
// at the two ends of the map, where the teams come back. Nudged to the flattest ground close by, the same on every page
function rough(x, y, z) {
  let bad = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = x + Math.cos(a) * 3.4,
      pz = z + Math.sin(a) * 3.4;
    if (Math.abs(G.world.ground(px, pz, y + 1.2) - y) > 0.6) {
      bad++;
    }
    // a wall that never breaks can not be cleared away below
    if (G.world.hard?.(px, y + 1.5, pz)) {
      bad += 2;
    }
  }
  return bad;
}
// how bad a spot is: rough ground, and above all wall columns that would have nowhere to stand. Both teams need a wall
const cost = (x, y, z) => rough(x, y, z) * 5 + COLS.filter(([a, c]) => !standsAt(x + a, y, z + c, true)).length * 4;
// Finds the two base spots for this map
export function place() {
  const W = G.world,
    B = W.bounds;
  for (let t = 0; t < 2; t++) {
    const end = X.place(X.side(t));
    let best = end,
      top = cost(end.x, end.y, end.z);
    for (let r = 2; r <= 14; r += 2) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2,
          x = end.x + Math.cos(a) * r,
          z = end.z + Math.sin(a) * r,
          y = W.ground(x, z, end.y + 1.5);
        if (
          Math.abs(x) > B.x - 4 ||
          Math.abs(z) > B.z - 4 ||
          Math.abs(y - end.y) > 2 ||
          W.hazard?.(x, y, z) ||
          !W.free(T.set(x, y + 0.02, z), 1.4, 3)
        ) {
          continue;
        }
        const s = cost(x, y, z) + r * 0.6;
        if (s < top) {
          top = s;
          best = V(x, y, z);
        }
      }
    }
    base[t].copy(best);
  }
}

// ---------- looks ----------
function part(geo, mat, ink, into) {
  const m = new THREE.Mesh(geo.geo, mat);
  if (ink) {
    m.add(new THREE.Mesh(geo.ink, ink));
  }
  made.own.push(geo.geo, geo.ink);
  into.add(m);
  return m;
}
function blockShape() {
  const a = 0.41,
    s = new THREE.Shape();
  s.moveTo(-a, -a);
  s.lineTo(a, -a);
  s.lineTo(a, a);
  s.lineTo(-a, a);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.82,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 2,
  }).translate(0, 0, -0.41);
  return paint([
    [g, '#ffffff'],
    [new THREE.BoxGeometry(0.56, 0.56, 1.03), '#cfc6e4'],
    [new THREE.BoxGeometry(1.03, 0.56, 0.56), '#cfc6e4'],
  ]);
}
// Makes both bases and their walls
export function build() {
  drop();
  // nothing stands on a base: whatever was built there goes, so both can be walked and shot into
  G.world.keepFree?.((x, y, z) =>
    base.some((b) => y > b.y + 0.1 && y < b.y + 7 && Math.hypot(x - b.x, z - b.z) < BASE + 1),
  );
  // and nothing is parked on one
  G.vehicles?.clear?.((p) => base.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < BASE + 3));
  const L = X.layer,
    body = toon(),
    ink = inkMat(0.05),
    own: { dispose(): void }[] = [body, ink];
  setMade({ own, bases: [] });
  const cube = blockShape();
  made.blocks = new THREE.InstancedMesh(cube.geo, body, N * 2);
  made.inks = new THREE.InstancedMesh(cube.ink, ink, N * 2);
  made.inks.instanceMatrix = made.blocks.instanceMatrix;
  made.blocks.castShadow = true;
  made.blocks.frustumCulled = made.inks.frustumCulled = false;
  made.pop = new Float32Array(N * 2);
  own.push(cube.geo, cube.ink);
  L.add(made.blocks, made.inks);
  const beamGeo = new THREE.CylinderGeometry(0.45, 0.45, 34, 10, 1, true).translate(0, 17, 0);
  own.push(beamGeo);
  for (let t = 0; t < 2; t++) {
    const col = X.TEAMC[t],
      at = base[t],
      g = new THREE.Group();
    g.position.copy(at);
    L.add(g);
    part(
      paint([
        [new THREE.CylinderGeometry(BASE, BASE + 0.25, 0.12, 36), col, 0, 0.04, 0],
        [new THREE.CylinderGeometry(BASE * 0.68, BASE * 0.68, 0.13, 36), '#fff6e6', 0, 0.05, 0],
        [new THREE.CylinderGeometry(BASE * 0.54, BASE * 0.54, 0.14, 36), col, 0, 0.06, 0],
        [new THREE.CylinderGeometry(0.9, 1.15, 0.34, 20), INK, 0, 0.2, 0],
        [new THREE.CylinderGeometry(0.7, 0.8, 0.18, 20), '#ffcb1f', 0, 0.42, 0],
      ]),
      body,
      ink,
      g,
    ).receiveShadow = true;
    // the flag stands on the side that looks away from the other base
    const dx = at.x - base[1 - t].x,
      dz = at.z - base[1 - t].z,
      l = Math.hypot(dx, dz) || 1;
    const pole = new THREE.Group();
    pole.position.set((dx / l) * 2.1, 0, (dz / l) * 2.1);
    g.add(pole);
    part(
      paint([
        [new THREE.CylinderGeometry(0.11, 0.15, 6, 10), '#fff6e6', 0, 3, 0],
        [new THREE.CylinderGeometry(0.34, 0.45, 0.35, 12), INK, 0, 0.2, 0],
      ]),
      body,
      ink,
      pole,
    ).castShadow = true;
    const cloth = thing('common_flag', col),
      top = thing('common_flagtop');
    cloth.position.y = 5.2;
    top.position.y = 6;
    for (const o of [cloth, top]) {
      o.traverse((q) => {
        q.userData.shared = true;
      });
    }
    pole.add(cloth, top);
    // their banana: gold, with a ring in the team colour
    const nana = new THREE.Group(),
      name = G.assets?.geo.goldban ? 'goldban' : 'banana';
    const gold = G.assets?.geo[name] ? G.assets.mesh(name) : null;
    // its shape belongs to everybody, nobody may throw it away with the layer
    gold?.traverse((o) => {
      o.userData.shared = true;
    });
    if (gold) {
      nana.add(gold);
    }
    const ring = part(paint([[new THREE.TorusGeometry(0.85, 0.13, 8, 24).rotateX(Math.PI / 2), col]]), body, ink, nana);
    ring.position.y = -0.55;
    L.add(nana);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    own.push(mat);
    const beam = new THREE.Mesh(beamGeo, mat);
    L.add(beam);
    made.bases.push({ cloth, nana, beam, mat, glow: buildGlow(col), from: V(), fly: 0 });
    cells(t);
  }
  for (let t = 0; t < 2; t++) {
    setMask(t, wall[t].mask, true);
  }
}
// the shape of a thief, drawn only where something is in front of it, so walls do not hide them
function buildGlow(col) {
  const geo = new THREE.CapsuleGeometry(0.58, 1.5, 4, 12);
  const mat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.6,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
    fog: false,
  });
  made.own.push(geo, mat);
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 11;
  m.visible = false;
  X.layer.add(m);
  return m;
}
