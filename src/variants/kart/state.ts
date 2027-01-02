// Kart chaos: numbers, item names and the shared state. S = this race (track, cars, progress, items), hud = my box.
// Careful: S is made in start() (race.ts) and dropped in stop(); G.surface is set while a race runs and must be deleted.
import * as THREE from 'three';
import { V } from '../../core.ts';

export const PI = Math.PI,
  TAU = PI * 2,
  LAPS = 4,
  WIDE = 5.5,
  GO = 5,
  BACK = 2,
  CAR = 40,
  CP = 10,
  CELL = 6;
export const PRIZE = [60, 45, 35, 25, 20, 15, 10, 10],
  LAP_PAY = 5,
  WAIT = 12,
  PARTY = 3.5,
  BOXBACK = 3;
// metres a second, and what pulls a kart down
export const TOP = 27,
  BOOST = 41,
  GRAV = 27,
  RAIL = WIDE - 0.9,
  WARN = 3.5;
export const ITEMS = ['boost', 'rocket', 'peel', 'blast'],
  ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
export const NAMES = { boost: 'Turbo', rocket: 'Rocket', peel: 'Banana peel', blast: 'Shockwave' };
export const DOES = {
  boost: 'turbo boost',
  rocket: 'rocket the one ahead',
  peel: 'drop a peel behind',
  blast: 'blast karts near you',
};
export const HANDS = { easy: 0.9, medium: 0.96, hard: 1 };

export let X = null,
  G = null,
  S = null,
  hud = null;
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const setSState = (v: any) => (S = v);
export const setHud = (v: any) => (hud = v);
export const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  A = V(),
  B = V(),
  C = V(),
  ONE = V(1, 1, 1),
  NONE = V(),
  COL = new THREE.Color();
// Data from others as a number
export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
// The player with an id
export const P = (id) => G.players.get(id);
// An angle kept within half a turn
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// The buggy of a racer, if it has one
export const car = (id) => {
  const k = S.car.get(id);
  return k == null ? null : G.vehicles.list.find((v) => v.i == CAR + k) || null;
};
// A sound at a place
export const play = (n, p) => G.audio?.play?.(n, { p });
