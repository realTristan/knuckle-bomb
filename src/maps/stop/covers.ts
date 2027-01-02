// What is built out of blocks but is meant to be a thing gets the shape of that thing over its blocks
// (tools/things/blocks.js). Every cover holds its blocks: it is gone as soon as one of them is, and what is left is cubes.
import { thing } from '../../world/build.ts';

type Box = [number, number, number, number, number, number];
const cells = (...boxes: Box[]) => {
  const got: number[][] = [];
  for (const [x, y, z, w, h, d] of boxes) {
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) {
        for (let k = 0; k < d; k++) {
          got.push([x + i, y + j, z + k]);
        }
      }
    }
  }
  return got;
};

export function covers(m, hang, b) {
  const cover = (name, x, y, z, yaw, hold: number[][], tint = '') => {
    const o = thing(name, tint);
    o.position.set(x, y, z);
    o.rotation.y = yaw;
    hang(o, hold);
  };
  const has = (name) => m.plans.some((p) => p.name == name);

  // ---------- cars: 2 x 5 with a cab of 2 x 2, front towards +z, or +x when it stands across
  for (const plan of m.plans) {
    for (const { x, y, z, across, c } of plan.o.cars || []) {
      const [cx, cz, yaw] = across ? [x + 2.5, z + 1, Math.PI / 2] : [x + 1, z + 2.5, 0],
        part = (from, long) => (across ? [x + from, y, z, long, 1, 2] : [x, y, z + from, 2, 1, long]) as Box;
      cover('blocks_carback', cx, y, cz, yaw, cells(part(0, 3)), c);
      cover('blocks_carfront', cx, y, cz, yaw, cells(part(3, 2)), c);
      cover(
        'blocks_carcab',
        cx,
        y,
        cz,
        yaw,
        cells(across ? [x + 1, y + 1, z, 2, 1, 2] : [x, y + 1, z + 1, 2, 1, 2]),
        c,
      );
    }
  }

  // ---------- the middle: the bus on its side (it never breaks), the dumpster, the container, the stalls
  b.thing('blocks_bus', 15, 0, 15.5);
  cover('blocks_skip', -3, 0, -15, 0, cells([-5, 0, -16, 4, 2, 2]));
  cover('blocks_crate', -30, 0, -33.5, 0, cells([-33, 0, -35, 6, 3, 3]));
  cover('blocks_tank', 31.5, 8, -3.5, Math.atan2(-31.5, 3.5), cells([30, 8, -5, 3, 4, 3]));
  // a scalloped edge round a roof of blocks, one metre at a time, each holding the block it hangs on
  const valance = (x, y, z, w, d, colour) => {
    for (let i = 0; i < w; i++) {
      cover('blocks_valance', x + i + 0.5, y, z + d, 0, [[x + i, y - 1, z + d - 1]], colour);
      cover('blocks_valance', x + i + 0.5, y, z, Math.PI, [[x + i, y - 1, z]], colour);
    }
    for (let k = 0; k < d; k++) {
      cover('blocks_valance', x + w, y, z + k + 0.5, Math.PI / 2, [[x + w - 1, y - 1, z + k]], colour);
      cover('blocks_valance', x, y, z + k + 0.5, -Math.PI / 2, [[x, y - 1, z + k]], colour);
    }
  };
  valance(-37, 5, 23, 5, 4, '#e0414f');
  valance(-29, 5, 23, 5, 4, '#efb743');
  valance(-34, 5, 31, 5, 4, '#5fd0a8');

  // ---------- further out, where there are areas
  if (has('cars')) {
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
    valance(45, 5, -36, 4, 8, '#e0414f');
    valance(65, 6, -37, 11, 14, '#ff6f9e');
    valance(85, 6, 23, 6, 13, '#2fa59a');
  }
  if (has('midway')) {
    valance(-90, 5, 52, 4, 4, '#e0414f');
  }
}
