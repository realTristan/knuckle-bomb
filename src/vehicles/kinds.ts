// The numbers of every kind of vehicle, and other plain tables. Adding a kind also means: a model (build.ts), how it moves
// (frame.ts step), its words (WHAT), its colour, the touch buttons (input/touch-buttons.ts) and its sounds ride_<kind>.
import { V } from '../core.ts';
import type { World } from '../types/body.ts';

export const PI = Math.PI;

export const TAU = PI * 2;

export const RESPAWN = 20;

export const AWAY = 30;

export const REACH = 4.6;

export const RATE = 1 / 12;

export const FADE = 45;

// armor: how much of each hit still reaches the rider. size: mesh scale. len, rad: two upright cylinders at +-len. seat: where the rider's feet go, in metres
/** Health, size, speed, seat and camera of every kind. armor: share of each hit that reaches the rider. */
export const KINDS = {
  buggy: {
    hp: 260,
    size: 1.25,
    r: 2.2,
    h: 3.5,
    len: 1.3,
    rad: 1.5,
    seat: [0, 0.6, -0.55],
    cam: [9.5, 5],
    armor: 0.45,
    top: 23,
    boost: 36,
    back: 10,
    acc: 24,
    turn: 2.5,
    grip: 7,
    drift: 1.5,
  },
  tank: {
    hp: 650,
    size: 1.1,
    r: 2.5,
    h: 3.2,
    len: 0.9,
    rad: 2,
    seat: [0, 1.5, -0.8],
    cam: [11, 5.6],
    armor: 0.08,
    top: 10,
    boost: 10,
    back: 7,
    acc: 16,
    turn: 1.7,
    grip: 12,
    drift: 12,
  },
  chopper: {
    hp: 300,
    size: 1.2,
    r: 2.3,
    h: 3.6,
    len: 0,
    rad: 1.9,
    seat: [0, 0.5, 0.3],
    cam: [13, 5],
    armor: 0.15,
    hide: true,
    top: 21,
    rise: 11,
    acc: 2.6,
    ceil: 46,
  },
  // it knows only the water: m.sea of the map, and every block that stands in it is a wall
  boat: {
    hp: 280,
    size: 1,
    r: 2,
    h: 3.3,
    len: 1.45,
    rad: 1.15,
    seat: [0, 0.42, -0.75],
    cam: [9.5, 4.8],
    armor: 0.4,
    top: 21,
    boost: 33,
    back: 8,
    acc: 20,
    turn: 2.3,
    grip: 2.6,
    drift: 0.9,
  },
  // dropped by a streak item: fists that blow up, a swarm of missiles, a dash through walls and jets. Gone for good when it breaks (once)
  mech: {
    hp: 900,
    size: 1,
    r: 2.4,
    h: 6.8,
    len: 0,
    rad: 1.7,
    seat: [0, 3.5, 0.2],
    cam: [13, 8],
    armor: 0.15,
    hide: true,
    top: 14,
    acc: 9,
    once: true,
  },
};

// used when the map names no spots
export const SPOTS = { buggy: V(-12, 0, 26), tank: V(13, 0, 4), chopper: V(27, 0, 27) };

// stand in until the world module is there
export const FLAT: World = {
  pads: [],
  ground: () => 0,
  float: () => 0,
  solid: (x, y) => y < 0,
  collide: () => ({ ground: false, wallN: null, ceil: false }),
  ray: (o, d, max) =>
    d.y < 0 && -o.y / d.y <= max ? { t: -o.y / d.y, n: V(0, 1, 0), p: o.clone().addScaledVector(d, -o.y / d.y) } : null,
};

// for the line near it: what it is and does, why not, or when it is back. key '': fingers see it too, and no key is shown
export const WHAT = {
  buggy: 'Buggy: drive and shoot',
  tank: 'Tank: fire big shells',
  chopper: 'Chopper: fly and bomb',
  boat: 'Boat: drive and shoot',
  mech: 'Mech: smash and missiles',
};

/** The kind with a capital letter. */
export const title = (k) => k[0].toUpperCase() + k.slice(1);

export const COLOUR = { mech: '#ffb01f', boat: '#ff5a3c', buggy: '#ff8a1e', tank: '#ee2f78', chopper: '#23a99b' };

// ---------- guns ----------
export const MG = { buggy: [0.1, 7], chopper: [0.062, 5.1], boat: [0.13, 10] };

export const SHELL_G = 14;
