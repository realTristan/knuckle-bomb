// How the shop is worked: use at the machine opens it (a fresh press), walking, jumping or firing closes it, Escape and a
// click beside it too, and the pad's buttons while it is open. Also sets the key hint for the shop and the radio.
// Careful: these listeners run on capture for the whole page; they must let everything through while the shop is shut.
// useHit is taken here so nobody else acts on the same press.
import * as secret from '../secret.ts';
import { move, open, show } from './panel.ts';
import { G, REACH, api, st } from './state.ts';
import { buy, near, trading } from './books.ts';

let hinted = null;
// Esc closes it and does not also pause the game
export function onKey(e) {
  if (!open || G.screen || e.code != 'Escape') {
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  show(false);
  G.audio?.ui?.('back');
}
// so does a click beside it, which is no shot
export function onClick(e) {
  if (!open || G.screen || G.input?.touch || e.target.closest?.('.zs-panel')) {
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  show(false);
  G.audio?.ui?.('back');
}
/** Sets or clears the shop key hint, leaving those of others alone. */
export function hint(v) {
  if (!G.ui) {
    return;
  }
  if (v) {
    if (!G.ui.hint || G.ui.hint === hinted) {
      G.ui.hint = hinted = v;
    }
    return;
  }
  if (hinted && G.ui.hint === hinted) {
    G.ui.hint = null;
  }
  hinted = null;
}
const HINT = { key: 'E', text: 'Shop', mid: true };
const CLOSED = { key: 'E', text: 'Closed', mid: true };
// a gamepad while it is open: the d-pad picks, use buys, B closes. True if the press was for the shop
export function pad(i) {
  if (!open || G.screen) {
    return false;
  }
  const step = ({ 14: [-1, 0], 15: [1, 0], 12: [0, -1], 13: [0, 1] } as Record<number, [number, number]>)[i];
  if (step) {
    move(...step);
  } else if (i == 1) {
    show(false);
    G.audio?.ui?.('back');
  } else {
    return i == 11;
  } // no dancing at the counter
  return true;
}
const closedHint = (closed, radio) => (closed ? CLOSED : radio);
let hp = 0;
/** Every frame for the own player: opening, closing and the hint. */
export function hands(me) {
  const I = G.input,
    may = !!me && api.standing(me) && !G.screen && G.phase == 'play';
  const by = may && near(me),
    here = by && trading(),
    closed = by && !here;
  const radio = may && !by ? secret.prompt(me) : null;
  if (open && !here && !(may && trading() && st.at && Math.hypot(me.p.x - st.at.x, me.p.z - st.at.z) < REACH + 2)) {
    show(false);
  }
  // so does walking on or jumping: a fresh step, not the one that brought you here
  if (open) {
    const walks = Math.hypot(I?.fwd || 0, I?.strafe || 0) > 0.3;
    st.from ||= { still: false };
    if (!walks) {
      st.from.still = true;
    }
    if ((walks && st.from.still) || I?.jumpHit) {
      show(false);
    }
  }
  // and shooting, with a gamepad or a finger
  if (open && I?.fireHit) {
    show(false);
  }
  // and being bitten: the window is in the way of what does it
  if (open && me && me.hp < hp - 0.5) {
    show(false);
  }
  hp = me?.hp ?? 0;
  // an ammo crate says itself what to do (hardcore.js)
  hint(here && !open ? HINT : closedHint(closed, radio));
  if (!may || !I || !I.useHit) {
    return;
  }
  if (open) {
    // on a pad Use buys. With keys E does nothing here: only the X and Esc close the shop, or it shuts under somebody who presses E to buy
    if (I.pad) {
      buy(me, st.sel);
    }
  } else if (here) {
    show(true);
    G.audio?.ui?.('press');
  } else if (closed) {
    G.audio?.play?.('zombie_tin', { p: st.at });
    st.boughtT = G.time;
  } else if (radio) {
    secret.use(me);
  } else {
    return;
  }
  I.useHit = false;
}
