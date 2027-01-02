// What a match tells the ranks: who played, knockouts, placing, leaving, and the goals of Zombies and Horror.
// Read src/career.ts first. It owns m (this match) and writes save.rank and save.runs through ranks.ts, save.won through
// trophies.ts and save.owes. Each page counts for itself, from events every page gets. Nothing is sent.
//
// Careful:
// - m.done must be true once paid, or a match pays twice (results drawn again, leaving after the end).
// - A new mode must be decided here: paid in over(), or put aside like variants, Zombies and the cup. costly() lists
//   the modes where leaving is a loss.
// - Closing the page mid match is noted in save.owes and paid at the next start (settle). save.owes must be kept by
//   cleanSave and ranks.cleanOwes: it was dropped once, and reloading a lost match cost nothing. A 1v1 whose seat is
//   still held is paid only if the page does not get back into it.
// - What counts as played is asked of played.ts.
import { G } from '../core.ts';
import * as road from '../road.ts';
import * as ranks from '../ranks.ts';
import * as trophies from '../trophies.ts';
import { played, escapedWithIt } from '../played.ts';
import { data, level } from './who.ts';
import { forget, tell, why } from './results.ts';
import type { Tally } from '../types/shop.ts';

/** seconds: leaving before this costs nothing */
const LEAVE = 60;
// ---------- what a match tells ----------
/** the match in progress, as far as ranks care */
let m: Tally = { done: true };
/** the most kills in one life, in this match */
export const lifeBest = () => m.ko | 0;
function pay(result) {
  m.done = true;
  const report = ranks.after(data(), { ...result, people: m.people, level: m.level, ko: m.ko, koWas: m.koWas });
  tell(report);
  if (!report) {
    return;
  }
  G.save.write();
  // a new rank skin also gets the big picture
  const i = report.skin;
  if (i != null) {
    road.fresh.push({ id: 'skin:' + i, kind: 'skin', key: String(i), name: road.skinName(i) });
  }
}
const players = () => [...G.players.values()].filter((p) => !p.dummy);
export function started() {
  if (held) {
    // back at my 1v1, or something else started: then it was left after all
    if (G.mode == 'duel' && performance.now() < held) {
      delete data().owes;
      G.save.write();
    } else {
      charge();
    }
    held = 0;
  }
  forget();
  fresh = [];
  // the easiest the bots were counts
  m = {
    done: G.mode == 'practice' || G.mode == 'den',
    level: data().set.bots,
    people: players().some((p) => !p.bot && p.id != G.me),
    ko: 0,
    koWas: data().runs.koBest,
    told: false,
    rounds: 0,
    wins: 0,
    round: 0,
    beast: false,
  };
  ranks.down(data());
}
/** Horror: did at least half of my rounds go my way (G.horrorWon). */
export const survived = () => m.wins > 0 && m.wins * 2 >= m.rounds;
const EASE = ['easy', 'medium', 'hard'];
export function over() {
  const res = G.rules.results;
  if (m.done || !res || G.phase != 'results' || !res.ranks.some((r) => r.id == G.me)) {
    return;
  }
  const mode = G.mode;
  const t = G.rules.take.t,
    off = () => {
      m.done = true;
    };
  // nothing at all for a game that does not count
  if (!played() || (mode == 'horror' && !m.rounds)) {
    return off();
  }
  if (G.cup?.on) {
    ranks.today(data());
    G.save.write();
    return off();
  }
  // a mode without rank points
  if ((G.variant && !G.variant.ranked) || mode == 'zombie') {
    why(mode == 'zombie' ? 'Zombies gives no rank points' : 'Party games give no rank points');
    ranks.today(data());
    G.save.write();
    return off();
  }
  // others count as people when they play, not when they only stand there
  if (G.variant?.ranked) {
    // only rivals count: a friend at my side and bots against us is a fight against bots
    m.people &&= res.ranks.some((r) => !r.bot && G.variants.foe(G.self(), r.id));
  } else if (mode == 'match') {
    m.people &&= res.ranks.some((r) => r.id != G.me && !r.bot && r.score > 0);
  }
  if (EASE.indexOf(data().set.bots) < EASE.indexOf(m.level)) {
    m.level = data().set.bots;
  }
  if (mode == 'horror') {
    horrorWin();
  }
  pay({
    // a team win is worth what a 1v1 is
    mode: G.variant?.ranked ? 'duel' : mode,
    place: res.place,
    of: res.ranks.length,
    won: mode == 'horror' ? survived() : res.won,
    draw: mode == 'duel' ? res.winner == null : !!G.variant?.ranked && res.kind?.team < 0,
    late: G.time - t > LEAVE,
    short: G.goal < 150,
  });
}
const asDuel = () => (G.variant?.ranked ? 'duel' : G.mode);
// leaving now is a last place or a lost 1v1. The first minute is free, and Horror has nothing to lose
/** True when leaving now would cost: the pause menu warns with it. */
export const costly = () =>
  !m.done &&
  !G.watch?.viewer &&
  !G.cup?.on &&
  ['match', 'duel'].includes(G.mode) &&
  (!G.variant || G.variant.ranked) &&
  G.phase == 'play' &&
  !G.net?.waiting &&
  G.rules.take.t > LEAVE;
// I pressed Leave. A line that broke or a host that left never comes here
/** Leave was pressed in a match. */
export function quit() {
  if (!costly()) {
    return;
  }
  const n = Math.max(2, players().length);
  pay({ mode: asDuel(), place: n, of: n, left: true, short: G.goal < 150 });
}
// closing or loading the page again is leaving too: noted now, paid at the next start
export function closing() {
  if (!costly()) {
    return;
  }
  const n = Math.max(2, players().length);
  data().owes = { mode: asDuel(), place: n, of: n, left: true, short: G.goal < 150, level: m.level, people: m.people };
  G.save.write();
}
/** set while a 1v1 may still get its seat back: until when */
let held = 0;
function charge() {
  const o = data().owes;
  if (!o) {
    return;
  }
  delete data().owes;
  ranks.after(data(), { ...o, ko: 0, koWas: 0 });
  G.save.write();
}
export function settle() {
  const o = data().owes;
  // a 1v1 page that was loaded again goes back to its seat, which the relay keeps for some seconds (net/reconnect.ts)
  let seat = null;
  try {
    seat = JSON.parse(sessionStorage.getItem('mm.seat'));
  } catch {}
  if (o?.mode == 'duel' && Date.now() - seat?.at < 25000) {
    held = performance.now() + 30000;
    return;
  }
  charge();
}
export function splat({ id, by }) {
  if (G.phase != 'play' || (G.mode != 'match' && G.mode != 'duel')) {
    return;
  }
  if (id == G.me) {
    ranks.down(data());
    m.told = false;
    return;
  }
  if (by != G.me || G.players.get(id)?.dummy) {
    return;
  }
  const beat = ranks.knock(data()),
    n = data().runs.ko;
  m.ko = Math.max(m.ko, n);
  if (!beat) {
    return;
  }
  G.save.write();
  if (m.told || n < 2) {
    return;
  }
  m.told = true;
  G.ui?.banner?.('New best', n + ' kills in one life');
}
// Horror is won when at least half of my rounds went my way
export function round({ n, win }) {
  const s = G.horror?.s;
  if (
    G.mode != 'horror' ||
    !s ||
    s.phase != 'end' ||
    s.n != n ||
    m.round == n ||
    win == 'left' ||
    !s.ids.includes(G.me)
  ) {
    return;
  }
  m.round = n;
  m.rounds++;
  if (s.monster == G.me && win == 'monster') {
    m.beast = true;
  }
  if (
    s.monster == G.me
      ? win == 'monster'
      : s.out?.[G.me] != null || (G.horror.role(G.me) == 'runner' && win != 'monster')
  ) {
    m.wins++;
  }
}

// ---------- what only Zombies and Horror give, see src/trophies.ts ----------
let fresh = [];
// what this game just opened, for the results
export const justWon = () => fresh;
function tally(keys, game) {
  const got = trophies.count(data(), keys, game);
  fresh.push(...got);
  if (keys.length) {
    G.save.write();
  }
}
// a splat of mine that counts (stats.ts)
export function another() {
  if (trophies.splat(data())) {
    fresh.push(trophies.BLUE);
    G.save.write();
    G.ui?.toast?.('Blue Monk is yours, wear it in the locker');
    G.audio?.play?.('crown', { own: true });
  }
}
// I splatted a real creator online (stats.ts): the pet, once and for ever
export function gotCreator() {
  if (trophies.snap(data())) {
    fresh.push(trophies.SNAP);
    G.save.write();
    G.ui?.toast?.('You got a creator. Paparazzi is yours');
    G.audio?.play?.('crown', { own: true });
  }
}
// the host says who got away, and that cannot be taken back: counted there and then, whoever leaves after it keeps it
export function escaped({ ids }) {
  if (G.mode != 'zombie' || m.done || !ids.includes(G.me) || !escapedWithIt()) {
    return;
  }
  tally(
    ['esc', ...(level() == 'hard' ? ['escHard'] : []), ...(G.zombies.hardcore ? ['escCore'] : [])],
    'z' + G.escape.seed,
  );
}
// at the end of a Horror game, for whoever was there for half of its rounds or more
function horrorWin() {
  const s = G.horror?.s;
  if (!s || m.rounds * 2 < s.n) {
    return;
  }
  const won = survived() ? ['hor', ...(level() == 'hard' ? ['horHard'] : [])] : [];
  tally([...won, ...(m.beast ? ['horBeast'] : [])], 'h' + s.seed);
}

// a new round of a 1v1 is a new life
export function spawned({ id }) {
  if (id == G.me && G.mode == 'duel') {
    ranks.down(data());
    m.told = false;
  }
}
// a person who joins in the middle makes it a match against people
export function joined({ id }) {
  if (G.players.get(id)?.bot === false && id != G.me) {
    m.people = true;
  }
}
