// The goods and what the shop remembers. st.S is the books of the run: spent and own per player id, team counts, traps,
// big (no reload for a wave), kit (spare life), done (bots that have shopped). Written by books.ts, traps.ts (a decoy goes
// off) and restore/clear in shop.ts. st.at, st.slots: where the machine and the traps stand.
// Careful: anything new in st.S needs snapshot, restore and rename in shop.ts.
import * as THREE from 'three';
import { V } from '../../core.ts';
import { icon } from '../../icons.ts';

/** a spot on the ground with the way it faces */
export type Place = THREE.Vector3 & { yaw: number };
export const REACH = 3.4;
export const SHIELD = 80;
export const SHIELD_FOR = 90;
export const UP = V(0, 1, 0);
export const BANANA = icon('banana', '');
// c: base price, g: shelf, life: how many waves a trap lasts, team: one count for all, max: how often at most
// The places in this list go into the messages, so new goods go at the end
export const ITEMS = [
  { n: 'Ammo', t: 'No reload', d: 'No reloading for one wave', c: 2, g: 'me' },
  { n: 'Weapon', t: 'Random gun', d: 'A random special weapon', c: 6, g: 'up' },
  { n: 'Armour', t: 'Soaks hits', d: 'A shield that soaks up hits', c: 4, g: 'me' },
  { n: 'Repair', t: 'Fixes walls', d: 'Rebuilds broken walls', c: 2, g: 'trap', team: 1 },
  { n: 'Spikes', t: 'Poke them', d: 'Spike trap', c: 6, g: 'trap', team: 1, life: 3 },
  { n: 'Saws', t: 'Slice them', d: 'Spinning blades', c: 8, g: 'trap', team: 1, life: 3 },
  { n: 'Flames', t: 'Cook them', d: 'Sets them on fire', c: 10, g: 'trap', team: 1, life: 3 },
  { n: 'Turret', t: 'Auto gun', d: 'Shoots by itself', c: 14, g: 'trap', team: 1, life: 2 },
  { n: 'Medkit', t: 'Full health', d: 'Full health right now', c: 3, g: 'me' },
  { n: 'Revive', t: 'Get back up', d: 'Go down, stand up on your own', c: 6, g: 'me' },
  { n: 'Decoy', t: 'Dance, boom', d: 'Lures them in, then blows up', c: 6, g: 'trap', team: 1 },
  { n: 'Turbo', t: 'Mad turrets', d: 'Turrets shoot faster and farther', c: 10, g: 'up', team: 1, max: 2 },
  { n: 'Hot sauce', t: 'Hit harder', d: 'You do a fifth more damage', c: 8, g: 'up', max: 5 },
];
export const MEDKIT = 8;
export const KIT = 9;
export const DECOY = 10;
export const TURBO = 11;
export const SAUCE = 12;
export const TRAPS = [4, 5, 6, 7, DECOY];
// which good each kind of trap is
export const SHELVES = [
  ['me', 'Me'],
  ['up', 'Upgrades'],
  ['trap', 'Traps'],
];
export const FUSE = 12;
export const LURE = 20;
export let G;
export let api;
/** Empty books. */
export function fresh() {
  return { spent: {}, own: {}, team: ITEMS.map(() => 0), traps: [], big: {}, kit: {}, done: {} };
}
/** The world, short. */
export const W = () => G.world;
export const A = V();
export const B = V();

/** what more than one file of this part writes */
export const st = {
  map: null as any,
  from: null as any,
  // still: the keys were let go since it opened
  given: null as any,
  at: null as any,
  machine: null as any,
  post: null as any,
  slots: [] as any,
  boughtT: -9,
  S: fresh(),
  sel: 0,
};

/** set once from init(), every file of this part reads them */
export function bind(g0, api0) {
  G = g0;
  api = api0;
}
