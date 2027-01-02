// King of the tower: numbers and state. T = the tower now (place, floor height, who holds it, when it blows),
// pads/flying = ways up, later = bangs that are due. start() and stop() in ../tower.ts reset them.
import { MOST } from '../list.ts';
import { icon } from '../../icons.ts';
import { V } from '../../core.ts';

export const R = 3.8,
  GOAL = 120,
  FIRST = 3,
  CALM = 9,
  AGAIN = 7,
  WARN = 3.5,
  FLOORS = 3,
  LONGEST = 60;
export const HOT = 5,
  BEHIND = 25,
  LAST = 60,
  FINALE = 3.4,
  PAD_R = 1.6;
export const CROWN = icon('crown', '');
const RING = [
  [0, 0],
  [1.6, 0],
  [-1.6, 0],
  [0, 1.6],
  [0, -1.6],
  [2.9, 0],
  [-2.9, 0],
  [0, 2.9],
  [0, -2.9],
];

export let X,
  G,
  T = null,
  el = null,
  shown = '',
  kit = null,
  look = 0,
  pay = 0,
  padT = 0;
export const setKit = (v: any) => (kit = v);
export const setPay = (v: any) => (pay = v);
export const setPadT = (v: any) => (padT = v);
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const setTState = (v: any) => (T = v);
export const setLook = (v: any) => (look = v);
export const setShown = (v: any) => (shown = v);
export const setEl = (v: any) => (el = v);
export const A = V(),
  heights = new Array(RING.length),
  later = [],
  flying = new Map(),
  pads = [];

// ---------- the zone ----------
// the floor under the mark. The third highest place, so one pillar left standing does not lift the zone out of reach
export function topOf(x, y, z) {
  for (let i = 0; i < RING.length; i++) {
    heights[i] = G.world.ground(x + RING[i][0], z + RING[i][1], y + 0.6);
  }
  return heights.sort((a, b) => b - a)[2];
}
export let sign = null;
export const setSign = (v: any) => (sign = v);
// Distance on the ground to the tower
export const flatTo = (x, z) => Math.hypot(x - T.p.x, z - T.p.z);
// On top, inside the ring
export const inZone = (v, r = 0) => flatTo(v.x, v.z) < R + r && v.y > T.top - 2.2 && v.y < T.top + 6;
// In a helicopter, which does not count
export const vehicle = (p) => G.vehicles?.of?.(p.id)?.kind == 'chopper';
// The best score
export const topScore = () => {
  let top = 0;
  for (const p of G.players.values()) {
    if (!p.dummy) {
      top = Math.max(top, p.score || 0);
    }
  }
  return top;
};
// Who has it
export const winners = () => {
  const top = topScore();
  return X.people()
    .filter((p) => (p.score || 0) == top)
    .map((p) => p.id)
    .slice(0, MOST);
};
