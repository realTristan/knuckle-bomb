// All screens over the game (home, lobby, settings, pause, results) and the HUD. This file is only the front door:
// main.ts calls init/reset/update, and init wires the DOM events and G.on events and fills G.ui (src/types/ui.ts).
// The work lies in src/ui/ (see each file there). Others reach the UI through G.ui.* and the exported cap().
//
// Runs on every screen (host and guest alike). The UI never decides game rules: it reads G and asks (G.start, G.net.*).
// Where things live: pages and their HTML ui/markup.ts, which page is open ui/screens.ts + ui/onscreen.ts,
// clicks ui/actions.ts (data-act="x" runs ACT.x), keys ui/keys.ts, in-match HUD ui/hud.ts, save file ui/save.ts.
//
// Careful:
// - A new mode must be added to MODES (ui/tables.ts), HALL and art/<mode>.webp (ui/markup.ts), lobby() and roomScreen()
//   (ui/screens.ts), the in-match status list in onNet (ui/online.ts) and the Tab title (ui/scoreboard.ts).
// - A new field in the save must be kept by cleanSave (ui/save.ts), or it is silently dropped at the next load.
// - Whatever a match leaves on screen has to be cleared in reset() here or started() (ui/start.ts).

import * as comfort from './comfort.ts';
import * as rewards from './rewards.ts';
import * as adventure from './adventure/screen.ts';
import * as pop from './pop.ts';
import * as rightclick from './rightclick.ts';
import * as career from './career.ts';
import * as goalsui from './goalsui.ts';
import * as transfer from './transfer.ts';
import * as creatorsui from './creatorsui.ts';
import * as drag from './drag.ts';
import * as res from './results.ts';
import { init as initHero } from './hero.ts';
import { initCrew, clock, drawCrew } from './crew.ts';
import { showMonke, snapSome } from './locker.ts';
import { initGuns } from './turning.ts';
import { G, hud, menu, setG, setHud, setMenu } from './ui/ctx.ts';
import { cleanSave, names, otherTab, roll, typed } from './ui/save.ts';
import { $, H, nick, tint } from './ui/dom.ts';
import { UI } from './ui/state.ts';
import { E, build } from './ui/build.ts';
import { goesOn, lostPicture } from './ui/pause.ts';
import { applySet, choose, device, showPicks, sounds } from './ui/settings.ts';
import { banner, hush, noPower, splat, toast, toastFrame } from './ui/messages.ts';
import { ask, back, bunch, lobby } from './ui/screens.ts';
import { guard, onClick, onKey } from './ui/keys.ts';
import { banButton, reals } from './ui/block.ts';
import { rival, roundOver } from './ui/duel.ts';
import { onScreen, betaWord } from './ui/onscreen.ts';
import { started } from './ui/start.ts';
import { netLook, onNet, onWho } from './ui/online.ts';
import { menuFrame } from './ui/behind.ts';
import { hudFrame } from './ui/hud.ts';

export { cap } from './ui/dom.ts';

// ---------- module ----------
export function init(g) {
  setG(g);
  cleanSave();
  comfort.init();
  setMenu($('#menu'));
  setHud($('#hud'));
  UI.overlay = $('#overlay');
  build();
  rewards.init(G, menu);
  adventure.init(G, menu);
  pop.init(G);
  rightclick.init(G);
  career.init(G, menu);
  goalsui.init(G, menu);
  transfer.init(G, menu);
  creatorsui.init(G, menu);
  UI.$clock = E.clock;
  UI.$low = $('.h-low');
  UI.$next = $('.next');
  document.body.classList.toggle('touch', !!G.input?.touch);
  lostPicture();
  // no Tab on a phone: the goal, the little leaderboard and the clock open the scores, a tap on them closes
  hud.addEventListener('click', (e) => {
    if (!G.input?.touch || !e.target.closest('.goal, #lb, #clock, #tab')) {
      return;
    }
    G.audio?.ui?.('press');
    G.input.peek();
  });
  const room = /^#room=([a-z]{5})$/i.exec(location.hash);
  const d = G.save.data;
  if (room) {
    $('#code').value = room[1].toUpperCase();
    d.set.who = 'friends';
  }
  if (!d.name) {
    roll();
  }
  G.ui = {
    playMode: (m) => {
      choose('mode', m);
      G.setScreen('home');
    },
    toast,
    noPower,
    banner,
    back,
    ask,
    cleanSave,
    hint: null,
    names,
    get killer() {
      return UI.killer;
    },
  };
  menu.addEventListener('click', onClick);
  drag.init();
  // before the keys of the menu: a key there skips to the end of the results
  res.init(G, menu, { reals, banButton, nick, tint, rival });
  addEventListener('keydown', onKey, true);
  document.addEventListener('input', (e) => {
    if ((e.target as HTMLElement).matches?.('.myname')) {
      typed(e.target);
    }
  });
  document.addEventListener('focusout', (e) => {
    if ((e.target as HTMLElement).matches?.('.myname')) {
      names();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key == 'Enter' && (e.target as HTMLElement).matches?.('.myname')) {
      (e.target as HTMLElement).blur();
    }
  });
  addEventListener('click', guard, true);
  addEventListener('storage', otherTab);
  addEventListener(
    'pointerdown',
    () => {
      UI.keys = false;
    },
    true,
  );
  sounds();
  initHero(G, $('.home'));
  initCrew(G, showMonke);
  initGuns(G);
  applySet('vol');
  G.on('screen', ({ s }) => onScreen(s));
  G.on('ready', betaWord);
  G.on('started', started);
  G.on('die', splat);
  G.on('duelround', () => {
    hush();
    UI.bannerT = 0;
    H(E.banner, true);
  });
  G.on('duelend', (e) => setTimeout(roundOver, 0, e));
  G.on('lobby', () => {
    if (lobby()) {
      netLook();
    }
  });
  G.on('purse', bunch);
  for (const b of menu.querySelectorAll('[data-lbots]')) {
    b.addEventListener('click', () => {
      const v = b.dataset.lbots,
        hunt = G.net?.kind == 'zombie';
      if (!hunt) {
        G.net?.setBots?.(!!v);
      } else if (!v) {
        G.net.setBots(!G.net.room?.bots);
      }
      if (v) {
        choose('bots', v);
        showPicks();
        G.net?.setLevel?.();
      }
      netLook();
    });
  }
  G.on('who', onWho);
  G.on('net', (e) => setTimeout(onNet, 0, e));
  document.addEventListener('visibilitychange', () => {
    UI.title = '';
    netLook();
  });
}
export function reset(g, mode) {
  for (const f of UI.feed) {
    f.e.remove();
  }
  UI.feed = [];
  UI.tips = null;
  G.ui.hint = null;
  res.drop();
  if (mode == 'menu') {
    UI.botsOn = false;
    H(E.tips, true);
  }
}
let netT = 0;
export function update(_g, _dt) {
  const raw = G.raw;
  device();
  UI.early = false;
  goesOn();
  toastFrame();
  if (lobby()) {
    clock(raw);
    drawCrew(raw);
  }
  snapSome();
  career.update(raw);
  goalsui.update(raw);
  rewards.update(raw);
  // alone, a menu really pauses the game
  if (G.screen && G.screen != 'results' && G.screen != 'den' && !G.online && G.mode != 'menu' && G.phase == 'play') {
    G.freeze = Math.max(G.freeze, 0.1);
  }
  if (G.mode == 'menu') {
    menuFrame(raw);
  } else if (G.screen == 'results') {
    res.frame(raw);
  } else if (!G.screen) {
    hudFrame(raw);
  }
  if ((netT -= raw) < 0 && (G.mode != 'menu' || G.net?.room)) {
    netT = 0.3;
    netLook();
  }
}
