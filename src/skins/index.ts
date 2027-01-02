// Every weapon skin there is. The place in this list is its number, which is saved and sent over the network,
// so new ones are added at the end.
import type { Skin } from '../types/arms.ts';
import first from './first.ts';
import a from './a.ts';
import b from './b.ts';
import c from './c.ts';
import h from './h.ts';
import i from './i.ts';
import p from './p.ts';
import q from './q.ts';
import r from './r.ts';
import s from './s.ts';
import { FURS } from './furs.ts';
import gearA from './a.gear.js';
import gearB from './b.gear.js';
import gearC from './c.gear.js';
import gearH from './h.gear.js';
import gearI from './i.gear.js';
import gearP from './p.gear.js';
import gearQ from './q.gear.js';
import gearR from './r.gear.js';
import gearS from './s.gear.js';
export const ALL: Skin[] = [...first, ...a, ...b, ...c, ...h, ...i, ...p, ...q, ...r, ...s];
// and everything toon.js can paint: after the skins come the patterns for monkes
export const PATTERNS = [...ALL, ...FURS];
// lists of small meshes that move around a gun, written by tools/gear.js. Each list has one file, fetched when somebody wears one of them
export const GEARS = [gearA, gearB, gearC, gearH, gearI, gearP, gearQ, gearR, gearS];
// a skin without a colour is only a name and a price so far, and nobody gets to see it
export const drawn = (i) => i === 0 || !!ALL[i]?.color;
// what can be worn, cheapest first, then the rank skins (tier 1 to 7) and those of a prestige (pres 1 to 10) and the ones to win (won, src/trophies.ts), which have no rank or price
const place = (i) => {
  if (ALL[i].beta) {
    return 5000;
  } else if (ALL[i].cre) {
    return 4000 + ALL[i].cre;
  } else if (ALL[i].won) {
    return 3000 + ALL[i].won;
  } else if (ALL[i].pres) {
    return 2000 + ALL[i].pres;
  } else if (ALL[i].tier) {
    return 1000 + ALL[i].tier;
  } else {
    return ALL[i].rank;
  }
};
export const ORDER = ALL.map((_, i) => i)
  .filter((i) => drawn(i) && !ALL[i].mastery)
  .sort((x, y) => place(x) - place(y) || x - y);
