// What only Zombies and Horror give: twelve things, each for one goal. Plain facts, anything may import it. Nothing else opens
// them, not bananas, not a rank, not the secret code. A skin says so with won in src/skins/r.ts, an outfit with won in FITS of
// core.js, an extra with the fourth field of its entry in src/extras/list.ts: the number is the place in this list.
// The save counts in d.won: escapes (esc), escapes on Hard (escHard), in Hardcore (escCore), Horror games won (hor), as the
// monster (horBeast), on Hard (horHard)
export const TROPHIES = [
  null,
  { mode: 'zombie', kind: 'pet', name: 'Crawling hand', by: 'esc', n: 1, how: 'Escape once' },
  { mode: 'zombie', kind: 'skin', name: 'Infected', by: 'esc', n: 3, how: 'Escape 3 times' },
  { mode: 'zombie', kind: 'trail', name: 'Guts', by: 'esc', n: 6, how: 'Escape 6 times' },
  { mode: 'zombie', kind: 'avatar', name: 'Patient zero', by: 'esc', n: 10, how: 'Escape 10 times' },
  { mode: 'zombie', kind: 'entry', name: 'Grave rise', by: 'escHard', n: 1, how: 'Escape on Hard' },
  { mode: 'zombie', kind: 'skin', name: 'Last stand', by: 'escCore', n: 1, how: 'Escape in Hardcore' },
  { mode: 'horror', kind: 'pet', name: 'Cursed doll', by: 'hor', n: 1, how: 'Win once' },
  { mode: 'horror', kind: 'skin', name: 'Nightmare', by: 'hor', n: 3, how: 'Win 3 times' },
  { mode: 'horror', kind: 'trail', name: 'Shadow hands', by: 'hor', n: 6, how: 'Win 6 times' },
  { mode: 'horror', kind: 'avatar', name: 'Slasher', by: 'hor', n: 10, how: 'Win 10 times' },
  { mode: 'horror', kind: 'entry', name: 'Dead channel', by: 'horBeast', n: 1, how: 'Win a round as the monster' },
  { mode: 'horror', kind: 'skin', name: 'Blood moon', by: 'horHard', n: 1, how: 'Win on Hard' },
  // for everybody: any mode, monkes and zombies both count. The secret code opens it too (earned() in road.ts)
  { mode: 'any', kind: 'avatar', name: 'Blue Monk', by: 'kos', n: 10, how: 'Get 10 splats' },
  // for splatting a real creator online, see src/creators.ts. The secret code does not open it
  { mode: 'any', kind: 'pet', name: 'Paparazzi', by: 'snap', n: 1, how: 'Splat a creator' },
];
export const BLUE = 13,
  SNAP = 14;
export const HEAD = 'Zombies and Horror';
export const MODE_NAMES = { zombie: 'Zombies', horror: 'Horror' };
const BY = ['esc', 'escHard', 'escCore', 'hor', 'horBeast', 'horHard', 'kos', 'snap'],
  KEPT = 8;
// w is d.won. games: the last ones counted, so that none counts twice
export const clean = (w): Record<string, any> => ({
  ...Object.fromEntries(BY.map((k) => [k, Math.min(1e4, Math.max(0, Math.floor(+w?.[k] || 0)))])),
  games: (Array.isArray(w?.games) ? w.games : [])
    .filter((g) => typeof g === 'string' && /^\w{1,24}$/.test(g))
    .slice(-KEPT),
});
// the game open in two tabs: no number gets smaller
export function merge(mine, other) {
  const a = clean(mine.won),
    b = clean(other.won);
  for (const k of BY) {
    a[k] = Math.max(a[k], b[k]);
  }
  a.games = [...new Set([...a.games, ...b.games])].slice(-KEPT);
  mine.won = a;
}
export const have = (w, i) => Math.min(TROPHIES[i].n, w?.[TROPHIES[i].by] | 0);
export const done = (w, i) => have(w, i) >= TROPHIES[i].n;
// the next one to get in this mode, 0 when all are
export const next = (w, mode) =>
  Math.max(
    0,
    TROPHIES.findIndex((t, i) => t?.mode == mode && !done(w, i)),
  );
// one more splat. True when it opens something
export function splat(d) {
  const w = (d.won ||= clean(null));
  if (done(w, BLUE)) {
    return false;
  }
  w.kos = (w.kos | 0) + 1;
  return done(w, BLUE);
}
// a creator went down by my hand. True the first time
export function snap(d) {
  const w = (d.won ||= clean(null));
  if (done(w, SNAP)) {
    return false;
  }
  w.snap = 1;
  return true;
}
// a game was won: keys as in BY. What that just opened
export function count(d, keys, game) {
  const w = (d.won = clean(d.won));
  if (!keys.length || w.games.includes(game)) {
    return [];
  }
  const open = TROPHIES.map((t, i) => i).filter((i) => i && !done(w, i));
  for (const k of keys) {
    w[k]++;
  }
  w.games = [...w.games, game].slice(-KEPT);
  return open.filter((i) => done(w, i));
}
