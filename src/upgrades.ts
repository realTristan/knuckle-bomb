// Weapon upgrades: five steps for every gun, bought in order with bananas, the last two only from a certain rank on.
// Each step is one of two, so two of the same gun can differ. Changing your mind later costs half.
// save.ups[gun] = one number for each step bought: 0 or 1 is which of the two, plus 2 for every time you changed it.
// Only my own guns have them: everybody works out their own shots, and bots have none.
import { G, GUNS } from './core.ts';
import { MORE } from './guns/index.ts';
import { RANKS } from './ranks.ts';
import { UPS as COST, buy as pay, wallet } from './road.ts';

export { COST };
export const RANK = [0, 0, 0, 3, 5],
  STEPS = COST.length;
// guns whose shots do not all go to the same spot
const WIDE = new Set(
  'minigun shotgun sniper freeze bees rifle burst pistol duals smg smgs handcannon crossbow paintball confetti fireworks pizza hotwash gum'.split(
    ' ',
  ),
);
const boomy = (w) => ['rpg', 'jam', 'disco'].includes(w) || !!MORE[w]?.boom;
// a swung thing with a bang has one that hurts nobody by itself, so no wider blast for it
const blasts = (w) => boomy(w) && !MORE[w]?.melee;
// where a step of the usual list would do nothing: the pull is the wait, a beam does not push, a thrown thing comes back on its own
const OWN = {
  bow: ['clip hands', 'knock draw', 'feet fuel', 'hit tough', 'over rush'],
  railgun: ['clip hands', 'knock draw', 'feet fuel', 'hit tough', 'over rush'],
  laser: ['clip hands', 'quick mend', 'feet fuel', 'hit tough', 'over rush'],
  boomerang: ['feet fuel', 'knock draw', 'hit tough', 'mend rush', 'over knock'],
};
const defs = () => G.weapons.defs;
const more = (w) => Math.max(1, Math.round(defs()[w].clip * 0.25));

// the two of every step, [kind, name, what it does]
export function list(w) {
  const { clip } = defs()[w],
    n = clip > 1 && more(w),
    boom = blasts(w),
    melee = !!MORE[w]?.melee;
  const O = {
    clip: ['Big clip', clip >= 8 ? '25% more ammo' : n + (n > 1 ? ' more shots' : ' more shot')],
    hands: ['Quick hands', 'Reloads 25% faster'],
    quick: [melee ? 'Fast swings' : 'Fast trigger', '15% faster attacks'],
    aim: ['Steady aim', '30% tighter shots'],
    knock: ['Hard knock', 'Pushes 30% harder'],
    splash: ['Wide splash', '15% bigger blast'],
    hit: ['Hard hitter', '10% more damage'],
    tough: ['Thick skin', '8% less harm while held'],
    feet: ['Fast feet', 'Run 8% faster while held'],
    fuel: ['Big tank', '20% more jetpack while held'],
    mend: ['Vampire', 'Kills heal 20'],
    draw: ['Quick draw', 'Ready at once'],
    over: ['Boom shot', blasts(w) ? 'Every 10th blast bigger' : `Every 10th ${melee ? 'hit' : 'shot'} explodes`],
    rush: ['Rush', 'Kills speed you up'],
  };
  // which two a step offers depends on what the weapon can use
  const single = () => [
    clip ? 'hands feet' : 'quick feet',
    boom ? 'knock splash' : 'knock fuel',
    clip ? 'quick fuel' : 'hit tough',
    clip ? 'hit tough' : 'mend draw',
    'over rush',
  ];
  const usual = () => {
    if (boom) {
      return ['clip hands', 'knock splash', 'quick feet', 'hit tough', 'over rush'];
    }
    return WIDE.has(w)
      ? ['clip hands', 'aim quick', 'knock feet', 'hit tough', 'over rush']
      : ['clip hands', 'knock quick', 'feet fuel', 'hit tough', 'over rush'];
  };
  const steps = clip > 1 ? usual() : single();
  return (MORE[w]?.ups || OWN[w] || steps).map((s) => s.split(' ').map((k) => [k, ...O[k]]));
}
export const level = (w) => G.save.data.ups[w]?.length | 0;
// which of the two is on, for a step you have
export const pickOf = (w, i) => (G.save.data.ups[w]?.[i] | 0) & 1;
export const RANKED = (i) => (G.save.data.rank?.best | 0) >= RANK[i];
export const swapCost = (i) => COST[i] / 2;
// why the next one can not be bought: 'done', 'rank', 'poor', or nothing
export function stop(w) {
  const i = level(w);
  if (i >= STEPS) {
    return 'done';
  }
  if (!RANKED(i)) {
    return 'rank';
  }
  return wallet() < COST[i] ? 'poor' : '';
}
export function buy(w, pick = 0) {
  if (!GUNS.includes(w) || stop(w)) {
    return false;
  }
  (G.save.data.ups[w] ||= []).push(pick & 1);
  pay();
  return true;
}
// the other one of a step you have
export function swap(w, i) {
  if (!(i >= 0 && i < level(w)) || wallet() < swapCost(i)) {
    return false;
  }
  const v = G.save.data.ups[w][i];
  G.save.data.ups[w][i] = ((v >> 1) + 1) * 2 + ((v & 1) ^ 1);
  pay();
  return true;
}
export const rankName = (i) => RANKS[RANK[i]].name;

// ---------- in a fight
// a lobby can switch them off, a 1v1 with a stranger never has them, and the guns lying about in Horror are as they are
export const on = () => !G.horror?.on && G.net?.opts?.ups !== false;
// the locker shoots without a player in the game, so this asks for the id
const kinds = new Map();
function has(id, w, kind) {
  if (id !== G.me) {
    return false;
  }
  const mine = G.save.data.ups[w];
  if (!mine?.length || !on()) {
    return false;
  }
  let l = kinds.get(w);
  if (!l) {
    kinds.set(w, (l = list(w).map((s) => s.map((x) => x[0]))));
  }
  for (let i = 0; i < mine.length; i++) {
    if (l[i][mine[i] & 1] === kind) {
      return true;
    }
  }
  return false;
}
export const clipOf = (p, w = p.w) => defs()[w].clip + (has(p.id, w, 'clip') ? more(w) : 0);
export const relOf = (p, w = p.w) => defs()[w].rel * (has(p.id, w, 'hands') ? 0.75 : 1);
export const cdOf = (p, w = p.w) => (has(p.id, w, 'quick') ? 0.85 : 1);
export const aimOf = (p) => (has(p.id, p.w, 'aim') ? 0.7 : 1);
export const feetOf = (p) =>
  (p.st?.shrink > G.time ? 1.35 : 1) *
  (has(p.id, p.w, 'feet') ? 1.08 : 1) *
  (p.id === G.me && G.time < rushT && on() ? 1.15 : 1);
export const hitOf = (by, w) => (has(by, w, 'hit') ? 1.1 : 1);
export const knockOf = (by, w) => (has(by, w, 'knock') ? 1.3 : 1);
export const splashOf = (by, w) => (has(by, w, 'splash') ? 1.15 : 1);
export const toughOf = (p) => (has(p.id, p.w, 'tough') ? 0.92 : 1);
export const fuelOf = (p) => (has(p.id, p.w, 'fuel') ? 1.2 : 1);
export const drawn = (p) => has(p.id, p.w, 'draw');

// what a splat gives back
let rushT = 0;
function splatted(d) {
  if (d.by !== G.me || d.id === G.me) {
    return;
  }
  if (has(G.me, d.w, 'rush')) {
    rushT = G.time + 3;
  }
  const me = G.self();
  if (me?.alive && has(G.me, d.w, 'mend') && !G.zombies?.hardcore) {
    me.hp = Math.min(me.maxHp, me.hp + 20);
  }
}
G.on('die', splatted);
G.on('zdie', splatted);

// overdrive: the tenth shot stays loaded until it lands. Careful: counted for each gun on its own, one count for all
// once let one gun charge another
const shots = new Map(),
  hot = new Map(); // gun -> when it was charged
export function shot(p, w) {
  if (!has(p.id, w, 'over')) {
    return;
  }
  const n = (shots.get(w) | 0) + 1;
  shots.set(w, n % 10);
  if (n == 10) {
    hot.set(w, G.time);
  }
}
// true once for each tenth shot. big: asked by the blast of the gun itself
export function spark(by, w, big?) {
  const t = hot.get(w);
  if (t === undefined || by !== G.me || blasts(w) !== !!big) {
    return false;
  }
  hot.delete(w);
  return G.time >= t && G.time - t < 8;
}
export const HURT = { base: 24, r: 2.6 };
export function clear() {
  rushT = 0;
  shots.clear();
  hot.clear();
}

// any save in, a good one out
export const clean = (d) =>
  Object.fromEntries(
    GUNS.filter((k) => Array.isArray(d?.[k]) && d[k].length).map((k) => [
      k,
      d[k].slice(0, STEPS).map((v) => (Number.isInteger(v) && v >= 0 && v < 400 ? v : 0)),
    ]),
  );
// another tab: what is bought stays, and of two choices the one changed more often is the newer
export function merge(a, b) {
  const c = clean(b);
  for (const k in c) {
    const m = a[k] || [];
    a[k] = Array.from({ length: Math.max(m.length, c[k].length) }, (_, i) =>
      i >= m.length || c[k][i] >> 1 > m[i] >> 1 ? c[k][i] : m[i],
    );
  }
}
