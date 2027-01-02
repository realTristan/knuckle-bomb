// What is built out of blocks but is meant to be a thing gets the shape of that thing over its blocks
// (tools/things/blocks.js). Every cover holds its blocks: it is gone as soon as one of them is, and what is left is cubes.
import { Group } from 'three';
import { thing, blockAt } from '../world/build.ts';

export type Box = [number, number, number, number, number, number];
// the places of the blocks in some boxes: x, y, z, then how wide, high and deep
export const cells = (...boxes: Box[]) => {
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

export type Cover = (obj, hold: number[][]) => void;
export type Car = { x: number; y: number; z: number; across?: number | boolean; c: string };

// for a map without a hang() of its own: call after m.after is set. Gives back hang(obj, places)
export function covering(m): Cover {
  const list: [any, number[][]][] = [],
    before = m.after;
  m.after = () => {
    before?.();
    for (const [obj, hold] of list) {
      const ids = hold.map(([x, y, z]) => blockAt(m, x, y, z)).filter((i) => i >= 0);
      if (ids.length) {
        m.root.add(obj);
        m.signs.push({ obj, hold: ids, on: true, want: true, still: 1 });
      }
    }
  };
  return (obj, hold) => list.push([obj, hold]);
}

export const put = (hang: Cover, name, x, y, z, yaw, hold: number[][], tint = '') => {
  const o = thing(name, tint);
  o.position.set(x, y, z);
  o.rotation.y = yaw;
  hang(o, hold);
};

// a car of blocks: `wide` x 5 with a cab on top from the second row, `cab` rows long. Front towards +z, or +x across
export function car(hang: Cover, { x, y, z, across, c }: Car, wide = 2, cab = 2) {
  const [cx, cz, yaw] = across ? [x + 2.5, z + wide / 2, Math.PI / 2] : [x + wide / 2, z + 2.5, 0],
    box = (from, long, up = 0): Box =>
      across ? [x + from, y + up, z, long, 1, wide] : [x, y + up, z + from, wide, 1, long];
  for (const [name, hold] of [
    ['blocks_carback', box(0, 3)],
    ['blocks_carfront', box(3, 2)],
    ['blocks_carcab', box(1, cab, 1)],
  ] as [string, Box][]) {
    // in a group: hanging sizes the group, the car inside may be fatter
    const o = thing(name, c),
      g = new Group();
    o.scale.x = wide / 2;
    if (name == 'blocks_carcab') {
      o.scale.z = cab / 2;
      o.position.z = (cab - 2) * 0.75;
    }
    g.add(o);
    g.position.set(cx, y, cz);
    g.rotation.y = yaw;
    hang(g, cells(hold));
  }
}

// a scalloped edge round a roof of blocks, one metre at a time, each holding the block it hangs on. y: the top of the roof
export function valance(hang: Cover, x, y, z, w, d, colour) {
  for (let i = 0; i < w; i++) {
    put(hang, 'blocks_valance', x + i + 0.5, y, z + d, 0, [[x + i, y - 1, z + d - 1]], colour);
    put(hang, 'blocks_valance', x + i + 0.5, y, z, Math.PI, [[x + i, y - 1, z]], colour);
  }
  for (let k = 0; k < d; k++) {
    put(hang, 'blocks_valance', x + w, y, z + k + 0.5, Math.PI / 2, [[x + w - 1, y - 1, z + k]], colour);
    put(hang, 'blocks_valance', x, y, z + k + 0.5, -Math.PI / 2, [[x, y - 1, z + k]], colour);
  }
}
