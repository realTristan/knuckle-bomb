// What the player files share. This is the only place that holds state for my own body:
//   S.W   the world I move in (set every frame in update.ts, a variant or map may swap it)
//   S.P   my own player object, G.self(). Set in update, fling, knock, teleport, reset
//   a     timers and memory of the movement and the camera. clean() empties it at every spawn and teleport
//   death the death camera
// The vectors are scratch space: use one at once, never keep it across a call.
// Careful: anything new that must not survive a death or a new match goes into clean(), not into a module variable.
import type { World } from '../types/body.ts';
import { V, G } from '../core.ts';
import { FLAT } from './tuning.ts';

/** Module variables that more than one file assigns. Read and write them through S. */
export const S = {
  W: FLAT as World,
  P: undefined as any,
};

export const prev = V();

export const safe = V();

export const wish = V();

export const wall = V();

export const lastWall = V();

export const grabV = V();

export const tmp = V();

export const dir = V();

export const a: Record<string, any> = {}; // everything that is cleared on spawn

export function clean() {
  Object.assign(a, {
    acc: 0,
    jump: 0,
    slide: 0,
    coyote: 0,
    airT: 0,
    groundT: 0,
    jetHold: 0,
    jumped: false,
    sliding: false,
    landSlide: false,
    slideCd: 0,
    slam: 0,
    slamT: 9,
    climbT: 0,
    climbP: 0,
    climbing: false,
    runT: 0,
    wallRun: 0,
    turns: 0,
    wallT: 0,
    wallJumps: 0,
    charges: 2,
    flingCd: 0,
    grabT: 0,
    hand: 1,
    deny: 0,
    pops: 0,
    hop: 0,
    jetSnd: 0,
    impact: 0,
    padT: 0,
    dip: 0,
    dipV: 0,
    step: 0,
    low: 0,
    roll: 0,
    fov: 0,
    dive: 0,
    bob: 0,
    hover: 0,
    pull: 0,
    zoom: 0,
    mag: 1.35,
    noZoom: 0,
    walk: 1,
    fx: 0,
    fxV: 0,
    swim: false,
    out: 0,
    loose: 0,
    stroke: 0,
    float: 0,
    chute: 0,
  });
}

export const death = { on: false, t: 0, by: null, yaw: 0, pitch: -0.3, p: V(), own: 0 };

/** Is my status (ice, bubble, dance...) still on. */
export const has = (k) => S.P.st[k] > G.time;

/** A sound of my own monke. */
export const snd = (n, vol = 1, pitch = 1) => {
  const o = { vol, pitch, own: true };
  G.audio?.play?.(n, o);
};

/** Move the sideways speed towards x,z by at most max. */
export const toward = (v, x, z, max) => {
  const dx = x - v.x,
    dz = z - v.z,
    l = Math.hypot(dx, dz),
    k = l > max ? max / l : 1;
  v.x += dx * k;
  v.z += dz * k;
};

/** Keep the direction, set my sideways speed. */
export function setSpeed(s) {
  const v = S.P.v,
    h = Math.hypot(v.x, v.z);
  if (h > 0.01) {
    v.x *= s / h;
    v.z *= s / h;
  }
}

// is there a wall between the one who slams and the one next to it
export const low = V();

export const to = V();

// camera motion is gentle, follows the animation state, and is off with shake at 0 or reduced motion
export const ease = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
