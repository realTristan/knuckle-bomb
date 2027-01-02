// How every gun is held. The weapon packs bring their own (guns/*: hold), the grips measured on the models arrive
// through setGrips once the assets are there.
import * as THREE from 'three';
import { MORE } from '../guns/index.ts';
import { WEAPONS } from '../core.ts';
import { Q, V } from './channels.ts';

// how each gun is held: p = trigger hand (chest space), r and l = grips in gun space (right trigger hand, left support hand),
// s = size, k = kick, one = one handed, l2 = support hand that wins over the measured grip, two = a gun in each hand,
// toss = the left arm throws, act(t,out) = move the gun t seconds after a shot: out.x y z metres, out.rx ry rz turns
const HOLD_ = { p: [-0.34, 0.93, 0.3], r: [0, -0.1, -0.2], l: [0, -0.06, 0.42], s: 0.72, k: 1 };
export const HOLDS = {
  minigun: { k: 0.4, p: [-0.36, 0.84, 0.3], l2: [0.34, 0.02, 0.3] },
  rpg: { p: [-0.74, 1.3, 0.3], s: 0.84, k: 1.7 },
  shotgun: { p: [-0.34, 0.95, 0.16], s: 0.86, k: 1.9 },
  sniper: { p: [-0.34, 1, 0.24], s: 0.84, k: 1.9 },
  glove: { k: 2.4 },
  boomerang: { k: 1.2, one: 1 },
  jam: {},
  disco: {},
  piano: {},
  nuke: { k: 2 },
  blackhole: {},
  flame: { k: 0.15 },
  freeze: { k: 0.15 },
  bees: { k: 0.7 },
  boombox: { k: 1.3, l2: [0.5, 0.1, 0.2] },
  toaster: { k: 1, l2: [0.42, 0.1, 0.2] },
};
for (const k in MORE) {
  HOLDS[k] = { ...MORE[k].hold, two: WEAPONS[k].two, long: !!MORE[k].melee && !WEAPONS[k].two };
}
for (const k in HOLDS) {
  HOLDS[k] = pair({ ...HOLD_, ...HOLDS[k] });
}
function pair(h) {
  if (h.two) {
    h.l = [h.r[0] - (2 * h.p[0]) / h.s, h.r[1], h.r[2]];
  }
  return h;
}
export const holdOf = (k) => HOLDS[k] || HOLD_;
// grips measured by the model maker, G.assets.grips
export function setGrips(g) {
  for (const k in g || {}) {
    HOLDS[k] = pair({ ...holdOf(k), r: g[k].r, l: holdOf(k).l2 || g[k].l });
  }
}
// scratch, reused every frame
export const E = new THREE.Euler(0, 0, 0, 'YXZ'),
  qH = Q(),
  qC = Q(),
  qD = Q(),
  qG = Q(),
  q3 = Q(),
  pH = V(),
  pC = V(),
  S = V(),
  pG = V(),
  qL = Q(),
  pL = V(),
  pD = V(),
  gr = V(),
  hW = [V(), V()],
  hQ = [Q(), Q()];
