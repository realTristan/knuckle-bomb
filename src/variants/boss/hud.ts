// Every screen: the mech's health, its parts, lives, the down box and the warning word.
import { icon } from '../../icons.ts';
import { clamp } from '../../core.ts';
import { PARTS, hud, setHud, S, health, broken, CORE, G, down } from './state.ts';
import { friendSign, mechSign } from './fight.ts';

// ---------- on the screen ----------
const svg = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  cannon: svg('<path d="M3 8h11V6.500h4V8h3v8h-3v1.500h-4V16H3Zm-2 1h1v6H1Z"/>'),
  rocket: svg(
    '<path d="M12 2c3.500 2.700 4.500 7 3.500 12h-7C7.500 9 8.500 4.700 12 2ZM8 12l-3.500 4v3.500L8.500 16Zm8 0 3.500 4v3.500L15.500 16ZM9.500 15.500h5L12 22Z"/>',
  ),
  knee: svg('<path d="M5 3h14l2 5-2 11-7 3-7-3L3 8Zm3 6v2.500h8V9Zm1.500 5v2.500h5V14Z"/>'),
  core: svg('<path fill-rule="evenodd" d="M12 2l8.700 5v10L12 22l-8.700-5V7Zm0 5.500a4.500 4.500 0 1 0 .01 0Z"/>'),
};
export const HEART = icon('heart', ''),
  MECH = ICON.core;
// Builds the boss box when the HUD is made
export function makeHud(root) {
  const e = document.createElement('div');
  e.className = 'vb';
  e.innerHTML = `<div class="vb-top box"><b>Mech</b><span class="vb-bar"><i></i></span><span class="vb-lives">${HEART}<b></b></span></div><div class="vb-parts">${PARTS.map((q) => `<i>${ICON[q.n]}<s></s></i>`).join('')}</div><div class="vb-down box" hidden><b></b><span class="vb-bar"><i></i></span><em>Shoot: rocket strike</em></div><div class="vb-warn box" hidden></div>`;
  root.append(e);
  const q = (s) => e.querySelector(s);
  setHud({
    bar: q('.vb-top .vb-bar i'),
    lives: q('.vb-lives b'),
    parts: [...e.querySelectorAll('.vb-parts i')],
    down: q('.vb-down'),
    downT: q('.vb-down b'),
    downFill: q('.vb-down .vb-bar i'),
    hint: q('.vb-down em'),
    warn: q('.vb-warn'),
    box: q('.vb-parts'),
  });
}
const put = (e, k) => {
  k = Math.round(clamp(k, 0, 1) * 200) / 200;
  if (e._k !== k) {
    e._k = k;
    e.style.transform = `translateX(${(k - 1) * 100}%)`;
  }
};
const write = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
function partClass(f, shut) {
  if (f <= 0) {
    return 'off';
  }
  if (shut) {
    return 'shut';
  }
  return f < 0.4 ? 'low' : '';
}
// Updates health, parts, lives and warnings
export function draw() {
  if (!hud || !S) {
    return;
  }
  friendSign();
  mechSign();
  put(hud.bar, health());
  write(hud.lives, '' + S.lives);
  const open = broken() >= CORE;
  // the parts show when one takes a hit, then make room
  const sig = S.f.map((f) => Math.ceil(f * 20)).join() + open;
  if (hud.sig !== sig) {
    hud.sig = sig;
    hud.until = G.time + 5;
  }
  const rest = G.time > hud.until || G.time < hud.until - 6;
  if (hud.rest !== rest) {
    hud.rest = rest;
    hud.box.classList.toggle('rest', rest);
  }
  hud.parts.forEach((e, i) => {
    const f = S.f[i],
      c = partClass(f, i == CORE && !open);
    if (e.className !== c) {
      e.className = c;
    }
    const s = e.lastElementChild,
      k = Math.round(f * 40) / 40;
    if (s._k !== k) {
      s._k = k;
      s.style.transform = `scaleX(${k})`;
    }
  });
  const me = G.self(),
    d = me && !me.alive && down.get(me.id);
  if (hud.down.hidden == !!d) {
    hud.down.hidden = !d;
  }
  if (d) {
    const lying = d.out ? 'Out' : 'Down';
    write(hud.downT, d.lift > 0 ? 'Getting up' : lying);
    put(hud.downFill, d.lift);
    write(hud.hint, G.time < S.cool ? 'Reloading' : 'Shoot: rocket strike');
  }
  const word = me?.alive && !S.deadAt && G.time < S.wordT ? S.word : '';
  if (hud.warn.hidden == !!word) {
    hud.warn.hidden = !word;
  }
  if (word) {
    write(hud.warn, word);
  }
}
