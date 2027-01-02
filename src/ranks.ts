// Ranks and personal streaks. Plain logic on the save data: no screen and no three.js.
// d.rank = { pr (prestige, 0 to 10, see js/prestige.js), pts, best (highest rank ever reached, 0 to 7), wins, games,
//   s (the season, see js/season.js), top (best rank of this season), at (games when it began), past [[season, best rank]] }
// At a new season the points go one rank down. What the best rank ever opened stays
// d.runs = { win, winBest, ko, koBest, day 'YYYY-MM-DD', days, daysBest }. It is all for show, nothing here is trusted by others
//
// Called by: career/ (screens and what a match tells), road.ts (rank skins), save cleaning in ui.ts, nameplates.
// Owns save.rank and save.runs. Everything works on the d handed in and counts for this page only.
// Careful: every reader goes through ready() or clean(), which also does the change of season. Point values live only
// here (PLACE, DUEL, HORROR, VS, STEP). Prestige is prestige.ts for the names and prestige() here for the rule.
import { ALL } from './skins/index.ts';
import { seasonIx } from './season.ts';
import { MOST } from './prestige.ts';
import type { SkinEntry } from './types/shop.ts';

// c: the bright colour of the badge, dark: what is behind it
export const RANKS = [
  ['Wood', '#d9a066', '#7a4f26'],
  ['Bronze', '#f29a55', '#8a4320'],
  ['Silver', '#e4ebfa', '#6f7ca8'],
  ['Gold', '#ffcb1f', '#a86c00'],
  ['Platinum', '#8ff5e2', '#1e8f86'],
  ['Diamond', '#8fd4ff', '#2459e0'],
  ['Master', '#cf9bff', '#5a24b8'],
  ['Kong', '#ff6aa5', '#9c0f4c'],
].map(([name, c, dark]) => ({ name, c, dark }));
export const KONG = RANKS.length - 1;
// points for one of the three steps of each rank: quick at the bottom, a grind at the top
const STEP = [60, 90, 130, 180, 240, 320, 420],
  START = STEP.reduce((l, n) => [...l, l.at(-1) + 3 * n], [0]);
// points from nothing to Kong
export const KONG_AT = START[KONG];
const tier = (pts) => {
  let i = KONG;
  while (pts < START[i]) {
    i--;
  }
  return i;
};
// rank index -> the skin only that rank gives. A skin says so with tier
export const SKINS: Record<string, any> = {};
(ALL as SkinEntry[]).forEach((s, i) => {
  if (s.tier) {
    SKINS[s.tier] = i;
  }
});
/** Name of skin i. */
export const skinName = (i) => ALL[i].name;
/** 0, or the ranked rank that alone gives skin i. */
export const tierOf = (i) => (ALL as SkinEntry[])[i]?.tier | 0;

const STEPS = ['III', 'II', 'I'];
// the rank over rank i, as it is entered. Only for i below Kong
const above = (i) => (i + 1 == KONG ? RANKS[KONG].name : RANKS[i + 1].name + ' III');
// step: 3, 2, 1 as on the badge, 0 for Kong
export function rankOf(pts) {
  const p = Math.max(0, pts | 0),
    i = tier(p),
    { name } = RANKS[i];
  if (i == KONG) {
    return { i, pts: p, step: 0, name, label: name, into: 1, next: null };
  }
  const size = STEP[i],
    up = p - START[i],
    k = (up / size) | 0;
  return {
    i,
    pts: p,
    step: 3 - k,
    name,
    label: `${name} ${STEPS[k]}`,
    into: (up % size) / size,
    next: {
      label: k < 2 ? `${name} ${STEPS[k + 1]}` : above(i),
      need: size - (up % size),
    },
  };
}
// one rank down, as far into it as before
function lower(pts) {
  const i = tier(pts);
  return i ? Math.round(START[i - 1] + (i == KONG ? 0 : ((pts - START[i]) / STEP[i]) * STEP[i - 1])) : 0;
}

// ---------- the save ----------
const int = (v, max = 1e6) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);
const DAY = /^\d{4}-\d\d-\d\d$/;
/** Any save in, a good one out. Starts a new season when one is due. */
export function clean(d, now = seasonIx()) {
  const a = d?.rank || {},
    b = d?.runs || {},
    known = Number.isInteger(a.s) && a.s > 0;
  let pts = int(a.pts),
    s = known ? a.s : now,
    at = int(a.at);
  const pr = int(a.pr, MOST),
    games = int(a.games),
    had = Math.max(int(a.best, KONG), rankOf(pts).i);
  // a save from before the seasons: all it reached counts for this one
  // after a prestige the best ever must not lift the points again
  const before = pr ? rankOf(pts).i : had;
  let top = known ? Math.max(int(a.top, KONG), rankOf(pts).i) : before;
  pts = Math.max(pts, START[top]);
  const best = Math.max(had, top),
    past = (Array.isArray(a.past) ? a.past : [])
      .filter((q) => Array.isArray(q) && int(q[0]) && Number.isInteger(q[1]) && q[1] >= 0 && q[1] <= KONG)
      .map((q) => [q[0], q[1]])
      .slice(-24);
  if (s < now) {
    // only a season that was played is kept
    if (games > at) {
      past.push([s, top]);
    }
    pts = lower(pts);
    top = rankOf(pts).i;
    s = now;
    at = games;
  }
  return {
    rank: { pr, pts, best, wins: int(a.wins), games, s, top, at, past },
    runs: {
      win: int(b.win),
      winBest: int(b.winBest),
      ko: int(b.ko),
      koBest: int(b.koBest),
      day: typeof b.day === 'string' && DAY.test(b.day) ? b.day : '',
      days: int(b.days),
      daysBest: int(b.daysBest),
    },
  };
}
// a match the page was closed in, still to be paid (career/match.ts): checked, or nothing
export const cleanOwes = (o) =>
  o && (o.mode == 'match' || o.mode == 'duel')
    ? {
        mode: o.mode,
        place: int(o.place, 99) || 1,
        of: int(o.of, 99) || 2,
        left: true,
        short: o.short === true,
        level: ['easy', 'medium', 'hard'].includes(o.level) ? o.level : 'medium',
        people: o.people === true,
      }
    : null;
// the game open in two tabs: the higher prestige has the points, else the one that played more, and no best gets smaller
export function merge(d, other) {
  const a = clean(d),
    b = clean(other),
    x = a.rank,
    y = b.rank;
  const later = y.s > x.s || (y.s == x.s && y.games > x.games);
  if (later) {
    a.runs = {
      ...b.runs,
      winBest: Math.max(a.runs.winBest, b.runs.winBest),
      koBest: Math.max(a.runs.koBest, b.runs.koBest),
      daysBest: Math.max(a.runs.daysBest, b.runs.daysBest),
    };
  }
  if (y.pr > x.pr || (y.pr == x.pr && later)) {
    a.rank = y;
  }
  a.rank.best = Math.max(x.best, y.best);
  a.rank.games = Math.max(x.games, y.games);
  a.rank.wins = Math.max(x.wins, y.wins);
  for (const k of ['winBest', 'koBest', 'daysBest']) {
    a.runs[k] = Math.max(a.runs[k], b.runs[k]);
  }
  Object.assign(d, clean(a));
}
const ready = (d) => {
  if (!d.runs || !(d.rank?.s >= seasonIx())) {
    Object.assign(d, clean(d));
  }
  return d;
};

// ---------- prestige: only at Kong. The rank starts over, the best ever stays, so nothing unlocked is lost ----------
export const canPrestige = (d) => {
  const r = ready(d).rank;
  return r.pr < MOST && rankOf(r.pts).i == KONG;
};
// the new prestige, 0 when it can not be done
export function prestige(d) {
  if (!canPrestige(d)) {
    return 0;
  }
  const r = d.rank;
  r.pts = r.top = 0;
  return ++r.pr;
}

// ---------- days, by the local date ----------
export const dayOf = (t = new Date()) =>
  `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const before = (day) => {
  const [y, m, n] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, n - 1));
};
// a missed day just starts again
export const daysNow = (d, today = dayOf()) => ([today, before(today)].includes(ready(d).runs.day) ? d.runs.days : 0);

// played today. Gives the new best when it is one
export function today(d, day = dayOf()) {
  const { runs } = ready(d);
  if (runs.day == day) {
    return 0;
  }
  runs.days = runs.day == before(day) ? runs.days + 1 : 1;
  runs.day = day;
  if (runs.days <= runs.daysBest) {
    return 0;
  }
  return (runs.daysBest = runs.days);
}

// ---------- knockouts in one life ----------
// one more. True when it is more than ever before
export function knock(d) {
  const r = ready(d).runs;
  if (++r.ko <= r.koBest) {
    return false;
  }
  r.koBest = r.ko;
  return true;
}
/** I was knocked out. */
export const down = (d) => {
  ready(d).runs.ko = 0;
};

// ---------- after a match ----------
const PLACE = [34, 24, 15, 6, -2, -8, -13, -18],
  DUEL = { win: 28, loss: -16 },
  HORROR = 12;
const VS = { easy: 0.5, medium: 0.8, hard: 1.1 },
  PEOPLE = 1.25,
  ROW = 3,
  ROW_MOST = 15;
const ordinal = (n) => n + (['st', 'nd', 'rd'][n - 1] || 'th');
// the table is for eight, fewer players are spread over it
function placed(place, of) {
  if (of < 2) {
    return 0;
  }
  const x = ((Math.min(place, of) - 1) / (of - 1)) * (PLACE.length - 1),
    i = Math.min(PLACE.length - 2, x | 0);
  return PLACE[i] + (PLACE[i + 1] - PLACE[i]) * (x - i);
}
// i: my rank. The higher it is, the less weak bots are worth and the more a loss costs
const WEAK = { easy: [1, 1, 0.7, 0.45, 0.3, 0.2, 0.15, 0.1], medium: [1, 1, 1, 0.9, 0.75, 0.6, 0.45, 0.35] },
  LOSS = [0, 0.5, 1, 1, 1.15, 1.3, 1.5, 1.7];
function points(base, i, level, people) {
  const n = Math.round(base * (people ? PEOPLE : VS[level] || VS.medium));
  const won = people ? 1 : (WEAK[level]?.[i] ?? 1);
  return Math.round(n * (n < 0 ? LOSS[i] : won)) || 0;
}
// the extra for wins in a row is worth less against weak bots too
const inRow = (wins, i, level, people) =>
  Math.round(Math.min(ROW_MOST, ROW * wins) * (people ? 1 : (VS[level] || VS.medium) * (WEAK[level]?.[i] ?? 1)));
// what a finish is worth against these bots, before any extras. For the Rank page
export const worth = (i, level, people) => {
  const f = (n) => points(n, i, level, people);
  return {
    places: PLACE.map(f),
    win: f(DUEL.win),
    loss: f(DUEL.loss),
    horror: f(HORROR),
    row: inRow(99, i, level, people),
  };
};
// result = { mode: match | duel | horror | practice, place, of, won, draw, left, people (others were there), level (of the bots),
// late (came in the middle), short (first to 75), ko (best life this match), koWas (the best before it), day }. Changes d and says what changed, or null when nothing counts
export function after(d, result) {
  const { mode, place, of, draw, left, people, level } = result;
  if (!['match', 'duel', 'horror'].includes(mode)) {
    return null;
  }
  const { rank, runs } = ready(d),
    from = rank.pts,
    was = rank.top,
    ever = rank.best,
    now = rankOf(from);
  const won = !left && !draw && (mode == 'match' ? place == 1 && of > 1 : !!result.won);
  let base, why;
  if (mode == 'match') {
    base = placed(left ? of : place, of);
    why = `${ordinal(place)} place`;
  } else if (mode == 'duel') {
    const decided = won ? DUEL.win : DUEL.loss,
      word = won ? 'Win' : 'Loss';
    base = draw && !left ? 0 : decided;
    why = draw ? 'Draw' : word;
  } else {
    base = won ? HORROR : 0;
    why = won ? 'You won' : 'You lost';
  }
  // who came late can only win something
  const n = Math.max(result.late ? 0 : -1e3, points(result.short ? base / 2 : base, now.i, level, people));
  const lines = [[left ? 'You left' : why, n]],
    streaks = [];
  rank.games++;
  if (won) {
    rank.wins++;
    runs.win++;
    const row = runs.win > 1 ? inRow(runs.win, now.i, level, people) : 0;
    if (row) {
      lines.push([`${runs.win} wins in a row`, row]);
    }
    if (runs.win > runs.winBest) {
      runs.winBest = runs.win;
      if (runs.win > 1) {
        streaks.push({ k: 'win', n: runs.win });
      }
    }
  } else if (!draw || left) {
    runs.win = 0;
  }
  const raw = from + lines.reduce((a, l) => a + l[1], 0);
  rank.pts = Math.max(START[was], raw);
  if (rank.pts > raw) {
    lines.push([`Safe in ${RANKS[was].name}`, rank.pts - raw]);
  }
  const i = rankOf(rank.pts).i,
    up = i > was ? i : null;
  rank.top = Math.max(was, i);
  rank.best = Math.max(ever, i);
  if (result.ko > result.koWas && result.ko > 1) {
    streaks.push({ k: 'ko', n: result.ko });
  }
  const days = today(d, result.day);
  if (days > 1) {
    streaks.push({ k: 'day', n: days });
  }
  return { from, pts: rank.pts, lines, up, skin: up > ever ? (SKINS[up] ?? null) : null, streaks };
}

// a bot has a believable rank, the same on every screen with the same name and difficulty
const BOTS = { easy: [0, 2], medium: [1, 4], hard: [3, 7] };
/** Same on every screen, from name and level. */
export function botRank(name, level) {
  const [lo, hi] = BOTS[level] || BOTS.medium;
  let h = 7;
  for (const c of String(name)) {
    h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  }
  return lo + ((h >>> 8) % (hi - lo + 1));
}
// now and then a hard bot has been round once or more, the same on every screen
export function botPr(name, level) {
  if (level != 'hard') {
    return 0;
  }
  let h = 11;
  for (const c of String(name)) {
    h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  }
  return (h >>> 9) % 100 < 22 ? 1 + ((h >>> 17) % 3) : 0;
}
