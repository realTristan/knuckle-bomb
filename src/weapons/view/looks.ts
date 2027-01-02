// Where and how big each weapon sits in front of the camera, and which reload move it plays. The fields are explained
// below and in guns/README.md; the packs bring theirs in MORE[k].look.
// Careful: every weapon needs an entry, view.ts hides the whole view model without one.
import { MORE } from '../../guns/index.ts';

// s size, p place on screen, m muzzle height and length in gun space, fl muzzle flash size,
// The packs add: load as a function (k,v), pose(v) every frame, draw(v,d) and inspect(v,q,e) in place of the usual ones, see guns/README.md.
// turn = face shown to you, held = a thing in the hand instead of a gun, one = held like a gun with one hand, load = reload move, l r = hand spots when the baked grips do not fit
export const LOOKS = {
  minigun: { s: 0.34, p: [0.5, -0.46, -0.72], m: [0.12, 2.6], fl: 1, l: [-0.3, 0.0, 1], load: 'spin' },
  rpg: { s: 0.34, p: [0.5, -0.4, -0.8], m: [0.25, 2.4], fl: 2, load: 'feed' },
  shotgun: { s: 0.38, p: [0.44, -0.42, -0.8], m: [0.16, 1.9], fl: 2.2, load: 'flip' },
  sniper: { s: 0.32, p: [0.4, -0.42, -0.78], m: [0.17, 3.2], fl: 2, load: 'bolt' },
  glove: { s: 0.36, p: [0.46, -0.4, -0.85], m: [0, 1.5], fl: 0, load: 'dip' },
  boomerang: { s: 0.34, p: [0.42, -0.5, -0.95], m: [0.4, 0.6], held: 1 },
  jam: { s: 0.36, p: [0.42, -0.34, -1], turn: 2.5, m: [0, 0.6], held: 1 },
  bees: { s: 0.34, p: [0.48, -0.42, -0.8], m: [0, 1.5], fl: 0, load: 'shake' },
  flame: { s: 0.38, p: [0.48, -0.42, -0.75], m: [0, 1.8], fl: 0, load: 'shake' },
  freeze: { s: 0.38, p: [0.46, -0.42, -0.75], m: [0.1, 1.95], fl: 0, load: 'pump' },
  toaster: { s: 0.38, p: [0.46, -0.46, -0.85], m: [0.2, 1.45], fl: 1.2, l: [-0.5, 0.05, 0.35], rl: 1.5, load: 'slap' },
  bubble: { s: 0.38, p: [0.46, -0.42, -0.8], m: [0.1, 1.6], fl: 0, load: 'dunk' },
  plunger: { s: 0.36, p: [0.46, -0.42, -0.8], m: [0, 2], fl: 0, load: 'dip' },
  boombox: { s: 0.36, p: [0.5, -0.53, -0.98], m: [0.1, 0.6], fl: 0, load: 'slap' },
  disco: { s: 0.36, p: [0.42, -0.4, -1], m: [0, 0.6], held: 1 },
  piano: { s: 0.26, p: [0.44, -0.4, -1.15], m: [0, 1], held: 1 },
  blackhole: { s: 0.3, p: [0.42, -0.38, -1.05], m: [0, 0.6], held: 1 },
  nuke: { s: 0.34, p: [0.46, -0.36, -1.1], turn: 1.1, m: [0.1, 1.5], held: 1 },
};

for (const k in MORE) {
  LOOKS[k] = { s: 0.36, p: [0.46, -0.42, -0.8], m: [0.1, 1.6], fl: 1, ...MORE[k].look };
}

export const ARM = 0.42; // arm size in the view
