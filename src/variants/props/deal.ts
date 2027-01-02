// Giving every hider a thing at the start of a round, and the check that a message is about its sender.
import { G } from '../../core.ts';
import { X, S, world, CHANGES } from './state.ts';

// what a new round gives every hider, the same on every page
export function deal() {
  const f = X.rng(X.seed ^ Math.imul(S.round, 7919));
  S.forms = new Map(
    S.hide.map((id) => [id, { k: world.kinds[(f() * world.kinds.length) | 0], left: CHANGES, lock: null }]),
  );
}
// A message must come from the page that runs that player
export const owns = (d, from) => G.players.get(d.a)?.owner === from;
