// "Was this really played?": the one question every counter asks (wins, matches, goals, medals, Stats, ranks, prizes).
//
// Called by: rules/end.ts, stats.ts, goalsui.ts, mastery.ts, career/match.ts.
// Careful: these were each answered on their own once, and practice gave medals, and a rival who left at once or a
// mission played again gave a win each time. A new counter asks here, a new way to farm is closed here.
import { G } from './core.ts';
import { state } from './adventure/state.ts';

/** seconds in a match: who came later than this did not play it, and one that ran no longer was no match */
const LATE = 40,
  /** seconds: who came later than this did not escape with that run */
  LAST_MOMENT = 60;

/** May what happens now be counted at all: not in practice, not in the hideout, not while only watching. */
export const counting = () => G.mode != 'menu' && G.mode != 'practice' && G.mode != 'den' && !G.watch?.viewer;

/** Asked at the end of a game: does it count as a match, and its win as a win. */
export function played() {
  if (!counting()) {
    return false;
  }
  if (G.mode == 'duel') {
    // a rival who left before one round was done gave no fight
    const D = G.rules.duel;
    return !(D?.left && !Object.values<number>(D.wins).some((n) => n > 0));
  }
  const mission = G.mode == 'match' && G.variants?.id == 'adventure' && state.result;
  if (mission) {
    // a mission finished before counts once and no more, a quick first finish counts all the same
    return !mission.replay && (mission.won || G.rules.take.t > LATE);
  }
  return G.rules.take.t > LATE;
}
/** Zombies: was I there early enough for an escape to be mine. */
export const escapedWithIt = () => counting() && G.rules.take.t > LAST_MOMENT;
