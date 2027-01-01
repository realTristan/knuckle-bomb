// Weapon upgrades: five for every gun, bought in order with bananas, the last two only from a certain rank on.
// Only my own guns have them: everybody works out their own shots, and bots have none.
import { G, GUNS } from './core.js';
import { MORE } from './guns/index.js';
import { RANKS } from './ranks.js';
import { UPS as COST, buy as pay, wallet } from './road.js';

export { COST };
export const RANK = [0, 0, 0, 3, 5], STEPS = COST.length;
// guns whose shots do not all go to the same spot
const WIDE = new Set('minigun shotgun sniper freeze bees rifle burst pistol duals smg smgs handcannon crossbow paintball confetti fireworks pizza hotwash gum'.split(' '));
const blasts = w => ['rpg', 'jam', 'disco'].includes(w) || !!MORE[w]?.boom && !MORE[w].melee;
const defs = () => G.weapons.defs;
const more = w => Math.max(1, Math.round(defs()[w].clip * .25));

// [kind, name, what it does], in the order you buy them
export function list(w) {
  const { clip } = defs()[w], n = clip > 1 && more(w);
  return [
    n ? ['clip', 'Big clip', clip >= 8 ? '25% more ammo' : n + (n > 1 ? ' more shots' : ' more shot')] : ['feet', 'Fast feet', 'Run 8% faster with it'],
    clip ? ['hands', 'Quick hands', 'Reloads 25% faster'] : ['quick', 'Quick hands', '15% faster attacks'],
    WIDE.has(w) ? ['aim', 'Steady aim', '30% tighter shots'] : ['knock', 'Hard knock', 'Pushes 30% harder'],
    ['hit', 'Hard hitter', '10% more damage'],
    ['over', 'Overdrive', blasts(w) ? 'Every 10th blast is bigger' : `Every 10th ${MORE[w]?.melee ? 'hit' : 'shot'} explodes`],
  ];
}
export const level = w => G.save.data.ups[w] | 0;
export const RANKED = i => (G.save.data.rank?.best | 0) >= RANK[i];
// why the next one can not be bought: 'done', 'rank', 'poor', or nothing
export function stop(w) {
  const i = level(w);
  return i >= STEPS ? 'done' : !RANKED(i) ? 'rank' : wallet() < COST[i] ? 'poor' : '';
}
export function buy(w) {
  if (!GUNS.includes(w) || stop(w)) return false;
  G.save.data.ups[w] = level(w) + 1;
  pay();
  return true;
}
export const rankName = i => RANKS[RANK[i]].name;

// ---------- in a fight
// a lobby can switch them off, a 1v1 with a stranger never has them, and the guns lying about in Horror are as they are
export const on = () => !G.horror?.on && G.net?.opts?.ups !== false;
// the locker shoots without a player in the game, so this asks for the id
const kinds = new Map();
function has(id, w, kind) {
  if (id !== G.me || !(G.save.data.ups[w] > 0) || !on()) return false;
  let l = kinds.get(w);
  if (!l) kinds.set(w, l = list(w).map(x => x[0]));
  const i = l.indexOf(kind);
  return i >= 0 && i < G.save.data.ups[w];
}
export const clipOf = (p, w = p.w) => defs()[w].clip + (has(p.id, w, 'clip') ? more(w) : 0);
export const relOf = (p, w = p.w) => defs()[w].rel * (has(p.id, w, 'hands') ? .75 : 1);
export const cdOf = (p, w = p.w) => has(p.id, w, 'quick') ? .85 : 1;
export const aimOf = p => has(p.id, p.w, 'aim') ? .7 : 1;
export const feetOf = p => has(p.id, p.w, 'feet') ? 1.08 : 1;
export const hitOf = (by, w) => has(by, w, 'hit') ? 1.1 : 1;
export const knockOf = (by, w) => has(by, w, 'knock') ? 1.3 : 1;

// overdrive: the tenth shot stays loaded until it lands
let n = 0, hot = null, hotT = 0;
export function shot(p, w) {
  if (!has(p.id, w, 'over')) return;
  if (++n >= 10) { n = 0; hot = w; hotT = G.time; }
}
// true once for each tenth shot. big: asked by the blast of the gun itself
export function spark(by, w, big) {
  if (hot !== w || by !== G.me || blasts(w) !== !!big) return false;
  hot = null;
  return G.time >= hotT && G.time - hotT < 8;
}
export const HURT = { base: 24, r: 2.6 };
export function clear() { n = 0; hot = null; }

// any save in, a good one out
export const clean = d => Object.fromEntries(GUNS.map(k => [k, Number.isInteger(d?.[k]) ? Math.max(0, Math.min(STEPS, d[k])) : 0]).filter(x => x[1]));
export const merge = (a, b) => { const c = clean(b); for (const k in c) a[k] = Math.max(a[k] | 0, c[k]); };
