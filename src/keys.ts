// Which key or mouse button does what. save.set.keys = { action: code } holds only what was changed.
// A code is e.code of a key, or Mouse0 to Mouse4. Esc, P (pause), T (quick chat) and the arrows (look) stay where
// they are. input.ts reads held()/actionOf(), the HUD draws keyOf().
// Careful: a new action needs a line in ACTIONS and PADNAME here and in PADROWS (comfort.ts).

import { G } from './core.ts';

// action, what it is called, where it starts
export const ACTIONS = [
  ['fwd', 'Forward', 'KeyW'],
  ['back', 'Back', 'KeyS'],
  ['left', 'Left', 'KeyA'],
  ['right', 'Right', 'KeyD'],
  ['jump', 'Jump, hold to fly', 'Space'],
  ['slide', 'Slide, slam', 'ShiftLeft'],
  ['fire', 'Fire', 'Mouse0'],
  ['zoom', 'Zoom', 'Mouse2'],
  ['fling', 'Fling', 'KeyF'],
  ['use', 'Use, drive', 'KeyE'],
  ['power', 'Power weapon', 'KeyQ'],
  ['reload', 'Reload', 'KeyR'],
  ['emote', 'Emote', 'KeyG'],
  ['w1', 'Weapon 1', 'Digit1'],
  ['w2', 'Weapon 2', 'Digit2'],
  ['w3', 'Weapon 3', 'Digit3'],
  ['score', 'Scores', 'Tab'],
];
// more ways to do the same, as long as nothing else was put there
const ALSO = {
  slide: ['ShiftRight', 'KeyC'],
  fire: ['KeyJ', 'Enter', 'NumpadEnter'],
  zoom: ['KeyV'],
  fling: ['Mouse1', 'Mouse3', 'Mouse4'],
  w1: ['Numpad1'],
  w2: ['Numpad2'],
  w3: ['Numpad3'],
};
const CODE =
  /^(Mouse[0-4]|Key[A-OQ-SU-Z]|Digit\d|Numpad[A-Za-z0-9]{1,8}|(Shift|Control|Alt)(Left|Right)|Space|Enter|Tab|CapsLock|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|Backspace|Insert|Delete|Home|End|PageUp|PageDown)$/;
export const fits = (code) => CODE.test(code);

const NONE: Record<string, any> = {},
  saved = () => G.save.data.set.keys || NONE;
// a good map out of anything: only what differs from the start, and no key twice
export function clean(k) {
  const out: Record<string, any> = {},
    used = new Set();
  for (const [a, , def] of ACTIONS) {
    const c = typeof k?.[a] === 'string' && fits(k[a]) ? k[a] : def;
    if (used.has(c)) {
      return {};
    }
    used.add(c);
    if (c != def) {
      out[a] = c;
    }
  }
  return out;
}
let seen = null,
  now = null;
function table() {
  const k = saved();
  if (k === seen && now) {
    return now;
  }
  seen = k;
  const bound = Object.fromEntries(ACTIONS.map(([a, , def]) => [a, k[a] || def])),
    taken = new Set(Object.values(bound));
  const codes: Record<string, any> = {},
    by = {};
  for (const [a] of ACTIONS) {
    codes[a] = [bound[a], ...(ALSO[a] || []).filter((c) => !taken.has(c))];
    for (const c of codes[a]) {
      by[c] = a;
    }
  }
  return (now = { bound, codes, by });
}
export const boundTo = (a) => table().bound[a];
export const actionOf = (code) => table().by[code];
export const codesOf = (a) => table().codes[a];
// is any key or button of an action held
export function held(down, a) {
  const l = table().codes[a];
  for (let i = 0; i < l.length; i++) {
    if (down[l[i]]) {
      return true;
    }
  }
  return false;
}
// put a key on an action. Whoever had it gets the old one
export function bind(a, code) {
  if (!fits(code)) {
    return false;
  }
  const all = { ...table().bound },
    other = Object.keys(all).find((k) => k != a && all[k] == code);
  if (other) {
    all[other] = all[a];
  }
  all[a] = code;
  G.save.data.set.keys = clean(all);
  return true;
}
export function resetKeys() {
  G.save.data.set.keys = {};
}

const NAMES = {
  Mouse0: 'lmb',
  Mouse2: 'rmb',
  Mouse1: 'wheel',
  Mouse3: 'M4',
  Mouse4: 'M5',
  Space: 'Space',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Tab: 'Tab',
  CapsLock: 'Caps',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Alt',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  IntlBackslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backspace: 'Back',
  Insert: 'Ins',
  Delete: 'Del',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
};
// A code names the place of a key, not what is printed on it: on a French or German keyboard the key at KeyW says Z.
// The browser tells the layout where it can, and otherwise each key is learnt the first time it is pressed.
const printed = new Map<string, string>();
const LETTER = /^(Key|Semicolon|Quote|Comma|Period|Slash|Bracket|Minus|Equal|Backquote|Backslash)/;
function note(code: string, key: string) {
  if (LETTER.test(code) && /^\p{L}$/u.test(key)) {
    printed.set(code, key.toUpperCase());
  }
}
(globalThis.navigator as any)?.keyboard
  ?.getLayoutMap?.()
  .then((m) => m.forEach((key, code) => note(code, key)))
  .catch(() => {});
globalThis.addEventListener?.(
  'keydown',
  (e: KeyboardEvent) => {
    if (!e.ctrlKey && !e.altKey && !e.metaKey && e.code) {
      note(e.code, e.key);
    }
  },
  true,
);
export const nameOf = (c) =>
  printed.get(c) || NAMES[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
// what each action is on a gamepad (src/input.ts)
const PADNAME = {
  fwd: 'LS',
  back: 'LS',
  left: 'LS',
  right: 'LS',
  jump: 'A',
  slide: 'B',
  fire: 'RT',
  zoom: 'LT',
  fling: 'LB',
  use: 'X',
  power: 'RB',
  reload: 'X',
  emote: 'RS',
  score: 'View',
};
// what to draw for an action, as cap() of ui.js takes it. A trackpad has no button to hold, so it shows the key beside it
export function keyOf(a) {
  if (G.input?.pad) {
    return PADNAME[a] || '';
  }
  const l = table().codes[a];
  if (!l) {
    return '';
  }
  const pad = G.save.data.set.pad == 'trackpad' && /^Mouse/.test(l[0]) && l.find((c) => !/^Mouse/.test(c));
  return nameOf(pad || l[0]);
}
