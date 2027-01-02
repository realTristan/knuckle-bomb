// Gun climb: the gun pools, numbers, words and who is on which step. The step is the truth, the score follows it.
// Careful: step/sore/dry/here are cleared in start() and stop(); a renamed player (match to room) is moved over in start().
import { icon } from '../../icons.ts';
import { V, WEAPONS } from '../../core.ts';
import { MORE } from '../../guns/index.ts';

// one list for each feel, and the order the feels come in, so the next one is always something else
export const FEEL = {
  a: ['minigun', 'rifle', 'smg', 'smgs', 'duals', 'pistol', 'burst'],
  b: ['rpg', 'grenade', 'coconut', 'fireworks', 'chicken', 'pizza', 'disco', 'toaster', 'buzzsaw'],
  c: ['sniper', 'bow', 'crossbow', 'railgun', 'handcannon', 'laser'],
  d: ['shotgun', 'confetti', 'flame', 'boombox', 'slingshot', 'glove'],
  e: [
    'boomerang',
    'jam',
    'bees',
    'snowball',
    'yoyo',
    'lightning',
    'paintball',
    'sticky',
    'flush',
    'magnet',
    'bed',
    'tape',
    'hotwash',
    'tongue',
  ],
  f: [
    'claws',
    'pan',
    'bat',
    'fish',
    'hammer',
    'katana',
    'cleaver',
    'scythe',
    'stopsign',
    'guitar',
    'sledge',
    'glowstick',
    'knives',
    'chainsaw',
  ],
};
export const PATTERN = 'abedfcbefadecfb',
  LAST = 'plunger',
  TOP = PATTERN.length + 1,
  HOOK = TOP - 1;
export const AGAIN = 2.5,
  FAR = 5,
  DRY = 3,
  LEADS = 3,
  LATE = 20;
export const CROWN = icon('crown', '');
export const OOPS = {
  fall: ['Gravity took your gun', 'Butterfingers', 'The floor wins'],
  back: ['Bonked. Gun gone', 'Yoinked', 'Right in the behind'],
};

export let X,
  G,
  order = [],
  el = null,
  shown = '',
  watching = false,
  king = '',
  kit = null;
export const setKing = (v: any) => (king = v);
export const setKit = (v: any) => (kit = v);
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const setShown = (v: any) => (shown = v);
export const setOrder = (v: any) => (order = v);
export const setWatching = (v: any) => (watching = v);
export const setEl = (v: any) => (el = v);
export const step = new Map(),
  sore = new Map(),
  dry = new Map(),
  here = new Set(),
  A = V();

// Which gun somebody is on, 0 is the first
export const stepOf = (id) => step.get(id) || 0;
// The weapon of a step
export const gunAt = (n) => order[Math.min(n, order.length - 1)];
// Its name for the screen
export const gunName = (n) => WEAPONS[gunAt(n)]?.n || '';
// A swing from behind with these takes a step away
export const melee = (w) => w == 'glove' || !!MORE[w]?.melee;
// A step from the net, kept in range
export const count = (n) => (Number.isInteger(n) ? Math.max(0, Math.min(TOP, n)) : 0);
// One of a list at random
export const oneOf = (l) => l[(Math.random() * l.length) | 0];
// The highest step, leaving out one player
export const bestStep = (not?) => {
  let top = 0;
  for (const p of X.people()) {
    if (p.id != not) {
      top = Math.max(top, stepOf(p.id));
    }
  }
  return top;
};
