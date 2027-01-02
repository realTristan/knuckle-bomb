// Horror: the state for somebody who joins in the middle. The host calls snapshot(), the newcomer restore(), and from then on
// the messages keep both equal. restore() gets data from the network: check every value, trust nothing.
// Careful: every field of D that a late screen needs must be in both functions. The times of D are moments on the clock
// of the match and go as they are: without them a new host forgot who was blind, stunned or waiting, and since when
// somebody sat in a wardrobe.
import { on, D, KINDS, G, P, num, HUNT, REVEAL, people, LIVES, BAG, BACK, GUNS, MOST, WINS, END, WAIT } from './state.ts';
import * as jobs from './jobs.ts';
import { arr, clamp, V } from '../core.ts';
import { begin } from './rounds.ts';
import { place } from './places.ts';

// one moment per player, and the moments of the whole round
const EACH = ['since', 'safe', 'burst', 'slow', 'dazed', 'seen'],
  ALL = ['blind', 'mark', 'stunAt', 'sore', 'dash'];
const moment = (x) => Math.min(num(x), G.time + 60);
// ---------- late joiners ----------
export function snapshot() {
  if (!on()) {
    return null;
  }
  const { n, of, phase, monster, seed, at, ids, win, endT, hits, free, bag, paid } = D;
  return {
    n,
    of,
    phase,
    monster,
    seed,
    at,
    ids: [...ids],
    win,
    endT,
    kind: KINDS.indexOf(D.kind),
    jobs: jobs.snap(D),
    in: { ...D.in },
    out: { ...D.out },
    strings: D.strings.map((q) => [...arr(q.p), +q.yaw.toFixed(2), q.n]),
    off: { ...D.off },
    hits: { ...hits },
    free: { ...free },
    bag: structuredClone(bag),
    paid,
    hp: D.hp,
    gun: structuredClone(D.gun),
    turns: D.items.map((q) => q.t || 0),
    away: D.items.map((q) => Math.max(0, +(q.back - G.time).toFixed(1))),
    peels: D.peels.map((q) => arr(q.p)),
    used: { ...D.used },
    ...Object.fromEntries(EACH.map((k) => [k, { ...D[k] }])),
    ...Object.fromEntries(ALL.map((k) => [k, D[k]])),
  };
}
// A late joiner takes over the state.
export function restore(s) {
  if (
    !on() ||
    !s ||
    typeof s !== 'object' ||
    !Number.isInteger(s.n) ||
    s.n < 1 ||
    s.n < D.n ||
    !P(s.monster) ||
    !Array.isArray(s.ids)
  ) {
    return;
  }
  if (s.n > D.n) {
    begin(
      { n: s.n, of: clamp(s.of | 0, 1, 12), m: s.monster, seed: num(s.seed), at: num(s.at), ids: s.ids.slice(0, 12) },
      true,
    );
    // came in the middle of a round: say why there is nothing to hold
    if (!s.ids.includes(G.me) && s.phase == 'hunt') {
      G.ui?.banner?.('You are a ghost', 'Until the next round');
    }
  }
  D.at = clamp(num(s.at), G.time - HUNT - 9, G.time + REVEAL + 1);
  G.endsAt = D.at + HUNT;
  D.paid = clamp(num(s.paid) | 0, 0, 12);
  for (const p of people()) {
    const o = (k) => (s[k] && Object.hasOwn(s[k], p.id) ? s[k][p.id] : null),
      b = o('bag');
    D.hits[p.id] = clamp(num(o('hits')) | 0, 0, LIVES);
    D.off[p.id] = o('off') === true;
    D.since[p.id] = G.time;
    for (const k of EACH) {
      if (o(k) != null) {
        D[k][p.id] = moment(o(k));
      }
    }
    for (const k of Object.keys(WAIT)) {
      if (s.used && Object.hasOwn(s.used, p.id + k)) {
        D.used[p.id + k] = moment(s.used[p.id + k]);
      }
    }
    if (o('free') != null) {
      D.free[p.id] = num(o('free'));
    }
    D.bag[p.id] = { bat: clamp(num(b?.bat) | 0, 0, BAG), peel: clamp(num(b?.peel) | 0, 0, BAG) };
  }
  for (const k of ALL) {
    D[k] = moment(s[k]);
  }
  D.items.forEach((q, i) => {
    const gun = q.k == 'gun';
    if (gun) {
      q.t = clamp(num(s.turns?.[i]) | 0, 0, 30);
      place(q, i);
    }
    q.back = G.time + clamp(num(s.away?.[i]), 0, gun ? HUNT : BACK);
    if (gun) {
      q.up = G.time >= q.back;
    }
  });
  D.gun = {};
  for (const p of people()) {
    const g = s.gun && Object.hasOwn(s.gun, p.id) ? s.gun[p.id] : null;
    if (g && Object.hasOwn(GUNS, g.w)) {
      D.gun[p.id] = {
        w: g.w,
        n: clamp(num(g.n) | 0, 0, GUNS[g.w][0]),
        dmg: clamp(num(g.dmg), 0, GUNS[g.w][0] * GUNS[g.w][1]),
      };
    }
  }
  if (KINDS[s.kind]) {
    D.kind = KINDS[s.kind];
  }
  D.jobs.forEach((j, i) => {
    j.at = clamp(num(s.jobs?.[i]), 0, jobs.JOB);
    j.done = j.at >= jobs.JOB;
  });
  D.open = D.need > 0 && jobs.done(D) >= D.need;
  D.in = {};
  D.out = {};
  for (const p of people()) {
    const o = (k) => (s[k] && Object.hasOwn(s[k], p.id) ? s[k][p.id] : null),
      i = o('in');
    if (Number.isInteger(i) && D.hides[i]) {
      D.in[p.id] = i;
    }
    if (o('out') != null) {
      D.out[p.id] = num(o('out'));
    }
  }
  D.strings = (Array.isArray(s.strings) ? s.strings : [])
    .slice(0, 6)
    .filter((q) => Array.isArray(q) && q.length == 5 && q.every((x) => Number.isFinite(x)))
    .map((q) => ({ p: V(q[0], q[1], q[2]), yaw: q[3], n: q[4] & 63 }));
  D.sn = D.strings.at(-1)?.n || 0;
  D.hp = clamp(num(s.hp, D.hpMax), 0, D.hpMax);
  if (P(D.monster)) {
    P(D.monster).hp = (100 * D.hp) / D.hpMax;
  }
  D.peels = (Array.isArray(s.peels) ? s.peels : [])
    .slice(0, MOST)
    .filter((q) => Array.isArray(q) && q.length == 3 && q.every((x) => isFinite(x)))
    .map((q) => ({ p: V(...q), t: G.time }));
  if (s.phase == 'end') {
    Object.assign(D, { phase: 'end', win: WINS.includes(s.win) ? s.win : 'left', endT: END });
  } else if (G.time >= D.at) {
    D.phase = 'hunt';
  }
}
