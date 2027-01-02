// The results screen after a match: show() fills it when the screen opens, frame() (results/frame.ts) animates the
// stage each frame, countdown() writes the time to the next game. init comes from ui.ts, which passes helpers (c).
// Runs on every screen; the numbers come from G.rules.results, which the host decided.
// Careful: the parts are in results/: ranks (who came where), headline, ranking (the list), stage (the 3D podium,
// drop() must run when the screen closes), frame (camera and animation).
// A new mode needs: ranksNow (results/ranks.ts), headline (results/headline.ts), cast (results/stage.ts) and
// nextWords here.

import * as fights from './fights.ts';
import * as rewards from './rewards.ts';
import * as career from './career.ts';
import * as goalsui from './goalsui.ts';
import * as mastery from './mastery.ts';
import * as trophyui from './trophyui.ts';
import { $ } from './ui/dom.ts';
import { clamp } from './core.ts';
import { BANANA } from './locker.ts';
import { calm } from './comfort.ts';
import { G, root, setG, setRoot, setUi, ui } from './results/ctx.ts';
import { RS } from './results/state.ts';
import { ranksNow } from './results/ranks.ts';
import { headline } from './results/headline.ts';
import { ranking } from './results/ranking.ts';
import { build, drop } from './results/stage.ts';
import { running, skip } from './results/frame.ts';

export { HTML } from './results/tables.ts';
export { drop } from './results/stage.ts';
export { frame } from './results/frame.ts';
// the time to the next one, in the button that starts it
export function countdown(r) {
  const more = $('[data-act=again]', root),
    t = $('.nextin', root),
    n = r.next ?? 0;
  const back = G.mode == 'duel' && G.online && !ui.rival(),
    ring = !more.hidden && !back;
  const words = nextWords(back) + n;
  if (t.textContent != words) {
    t.textContent = words;
  }
  t.classList.toggle('rs-quiet', ring);
  RS.total = Math.max(RS.total, G.rules.resT || n, 1);
  if (!ring) {
    return void delete more.dataset.n;
  }
  if (more.dataset.n != n) {
    more.dataset.n = n;
  }
  more.style.setProperty('--k', clamp((G.rules.resT ?? n) / RS.total, 0, 1).toFixed(3));
  if (G.mode == 'duel' && !G.cup?.on) {
    fights.againLook(G, more);
  }
}

// ---------- show ----------
export function show() {
  const r = G.rules?.results,
    fresh = r !== RS.seen;
  RS.seen = r;
  RS.rows = ranksNow();
  const duel = G.mode == 'duel' && !G.cup?.on,
    zombie = G.mode == 'zombie';
  // a kind decided by rounds shows them, beside the bananas
  const rounds = r?.kind && G.variant?.tally;
  if (rounds) {
    const won = (p) => +r.kind.win.includes(p.id);
    RS.rows = RS.rows
      .map((p) => ({ ...p, score: rounds(p.id), dmg: p.score }))
      .sort((a, b) => won(b) - won(a) || b.score - a.score || b.dmg - a.dmg);
  }
  const esc = zombie ? G.escape?.result() : null;
  root.classList.remove('s1', 's2', 's3');
  if (fresh) {
    RS.total = 0;
  }
  headline(esc);
  ranking(duel, rounds);
  const earn = $('.earn', root);
  rewards.takeHome($('.mine', earn), $('.news', earn));
  career.panel($('.rankbox', earn));
  goalsui.results(earn);
  mastery.results(earn, BANANA);
  trophyui.results(earn, career.justWon());
  earn.hidden =
    !$('.mine', earn).childElementCount &&
    $('.rankbox', earn).hidden &&
    !$('.gl-res', earn) &&
    !$('.ms-news', earn) &&
    !$('.zh-res', earn);
  const more = $('[data-act=again]', root);
  // a 1v1 has its rematch online too, both press it
  more.hidden = G.online && !duel;
  more.textContent = duel ? 'Rematch' : 'Again';
  more.classList.remove('fg-asked', 'fg-ready');
  delete more.dataset.n;
  fights.setPanel(G, $('.wintitle', root));
  $('.rfoot [data-act=leave]', root).textContent = 'Menu';
  build(esc);
  G.rsHold = fresh && !calm;
  // back from the road or the settings: it is all there already
  if (!fresh || calm) {
    for (const m of RS.stage.who) {
      m.landed = true;
    }
    skip();
  }
}

export function init(g, menu, c) {
  setG(g);
  setUi(c);
  setRoot($('.results', menu));
  G.on('starting', drop);
  G.on('zover', (e) => {
    RS.held = e.n;
  });
  G.on('started', () => {
    RS.held = null;
    RS.seen = null;
  });
  // any key skips to the end, and presses nothing on the way
  addEventListener(
    'keydown',
    (e) => {
      if (!running() || e.code == 'Tab' || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) {
        skip();
      }
    },
    true,
  );
  root.addEventListener('pointerdown', () => {
    if (running()) {
      skip();
    }
  });
}

// the words in front of the seconds to the next game
function nextWords(back) {
  if (G.mode == 'zombie') {
    return 'Next game in ';
  }
  if (G.mode != 'duel') {
    return 'Next match in ';
  }
  return back ? 'Back to the lobby in ' : 'Next fight in ';
}
