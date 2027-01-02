// Nobody is in charge, so pages check each other. The host looks for a player who is hit and never falls; everybody
// looks for a host whose scores or clock do not fit what they saw. Only counts: block() and doubt() (receive.ts) act.
// Careful: a new way of paying score (rules.ts addScore) needs its reason here (point, SMALL, ZOMB, SPOOK), or an
// honest host is taken for a cheat and its guests leave.

import { G } from '../core.ts';
import { Bucket } from './guard.ts';
const now = () => performance.now() / 1000,
  CARS = ['buggy', 'tank', 'chopper', 'boat', 'mech'];
const SLACK = 12,
  SPLAT = 22; // points that may be off, and the most one splat can give (5, head 2, crown 10, streak 5)
const SMALL = ['assist', 'crate', 'power', 'smash'];
// what Horror pays: the most at once, how often in a second, how many in a row
const SPOOK = {
  alive: [2, 0.12, 2],
  catch: [6, 0.6, 7],
  win: [5, 0.02, 2],
  out: [20, 0.02, 2],
  all: [10, 0.02, 2],
  boo: [1, 0.12, 2],
  hit: [1, 1.2, 4],
  last: [6, 0.02, 2],
};
const ZOMB = { zsplat: [1, 4, 12], zwave: [3, 0.1, 2], zchief: [8, 0.05, 2], zescape: [300, 0.02, 2] };

// One per room, round() clears it for the next match.
export class Watch {
  declare was: { s: number; t: number }[];
  declare hurts: Map<string, { to: string; owner: string; hp: number; t: number; missed: number; king: boolean }>;
  declare gifts: Map<string, number>;
  declare saw: Map<string, number>;
  declare cars: Map<string, number>;
  declare base: Map<string, number>;
  declare earned: Map<string, number>;
  declare last: Map<string, number>;
  declare first: boolean;
  declare clock: [number, number] | null;
  declare nanas: number;
  declare paid: Map<string, Bucket>;
  declare crown: number;
  declare gold: Bucket;
  declare small: Bucket;

  constructor() {
    this.was = [];
    this.hurts = new Map();
    this.gifts = new Map();
    this.saw = new Map();
    this.cars = new Map();
    this.round(true);
  }
  round(first?: boolean) {
    this.base = new Map();
    this.earned = new Map();
    this.last = new Map();
    this.first = true;
    this.clock = null;
    this.nanas = 0;
    this.paid = new Map();
    this.crown = 0;
    this.gold = new Bucket(1.15, 6);
    this.small = new Bucket(1, 14);
    if (!first) {
      this.hurts.clear();
    }
  }

  // somebody of `owner` hit a player, and the hit was a fair one. Gives true when that player should have fallen long ago
  hit(d, owner, awake) {
    const p = G.players.get(d.to),
      t = now();
    if (!p || !p.alive || p.dummy || d.by === d.to || G.phase !== 'play') {
      return false;
    }
    // a mode that lets nothing through, or only a part of it: its players do not fall of that
    if (G.variant) {
      const c = { ...d };
      if (!G.variants.allow(p, G.players.get(d.by), c)) {
        return false;
      }
      d = c;
    }
    this.saw.set(d.by + '>' + d.to, t);
    const duel = G.rules?.duel;
    if (duel && duel.phase !== 'fight') {
      return false;
    }
    if (G.time < (p.safe || 0) + 0.3 || p.owner !== p.id || !awake || G.vehicles?.of?.(p.id)) {
      return false;
    }
    // one count for each shooter: the player may have blocked one of them, and then does not hear those hits
    const big = !!(p.king || p.giantT > G.time),
      k = d.to + '<' + owner,
      full = big ? 500 : 100;
    let e = this.hurts.get(k);
    if (!e) {
      this.hurts.set(
        k,
        (e = {
          to: d.to,
          owner,
          hp: full + (t - (this.gifts.get(d.to) ?? -99) < 12 ? 100 : 0),
          t,
          missed: 0,
          king: big,
        }),
      );
    }
    if (big && !e.king) {
      e.hp = full;
    } else if (e.king && !big) {
      e.hp = Math.min(full, e.hp);
    }
    e.king = big;
    if (t - e.t > 5 && !duel) {
      e.hp = Math.max(e.hp, Math.min(full, e.hp + 20 * (t - e.t - 5)));
    }
    e.hp -= Math.min(d.dmg, 150) * 0.7;
    e.t = t;
    if (e.hp > -100) {
      return false;
    }
    e.hp = full;
    e.missed++;
    let n = 0;
    for (const o of this.hurts.values()) {
      if (o.to === d.to && o.missed >= (duel ? 2 : 3)) {
        if (o.owner === G.me) {
          return true;
        }
        n++;
      }
    }
    return n > 1;
  }
  // a shield or a heal: that much more before anybody wonders
  gift(id) {
    this.gifts.set(id, now());
    for (const e of this.hurts.values()) {
      if (e.to === id) {
        e.hp += 100;
      }
    }
  }
  car(by) {
    if (by != null) {
      this.cars.set(by, now());
    }
  }
  // who a fallen player says did it, or who it was when they keep quiet about it
  who(d) {
    const t = now(),
      hit = (by) => t - (this.saw.get(by + '>' + d.id) ?? -99);
    if (d.by != null && d.by !== d.id) {
      return hit(d.by) < 12 ||
        (CARS.includes(d.w) && G.vehicles?.of?.(d.by)) ||
        G.props?.list.some((q) => q.k === d.w && q.s === 2 && q.by === d.by && G.time - q.t < 2) ||
        t - (this.cars.get(d.by) ?? -99) < 12
        ? d.by
        : null;
    }
    let best = d.by ?? null,
      at = 4;
    for (const p of G.players.values()) {
      if (p.id !== d.id && hit(p.id) < at) {
        at = hit(p.id);
        best = p.id;
      }
    }
    return best;
  }
  died(d) {
    const by = d.by != null && d.by !== d.id ? d.by : this.who(d);
    for (const e of this.hurts.values()) {
      if (e.to === d.id) {
        e.hp = 100;
        e.missed = Math.max(0, e.missed - 1.5);
      }
    }
    for (const k of this.saw.keys()) {
      if (k.endsWith('>' + d.id)) {
        this.saw.delete(k);
      }
    }
    if (by != null && by !== d.id) {
      this.earn(by, SPLAT);
    }
  }
  gone(id) {
    if (this.last.get(id) > SLACK) {
      this.was.push({ s: this.last.get(id), t: now() });
    }
    for (const m of [this.gifts, this.base, this.earned, this.last, this.cars]) {
      m.delete(id);
    }
    for (const [k, e] of this.hurts) {
      if (e.to === id || e.owner === id) {
        this.hurts.delete(k);
      }
    }
    for (const k of this.saw.keys()) {
      if (k.startsWith(id + '>') || k.endsWith('>' + id)) {
        this.saw.delete(k);
      }
    }
  }

  // another host takes over: it must go on from the scores and the clock I know
  host() {
    this.base.clear();
    this.earned.clear();
    this.last.clear();
    this.first = !G.players.size;
    for (const p of G.players.values()) {
      this.base.set(p.id, p.score);
    }
    this.clock = document.hidden ? null : [G.time, now()];
  }
  earn(id, n) {
    this.earned.set(id, (this.earned.get(id) || 0) + n);
  }
  chaos(k) {
    this.nanas = k === 'banana' ? 30 : 0;
    this.crown = k === 'king' ? 1 : 0;
  }
  point(d) {
    if (G.mode === 'horror') {
      const w = Object.hasOwn(SPOOK, d.why) && SPOOK[d.why],
        k = d.id + d.why;
      if (!w || !(d.n > 0 && d.n <= w[0])) {
        return;
      }
      if (!this.paid.has(k)) {
        this.paid.set(k, new Bucket(w[1], w[2]));
      }
      if (this.paid.get(k).take()) {
        this.earn(d.id, d.n);
      }
      return;
    }
    if (G.mode === 'zombie' && Object.hasOwn(ZOMB, d.why)) {
      const w = ZOMB[d.why],
        k = d.id + d.why;
      if (!(d.n > 0 && d.n <= w[0])) {
        return;
      }
      if (!this.paid.has(k)) {
        this.paid.set(k, new Bucket(w[1], w[2]));
      }
      if (this.paid.get(k).take()) {
        this.earn(d.id, d.n);
      }
      return;
    }
    // getting even pays a splat twice over, see rules.js
    if (d.why === 'revenge') {
      let b = this.paid.get('even' + d.id);
      if (!b) {
        this.paid.set('even' + d.id, (b = new Bucket(0.2, 3)));
      }
      if (d.n > 0 && d.n <= SPLAT && b.take()) {
        this.earn(d.id, d.n);
      }
    } else if (d.why === 'golden' && G.players.get(d.id)?.golden && this.gold.take()) {
      this.earn(d.id, 1);
    } else if (d.why === 'king' && this.crown > 0 && d.n === 10) {
      this.crown--;
      this.earn(d.id, 10);
    } else if (d.why === 'banana' && this.nanas > 0) {
      this.nanas--;
      this.earn(d.id, 1);
    } else if (SMALL.includes(d.why) && d.n > 0 && d.n < 3 && this.small.take()) {
      this.earn(d.id, d.n);
    }
  }
  // does what the host says about Horror fit what I see here?
  spook(t, d) {
    const D = G.horror?.s,
      m = D && G.players.get(D.monster);
    if (!D) {
      return false;
    }
    if (t === 'hround') {
      return d.n > D.n && (!D.n || D.phase === 'end' || !m) && d.at > G.time - 3 && d.at < G.time + 9;
    }
    if (t === 'hhit') {
      const p = G.players.get(d.id);
      return !!m && D.phase === 'hunt' && m.p.distanceTo(p.p) < 16;
    }
    if (t !== 'hend') {
      return true;
    }
    if (d.win === 'slain') {
      return D.hp <= D.hpMax * 0.15;
    }
    const none = () => !G.horror.runners().length;
    if (d.win === 'runners') {
      return G.horror.left < 4 || (Object.keys(D.out).length > 0 && none());
    }
    if (d.win === 'monster') {
      return none();
    }
    return !m || none();
  }
  // rows of a sync. Gives how badly it does not add up: about one for each splat that nobody saw
  check(rows, time) {
    let n = 0;
    // what a kind of match pays only its host knows, see fair() below
    for (const r of G.variant ? [] : rows) {
      const id = r[0],
        score = r[4];
      if (!this.base.has(id)) {
        let b = this.first ? score : 0;
        const i = b ? -1 : this.was.findIndex((w) => score > SLACK && score <= w.s + SLACK && now() - w.t < 150);
        if (i >= 0) {
          b = score;
          this.was.splice(i, 1);
        }
        this.base.set(id, b);
      }
      const over = score - this.base.get(id) - (this.earned.get(id) || 0);
      const off = Math.max(over, (this.last.get(id) ?? score) - score);
      if (off > SLACK) {
        n += Math.min(3, off / 18);
        this.base.set(id, score);
        this.earned.set(id, 0);
      }
      this.last.set(id, score);
    }
    this.first = false;
    const t = now();
    if (!this.clock) {
      this.clock = [time, t];
    } else if (time - this.clock[0] > t - this.clock[1] + 6) {
      n++;
      this.clock = [time, t];
    }
    return n;
  }
  // is it really over?
  fair(ranks) {
    if (G.mode === 'zombie') {
      return (
        G.zombies.s.phase === 'over' &&
        ranks.every((r) => !G.players.has(r.id) || Math.abs(r.score - G.players.get(r.id).score) <= SLACK)
      );
    }
    if (G.variant) {
      return true;
    } // only its host knows, and it pays what it paid
    let top = 0;
    for (const p of G.players.values()) {
      top = Math.max(top, Math.min(p.score, (this.base.get(p.id) || 0) + (this.earned.get(p.id) || 0)));
    }
    return (
      (G.time >= G.endsAt - 5 || top >= G.goal - SLACK) &&
      ranks.every((r) => !G.players.has(r.id) || Math.abs(r.score - G.players.get(r.id).score) <= SLACK)
    );
  }
}
