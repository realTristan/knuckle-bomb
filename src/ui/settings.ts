// The settings page (sliders, choices, keys page) and the one rule for menu click and hover sounds.
// A choice is stored in G.save.data.set; cleanSave (ui/save.ts) must know every field and its allowed values.

import * as comfort from '../comfort.ts';
import { G, menu } from './ctx.ts';
import { KEY, POW, SLIDES, short } from './tables.ts';
import { UI } from './state.ts';
import { drawTips } from './ride.ts';
import { E } from './build.ts';
import { $ } from './dom.ts';

export function showSet(i) {
  const k = i.dataset.set,
    v = G.save.data.set[k],
    d = SLIDES.find((s) => s[0] == k);
  if (!d) {
    i.checked = !!v;
    return;
  }
  i.value = v;
  i.style.setProperty('--f', ((v - d[2]) / (d[3] - d[2])) * 100 + '%');
  i.nextElementSibling.textContent = d[5](+v);
}
// a trackpad has no hand free to click with, so it comes with auto fire
export function choose(k, v) {
  const s = G.save.data.set;
  if (k == 'quality' && 'quality' in G) {
    G.quality = v;
  }
  if (k == 'pad' && s.pad != v) {
    s.autofire = v == 'trackpad';
  }
  s[k] = v;
  G.save.write();
  if (k == 'blind' || k == 'big') {
    comfort.apply();
  }
  if (k == 'pad') {
    relabel();
  }
}
// between keys and a gamepad the drawings change
let padded = false;
export function device() {
  const on = !!G.input?.pad;
  if (on == padded) {
    return;
  }
  padded = on;
  document.body.classList.toggle('padded', on);
  relabel();
  if (UI.tips) {
    drawTips();
  }
}
// the keys drawn on the screen, after one was changed
export function relabel() {
  E.slots?.forEach((s, i) => {
    s.k.textContent = slotKey(i);
  });
  UI.rideOf = null;
}
// the page for changing keys, inside the settings
export function keysOpen(on) {
  comfort.stopWait();
  $('.settings .cfk').hidden = !on;
  $('.settings .cfg').hidden = on;
  if (on) {
    comfort.draw();
  }
}
export function showPicks() {
  const s = G.save.data.set;
  for (const b of menu.querySelectorAll('[data-pick]')) {
    b.setAttribute('aria-pressed', (s[b.dataset.pick] || 'mouse') == b.dataset.v);
  }
  $('[data-set=autofire]').checked = s.autofire;
  comfort.draw();
}
export function applySet(k) {
  const s = G.save.data.set;
  if (k == 'calm') {
    comfort.apply();
  }
  if (k == 'vol' || k == 'music') {
    G.audio?.setVol?.(s.vol, s.music);
  }
  if (k == 'fov' && G.cam && G.mode == 'menu') {
    return;
  }
  if (k == 'fov' && G.cam) {
    G.cam.fov = s.fov;
    G.cam.updateProjectionMatrix();
  }
}

// ---------- one sound rule for every control ----------
const HOT = 'button,input,[role=switch],.slide';
export function sounds() {
  let over = null,
    lastTick = 0;
  const ui = (n) => G.audio?.ui?.(n);
  const inside = (e) => e.target.closest?.('.slide') || e.target.closest?.(HOT);
  document.addEventListener('pointerover', (e) => {
    const b = inside(e);
    if (b != over) {
      over = b;
      if (b && !b.disabled) {
        ui('hover');
      }
    }
  });
  document.addEventListener('focusin', (e) => {
    if (inside(e) && (e.target as HTMLElement).matches(':focus-visible') && inside(e) != over) {
      ui('hover');
    }
  });
  document.addEventListener(
    'click',
    (e) => {
      const b = (e.target as HTMLElement).closest?.('button');
      if (b) {
        if (b.dataset.snd != 'none') {
          ui(b.dataset.snd || 'press');
        }
      } else if ((e.target as HTMLElement).matches?.('input[type=checkbox]')) {
        ui('press');
      }
    },
    true,
  );
  document.addEventListener('input', (e) => {
    if ((e.target as HTMLInputElement).type == 'range' && performance.now() - lastTick > 60) {
      lastTick = performance.now();
      ui('hover');
    }
  });
  // on letting go of the effects slider, one bang to judge it by: the game may be silent behind the menu
  document.addEventListener('change', (e) => {
    if ((e.target as HTMLElement).dataset?.set == 'vol') {
      ui('level');
    }
  });
}

// what is printed on a weapon box; a pad has no fourth
function slotKey(i) {
  if (i == 3) {
    return G.input?.pad ? '' : '4';
  }
  return short(KEY(i == POW ? 'power' : 'w' + (i + 1)));
}
