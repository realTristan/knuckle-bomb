// Who has which rank: mine from the save, a bot's from its name, another player's from what came with him. Read
// src/career.ts first. Nothing here writes.
//
// Careful: p.rank and p.pr of a person are only what his page says, they are for show.
import { G } from '../core.ts';
import * as ranks from '../ranks.ts';
import { ROMAN } from '../prestige.ts';
import { el } from '../locker/dom.ts';
import { badge } from './badge.ts';
const { rankOf } = ranks;

export const data = () => G.save.data;
// ---------- who has which rank ----------
/** My rank, with its label and prestige. */
export const mine = () => {
  const r = rankOf(data().rank?.pts),
    pr = data().rank?.pr | 0;
  return { ...r, pr, label: (pr ? `Prestige ${ROMAN[pr]}, ` : '') + r.label };
};
/** how good the bots are that I play against */
export const level = () => G.net?.level || data().set.bots;
/** Rank (0..7) of any player, for nameplates and score lists. */
export const rankIx = (p) => {
  if (p.id == G.me) {
    return mine().i;
  }
  return p.bot ? ranks.botRank(p.name, level()) : p.rank | 0;
};
/** Prestige (0..10) of any player. */
export const prIx = (p) => {
  if (p.id == G.me) {
    return data().rank.pr | 0;
  }
  return p.bot ? ranks.botPr(p.name, level()) : p.pr | 0;
};
/** My badge and rank name into button b (home screen). */
export function chip(b) {
  const r = mine();
  b.innerHTML = badge(r.i, r.step, r.pr);
  b.append(el('span', '', r.name));
  b.setAttribute('aria-label', 'Rank: ' + r.label);
}
