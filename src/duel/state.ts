// D, the duel on this page (null outside a 1v1), and the small questions about it. Only the files of src/duel/ change
// it. G and tools are set once by init().

import type { Game } from '../types/game.ts';
import type { DuelState } from '../types/net.ts';

// Rounds that win it.
export const BEST = 5,
  COUNT = 3.2,
  ROUND = 75,
  END = 1.8,
  SLOW = 1.2;

// Reasons a round can end.
export const WHY = ['splat', 'time', 'draw', 'coin', 'left'];

export let G: Game,
  D: DuelState = null,
  tools;

export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);

export const on = () => G.mode == 'duel';

export const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);

// Do I decide things now (host, and settled in)?
export const rules = () => G.isHost && !G.net?.settling;

export const P = (id) => G.players.get(id);

// the two of them, in an order both sides agree on
export function pair() {
  // in a tournament src/cup.ts says who fights, the others watch
  const l = [];
  if (G.cup?.on) {
    l.push(...G.cup.pair());
  } else {
    for (const p of G.players.values()) {
      if (!p.dummy) {
        l.push(p.id);
      }
    }
  }
  return l.sort((a, b) => (a < b ? -1 : 1)).slice(0, 2);
}

export const same = (ids) => ids.length == 2 && D.ids.length == 2 && ids[0] == D.ids[0] && ids[1] == D.ids[1];

// A duel from nothing.
export function fresh(): DuelState {
  return {
    n: 0,
    round: 0,
    best: BEST,
    phase: 'wait',
    t: 0,
    at: 0,
    seed: 0,
    load: [],
    ids: [],
    who: {},
    wins: {},
    dmg: {},
    total: {},
    ties: 0,
    win: null,
    why: '',
    endT: 0,
    down: {},
    goneT: 0,
    waitT: 0,
    left: false,
    net: G.online,
    turn: 0,
    len: ROUND,
    rule: 'all',
    set: null,
    again: {},
    keep: null,
    cut: null,
    pauses: {},
    sore: {},
    held: false,
    away: null,
    told: true,
    backT: 0,
  };
}

// Is a round being fought?
export const open = () => !!D && D.phase == 'fight';

// G and tools are set once by init() of src/duel.ts. D is the duel on this page, null outside a 1v1.
export const bind = (g: Game, t: Tools) => {
  G = g;
  tools = t;
};
export const setD = (d: DuelState) => (D = d);
/** what src/rules.ts does for a duel */
export interface Tools {
  round(won: boolean): void;
  finish(ranks: any[], won: boolean, mine: boolean): void;
  rematch(): void;
}
