// Horror HUD: the icons, the elements (HUD.E) and two writers that only touch the page when the value changed.
import * as THREE from 'three';
import { icon } from '../../icons.ts';

/** The elements of the HUD and what was last written into them, so that the page is only touched when something changed. */
export const HUD: Record<string, any> = {
  G: undefined,
  E: null,
  sig: '',
  bagSig: '',
  jobSig: '',
  useSig: '',
  pickSig: '',
  told: 0,
  hunted: 0,
  beats: 0,
  lastOk: 0,
  cueSig: '',
  keySig: '',
  got: null,
};
export const LOOKS = { at: 0, clear: false }; // cue.ts: what it last saw

export const NAMED = 10; // seconds of a hunt that the tiles say their names and keys
// what a gamepad has for each thing, and the leafy hiding places that are no cupboard
export const PAD = { fire: 'RT', zoom: 'LT', power: 'RB', jump: 'A', slide: 'B', use: 'X' },
  LEAFY = ['bush', 'corn', 'tree'];
// The key or pad button to show for an action, as the player has it set.
export const keyOf = (a) => (HUD.G.input?.pad ? PAD[a] : HUD.G.input?.keyOf?.(a)) || '';
export const V3 = new THREE.Vector3(),
  MARKS = 6;
const line = (d) =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
const svg = (d, c = '', box = '0 0 24 24') =>
  `<svg class="${c}" viewBox="${box}" fill="currentColor" aria-hidden="true">${d}</svg>`;
export const HEAD = svg(
  '<path d="M12 3c4 0 7 2.8 7.3 6.4A3.2 3.2 0 0 1 19 15.700c-1 3-3.700 5.300-7 5.300s-6-2.300-7-5.300a3.200 3.200 0 0 1-.3-6.300C5 5.800 8 3 12 3Z"/><path fill="#1c1230" d="M8.300 10.500a1.400 1.700 0 1 1 2.800 0 1.400 1.700 0 1 1-2.800 0Zm4.600 0a1.400 1.700 0 1 1 2.800 0 1.400 1.700 0 1 1-2.800 0ZM8.500 15.200h7c-.6 2-1.900 3-3.500 3s-2.900-1-3.500-3Z"/>',
);
export const GHOST = svg(
  '<path d="M12 2.500c4.300 0 7 3.200 7 7.500v11l-2.300-1.800-2.400 1.800-2.300-1.800-2.300 1.800-2.400-1.800L5 21V10c0-4.300 2.700-7.500 7-7.500Z"/><path fill="#1c1230" d="M8.200 10a1.300 1.800 0 1 1 2.600 0 1.300 1.800 0 1 1-2.600 0Zm5 0a1.300 1.800 0 1 1 2.600 0 1.300 1.800 0 1 1-2.600 0ZM10.500 14.500a1.500 1.600 0 1 1 3 0 1.500 1.600 0 1 1-3 0Z"/>',
);
export const SAWS = svg(
  '<path d="M2 9l3-3h4l2 2h10l1.500 3-1.500 3H11l-2 3H4l-2-2Z"/><path d="M11 6.800l1-1.800 1.200 1.800 1.200-1.800 1.200 1.800L16.800 5 18 6.800 19.200 5l1 1.800ZM12 15.200l1 1.800 1.200-1.800 1.200 1.800 1.200-1.800 1.200 1.800 1.200-1.800 1.200 1.800.8-1.800Z"/>',
);
export const ICON = {
  // a wardrobe: search a hiding place
  open: svg(
    '<path d="M5 2h14a1 1 0 0 1 1 1v17h-2v2h-2v-2H8v2H6v-2H4V3a1 1 0 0 1 1-1Z"/>' +
      '<path d="M12 3.500v15" stroke="#1c1230" stroke-width="2"/><path d="M9 10v3M15 10v3" stroke="#1c1230" stroke-width="2" stroke-linecap="round"/>',
  ),
  bat: svg(
    '<path d="M9.500 2h5v2H17a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 17 22H7a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 7 4h2.500Z"/><path fill="#1c1230" d="M13.300 7 8.500 13.800h3L10.700 19l4.800-6.800h-3Z"/>',
  ),
  peel: svg(
    '<path d="M10.800 2h2.400l.5 4.600c1.300 3.600 4 6.500 8.300 8.400-.2 1.900-1.600 2.900-3.300 2.700-2-.3-3.600-1.400-4.800-3l-.4 6c-.9 1.700-2.700 1.700-3.400 0l-.2-6c-1.400 1.700-3 2.800-5 3-1.700.2-3-.9-3-2.800 4.400-1.800 7.200-4.700 8.400-8.300Z"/>',
  ),
  lunge: svg('<path d="M12 3l9 9-9 9v-5.500H8.500v-7H12ZM5 8.500h2v7H5Zm-3 1.500h1.700v4H2Z"/>'),
  boo: GHOST,
  saw: SAWS,
  claw: svg(line('M5 3q-2 9 2 18M12 3q-1 9 1 18M19 3q0 10-4 18')),
  bite: svg(
    '<path d="M3 4h18l-1.5 7-2.500-4-2 5-3-5-3 5-2-5-2.500 4ZM4 21l1.500-6 2.500 3 2-4 2 4 2-4 2 4 2.500-3L20 21Z"/>',
  ),
  step: svg(
    '<path d="M5 20c-2-4 0-9 3-9s3 5 2 9c-.6 2.4-4 2.400-5 0ZM14 12c-1-5 1-10 4-10s4 5 2 9c-1.200 2.800-5.500 3.500-6 1Z"/>' +
      line('M3 7h5M2 3h8'),
  ),
  scream: svg('<path d="M4 8c4 0 7 1.500 7 4s-3 5-7 5Z"/>' + line('M14 9q2 3 0 7M17.500 6q4 6 0 12M7 3l2 3')),
  up: svg(line('M5 15l7-7 7 7')),
  down: svg(line('M5 9l7 7 7-7')),
  string: svg(line('M3 20V8M21 20V8M3 12q9 5 18 0') + '<circle cx="12" cy="14.500" r="2.600"/>'),
  puppet: svg(
    '<circle cx="12" cy="9" r="4"/><path d="M8.500 14h7l1.500 7h-3l-1-3h-2l-1 3H7Z"/>' +
      line('M5 2h14M7 2l1.500 11M17 2l-1.500 11'),
  ),
  lamp: svg(
    '<path d="M1.500 9.500h8v5h-8zM10.500 9l4-2.500v11l-4-2.500z"/><path d="M17 8l4-3M18 12h5M17 16l4 3" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  ),
};
export const JOBI = {
  gen: svg(
    '<path d="M3 8h13v10H3zM17 11h4v5h-4zM5 4h3v4H5zM5 18h2.500v3H5zM12 18h2.500v3H12z"/><path fill="#1c1230" d="m11 9-4 5h3l-1 3 4-5h-3Z"/>',
  ),
  wires: svg(
    line('M3 6q8 0 9 6t9 6M3 18q8 0 9-6t9-6') + '<path d="M2 3h3v6H2zM19 3h3v6h-3zM2 15h3v6H2zM19 15h3v6h-3z"/>',
  ),
  valve: svg(
    line('M12 3v18M3 12h18') +
      '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="12" cy="12" r="3"/>',
  ),
  bell: svg(
    '<path d="M12 2.500c4 0 6 3 6 7.500 0 4 1 6 3 7.500H3c2-1.500 3-3.500 3-7.500 0-4.500 2-7.500 6-7.500Z"/><circle cx="12" cy="20.500" r="2.300"/>',
  ),
  fuse: svg(
    '<path d="M7 2h10v4H7zM7 18h10v4H7zM8 7h8v10H8z"/><path fill="#1c1230" d="m13 8-3.500 4.500H12L11 16l3.500-4.500H12Z"/>',
  ),
};
export const EXIT = svg(
  '<path d="M4 2h11v20H4z"/><circle fill="#1c1230" cx="12" cy="12.500" r="1.500"/>' +
    line('M17 12h5M19.500 8.500 23 12l-3.500 3.500'),
);
export const HEART = icon('heart', '');
export const EYE = svg(line('M2 12q10-12 20 0-10 12-20 0Z') + '<circle cx="12" cy="12" r="3"/>');
export const EAR = svg(
  line('M7 9a6 6 0 0 1 12 0c0 4-4 4.500-4 8a3.500 3.500 0 0 1-6.500 1.800M10 9.500a3 3 0 0 1 6 0') +
    line('M3 6q-2 5 0 10'),
);
// Text of an element, written only when it changed.
export const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
// Hidden or not, written only when it changed.
export const hide = (e, v) => {
  if (e.hidden !== v) {
    e.hidden = v;
  }
};
