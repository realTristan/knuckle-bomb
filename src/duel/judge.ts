// Who won a round, for any two sides: the 1v1 (rounds.ts, one player a side) and 2v2 and 3v3 (variants/squads.ts).
// Last side standing wins. Both gone within TRADE is a draw. On time more players standing wins, then more damage.
// Pure: no state, so that both kinds of rounds can never drift apart.

import { rng } from '../core.ts';

/** seconds: both sides gone this close together is a draw */
const TRADE = 0.25;
/** draws in a row before a coin decides */
export const REPLAYS = 2;

/** down: when each player fell (a side without players is out at once). dmg: harm done by each of the two sides.
 * null: the round goes on. win -1: nobody yet, replay it or toss a coin */
export function decide(
  sides: string[][],
  down: Record<string, number>,
  dmg: number[],
  left: number,
  time: number,
): { win: number; why: string } | null {
  const out = sides.map((l) => l.every((id) => id in down)),
    at = sides.map((l) => Math.max(0, ...l.map((id) => down[id] ?? 0)));
  if (out[0] || out[1]) {
    if (time - Math.min(...at.filter((_, t) => out[t])) < TRADE) {
      return null;
    }
    return out[0] && out[1] ? { win: -1, why: 'draw' } : { win: out[0] ? 1 : 0, why: 'splat' };
  }
  if (left > 0) {
    return null;
  }
  const up = sides.map((l) => l.filter((id) => !(id in down)).length),
    off = up[0] - up[1] || Math.round(dmg[0]) - Math.round(dmg[1]);
  return off ? { win: off > 0 ? 0 : 1, why: 'time' } : { win: -1, why: 'draw' };
}

/** which side the coin gives a round that was drawn too often, the same on every page */
export const toss = (seed: number) => (rng(seed)() * 2) | 0;
