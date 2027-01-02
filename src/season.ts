// Seasons: two months each, from the local date, the same for everybody. Plain data and logic, imports nothing.
// The styles, titles and furs named here are added at the end of src/names.ts, src/core.ts and src/skins/furs.ts
//
// Called by: road.ts (season bananas), ranks.ts (new season), seasonui.ts, names.ts, core.ts lists.
// Careful: names, styles and furs are appended to saved lists by THEME order: add themes only at the end.
export const seasonIx = (t = new Date()) => t.getFullYear() * 6 + (t.getMonth() >> 1);
/** Days until the next one. */
export const daysLeft = (t = new Date()) =>
  Math.max(1, Math.ceil((new Date(t.getFullYear(), (t.getMonth() >> 1) * 2 + 2, 1).getTime() - t.getTime()) / 864e5));

// tags: name, kind of paint (see names.js), three colours. furs: name, which fur it recolours, its colours in that fur's order
export const THEMES = [
  {
    name: 'Deep freeze',
    c: '#7fd8ff',
    dark: '#1f5fc4',
    tags: [
      ['Frostbite', 2, '#ffffff', '#7fd8ff', '#3f8dff'],
      ['Polar night', 4, '#6f8dff', '#c9f1ff', '#ffffff'],
    ],
    titles: [
      'Cold fish',
      'Snowballer',
      'Ice breaker',
      'Chill monke',
      'Frost fist',
      'Avalanche',
      'Sled ace',
      'Winter king',
    ],
    furs: [
      ['Snow zebra', 'Zebra', ['#f2fbff', '#2459c4', '#7fe8ff', '#b7a4ff']],
      ['Frozen dye', 'Tie dye', ['#2f6df6', '#38b6ff', '#7fe8ff', '#d5f6ff', '#9a8cff', '#5f4ae0', '#ffffff']],
    ],
  },
  {
    name: 'Overgrown',
    c: '#ff8fcf',
    dark: '#b32a7c',
    tags: [
      ['Blossom', 1, '#ffffff', '#ffb3da', '#ff5fae'],
      ['New leaf', 3, '#c6ff7a', '#ff9fd0', '#c6ff7a'],
    ],
    titles: ['Late bloomer', 'Bad seed', 'Thorn', 'Stinger', 'Garden menace', 'Spring loaded', 'Wild one', 'Apex ape'],
    furs: [
      ['Petal leopard', 'Leopard', ['#ffe0ef', '#ff8fc4', '#e0509a', '#4a1840']],
      ['Meadow zebra', 'Zebra', ['#f4ffd9', '#2f9a4a', '#ff7ac0', '#ffd23a']],
    ],
  },
  {
    name: 'High tide',
    c: '#3fd6c8',
    dark: '#127a8c',
    tags: [
      ['Lagoon', 2, '#a6fff0', '#2fd0c8', '#2f8df6'],
      ['Coral', 1, '#ffd0b0', '#ff8a70', '#ee4f6a'],
    ],
    titles: ['Castaway', 'Cannonball', 'Dead weight', 'Beach bum', 'Shark bait', 'Wave rider', 'Deep end', 'Tide lord'],
    furs: [
      ['Reef leopard', 'Leopard', ['#b6fff0', '#23c4bc', '#0f8f9e', '#102a52']],
      ['Wave dye', 'Tie dye', ['#0f6fd0', '#1e9ee0', '#2fd0c8', '#8ff5d8', '#fff1b8', '#ff9a70', '#fffdf5']],
    ],
  },
  {
    name: 'Scorcher',
    c: '#ff8a1e',
    dark: '#b8400a',
    tags: [
      ['Heatwave', 2, '#fff27a', '#ff8a1e', '#ff3a3a'],
      ['Lemonade', 5, '#fffdf0', '#ffd21f', '#fffdf0'],
    ],
    titles: ['Sweaty', 'Arsonist', 'Tan lines', 'Hot head', 'Sizzler', 'Melting point', 'Sun dodger', 'Furnace'],
    furs: [
      ['Sunburn zebra', 'Zebra', ['#ffe27a', '#d8391e', '#ff5f2e', '#ffb01f']],
      ['Magma leopard', 'Leopard', ['#6a2a30', '#35141c', '#ff7a1e', '#ffd23a']],
    ],
  },
  {
    name: 'Fright night',
    c: '#b07bff',
    dark: '#4a1f9c',
    tags: [
      ['Witching', 2, '#c9a8ff', '#7cf08a', '#9c5cff'],
      ['Pumpkin', 1, '#ffd53d', '#ff8a1e', '#d84a0a'],
    ],
    titles: [
      'Dead inside',
      'Night stalker',
      'Pumpkin head',
      'Blood drinker',
      'Grave digger',
      'Howler',
      'Midnight menace',
      'Ghost boss',
    ],
    furs: [
      ['Bone zebra', 'Zebra', ['#eafff4', '#140c22', '#7cf08a', '#9c5cff']],
      ['Witch dye', 'Tie dye', ['#5a24b8', '#8a3dff', '#3fd67a', '#ff8a1e', '#3a1a70', '#221040', '#c9ffb0']],
    ],
  },
  {
    name: 'Blood money',
    c: '#ffc83d',
    dark: '#a3303f',
    tags: [
      ['Cranberry', 1, '#ffb0c0', '#e8355a', '#a3163f'],
      ['Tinsel', 4, '#ffd23a', '#fff3b0', '#ffffff'],
    ],
    titles: [
      'Loan shark',
      'Bag man',
      'Debt collector',
      'High roller',
      'Made monke',
      'Paid in full',
      'Cold cash',
      'Final notice',
    ],
    furs: [
      ['Bronze leopard', 'Leopard', ['#e8c09a', '#a8683c', '#7a4222', '#36180e']],
      ['Blood dye', 'Tie dye', ['#e3264a', '#fffaf0', '#1fa35a', '#ffc83d', '#e3264a', '#1fa35a', '#fffaf0']],
    ],
  },
];
/** Look and names of season n. */
export const themeOf = (n) => THEMES[n % THEMES.length];

// what the bananas earned in one season give, in this order
const ROW = [
  ['title', 0],
  ['tag', 0],
  ['title', 1],
  ['avatar', 0],
  ['title', 2],
  ['title', 3],
  ['tag', 1],
  ['title', 4],
  ['title', 5],
  ['title', 6],
  ['title', 7],
  ['avatar', 1],
];
export const STEPS = [60, 150, 300, 480, 700, 950, 1250, 1600, 2000, 2500, 3100, 3800];
/** The rewards of season n and what each takes. */
export const rewardsOf = (n) => {
  const t = themeOf(n),
    from = { title: t.titles, tag: t.tags.map((x) => x[0]), avatar: t.furs.map((x) => x[0]) };
  return ROW.map(([kind, i], k) => ({ kind, name: from[kind][i], at: STEPS[k] }));
};

// the entries for the lists that are saved and sent. rank 101: not on the reward road (road.js leaves them out)
export const SEASON_STYLES = THEMES.flatMap((t) => t.tags.map(([n, ...p]) => [n, 101, ...p]));
export const SEASON_TITLES = THEMES.flatMap((t) => t.titles.map((n) => [n, 'season', 0, t.name]));
export const SEASON_FURS = THEMES.flatMap((t) => t.furs);
export const SEASONAL = new Set(THEMES.flatMap((t, n) => rewardsOf(n).map((r) => r.kind + ':' + r.name)));

// ---------- the save: d.season = { n, got } ----------
const int = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 1e7) : 0);
/** Any save in, a good one out. */
export const clean = (s) => ({ n: int(s?.n) || seasonIx(), got: int(s?.got) });
/** Count bananas for the season. */
export function add(d, n, now = seasonIx()) {
  // a clock set back does not start it again
  if (!d.season || !(d.season.n >= now)) {
    d.season = { n: now, got: 0 };
  }
  d.season.got = int(d.season.got + Math.floor(n));
  return d.season;
}
/** Bananas of the running season. */
export const gotNow = (d) => (d.season?.n >= seasonIx() ? d.season.got | 0 : 0);
/** Two tabs. */
export function merge(d, other) {
  const a = d.season,
    b = other && clean(other);
  if (b && (!a || b.n > a.n)) {
    d.season = b;
  } else if (b && a.n == b.n) {
    a.got = Math.max(a.got, b.got);
  }
}
