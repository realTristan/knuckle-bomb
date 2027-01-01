// The people and things of the missions: the baron, his helpers, banana, crate, rings
import * as THREE from 'three';
import { toon, inkMat } from '../toon.js';
import { toy } from '../weapons/util.js';
import { G } from '../core.js';
import { fadeable } from '../monkes.js';
import { makeAnim } from '../anim.js';

const at = (g, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z);
const ball = (r, x, y, z, sx, sy, sz) => at(new THREE.SphereGeometry(r, 16, 12), x, y, z, sx, sy, sz);
const tube = (r1, r2, h, x, y, z) => at(new THREE.CylinderGeometry(r1, r2, h, 14), x, y, z);

// parts in toon colours with an ink line around them
export function sculpt(parts, line = .045) {
  const geo = toy(parts), g = new THREE.Group(), body = new THREE.Mesh(geo, toon());
  body.castShadow = true;
  g.add(body, new THREE.Mesh(geo, inkMat(line)));
  return g;
}

// The people of the story are monkes like everybody else: [monke, outfit], places in CHARS and FITS of core.js
export const CAST = { hero: [0, 0], baron: [7, 4], nut: [4, 38], bolt: [2, 9] };
// looks along +z. act(dt, state) moves it, see js/anim.js. gold: a statue of it
export function monke(kind, gold) {
  const [char, fit] = CAST[kind], g = new THREE.Group(), body = G.assets.body(char, fit), anim = makeAnim(body), u = body.mat.userData.u;
  // painted like somebody who turned to gold, see js/skins/ends.js
  if (gold) { const c = new THREE.Color('#ffc21f'); fadeable(body.mat, u); u.eM.value.y = 1; u.eS.value.set(c.r, c.g, c.b, .9); u.eK.value.x = 1; u.eZ.value.y = .12; }
  body.traverse(o => { if (o.isMesh) o.castShadow = true; if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 2.8); });
  g.add(body);
  g.userData = { body, anim, act: (dt, s) => anim.update(dt, { move: 'ground', ...s, yaw: (s?.yaw || 0) + Math.PI }) };
  return g;
}
export function statue() {
  const g = new THREE.Group(), top = monke('baron', true);
  top.scale.setScalar(.9); top.position.y = .7;
  top.userData.anim.emote('flex');
  for (let i = 0; i < 24; i++) top.userData.act(1 / 30, {});
  g.add(sculpt([[tube(.95, 1.1, .7, 0, .35, 0), '#8d7f99']]), top);
  return g;
}
export const banana = (c = '#ffcb1f') => sculpt([[new THREE.TorusGeometry(.6, .2, 10, 18, 2.5).rotateZ(3.95).translate(0, .4, 0), c], [ball(.12, -.46, .02, 0), '#6a4a22']]);
export const crate = () => sculpt([[new THREE.BoxGeometry(1.1, 1.1, 1.1), '#ff8a1e'], [new THREE.BoxGeometry(1.2, .22, 1.2), '#ffcb1f'], [new THREE.BoxGeometry(.24, 1.18, 1.18), '#ffcb1f']], .03);
export const plinth = () => sculpt([[tube(.8, 1.1, 1.1, 0, .55, 0), '#8d7f99'], [tube(1, 1, .2, 0, 1.15, 0), '#ee2f78']]);

// a fat hoop in one colour with an ink edge
export function hoop(r, colour = '#ffcb1f') {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(r, .24, 10, 36), new THREE.MeshBasicMaterial({ color: colour })), new THREE.Mesh(new THREE.TorusGeometry(r, .36, 10, 36), new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide })));
  return g;
}
// a weak point: a glowing battery with an ink edge and a ring round it
export function weakSpot(colour = '#4be1ff') {
  const g = new THREE.Group(), geo = new THREE.IcosahedronGeometry(.45, 1);
  g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colour })), new THREE.Mesh(geo, inkMat(.09)), new THREE.Mesh(new THREE.TorusGeometry(.66, .07, 8, 24), new THREE.MeshBasicMaterial({ color: '#fff6e6' })));
  return g;
}
// a mark on the floor that says: not here
export function mark() {
  const m = new THREE.Mesh(new THREE.RingGeometry(.74, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3d6e', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false;
  return m;
}
