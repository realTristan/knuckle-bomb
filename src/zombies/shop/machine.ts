// The machine that stands in the map (eyes, shutter, bounce) and the little models its window shows as pictures.
import * as THREE from 'three';
import { clamp } from '../../core.ts';
import { thing, decor, mats } from '../../world/build.ts';
import { DECOY, G, KIT, MEDKIT, SAUCE, TRAPS, TURBO, st } from './state.ts';
import { trading } from './books.ts';
import { makeTrap } from './traps.ts';

let shutter = null;
let eyes = [];
// ---------- the machine ----------
/** The machine at st.at. */
export function makeMachine() {
  const o = thing('shop_machine');
  // two big eyes that look for customers
  eyes = [-0.46, 0.46].map((x) => {
    const e = thing('shop_pupil', '', false);
    e.position.set(x, 2.64, 0.46);
    o.add(e);
    return e;
  });
  shutter = thing('shop_shutter');
  shutter.position.set(0, 2.06, 0.6);
  o.add(shutter);
  o.position.copy(st.at);
  o.rotation.y = st.at.yaw + Math.PI;
  return o;
}
/** Shutter, bounce and eyes. */
export function animate(me, raw) {
  const t = performance.now() / 1000,
    shop = trading();
  shutter.scale.y += ((shop ? 0.05 : 1) - shutter.scale.y) * Math.min(1, raw * 8);
  const bounce = clamp(1 - (G.time - st.boughtT) / 0.6, 0, 1) * Math.sin((G.time - st.boughtT) * 30);
  st.machine.scale.set(1 - bounce * 0.06, 1 + bounce * 0.09 + (shop ? Math.sin(t * 4) * 0.012 : 0), 1 - bounce * 0.06);
  const yaw = me ? Math.atan2(me.p.x - st.at.x, me.p.z - st.at.z) - st.machine.rotation.y : 0;
  for (const [i, e] of eyes.entries()) {
    e.rotation.set(
      Math.sin(t * 1.3 + i) * 0.1,
      clamp(Math.sin(yaw), -1, 1) * 0.42 + (bounce ? Math.sin(t * 40 + i * 3) * 0.3 : 0),
      0,
    );
  }
}
// ---------- pictures of the goods, from real models ----------
const GOODS = { 0: 'ammo', 1: 'box', 2: 'armour', 3: 'repair', [MEDKIT]: 'medkit', [KIT]: 'revive', [SAUCE]: 'sauce' };
let shot = null;
/** The little model of good i for its picture. */
export function good(i) {
  const o = new THREE.Group(),
    trap = TRAPS.indexOf(i);
  if (GOODS[i]) {
    o.add(thing('shop_' + GOODS[i]));
  } else {
    o.add(i == TURBO ? makeTrap(3, 2) : makeTrap(trap));
  }
  // the flames, which the real one only has while it burns
  if (trap == 2) {
    for (let x = -2; x <= 2; x++) {
      const f = thing('shop_fire');
      f.position.set(x * 0.9, 0.15, 0);
      f.scale.setScalar(x & 1 ? 1 : 0.75);
      o.add(f);
    }
  }
  // our own paint, or a dark map would darken the pictures
  shot ||= decor();
  o.traverse((c) => {
    if ((c as THREE.Mesh).material === mats.decor) {
      (c as THREE.Mesh).material = shot;
    }
  });
  const turn = new THREE.Group(),
    tilt = new THREE.Group();
  o.rotation.y = i == DECOY ? 0.3 : 0.6;
  tilt.rotation.x = trap >= 0 && i != DECOY ? 0.42 : 0.1;
  turn.add(tilt);
  tilt.add(o);
  return turn;
}
