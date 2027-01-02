// What happens when something is picked in the locker: saved, put on show, and worn at once in a running match.
// Read src/locker.ts first. This and the Extras page are what writes the chosen looks into G.save.data.
//
// Careful: wear() with guns changes the weapons in your hands. Modes that hand out their own (1v1, Horror, Hardcore
// Zombies, variants with a weapon) must stay out of it: a new mode of that kind goes in swapLoad().
import { G, GUNS } from '../core.ts';
import { wornBy } from '../extras/list.ts';
import { dress } from './stage.ts';
import { refresh } from './refresh.ts';
import { S, hold, type Card } from './state.ts';

const later = () => G.ui?.toast?.('New weapons next game', '#ffcb1f');
/** Wear it right away when the locker was opened in the middle of a game. Everybody hears of it through 'look'. */
export function wear(guns?: boolean) {
  const d = G.save.data,
    me = G.self();
  if (!me) {
    return;
  }
  Object.assign(me.look, {
    char: d.char,
    fit: d.fit,
    tag: d.tag,
    title: d.title,
    cre: d.creator?.level | 0,
    skin: d.skin,
    skins: { ...d.skins },
    ...wornBy(d),
  });
  G.local('look', { id: me.id });
  // practice may have handed you other weapons, and new clothes do not change those
  if (guns) {
    swapLoad(me, d);
  }
}
function swapLoad(me, d) {
  const same = me.load.indexOf(me.w);
  // a 1v1 gives both the same three, and Horror has none to carry. Hardcore: a gun swapped in would come full
  if (G.mode == 'duel' || G.variant?.rounds || G.mode == 'horror' || G.zombies?.hardcore) {
    return later();
  }
  // a mode or a mission that hands out the weapon right now keeps it in your hands. Careful: one that only can
  // (weapon() gives nothing) once refused the pick too
  if (G.variant?.weapon?.(me) != null) {
    return later();
  }
  // keep the find from a crate in the fourth slot
  me.load = [...d.load, ...me.load.slice(3)];
  if (same >= 0 && me.w != me.load[same]) {
    if (G.weapons?.select) {
      G.weapons.select(me.load[same]);
    } else {
      me.w = me.load[same];
    }
  }
}
// a weapon goes into the open slot, and changes places with it if it is already carried
function intoSlot(d, k: string) {
  const at = d.load.indexOf(k);
  if (at >= 0) {
    d.load[at] = d.load[S.slot];
  }
  d.load[S.slot] = k;
  hold(k);
}
/** A card of yours was pressed: what it is depends on the open tab. */
export function choose(c: Card) {
  const d = G.save.data,
    { look, tab, gunKey } = S,
    i = c._i;
  if (tab == 'skin') {
    look.skin = i;
    d.skins[gunKey] = i;
  }
  if (tab == 'fit') {
    look.fit = d.fit = i;
  }
  // a costume hides who you are, so picking a monke goes back to street clothes
  if (tab == 'char') {
    look.char = d.char = i;
    look.fit = d.fit = 0;
  }
  if (tab == 'gun') {
    intoSlot(d, GUNS[i]);
  }
  G.save.write();
  wear(tab == 'gun');
  dress(tab == 'skin' || tab == 'gun' ? 'gun' : 'monke');
  refresh();
}
/** A skin you have not earned, only to look at and shoot with in here. Nothing is saved. */
export function tryOn(i: number) {
  S.look.skin = i;
  dress('gun');
  refresh();
}
/** An outfit that is still to be won, the same way. */
export function tryFit(i: number) {
  S.look.fit = i;
  dress('monke');
  refresh();
}
