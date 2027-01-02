// The numbers that move the view model in one frame: gun offsets (o, o2), hand offsets (lh, rh), the springs (a) and how
// far each body pose is blended in (blend). Written by view.ts, the reload moves and the packs' pose and draw functions.
// Careful: one set of objects for the game's view and the locker's spare one, spareView saves and restores a and blend.
import { V } from '../../core.ts';

export const { sin, cos, PI, abs, min, max, exp, tan } = Math;

export const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };

export const lh = V();

export const blend = { run: 0, slide: 0, climb: 0, jet: 0, slam: 0, air: 0, reach: 0, emote: 0, tuck: 0 };

export const zero = {
  rec: 0,
  recV: 0,
  draw: 1,
  idle: 0,
  inspect: 0,
  swayX: 0,
  swayY: 0,
  yaw: 0,
  pitch: 0,
  land: 0,
  landV: 0,
  landAt: -9,
  throwT: 9,
  act2: 9,
  rec2: 0,
  recV2: 0,
  fling: 9,
  emoteT: 9,
  emoteN: 0,
  act: 9,
  spin: 0,
  boltT: 9,
  zoom: 0,
  gl: 1,
  gr: 1,
};

export const a = { ...zero };

export const toward = (k, to, rate, dt) => {
  blend[k] += (to - blend[k]) * (1 - exp(-rate * dt));
};

export const bump = (k, from = 0, to = 1) => (k <= from || k >= to ? 0 : sin(((k - from) / (to - from)) * PI));

export const ease = (k) => k * k * (3 - 2 * k);
