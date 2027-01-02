// Keyboard and gamepad in the menus (a gamepad sends made up key events, see input.ts): Esc, arrows to the nearest
// button, and guard() against the second half of a double click or a trigger still held when a screen opens.
// Careful: listeners run in the order they were added (capture phase). photo, watch, replay and results add theirs
// before this one so that their Esc wins.

import * as comfort from '../comfort.ts';
import { G, menu } from './ctx.ts';
import { UI } from './state.ts';
import { ACT } from './actions.ts';
import { $ } from './dom.ts';
import { mapSheet } from './mapsheet.ts';
import { closeLetters } from './padkeys.ts';
import { optOpen, optSheet } from './options.ts';
import { blk, setBlk } from './block.ts';
import { back, pickMode } from './screens.ts';

// the second half of a double click must not press something on the next screen,
// and neither may the trigger finger when a match ends
const tooSoon = () => G.screen && performance.now() - UI.openedAt < ({ results: 800, unlocked: 500 }[G.screen] || 0);
export function guard(e) {
  const on = e.target.closest?.('#menu');
  if (on && (tooSoon() || (e.detail > 1 && performance.now() - UI.openedAt < 400))) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}
export function onClick(e) {
  // a click beside the map sheet closes it, as beside every other sheet
  if (e.target.id == 'maps') {
    G.audio?.ui?.('back');
    return mapSheet(false);
  }
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) {
    ACT[b.dataset.act]?.(b);
  }
}
export function onKey(e) {
  // the keys page is waiting for this one
  if (comfort.onKey(e)) {
    return;
  }
  UI.keys = true;
  // a held key presses a button once, never again and again
  if (
    /^(Enter|NumpadEnter|Space)$/.test(e.code) &&
    e.target.matches?.('button,input[type=checkbox]') &&
    (e.repeat || tooSoon())
  ) {
    e.preventDefault();
    return;
  }
  if (!UI.overlay.hidden) {
    if (e.code == 'Escape') {
      e.preventDefault();
    }
    return;
  }
  if (e.code == 'Tab' && !$('#maps').hidden) {
    const l = [...$('#maps').querySelectorAll('button')].filter((b) => b.offsetWidth),
      i = l.indexOf(document.activeElement);
    if (i < 0 || i == (e.shiftKey ? 0 : l.length - 1)) {
      e.preventDefault();
      l.at(e.shiftKey ? -1 : 0)?.focus();
    }
    return;
  }
  if (e.code == 'Escape' && !$('#maps').hidden) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return mapSheet(false);
  }
  if (e.code == 'Escape' && G.party?.esc()) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return;
  }
  if (e.code == 'Escape' && optOpen) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return optSheet(false);
  }
  if (e.code == 'Escape' && blk?.ask) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return setBlk(null, blk.id);
  }
  if (e.code == 'Escape' && closeLetters()) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return;
  }
  if (!G.screen || e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }
  const text = e.target.matches?.('input:not([type=range]):not([type=checkbox])');
  // a gamepad cannot type, so it must not get stuck in a text box: B lets go, the d-pad walks on
  if (text && !e.isTrusted && e.code == 'Escape') {
    e.preventDefault();
    e.target.blur();
    return;
  }
  const typing = text && e.isTrusted;
  if (e.code == 'Escape' || (e.code == 'KeyP' && G.screen == 'pause')) {
    if (typing && e.target.value) {
      e.target.value = '';
      e.preventDefault();
      return;
    }
    // no way back from the results by itself: Esc only walks to Menu
    if (G.screen == 'results') {
      e.preventDefault();
      $('.rfoot [data-act=leave]', menu)?.focus();
      return;
    }
    if (e.repeat || (G.screen == 'home' && !pickMode)) {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    back();
    return;
  }
  // arrows move to the closest control in that direction
  const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
  if (
    !D ||
    typing ||
    (e.target.type == 'range' && D[0]) ||
    (e.target.closest?.('.rail') && D[0]) ||
    (e.target.getAttribute?.('role') == 'tab' && along(e.target, D))
  ) {
    return;
  }
  // whatever lies on top has the arrows to itself
  const top = [$('#padkeys'), $('#pt-sheet'), $('#maps'), $('#wa-ask')].find((s) => s && !s.hidden);
  const sec = top || (G.screen == 'photo' ? $('#ph-box') : $(`[data-s=${G.screen}]`, menu)),
    at = document.activeElement?.getBoundingClientRect();
  if (!sec || !at) {
    return;
  }
  e.preventDefault();
  if (!sec.contains(document.activeElement)) {
    ($('.btn.yel.big', sec) || $('button', sec))?.focus();
    return;
  }
  let best = null,
    bd = 1e9;
  for (const q of sec.querySelectorAll('button,input')) {
    if (q == document.activeElement || q.disabled) {
      continue;
    }
    const r = q.getBoundingClientRect();
    if (!r.width) {
      continue;
    }
    const x = r.left + r.width / 2 - at.left - at.width / 2,
      y = r.top + r.height / 2 - at.top - at.height / 2;
    const f = x * D[0] + y * D[1],
      s = Math.abs(x * D[1]) + Math.abs(y * D[0]);
    if (f > 4 && f + s * 2 < bd) {
      bd = f + s * 2;
      best = q;
    }
  }
  best?.focus();
}

// a column or a row of tabs: is the arrow along it? The other way leaves the tabs
function along(tab, D) {
  const [a, b] = tab.parentElement.children;
  return !!(b && b.offsetTop > a.offsetTop + 4 ? D[1] : D[0]);
}
