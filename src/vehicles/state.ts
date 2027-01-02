// What the vehicle files share.
//   list    every vehicle of this match (index i is its id in messages)
//   shells  flying shells, bombs and missiles (reused)      orders  what bots ask their vehicle to do
//   S.W     the ground they drive on (a variant may lay its own)   S.now  seconds since the page started
//   S.mode  the mode of the last reset                             S.broke  blocks broken by the last smash
//   cam     the chase camera's memory
// The vectors a1..a4, fwd, side are scratch space: calls overwrite each other's, so never keep one across a call.
import type { World } from '../types/body.ts';
import { V, G } from '../core.ts';
import * as THREE from 'three';
import type { VehMsg } from '../types/body.ts';
import { FLAT } from './kinds.ts';

/** Module variables that more than one file assigns. Read and write them through S. */
export const S = {
  W: FLAT as World,
  mode: 'menu' as string,
  now: 0 as number,
  broke: 0 as number,
};

export const list = [];

export const shells = [];

export const orders = new Map();

export const a1 = V();

export const a2 = V();

export const a3 = V();

export const a4 = V();

export const fwd = V();

export const side = V();

export const camAt = V();

export const Z = V(0, 0, 1);

export const q1 = new THREE.Quaternion();

export const e1 = new THREE.Euler(0, 0, 0, 'YXZ');

/** Player by id. */
export const P = (id) => G.players.get(id);

/** Move x towards `to`, the same at any frame rate. */
export const ease = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));

/** Shortest way round from angle a to b. */
export const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** The flat unit vector of a yaw, written to out. */
export const ahead = (yaw, out) => out.set(-Math.sin(yaw), 0, -Math.cos(yaw));

/** A sound at a place. */
export const play = (n, p, vol = 1, pitch = 1) => G.audio?.play?.(n, { p, vol, pitch });

// guns and engines: loud and close for whoever drives
export const sound = (n, v, by, vol = 1, pitch = 1) => G.audio?.play?.(n, { p: v.p, vol, pitch, own: by == G.me });

/** Does this screen move it: the driver's owner, or the host when empty. */
export const simulates = (v) => (v.driver ? G.mine(P(v.driver)) : G.isHost);

/** The vehicle this player drives, or null. */
export const of = (id) => {
  for (const v of list) {
    if (v.driver === id && id != null) {
      return v;
    }
  }
  return null;
};

/** Send one 'veh' message about v. */
export const say = (k: string, v, d: Partial<VehMsg> = {}) => G.send('veh', { i: v.i, k, ...d });

// ---------- wheels and tracks ----------
export const at = (v, f, s, out) => out.set(v.p.x + fwd.x * f + side.x * s, v.p.y, v.p.z + fwd.z * f + side.z * s);

/** Half width of the map, a little inside. */
export const edgeX = () => (S.W.map?.bx ?? 36) - 1;

/** Half depth of the map, a little inside. */
export const edgeZ = () => (S.W.map?.bz ?? 36) - 1;

export const zero = V();

// ---------- chase camera ----------
export const cam = { on: false, d: 8, far: 9, h: 5, lift: 0, hold: 0, quiet: 0, fov: 0, p: V(), inT: 0 };
