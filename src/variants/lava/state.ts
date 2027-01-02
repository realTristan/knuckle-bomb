// Lava race: numbers and state. S = the match (rounds, who is out, who used the spare), tower = what is built.
// Careful: a new field in S goes into fresh(), and into snapshot()/restore() in ../lava.ts if a late joiner needs it.
import * as THREE from 'three';
import { G, V } from '../../core.ts';

export const ROUNDS = 3,
  CALM = 4,
  LONG = 110,
  PAUSE = 4.5,
  STEP = 2.2,
  RING = 6.6,
  DISC = 1.85,
  BACK = 9,
  FUSE = 0.8,
  LATE = 6,
  FAR = 11;
// A finite number check
export const num = (x) => typeof x === 'number' && isFinite(x);
// Only the host may run rounds
export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

export let X = null,
  S = null,
  tower = null,
  hooked = false,
  E = null,
  sign = null;
export const setTower = (v: any) => (tower = v);
export const setEState = (v: any) => (E = v);
export const setSign = (v: any) => (sign = v);
export const setXState = (v: any) => (X = v);
export const setSState = (v: any) => (S = v);
export const setHooked = (v: any) => (hooked = v);
export const FLAG_AT = new THREE.Vector3();
export const A = V(),
  B = V();
// A new match's state, used by start() and nothing else
export const fresh = () => ({
  round: 0,
  phase: 'wait',
  t0: 0,
  end: 0,
  extra: 0,
  sendT: 0,
  final: false,
  near: false,
  fxT: 0,
  beepT: 0,
  out: new Set(),
  used: new Set(),
  back: new Map(),
  wins: new Map(),
  best: new Map(),
});
