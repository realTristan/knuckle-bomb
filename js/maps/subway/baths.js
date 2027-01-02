// Baths: a placeholder, floor, one block house and lamps
import { rise } from '../../world/build.js';
import { house, tiles, plank, CREAM, SKYBLUE, TEAL } from './kit.js';

export default {
  at: 'se', name: 'Baths', wave: 16, sign: SKYBLUE, skin: ['#a8d8d0', '#c9ece4'], kinds: [],
  spawns: [[86, 86, 'hole'], [68, 86, 'gap'], [53, 87, 'grave'], [86, 56, 'gap'], [86, 50, 'hole']],
  crates: [[80, 57], [52, 56], [76, 82], [67, 55.5, 5], [56, 84]],
  power: [[68, 57, 5], [84, 80], [58, 80], [80, 50], [54, 60], [68, 80]],
  players: [[70, 82], [52, 52], [78, 56]],
  props: [['barrel', 84, 60], ['gas', 58, 50], ['trash', 64, 84], ['tire', 50, 82]].map(([k, x, z]) => ({ k, x, z })),
  plans() {
    const s = house('baths', 62, 51, 10, 9, TEAL, '#9fe8d0', { band: CREAM, floor: '#a99da6', open: [['w', 3, 3], ['e', 3, 3], ['n', 3, 3], ['s', 3, 3]] });
    rise(s, 72, 0, 52, 5, 2, 'w', 1, plank);
    return [s];
  },
  dress({ a, b, g, r, lamp }) {
    tiles(g, a.box, r);
    for (const [x, z] of [[80, 52], [56, 52], [80, 84], [56, 86]]) lamp(x, z, 0, false, b);
  },
};
