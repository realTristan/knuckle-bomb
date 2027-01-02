// Every weapon skin there is. The place in this list is its number, which is saved and sent over the network,
// so new ones are added at the end.
import first from './first.js';
import a from './a.js';
import b from './b.js';
import c from './c.js';
import h from './h.js';
import i from './i.js';
import p from './p.js';
import q from './q.js';
import { FURS } from './furs.js';
import gearA from './a.gear.js';
import gearB from './b.gear.js';
import gearC from './c.gear.js';
import gearH from './h.gear.js';
import gearI from './i.gear.js';
import gearP from './p.gear.js';
import gearQ from './q.gear.js';
export const ALL = [...first, ...a, ...b, ...c, ...h, ...i, ...p, ...q];
// and everything toon.js can paint: after the skins come the patterns for monkes
export const PATTERNS = [...ALL, ...FURS];
// lists of small meshes that move around a gun, written by tools/gear.js. Each list has one file, fetched when somebody wears one of them
export const GEARS = [gearA, gearB, gearC, gearH, gearI, gearP, gearQ];
// a skin without a colour is only a name and a price so far, and nobody gets to see it
export const drawn = i => i === 0 || !!ALL[i]?.color;
// what can be worn, cheapest first, then the rank skins (tier 1 to 7) and those of a prestige (pres 1 to 10), which have no rank or price
const place = i => ALL[i].pres ? 2000 + ALL[i].pres : ALL[i].tier ? 1000 + ALL[i].tier : ALL[i].rank;
export const ORDER = ALL.map((_, i) => i).filter(i => drawn(i) && !ALL[i].mastery).sort((x, y) => place(x) - place(y) || x - y);
