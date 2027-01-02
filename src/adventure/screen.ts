// Adventure in the menu: its tile among the modes and its own screen. The rest comes when it is opened, see view.js
//
// ui.ts calls init with the menu; view.ts is only fetched when Adventure is opened.
import { state } from './state.ts';
import { poster } from './art.ts';
import { waiting, tries } from '../loading.ts';

let G,
  page,
  view = null,
  coming = null;
const load = () =>
  (coming ||= tries(() => import('./view.ts'))
    .then((v) => {
      v.init(G, page);
      return (view = v);
    })
    .catch((e) => {
      coming = null;
      console.warn('adventure', e.message);
      return null;
    }));

// Once, from ui.ts: the tile and the section of the menu.
export function init(g, menu) {
  G = g;
  page = document.createElement('section');
  page.className = 'screen adventure';
  page.dataset.s = 'adventure';
  page.hidden = true;
  menu.append(page);
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'mode adv-tile';
  tile.dataset.snd = 'open';
  tile.innerHTML = poster() + '<em class="no">15 missions</em><span><b>Adventure</b></span>';
  tile.onclick = () => G.setScreen('adventure');
  const duel = menu.querySelector('.tmain [data-mode="duel"]');
  if (duel) {
    duel.after(tile);
  } else {
    menu.querySelector('.home .tiles')?.append(tile);
  }
  // before the keys of ui.js: Esc closes the card or the comic first
  addEventListener(
    'keydown',
    (e) => {
      if (e.code != 'Escape' || G.screen != 'adventure' || e.repeat || !view?.escape()) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      G.audio?.ui?.('back');
    },
    true,
  );
  G.on('screen', ({ s }) => {
    if (s == 'adventure') {
      if (view) {
        view.draw();
      } else {
        fetching();
      }
    }
    // a mission ends on its own page, not on the scores of a match
    if (s == 'results' && (state.running || G.variants?.id == 'adventure')) {
      page.hidden = false;
      queueMicrotask(done);
    }
  });
  // left from the pause menu: back to the path
  G.on('left', () => {
    if (!state.running) {
      return;
    }
    state.running = false;
    setTimeout(() => {
      if (G.screen == 'home') {
        G.setScreen('adventure');
      }
    }, 0);
  });
}
// the page while view.ts is on its way: never empty, always with Back
async function fetching() {
  const look = waiting(''),
    box = document.createElement('div'),
    row = document.createElement('div'),
    button = (cls, words, snd, press) => {
      const o = document.createElement('button');
      o.type = 'button';
      o.className = cls;
      o.textContent = words;
      o.dataset.snd = snd;
      o.onclick = press;
      return o;
    };
  box.className = 'waitpage';
  row.className = 'row';
  row.append(button('btn white', 'Back', 'back', () => G.setScreen('home')));
  box.append(look.el, row);
  page.replaceChildren(box);
  const v = await load();
  if (!v) {
    look.say('Could not load Adventure');
    row.prepend(button('btn yel', 'Try again', 'press', fetching));
    return;
  }
  box.remove();
  if (G.screen == 'adventure' && !state.result) {
    v.draw();
  }
}
// Play the same mission again.
export const restart = () => view?.restart();

async function done() {
  state.running = false;
  const r = state.result;
  G.variants?.forget?.();
  G.leave();
  const v = await load();
  G.setScreen('adventure');
  state.result = r;
  v?.result();
}
