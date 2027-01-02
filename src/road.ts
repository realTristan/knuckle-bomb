// The reward road: one list of everything that opens, and one currency, bananas.
// G.save.data.bananas is all you ever earned. wallet() is what is left of it after what you opened here and your weapon upgrades.
// G.save.data.own keeps what you have, so a longer or changed road never takes anything back.
//
// New guns, skins, outfits, power ups and streak items join by themselves. Each has a rank, 1 (soon) to 100 (a proud goal).
// One without a rank gets a fixed place from its name.
import * as CORE from './core.ts';
import { POWERS } from './powers.ts';
import { tierOf } from './ranks.ts';
import * as trophies from './trophies.ts';
import { ALL } from './skins/index.ts';
import { GOLD, goldOf } from './skins/i.gold.ts';
import { STYLES, TITLES } from './names.ts';
import * as season from './season.ts';
import { FAN, live } from './creators.ts';
import * as beta from './beta.ts';
// furniture is bought in the hideout, not on the road
import { spent as furnished } from './hideout/items.ts';
import { LISTS, EXTRA } from './extras/list.ts';
import type { SkinEntry } from './types/shop.ts';
const { G, WEAPONS, GUNS, SKINS, FITS } = CORE;
const SKIN_LIST: SkinEntry[] = ALL;
// what the five upgrades of a weapon cost, see upgrades.js
export const UPS = [100, 250, 600, 1500, 4000];

export const KINDS = ['gun', 'skin', 'avatar', 'tag', 'power', 'streak', ...EXTRA];
// everybody has these from the first minute
export const START = [
  'gun:minigun',
  'gun:shotgun',
  'gun:sniper',
  'gun:boomerang',
  'skin:0',
  'avatar:0',
  'tag:0',
  'power:' + Object.keys(POWERS)[0],
  'streak:piano',
];
const RANK = {
  rpg: 1,
  bees: 6,
  toaster: 12,
  glove: 19,
  bubble: 27,
  freeze: 35,
  flame: 43,
  plunger: 51,
  boombox: 60,
  jam: 72,
  disco: 86,
  blackhole: 30,
  nuke: 80,
};
const FIRST = 40,
  LAST = 50000,
  LAST_KEY = 'nukelauncher',
  LAST_ID = 'gun:' + LAST_KEY;

const hash = (s) => {
  let h = 7;
  for (const c of s) {
    h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  }
  return 1 + (h % 99);
};
const rank = (k, x) => x?.rank ?? RANK[k] ?? hash(k);
// which prestige gives it, 0 for everything else. Nothing else opens those
export const presOf = (kind, key) => {
  if (kind == 'skin') {
    return SKIN_LIST[key]?.pres | 0;
  }
  if (kind == 'avatar') {
    return FITS[key]?.[2].pres | 0;
  }
  if (kind == 'tag') {
    return Number(STYLES[key]?.[6]) | 0;
  }
  if (kind == 'title') {
    return Number(TITLES[key]?.[1] == 'pr' && TITLES[key][2]) | 0;
  }
  return Number(LISTS[kind]?.[key]?.[2]) | 0;
};
// which goal of Zombies and Horror gives it (js/trophies.js), 0 for everything else
export const wonOf = (kind, key) => {
  if (kind == 'skin') {
    return SKIN_LIST[key]?.won | 0;
  }
  return (kind == 'avatar' ? FITS[key]?.[2].won : LISTS[kind]?.[key]?.[3]) | 0;
};
// which creator level gives it (js/creators.js), FAN for what a fan link gives, 0 for everything else
export const creOf = (kind, key) => {
  if (kind == 'skin') {
    return SKIN_LIST[key]?.cre | 0;
  }
  if (kind == 'avatar') {
    return FITS[key]?.[2].cre | 0;
  }
  if (kind == 'tag') {
    return Number(STYLES[key]?.[7]) | 0;
  }
  if (kind == 'title') {
    return Number(TITLES[key]?.[1] == 'cre' && TITLES[key][2]) | 0;
  }
  return Number(LISTS[kind]?.[key]?.[4]) | 0;
};
// 1 for the beta tester rewards (beta.ts): everybody with the mark in the save has them, nobody else ever will
export const betaOf = (kind, key) => {
  if (kind == 'skin') {
    return SKIN_LIST[key]?.beta ? 1 : 0;
  }
  if (kind == 'avatar') {
    return FITS[key]?.[2].beta | 0;
  }
  if (kind == 'title') {
    return TITLES[key]?.[1] == 'beta' ? 1 : 0;
  }
  return Number(LISTS[kind]?.[key]?.[5]) | 0;
};
// without a YouTube key there is no creator program, so its locked cards are not shown
export const listed = (kind, key) =>
  (!creOf(kind, key) && wonOf(kind, key) != trophies.SNAP) || live() || owns(kind, key);
export const onlyEarned = (kind, key) =>
  !!(presOf(kind, key) || wonOf(kind, key) || creOf(kind, key) || betaOf(kind, key));
// those four kinds are yours by what the save d says and by nothing else: true or false, null for everything else
export function earned(d, kind, key) {
  const pr = presOf(kind, key),
    w = wonOf(kind, key),
    c = creOf(kind, key);
  // the secret code has nothing to do with these
  if (betaOf(kind, key)) {
    return beta.has(d);
  }
  if (c) {
    return c == FAN ? d.fan === true : (d.creator?.level | 0) >= c;
  }
  if (pr) {
    return (d.rank?.pr | 0) >= pr;
  }
  if (w == trophies.BLUE && d.all === true) {
    return true;
  }
  return w ? trophies.done(d.won, w) : null;
}
// rank, prestige and won skins are not on the road
const place = (l) =>
  l
    .map((s, i) => [i, s])
    .filter(([i]) => l != SKINS || (!tierOf(i) && (!CORE.SHELF || CORE.SHELF.includes(i))))
    .sort((a, b) => a[1][1] - b[1][1] || a[0] - b[0]);
// [kind, key, name] of everything there is, each kind from common to special
function everything() {
  const by = (kind, o, keys) =>
    keys
      .map((k) => ({ kind, key: k, name: o[k].n, r: rank(k, o[k]) }))
      .sort((a, b) => a.r - b.r || (a.key < b.key ? -1 : 1));
  const flat = (kind, l) =>
    place(l)
      .filter(([i]) => !onlyEarned(kind, i))
      .map(([i, s]) => ({ kind, key: String(i), name: s[0] }));
  return [
    by('gun', WEAPONS, GUNS),
    flat('skin', SKINS),
    flat('avatar', FITS),
    flat('tag', STYLES),
    by('power', POWERS, Object.keys(POWERS)),
    by(
      'streak',
      WEAPONS,
      Object.keys(WEAPONS).filter((k) => WEAPONS[k].power),
    ),
    // dances, trails and the like, without the plain one at 0
    ...EXTRA.map((kind) =>
      LISTS[kind]
        .map(([name, r], i) => ({ kind, key: String(i), name, r }))
        .slice(1)
        .filter((x) => !onlyEarned(kind, x.key))
        .sort((a, b) => a.r - b.r),
    ),
  ].map((l) =>
    l.filter(
      (x) =>
        !START.includes(x.kind + ':' + x.key) &&
        x.kind + ':' + x.key != LAST_ID &&
        !season.SEASONAL.has(x.kind + ':' + x.name),
    ),
  );
}
// Every kind is spread over the whole road, short lists a little towards the start, and never the same kind twice in a row
// while there is another way
export function mix(lists) {
  const most = Math.max(...lists.map((l) => l.length)),
    out = [];
  const left = lists.map((l) =>
    l.map((x, i) => ({ ...x, at: ((i + 0.5) / l.length) ** (1.6 - (0.6 * l.length) / most) })),
  );
  let last = null;
  for (let n = left.reduce((a, l) => a + l.length, 0); n; n--) {
    const open = left.filter((l) => l.length && l[0].kind != last);
    // one kind may be so many that it has to go now, or only it would be left at the end
    const l =
      open.find((l) => l.length * 2 > n) || open.sort((a, b) => a[0].at - b[0].at)[0] || left.find((l) => l.length);
    const x = l.shift();
    last = x.kind;
    out.push({ id: x.kind + ':' + x.key, kind: x.kind, key: x.key, name: x.name });
  }
  return out;
}
// round numbers, but never so round that a step gets shorter than the one before
const roundTo = (step: number) => {
  if (step < 60) {
    return 5;
  }
  if (step < 300) {
    return 10;
  }
  return step < 600 ? 50 : 100;
};
// The one price curve: the first thing costs FIRST, each step is a bit longer than the one before, the last thing costs LAST.
// Reckoned with 90 bananas for an average match of five minutes (an estimate, not measured): something in the first match,
// 11 things in the first hour on a road of 38 and 19 on one of 112, and about 550 matches to the end.
// node dev/road.check.js table prints all of it
export function prices(n) {
  const sum = (r) => (FIRST * (r ** n - 1)) / (r - 1);
  let lo = 1.000001,
    hi = 9;
  for (let i = 0; i < 60; i++) {
    const r = (lo + hi) / 2;
    if (sum(r) < LAST) {
      lo = r;
    } else {
      hi = r;
    }
  }
  return Array.from({ length: n }, (_, i) => {
    const v = n < 2 ? FIRST : (FIRST * (lo ** (i + 1) - 1)) / (lo - 1),
      step = FIRST * lo ** i,
      s = roundTo(step);
    return Math.round(v / s) * s;
  });
}
let road = null;
export function items() {
  if (road) {
    return road;
  }
  road = mix(everything());
  // the nuke launcher is the very last thing there is. Never two of a kind in a row, so something else goes before it
  if (road.at(-1).kind == 'gun') {
    road.push(
      ...road.splice(
        road.findLastIndex((x, i) => x.kind != 'gun' && road[i - 1]?.kind != road[i + 1]?.kind),
        1,
      ),
    );
  }
  road.push({ id: LAST_ID, kind: 'gun', key: LAST_KEY, name: WEAPONS[LAST_KEY].n });
  const p = prices(road.length);
  // price: all of the road up to here. cost: this step alone, which is what you pay
  road.forEach((x, i) => {
    x.price = p[i];
    x.cost = p[i] - (p[i - 1] || 0);
  });
  return road;
}
export const find = (id) => items().find((x) => x.id == id);

// ---------- what you have ----------
// the one place that answers whether something is yours, by the save d.
// Careful: the secret code opens nothing that a rank, a prestige, Zombies, Horror or a season gives
export function ownsIn(d, kind, key) {
  const e = earned(d, kind, key);
  if (e != null) {
    return e;
  }
  // a rank skin is yours once you have been there
  const tier = kind == 'skin' && tierOf(key);
  if (tier) {
    return (d.rank?.best | 0) >= tier;
  }
  const of = { tag: STYLES, avatar: FITS, title: TITLES }[kind];
  return (d.all === true && !season.SEASONAL.has(kind + ':' + of?.[key]?.[0])) || d.own.includes(kind + ':' + key);
}
export const owns = (kind, key, gun?) => {
  const d = G.save.data;
  // the gold finish belongs to one gun at a time, and only its splats give it
  if (kind == 'skin' && +key === GOLD) {
    return !!gun && goldOf(d, gun);
  }
  return ownsIn(d, kind, key);
};
export const skinName = (i) => SKINS[i]?.[0];
export const owned = (kind, all?) =>
  (kind == 'power'
    ? Object.keys(POWERS)
    : Object.keys(WEAPONS).filter((k) => !WEAPONS[k].power == (kind == 'gun'))
  ).filter((k) => all || owns(kind, k));
// the streak items the banana meter may hand you: yours, less those switched off in the locker
export const streaks = (all?) => {
  const l = owned('streak', all),
    on = l.filter((k) => !G.save.data.streaksOff?.includes(k));
  return on.length ? on : l;
};
export const next = () => (G.save.data.all ? null : items().find((x) => !owns(x.kind, x.key)) || null);

const MOST = 1e7;
export const count = (v) => (typeof v === 'number' && v > 0 ? Math.min(MOST, Math.floor(v)) : 0);
export function earn(n) {
  const d = G.save.data;
  d.bananas = count(d.bananas + n);
  season.add(d, n);
  grant(d);
}
// the rewards of a season: free, and yours once its bananas are earned. key is the place in STYLES, TITLES or FITS
const placeOf = (kind, name) => {
  const titles = kind == 'title' ? TITLES : FITS;
  return (kind == 'tag' ? STYLES : titles).findIndex((x) => x[0] == name);
};
export const seasonRewards = (n = season.seasonIx()) =>
  season.rewardsOf(n).map((r) => {
    const key = placeOf(r.kind, r.name);
    return { ...r, key, id: r.kind + ':' + key };
  });
// what was just reached, for the results
export const reached = [];
function grant(d) {
  const got = season.gotNow(d);
  for (const r of seasonRewards()) {
    if (got >= r.at && !d.own.includes(r.id)) {
      d.own.push(r.id);
      reached.push(r);
    }
  }
}
// What is left to spend. Nothing keeps count of it: it is all you ever earned, less what the things you have did cost,
// so a save and a second tab can never disagree about it
export function wallet(d = G.save.data) {
  let n = d.bananas;
  for (const x of items()) {
    if (d.own.includes(x.id)) {
      n -= x.cost;
    }
  }
  // a step costs its price, and half of it again for every time you changed it (upgrades.js)
  for (const k in d.ups) {
    if (Array.isArray(d.ups[k])) {
      for (let i = Math.min(d.ups[k].length, UPS.length); i--;) {
        n -= UPS[i] * (1 + (d.ups[k][i] >> 1) / 2);
      }
    }
  }
  n -= furnished(d.den);
  return Math.max(0, n);
}
// what stands between you and x: everything before it has to be opened first
export const need = (x) => {
  let n = 0;
  for (const q of items()) {
    if (!owns(q.kind, q.key)) {
      n += q.cost;
    }
    if (q == x) {
      break;
    }
  }
  return n;
};
// the same by id, 0 for what is not on the road: this is the price a locked card shows
export const priceOf = (id) => {
  const x = find(id);
  return x ? need(x) : 0;
};
export const progress = (x, have = wallet()) => Math.min(1, have / need(x));
// fresh waits until a screen has shown it
export const fresh = [];
// opens the next thing, if you can pay for it
export function unlock() {
  const x = next();
  if (!x || wallet() < x.cost) {
    return null;
  }
  G.save.data.own.push(x.id);
  fresh.push(x);
  buy();
  return x;
}
export function buy() {
  G.save.write();
  G.local('purse');
}
// any save in, a good one out. A key this page does not know stays: another version of the game may
export function clean(d) {
  const own = (Array.isArray(d.own) ? d.own : [])
    .filter(
      (k) =>
        typeof k === 'string' && /^(gun|skin|avatar|tag|title|power|streak|dance|trail|entry|pet):\w{1,24}$/.test(k),
    )
    .slice(0, 600);
  return { bananas: count(d.bananas), own: [...new Set([...START, ...own])] };
}
