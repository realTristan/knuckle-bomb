// The duel for a late joiner or a page that was loaded again (inside rules snapshot()). restore() does not take the
// host's word for what this page saw itself: my health never drops below what it was.

import { clamp } from '../core.ts';
import { D, num, BEST, ROUND, G, COUNT, WHY, END } from './state.ts';
import { checkLine, PAUSES } from './line.ts';
import { REPLAYS, begin, count } from './rounds.ts';

// ---------- late joiners ----------
export function snapshot() {
  if (!D) {
    return null;
  }
  checkLine(); // this can be asked for before the next frame sees the broken line
  D.told = true;
  const { n, round, seed, at, phase, ties, wins, dmg, total, win, why, left, turn, pauses, len, keep, rule } = D;
  return {
    n,
    round,
    seed,
    at,
    phase,
    ties,
    wins: { ...wins },
    dmg: { ...dmg },
    total: { ...total },
    win,
    why,
    left,
    turn,
    pauses: { ...pauses },
    len,
    keep,
    rule,
  };
}

// Take over the host's duel, but not a weaker me.
export function restore(s) {
  if (!D || !s || typeof s !== 'object' || !Number.isInteger(s.n) || s.n < D.n || !s.n) {
    return;
  }
  const ties = clamp(num(s.ties) | 0, 0, REPLAYS + 1),
    mine = s.n === D.n && s.seed === D.seed;
  if (!mine) {
    D.turn = clamp(num(s.turn) | 0, 1, 999) - 1;
    begin(s, true);
  }
  const read = (to, o, max) => {
    for (const id of D.ids) {
      to[id] = clamp(num(o?.[id]), 0, max);
    }
  };
  read(D.wins, s.wins, BEST);
  // I may have to judge this round later, so what I saw of it myself counts more than what the host says
  if (!mine) {
    read(D.dmg, s.dmg, 200);
    read(D.total, s.total, 9999);
  }
  read(D.pauses, s.pauses, PAUSES);
  D.held = false;
  D.len = clamp(num(s.len, ROUND), 0, ROUND);
  D.keep = null;
  if (s.phase == 'end' && s.win == null && s.keep && typeof s.keep === 'object') {
    D.keep = { t: clamp(num(s.keep.t, ROUND), 0, ROUND), hp: {}, dmg: {} };
    read(D.keep.dmg, mine ? D.dmg : s.keep.dmg, 200);
    for (const id of D.ids) {
      D.keep.hp[id] = clamp(num(s.keep.hp?.[id], 100), 1, 100);
    }
    // a host cannot make me weaker than I was
    const was = D.cut?.hp ?? G.net?.had ?? G.self()?.hp;
    if (G.me in D.keep.hp) {
      D.keep.hp[G.me] = clamp(Math.max(D.keep.hp[G.me], num(was)), 1, 100);
    }
  }
  D.at = clamp(num(s.at), G.time - ROUND - 5, G.time + COUNT + 1);
  D.ties = ties;
  if (['ready', 'fight', 'end'].includes(s.phase)) {
    D.phase = s.phase;
  }
  if (D.phase == 'end') {
    Object.assign(D, {
      win: D.ids.includes(s.win) ? s.win : null,
      why: WHY.includes(s.why) ? s.why : '',
      left: !!s.left,
      endT: END,
    });
  }
  D.t = D.phase == 'ready' ? Math.max(0, D.at - G.time) : Math.max(0, D.at + D.len - G.time);
  G.endsAt = D.at + D.len;
  count();
}
