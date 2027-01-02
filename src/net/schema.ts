// The shape of every message between pages, the front door of src/net/schema/.
// A rule gives a fresh, checked value or undefined. Nothing from the wire is passed on by reference.

export const PROTOCOL = 26;

import { MATCH_EVENTS } from './schema/match.ts';
import { HORROR_EVENTS } from './schema/horror.ts';
import { ZOMBIE_EVENTS } from './schema/zombie.ts';

// one table of rules by event name. A new event goes into one of the three, and into schema/rooms.ts
export const EVENTS = { ...MATCH_EVENTS, ...HORROR_EVENTS, ...ZOMBIE_EVENTS };

export { WKEYS, MOVES, STATUS, id } from './schema/check.ts';
export * from './schema/rooms.ts';
export { CONTROL, STATE, LEVELS } from './schema/control.ts';
