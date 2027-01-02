// The three guns of a round, drawn by seed so that both pages get the same ones without sending them.
// POOL: one from far, one from middle, one from close. A pack gun joins with `duel: 0|1|2` in its entry.

import { MORE } from '../guns/index.ts';
import { rng } from '../core.ts';
import { G } from './state.ts';

// One from each row: something for far, something for the middle, something for close up.
// Nothing that stuns, holds or finds its target alone.
// far, middle and close
const POOL = [
  ['minigun', 'sniper', 'rpg'],
  ['toaster', 'plunger', 'boomerang'],
  ['shotgun', 'flame', 'glove'],
];

for (const k in MORE) {
  if (MORE[k].duel >= 0) {
    POOL[MORE[k].duel].push(k);
  }
}

const MELEE = Object.keys(MORE).filter((k) => MORE[k].melee && !MORE[k].power);

// The guns of the round with this seed and rule.
export function loadFor(seed, rule) {
  if (rule == 'sniper') {
    return ['sniper'];
  }
  if (rule == 'rockets') {
    return ['rpg'];
  }
  const r = rng(seed | 0);
  if (rule == 'melee') {
    const all = [...MELEE];
    return [0, 1, 2].map(() => all.splice((r() * all.length) | 0, 1)[0]);
  }
  return POOL.map((row) => row[(r() * row.length) | 0]);
}

// the host's pick, said with every round so both have the same
export const ruleNow = () => G.net?.opts?.rule || G.save.data.set.rule || 'all';
