// What a state means, in one place: can he act, is he seen, how big, how much health is full, what does he wear.
// Everything that draws or judges a player asks here: guns, HUD, crosshair, monkes, arrows, shadows, photo, replay.
// Careful: these were scattered, and each new state or extra was forgotten somewhere (a ring under an invisible
// player, a gun in the hands of a downed one, 100 health on a Giant). A new state goes into WORN and record()/wear();
// a new thing drawn beside a body asks unseen(p).
// Import only core and powerups/state here: guns load this early, and anything heavier makes a circle at start.
import { G, big } from '../core.ts';
import { has, hidden } from '../powerups/state.ts';
import { KINDS } from '../powers.ts';

const on = (p, k) => p.st?.[k] > G.time;

// down in Zombies: lies there until lifted, does nothing
export const downed = (p) => G.mode == 'zombie' && !!G.zombies?.isDown(p);
// no trigger, no slap, no throw
export const stuck = (p) => on(p, 'ice') || on(p, 'bubble') || on(p, 'dance') || p.stun > 0.35;
// the Invisible power up: nothing that gives him away may be drawn (no ring, crown, shell, shadow, arrow, tag)
export const unseen = (p) => hidden(p);

// ---------- size and health ----------
const GIANT = 4.2,
  KING_SIZE = 2.2,
  TINY = 0.5,
  ADV_BIG = 1.35;
export const HEAVY_HP = 260, // a big one in Adventure
  KING_HP = 500; // the chaos King and the Giant

// giant power up, boss king, shrunk, big in Adventure: the first that holds wins
export function sizeOf(p, tinyAll) {
  if (p.giantT > G.time) {
    return GIANT;
  }
  if (p.king) {
    return KING_SIZE;
  }
  if (on(p, 'shrink') || tinyAll) {
    return TINY;
  }
  return p.advBig ? ADV_BIG : 1;
}
// what full health is for him right now (Hardcore Zombies cuts it further by itself, every frame)
export const fullHp = (p) => {
  if (big(p)) {
    return KING_HP;
  }
  return p.advBig ? HEAVY_HP : 100;
};
// after something that made him big ends: whatever else he still is decides
export function refit(p) {
  p.maxHp = fullHp(p);
  p.hp = Math.min(p.hp, p.maxHp);
}

// ---------- what he wears ----------
// one bit each, so the replay can record it and photo mode knows when a plain stand-in would lie
const WORN = ['down', 'ice', 'bubble', 'burn', 'dance', 'stun', 'lift', 'crown', 'golden', 'unseen', 'bomb', ...KINDS];
const bit = (k) => 1 << WORN.indexOf(k);
export function record(p) {
  let n = 0;
  const add = (k, v) => {
    if (v) {
      n |= bit(k);
    }
  };
  add('down', downed(p));
  for (const k of ['ice', 'bubble', 'burn', 'dance', 'lift']) {
    add(k, on(p, k));
  }
  add('stun', p.stun > 0.3);
  add('crown', p.crown);
  add('golden', p.golden);
  add('unseen', unseen(p));
  add('bomb', G.variant?.holds?.(p));
  for (const k of KINDS) {
    add(k, has(p, k));
  }
  return n;
}
// puts a record on a stand-in, shaped like a player, so the same drawing code serves it
export function wear(p, n) {
  const is = (k) => !!(n & bit(k));
  p.st = {};
  for (const k of ['ice', 'bubble', 'burn', 'dance', 'lift']) {
    if (is(k)) {
      p.st[k] = 1e9;
    }
  }
  p.up = {};
  for (const k of KINDS) {
    if (is(k)) {
      p.up[k] = 1e9;
    }
  }
  p.soak ??= 80;
  p.stun = is('stun') ? 1 : 0;
  p.down = is('down');
  p.crown = is('crown');
  p.golden = is('golden');
  p.loudT = is('unseen') ? -99 : G.time; // hidden() then says what it said when it was recorded
  p.bomb = is('bomb');
}
