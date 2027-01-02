// What the map says when it is hit, one sound for each material (world/impact.ts). Painted once, a few takes of each.
// Careful: these come many times a second under the guns, so they are short and stay well below them.

import { take } from './blocks.ts';

const O = { takes: 4, wild: 0.1 };
export const IMPACTS = {
  // a breakable block: a deep hollow knock with grit running off it
  impact_block() {
    take(
      'im block',
      0.3,
      (p) => {
        p.struck('log', 150, 1, { d: 0.6 });
        p.struck('stone', 360, 0.9);
        p.noise('bandpass', 1500, 600, 0.05, 0.7, { a: 0.0006, grain: 2600 });
        p.drops('stone', 1500, 4, 0.22, { dl: 0.05, gap: 0.035 });
      },
      0.55,
      O,
    );
  },
  // it gives way: a crack, and the lumps tumble
  impact_break() {
    take(
      'im break',
      0.6,
      (p) => {
        p.noise('highpass', 3600, 1400, 0.03, 0.9, { a: 0.0005 });
        p.drop(95, 1, 0.16, { dirt: 4 });
        p.struck('stone', 240, 1, { d: 1.6 });
        p.noise('lowpass', 2200, 400, 0.16, 0.8, { dl: 0.02, grain: 1400 });
        p.drops('stone', 620, 6, 0.55, { dl: 0.07, gap: 0.06 });
      },
      0.7,
      O,
    );
  },
  impact_metal() {
    take(
      'im metal',
      0.4,
      (p) => {
        p.struck('steel', 1150, 1, { d: 0.3, hard: 2 });
        p.struck('tin', 460, 0.8, { d: 0.5 });
      },
      0.34,
      O,
    );
  },
  impact_wood() {
    take(
      'im wood',
      0.3,
      (p) => {
        p.struck('wood', 430, 1, { d: 0.8 });
        p.struck('log', 220, 0.7, { d: 0.5 });
        p.noise('highpass', 2600, 1500, 0.02, 0.5, { a: 0.0005 });
      },
      0.5,
      O,
    );
  },
  impact_stone() {
    take(
      'im stone',
      0.25,
      (p) => {
        p.struck('stone', 820, 1, { d: 1.2 });
        p.noise('bandpass', 2600, 1200, 0.04, 0.8, { a: 0.0005, q: 0.8 });
        p.drops('stone', 2200, 3, 0.2, { dl: 0.04, gap: 0.03 });
      },
      0.5,
      O,
    );
  },
  impact_glass() {
    take(
      'im glass',
      0.35,
      (p) => {
        p.struck('glass', 1700, 1, { d: 0.35 });
        p.struck('china', 1100, 0.6, { d: 0.4 });
      },
      0.34,
      O,
    );
  },
  impact_rubber() {
    take(
      'im rubber',
      0.25,
      (p) => {
        p.struck('rubber', 190, 1, { d: 0.9 });
        p.tone('sine', 260, 130, 0.07, 0.5);
      },
      0.55,
      O,
    );
  },
  impact_soft() {
    take(
      'im soft',
      0.2,
      (p) => {
        p.struck('flesh', 120, 1, { d: 0.8 });
        p.noise('lowpass', 900, 250, 0.07, 0.9, { a: 0.003 });
      },
      0.6,
      O,
    );
  },
  impact_plant() {
    take(
      'im plant',
      0.25,
      (p) => {
        p.noise('bandpass', 4200, 2400, 0.13, 1, { a: 0.004, q: 0.7, grain: 900 });
        p.struck('wood', 260, 0.35, { d: 0.3 });
      },
      0.45,
      O,
    );
  },
  impact_plastic() {
    take(
      'im plastic',
      0.25,
      (p) => {
        p.struck('plastic', 380, 1, { d: 1.2 });
        p.struck('log', 260, 0.4, { d: 0.4 });
      },
      0.55,
      O,
    );
  },
  impact_ground() {
    take(
      'im ground',
      0.2,
      (p) => {
        p.noise('lowpass', 1100, 260, 0.06, 1, { a: 0.0015, grain: 1800 });
        p.struck('flesh', 90, 0.5);
      },
      0.4,
      O,
    );
  },
};
