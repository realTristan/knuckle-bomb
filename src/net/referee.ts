// The 1v1 book. The other side runs the duel (src/duel.ts), so this page keeps its own record of who fell, the harm and
// the time, and refuses a round result that does not fit. Not used in a tournament.
// Careful: note() and load() must hold everything a reloaded page needs (reconnect.ts keepSeat).

import { G } from '../core.ts';
const now = () => performance.now() / 1000,
  NEAR = 25,
  LONG = 60; // harm that may have got lost on the way, and seconds before time can be up
// Rounds that win a 1v1, as BEST in src/duel.
export const WIN = 5;

export class Referee {
  /** the round the book is at, round wins by player, whether a round runs, draws in a row, whether it is played again */
  declare n: number;
  declare wins: Map<string, number>;
  declare open: boolean;
  declare draws: number;
  declare again: boolean;
  /** this round: who fell, harm done by player, when it began */
  declare fell: Set<string>;
  declare harm: Map<string, number>;
  declare at: number;
  /** harm may be missing here, I started the round myself, seconds already played, when a round last ended */
  declare loose: boolean;
  declare own: boolean;
  declare spent: number | null;
  declare ended: number;

  constructor() {
    this.clear();
  }
  clear() {
    this.n = 0;
    this.wins = new Map();
    this.open = false;
    this.draws = 0;
    this.again = false;
    this.fresh();
  }
  // what a page that loads again has to know
  note() {
    return {
      n: this.n,
      wins: [...this.wins],
      draws: this.draws,
      open: this.open,
      played: now() - this.at,
      harm: [...this.harm],
    };
  }
  load(o) {
    this.n = o.n;
    this.wins = new Map(o.wins);
    this.draws = o.draws | 0;
    this.open = !!o.open;
    this.at = now() - (+o.played || 0);
    this.harm = new Map(o.harm);
  }
  fresh() {
    this.fell = new Set();
    this.harm = new Map();
    this.at = now();
    this.loose = false;
  }
  // a round begins: the next one, or the same number once more after a draw
  // mine: I run this duel myself
  start(d, mine?: boolean) {
    // both of us may have begun this round, while the job of host changed hands. Then theirs counts
    const ok =
      mine || this.twice(d) || (!this.open && this.top < WIN && (d.n === this.n + 1 || (this.again && d.n === this.n)));
    if (ok) {
      // the same round goes on after a broken line, with the time and the harm in this book
      const on = d.n === this.n,
        { harm, open } = this;
      let spent: number | null = null;
      if (on) {
        const played = open ? 75 - (G.rules?.duel?.len ?? 75) : null;
        spent = mine ? played : this.spent;
      }
      this.n = d.n;
      this.open = true;
      this.again = false;
      this.spent = null;
      this.fresh();
      this.loose = this.own = !!mine;
      if (spent != null) {
        this.at = now() - spent;
        this.harm = harm;
      }
    }
    return ok;
  }
  twice(d) {
    return this.loose && this.own && d.n === this.n && now() - this.at < 6;
  }
  get top() {
    return Math.max(0, ...this.wins.values());
  }
  get begun() {
    return this.n > 0;
  }
  died(id) {
    if (this.open) {
      this.fell.add(id);
    }
  }
  hurt(d) {
    if (this.open && d.by != null && d.by !== d.id) {
      this.harm.set(d.by, (this.harm.get(d.by) || 0) + Math.min(100, d.dmg));
    }
  }
  end(d, mine?: boolean) {
    if (mine) {
      this.open = true;
      this.n = d.n;
      this.ended = now();
    } else if (!this.open && d.n === this.n && now() - this.ended < 6) {
      return true;
    } // said twice, for the same reason
    if (!this.open || d.n !== this.n) {
      return false;
    }
    const ids = [...G.players.values()].filter((p) => !p.dummy).map((p) => p.id),
      other = ids.find((id) => id !== d.win),
      late = now() - this.at > LONG;
    const a = this.harm.get(d.win) || 0,
      b = this.harm.get(other) || 0,
      even = Math.abs(a - b) <= NEAR;
    // after a broken line some harm is missing here (loose). Whether I fell and how long it took I always know
    let ok = d.win === null || ids.includes(d.win);
    if (ok && !mine && d.win !== G.me) {
      // nobody lies to make me win
      if (d.win === null) {
        const [x, y] = ids.map((id) => this.harm.get(id) || 0);
        ok =
          this.draws < 2 &&
          (ids.every((id) => this.fell.has(id)) || (late && (this.loose || Math.abs((x || 0) - (y || 0)) <= NEAR)));
      } else if (d.why === 'splat') {
        ok = this.fell.has(other);
      } else if (d.why === 'time') {
        ok = late && (this.loose || a >= b - NEAR);
      } else if (d.why === 'coin') {
        ok = late && (this.loose || (even && this.draws > 1));
      } else {
        ok = other === undefined;
      }
    } // 'left', but I am still here
    if (!ok) {
      return false;
    }
    this.open = false;
    this.again = d.win === null;
    this.draws = d.win === null ? this.draws + 1 : 0;
    if (d.win !== null) {
      this.wins.set(d.win, (this.wins.get(d.win) || 0) + 1);
    }
    return true;
  }
  // back after a broken connection: what the other side kept may be one round further, not more
  back(s) {
    if (!s || typeof s !== 'object' || !Number.isInteger(s.round)) {
      return this.n === 0;
    }
    const get = (id) => Number(s.wins && Object.hasOwn(s.wins, id) ? s.wins[id] : 0) || 0;
    let more = 0;
    for (const id of G.players.keys()) {
      const d = get(id) - (this.wins.get(id) || 0);
      if (d < 0) {
        return false;
      }
      more += d;
    }
    if (more > 1 || s.round < this.n || s.round > this.n + 2) {
      return false;
    }
    for (const id of G.players.keys()) {
      this.wins.set(id, get(id));
    }
    // A round may go on where it stopped. The time played is never more than I saw before my line broke (s.cut is my own
    // note of when), and the harm is what I saw too, so a made up clock cannot end it early
    const t = s.round === this.n && this.open && s.phase === 'end' && s.win == null && s.keep ? Number(s.keep.t) : NaN;
    const seen = Math.max(0, Math.min(now(), s.cut?.at ?? now()) - this.at),
      harm = new Map([...this.harm].map(([k, v]) => [k, Math.max(0, Math.min(200, v))]));
    // the other side never noticed that I was away: the round just went on
    const same = s.round === this.n && this.open && s.phase !== 'end',
      { at, fell } = this;
    this.n = s.round;
    this.open = s.phase !== 'end';
    this.again = !this.open && s.win == null;
    this.fresh();
    this.loose = !same;
    if (same) {
      this.at = at;
      this.harm = harm;
      this.fell = fell;
    }
    if (s.ties > this.draws) {
      this.draws = Math.min(2, s.ties | 0);
    }
    this.spent = t >= 0 && t <= 75 ? Math.min(75 - t, seen) : null;
    if (this.spent !== null) {
      this.harm = harm;
    }
    return true;
  }
}
