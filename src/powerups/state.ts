// What every part of the power ups needs: the numbers, the items lying about (items: slot -> {i, k, p, at, t}) and what a
// player currently has. p.up = { kind: end time }, p.soak = what the shield still takes.
// items is filled by onPow (grant.ts) from the host's 'pow' messages and by stand() in practice.
import { V, G } from '../core.ts';
import * as THREE from 'three';

// Power ups float about the map and work for a few seconds. The host says where they are and who got one ('pow').
// Everybody then runs the same clock: p.up = { kind: end time }, p.soak = what the shield still takes.
//
// Public (G.powers):
//   items -> Map slot -> { i, k, p, at }, there once G.time >= at       allowed() -> kinds the host may put down
//   has(p, kind)     hidden(p) -> nobody should aim at it from afar     haze(p) -> how much of the body to draw, 0..1
//   defend(target, by, dmg) -> [damage that gets through, shield left or undefined], for the owner of the target
export const SOAK = 80;

export const HEAL = 100;

export const RAGE = 1.4;

export const RAGE_TOP = 90; // rage alone never takes a full health player in one hit

export const MOST = 5;

export const BACK: [number, number] = [15, 25];

export const STAYS = 45;

export const REACH = 1.55;

const LOUD = 0.8;

export const items = new Map();

export const meshes = [];

export const A = V();

export const B = V();

export const X = new THREE.Matrix4();

export const Q = new THREE.Quaternion();

export const S = V();

export const P = (id) => G.players.get(id);

export const arr = (p) => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)];

// a match and Zombies hand them out the same way
export const shared = () => G.mode == 'match' || G.mode == 'zombie';

export const on = () => (shared() || G.mode == 'practice') && G.phase == 'play';

export const play = (n, o) => G.audio?.play?.(n, o);

export const has = (p, k) => p.up?.[k] > G.time;

// shooting gives it away for a moment
export const hidden = (p) => has(p, 'ghost') && !(G.time - p.loudT < LOUD);

export const haze = (p) => p.haze ?? 1;
