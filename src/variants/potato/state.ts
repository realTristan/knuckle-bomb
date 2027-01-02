// Hot potato: numbers and state. S = the bomb (phase wait, gap or live, holder, when it blows), out = who is out this round.
// Careful: all of it is cleared in start() and stop(); who is out stays tiny only while it is in `out`.
import { V, clamp } from '../../core.ts';

export const FIRST = 4,
  GAP = 1.5,
  BREAK = 4,
  NOBACK = 1.6,
  TOUCH = 2.1,
  SLAP = 3.4,
  FAST = 1.22,
  SURVIVE = 2,
  WIN = 10;
// a pass in the last moment still leaves this long to get rid of it, once for each bomb
export const GRACE = 1.5,
  BLAST = 8,
  SHOVED = 11;
export const BOMB =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 14c1-7 7-9 11-5" fill="none" stroke="#1c1230" stroke-width="4" stroke-linecap="round"/><path d="M22 14l3-5 9 5-3 5" fill="#8d7f99" stroke="#1c1230" stroke-width="3" stroke-linejoin="round"/><circle cx="21" cy="29" r="15" fill="#3a2b59" stroke="#1c1230" stroke-width="4"/><path d="M12 27c1-5 4-8 9-9" fill="none" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/><path class="mo-po-spark" d="M41 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';

export let X,
  G,
  S = null,
  el = null,
  panic = null,
  shown = '',
  tick = 0,
  pulse = 0,
  kit = null,
  sign = null;
export const setKit = (v: any) => (kit = v);
export const setPulse = (v: any) => (pulse = v);
export const setPanic = (v: any) => (panic = v);
export const setTick = (v: any) => (tick = v);
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const setSState = (v: any) => (S = v);
export const setShown = (v: any) => (shown = v);
export const setEl = (v: any) => (el = v);
export const setSign = (v: any) => (sign = v);
export const out = new Set(),
  wins = new Map(),
  flee = new Map(),
  A = V(),
  B = V();

// The player with an id
export const P = (id) => G.players.get(id);
// A bomb is ticking
export const live = () => S.phase == 'live';
// Who is still in this round
export const inside = () => X.people().filter((p) => !out.has(p.id));
// "You" or the name
export const name = (p) => (p.id == G.me ? 'You' : p.name);
// A round or count from the net, kept in range
export const whole = (n, most) => (Number.isInteger(n) ? clamp(n, 0, most) : 0);
// the last seconds
export const hot = () => live() && S.at - G.time <= 3.5;
