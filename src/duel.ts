// Competitive 1v1: rounds, the same three guns for both, time out, ties, somebody leaving, the end. The front door of
// src/duel/. src/rules.ts calls init/reset and update; src/cup.ts uses it for tournaments.
//
// Both pages keep the whole state in G.rules.duel (D, type DuelState), so either can go on as host. The host alone
// starts a round ('duelround') and ends it ('duelend'). n is the round; a draw plays the same n again with a new seed,
// which is how old or doubled messages are known.
//
// Careful: a new field of D goes into fresh() (state.ts), and if a late joiner needs it into snapshot() AND restore()
// (late.ts). The guest checks the host's results in src/net/referee.ts: change the rules there too.

import { clamp } from './core.ts';
import { D, on, G, pair, rules, same, P, open, num, fresh, bind, setD } from './duel/state.ts';
import { sameBot, onAgain, forgetSeries } from './duel/series.ts';
import { next, over, finish, say, judge, onRound, onEnd } from './duel/rounds.ts';
import { checkLine, clock, heard } from './duel/line.ts';

// what the rest of the game uses from here, the front door of src/duel/
export { press } from './duel/series.ts';
export { settle, restart } from './duel/places.ts';
export { snapshot, restore } from './duel/late.ts';
export { loadFor } from './duel/loadout.ts';

const GONE = 0.5; // seconds without the other player before the one who stayed wins. The relay has already waited for them

// Every frame of a duel: run the phases wait, ready, fight, end.
export function update(dt) {
  if (!D || !on() || G.phase != 'play') {
    return;
  }
  const raw = dt > 0 ? G.raw || dt : 0,
    ids = pair();
  // my own line broke while playing a person: nobody wins that
  if (D.net && !G.online && D.n) {
    return G.leave();
  }
  for (const p of G.players.values()) {
    p.meter = 0;
  }

  if (D.phase == 'wait') {
    // online the other side needs a moment to get here
    D.waitT = ids.length == 2 ? D.waitT + raw : 0;
    if (G.isHost && ids.length < 2 && !G.online && !G.cup?.on) {
      G.bots?.fill?.(1);
      sameBot();
    }
    if (rules() && D.waitT > (G.online ? 1.5 : 0.2)) {
      next();
    }
    return;
  }
  // somebody who already fell stays down, the host still counts that
  const broken = !!G.net?.waiting;
  if (broken) {
    D.told = false;
    D.backT = 0;
    checkLine();
    if (D.away) {
      D.waitT += raw;
    }
  }
  if (D.phase == 'end') {
    if ((D.endT -= raw) > 0) {
      return;
    }
    if (over()) {
      return finish();
    }
    // the other one may still be on the way back, and has to hear the score before the next round
    if (same(ids)) {
      if (rules() && !broken && (D.told || (D.backT += raw) > 4)) {
        next();
      }
      return;
    }
  }
  D.goneT = same(ids) ? 0 : D.goneT + raw;
  if (rules() && D.goneT > GONE) {
    const stay = D.ids.find((id) => P(id));
    if (D.phase == 'end') {
      D.phase = 'fight';
    } // the last round was over already, this ends the whole duel
    return say(stay ?? null, 'left');
  }
  if (D.phase == 'ready') {
    D.t = Math.max(0, D.at - G.time);
    if (!D.t) {
      D.phase = 'fight';
      D.t = D.len;
    }
  } else if (D.phase == 'fight') {
    D.t = Math.max(0, D.at + D.len - G.time);
    // a broken line can swallow the news that somebody fell
    for (const id of D.ids) {
      if (P(id)?.alive === false) {
        D.down[id] ??= G.time;
      }
    }
    if (rules() && same(ids)) {
      judge();
    }
  }
}

// ---------- module ----------
// May anybody be hurt now? Always true outside a duel.
export const live = () => !on() || open();

export function init(g, t) {
  bind(g, t);
  G.on('duelround', onRound);
  G.on('duelend', onEnd);
  G.on('dagain', onAgain);
  // every side adds up the same numbers
  G.on('hurt', (d) => {
    if (!on() || !open() || d.by == null || d.by == d.id || !D.ids.includes(d.by) || !D.ids.includes(d.id)) {
      return;
    }
    const n = clamp(num(d.dmg), 0, 100);
    D.dmg[d.by] = (D.dmg[d.by] || 0) + n;
    D.total[d.by] = (D.total[d.by] || 0) + n;
  });
  // hits count from when they land here, but not those on somebody who already stopped moving
  const sore = (id, by) => {
    if (on() && open() && by != null && by !== id && clock() - heard(P(id)) < 0.5) {
      D.sore[id] = clock();
    }
  };
  G.on('hurt', (d) => sore(d.id, d.by));
  G.on('hit', (d) => {
    if (d.dmg > 0) {
      sore(d.to, d.by);
    }
  });
  G.on('die', (d) => {
    if (on() && open() && D.ids.includes(d.id)) {
      D.down[d.id] ??= G.time;
    }
  });
  // walking out of a fight loses the round, so it cannot be used to heal
  G.on('gone', (d) => {
    if (on() && D && open() && D.ids.includes(d.id)) {
      D.down[d.id] ??= G.time;
    }
  });
  G.on('renamed', ({ from, to }) => {
    if (!D) {
      return;
    }
    D.ids = D.ids.map((id) => (id === from ? to : id));
    for (const o of [D.wins, D.dmg, D.total, D.down, D.who, D.pauses, D.sore, D.keep?.hp || {}, D.keep?.dmg || {}]) {
      if (from in o) {
        o[to] = o[from];
        delete o[from];
      }
    }
    if (D.win === from) {
      D.win = to;
    }
  });
}

// Also leaving the mode ends the best of three.
export function reset(mode) {
  if (mode != 'duel') {
    forgetSeries();
  }
  setD((G.rules.duel = mode == 'duel' ? fresh() : null));
}
