// Graveyard
import { Plan } from '../../world/build.js';
import { RED } from './kit.js';

export default {
  at: 's', name: 'Graveyard', wave: 8, sign: RED, skin: ['#8d93a8', '#7f859a'], kinds: [],
  spawns: [[-36, 53, 'hole'], [36, 84, 'hole']], crates: [[0.0, 74.5]], power: [[6.0, 68.5]], players: [[-6.0, 68.5]], props: [],
  plans() {
    const s = new Plan('graveyard', { x0: 0, z0: 68, w: 4, d: 4 });
    s.fill(0, 0, 68, 4, 3, 4, RED);
    return [s];
  },
  dress({ lamp, b }) {
    lamp(0.0, 62.5, 0, 0, b);
  },
};
