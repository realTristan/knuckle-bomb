// The banana meter, streak items and which power ups may lie around. Only the owner of a player runs its meter.

import * as road from '../road.ts';
import { pick, WEAPONS, PAL } from '../core.ts';
import { once } from '../hints.ts';
import { G, inMatch, inZombie, inDuel, inHorror, STREAKS } from './common.ts';
import { needsHelp } from './score.ts';

// which power ups may lie around: what one of the people here has opened. Everything to try in practice
export function powers() {
  // in Kart chaos everybody sits in a kart all the way, and in Prop hide a glowing thing gives itself away
  if (G.net?.opts.pows === false || G.variants.id == 'kart' || G.variants.id == 'props') {
    return [];
  }
  const out = new Set(road.owned('power', G.mode == 'practice'));
  for (const p of G.players.values()) {
    if (!p.bot) {
      for (const k of p.brings || []) {
        out.add(k);
      }
    }
  }
  // with few of them opened, two of the lively ones visit, another pair every minute
  const guests = ['speed', 'jump', 'shield'].filter((k) => !out.has(k)),
    at = Math.floor(G.time / 60);
  for (let i = 0; out.size < 3 && i < guests.length; i++) {
    out.add(guests[(at + i) % guests.length]);
  }
  return road.owned('power', true).filter((k) => out.has(k) && !(k == 'heal' && G.zombies?.hardcore));
}

// said again now and then, for those who come later
export let bringT = 0;

// Tell the others which power ups I opened, now and then.
export function bring() {
  if (!G.online || (!inMatch() && !inZombie()) || (bringT -= G.raw || 0) > 0) {
    return;
  }
  bringT = 12;
  G.send('brings', { id: G.me, l: road.owned('power') });
}

// only the owner of a player runs its meter
export function addMeter(p, n) {
  if (!G.mine(p) || p.dummy || inDuel() || inHorror() || G.net?.opts.strk === false) {
    return;
  }
  p.meter = Math.min(100, p.meter + n * (needsHelp(p) ? 1.7 : 1));
  if (p.meter < 100 || p.power || !p.alive) {
    return;
  }
  // the meter gives you one of your own. Bots, and practice, have everything
  const k = pick(p.id == G.me ? road.streaks(G.mode == 'practice') : STREAKS);
  if (!k) {
    return; // none opened yet: the meter stays full until there is one
  }
  p.meter = 0;
  give(p, k);
  if (p.id == G.me) {
    G.audio?.play?.('levelup', { own: 1 });
  }
}

// Put a weapon or streak item into a player hand.
export function give(p, k) {
  if (G.weapons?.give) {
    G.weapons.give(p, k);
  } else if (WEAPONS[k].power) {
    p.power = k;
  } else {
    p.w = k;
  }
  if (p.id != G.me) {
    return;
  }
  // a new gun is in the hand already. A streak item waits on its key, which is said the first time
  if (!WEAPONS[k].power) {
    return;
  }
  const how = G.input?.touch ? 'tap the bolt' : 'press ' + (G.input?.pad ? 'RB' : G.input?.keyOf?.('power') || 'Q');
  G.ui?.toast?.(once('streak_key') ? `${WEAPONS[k].n} ready, ${how}` : `${WEAPONS[k].n} ready`, PAL.yel);
}

// say again soon which power ups I have opened, so a fresh match knows
export const bringSoon = () => {
  bringT = 2;
};
