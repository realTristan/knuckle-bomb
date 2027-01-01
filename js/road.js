// The reward road: one list of everything that opens, and one currency, bananas.
// G.save.data.bananas is all you ever earned. It is never spent: whatever it reaches on the road is yours.
// G.save.data.own keeps what you have, so a longer or changed road never takes anything back.
//
// New guns, skins, outfits, power ups and streak items join by themselves. Each has a rank, 1 (soon) to 100 (a proud goal).
// One without a rank gets a fixed place from its name.
import * as CORE from './core.js';
import { POWERS } from './powers.js';
import { tierOf } from './ranks.js';
import { STYLES } from './names.js';
const { G, WEAPONS, GUNS, SKINS, FITS } = CORE;

export const KINDS = ['gun', 'skin', 'avatar', 'tag', 'power', 'streak'];
// everybody has these from the first minute
export const START = ['gun:minigun', 'gun:shotgun', 'gun:sniper', 'gun:boomerang', 'skin:0', 'avatar:0', 'tag:0', 'power:' + Object.keys(POWERS)[0], 'streak:piano'];
const RANK = { rpg: 1, bees: 6, toaster: 12, glove: 19, bubble: 27, freeze: 35, flame: 43, plunger: 51, boombox: 60, jam: 72, disco: 86, blackhole: 30, nuke: 80 };
const FIRST = 40, LAST = 50000, LAST_KEY = 'nukelauncher', LAST_ID = 'gun:' + LAST_KEY;

const hash = s => { let h = 7; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return 1 + h % 99; };
const rank = (k, x) => x?.rank ?? RANK[k] ?? hash(k);
// rank skins are not on the road, only a rank gives them
const place = l => l.map((s, i) => [i, s]).filter(([i]) => l != SKINS || !tierOf(i) && (!CORE.SHELF || CORE.SHELF.includes(i))).sort((a, b) => a[1][1] - b[1][1] || a[0] - b[0]);
// [kind, key, name] of everything there is, each kind from common to special
function everything() {
  const by = (kind, o, keys) => keys.map(k => ({ kind, key: k, name: o[k].n, r: rank(k, o[k]) })).sort((a, b) => a.r - b.r || (a.key < b.key ? -1 : 1));
  const flat = (kind, l) => place(l).map(([i, s]) => ({ kind, key: String(i), name: s[0] }));
  return [by('gun', WEAPONS, GUNS), flat('skin', SKINS), flat('avatar', FITS), flat('tag', STYLES), by('power', POWERS, Object.keys(POWERS)),
    by('streak', WEAPONS, Object.keys(WEAPONS).filter(k => WEAPONS[k].power))].map(l => l.filter(x => !START.includes(x.kind + ':' + x.key) && x.kind + ':' + x.key != LAST_ID));
}
// Every kind is spread over the whole road, short lists a little towards the start, and never the same kind twice in a row
// while there is another way
export function mix(lists) {
  const most = Math.max(...lists.map(l => l.length)), out = [];
  const left = lists.map(l => l.map((x, i) => ({ ...x, at: ((i + .5) / l.length) ** (1.6 - .6 * l.length / most) })));
  let last = null;
  for (let n = left.reduce((a, l) => a + l.length, 0); n; n--) {
    const open = left.filter(l => l.length && l[0].kind != last);
    // one kind may be so many that it has to go now, or only it would be left at the end
    const l = open.find(l => l.length * 2 > n) || open.sort((a, b) => a[0].at - b[0].at)[0] || left.find(l => l.length);
    const x = l.shift();
    last = x.kind;
    out.push({ id: x.kind + ':' + x.key, kind: x.kind, key: x.key, name: x.name });
  }
  return out;
}
// The one price curve: the first thing costs FIRST, each step is a bit longer than the one before, the last thing costs LAST.
// Reckoned with 90 bananas for an average match of five minutes (an estimate, not measured): something in the first match,
// 11 things in the first hour on a road of 38 and 19 on one of 112, and about 550 matches to the end.
// node dev/road.check.js table prints all of it
export function prices(n) {
  const sum = r => FIRST * (r ** n - 1) / (r - 1);
  let lo = 1.000001, hi = 9;
  for (let i = 0; i < 60; i++) { const r = (lo + hi) / 2; sum(r) < LAST ? lo = r : hi = r; }
  return Array.from({ length: n }, (_, i) => {
    const v = n < 2 ? FIRST : FIRST * (lo ** (i + 1) - 1) / (lo - 1), step = FIRST * lo ** i, s = step < 60 ? 5 : step < 300 ? 10 : step < 600 ? 50 : 100; // round numbers, but never so round that a step gets shorter
    return Math.round(v / s) * s;
  });
}
let road = null;
export function items() {
  if (road) return road;
  road = mix(everything());
  // the nuke launcher is the very last thing there is. Never two of a kind in a row, so something else goes before it
  if (road.at(-1).kind == 'gun') road.push(...road.splice(road.findLastIndex((x, i) => x.kind != 'gun' && road[i - 1]?.kind != road[i + 1]?.kind), 1));
  road.push({ id: LAST_ID, kind: 'gun', key: LAST_KEY, name: WEAPONS[LAST_KEY].n });
  const p = prices(road.length);
  road.forEach((x, i) => { x.price = p[i]; });
  return road;
}
export const find = id => items().find(x => x.id == id);

// ---------- what you have ----------
// the one place that answers whether something is yours
export const owns = (kind, key) => {
  const d = G.save.data, tier = kind == 'skin' && tierOf(key);
  // a rank skin is yours once you have been there
  return tier ? (d.rank?.best | 0) >= tier : d.all === true || d.own.includes(kind + ':' + key); // the secret code opens no rank skin
};
export const skinName = i => SKINS[i]?.[0];
export const owned = (kind, all) => (kind == 'power' ? Object.keys(POWERS) : Object.keys(WEAPONS).filter(k => !WEAPONS[k].power == (kind == 'gun'))).filter(k => all || owns(kind, k));
// the streak items the banana meter may hand you: yours, less those switched off in the locker
export const streaks = all => { const l = owned('streak', all), on = l.filter(k => !G.save.data.streaksOff?.includes(k)); return on.length ? on : l; };
export const next = () => G.save.data.all ? null : items().find(x => !owns(x.kind, x.key)) || null;
// how far along the way from the last thing to the next one
export const progress = x => Math.min(1, G.save.data.bananas / x.price);

const MOST = 1e7;
export const count = v => typeof v == 'number' && v > 0 ? Math.min(MOST, Math.floor(v)) : 0;
export function earn(n) { const d = G.save.data; d.bananas = count(d.bananas + n); }
// hands over what the bananas reached. fresh waits until a screen has shown it
export const fresh = [];
export function settle() {
  const d = G.save.data, got = items().filter(x => x.price <= d.bananas && !d.own.includes(x.id));
  d.own.push(...got.map(x => x.id));
  if (!d.all) fresh.push(...got);
  return got;
}
// any save in, a good one out. A key this page does not know stays: another version of the game may
export function clean(d) {
  const own = (Array.isArray(d.own) ? d.own : []).filter(k => typeof k == 'string' && /^(gun|skin|avatar|tag|power|streak):\w{1,24}$/.test(k)).slice(0, 600);
  return { bananas: count(d.bananas), own: [...new Set([...START, ...own])] };
}
