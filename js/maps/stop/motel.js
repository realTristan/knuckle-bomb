// Motel
import { Plan } from '../../world/build.js';
import { RED } from './kit.js';

export default {
  at: 'w', name: 'Motel', wave: 2, sign: RED, skin: ['#8d93a8', '#7f859a'], kinds: [],
  spawns: [[-84, -36, 'hole'], [-53, 36, 'hole']], crates: [[-68.5, 6.0]], power: [[-62.5, 0.0]], players: [[-74.5, 0.0]], props: [],
  plans() {
    const s = new Plan('motel', { x0: -68, z0: 0, w: 4, d: 4 });
    s.fill(-68, 0, 0, 4, 3, 4, RED);
    return [s];
  },
  dress({ lamp, b }) {
    lamp(-68.5, -6.0, 0, 0, b);
  },
};
