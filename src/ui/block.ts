// Blocking other real players (never bots or yourself), in the pause menu, the lobby and the results.

import { G, menu } from './ctx.ts';
import { $, H, el, ico, nick } from './dom.ts';
import { lobby, roomScreen } from './screens.ts';
import { netLook } from './online.ts';

// ---------- blocking: real people only, never a bot or yourself ----------
export let blk = null;
let peopleSig = '';
export const reals = () =>
  G.online ? (G.net?.peers || []).map((p) => G.players.get(p.id)).filter((p) => p && !p.bot && p.id != G.me) : [];
export function banButton(p) {
  const b = el('button', 'ban');
  b.innerHTML = ico('block');
  b.dataset.id = p.id;
  b.setAttribute('aria-label', 'Block ' + p.name);
  b.onclick = () => setBlk({ ask: 1, id: p.id, name: p.name, at: performance.now() });
  return b;
}
export function setBlk(s, back?) {
  blk = s;
  const sec = $(`[data-s=${G.screen}]`, menu);
  for (const box of menu.querySelectorAll('.blk')) {
    H(box, !s);
    H(box.previousElementSibling, !!s);
    if (!s) {
      box.replaceChildren();
      continue;
    }
    const t = el('b', '', blockTitle(s));
    if (!s.ask) {
      box.replaceChildren(t);
      if (!s.gone) {
        box.insertAdjacentHTML('afterbegin', ico('tick'));
      }
      continue;
    }
    const row = el('div', 'row'),
      yes = el('button', 'btn pink', 'Block'),
      no = el('button', 'btn white', 'Cancel');
    no.dataset.snd = 'back';
    // not with the second half of a double click
    yes.onclick = () => {
      if (performance.now() - s.at > 350) {
        block(s);
      }
    };
    no.onclick = () => setBlk(null, s.id);
    row.append(yes, no);
    box.replaceChildren(t, row);
  }
  peopleSig = '';
  if (s?.ask) {
    $('.blk .white', sec)?.focus({ preventScroll: true });
  } else if (back) {
    $(`.ban[data-id="${CSS.escape(back)}"]`, sec)?.focus({ preventScroll: true });
  }
}
function block({ id, name }) {
  let ok = false;
  try {
    ok = G.net.block(id);
  } catch {
    /* it says so below */
  }
  setBlk({ id, name, gone: !ok, t: performance.now() + 2600 });
  // it was their room, so now you are in the menu
  if (G.mode == 'menu') {
    if (!G.net?.room) {
      G.setScreen('home');
    } else if (!lobby()) {
      G.setScreen(roomScreen());
    }
  }
  netLook();
}
export function people() {
  if (blk && !blk.ask && performance.now() > blk.t) {
    setBlk(null);
  }
  const l = reals(),
    // somebody only watching has no body, and can be blocked all the same
    seen = (G.online && G.net?.watchers) || [],
    sig = [...l, ...seen].map((p) => p.id + p.name).join() + !!blk;
  if (sig == peopleSig) {
    return;
  }
  peopleSig = sig;
  H($('.people'), !l.length && !seen.length && !blk);
  // the list is made anew, and the keyboard stays on the same button
  const held = document.activeElement?.closest?.('.plist') && (document.activeElement as HTMLElement).dataset.id;
  $('.plist').replaceChildren(
    ...l.map((p) => {
      const li = el('li'),
        n = el('span', 'nm', p.name);
      nick(n, p);
      li.append(n, banButton(p));
      return li;
    }),
    ...seen.map((p) => {
      const li = el('li');
      li.append(el('span', 'nm', p.name + ', watching'), banButton(p));
      return li;
    }),
  );
  if (held) {
    $(`.plist .ban[data-id="${CSS.escape(held)}"]`)?.focus({ preventScroll: true });
  }
  // somebody who left needs no button any more
  for (const b of menu.querySelectorAll('.ranks .ban')) {
    if (!l.some((p) => p.id == b.dataset.id)) {
      b.remove();
    }
  }
}

// the question before blocking, then what came of it
function blockTitle(s) {
  if (s.ask) {
    return `Block ${s.name}?`;
  }
  return s.gone ? `${s.name} already left` : `Blocked ${s.name}`;
}
