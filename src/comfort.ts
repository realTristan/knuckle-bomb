// Comfort: colours for colour blind eyes, bigger text, less motion, and the Keys page of the settings.
// apply() writes the colours as CSS variables and into PAL (core.ts). "calm" (and less.matches) is what other parts
// ask before they shake or flash. The keys page is driven by ui/build.ts and ui/keys.ts.

import { G, PAL } from './core.ts';
import { ACTIONS, codesOf, nameOf, bind, resetKeys } from './keys.ts';
import { sure } from './pop.ts';

export const KINDS = [
  ['off', 'Off'],
  ['red', 'Red'],
  ['green', 'Green'],
  ['blue', 'Blue'],
];
// health high, middle, low, the two teams, an enemy, a mark. Blue against orange for red and green weak eyes,
// teal against red for blue weak ones. The teams stay blue and orange (they are called that), further apart in light
const COLOURS = {
  off: ['#35c46a', '#ffcb1f', '#f2334d', '#2f8bff', '#ff8a1e', '#ff6a9d', '#ffcb1f'],
  red: ['#3aa0ff', '#ffe14a', '#f08000', '#1f62e0', '#ffb52e', '#ffb01f', '#ffffff'],
  green: ['#3aa0ff', '#ffe14a', '#e66100', '#1f62e0', '#ffb52e', '#ff9d1e', '#ffffff'],
  blue: ['#2fd0c0', '#ff9cc8', '#f0303a', '#1f62e0', '#ffa84a', '#ff4d4d', '#ffffff'],
};
const NAMES = ['hp', 'hp-mid', 'hp-low', 'team0', 'team1', 'foe', 'mark'];
// less motion, asked for here or by the system. The screens import it, and see it change
export let calm = false;
// the same for who asks every frame
export const less = {
  get matches() {
    return calm;
  },
};
const system = matchMedia('(prefers-reduced-motion: reduce)');
export const kind = () => (Object.hasOwn(COLOURS, G.save.data.set.blind) ? G.save.data.set.blind : 'off');

// bigger text only as far as the window has room, so nothing meets
const STEP = { 0: 1, 1: 1.1, 2: 1.2 };
function size() {
  const want = STEP[G.save.data.set.big] || 1;
  const fit = Math.max(1, Math.min(want, innerWidth / 1100, innerHeight / 600)),
    css = document.documentElement.style;
  css.setProperty('--hs', fit.toFixed(3));
  // the corners have room for one small step on any window
  css.setProperty('--hc', Math.max(fit, Math.min(want, 1.1)).toFixed(3));
}
export function apply() {
  const k = kind(),
    l = COLOURS[k],
    root = document.documentElement;
  NAMES.forEach((n, i) => root.style.setProperty('--' + n, l[i]));
  // core.ts only knows the drawing colours, these come and go with the colour setting
  const pal = PAL as typeof PAL & { health: string[]; team: string[]; foe: string; mark: string; blind: boolean };
  pal.health = l.slice(0, 3);
  pal.team = l.slice(3, 5);
  pal.foe = l[5];
  pal.mark = l[6];
  pal.blind = k != 'off';
  root.classList.toggle('cb', pal.blind);
  calm = system.matches || !!G.save.data.set.calm;
  root.classList.toggle('calm', calm);
  const big = G.save.data.set.big;
  root.classList.toggle('big', big == '1' || big == '2');
  root.classList.toggle('bigger', big == '2');
  size();
  G.local('colours');
}
export function init() {
  addEventListener('resize', size);
  apply();
}

// ---------- the Keys page: press what it should be. Who had that key gets the old one
let E = null,
  waiting = null;
const drawn = () => E.box.querySelectorAll('[data-key]');
export function keysPage(o) {
  E = o;
  o.box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-key]');
    if (b) {
      wait(b.dataset.key);
    }
  });
  o.reset.addEventListener('click', async () => {
    wait(null);
    // nothing of yours to lose: no question
    if (
      Object.keys(G.save.data.set.keys || {}).length &&
      !(await sure(o.reset, { title: 'Reset the keys?', text: 'Your own keys are lost.', yes: 'Reset', bad: true }))
    ) {
      return;
    }
    resetKeys();
    changed();
    o.reset.focus({ preventScroll: true });
  });
  addEventListener('mousedown', onMouse, true);
  draw();
}
// the same for a gamepad, which is not changed here. up and down are the d-pad
const PADROWS: [string, string[]][] = [
  ['Move', ['LS']],
  ['Look', ['RS']],
  ['Jump, hold to fly', ['A']],
  ['Slide, slam', ['B']],
  ['Fire', ['RT']],
  ['Zoom', ['LT']],
  ['Fling', ['LB']],
  ['Use, drive', ['X']],
  ['Power weapon', ['RB']],
  ['Next weapon', ['Y']],
  ['Emote', ['up']],
  ['Quick chat', ['down']],
  ['Scores', ['View']],
  ['Pause', ['Start']],
];
export function draw() {
  if (!E) {
    return;
  }
  if (G.input?.pad) {
    E.box.innerHTML = PADROWS.map(
      ([n, k]) => `<div class="cfk-row fixed"><dt>${n}</dt><dd>${k.map(E.cap).join('')}</dd></div>`,
    ).join('');
    return;
  }
  const caps = (a) =>
    [
      ...new Set(
        codesOf(a)
          .filter((c) => (!c.startsWith('Numpad') && !/^Mouse[34]$/.test(c)) || c == codesOf(a)[0])
          .map(nameOf),
      ),
    ]
      .map(E.cap)
      .join('');
  E.box.innerHTML =
    ACTIONS.map(
      ([a, n]) =>
        `<div class="cfk-row"><dt>${n}</dt><dd><button class="cfk-key${waiting == a ? ' wait' : ''}" data-key="${a}" data-snd="equip">${waiting == a ? '<b>Press a key</b>' : (a == 'fire' && G.save.data.set.autofire ? E.cap('Auto') : '') + caps(a)}</button></dd></div>`,
    ).join('') +
    E.fixed()
      .map(([n, k]) => `<div class="cfk-row fixed"><dt>${n}</dt><dd>${k.map(E.cap).join('')}</dd></div>`)
      .join('');
}
function wait(a) {
  waiting = a;
  draw();
  if (a) {
    for (const b of drawn()) {
      if (b.dataset.key == a) {
        b.focus({ preventScroll: true });
      }
    }
  }
}
function changed() {
  G.save.write();
  draw();
  E.changed?.();
}
function take(code) {
  const a = waiting;
  waiting = null;
  const ok = bind(a, code);
  G.audio?.ui?.(ok ? 'equip' : 'error');
  changed();
  for (const b of drawn()) {
    if (b.dataset.key == a) {
      b.focus({ preventScroll: true });
    }
  }
}
// a key while waiting goes nowhere else. Esc only stops the waiting
export function onKey(e) {
  if (!waiting) {
    return false;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.code == 'Escape') {
    wait(null);
  } else if (!e.repeat) {
    take(e.code);
  }
  return true;
}
function onMouse(e) {
  if (!waiting || e.button > 4) {
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  // or the click that follows presses whatever is under the pointer
  const eat = (c) => {
    c.preventDefault();
    c.stopImmediatePropagation();
  };
  const over = ['click', 'auxclick', 'contextmenu'];
  for (const t of over) {
    addEventListener(t, eat, true);
  }
  addEventListener(
    'mouseup',
    (u) => {
      u.preventDefault();
      setTimeout(() => {
        for (const t of over) {
          removeEventListener(t, eat, true);
        }
      }, 0);
    },
    { capture: true, once: true },
  );
  take('Mouse' + e.button);
}
// one step back: true when there was a wait to stop
export function stopWait() {
  if (!waiting) {
    return false;
  }
  wait(null);
  return true;
}
