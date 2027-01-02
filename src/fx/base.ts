// Sizes of the pools, shared scratch vectors, cached colours, and how many particles an effect deserves (budget, some)
// plus after(t, f), a delayed call that keeps the skin's colours.

import * as THREE from 'three';
import { G, V, PAL, lerp, rr } from '../core.ts';
import { dyeing } from '../skins/ammo.ts';
import { later, soft } from '../fx.ts';
import { fx } from './effects.ts';

// Every effect in the game lives in a handful of fixed size pools: soft cartoon puffs, cubes, sparks,
// bananas, rings, splats and muzzle stars. Each pool is one draw call and is hidden when empty.
// While a gun with a skin is at work its colours are mixed in with dyed(), and its own bits and bullets join, see skins/ammo.js.
export const TAU = Math.PI * 2,
  INK = '#231a3a',
  YEL = PAL.yel;
export const CAP = {
  soft: 480,
  cubes: 420,
  sparks: 400,
  bans: 90,
  rings: 18,
  splats: 18,
  stars: 14,
  pieces: 320,
  pops: 24,
};
export const UP = V(0, 1, 0),
  Z = V(0, 0, 1);
export const A = V(),
  B = V(),
  D = V(),
  camP = V(),
  camF = V(0, 0, -1);
export const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  M = new THREE.Matrix4();
/** Plays a sound when audio is there. */
export const SOUND = (name, o) => G.audio?.play?.(name, o);
/** Floor under a point, 0 when there is no map. */
export const floorAt = (x, z, y) => {
  const g = G.world?.ground?.(x, z, y);
  return Number.isFinite(g) ? g : 0;
};

// ---------- colours, parsed once
const colours = new Map(),
  lights = new Map();
/** A colour parsed once, linear and sRGB. */
export function col(c) {
  if (c?.isColor) {
    c = c.getHex();
  }
  let k = colours.get(c);
  if (!k) {
    if (colours.size > 600) {
      colours.clear();
    }
    const l = new THREE.Color(c),
      s = l.clone().convertLinearToSRGB();
    colours.set(c, (k = { l, s }));
  }
  return k;
}
/** The same colour, paler. */
export function lighter(c) {
  const key = c?.isColor ? c.getHex() : c;
  let k = lights.get(key);
  if (!k) {
    lights.set(key, (k = '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.45).getHexString()));
  }
  return k;
}
/** A random unit direction, not below lowY. */
export function rndDir(out, lowY = -1) {
  do {
    out.set(rr(-1, 1), rr(lowY, 1), rr(-1, 1));
  } while (out.lengthSq() < 0.01);
  return out.normalize();
}
// upload only the part of an instance buffer that is in use
export function upload(a, n) {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * a.itemSize);
  a.needsUpdate = true;
}

// how many particles an effect at p deserves: fewer when slow, far, behind you or crowded
export function budget(p) {
  const d = camP.distanceTo(p);
  let f = d < 22 ? 1 : lerp(1, 0.4, Math.min(1, (d - 22) / 45));
  if (d > 9 && A.copy(p).sub(camP).dot(camF) < -2) {
    f *= 0.5;
  }
  if (soft.live > CAP.soft * 0.6) {
    f *= 0.65;
  }
  return f * (0.4 + 0.6 * fx.q);
}
/** How many of n particles at budget f. */
export const some = (n, f, least = 1) => Math.max(least, Math.round(n * f));
/** Runs f in t seconds, with the skin colours of now. */
export const after = (t, f) => {
  if (later.length < 60) {
    later.push({ t, f, d: dyeing() });
  }
};
