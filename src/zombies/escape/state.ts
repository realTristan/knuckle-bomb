// What the way out shares. st.S is the state of the ride (null before the first wave of a run and in other modes); the host
// writes it (host.ts), every other page gets it from 'zesc' (news.ts) and restore (escape.ts). st.seen is the last one
// told, to see what changed. Steps: S.n is PART, RUN, STALL, DOOR, OFF, GONE. A part's q.s is 0 not out yet, 1 lying,
// 2 carried, 3 fitted, HELD (a big zombie has it), LOCKED (in the pump).
// Careful: clear() in escape.ts must reset every field of st and job.
import { V } from '../../core.ts';

export const FROM = 10;
export const DEFEND = 75;
export const DOORS = 20;
export const AWAY = 7;
export const AGAIN = 20;
export const REACH = 4.4;
export const TAKE = 1.9;
export const HOLD = [1.5, 3, 0.7];
export const HP = 2000;
export const MORE_HP = 500;
export const PUMP = 2.8;
export const JOB = 9;
export const PULSE = 0.5;
export const BEAT = 1.45;
export const ZONE = 0.22;
// the beat is the one of the jobs in Horror
const NAMES = { chopper: ['Rotor', 'Fuel', 'Battery'], car: ['Wheel', 'Fuel', 'Battery'] };
export const ICONS = { chopper: ['rotor', 'fuel', 'battery'], car: ['cartwheel', 'fuel', 'battery'] };
// what has to be done for each part: 0 off a big zombie, 1 filled at a pump, 2 fetched from up high
export const HELD = 4;
export const LOCKED = 5;
// states of a part: 0 not out yet, 1 lying, 2 carried, 3 fitted
export const PART = 0;
export const RUN = 1;
export const STALL = 2;
export const DOOR = 3;
export const OFF = 4;
export const GONE = 5;
export let G;
export let api;
export const paid = new Map();
export const job = { t: -9, at: -1, next: 0, pulse: 0, zone: 0.6, ok: -9, bad: -9, tap: false };
export const A = V();
export const B = V();
export const C = V();
/** Maps with trains get a rail car, the others a chopper. */
export const rail = () => !!G.world?.map?.trains;
export const kinds = () => (rail() ? 'car' : 'chopper');
export const name = (k) => NAMES[kinds()][k];
export const low = (k) => name(k).toLowerCase();
export const thing = () => (rail() ? 'rail car' : 'chopper');
export const Thing = () => (rail() ? 'Rail car' : 'Chopper');
export const fitted = () => !!st.S && st.S.q.every((q) => q.s == 3);
export const wave = () => api.D()?.wave || 0;
/** Which part the player carries, or -1. */
export const carries = (id) => (st.S ? st.S.q.findIndex((q) => q.s == 2 && q.by === id) : -1);
export const areas = () => G.world.map?.areas;
export const zed = (n) => (n ? G.zombies.get('z' + n) : null);
export const dist = (me, x, z) => Math.hypot(me.p.x - x, me.p.z - z);
/** Bananas for getting away at wave w. */
export const payFor = (w) => Math.min(300, (40 + 6 * Math.max(0, w - FROM)) * (G.zombies.hardcore ? 2 : 1));
// ---------- what the rules ask ----------
/** Got away: out of the run. */
export const gone = (id) => !!st.S && (st.S.ab.includes(id) || st.S.out.some((o) => o[0] === id));
/** Is the ride being held. */
export const horde = () => !!st.S && (st.S.n == RUN || st.S.n == DOOR);
/** Is the ride leaving. */
export const away = () => !!st.S && st.S.n == OFF;
// the run does not end under somebody who has got on
export const holds = () => !!st.S && (st.S.n == OFF || (st.S.n == DOOR && st.S.ab.length > 0));
// every person is out: the computer friends do not play on alone
export const allGone = (all) => !!st.S && st.S.out.length > 0 && all.filter((p) => !p.bot).every((p) => gone(p.id));
export const toast = (t, c = '#ffcb1f') => G.ui?.toast?.(t, c);
export const say = (t, sub?) => (G.zombies?.say || G.ui?.banner)?.(t, sub);
export const sound = (n, o: { own?: boolean; p?: any; pitch?: number; vol?: number } = { own: true }) =>
  G.audio?.play?.(n, o);
export const who = (id) => (id === G.me ? 'You' : G.players.get(id)?.name || 'Monke');
/** Seconds as m:ss. */
export const clock = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
};

/** what more than one file of this part writes */
export const st = {
  map: null as any,
  view: null as any,
  S: null as any,
  seen: null as any,
  held: 0,
  sendT: 0,
  sirenT: 0,
  boomT: 0,
  hordeT: 0,
  workedT: -9,
  gateN: 0,
  shot: 0,
  last: [null, null, null],
};

/** set once from init(), every file of this part reads them */
export function bind(g0, api0) {
  G = g0;
  api = api0;
}
