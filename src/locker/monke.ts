// The two models the locker puts on show, also used by the home screen, the podium, the replay, the photo mode, the
// hideout and the pictures on cards. Read src/locker.ts first.
// They own nothing but their own meshes: whoever makes one drops it (monke) or keeps it (gun). Every screen makes its own,
// nothing is sent.
//
// Careful: a monke is only rebuilt when char or fit changed, not for a new skin or name. A weapon whose mesh is still being
// downloaded gives an empty group (no m): the caller has to ask again later, see update() in src/locker.ts.
import * as THREE from 'three';
import { G, V } from '../core.ts';
import { makeAnim } from '../anim.ts';
import type { Look, ShownGun, ShownMonke } from '../types/shop.ts';

/** the anim.js state of a monke that just stands there */
export const REST = { play: 'rest' };

/** A monke in the looks given, standing and breathing. Call tick() every frame and drop() when it leaves the screen. */
export function showMonke(look: Partial<Look>): ShownMonke {
  const g = new THREE.Group();
  let rig = null,
    anim = null;
  const drop = () => {
    if (rig) {
      g.remove(rig);
      rig.dispose();
    }
    rig = anim = null;
  };
  const o: ShownMonke = {
    g,
    look: {},
    set(l) {
      if (l.char === o.look.char && l.fit === o.look.fit) {
        return;
      }
      drop();
      o.look = { char: l.char, fit: l.fit };
      o.rig = rig = G.assets.body(l.char, l.fit);
      g.add(rig);
      rig.traverse((m) => {
        m.castShadow = false;
      });
      o.anim = anim = makeAnim(rig);
      anim.update(0.016, REST);
    },
    // s is the state anim.js documents
    tick: (dt, s) => anim?.update(dt, s),
    drop() {
      drop();
      g.removeFromParent();
    },
  };
  o.set(look);
  return o;
}

const box = new THREE.Box3(),
  size = V(),
  // per weapon: where its middle is and the number that makes it one unit long
  fitCache: Record<string, { c: THREE.Vector3; s: number }> = {};
function buildGun(k: string, s: number, where?) {
  return G.assets.has(k) ? G.assets.gun(k, s, where) : G.weapons?.model?.(k, s) || null;
}
function fitOf(k: string) {
  if (fitCache[k]) {
    return fitCache[k];
  }
  const b = buildGun(k, 0);
  b.position.set(0, 0, 0);
  b.rotation.set(0, 0, 0);
  b.scale.setScalar(1);
  b.updateMatrixWorld(true);
  box.setFromObject(b);
  const c = box.getCenter(V()),
    d = box.getSize(size);
  return (fitCache[k] = { c, s: 1 / Math.max(d.z, d.y * 1.6, d.x * 1.4, 0.01) });
}
/** Weapon k in skin s, centred on its own box and len metres long. where: the scene it will be drawn in. */
export function showGun(k: string, s: number, where?, len = 3.5): ShownGun {
  const m = buildGun(k, s, where),
    g = new THREE.Group();
  if (!m) {
    return { g, k, s, animate() {} };
  }
  const f = fitOf(k);
  m.position.set(-f.c.x, -f.c.y, -f.c.z);
  const q = new THREE.Group();
  q.scale.setScalar(f.s * len);
  q.add(m);
  g.add(q);
  return { g, k, s, m, f, animate: (t) => m.animate?.(t) };
}
