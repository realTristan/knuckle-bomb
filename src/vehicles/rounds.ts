// No rides in the rounds of 2v2 and 3v3, as in a 1v1. Asked of the kind about to start: this part resets before the
// variants do, so G.variant is still the one of the last match.
import { G } from '../core.ts';
import { KINDS } from '../variants/list.ts';

export const noRides = () => G.mode == 'match' && !!KINDS[G.variants?.kindNow?.()]?.rounds;
