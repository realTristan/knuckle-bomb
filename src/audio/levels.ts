// The tables about each sound: the menu sounds (UI), how many at once (LIM), priority, loudness, how far it carries and
// which are only heard far off. Plain data.

import { rr } from '../core.ts';
import { S } from './recipes.ts';
import { noise, notes, tone } from './blocks.ts';

export const UI = {
  level() {
    S.pop();
  },
  hover() {
    tone('sine', rr(980, 1040), 1300, 0.028, 0.1);
    noise('bandpass', 2400, 1800, 0.014, 0.09, { q: 3 });
  },
  press() {
    tone('sine', 260, 760, 0.075, 0.5);
    tone('triangle', 520, 1180, 0.06, 0.2, { dl: 0.018 });
    tone('sine', 140, 62, 0.1, 0.5);
    noise('bandpass', 1900, 900, 0.03, 0.35, { q: 1.5 });
  },
  back() {
    tone('sine', 620, 250, 0.1, 0.42);
    tone('triangle', 410, 190, 0.09, 0.18, { dl: 0.04 });
    noise('bandpass', 1300, 600, 0.03, 0.25, { q: 2 });
  },
  open() {
    noise('bandpass', 500, 2400, 0.16, 0.22, { a: 0.06, q: 1.3 });
    notes('triangle', 440, [0, 7], 0.06, 0.13, 0.26, { rv: 0.25 });
    tone('sine', 150, 240, 0.12, 0.35);
  },
  equip() {
    noise('bandpass', 2100, 1300, 0.035, 0.35, { q: 2.5 });
    tone('sine', 210, 90, 0.09, 0.5);
    notes('triangle', 784, [0, 4, 7, 12, 16], 0.042, 0.17, 0.18, { rv: 0.4 });
    notes('sine', 1568, [0, 7, 12], 0.07, 0.2, 0.07, { dl: 0.08, rv: 0.5 });
  },
  error() {
    tone('square', 196, 185, 0.1, 0.2, { lp: 800 });
    tone('square', 147, 139, 0.17, 0.22, { lp: 800, dl: 0.12 });
    tone('sine', 110, 80, 0.2, 0.4, { dl: 0.12 });
  },
  start() {
    notes('triangle', 392, [0, 4, 7, 12, 16, 19], 0.065, 0.2, 0.24, { rv: 0.4 });
    notes('square', 196, [0, 4, 7, 12, 16, 19], 0.065, 0.09, 0.07, { lp: 1800 });
    noise('bandpass', 300, 3000, 0.45, 0.28, { a: 0.35, q: 1.2 });
    tone('sine', 150, 40, 0.5, 1, { dl: 0.42 });
    noise('lowpass', 2200, 200, 0.35, 0.5, { dl: 0.42, rv: 0.5 });
  },
};

// shortest gap between two of the same sound, most at once. Player's own sounds are counted apart from everyone else's
export const LIM = {
  jet: [0.11, 3],
  slide: [0.12, 2],
  chute: [0.12, 2],
  boing: [0.07, 4],
  splash: [0.06, 4],
  dive: [0.3, 2],
  hit: [0.035, 4],
  tap: [0.05, 4],
  coin: [0.03, 6],
  boom: [0.07, 5],
  bigboom: [0.5, 1],
  stone: [0.1, 3],
  slam: [0.1, 3],
  crumble: [0.12, 3],
  punch: [0.06, 3],
  pop: [0.06, 5],
  rebuild: [0.06, 3],
  yell: [0.08, 3],
  low: [0.8, 1],
  siren: [0.9, 1],
  win: [1.5, 1],
  lose: [1.5, 1],
  chaos: [1, 1],
  step: [0.09, 2],
  head: [0.06, 3],
  swell: [0.05, 3],
  hurt: [0.12, 2],
  ko: [0.08, 2],
  honk: [0.3, 2],
};
export const PRIO = {
  bigboom: 5,
  ko: 4,
  win: 5,
  lose: 5,
  chaos: 4,
  boom: 2.2,
  stone: 2,
  slam: 3,
  crumble: 1.5,
  punch: 2,
  pop: 2,
  hit: 2,
  head: 3,
  hurt: 5,
  low: 5,
  countdown: 3,
  siren: 2,
  crown: 2,
  levelup: 2,
  prestige: 5,
  coin: 1.4,
  tap: 0.3,
  step: 0.4,
  rebuild: 0.4,
  jet: 0.6,
  slide: 0.6,
};
export const LOUD = {
  boom: 1.25,
  bigboom: 1.5,
  jet: 0.7,
  step: 0.6,
  rebuild: 0.8,
  tap: 1.2,
  coin: 1.5,
  hit: 1.9,
  swap: 2,
  empty: 1.5,
  low: 0.7,
  whistle: 0.6,
  hurt: 1.8,
  yell: 1.4,
  error: 0.6,
  hover: 1.6,
};
// distance where it is half as loud
export const REACH = {
  boom: 26,
  stone: 26,
  slam: 30,
  crumble: 24,
  zap: 22,
  bigboom: 160,
  chaos: 60,
  siren: 60,
  honk: 20,
  step: 7,
  tap: 8,
  jet: 9,
};
// warnings and big arrivals: [reach, prio], they must carry across the map
export const FAR = {
  airstrike_roar: [90, 4],
  meteor_fall: [70, 4],
  meteor_giant: [110, 5],
  tornado_roar: [60, 3],
  tornado_burst: [40, 2],
  orbital_sat: [90, 4],
  orbital_beam: [70, 4],
  orbital_charge: [90, 4],
  ghosttrain_horn: [100, 4],
  ghosttrain_chug: [40, 2],
  mechdrop_fall: [80, 4],
  mechdrop_land: [60, 4],
  mechdrop_roar: [50, 3],
  mechdrop_step: [30, 2],
  mechdrop_punch: [30, 2],
  mechdrop_dash: [34, 2],
  mechdrop_swarm: [40, 3],
  giant_grow: [70, 4],
  giant_slam: [60, 4],
  giant_step: [34, 2],
  giant_heave: [34, 2],
  giant_shrink: [34, 2],
  piano_chord: [40, 3],
  blackhole_open: [60, 3],
  hammer_slam: [34, 2],
};
