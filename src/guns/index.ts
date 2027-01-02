// All weapon packs in one list, with the numbers that follow from others worked out once.
// Imported by weapons/defs (numbers), pulls (fire), the view, the shots and the bots. AIM and LEAN are the two usual zooms.
// Careful: a pack must be added to MORE here, and packs merged after j and i override same keys.
import { WEAPONS, pick } from '../core.ts';
import a from './a.ts';
import b from './b.ts';
import c from './c.ts';
import d from './d.ts';
import e from './e.ts';
import f from './f.ts';
import g from './g.ts';
import h from './h.ts';
import j from './j.ts';
import packI from './i.ts';

export const MORE = { ...a, ...b, ...c, ...d, ...e, ...f, ...g, ...h };
// zoom: fov = how many times bigger things look, spread = what is left of it, move = walking speed
export const AIM = { fov: 1.35, spread: 0.55, move: 0.8 },
  LEAN = { fov: 1.15, move: 0.9 };
Object.assign(MORE, j);
Object.assign(MORE, packI);
for (const k in MORE) {
  const D = MORE[k],
    [n, gap] = D.burst || [1, 0],
    wait = D.charge ? 0.05 : 0;
  // one is enough for a gun that only swings, grabs or places
  D.look ||= {};
  D.hold ||= {};
  D.bot ||= {};
  D.batch ??= D.cd < 0.1;
  // shots a second with the trigger worked as fast as it goes
  D.rate = n / ((n - 1) * gap + Math.min(D.cd, D.tap || 9) + wait);
  // the bonus for hitting somebody in a bubble is smaller for quick guns, or it would pop them in no time
  D.quick ??= D.rate > 6;
  // the most one shot can do to one player with that bonus or the one for frozen ones. A push counts like harm
  D.most = Math.ceil(Math.max(D.hit * 1.5, D.hit + (D.quick ? 12 : 35), D.push || 0)) + 1;
  D.zoom ||= D.melee || D.look.held ? LEAN : AIM;
}
const LIST = Object.keys(MORE).filter((k) => !WEAPONS[k]?.power);
// Every gun is a file of its own. So bots and crates do not ask for all of them, a match has a few on offer
let offer = [];
export const specials = () => offer;
export function newSpecials(n = 5) {
  const all = LIST.filter((k) => MORE[k].crate !== false);
  offer = [];
  while (all.length && offer.length < n) {
    offer.push(...all.splice(all.indexOf(pick(all)), 1));
  }
  return offer;
}
newSpecials();
