// The pictures and names of the round touch buttons. touchIcon() is also used by hints.ts.
import { SHAPE } from '../icons.ts';

// touch: left thumb moves, right thumb looks, a few round buttons
export const ICON = {
  fire: '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  jump: '<path d="M5 13l7-8 7 8M5 20l7-8 7 8"/>',
  fling:
    '<path d="M7 13V7a1.5 1.5 0 013 0v4V5a1.5 1.5 0 013 0v6V6a1.5 1.5 0 013 0v5V8a1.5 1.5 0 013 0v6c0 4-2 7-6 7-3.5 0-5-2-8-6.5 0-1.5 1.5-2 3-.5z"/>',
  slide: '<path d="M3 21h18M5 16l8-3 6 3M13 13l-2-5"/><circle cx="10" cy="5" r="1.6"/>',
  power: `<path d="${SHAPE.bolt}"/>`,
  use: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 11h7M14 11h7M12 14v7"/>',
  alt: '<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6M10 7v6M7 10h6"/>',
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};

export const LABEL = {
  fire: 'Fire',
  jump: 'Jump',
  fling: 'Fling',
  slide: 'Slide',
  power: 'Power weapon',
  use: 'Get in or out',
  alt: 'Zoom',
  swap: 'Swap weapon',
  pause: 'Pause',
};

// the picture on a round button, for the hints
/** The picture on a round button as SVG, for hints. */
export const touchIcon = (k) => (ICON[k] ? `<svg viewBox="0 0 24 24">${ICON[k]}</svg>` : '');

export const HORN = '<path d="M3 10v4h4l8 5V5l-8 5zM18 9q2 3 0 6M20.500 6q4 6 0 12"/>';

export const ALT = {
  bomb: ['Drop a bomb', '<circle cx="11" cy="14" r="7"/><path d="M15 8l3-3M18 5l3 1M18 5l-1-3"/>'],
  swarm: ['Missiles', '<path d="M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4"/>'],
  lunge: ['Lunge', '<path d="M4 12h13M11 5l7 7-7 7"/>'],
  step: [
    'Step',
    '<path d="M5 20c-2-4 0-9 3-9s3 5 2 9c-1 2.500-4 2.500-5 0zM14 12c-1-5 1-10 4-10s4 5 2 9c-1 3-5.500 3.500-6 1z"/>',
  ],
  scream: ['Scream', '<path d="M3 8c4 0 7 1.500 7 4s-3 4-7 4zM14 9q2 3 0 6M18 6q4 6 0 12"/>'],
  string: ['String', '<path d="M4 20V7M20 20V7M4 11q8 5 16 0"/><circle cx="12" cy="14" r="2.500"/>'],
  giant: ['Slam', '<path d="M12 3v10M7 8l5 5 5-5M4 20h16M7 16l-3 2M17 16l3 2"/>'],
  peel: ['Drop a peel', '<path d="M12 3c0 5 3 8 8 10M12 3c0 5-3 8-8 10M12 3v17"/>'],
};

export const LAMP = '<path d="M2 9.500h8v5H2zM10 9.500l4-3v11l-4-3zM17 8l4-3M18 12h4M17 16l4 3"/>';

export const PUPPET =
  '<circle cx="12" cy="9" r="4"/><path d="M8.5 14h7l1.5 7h-3l-1-3h-2l-1 3H7zM5 2h14M7 2l1.5 11M17 2l-1.5 11"/>';
