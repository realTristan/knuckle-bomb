// Boss raid: numbers, the parts table, colours and the shared state: S = this fight, M = what is built for drawing (kept
// for the whole page), targets/parts/minis/atks/down. start() in fight.ts fills them, stop() empties them.
// Careful: S.f[i] is the health of part i from 1 to 0, CORE is the last one. A new part goes into PARTS and GONE,
// and into the `bs` message and restore() (both go by position).
import { V } from '../../core.ts';

export const PI = Math.PI,
  SEND = 0.2,
  MINIS = 6,
  LIFT = 2.5,
  DOWN = 8,
  PAY_PART = 10,
  PAY_WIN = 60;
export const BIG_EVERY = 10,
  STRIKE_EVERY = 2.5,
  FINALE = 3,
  FIRES = 6;
export const BIGS = ['leap', 'carpet', 'gift'];
export const HARD = { easy: 0.7, medium: 1, hard: 1.4 };
// the parts: share of all health, radius of the ball that is hit, which group it hangs on and where its middle is
export const PARTS = [
  { n: 'cannon', share: 0.12, r: 1.05, on: 'armL', at: [0.95, -3, 0.9] },
  { n: 'cannon', share: 0.12, r: 1.05, on: 'armR', at: [-0.95, -3, 0.9] },
  { n: 'rocket', share: 0.11, r: 1.1, on: 'torso', at: [2.5, 4.7, 0] },
  { n: 'rocket', share: 0.11, r: 1.1, on: 'torso', at: [-2.5, 4.7, 0] },
  { n: 'knee', share: 0.1, r: 1.05, on: 'legL', at: [0, -2.6, 1.05] },
  { n: 'knee', share: 0.1, r: 1.05, on: 'legR', at: [0, -2.6, 1.05] },
  { n: 'core', share: 0.34, r: 1, on: 'torso', at: [0, 2.3, 1.65] },
];
export const CORE = 6;
export const GONE = { cannon: 'Cannon off', rocket: 'Rockets off', knee: 'Knee gone' };
// what only stops shots
export const ARMOUR: [group: string, middle: [number, number, number], radius: number][] = [
  ['torso', [0, 2.3, -0.35], 1.95],
  ['head', [0, 1, 0], 1.35],
  ['body', [0, 5.2, 0], 1.5],
  ['legL', [0, -3.7, 0], 0.9],
  ['legR', [0, -3.7, 0], 0.9],
];
export const C = {
  steel: '#6c5c93',
  dark: '#2d2247',
  light: '#9d8fc2',
  yel: '#ffcb1f',
  orange: '#ff8a1e',
  skin: '#f2b98a',
  red: '#ff3048',
  cyan: '#4be1ff',
  white: '#fff6e6',
  pink: '#ee2f78',
};

export let X = null,
  G = null,
  S = null,
  M = null,
  hud = null,
  flushT = 0;
export const setMState = (v: any) => (M = v);
export const setFlushT = (v: any) => (flushT = v);
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const setSState = (v: any) => (S = v);
export const setHud = (v: any) => (hud = v);
export const targets = [],
  parts = [],
  minis = [],
  atks = [],
  down = new Map(),
  pending = new Map(),
  T = V(),
  T2 = V(),
  A = V(),
  B = V(),
  botGo = V(),
  // for the options of puffs and crumbs made every frame (fx copies them)
  AT = V(),
  FLY = V();
// the height of the floor it all happens on. Careful: never a bare 0, on the space station the deck is at 5
export const floorOf = (spawns) => {
  const low = Math.min(...spawns.map((q) => q.y));
  return low >= 2 && isFinite(low) ? low : 0;
};
// Data from others as a number, with a default
export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
// The player with an id
export const P = (id) => G.players.get(id);
// without a place it is news for everybody, heard like my own
export const play = (n, p?) => G.audio?.play?.(n, p ? { p } : { own: true });
// Alive and not a dummy
export const standing = (p) => p.alive && !p.dummy;
// How many parts besides the core are off
export const broken = () => {
  let n = 0;
  for (let i = 0; i < CORE; i++) {
    if (S.f[i] <= 0) {
      n++;
    }
  }
  return n;
};
// 1 at the start, 2 angry (two parts off), 3 the core is open
export const phase = () => {
  if (broken() >= CORE) {
    return 3;
  }
  return broken() >= 2 ? 2 : 1;
};
// how fast it walks, and the wait between two attacks and two shots, by phase 1, 2, 3
export const WALK = [2.4, 3, 3.6],
  ATTACK_WAIT = [4.2, 3.4, 2.8],
  SHOT_WAIT = [3, 2.4, 2.4];
// What is left of the whole mech, 0 to 1
export const health = () => PARTS.reduce((s, q, i) => s + q.share * S.f[i], 0);
