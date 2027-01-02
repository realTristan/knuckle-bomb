// Plain data: which G.input names are one-frame presses, how strong aim help is, which keys Ctrl must not steal.

export const BASE = 0.0022; // radians per pixel at sensitivity 1

export const HITS = ['jump', 'slide', 'fire', 'alt', 'fling', 'use', 'power', 'reload', 'emote'];

// what a press counts as for one frame, by action (src/keys.ts says which key does which)
export const TAPS = {
  jump: 'jump',
  slide: 'slide',
  fire: 'fire',
  fling: 'fling',
  use: 'use',
  power: 'power',
  reload: 'reload',
  emote: 'emote',
};

export const CTRL_OK = /^(Key[ADSEQFGJV]|Enter|Space|Shift|Digit|Arrow|Tab)/;

export const LEVEL = { off: 0, low: 0.4, medium: 0.7, high: 1 };
