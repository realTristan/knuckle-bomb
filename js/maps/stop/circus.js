// Circus
import { Plan } from '../../world/build.js';
import { RED } from './kit.js';

export default {
  at: 'sw', name: 'Circus', wave: 10, sign: RED, skin: ['#8d93a8', '#7f859a'], kinds: [],
  spawns: [[-84, 53, 'hole'], [-53, 84, 'hole']], crates: [[-68.5, 74.5]], power: [[-62.5, 68.5]], players: [[-74.5, 68.5]], props: [],
  plans() {
    const s = new Plan('circus', { x0: -68, z0: 68, w: 4, d: 4 });
    s.fill(-68, 0, 68, 4, 3, 4, RED);
    return [s];
  },
  dress({ lamp, b }) {
    lamp(-68.5, 62.5, 0, 0, b);
  },
};
