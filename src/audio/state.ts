// What several parts of src/audio write: the live engine, the voice being built, counters that pick the next variant and
// the music clock. Careful: what should start fresh in a new game is set back in reset() of src/audio.ts.

import type { Engine } from '../types/world.ts';

export const st = {
  // the live engine: context, buses, buffers
  X: null as Engine,
  // voice being built right now
  cur: null as any,
  unlocked: false,
  now: 0,
  // a skin turns the gun down a little and its own extra up
  mul: 1,
  ticked: 0,
  hitN: 0,
  popN: 0,
  pickN: 0,
  lastW: undefined as any,
  step: 0,
  tune: 1,
  heat: 0.2,
  // a recipe runs only to find out which painted buffers it wants, and how many of them were new
  dry: false,
  fresh: 0,
};
