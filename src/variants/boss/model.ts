// The mech, its attacks' warning marks and the helpers, as meshes. Built once per page (M) and reused.
// Careful: stop() takes it out of the kit layer before variants.ts disposes the layer.
import * as THREE from 'three';
import { thing } from '../../world/build.ts';
import { V } from '../../core.ts';
import { PI, M, setMState, C, PARTS, parts, FIRES, MINIS } from './state.ts';

// ---------- shapes ----------
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
// one sculpted part (tools/things/modes.js). Its shape is shared, the layer must not throw it away
function part(parent, name) {
  const o = thing('modes_mech_' + name);
  o.traverse((q) => {
    q.userData.shared = true;
  });
  parent.add(o);
  return o;
}
const flat = (geo, colour, op) => {
  const o = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity: op,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  o.visible = false;
  o.frustumCulled = false;
  return o;
};

// Makes all meshes the first time a fight starts on this page
export function build() {
  setMState({
    root: new THREE.Group(),
    fx: new THREE.Group(),
    rings: [],
    marks: [],
    rockets: [],
    balls: [],
    minis: [],
    downs: [],
    fires: [],
  });
  const body = (M.body = group(M.root));
  part(body, 'hips');
  for (const [name, s] of [
    ['legL', 1],
    ['legR', -1],
  ] as const) {
    M[name] = group(body, s * 1.45, 5, 0);
    part(M[name], s > 0 ? 'legl' : 'legr');
  }
  const torso = (M.torso = group(body, 0, 5.6, 0));
  part(torso, 'torso');
  const head = (M.head = group(torso, 0, 4.25, 0));
  part(head, 'head');
  M.eyes = part(head, 'eyes');
  for (const [name, s] of [
    ['armL', 1],
    ['armR', -1],
  ] as const) {
    M[name] = group(torso, s * 3, 3.1, 0);
    part(M[name], s > 0 ? 'arml' : 'armr');
  }
  // the parts one shoots off
  PARTS.forEach((q, i) => {
    const o = group(M[q.on], ...q.at),
      s = q.at[0] > 0 ? 1 : -1;
    if (q.n == 'cannon') {
      part(o, s > 0 ? 'cannonl' : 'cannonr');
    } else if (q.n == 'rocket') {
      part(o, 'pod');
    } else if (q.n == 'knee') {
      part(o, 'knee');
    } else {
      part(o, 'core');
      // two shutters over it until the rest is off
      M.lids = [-1, 1].map((k) => {
        const lid = group(torso, k * 0.5, 2.3, 2.62);
        part(lid, k < 0 ? 'lidl' : 'lidr');
        return lid;
      });
    }
    parts[i] = { o, home: o.position.clone(), parent: o.parent, v: V(), w: V(), off: 0 };
  });
  // the things it does
  const ringGeo = new THREE.RingGeometry(0.9, 1, 56).rotateX(-PI / 2),
    discGeo = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2);
  for (let i = 0; i < 4; i++) {
    M.fx.add((M.rings[i] = flat(ringGeo, C.yel, 0.85)));
  }
  for (let i = 0; i < 16; i++) {
    const o = flat(ringGeo, C.red, 0.9),
      d = flat(discGeo, C.red, 0.28);
    o.add(d);
    d.visible = true;
    M.fx.add((M.marks[i] = o));
  }
  for (let i = 0; i < FIRES; i++) {
    M.fx.add((M.fires[i] = flat(discGeo, C.orange, 0.7)));
  }
  for (let i = 0; i < 12; i++) {
    const o = part(M.fx, 'missile');
    o.visible = false;
    M.rockets[i] = o;
  }
  for (let i = 0; i < 5; i++) {
    const o = part(M.fx, 'fireball');
    o.visible = false;
    M.balls[i] = o;
  }
  const beam = new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(PI / 2).translate(0, 0, 0.5);
  M.beam = flat(beam, C.red, 0.75);
  M.beamIn = flat(beam, C.white, 0.95);
  M.line = flat(new THREE.BoxGeometry(0.5, 0.04, 1).translate(0, 0, 0.5), C.red, 0.6);
  M.fx.add(M.beam, M.beamIn, M.line);
  // small helpers
  for (let i = 0; i < MINIS; i++) {
    const o = part(M.fx, 'mini');
    o.visible = false;
    o.rotation.order = 'YXZ';
    M.minis[i] = o;
  }
  // a ring with a cross where somebody fell
  const barX = new THREE.BoxGeometry(0.9, 0.05, 0.28),
    barZ = new THREE.BoxGeometry(0.28, 0.05, 0.9);
  for (let i = 0; i < 8; i++) {
    const o = flat(ringGeo, C.cyan, 0.9),
      a = flat(barX, C.cyan, 0.9),
      b = flat(barZ, C.cyan, 0.9);
    a.visible = b.visible = true;
    o.add(a, b);
    M.fx.add(o);
    M.downs[i] = o;
  }
}
