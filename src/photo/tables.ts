// Filters, poses and the close cross of photo mode.

import { icon } from '../icons.ts';

// each filter as CSS functions, so the screen and the saved picture can do the very same
export const FILTERS = [
  ['None', []],
  [
    'Comic',
    [
      ['saturate', 1.7],
      ['contrast', 1.3],
    ],
  ],
  [
    'Noir',
    [
      ['grayscale', 1],
      ['contrast', 1.4],
    ],
  ],
  [
    'Old film',
    [
      ['sepia', 0.85],
      ['contrast', 0.92],
      ['brightness', 1.06],
    ],
  ],
  [
    'Candy',
    [
      ['hue-rotate', -20],
      ['saturate', 1.5],
      ['brightness', 1.1],
    ],
  ],
  [
    'Frost',
    [
      ['sepia', 0.5],
      ['hue-rotate', 170],
      ['saturate', 1.3],
    ],
  ],
  [
    'Toxic',
    [
      ['hue-rotate', 75],
      ['saturate', 1.9],
      ['contrast', 1.15],
    ],
  ],
];
export const css = (ops) => ops.map(([k, v]) => `${k}(${v}${k == 'hue-rotate' ? 'deg' : ''})`).join(' ');
// name, emote of src/anim.ts or how to stand, and with the gun or without
/** name in the row, what the anim is told (null hides the monke), third: stays as it is instead of playing on */
type Pose = [string, { emote?: string; play?: string; move?: string } | null, boolean?];
export const POSES: Pose[] = [
  ['Stand', {}, true],
  ['Wave', { emote: 'wave' }],
  ['Flex', { emote: 'flex' }],
  ['Point', { emote: 'point' }],
  ['Laugh', { emote: 'laugh' }],
  ['Floss', { emote: 'floss' }],
  ['Disco', { emote: 'disco' }],
  ['Cheer', { play: 'victory' }],
  ['Sad', { play: 'sad' }],
  ['Jump', { move: 'air' }, true],
  ['Gone', null],
];
export const RAD = Math.PI / 180;

// ---------- controls ----------
export const CROSS = icon('cross', '');
