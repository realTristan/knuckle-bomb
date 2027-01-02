// The movement numbers (T) and a world of nothing but a floor. Plain data, no state.
// Careful: T is also read by bots/body.ts, adventure and HUD code through G.player.T. A new number that changes how far or
// high a monke gets may need bots/nav.ts too (how high a bot believes it can jump).
import type { World } from '../types/body.ts';
import { V } from '../core.ts';

export const STEP = 1 / 120;

/** The movement numbers. Metres and seconds. Shared with the bots. */
export const T = {
  run: 11,
  accel: 95,
  stop: 62,
  airAccel: 46,
  hopMax: 20,
  cap: 32,
  gravity: 25,
  jump: 11.6,
  coyote: 0.14,
  buffer: 0.18,
  slideBoost: 4.5,
  slideMin: 15,
  slideMax: 24,
  slideDrag: 3.5,
  slideEvery: 0.8,
  slideJump: 2.5,
  slam: 42,
  // a press this high up slams (higher than any plain jump); lower it slides on landing
  slamGap: 3.2,
  slamR: 5,
  slamJump: 16.5,
  jetTime: 1.6,
  jetUp: 9.5,
  jetRefill: 2.5,
  // seconds of strength, metres a second up and sideways, the leap up the wall, and running along one
  climb: 3.2,
  climbUp: 7.4,
  climbSide: 6.5,
  climbDown: 6,
  leap: 14.5,
  leapCost: 0.8,
  wallRun: 1.5,
  wallRunMin: 6.5,
  wallRunTop: 15,
  flingReach: 7.5,
  flingMin: 21,
  flingMax: 30,
  flingAdd: 9,
  flingEvery: 0.26,
};

// stand in until the world module is there
export const FLAT: World = {
  pads: [],
  ground: () => 0,
  solid: (x, y) => y < 0,
  collide(p, r, h, v) {
    const hit = p.y <= 0;
    if (hit) {
      p.y = 0;
      if (v.y < 0) {
        v.y = 0;
      }
    }
    return { ground: hit, wallN: null, ceil: false };
  },
  ray: (o, d, max) =>
    d.y < 0 && -o.y / d.y <= max
      ? { t: -o.y / d.y, p: o.clone().addScaledVector(d, -o.y / d.y), n: V(0, 1, 0), kind: 'floor' }
      : null,
};
