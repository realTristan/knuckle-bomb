// Many of one sculpted piece drawn at once, each hanging on blocks of its own: the pieces of tools/things/mapthingsb.js
// over ships, cars of the junkyard, tents and the rest. A piece shrinks away when one of its blocks goes and comes back
// with them (the signs of world.ts do that; here their `obj` is a stand-in that moves one instance).
// herd(m, list) while the map is planned; world.ts calls hangHerds(m) once the blocks exist, after m.after.
// Careful: places without any block there are left out, so a wrong place shows as a missing piece, not a floating one.
import * as THREE from 'three';
import { V } from '../core.ts';
import { blockAt, crowd } from '../world/build.ts';

export type Bit = {
  n: string; // the thing, without the name of its pack
  at: number[];
  hold: number[][];
  yaw?: number;
  s?: number | number[];
  tint?: string;
};

export function herd(m, list: Bit[]) {
  (m.herds ||= []).push(...list);
}
export function hangHerds(m) {
    const sets = new Map<string, Bit[]>();
    for (const bit of m.herds || []) {
      const key = bit.n + '|' + (bit.tint || '');
      (sets.get(key) || sets.set(key, []).get(key)).push(bit);
    }
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      UP = V(0, 1, 0),
      P = V(),
      S = V();
    for (const bits of sets.values()) {
      const held = bits
        .map((bit) => ({ bit, ids: bit.hold.map(([x, y, z]) => blockAt(m, x, y, z)).filter((i) => i >= 0) }))
        .filter((e) => e.ids.length);
      if (!held.length) {
        continue;
      }
      const o = crowd(
          'mapthingsb_' + held[0].bit.n,
          held.map(() => [0, 0, 0]),
          held[0].bit.tint || '',
        ),
        pair = [o, ...o.children] as THREE.InstancedMesh[];
      for (const t of pair) {
        t.frustumCulled = false;
        m.root.add(t);
      }
      held.forEach(({ bit, ids }, i) => {
        const [sx, sy, sz] = typeof bit.s == 'object' ? bit.s : [bit.s || 1, bit.s || 1, bit.s || 1];
        const show = (k) => {
          M.compose(
            P.set(bit.at[0], bit.at[1], bit.at[2]),
            Q.setFromAxisAngle(UP, bit.yaw || 0),
            S.set(sx * k, sy * k, sz * k),
          );
          for (const t of pair) {
            t.setMatrixAt(i, M);
            t.instanceMatrix.needsUpdate = true;
          }
        };
        show(1);
        const scale = {
          x: 1,
          setScalar(k) {
            if (Math.abs(k - this.x) < 0.001) {
              return;
            }
            this.x = k;
            show(k < 0.02 ? 0 : k);
          },
        };
        m.signs.push({ hold: ids, on: true, want: true, still: 1, obj: { scale, visible: true, rotation: { y: 0 } } });
      });
    }
}
