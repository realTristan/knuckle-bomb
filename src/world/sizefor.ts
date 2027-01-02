// How big the next match is. On its own because main.ts asks, and size.ts would pull the whole world in before it is time.
import { G } from '../core.ts';
import { KINDS } from '../variants/list.ts';

/** o: what whoever starts the match asked for. */
export function sizeFor(o?: string) {
  const kind = G.variants?.kindNow?.();
  // 2v2 and 3v3 are always fought on the small map
  const small = KINDS[kind]?.rounds ? 's' : '';
  return kind == 'adventure' ? 'l' : small || o || G.net?.size || G.save.data.set.size || 'l';
}
