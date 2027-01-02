// Plain data of the menus: the sliders and choices of the settings, the modes and who can play them, key cap helpers.
// Imported while markup.ts builds its strings, so keep this free of imports that lead back into the UI.

import * as comfort from '../comfort.ts';
import { G } from './ctx.ts';
import { ARROWS, ico } from './dom.ts';

// ---------- the save file can hold anything: keep only what makes sense ----------
export const LOAD = ['minigun', 'shotgun', 'boomerang'];

// ---------- screens ----------
export const onPad = () => G.save.data.set.pad == 'trackpad';
export const auto = () => G.save.data.set.autofire;
// the real key or button of an action, as cap() takes it (src/keys.ts)
export const KEY = (a) => G.input?.keyOf?.(a) || '';
export const short = (k) => ({ lmb: 'M1', rmb: 'M2', wheel: 'M3' })[k] || k;
// what stays as it is, under the keys you may change
export const fixedKeys = () => [
  ['Look', onPad() ? ARROWS : ['mouse', ...ARROWS]],
  ...(onPad() ? [] : [['Change weapon', ['wheel']]]),
  ['Quick chat', ['T']],
  ['Pause', ['Esc']],
];
// name in the save, label, lowest, highest, step, how it reads, first value
/** name in the save, label, lowest, highest, step, how it reads, first value */
type Slide = [string, string, number, number, number, (v: number) => string | number, number];
export const SLIDES: Slide[] = [
  ['vol', 'Volume', 0, 1, 0.05, (v) => Math.round(v * 100), 0.8],
  ['music', 'Music', 0, 1, 0.05, (v) => Math.round(v * 100), 0.6],
  ['sens', 'Look speed', 0.2, 3, 0.1, (v) => v.toFixed(1), 1],
  ['fov', 'Field of view', 70, 110, 1, (v) => Math.round(v), 85],
  ['shake', 'Screen shake', 0, 1.5, 0.1, (v) => Math.round(v * 100), 1],
  ['freeze', 'Freeze on hit', 0, 2, 0.1, (v) => Math.round(v * 100), 1],
];
// what a word alone does not say (src/pop.ts shows it)
export const TIPS = {
  'who bots': 'Right away, no network',
  'who online': 'Whoever else is looking',
  'who friends': 'Share a room code',
  'pad trackpad': 'Turns auto fire on',
  'aim auto': 'Off with a mouse, on with gamepad or touch',
  'quality auto': 'Picks what your computer can do',
};
// pick one of a few
export const PICKS: [string, string, string[][]][] = [
  ['blind', 'Colour blind', comfort.KINDS],
  [
    'big',
    'Bigger text',
    [
      ['0', 'Off'],
      ['1', 'Big'],
      ['2', 'Huge'],
    ],
  ],
  [
    'pad',
    'Controls',
    [
      ['mouse', 'Mouse'],
      ['trackpad', 'Trackpad'],
    ],
  ],
  [
    'aim',
    'Aim help',
    [
      ['auto', 'Auto'],
      ['off', 'Off'],
      ['low', 'Low'],
      ['high', 'High'],
    ],
  ],
  [
    'quality',
    'Graphics',
    [
      ['auto', 'Auto'],
      ['low', 'Low'],
      ['high', 'High'],
    ],
  ],
  [
    'bots',
    'Bots',
    [
      ['easy', 'Easy'],
      ['medium', `Medium<small>${ico('banana')}+25%</small>`],
      ['hard', `Hard<small>${ico('banana')}+50%</small>`],
    ],
  ],
  [
    'size',
    'Map size',
    [
      ['s', 'Small'],
      ['m', 'Medium'],
      ['l', 'Large'],
    ],
  ],
];
// three you chose, one from a crate, then the power weapon
export const SLOT = [0, 1, 2, 3];
export const POW = 4;
// what you can play: name, one line about it, and who with
export const MODES = {
  match: ['Normal match', 'Most bananas wins', ['bots', 'online', 'friends']],
  duel: ['1v1', 'First to 5', ['bots', 'online', 'friends']],
  horror: ['Horror', 'One is the monster', ['bots', 'friends']],
  zombie: ['Zombies', 'Hold out together', ['bots', 'friends']],
  practice: ['Practice', 'Try every weapon', []],
};
// does it count towards your rank
export const RANKED = ['match', 'duel', 'horror'];
export const tag = (m) => (RANKED.includes(m) ? 'Ranked' : 'Not ranked');
export const WHO = { bots: 'Bots', online: 'Online', friends: 'Friends' };
export const HALL = { join: 'match', duel: 'duel', horror: 'horror', zombie: 'zombie' };
