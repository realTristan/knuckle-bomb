// What the code that fires needs to know about one shooter: the firing state per player (kept in owners), whether he may
// pull the trigger at all, how far my own view is zoomed in, and the list of things a shot still has to do (later).
// Owns: sight.zoom (only update() in loop.ts changes it) and later. Runs for every player I simulate (me and my bots).
// Careful: owners and later must both be emptied between matches (reset, clear) and for a player who left (gone).
import { V, G, clamp } from '../core.ts';
import { owners } from './shots.ts';
import { on, riding } from './util.ts';
import { DEFS } from './defs.ts';
import { aimOf as steady } from '../upgrades.ts';

export const e1 = V();

export const e2 = V();

export const e3 = V();

export const m1 = V();

export const dir = V();

export const off = V();

export const aim = V();

export const later = []; // what a shot still has to do, such as the second toast slice

export const dir3 = (v) => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];

// firing state per player I simulate
export function state(p) {
  let k = owners.get(p.id);
  if (!k) {
    owners.set(
      p.id,
      (k = {
        cool: 0,
        rel: {},
        spin: 0,
        want: -9,
        out: null,
        batch: 0,
        mark: 0,
        sent: -9,
        pud: -9,
        fired: -9,
        back: 0,
        tap: -9,
        prev: null,
        last: p.w,
        left: 0,
        pull: 0,
        rest: null,
      }),
    );
  }
  return k;
}

export const endless = () => G.chaos?.active?.k == 'minigun';

export const stuck = (p) => on(p, 'ice') || on(p, 'bubble') || on(p, 'dance') || p.stun > 0.35;

// a reload or a draw, told to everybody, or only the one holding it would know
export const tellAct = (p, w, k, t) => G.send('act', { id: p.id, w, k, t: +clamp(t, 0, 10).toFixed(2) });

// ---------- the trigger. Call it every frame while it is held
export const may = (p) =>
  p.alive &&
  !G.zombies?.isDown(p) &&
  G.mine(p) &&
  G.phase == 'play' &&
  G.mode != 'menu' &&
  !stuck(p) &&
  !(p.jamT > G.time) &&
  !riding(p) &&
  G.rules?.duel?.phase != 'ready' &&
  !G.variant?.still?.(G.self()) &&
  !(p.giantT > G.time && MELEE(p.w));

// a giant shoots what it holds, and slams instead of swinging (guns/j.js)
export const MELEE = (w) => !!DEFS[w]?.melee;

// ---------- zoom
// zoom is how far in the view is, 0 to 1. Turning it off is instant in the rules, the view follows
export const sight = { zoom: 0 };

const zoomed = (p) => {
  if (p.id === G.me) {
    return sight.zoom;
  } else if (p.zoom) {
    return 1;
  } else {
    return 0;
  }
};

// what is left of the spread of this gun
export const tight = (p) => (1 - (1 - (DEFS[p.w].zoom.spread ?? 1)) * zoomed(p)) * steady(p);

export const busyHands = (p) =>
  p.move == 'slide' ||
  p.move == 'slam' ||
  (p.move == 'climb' && !(p.id == G.me && G.player?.onRun)) ||
  !!p.grab ||
  on(p, 'bubble') ||
  on(p, 'dance') ||
  on(p, 'ice');
