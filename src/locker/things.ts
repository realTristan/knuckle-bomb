// The stage behind the locker panel: its state and its two things, the monke and the weapon. Read src/locker.ts first.
//
// ST (the stage) is written by the files in this folder. M is the monke, N the gun (both "things": a body that rests on a
// pedestal, can be spun, picked up, thrown, and flies home by itself). mode is
//   rest ... on its stand      held ... on the cursor (hands.ts)
//   fly .... thrown            back ... on the way home (motion.ts)
// Nothing here is sent or saved: it is a toy on the own screen.
//
// Careful: everything changed here must be put back by stop() in src/locker.ts, the stage is reused for the next visit.
import * as THREE from 'three';
import { G, V, rr } from '../core.ts';
import { calm } from '../comfort.ts';
import type { ShownGun, ShownMonke } from '../types/shop.ts';

export interface Thing {
  /** the outer group: place and squash */
  g: THREE.Group;
  /** how it is turned */
  turn: THREE.Group;
  /** recoil */
  body: THREE.Group;
  /** the shadow under it */
  blob: THREE.Mesh;
  mode: 'rest' | 'held' | 'fly' | 'back';
  p: THREE.Vector3;
  v: THREE.Vector3;
  /** spin in flight */
  w: THREE.Vector3;
  from: THREE.Vector3;
  home: THREE.Vector3;
  yaw: number;
  pitch: number;
  yawV: number;
  /** two springs: squash sideways (ax) and up and down (ay), with their speeds */
  ax: number;
  axv: number;
  ay: number;
  ayv: number;
  /** seconds in this mode, seconds lying still, seconds since you last touched it */
  t: number;
  still: number;
  idle: number;
  /** what the monke is doing and for how much longer */
  act: string;
  actT: number;
  bounces: number;
  kick: number;
  /** how far the shots have shoved it back */
  back: number;
  /** radius, half height, and whether it is the big one (the monke) */
  r: number;
  half: number;
  big: number;
  // only the monke:
  show?: ShownMonke;
  /** flash, seconds small, seconds falling up, how far upside down */
  white?: number;
  small?: number;
  up?: number;
  flip?: number;
}

export const ST = {
  M: null as Thing,
  N: null as Thing,
  scene: null as THREE.Scene,
  cam: null as THREE.PerspectiveCamera,
  /** the particles (toon.ts FX) and what is in them */
  fx: null as any,
  puffs: [] as any[],
  /** the weapon that really shoots, see src/locker.fire.ts */
  arm: null as any,
  /** the gun model now on the pedestal */
  gun: null as ShownGun,
  /** the element the stage is drawn behind and that takes the drags */
  el: null as HTMLElement,
  /** what the cursor holds, see hands.ts */
  grab: null as any,
  /** the knockout show that is playing, and the hit that will start one next frame (fire.ts) */
  ending: null as any,
  due: null as { x: number; z: number },
};
/** what the camera sees at the back of the stage: half width, half height, distance */
export const view = { hw: 4, hh: 0, top: 4, d: 10 };
/** where the stage is on the screen, in CSS pixels */
export const rect = { x: 0, y: 0, w: 1, h: 1 };
/** The Fire button: on while held, k how full it is (1 = full), shots counted for the tests, shown the last k painted. */
export const FIRE = { on: false, k: 1, shots: 0, t: 0, shown: -1 };

export const play = (n: string, o?) => G.audio?.play?.(n, o);
/** What the monke does for the next s seconds. */
export function act(k: string, s: number) {
  ST.M.act = k;
  ST.M.actT = s;
}
export const clampV = (v: THREE.Vector3, m: number) => v.clampLength(0, m);

/** A burst of white smoke, fewer on the calm setting. */
export function puff(p: THREE.Vector3, n: number, size: number, heat?: number) {
  if (calm) {
    n = Math.min(n, 2);
  }
  const puffs = ST.puffs;
  for (let i = 0; i < n && puffs.length < 60; i++) {
    puffs.push({
      p: p.clone(),
      v: V(rr(-3, 3), rr(0.5, 3), rr(-1, 2)),
      sz: size * rr(0.7, 1.2),
      s0: size,
      rot: rr(0, 6.28),
      seed: i % 4,
      age: 0,
      life: rr(0.35, 0.6),
      heat: heat || 0,
      h0: heat || 0,
      cl: '#ffffff',
      cd: '#b9a5e8',
      op: 0.9,
    });
  }
}
/** One coloured chip where a shot landed on the monke. */
export const cloud = (p: THREE.Vector3, v: THREE.Vector3, r: number, life: number, c: string, d: string) => {
  if (ST.puffs.length < 100) {
    ST.puffs.push({
      p: p.clone(),
      v: v.clone(),
      sz: r,
      s0: r,
      rot: rr(0, 6.28),
      seed: (Math.random() * 4) | 0,
      age: 0,
      life: Math.min(life, 0.6),
      heat: 0,
      h0: 0,
      cl: c,
      cd: d,
      op: 0.9,
      free: 1,
    });
  }
};
/** One frame of the smoke and chips. */
export function smoke(dt: number) {
  for (const p of ST.puffs) {
    p.life -= dt;
    p.age = Math.min(1, p.age + dt * 1.9);
    p.p.addScaledVector(p.v, dt);
    p.v.multiplyScalar(Math.exp(-dt * (p.free ? 1.2 : 4)));
    if (p.g) {
      p.v.y -= p.g * dt;
    }
    p.sz += dt * p.s0 * 0.8;
    p.heat = p.h0 * (1 - p.age);
  }
  ST.puffs = ST.puffs.filter((p) => p.life > 0);
}
