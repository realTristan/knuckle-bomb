// What the parts of the locker panel share. Read src/locker.ts first.
//
// One object, S, holds the choices of the open locker. It is written only by the files in src/locker/:
//   tab, slot, part ... which page, which of the three weapon slots, style or title
//   gunKey, look ...... what is on show on the stage. look is what the monke WEARS ON SHOW, which may be a locked thing
//                       that is only tried on. What is really yours and worn is G.save.data, never read look as that.
//   cards, picks ...... the buttons now on the page, marked again by refresh()
//
// Careful: S.look is one object that the stage (locker.fire.ts) keeps a hold of. Change its fields, never replace it.
import { icon } from '../icons.ts';
import { G, skinOf } from '../core.ts';
import type { Look } from '../types/shop.ts';

export const LOCK = icon('lock');
export const TICK = icon('tick');
export const BANANA = icon('banana', 'ico nana');

/** A card or slot button, with what refresh() needs to know about it. */
export type Card = HTMLButtonElement & { _i?: number; _no?: boolean; _stat?: HTMLElement; _k?: string };

export const S = {
  tab: 'skin',
  slot: 0,
  part: 'tag',
  gunKey: 'minigun',
  look: { char: 0, fit: 0, skin: 0 } as Look,
  /** the upgrade page of the weapon on show is open */
  upping: false,
  /** the next outfit page opens at the beta tester rewards */
  toBeta: false,
  /** the panel, and the parts of it that are looked up once in dom() */
  root: null as HTMLElement | null,
  els: {} as Record<string, HTMLElement>,
  cards: [] as Card[],
  /** on the Skins page: the row of guns to dress, and the box of "Use on all guns" */
  picks: [] as Card[],
  every: null as HTMLElement | null,
  /** lazy pictures of the cards (pictures.ts) and the Extras page (extras/locker.ts) */
  shots: null as any,
  extras: null as any,
};

/** Put a weapon on show, in the skin you have chosen for it. Nothing is saved. */
export const hold = (k: string) => {
  S.gunKey = k;
  S.look.skin = skinOf(G.save.data, k);
};
/** above this many guns or skins the locker shows headings */
export const LONG = 16;
