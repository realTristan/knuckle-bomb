// What every file of Zombies shares: the run itself (D, null in every other mode), the lists of zombies and the numbers
// of the rules. Who changes D: init of a run (setD, from clear in zombies.ts), director.ts (phases), damage.ts and
// deaths.ts (kills), downed.ts (down, lift, used), sync.ts (what the host sent). G is set once by bind() in init.
// Careful: BLEED and REACH exist a second time in hud.ts. LOW and EYE are eye heights set on players; whoever puts
// somebody down has to give EYE back (rise, onSpawn, restore).
import { V } from '../core.ts';

export const CROWD = 48; // most zombies at once, also what a state message holds
export const HORDE = 28; // how many are kept out while the ride of the way out is held
export const FIRST = 6; // seconds before the first wave
export const BREAK = 12; // seconds between waves
export const BACK = 18; // seconds until whoever bled out is back
export const MOST = 26; // zombies alive at once in a wave
export const FALLEN = 1.6; // seconds a dead one lies before it is removed
export const SEND = 0.125; // seconds between two states of the host
export const NEAR = 22; // how far from people zombies like to come out: not nearer than this
export const FAR = 40; // and not much further
export const BLEED = 25; // seconds down until out
export const LIFT = 3; // seconds to lift somebody
export const REACH = 2.2; // how near a helper has to stand
export const UP_HP = 40; // health after a lift
export const EYE = 2.3; // eye height standing
export const LOW = 0.9; // and lying down
export const PAYS = { zsplat: 1, zwave: 3, zchief: 8 }; // bananas
export const PER = 2; // splats for one banana
export const HARDEST = 1000; // most damage one hit may do
export const METER = 0.025; // banana meter per point of damage
export const SPENT = 3; // seconds down until out for somebody without a lift left
export const CHAIN = 2.5; // seconds between two kills to count as a streak
export const CALLS = { 3: 'Triple!', 5: 'Rampage!', 8: 'Massacre!', 12: 'Unstoppable!', 20: 'Monster!' };
export const PHASES = ['wait', 'break', 'wave', 'over'];
export const STATUS = ['ice', 'bubble', 'dance', 'shrink', 'burn', 'lift'];
export let G;
export let D = null;
export const list = [];
export const byId = new Map();
export const targets = [];
/** x if it is a finite number, else d. */
export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
/** Is a run of Zombies being played. */
export const on = () => !!D && G.mode == 'zombie';
/** Player by id. */
export const P = (id) => G.players.get(id);
/** Everybody but dummies. */
export const people = () => [...G.players.values()].filter((p) => !p.dummy);
/** Did this message come from who may say so. */
export const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);
/** May this page decide: host, settled, playing. */
export const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
/** Lying and waiting for a lift. */
export const isDown = (p) => !!D && p.id in D.down;
/** Alive and not down. */
export const standing = (p) => p.alive && !isDown(p);
/** The state of a new run. */
export const fresh = () => ({
  wave: 0,
  phase: 'wait',
  at: 0,
  until: 0,
  todo: 0,
  down: {},
  lift: {},
  used: {},
  splats: {},
  shots: [],
  waitT: 0,
  spawnT: 0,
});
export const A = V();

/** what more than one file of this part writes */
export const st = {
  next: 1,
  chain: 0,
  chainT: -9,
};

/** set once from init(), every file of this part reads them */
export function bind(g0) {
  G = g0;
}

/** a run begins (or another mode: null). Only clear() in zombies.ts calls it */
export const setD = (d) => {
  D = d;
};
