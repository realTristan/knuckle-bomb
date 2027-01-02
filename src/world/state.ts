// What several parts of src/world write: sky objects, shadow redraw flags, the round counter of broken blocks, sky mood and
// lava. Careful: everything here that a match can change has to be set back in reset() of src/world.ts.

export const st = {
  // sky, sea, sun, overlays shared by all maps
  env: null as any,
  shadowDirty: true,
  shadowT: 0,
  popSound: 0,
  epoch: 0,
  mood: 'day',
  floor: null as any,
  lavaY: -0.3,
  icy: false,
  warn: 0,
};
