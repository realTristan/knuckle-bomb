// What the files of monkes/ share: G, the record of each player (M), the vectors reused every frame and tiny helpers.
// The scratch vectors (A B C Q E X) are valid only until the next function that uses them: never keep one.
import * as THREE from 'three';
import { V, PAL, FITS, CHARS, tallOf } from '../core.ts';
import type { Game } from '../types/game.ts';

// metres from the camera where a body is gone, and whole again
export const NEAR = 1.2,
  CLEAR = 1.65;
// snapshots: played back this late, guessed ahead at most this far, this many kept. Name tags at most
export const DELAY = 0.1,
  EXTRA = 0.15,
  KEEP = 24,
  MAX_TAG = 24;
export const colourOf = (p) => FITS[p?.look?.fit]?.[2].c || CHARS[p?.look?.char]?.[1] || PAL.pink;
export const TEAM = ['#2f8bff', '#ff8a1e'].map((c) => new THREE.Color(c));
export let G: Game;
export const useGame = (g: Game) => {
  G = g;
};
export const M = new Map(),
  near = [];
export const A = V(),
  B = V(),
  C = V(),
  camP = V(),
  camF = V();
export const Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  X = new THREE.Matrix4();
export const ICE = new THREE.Color('#8fe6ff'),
  HOT = new THREE.Color('#ff5a10'),
  WHITE = new THREE.Color('#ffffff');
export const play = (n, o) => G.audio?.play?.(n, o);
export const now = () => performance.now() / 1000;
export const on = (p, k) => p.st[k] > G.time;
// ---------- every frame ----------
export const topOf = (p) => tallOf(p.look);
