// Blank state for a new match and a new player. Everything per match or per player belongs here.

import type { Golden } from '../types/net.ts';
import { V } from '../core.ts';
import { R } from './common.ts';
import { CRATE_EVERY } from './golden.ts';
import { crateMeshes, gold, sign } from './meshes.ts';

// ---------- state ----------
export const freshGold = (): Golden => ({ state: 'off', id: null, p: V(), t: 0, acc: 0, y: 0 });

// Between matches.
export function freshMatch() {
  R.golden = freshGold();
  R.crates.clear();
  R.nextCrate = CRATE_EVERY;
  R.feed.length = 0;
  R.results = null;
  R.resT = 0;
  R.shown = false;
  R.take = { got: 0, t: 0 };
  for (const m of crateMeshes) {
    m.visible = false;
    m.userData.id = null;
  }
  if (gold) {
    gold.visible = false;
  }
  sign?.off();
}

// Also used for somebody who joins late.
export function freshPlayer(p) {
  Object.assign(p, {
    score: 0,
    splats: 0,
    deaths: 0,
    streak: 0,
    multi: 0,
    multiT: -99,
    meter: 0,
    crown: false,
    golden: false,
    nemesis: null,
    lastHit: null,
    lastHitT: -99,
    hurtT: -99,
    power: null,
    king: false,
    st: {},
    stEnd: {},
    harm: {},
    grudge: {},
    smash: 0,
    hp: 100,
    maxHp: 100,
    scale: 1,
    safe: 0,
    respawnAt: 0,
    stun: 0,
  });
}
