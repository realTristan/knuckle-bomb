// Limits on one connected sender: how much they send, how often each event, for whom, and how much harm they can have
// done. One Guard per sender, kept in S.guards so that leaving and coming back does not wipe it.
// Split: guard/bucket.ts (rates), guard/limits.ts (numbers per gun and event), guard/checks.ts (the checks).
// Every shot pays "fuel" for its gun, and every hit is paid from it (pay).

import { G } from '../core.ts';
import { Bucket } from './guard/bucket.ts';
import { RATE, GUN } from './guard/limits.ts';
import { judgeEvent } from './guard/checks.ts';
import type { Verdict } from './guard/checks.ts';

export { Bucket } from './guard/bucket.ts';
// for the tests: shots a second and harm a shot that an honest player can have
export { fair } from './guard/limits.ts';

const now = () => performance.now() / 1000;
const SPEED = 95,
  SLACK = 9; // metres a second, and metres, before a move looks like a teleport

// Everything remembered about one sender.
export class Guard {
  declare heat: number;
  declare muted: number;
  declare seen: number;
  declare over: boolean;
  declare strikes: number;
  declare badT: number;
  declare isHost: boolean;
  declare b: Map<string, Bucket>;
  declare fired: Map<string, number>;
  declare rode: Map<string, { kind: string; t: number }>;
  declare fuel: Map<string, number>;
  declare used: Map<string, number>;
  declare cars: Map<string | number, { ok: number[] | null; at: number; free?: number }>;
  declare frames: Bucket;
  declare msgs: Bucket;
  declare bytes: Bucket;

  constructor() {
    this.heat = 0;
    this.muted = 0;
    this.seen = -1;
    this.over = false;
    this.strikes = 0;
    this.b = new Map();
    this.fired = new Map();
    this.rode = new Map();
    this.fuel = new Map();
    this.used = new Map();
    this.cars = new Map();
    this.frames = new Bucket(20, 150);
    this.msgs = new Bucket(200, 500);
    this.bytes = new Bucket(4e4, 3e5);
  }
  // host runs up to seven bots, so it may say more
  wide(host) {
    if (this.isHost === host) {
      return;
    }
    this.isHost = host;
    this.msgs.rate = host ? 900 : 200;
    this.msgs.max = host ? 1500 : 500;
    this.bytes.rate = host ? 12e4 : 4e4;
  }
  // a flood only counts once for each second it lasts, so a page waking from sleep is forgiven
  flood(k = 1) {
    const s = Math.floor(now());
    if (s !== this.seen) {
      this.heat = Math.max(0, this.heat - (s - this.seen - 1) * 0.25) + k;
      this.seen = s;
      if (this.heat >= 3) {
        this.muted = now() + 10;
      }
    }
  }
  bad(k = 1) {
    const t = now();
    this.strikes = Math.max(0, this.strikes - (t - (this.badT ?? t)) * 0.5) + k;
    this.badT = t;
    if (this.strikes >= 25) {
      this.muted = t + 10;
    }
  }
  // drop for good: kept flooding, or kept sending broken messages
  get out() {
    return this.heat >= 7 || this.strikes >= 60;
  }
  pass(len) {
    if (!this.bytes.take(len) || !this.frames.take()) {
      this.flood();
      return false;
    }
    return now() >= this.muted;
  }
  item() {
    if (this.msgs.take()) {
      return true;
    }
    this.flood();
    return false;
  }
  // something that was fired before I came and is still going on
  credit(w, who) {
    if (!Object.hasOwn(GUN, w)) {
      return;
    }
    this.fired.set(w + who, now());
    this.fired.set(who, now());
    this.fuel.set(w + who, (this.fuel.get(w + who) || 0) + GUN[w][1]);
  }
  rate(type, who) {
    const r = RATE[type];
    if (!r) {
      return true;
    }
    const k = type + who;
    let b = this.b.get(k);
    if (!b) {
      // the oldest goes, not all of them: that would hand every limit back full
      if (this.b.size > 2000) {
        this.b.delete(this.b.keys().next().value);
      }
      this.b.set(k, (b = new Bucket(...r)));
    }
    return b.take();
  }
  some(k, rate, burst, n = 1) {
    let b = this.b.get(k);
    if (!b) {
      this.b.set(k, (b = new Bucket(rate, burst)));
    }
    return b.take(n);
  }
  // Every shot we see pays for the harm it can do. Nobody can hurt more than they fired.
  pay(k, to, cost, cap, debt) {
    const t = this.fuel.get(k) || 0,
      u = Math.max(this.used.get(k + '>' + to) || 0, t - cap);
    // on credit only once that gun was seen firing
    if (u + cost > t + (this.fired.has(k) ? debt : 0)) {
      return false;
    }
    this.used.set(k + '>' + to, u + cost);
    return true;
  }
  drives(who, kind) {
    const r = this.rode.get(who);
    return G.vehicles?.of?.(who)?.kind === kind || (!!r && r.kind === kind && now() - r.t < 8);
  }
  /** d has passed the schema. from: the sender's id. The checks of each kind of event are in ./guard/checks.ts
   * true: run it. false: quietly ignore. 'bad': ignore and count against the sender. 'seen': a fair hit on another */
  event(t: string, d: any, from: string, isHost: boolean): Verdict {
    return judgeEvent(this, t, d, from, isHost);
  }
  // is this new position reachable since the last one we accepted?
  move(track, p, t) {
    if (!track.ok || t < track.free) {
      track.ok = p;
      track.at = t;
      return true;
    }
    const [a, b, c] = track.ok,
      d = Math.hypot(p[0] - a, p[1] - b, p[2] - c);
    if (d > SLACK + SPEED * Math.min(3, t - track.at)) {
      return false;
    }
    track.ok = p;
    track.at = t;
    return true;
  }
}
