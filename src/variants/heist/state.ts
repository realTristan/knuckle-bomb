// Banana heist: numbers, where the bases are, the two bananas (ban), the walls and the small helpers everybody needs.
// ban[t] belongs to team t; the host changes it and says so (`hb`), every page keeps it.
// Careful: module state survives a match. start() in ../heist.ts resets it; add new things there.
import * as THREE from 'three';
import { teamBanana } from '../../icons.ts';
import { V } from '../../core.ts';

export const WIN = 3,
  BASE = 4.6,
  TAKE = 1.9,
  HOME = 0,
  HELD = 1,
  DOWN = 2,
  BACK = 15,
  WALLS = 45,
  SLOW = 7.5;
// seconds a dropped banana flies before anybody can grab it
export const FLY = 0.7,
  SLAP = 40,
  SHOVE = 28;
// the vault: an L of three columns in every corner, two blocks high, so each side has a way in
export const COLS = [];
for (const x of [-1, 1]) {
  for (const z of [-1, 1]) {
    COLS.push([3 * x, 3 * z], [3 * x, 2 * z], [2 * x, 3 * z]);
  }
}
export const N = COLS.length * 2,
  HP = 4,
  FULL = 2 ** N - 1;
// Host: says how a wall looks now (`hw`)
export const tell = (t, mask) => X.send('hw', { i: t, v: [mask % 4096, Math.floor(mask / 4096)] }); // too wide for one number
export const INK = '#1c1230';
// The banana picture in a team colour
export const NANA = (c) => teamBanana(c);

export let X,
  G,
  hud = null,
  marks = null,
  made = null,
  clock = 0,
  slapT,
  fixT,
  fixed,
  wallT = 0,
  placed = false;
export const setMade = (v: any) => (made = v);
export const setWallT = (v: any) => (wallT = v);
export const setFixT = (v: any) => (fixT = v);
export const setHud = (v: any) => (hud = v);
export const setMarks = (v: any) => (marks = v);
export const setClock = (v: any) => (clock = v);
export const setXState = (v: any) => (X = v);
export const setGState = (v: any) => (G = v);
export const setSlapT = (v: any) => (slapT = v);
export const setFixed = (v: any) => (fixed = v);
export const setPlaced = (v: any) => (placed = v);
export let hinted = null,
  waveT = 0,
  sirenT = 0,
  trailT = 0,
  raidT = 0,
  lastMinute = false;
export const setSirenT = (v: any) => (sirenT = v);
export const setWaveT = (v: any) => (waveT = v);
export const setHinted = (v: any) => (hinted = v);
export const setTrailT = (v: any) => (trailT = v);
export const setRaidT = (v: any) => (raidT = v);
export const setLastMinute = (v: any) => (lastMinute = v);
export const base = [V(), V()];
export const ban = [0, 1].map(() => ({ s: HOME, id: null, p: V(), t: 0, air: 0 }));
export const wall = [0, 1].map(() => ({
  mask: FULL,
  hp: new Array(N).fill(HP),
  posts: new Array(N).fill(null),
  cells: [],
}));
export const SLAP_HINT = { act: 'fire', text: 'Slap' },
  WALL_HINT = { key: 'E', text: 'Build walls', short: 'Build', hold: true, f: 0 };
export const wants = new Map(); // what each bot was told last, one object each
export const held = new Map(); // what a carrier had in their hands
export const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  S = V(),
  T = V(),
  COL = new THREE.Color();

// Data from others as a number, 0 if broken
export const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);
// A check that data from others is a point
export const isPos = (a) => Array.isArray(a) && a.length == 3 && a.every((x) => typeof x === 'number' && isFinite(x));
// Distance on the ground, height left out
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// a tall can, so that jumping or jetting over a place still counts
export const near = (p, q, r, up = 3) => flat(p, q) < r && p.y - q.y > -3 && p.y - q.y < up;
// which banana p carries: 0 or 1, -1 for none
export const carried = (p) => [0, 1].find((t) => ban[t].s == HELD && ban[t].id === p.id) ?? -1;
