// Numbers of the effects that several parts write: camera shake, hit mark, screen flash, streak text, scope.
// Careful: set them back in reset() of src/fx.ts.

export const st = {
  gradRed: null as any,
  trauma: 0,
  punch: 0,
  stopAt: 0,
  shookAt: 0,
  glowAt: -9,
  late: false,
  hm: 0,
  hmc: '#fff',
  hmK: 1,
  dirty: true,
  lastKey: '',
  flashA: 0,
  flashC: '#fff',
  flashAt: -9,
  hurtA: 0,
  speedK: 0,
  streak: null as any,
  aim: 0,
};
