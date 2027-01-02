// The shapes over what Deep Line builds out of blocks (../cover.ts): ticket barriers, booths, carriages, containers
import { Group } from 'three';
import { thing } from '../../world/build.ts';
import { cells, put, valance, type Cover } from '../cover.ts';

export function covers(m, hang: Cover) {
  for (const plan of m.plans) {
    for (const z of plan.o.booths || []) {
      valance(hang, -70, 4, z, 4, 5, '#e0414f');
    }
    for (const [x, z] of plan.o.trains || []) {
      // 4 wide, 12 long: a face at each end, wheels along both sides
      put(hang, 'blocks_trainend', x + 2, 0, z + 12, 0, cells([x, 0, z + 11, 4, 4, 1]));
      put(hang, 'blocks_trainend', x + 2, 0, z, Math.PI, cells([x, 0, z, 4, 4, 1]));
      for (const k of [2, 10]) {
        put(hang, 'blocks_bogie', x + 4, 0, z + k, 0, cells([x + 3, 0, z + k - 1, 1, 1, 2]));
        put(hang, 'blocks_bogie', x, 0, z + k, Math.PI, cells([x, 0, z + k - 1, 1, 1, 2]));
      }
    }
    if (plan.name == 'tickets') {
      for (const z of [-16, -12, -8, 2, 6, 10]) {
        put(hang, 'blocks_barrier', -55.5, 0, z + 1, 0, cells([-56, 0, z, 1, 1, 2]));
      }
    }
    if (plan.name == 'yard') {
      // shipping containers, 3 x 3 x 5
      for (const [x, z] of [
        [86, -30],
        [86, 4],
        [54, -14],
      ]) {
        const o = thing('blocks_crate'),
          g = new Group();
        o.scale.x = 5 / 6;
        g.add(o);
        g.position.set(x + 1.5, 0, z + 2.5);
        g.rotation.y = Math.PI / 2;
        hang(g, cells([x, 0, z, 3, 3, 5]));
      }
    }
  }
}
