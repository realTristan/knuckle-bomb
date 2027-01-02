// Use at the ride: what it does here, the key hint and the holding. Called every frame (hands) on every page for the own
// player. Use must be let go between two actions (st.held is -1 after one fired).
// Careful: G.ui.hint is one slot shared with the shop, ammo crates and radio; only clear what this file set.
import {
  DEFEND,
  DOOR,
  FROM,
  G,
  GONE,
  HOLD,
  LOCKED,
  OFF,
  PUMP,
  REACH,
  RUN,
  STALL,
  Thing,
  api,
  carries,
  clock,
  dist,
  fitted,
  gone,
  low,
  st,
  toast,
  wave,
} from './state.ts';
import { work } from './pump.ts';
import { task } from './goals.ts';
import { tellHost } from './host.ts';

let hinted = null;
// ---------- holding use ----------
const atRide = (me) => !!st.S?.r && dist(me, st.S.r[0], st.S.r[2]) <= REACH && Math.abs(me.p.y - st.S.r[1]) <= 3;
/** Is the player at the pump while it takes fuel. */
export const atPump = (me) => {
  const q = st.S?.q[1];
  return !!q && q.s == LOCKED && st.S.n != GONE && dist(me, q.p[0], q.p[2]) < PUMP && Math.abs(me.p.y - q.p[1]) < 2.5;
};
// what use does at the ride: k what holding it does, or why nothing happens. short is for the round touch button
export function action(me) {
  if (!me || !api.standing(me) || gone(me.id) || !atRide(me) || st.S.n >= OFF) {
    return null;
  }
  const mine = carries(me.id);
  if (mine >= 0) {
    return { k: 0, t: `Fit the ${low(mine)}`, short: 'Fit' };
  }
  if (st.S.n == STALL) {
    return { k: 1, t: 'Restart the engine', short: 'Restart' };
  }
  if (st.S.n == DOOR) {
    return { k: 2, t: 'Get on and escape', short: 'Get on' };
  }
  if (st.S.n == RUN) {
    return { t: `Guard it ${clock(st.S.t - G.time)}`, short: 'Guard' };
  }
  if (!fitted()) {
    return {
      t: `Needs the ${st.S.q
        .map((q, k) => (q.s == 3 ? null : low(k)))
        .filter(Boolean)
        .join(', ')}`,
      short: 'Parts missing',
    };
  }
  return wave() < FROM
    ? { t: `Leaves from wave ${FROM}`, short: `Wave ${FROM}` }
    : { k: 1, t: `Start, guard ${DEFEND} s`, short: 'Start' };
}
/** Sets or clears the key hint, leaving those of others alone. */
export function hint(v) {
  if (!G.ui) {
    return;
  }
  if (v) {
    if (!G.ui.hint || G.ui.hint === hinted || G.ui.hint !== v) {
      G.ui.hint = hinted = v;
    }
    return;
  }
  if (hinted && G.ui.hint === hinted) {
    G.ui.hint = null;
  }
  hinted = null;
}
let said: { key: string; text: string; short?: string; mid: true; hold: boolean; f: number } = {
  key: 'E',
  text: '',
  mid: true,
  hold: true,
  f: 0,
};
// the pump has its own box: on a screen with keys its hint only keeps other tips away
const PUMPING = { key: 'E', text: 'Fill', short: 'Pump', mid: true, quiet: true };
const TOUCHED = { ...PUMPING, quiet: false, key: '', text: 'Hold to fill' };
const pumpHint = (here, touch) => {
  if (!here) {
    return null;
  }
  return touch ? TOUCHED : PUMPING;
};
/** Every frame for the own player: hint, pump and holding use. */
export function hands(me, raw) {
  const I = G.input,
    may = !!st.S && !!me && !G.screen && G.phase == 'play';
  const pumping = may && api.standing(me) && !gone(me.id) && atPump(me);
  const a = may && !pumping ? action(me) : null;
  if (a) {
    // with nothing to hold it is a plain line, without a key
    const text = a.k == null ? `${Thing()}: ${a.t.charAt(0).toLowerCase()}${a.t.slice(1)}` : a.t;
    if (said.text !== text || said.hold !== (a.k != null)) {
      said = { key: a.k == null ? '' : 'E', text, short: a.short, mid: true, hold: a.k != null, f: 0 };
    }
    said.f = a.k != null && st.held > 0 ? st.held / HOLD[a.k] : 0;
  }
  // a finger has no key to hold: the button for it comes up
  hint(a ? said : pumpHint(pumping, I?.touch));
  work(me, I, pumping);
  // held must be let go before it counts again
  if (a?.k == null) {
    st.held = 0;
    if (a && I?.useHit) {
      toast(st.S.n == RUN ? 'Keep them off it' : task(me).t, '#ff8fb8');
      G.audio?.ui?.('error');
      I.useHit = false;
    }
    return;
  }
  if (!I?.use) {
    st.held = 0;
    return;
  }
  I.useHit = false;
  if (st.held < 0 || (st.held += raw) < HOLD[a.k]) {
    return;
  }
  st.held = -1;
  tellHost(me, a.k);
}
