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
};
