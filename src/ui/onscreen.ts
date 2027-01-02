// What has to happen each time another screen opens ('screen' event) and when the home page is drawn.
// A new page needs a line here (to fill it), in back() (ui/screens.ts) and in the markup.

import * as rewards from '../rewards.ts';
import * as res from '../results.ts';
import * as career from '../career.ts';
import * as seasonui from '../seasonui.ts';
import { UI } from './state.ts';
import { blk, setBlk } from './block.ts';
import { G, hud, menu } from './ctx.ts';
import { E } from './build.ts';
import { optSheet } from './options.ts';
import { keysOpen, showPicks, showSet } from './settings.ts';
import { $, C, H, T } from './dom.ts';
import { barOn, bunch, lobby, picking, setup } from './screens.ts';
import { names } from './save.ts';
import { joinNote } from './online.ts';
import { placeToast } from './messages.ts';
import { pause } from './pause.ts';
import { secretRest } from './secret.ts';

export function onScreen(s) {
  if ((s == 'locker' || s == 'settings') && ['home', 'pause', 'results'].includes(UI.cur)) {
    UI.from = UI.cur;
  }
  rewards.leaving(s, UI.cur);
  if (s == 'rank' && ['home', 'locker', 'results'].includes(UI.cur)) {
    UI.rankFrom = UI.cur;
  }
  UI.cur = s;
  UI.openedAt = performance.now();
  // a question does not follow you to another screen, the answer does
  if (blk) {
    setBlk(blk.ask ? null : { ...blk, t: UI.openedAt + 2000 });
  }
  for (const e of menu.children) {
    e.hidden = !s || e.dataset.s != s;
  } // the map picker has no name and always closes
  hud.hidden = !!s || G.mode == 'menu';
  E.tab.hidden = true;
  E.tab._h = true;
  if (s != 'results') {
    res.drop();
  }
  optSheet(false);
  keysOpen(false);
  showPicks();
  const sec0 = s && $(`[data-s=${s}]`, menu),
    bar = $('#bar');
  C(menu, 'withbar', barOn(s));
  bunch();
  if (barOn(s)) {
    sec0.prepend(bar);
    names();
    career.chip($('.myrank'));
    for (const b of bar.querySelectorAll('[data-to]')) {
      b.toggleAttribute('aria-current', b.dataset.to == s);
    }
  }
  if (lobby()) {
    sec0.append($('.status'), $('#room'));
    joinNote('');
    hud.hidden = true;
  }
  if (UI.toastT) {
    placeToast();
  }
  if (s == 'home') {
    home();
  }
  // a game that runs keeps the bots it began with
  if (s == 'settings') {
    H($('[data-s=settings] [data-pick=bots]').closest('.seg'), !['menu', 'practice', 'den'].includes(G.mode));
  }
  if (s == 'settings') {
    menu.querySelectorAll('input[data-set]').forEach(showSet);
  }
  if (s == 'pause') {
    pause();
    const c = $('.leaving');
    H(c, !career.costly());
    T(c, G.mode == 'duel' || G.variant?.ranked ? 'Leaving now counts as a loss' : 'Leaving now counts as last place');
  }
  if (s == 'road') {
    rewards.road();
  }
  if (s == 'rank') {
    career.screen();
  }
  if (s == 'unlocked') {
    rewards.show();
  }
  if (s == 'results') {
    res.show();
  }
  const sec = s && $(`[data-s=${s}]`, menu);
  if (sec) {
    sec.querySelectorAll('.scroll').forEach((e) => {
      e.scrollTop = 0;
    });
    if (UI.keys) {
      (s == 'locker'
        ? $('.tab[aria-selected=true]', sec)
        : [...sec.querySelectorAll('.btn.yel.big')].find((b) => b.offsetWidth) || $('.btn', sec)
      )?.focus({ preventScroll: true });
    }
  } else {
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
}
// said once, on the home page when all has arrived: what the mark of beta.ts gives. A tap on it shows the outfit
export function betaWord() {
  const d = G.save.data;
  if (d.betaSeen || !G.ready || G.screen != 'home') {
    return;
  }
  d.betaSeen = true;
  G.save.write();
  G.ui.toast('Beta tester rewards are yours', '', () => G.locker.beta());
}
export function home() {
  betaWord();
  $('.home .gorow').before($('.status'));
  joinNote('');
  picking(false);
  setup();
  if (!$('.secret.yes')) {
    secretRest();
  }
  const n = rewards.nextUp('Next'),
    b = $('.next');
  b.hidden = !n;
  if (n) {
    b.replaceChildren(...n);
  }
  seasonui.home(G);
}
