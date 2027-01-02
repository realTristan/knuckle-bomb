// Every message from another player is hostile until it has been through here.
// A rule returns a fresh, checked value, or undefined when the input is bad. Nothing from the wire is passed on by reference.
// Goes up by one with every change to what pages say to each other, or to the lists those numbers point into.
// Pages with different numbers do not play together: the joining one leaves and says who has to refresh
// Goes up by one with every change to what pages say to each other, or to the lists those numbers point into.
// Pages with different numbers do not play together: the joining one leaves and says who has to refresh
export const PROTOCOL = 25;

import { MATCH_EVENTS } from './schema/match.ts';
import { HORROR_EVENTS } from './schema/horror.ts';
import { ZOMBIE_EVENTS } from './schema/zombie.ts';

// one table of rules by event name. A new event goes into one of the three, and into schema/rooms.ts
export const EVENTS = { ...MATCH_EVENTS, ...HORROR_EVENTS, ...ZOMBIE_EVENTS };

export { WKEYS, MOVES, STATUS, id } from './schema/check.ts';
export * from './schema/rooms.ts';
export { CONTROL, STATE, LEVELS } from './schema/control.ts';
