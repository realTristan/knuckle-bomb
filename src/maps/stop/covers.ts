// The shapes over what Last Stop builds out of blocks (../cover.ts)
import { car, cells, put, valance, type Cover } from '../cover.ts';

export function covers(m, hang: Cover, b) {
  const cover = (name, x, y, z, yaw, hold: number[][]) => put(hang, name, x, y, z, yaw, hold);
  const has = (name) => m.plans.some((p) => p.name == name);

  // ---------- cars
  for (const plan of m.plans) {
    for (const q of plan.o.cars || []) {
      car(hang, q);
    }
  }

  // ---------- the middle: the bus on its side (it never breaks), the dumpster, the container, the stalls
  b.thing('blocks_bus', 15, 0, 15.5);
  cover('blocks_skip', -3, 0, -15, 0, cells([-5, 0, -16, 4, 2, 2]));
  cover('blocks_crate', -30, 0, -33.5, 0, cells([-33, 0, -35, 6, 3, 3]));
  cover('blocks_tank', 31.5, 8, -3.5, Math.atan2(-31.5, 3.5), cells([30, 8, -5, 3, 4, 3]));
  valance(hang, -37, 5, 23, 5, 4, '#e0414f');
  valance(hang, -29, 5, 23, 5, 4, '#efb743');
  valance(hang, -34, 5, 31, 5, 4, '#5fd0a8');

  // ---------- further out, where there are areas
  if (has('hospital cars')) {
    cover('blocks_ambbox', 57, 0, 69.5, -Math.PI / 2, cells([56, 0, 68, 4, 3, 3]));
    cover('blocks_ambcab', 57, 0, 69.5, -Math.PI / 2, cells([54, 0, 68, 2, 2, 3]));
    cover('blocks_ambbox', 69.5, 0, 54, Math.PI, cells([68, 0, 53, 3, 3, 4]));
    cover('blocks_ambcab', 69.5, 0, 54, Math.PI, cells([68, 0, 51, 3, 2, 2]));
    cover(
      'blocks_truck',
      54.5,
      0,
      84,
      -Math.PI / 2,
      cells([51, 0, 82, 2, 3, 4], [53, 0, 82, 5, 1, 4], [53, 1, 82, 5, 1, 1], [53, 1, 85, 5, 1, 1]),
    );
  }
  if (has('yard')) {
    cover('blocks_digbody', -56, 0, -88, 0, cells([-59, 1, -90, 6, 2, 4]));
    cover('blocks_digcab', -56, 0, -88, 0, cells([-55, 3, -90, 2, 3, 2]));
  }
  if (has('rides')) {
    valance(hang, 45, 5, -36, 4, 8, '#e0414f');
    valance(hang, 65, 6, -37, 11, 14, '#ff6f9e');
    valance(hang, 85, 6, 23, 6, 13, '#2fa59a');
  }
  if (has('midway')) {
    valance(hang, -90, 5, 52, 4, 4, '#e0414f');
  }
}
