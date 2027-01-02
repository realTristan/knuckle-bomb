// Prop hide: numbers, names of things, the state. S = the match, world = the things on the map, E = my box.
// Hiders are the ids in S.hide until they are in S.out.
// Careful: a new map thing needs a name in NAMES; things without one can not be copied.
import * as THREE from 'three';
import { KINDS } from '../../world/props.ts';
import { G, V } from '../../core.ts';

export const ROUNDS = 4,
  HIDE = 12,
  HUNT = 75,
  PAUSE = 5,
  CHANGES = 3,
  SEATS = 8,
  HARM = 7;
export const WHISTLE = 13,
  RUSH = 20,
  RUSH_WHISTLE = 6;
// seconds before a taunt, a blast and a boo are ready again, and how far the last two reach
export const TAUNT_EVERY = 6,
  BLAST_EVERY = 7,
  BOO_EVERY = 16,
  BLAST_R = 9,
  BOO_R = 10;
// how long a hunter who blew up stays away, and what a find gives back
export const DAZE = 4.4,
  HEAL = 35,
  LAST_PACE = 1.45,
  NEAR = 14;
export const NOISES = ['chicken', 'duck', 'cuckoo', 'honk', 'pistol', 'boing', 'yell'];
export const ALWAYS = ['crate', 'barrel', 'cone', 'trash'],
  FROM_MAP = ['gas', 'hydrant', 'vend', 'pump', 'bell', 'ball', 'tire'];
export const NAMES = {
  crate: 'Crate',
  barrel: 'Barrel',
  cone: 'Cone',
  trash: 'Bin',
  gas: 'Gas bottle',
  hydrant: 'Hydrant',
  vend: 'Machine',
  pump: 'Pump',
  bell: 'Bell',
  ball: 'Ball',
  tire: 'Tyres',
};
// How big a thing of a kind is
export const SIZE = (k) => (k == 'crate' ? { w: 1.2, h: 1.25 } : KINDS[k]);
// A finite number check
export const num = (x) => typeof x === 'number' && isFinite(x);
// Only the host may run rounds
export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;

export let X = null,
  S = null,
  world = null,
  hooked = false,
  E = null,
  blind = null,
  snapT = 0;
export const setWorld = (v: any) => (world = v);
export const setSnapT = (v: any) => (snapT = v);
export const setHooked = (v: any) => (hooked = v);
export const setBlind = (v: any) => (blind = v);
export const setEState = (v: any) => (E = v);
export const setXState = (v: any) => (X = v);
export const setSState = (v: any) => (S = v);
export const EYE = V(),
  AIM = V(),
  used = new Set();
export const A = V(),
  B = V(),
  C = V(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  R = new THREE.Quaternion(),
  UP = V(0, 1, 0),
  FWD = V(0, 0, 1),
  ONE = V(1, 1, 1);
// hide: who started the round as a thing, out: which of them are found. cool, back, hop: times by player
export const fresh = () => ({
  round: 0,
  phase: 'wait',
  until: 0,
  hide: [],
  out: new Set(),
  forms: new Map(),
  wins: new Map(),
  last: null,
  rushed: false,
  anchor: new Map(),
  heard: new Map(),
  beat: new Map(),
  hurt: new Map(),
  shown: new Map(),
  cool: new Map(),
  back: new Map(),
  hop: new Map(),
  oops: new Map(),
});

// Still a thing this round
export const hider = (p) => !!S && S.hide.includes(p.id) && !S.out.has(p.id);
// The hunt is on
export const hunting = () => S?.phase == 'hunt';
// A point as short numbers for a message
export const spin = (p) => p.map((x) => +x.toFixed(2));
// Taunt or boo is off cooldown
export const ready = (id) => G.time >= (S.cool.get(id) ?? 0);
