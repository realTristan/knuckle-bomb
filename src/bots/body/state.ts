// The wishes and memory of one bot body (makeBody), emptied by clean() at every spawn.
// wishes: x z (a direction up to 1 long), jump (once), jet (hold), slide (hold), slam (once).
import { V, G } from '../../core.ts';

export const STEP = 1 / 60;

export const dir = V();

export const eye = V();

export const grab = V();

/** A sound of a bot, heard at its place. */
export const snd = (n, p, vol = 1, pitch = 1) => G.audio?.play?.(n, { p, vol, pitch });

/** Is the status (ice, bubble, dance...) still on. */
export const has = (p, k) => p.st[k] > G.time;

// wishes: x z (a direction up to 1 long), jump (once), jet (hold), slide (hold), slam (once)
/** A new body memory for one bot or dummy. */
export const makeBody = () => ({
  x: 0,
  z: 0,
  jump: false,
  jet: false,
  slide: false,
  slam: false,
  sliding: false,
  slideCd: 0,
  slamY: 0,
  slamT: 9,
  climbT: 0,
  climbP: 0,
  climbing: false,
  runT: 0,
  wallRun: false,
  top: Infinity,
  turns: 0,
  wallT: 0,
  wallJumps: 0,
  wall: V(),
  last: V(),
  coyote: 0,
  airT: 0,
  groundT: 0,
  hop: 0,
  charges: 2,
  flingCd: 0,
  grabT: 0,
  grabV: V(),
  padT: 0,
  safe: V(),
  on: false,
  swim: false,
  out: 0,
});

/** Empty it for a new life. */
export function clean(c) {
  Object.assign(c, {
    jump: false,
    jet: false,
    slide: false,
    slam: false,
    sliding: false,
    slamY: 0,
    slamT: 9,
    climbT: 0,
    climbing: false,
    runT: 0,
    wallRun: false,
    top: Infinity,
    wallT: 0,
    wallJumps: 0,
    coyote: 0,
    airT: 0,
    groundT: 0,
    hop: 0,
    charges: 2,
    flingCd: 0,
    grabT: 0,
    padT: 0,
    on: false,
    swim: false,
    out: 0,
  });
  c.wall.set(0, 0, 0);
  c.last.set(0, 0, 0);
}

/** Move the sideways speed towards x,z by at most max. */
export const toward = (v, x, z, max) => {
  const dx = x - v.x,
    dz = z - v.z,
    l = Math.hypot(dx, dz),
    k = l > max ? max / l : 1;
  v.x += dx * k;
  v.z += dz * k;
};

/** Keep the direction, set the sideways speed. */
export function setSpeed(v, s) {
  const h = Math.hypot(v.x, v.z);
  if (h > 0.01) {
    v.x *= s / h;
    v.z *= s / h;
  }
}

/** Note that the body left the ground (no coyote jump after this). */
export function leave(p, c) {
  p.ground = false;
  c.coyote = 0;
  c.airT = 0;
  c.sliding = false;
}
