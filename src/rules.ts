// The rules of a match: damage, splats, score, golden banana, crates, banana meter, end and rematch. The front door of
// src/rules/; G.rules is made here (types in src/types/net.ts). main.ts calls init, reset (new match or menu), update.
//
// Who decides what:
//   the owner of a player   hp, death, statuses, its meter, its respawn      (damage.ts, status.ts, spawn.ts)
//   the host alone          score, crates, golden banana, the end            (score.ts, crates.ts, golden.ts, end.ts)
//   every page              applies the events, keeps the whole state, so any of them can become host at any moment
// Duels (src/duel.ts), Horror (src/horror.ts) and Zombies (src/zombies.ts) take over parts: look for inDuel(),
// inHorror(), inZombie(). The variants of a match are asked through G.variant.
//
// Careful:
// - State that lives for one match goes into freshMatch() / freshPlayer() (rules/fresh.ts), or it leaks into the next.
// - What a late joiner must know goes into snapshot() AND restore() (rules/snapshot.ts).
// - A new weapon needs MAX_DMG (rules/damage.ts, automatic for packs) and the limits in net/guard/limits.ts.
// - The score is bananas; pay() puts what you collect straight into the save.

import * as fights from './fights.ts';
import * as duel from './duel.ts';
import { arr, WEAPONS } from './core.ts';
import {
  G,
  R,
  P,
  playing,
  inDuel,
  inHorror,
  inZombie,
  REGEN_WAIT,
  REGEN,
  normal,
  bindGame,
  setRules,
} from './rules/common.ts';
import { hit, onHit, onHurt } from './rules/damage.ts';
import { status, onStatus, tickStatus, tickScale } from './rules/status.ts';
import { addScore, smashed, splat, leader, ranks, pay, onScore, crownCheck } from './rules/score.ts';
import { near, onCrate, onTake, tickCrates } from './rules/crates.ts';
import { addMeter, powers, give, bring, bringSoon } from './rules/items.ts';
import { respawn, onSpawn, spawnMine } from './rules/spawn.ts';
import { rematch, finish, ROUND_WON, ROUND, onOver, bank, tickResults, checkEnd } from './rules/end.ts';
import { snapshot, restore } from './rules/snapshot.ts';
import { freshGold, freshPlayer, freshMatch } from './rules/fresh.ts';
import { CRATE_EVERY, onGolden, dropGold, tickGold } from './rules/golden.ts';
import { buildMeshes, draw } from './rules/meshes.ts';
import { onDie } from './rules/splat.ts';
import { tickHazard } from './rules/hazard.ts';

// what other parts import from here, the front door of src/rules/
export { paint } from './rules/paint.ts';
export { KING_HP } from './rules/common.ts';
export { BONUS, levelNow } from './rules/end.ts';

// ---------- module ----------
// Once at start: G.rules, the crate and banana meshes, and the listeners for the events of a match.
export function init(g) {
  bindGame(g);
  setRules(
    (G.rules = {
      hit,
      status,
      addScore,
      near,
      smashed,
      splat,
      meter: addMeter,
      powers,
      leader,
      ranks,
      respawn,
      give,
      rematch,
      snapshot,
      restore,
      marked: (id) => (P(G.me)?.grudge?.[id] | 0) >= fights.OWED,
      duelAgain: duel.press,
      feed: [],
      results: null,
      golden: freshGold(),
      crates: new Map(),
      nextCrate: CRATE_EVERY,
      resT: 0,
      shown: false,
      mySplats: 0,
      take: { got: 0, t: 0 },
    }),
  );
  buildMeshes();
  // the end of a tournament, see js/cup.js
  R.finish = (list, won, mine) => {
    finish(list, won, mine);
    G.local('over', { ranks: list });
  };
  duel.init(G, {
    round: (won) => pay(won ? ROUND_WON : ROUND, 'round'),
    finish: (list, won: boolean, mine: boolean) => {
      finish(list, won, mine);
      G.local('over', { ranks: list });
    },
    rematch,
  });
  G.on('hit', onHit);
  G.on('hurt', (d, from) => {
    onHurt(d, from);
    if (G.variant) {
      G.variants.call('onHurt', d);
    }
  });
  // the sound of taking a hit, and a heartbeat when nearly out
  G.on('hurt', (d) => {
    if (d.id !== G.me || !d.dmg) {
      return;
    }
    G.audio?.play?.('hurt', { own: true });
    if (d.hp > 0 && d.hp < 30) {
      G.audio?.play?.('low', { own: true });
    }
  });
  G.on('die', (d, from) => {
    const p = P(d.id),
      was = p?.alive;
    onDie(d, from);
    if (G.variant && was && !p.alive) {
      G.variants.call('onDie', d);
    }
  });
  G.on('status', onStatus);
  G.on('spawn', onSpawn);
  G.on('score', onScore);
  G.on('golden', onGolden);
  G.on('crate', onCrate);
  G.on('take', onTake);
  G.on('over', onOver);
  G.on('brings', (d) => {
    const p = P(d.id);
    if (p) {
      p.brings = d.l;
    }
  });
  G.on('started', () => {
    bringSoon();
  });
  // shooting ends your own spawn protection
  G.on('shot', (d) => {
    const p = P(d.id);
    if (p) {
      p.safe = 0;
    }
  });
  // someone joined a running match
  G.on('join', (d) => {
    const p = P(d.id);
    if (!p) {
      return;
    }
    if (p.safe === undefined) {
      freshPlayer(p);
    }
    if (G.mine(p) && R.live && playing()) {
      respawn(p);
    }
  });
  G.on('gone', (d) => {
    const p = P(d.id);
    for (const q of G.players.values()) {
      if (q.grudge) {
        delete q.grudge[d.id];
      }
    }
    if (R.golden.state == 'held' && R.golden.id === d.id) {
      dropGold(arr(p ? p.p : R.golden.p));
    }
    if (p) {
      p.score = 0;
      p.crown = false;
    }
    crownCheck();
  });
}

addEventListener('pagehide', bank);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    bank();
  }
});

// A new match (or the menu): bank what was earned, clear everything, spawn my players.
export function reset(g, mode) {
  R.live = false;
  G.chaos?.stop?.(); // or lava from the last round still picks the first spawn
  bank();
  R.mySplats = 0;
  freshMatch();
  fights.hideMarks();
  duel.reset(mode);
  G.horror?.clear();
  G.zombies?.clear();
  if (mode == 'menu') {
    return;
  }
  for (const p of G.players.values()) {
    if (p.dummy) {
      p.home ||= p.p.clone();
    }
    freshPlayer(p);
  }
  R.live = true;
  G.variants.begin();
  spawnMine();
}

// Every frame outside the menu: statuses, respawns, hazards, crates, banana, and on the host whether it is over.
export function update(g, dt) {
  if (G.mode == 'menu') {
    return;
  }
  if (G.phase == 'play') {
    R.take.t += dt;
    bring();
  }
  if (G.phase == 'results') {
    draw(performance.now() / 1000);
    fights.hideMarks();
    return tickResults();
  }
  for (const p of G.players.values()) {
    if (p.safe === undefined) {
      freshPlayer(p);
    }
    tickStatus(p, dt);
    tickScale(p, dt);
    if (!p.alive) {
      if (!inDuel() && !inHorror() && !inZombie() && G.mine(p) && G.time >= p.respawnAt) {
        respawn(p);
      }
      continue;
    }
    if (
      !inDuel() &&
      !G.variant?.rounds &&
      !inHorror() &&
      !G.zombies?.isDown(p) &&
      p.hp < p.maxHp &&
      G.time - p.hurtT > REGEN_WAIT
    ) {
      p.hp = Math.min(p.maxHp, p.hp + REGEN * dt);
    }
    if (!G.mine(p)) {
      continue;
    }
    // a meter that filled while an item was held hands the next one out once that is gone
    if (p.meter >= 100 && !p.power && !WEAPONS[p.w]?.power) {
      addMeter(p, 0);
    }
    if (!p.dummy) {
      tickHazard(p, dt);
    }
    if (!isFinite(p.p.x + p.p.y + p.p.z)) {
      respawn(p);
      continue;
    }
    if (p.p.y < -12) {
      p.safe = 0;
      hit(p, 999, { w: 'fall' });
    }
  }
  if (normal()) {
    crownCheck();
    tickGold(dt);
    tickCrates(dt);
  }
  if (inZombie()) {
    tickCrates(dt);
  }
  checkEnd();
  if (inDuel()) {
    duel.update(dt);
  }
  while (R.feed.length && G.time - R.feed[R.feed.length - 1].t > 6) {
    R.feed.pop();
  }
  draw(G.time);
  fights.drawMarks(G, P(G.me)?.grudge);
}
