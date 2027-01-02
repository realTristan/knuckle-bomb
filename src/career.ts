// Ranks on screen, the front door: what other files import. The parts are in src/career/:
//   badge.ts    draws the badge            who.ts     which rank a player has
//   page.ts     the Rank screen            results.ts the rank box after a match
//   match.ts    what a match tells the ranks (the only one that changes the save)
// The rules (points, ranks, streaks) are ranks.ts, plain logic. Called by main.ts (init, update) and the screens.
// Everything happens on the own screen. Called "career" because prestige and stats hang off it too.
//
// Careful: G.horrorWon is set here and read elsewhere.
import { drawGuns, stopGuns } from './turning.ts';
import * as stats from './stats.ts';
import * as ps from './prestigeui.ts';
import { G } from './core.ts';
import { el } from './locker/dom.ts';
import { badge } from './career/badge.ts';
import { data } from './career/who.ts';
import { V, screen, openPrestige } from './career/page.ts';
import { count } from './career/results.ts';
import {
  started,
  over,
  splat,
  another,
  gotCreator,
  round,
  escaped,
  spawned,
  joined,
  closing,
  settle,
  survived,
} from './career/match.ts';

export { badge } from './career/badge.ts';
export { mine, rankIx, prIx, chip } from './career/who.ts';
export { screen, openPrestige } from './career/page.ts';
export { panel, rush, busy } from './career/results.ts';
export { lifeBest, costly, quit, justWon } from './career/match.ts';

/** Every frame: prestige show, turning guns, the points counting up on the results. */
export function update(raw: number) {
  ps.update(raw);
  if (G.screen == 'rank' || G.screen == 'prestige') {
    drawGuns(raw);
  } else {
    stopGuns();
  }
  if (G.screen == 'results' && !G.rsHold) {
    count(raw);
  }
}
export function init(_g, menu: HTMLElement) {
  G.horrorWon = survived;
  const page = (V.page = el('section', 'screen career'));
  page.dataset.s = 'rank';
  page.hidden = true;
  page.innerHTML =
    '<header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Rank</h2></header><div class="scroll"></div>';
  menu.append(page);
  // the header of this page goes when the bar moves in, so the switch is part of what scrolls
  const sw = (V.sw = el('div', 'seg st-switch'));
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Rank, prestige or stats');
  sw.innerHTML =
    '<div><button type="button" data-v="rank" data-snd="press">Rank</button><button type="button" data-v="prestige" data-snd="press">Prestige</button><button type="button" data-v="stats" data-snd="press">Stats</button></div>';
  for (const b of sw.querySelectorAll('button')) {
    b.onclick = () => {
      V.part = b.dataset.v;
      screen();
      page.querySelector('.scroll').scrollTop = 0;
      b.focus({ preventScroll: true });
    };
  }
  stats.init();
  ps.init(G, menu, { badge, open: openPrestige, redraw: screen });
  settle();
  addEventListener('pagehide', closing);
  // it was only put aside and came back
  addEventListener('pageshow', (e) => {
    if (e.persisted && data().owes) {
      delete data().owes;
      G.save.write();
    }
  });
  G.on('started', started);
  G.on('over', over);
  G.on('die', splat);
  G.on('mysplat', another);
  G.on('gotcreator', gotCreator);
  G.on('hend', round);
  G.on('zescaped', escaped);
  G.on('spawn', spawned);
  G.on('join', joined);
}
