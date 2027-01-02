// Monke ball: sizes, timings, the state (X = kit, S = balls, goals, my HUD) and scratch vectors shared by the ball files.
// Careful: the scratch vectors A, B, C, N, Q are used everywhere; copy before you keep one.
import * as THREE from 'three';
import { G, V } from '../../core.ts';

export const R = 2.5,
  WIDE = 12,
  HIGH = 7,
  DEEP = 3,
  WIN = 5,
  CHEER = 2.6,
  KICK = 1.4,
  ROOM = 15,
  SEND = 0.11,
  MOST = 38,
  STILL = 5;
export const GRAV = 21,
  BOUNCE = 0.68,
  LATE = 60,
  OVERTIME = 90,
  PUSH = 0.1;
// A finite number check for data from others
export const num = (x) => typeof x === 'number' && isFinite(x);
// A check that data from others is a point
export const is3 = (a) => Array.isArray(a) && a.length >= 3 && num(a[0]) && num(a[1]) && num(a[2]);
// Only the host may move balls and score
export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

export let X = null,
  S = null,
  view = null,
  goals = [],
  mid = V(),
  hooked = false,
  E = null,
  sign = null;
export const setView = (v: any) => (view = v);
export const setEState = (v: any) => (E = v);
export const setSign = (v: any) => (sign = v);
export const setXState = (v: any) => (X = v);
export const setSState = (v: any) => (S = v);
export const setGoals = (v: any) => (goals = v);
export const setMid = (v: any) => (mid = v);
export const setHooked = (v: any) => (hooked = v);
export const NONE = V(),
  A = V(),
  B = V(),
  C = V(),
  N = V(),
  Q = new THREE.Quaternion();
