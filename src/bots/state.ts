// What the bot files share: the world and map of places, the brains (by player id), the dummies, and how good the bots are
// right now (S.skill, which follows how the best person is doing).
// Scratch vectors A, B, C, aim: use at once. aim.ts is something else (aim help for people).
// Careful: brains must be cleared between matches (manager.ts reset) and on 'gone'.
import { V, G, clamp } from '../core.ts';
import { level } from './table.ts';

/** Module variables that more than one file assigns. Read and write them through S. */
export const S = {
  W: undefined as any,
  nav: null as any,
  navMap: null as any,
  count: 0 as number,
  skill: 0.28 as number,
  tuneT: 0 as number,
  order: 0 as number,
  paths: 0 as number,
  ray: 0 as number,
};

export const brains = new Map();

export const dummies = [];

export const closet = [];

export const A = V();

export const B = V();

export const C = V();

export const aim = V();

export const has = (p, k) => p.st[k] > G.time;

export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export const isBot = (p) => p.bot && !p.dummy;

export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const gauss = () => (Math.random() + Math.random() + Math.random()) * 2 - 3;

export function chaosKind() {
  return G.chaos?.active?.k || G.chaos?.warn?.k || '';
}

// a duel: one careful opponent, as good as the person in front of it
export const dueling = () => G.mode == 'duel';

export const visible = (b, id, ago = 0.3) => G.time - (b.seen.get(id) ?? -99) < ago;

export const smart = (b) =>
  (dueling()
    ? clamp(G.save.data.duelSkill ?? 0.35, 0.05, 0.95)
    : clamp((G.mode == 'zombie' ? 0.5 : S.skill) + b.bias, 0.02, 0.95)) *
    level().skill +
  level().lift;

// an easy bot does not go for the last bit of a person
export const spare = (q) => !q.bot && q.hp < level().mercy;

export const dry = (p) => (G.weapons.reloading?.(p) ?? -1) >= 0 || (!!G.weapons.defs?.[p.w]?.clip && p.ammo[p.w] === 0);
